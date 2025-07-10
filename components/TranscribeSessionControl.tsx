import React, { useState, useRef, useEffect } from 'react';
import { Platform } from 'react-native';
import { supabase } from '../utils/supabase';
import { Audio } from 'expo-av';
import { LanguageCode, getLanguageDisplayName } from '../constants/Languages';
import StartConvoButton from './StartConvoButton';
import InCallManager from 'react-native-incall-manager';

// Import WebRTC components based on platform
let mediaDevices: any;
let RTCPeerConnection: any;
let MediaStream: any;

// For web platform
if (Platform.OS === 'web') {
  // Web implementation uses the built-in WebRTC APIs
  mediaDevices = navigator.mediaDevices;
  RTCPeerConnection = window.RTCPeerConnection;
  MediaStream = window.MediaStream;
} else {
  // For native platforms (iOS/Android), directly use react-native-webrtc
  try {
    const {
      mediaDevices: nativeMediaDevices,
      RTCPeerConnection: nativeRTCPeerConnection,
      MediaStream: nativeMediaStream,
    } = require('react-native-webrtc');
    
    mediaDevices = nativeMediaDevices;
    RTCPeerConnection = nativeRTCPeerConnection;
    MediaStream = nativeMediaStream;
  } catch (error) {
    console.error('Failed to load react-native-webrtc components:', error);
    
    // Mock implementation in case of failure (same as your existing code)
    class MockMediaStream {
      getTracks(): any[] { return []; }
      getVideoTracks(): any[] { return []; }
      addTrack(track: any): void {}
    }
    
    class MockRTCPeerConnection {
      addEventListener(event: string, callback: (e: any) => void): void {}
      createDataChannel(label: string): any { 
        return { 
          addEventListener(event: string, callback: (e: any) => void) {}, 
          send(data: string): void {}, 
          close(): void {} 
        }; 
      }
      async createOffer(): Promise<any> { return {}; }
      async setLocalDescription(desc: any): Promise<void> {}
      async setRemoteDescription(desc: any): Promise<void> {}
      addTrack(track: any): void {}
      close(): void {}
    }
    
    MediaStream = MockMediaStream;
    RTCPeerConnection = MockRTCPeerConnection;
    mediaDevices = {
      async getUserMedia(constraints: any): Promise<MockMediaStream> { 
        return new MockMediaStream(); 
      }
    };
  }
}

interface SessionControlProps {
  language: LanguageCode;
  onTranscriptUpdate: (transcript: string) => void;
}

export default function SessionControl({ 
  language, 
  onTranscriptUpdate 
}: SessionControlProps) {
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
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
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 24000,
          channelCount: 1
        },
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
      
      console.log('Sending SDP offer:', offer.sdp);
      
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
      console.log('Received SDP answer:', sdpText);
      
      // Validate that we received a non-empty SDP response
      if (!sdpText || sdpText.trim().length === 0) {
        throw new Error('Received empty SDP response from server');
      }

      const answer = {
        type: 'answer' as RTCSdpType,
        sdp: sdpText,
      };
      
      console.log('Setting remote description with answer:', answer);
      await pc.setRemoteDescription(answer);

      peerConnection.current = pc;
    } catch (error) {
      console.error('Failed to establish WebRTC connection:', error);
      throw error;
    }
  }

  async function startSession() {
    // If already connecting or active, don't start another session
    if (isConnecting || isSessionActive) {
      return;
    }
    
    setIsConnecting(true);
    
    try {
      console.log('Getting ephemeral key...');
      const { ephemeralKey } = await getEphemeralKey();
      
      // Step 2: Establish WebRTC connection (this creates the session)
      console.log('Establishing WebRTC connection...');
      await establishWebRTCConnection(ephemeralKey);
      
      console.log('Session started successfully');
    } catch (error) {
      console.error('Failed to start session:', error);
      stopSession();
      setIsConnecting(false); // Only set false if there was an error
    }
  }

  // Stop current session, clean up peer connection and data channel
  function stopSession() {
    if (dataChannel) {
      dataChannel.close();
    }
    if (peerConnection.current) {
      peerConnection.current.close();
    }
    
    // Stop all media tracks
    if (localMediaStream) {
      localMediaStream.getTracks().forEach((track: any) => {
        track.stop();
      });
      setLocalMediaStream(null);
    }

    InCallManager.stop();
    setIsSessionActive(false);
    setIsConnecting(false);
    setDataChannel(null);
    peerConnection.current = null;
    onTranscriptUpdate(''); // Clear transcript when ending session
    console.log('Transcription session ended');
  }

  // Attach event listeners to the data channel when a new one is created
  useEffect(() => {
    if (dataChannel) {
      // Append new server events to the list
      dataChannel.addEventListener('message', async (e: any) => {
        const data = JSON.parse(e.data);
        console.log('dataChannel message', data);
        setEvents((prev) => [data, ...prev]);
        
        // Handle different transcription events
        if (data.type === 'conversation.item.input_audio_transcription.completed') {
          // Final transcription result
          onTranscriptUpdate(data.transcript);
        } else if (data.type === 'conversation.item.input_audio_transcription.partial') {
          // Partial/streaming transcription result
          onTranscriptUpdate(data.transcript);
        } else if (data.type === 'input_audio_buffer.speech_started') {
          console.log('Speech detection started');
        } else if (data.type === 'input_audio_buffer.speech_stopped') {
          console.log('Speech detection stopped');
        } else if (data.type === 'error') {
          console.error('Transcription error:', data.error);
        }
      });

      // Set session active when the data channel is opened
      dataChannel.addEventListener('open', () => {
        setIsSessionActive(true);
        setEvents([]);
        
        // Send client session configuration
        updateSession();
        
        // Enable continuous audio input for real-time transcription
        enableContinuousAudioInput();
      });
    }
  }, [dataChannel]);
  
  // Function to create and send session update event
  const updateSession = () => {
    if (!dataChannel || !isSessionActive) return;
    
    const event = {
      type: 'transcription_session.update',
      session: {
        input_audio_transcription: {
          language: getLanguageDisplayName(language),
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
          title="Stop Transcription"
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
