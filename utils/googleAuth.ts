import { makeRedirectUri } from 'expo-auth-session';
import * as QueryParams from 'expo-auth-session/build/QueryParams';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { supabase } from './supabase';
import { Platform } from 'react-native';

WebBrowser.maybeCompleteAuthSession(); // required for web only

const redirectTo = makeRedirectUri({
  scheme: 'com.pevanq.expotest',
  path: '/(tabs)/convo', // Changed to redirect to your main app screen
});

const createSessionFromUrl = async (url: string) => {
  const { params, errorCode } = QueryParams.getQueryParams(url);

  if (errorCode) throw new Error(errorCode);
  const { access_token, refresh_token } = params;

  if (!access_token) return;

  const { data, error } = await supabase.auth.setSession({
    access_token,
    refresh_token,
  });
  if (error) throw error;
  return data.session;
};

const getGoogleOAuthUrl = async () => {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });

  if (error) throw error;
  return data.url;
};

export const signInWithGoogle = async () => {
  try {
    const url = await getGoogleOAuthUrl();
    if (!url) return;

    const result = await WebBrowser.openAuthSessionAsync(
      url,
      redirectTo,
      {
        showInRecents: true,
      }
    );

    if (result.type === 'success') {
      const { url } = result;
      await createSessionFromUrl(url);
    }
  } catch (error) {
    console.error('Error signing in with Google:', error);
    throw error;
  }
};

// Setup deep link handler
export const setupGoogleOAuthHandler = () => {
  const handleDeepLink = async (url: string) => {
    // Updated to handle the new redirect path
    if (url.includes('/(tabs)/convo')) {
      await createSessionFromUrl(url);
    }
  };

  // Listen for deep links
  const subscription = Linking.addEventListener('url', ({ url }) => {
    handleDeepLink(url);
  });

  return () => subscription?.remove();
};
