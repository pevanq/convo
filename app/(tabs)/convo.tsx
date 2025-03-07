import React, { useState, useRef, useEffect } from 'react';
import { SafeAreaView, StyleSheet, View, Text, Platform, ViewStyle } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { supabase } from '../../utils/supabase';
import { Audio } from 'expo-av';
import CustomButton from '../../components/CustomButton';

// Import WebRTC components based on platform
let mediaDevices: any;
let RTCPeerConnection: any;
let MediaStream: any;
let RTCView: React.FC<{style?: ViewStyle, stream?: any, children?: React.ReactNode}>;

// For web platform
if (Platform.OS === 'web') {
  // Web implementation uses the built-in WebRTC APIs
  mediaDevices = navigator.mediaDevices;
  RTCPeerConnection = window.RTCPeerConnection;
  MediaStream = window.MediaStream;
  RTCView = ({ style, children }: {style?: ViewStyle, children?: React.ReactNode}) => 
    <View style={style}>{children}</View>;
} else {
  // For native platforms (iOS/Android), use the platform-specific modules
  try {
    // Import platform-specific implementation (will resolve to .ios.ts or .android.ts automatically)
    const NativeWebRTC = require('../../components/NativeWebRTC').default;
    
    // Initialize the WebRTC module
    NativeWebRTC();
    
    // Import components from the platform-specific module
    const {
      mediaDevices: nativeMediaDevices,
      RTCPeerConnection: nativeRTCPeerConnection,
      MediaStream: nativeMediaStream,
      RTCView: nativeRTCView
    } = require('../../components/NativeWebRTC');
    
    mediaDevices = nativeMediaDevices;
    RTCPeerConnection = nativeRTCPeerConnection;
    MediaStream = nativeMediaStream;
    RTCView = nativeRTCView;
    
    console.log('Platform-specific WebRTC components loaded successfully');
  } catch (error) {
    console.error('Failed to load platform-specific WebRTC components:', error);
    
    // Fallback to mock implementations if loading fails
    const MockRTCView: React.FC<{style?: ViewStyle, stream?: any, children?: React.ReactNode}> = 
      ({ style, children }) => (
        <View style={style}>
          <Text style={{color: '#fff'}}>WebRTC not available</Text>
          {children}
        </View>
      );
    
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
    
    RTCView = MockRTCView;
    MediaStream = MockMediaStream;
    RTCPeerConnection = MockRTCPeerConnection;
    mediaDevices = {
      async getUserMedia(constraints: any): Promise<MockMediaStream> { 
        return new MockMediaStream(); 
      }
    };
  }
}

export default function ConvoScreen() {
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [events, setEvents] = useState<any[]>([]);
  const [transcript, setTranscript] = useState('');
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
      const { data, error } = await supabase.functions.invoke('token');
      if (error) throw error;
      const EPHEMERAL_KEY = data.client_secret.value;
      console.log('token response', EPHEMERAL_KEY);
      
      // Enable speaker output
      await enableSpeakerOutput();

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
      const model = 'gpt-4o-mini-realtime-preview-2024-12-17';
      const sdpResponse = await fetch(`${baseUrl}?model=${model}`, {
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
    } finally {
      setIsConnecting(false);
    }
  }

  async function enableSpeakerOutput() {
    try {
      // Enable speaker output
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: false,
        playsInSilentModeIOS: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
        interruptionModeIOS: 0,
      });
      
      await Audio.setIsEnabledAsync(true); 
      
      console.log('speaker mode enabled');
    } catch (error) {
      console.error('speaker mode failed:', error);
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

    setIsSessionActive(false);
    setIsConnecting(false);
    setDataChannel(null);
    peerConnection.current = null;
    setTranscript('');
  }

  // Attach event listeners to the data channel when a new one is created
  useEffect(() => {
    if (dataChannel) {
      // Append new server events to the list
      dataChannel.addEventListener('message', async (e: any) => {
        const data = JSON.parse(e.data);
        console.log('dataChannel message', data);
        setEvents((prev) => [data, ...prev]);
        // Get transcript.
        if (data.type === 'response.audio_transcript.done') {
          setTranscript(data.transcript);
        }
      });

      // Set session active when the data channel is opened
      dataChannel.addEventListener('open', () => {
        setIsSessionActive(true);
        setEvents([]);
        
        // Basic session configuration without tools
        const event = {
          type: 'session.update',
          session: {
            modalities: ['text', 'audio'],
            instructions: 'You are a helpful assistant.',
          },
        };
        dataChannel.send(JSON.stringify(event));
      });
    }
  }, [dataChannel]);

  return (
    <>
      <StatusBar style="light" />
      <SafeAreaView style={styles.container}>
        <View style={styles.contentContainer}>
          {!isSessionActive ? (
            <CustomButton
              title={isConnecting ? "Connecting..." : "Start Conversation"}
              onPress={startSession}
              disabled={isConnecting || isSessionActive}
            />
          ) : (
            <CustomButton
              title="End Conversation"
              onPress={stopSession}
              disabled={!isSessionActive}
            />
          )}
          <RTCView stream={remoteMediaStream.current} style={styles.rtcView}>
            <View style={styles.rtcViewContent} />
          </RTCView>
        </View>
        <View style={styles.transcriptContainer}>
          <Text style={styles.text}>{transcript}</Text>
        </View>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'stretch',
    justifyContent: 'center',
    padding: 16,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  transcriptContainer: {
    flex: 1,
    padding: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(50, 50, 50, 0.8)',
    marginBottom: 20,
  },
  rtcView: {
    width: '100%',
    height: 200,
    marginTop: 20,
    backgroundColor: 'rgba(30, 30, 30, 0.5)',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rtcViewContent: {
    width: '100%',
    height: '100%',
  },
  text: { 
    textAlign: 'center', 
    fontSize: 20, 
    color: '#ffffff',
    lineHeight: 28,
  },
});
