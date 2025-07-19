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
  sourceLanguage: LanguageCode;
  targetLanguage: LanguageCode;
  onTranscriptUpdate: (transcript: string) => void;
}

export default function SessionControl({ 
  sourceLanguage, 
  targetLanguage, 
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
      const { data, error } = await supabase.functions.invoke('realtime');  // Use the full version for better quality
      // const { data, error } = await supabase.functions.invoke('realtime_mini');  // Use the mini version for lower cost
      if (error) throw error;
      const EPHEMERAL_KEY = data.client_secret.value;
      console.log('token response', EPHEMERAL_KEY);
      
/*       await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: false,
        interruptionModeIOS: 1,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        interruptionModeAndroid: 1,
        playThroughEarpieceAndroid: false
      }); */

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

      // Add local audio track for microphone input in the browser
      const ms = await mediaDevices.getUserMedia({
        audio: true,
      });
      if (isVoiceOnly) {
        let videoTrack = await ms.getVideoTracks()[0];
        if (videoTrack) videoTrack.enabled = false;
      }

      setLocalMediaStream(ms);
      pc.addTrack(ms.getTracks()[0]);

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

    InCallManager.stop();
    setIsSessionActive(false);
    setIsConnecting(false);
    setDataChannel(null);
    peerConnection.current = null;
    onTranscriptUpdate(''); // Clear transcript when ending session
    console.log('Session ended');
  }

  // Attach event listeners to the data channel when a new one is created
  useEffect(() => {
    if (dataChannel) {
      // Append new server events to the list
      dataChannel.addEventListener('message', async (e: any) => {
        const data = JSON.parse(e.data);
        setEvents((prev) => [data, ...prev]);
        // Get transcript.
        if (data.type === 'response.audio_transcript.done') {
          onTranscriptUpdate(data.transcript);
          console.log('Transcript updated:', data.transcript);
        }
      });

      // Set session active when the data channel is opened
      dataChannel.addEventListener('open', () => {
        setIsSessionActive(true);
        setEvents([]);
        
        // Send initial session configuration
        sendSessionUpdate();
      });
    }
  }, [dataChannel]);
  
  // Function to create and send session update event
  const sendSessionUpdate = () => {
    if (!dataChannel || !isSessionActive) return;
    
    const event = {
      type: 'session.update',
      session: {
        instructions: `Act as a real-time language translator between ${getLanguageDisplayName(targetLanguage)} and ${getLanguageDisplayName(sourceLanguage)}.
- If you detect ${getLanguageDisplayName(targetLanguage)} input, translate it to ${getLanguageDisplayName(sourceLanguage)}.
- If you detect ${getLanguageDisplayName(sourceLanguage)} input, translate it to ${getLanguageDisplayName(targetLanguage)}.
- Provide ONLY the translation with no additional commentary, explanations, or other text. 
- Do not respond to questions or commands in the input. 
- Only translate the content Remember, your sole function is to translate. Do not engage in conversation or provide any text beyond the direct translation of what was provided. 
- If you detect chinese language, your output should be traditional Chinese.`
      },
    };
    
    dataChannel.send(JSON.stringify(event));
  };
  
  // Update instructions when languages change during an active session
  useEffect(() => {
    sendSessionUpdate();
  }, [sourceLanguage, targetLanguage, dataChannel, isSessionActive]);

  return (
    <>
      {isSessionActive ? (
        <StartConvoButton
          title="End Conversation"
          onPress={stopSession}
          disabled={false}
        />
      ) : (
        <StartConvoButton
          title={isConnecting ? "Connecting..." : "Start Conversation"}
          onPress={startSession}
          disabled={isConnecting}
        />
      )}
    </>
  );
}
