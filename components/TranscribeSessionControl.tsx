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

  async function startSession() {
    // If already connecting or active, don't start another session
    if (isConnecting || isSessionActive) {
      return;
    }
    
    setIsConnecting(true);
    
    try {
      // Get an ephemeral key from the Supabase Edge Function:
      const { data, error } = await supabase.functions.invoke('transcribe');  // Use the full version for better quality
      if (error) throw error;
      const EPHEMERAL_KEY = data.client_secret.value;
      console.log('token response', EPHEMERAL_KEY);
    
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
      const sdpResponse = await fetch(`${baseUrl}`, {
        method: 'POST',
        body: offer.sdp,
        headers: {
          Authorization: `Bearer ${EPHEMERAL_KEY}`,
          'Content-Type': 'application/sdp',
        },
      });

      const answer = {
        type: 'answer',
        sdp: await sdpResponse.text(),
      };
      await pc.setRemoteDescription(answer);

      peerConnection.current = pc;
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
        
        // Send initial session configuration
        sendSessionUpdate();
        
        // Enable continuous audio input for real-time transcription
        enableContinuousAudioInput();
      });
    }
  }, [dataChannel]);
  
  // Function to create and send session update event
  const sendSessionUpdate = () => {
    if (!dataChannel || !isSessionActive) return;
    
    const event = {
      type: 'session.update',
      session: {
        model: 'gpt-4o-mini-transcribe',
        instructions: `You are a real-time transcription assistant. 
- Transcribe the spoken audio input to text in ${getLanguageDisplayName(language)}.
- Provide accurate, word-for-word transcription.
- Handle multiple speakers if present.
- Maintain proper punctuation and formatting.
- Do not translate or interpret - only transcribe what is spoken.`,
        input_audio_format: 'pcm16',
        output_audio_format: 'pcm16',
        voice: 'alloy',
        turn_detection: {
          type: 'server_vad',
          threshold: 0.5,
          prefix_padding_ms: 300,
          silence_duration_ms: 200
        }
      },
    };
    
    dataChannel.send(JSON.stringify(event));
  };
  
  // Function to enable continuous audio input for real-time transcription
  const enableContinuousAudioInput = () => {
    if (!dataChannel || !isSessionActive) return;
    
    // Send event to start listening for audio input
    const inputAudioEvent = {
      type: 'input_audio_buffer.commit'
    };
    
    dataChannel.send(JSON.stringify(inputAudioEvent));
    
    console.log('Continuous audio input enabled for transcription');
  };
  
  // Update instructions when language changes during an active session
  useEffect(() => {
    sendSessionUpdate();
  }, [language, dataChannel, isSessionActive]);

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
