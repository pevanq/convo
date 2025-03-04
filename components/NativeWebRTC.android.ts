/**
 * NativeWebRTC.android.ts
 * 
 * This file provides native WebRTC components for Android specifically.
 * Using a platform-specific file extension ensures it's only loaded on Android.
 */

// Import WebRTC components for Android
import {
  mediaDevices,
  RTCPeerConnection,
  RTCIceCandidate,
  RTCSessionDescription,
  RTCView,
  MediaStream,
  MediaStreamTrack,
} from 'react-native-webrtc';

// Export all WebRTC components
export {
  mediaDevices,
  RTCPeerConnection,
  RTCIceCandidate,
  RTCSessionDescription,
  RTCView,
  MediaStream,
  MediaStreamTrack,
};

// Force module initialization by exporting a default function
export default function initializeWebRTC() {
  console.log('Android WebRTC module initialized');
  return true;
}
