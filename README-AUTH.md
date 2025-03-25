# Supabase Authentication Setup

This document provides instructions on how to set up Supabase authentication for the Convo app.

## Prerequisites

1. A Supabase account (https://supabase.com)
2. A Google Developer account (for Google OAuth)
3. A Facebook Developer account (for Facebook OAuth)

## Setup Instructions

### 1. Create a Supabase Project

1. Go to https://supabase.com and sign in or create an account
2. Create a new project
3. Note your Supabase URL and anon key (you'll need these for the app)

### 2. Configure Email Authentication

1. In your Supabase dashboard, go to Authentication > Providers
2. Under "Email", ensure that "Enable Email Sign In" is turned on
3. Configure your email settings:
   - You can choose whether to require email confirmation
   - You can customize the email templates for confirmation, magic links, etc.

### 3. Configure Environment Variables

Create a `.env` file in the root of your project with the following variables:

```
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 4. Set Up Google OAuth

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project
3. Navigate to "APIs & Services" > "Credentials"
4. Create an OAuth client ID
5. Add the following authorized redirect URIs:
   - `https://your-project-ref.supabase.co/auth/v1/callback`
   - `com.yourapp.id://login-callback` (for mobile)
6. Note your Client ID and Client Secret
7. In your Supabase dashboard, go to Authentication > Providers > Google
8. Enable Google auth and enter your Client ID and Client Secret

### 5. Set Up Facebook OAuth

1. Go to the [Facebook Developer Portal](https://developers.facebook.com/)
2. Create a new app
3. Add the Facebook Login product
4. Configure the following Valid OAuth Redirect URIs:
   - `https://your-project-ref.supabase.co/auth/v1/callback`
   - `com.yourapp.id://login-callback` (for mobile)
5. Note your App ID and App Secret
6. In your Supabase dashboard, go to Authentication > Providers > Facebook
7. Enable Facebook auth and enter your App ID and App Secret

### 6. Configure Deep Linking

The app is already configured for deep linking with the scheme `com.yourapp.id`. If you want to use a different scheme:

1. Update the `scheme` in `app.json`
2. Update the URL schemes in the iOS and Android configurations in `app.json`
3. Update the `redirectTo` URL in the `signInWithProvider` function in `app/(auth)/Login.tsx`

## Testing Authentication

1. Run the app with `npm start` or `expo start`
2. You should see the login screen with email/password fields and social login options
3. You can:
   - Register a new account with email and password
   - Sign in with an existing email and password
   - Sign in with Google or Facebook
4. After successful authentication, you'll be redirected to the Convo screen

## Troubleshooting

- If you're having issues with the OAuth flow, check the Supabase logs in the dashboard
- Ensure your redirect URIs are correctly configured in both the OAuth provider and Supabase
- For mobile, make sure the deep linking is properly set up in `app.json`
