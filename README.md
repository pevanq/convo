# Convo

A React Native mobile application that enables real-time AI conversation using OpenAI's API through WebRTC.

## Overview

Convo is a mobile application built with React Native and Expo that provides a seamless interface for real-time audio conversations with OpenAI's GPT models. The app uses WebRTC to establish direct audio communication and processes transcripts in real-time.

## Features

- Real-time audio conversations with OpenAI's GPT models
- WebRTC integration for low-latency audio streaming
- Transcript display of conversations
- Secure token handling through Supabase Edge Functions
- Cross-platform support (iOS and Android)
- Dark/light theme support

## Technology Stack

- **React Native & Expo**: Core framework for cross-platform mobile development
- **WebRTC**: For real-time audio communication
- **OpenAI API**: Powers the AI conversation capabilities
- **Supabase**: Backend for secure API token management
- **TypeScript**: For type-safe code
- **Expo Router**: For navigation and routing
- **React Native Reanimated**: For smooth animations

convo/
├── app/                  # Expo Router-based navigation
│   ├── (tabs)/           # Tab-based navigation
│   │   ├── _layout.tsx   # Tab layout configuration
│   │   ├── index.tsx     # Home screen
│   │   ├── explore.tsx   # Explore screen
│   │   └── convo.tsx     # Main conversation screen
├── components/           # Reusable UI components
├── constants/            # App constants
├── hooks/                # Custom React hooks
├── supabase/             # Supabase edge functions
│   └── functions/
│       ├── _shared/      # Shared utilities
│       └── token/        # Token generation edge function
├── utils/                # Utility functions
├── assets/               # Static assets
└── README.md             # Project documentation