import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '../utils/supabase';
import { LanguageCode, getLanguageDisplayName } from '../constants/Languages';
import StartConvoButton from './StartConvoButton';
import InCallManager from 'react-native-incall-manager';
import {
  mediaDevices,
  RTCPeerConnection,
  MediaStream,
} from 'react-native-webrtc';

interface SessionControlProps {
  sourceLanguage: LanguageCode;
  targetLanguage: LanguageCode;
  onTranscriptUpdate: (transcript: string) => void;
  onClearTranscript: () => void;
}

export default function SessionControl({ 
  sourceLanguage, 
  targetLanguage,
  onTranscriptUpdate,
  onClearTranscript
}: SessionControlProps) {
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [fullTranscript, setFullTranscript] = useState('');
  const [events, setEvents] = useState<any[]>([]);
  const [dataChannel, setDataChannel] = useState<null | ReturnType<
    RTCPeerConnection['createDataChannel']
  >>(null);
  const peerConnection = useRef<null | RTCPeerConnection>(null);
  const [localMediaStream, setLocalMediaStream] = useState<null | MediaStream>(
    null
  );
  const remoteMediaStream = useRef<MediaStream>(new MediaStream());
  const isVoiceOnly = true;

  async function getEphemeralKey() {
    try {
      // Get an ephemeral key from the Supabase Edge Function:
      const { data, error } = await supabase.functions.invoke('transcribe_mini');
      if (error) throw error;
      
      console.log('Transcribe_mini response:', data);
      console.log('client_secret structure:', data.client_secret);
      
      const EPHEMERAL_KEY = data.client_secret.value;
      console.log('token response', EPHEMERAL_KEY);

      return { ephemeralKey: EPHEMERAL_KEY };
    } catch (error) {
      console.error('Failed to get ephemeral key:', error);
      throw error;
    }
  }

  async function establishWebRTCConnection(ephemeralKey: string) {
    try {
      InCallManager.start({ media: 'audio' });
      InCallManager.setForceSpeakerphoneOn(true);
      
      // Create a peer connection
      const pc = new RTCPeerConnection();
      // Set up some event listeners
      pc.addEventListener('connectionstatechange', (e: any) => {
        console.log('connectionstatechange', e);
      });
      pc.addEventListener('track', (event: any) => {
        if (event.track) remoteMediaStream.current.addTrack(event.track);
      });

      // Add local audio track for microphone input
      const ms = await mediaDevices.getUserMedia({
        audio: {
          sampleRate: 24000,
          channelCount: 1
        } as any,
      });
      
      // Disable video for voice-only transcription
      if (isVoiceOnly) {
        const videoTrack = ms.getVideoTracks()[0];
        if (videoTrack) videoTrack.enabled = false;
      }

      setLocalMediaStream(ms);
      
      // Add all audio tracks to the peer connection
      ms.getAudioTracks().forEach((track: any) => {
        pc.addTrack(track, ms);
      });

      // Set up data channel for sending and receiving events
      const dc = pc.createDataChannel('oai-events');
      setDataChannel(dc);

      // Start the session using the Session Description Protocol (SDP)
      const offer = await pc.createOffer({});
      await pc.setLocalDescription(offer);

      const baseUrl = 'https://api.openai.com/v1/realtime';
      
      console.log('Sending SDP offer');
      
      // Send SDP offer to create and establish the transcription session
      const sdpResponse = await fetch(`${baseUrl}`, {
        method: 'POST',
        body: offer.sdp,
        headers: {
          'Authorization': `Bearer ${ephemeralKey}`,
          'Content-Type': 'application/sdp',
        },
      });

      // Check if the response is successful
      if (!sdpResponse.ok) {
        const errorText = await sdpResponse.text();
        throw new Error(`SDP request failed: ${sdpResponse.status} - ${errorText}`);
      }

      const sdpText = await sdpResponse.text();
      console.log('Received SDP answer');
      
      // Validate that we received a non-empty SDP response
      if (!sdpText || sdpText.trim().length === 0) {
        throw new Error('Received empty SDP response from server');
      }

      const answer = {
        type: 'answer' as RTCSdpType,
        sdp: sdpText,
      };
      
      console.log('Setting remote description with answer');
      await pc.setRemoteDescription(answer);

      peerConnection.current = pc;
    } catch (error) {
      console.error('Failed to establish WebRTC connection:', error);
      throw error;
    }
  }

  async function startSession() {
    if (isConnecting || isSessionActive) {
      return;
    }
    
    setIsConnecting(true);
    onClearTranscript();
    setFullTranscript('');

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('transcription_sessions')
        .insert({
          user_id: user.id,
          start_time: new Date().toISOString(),
          source_language: sourceLanguage,
          target_language: targetLanguage,
        })
        .select('id')
        .single();

      if (error) throw error;
      setCurrentSessionId(data.id);

      const { ephemeralKey } = await getEphemeralKey();
      await establishWebRTCConnection(ephemeralKey);

      console.log('Session started successfully');
    } catch (error) {
      console.error('Failed to start session:', error);
      setIsConnecting(false); // Only set to false on error
      stopSession();
    }
  }

  async function stopSession() {
    if (dataChannel) {
      dataChannel.close();
    }
    if (peerConnection.current) {
      peerConnection.current.close();
    }
    
    if (localMediaStream) {
      localMediaStream.getTracks().forEach((track) => track.stop());
      setLocalMediaStream(null);
    }

    InCallManager.stop();

    if (currentSessionId) {
      const { data: session, error: fetchError } = await supabase
        .from('transcription_sessions')
        .select('start_time')
        .eq('id', currentSessionId)
        .single();

      if (fetchError) {
        console.error('Error fetching session start time:', fetchError);
      } else {
        const startTime = new Date(session.start_time);
        const endTime = new Date();
        const duration = (endTime.getTime() - startTime.getTime()) / 1000; // in seconds

        const { error: updateError } = await supabase
          .from('transcription_sessions')
          .update({
            end_time: endTime.toISOString(),
            duration: `${Math.round(duration)} seconds`,
            session_all_text: fullTranscript
          })
          .eq('id', currentSessionId);

        if (updateError) {
          console.error('Failed to update session:', updateError);
        }
      }
    }

    setIsSessionActive(false);
    setIsConnecting(false);
    setDataChannel(null);
    peerConnection.current = null;
    setCurrentSessionId(null);
    console.log('Transcription session ended');
  }

  // Translation function
  async function translateText(sourceText: string) {
    try {
      const { data, error } = await supabase.functions.invoke('translation_gpt41_mini', {
        body: {
          session_id: currentSessionId,
          transcript: sourceText,
          sourceLanguage: getLanguageDisplayName(sourceLanguage),
          targetLanguage: getLanguageDisplayName(targetLanguage)
        }
      });

      if (error) throw error;
      console.log('Translation completed:', data);
      return data.translatedText;
    } catch (error) {
      console.error('Translation failed:', error);
      return null;
    }
  }

  const saveTranscriptionResponse = async (data: any) => {
    if (!currentSessionId || !data.usage) return;
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { error } = await supabase
        .from('transcription_server_responses')
        .insert({
          user_id: user.id,
          session_id: currentSessionId,
          input_tokens: data.usage.input_tokens,
          output_tokens: data.usage.output_tokens,
          total_tokens: data.usage.total_tokens,
          transcription_text: data.transcript
        });
      
      if (error) throw error;
      console.log('Transcription response saved successfully');
    } catch (error) {
      console.error('Failed to save transcription response:', error);
    }
  };

  // Attach event listeners to the data channel when a new one is created
  useEffect(() => {
    if (dataChannel) {
      // Append new server events to the list
      dataChannel.addEventListener('message', async (e: any) => {
        const data = JSON.parse(e.data);
        setEvents((prev) => [data, ...prev]);
        
        // Handle different transcription events
        if (data.type === 'conversation.item.input_audio_transcription.completed') {
          console.log('Transcription completed:', data);
          
          const sourceText = data.transcript;
          const targetText = await translateText(sourceText);
          
          let displayText = '';
          if (targetText) {
            displayText = `${sourceText}\n${targetText}`;
          } else {
            displayText = `${sourceText}\nTranslation failed`;
          }
          
          onTranscriptUpdate(displayText);
          setFullTranscript(prev => prev + (prev ? '\n\n' : '') + displayText);

          await saveTranscriptionResponse(data);

        } else if (data.type === 'error') {
          console.error('Transcription error:', data.error);
        }
      });

      dataChannel.addEventListener('open', () => {
        setIsSessionActive(true);
        setIsConnecting(false);
        setEvents([]);
        
        // Send client session configuration
        updateSession();
        
        // Enable continuous audio input for real-time transcription
        enableContinuousAudioInput();
      });
    }
  }, [dataChannel, sourceLanguage, targetLanguage]);

  // Function to create and send session update event
  const updateSession = () => {
    if (!dataChannel || !isSessionActive) return;
    
    const event = {
      type: 'transcription_session.update',
      session: {
        input_audio_transcription: {
          model: "gpt-4o-mini-transcribe",
          language: `${getLanguageDisplayName(sourceLanguage)}`,
          prompt: '',
        },
      },
    };
    
    dataChannel.send(JSON.stringify(event));
  };
  
  const enableContinuousAudioInput = () => {
    if (!dataChannel || !isSessionActive) return;
    
    // Send event to start listening for audio input
    const inputAudioEvent = {
      type: 'input_audio_buffer.commit'
    };
    
    dataChannel.send(JSON.stringify(inputAudioEvent));
    
    console.log('Continuous audio input enabled for transcription');
  };

  return (
    <>
      {isSessionActive ? (
        <StartConvoButton
          title="End Transcription"
          onPress={stopSession}
          disabled={false}
        />
      ) : (
        <StartConvoButton
          title={isConnecting ? "Connecting..." : "Start Transcription"}
          onPress={startSession}
          disabled={isConnecting}
        />
      )}
    </>
  );
}
