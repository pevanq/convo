import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Slot, Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { supabase } from '../utils/supabase';

import { useColorScheme } from '@/hooks/useColorScheme';
import useNetworkStatus from '@/hooks/useNetworkStatus';
import OfflineScreen from '@/components/OfflineScreen';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

// Auth context to manage authentication state
function useProtectedRoute(user: any) {
  const segments = useSegments();
  const router = useRouter();
  const [isNavigationReady, setIsNavigationReady] = useState(false);
  
  // Set navigation ready after initial render
  useEffect(() => {
    const timeout = setTimeout(() => {
      setIsNavigationReady(true);
    }, 100);
    
    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    // Only attempt navigation when both the user state is determined
    // and the navigation is ready
    if (!isNavigationReady) return;
    
    const inAuthGroup = segments[0] === '(auth)';
    
    if (!user && !inAuthGroup) {
      // If the user is not signed in and the initial segment is not in the auth group,
      // redirect to the login page
      router.replace('/(auth)/Login');
    } else if (user && inAuthGroup) {
      // If the user is signed in and the initial segment is in the auth group,
      // redirect to the convo page
      router.replace('/(tabs)/convo');
    }
  }, [user, segments, isNavigationReady, router]); // Added router to dependencies
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [user, setUser] = useState<any>(null);
  const [authInitialized, setAuthInitialized] = useState(false);
  const { isConnected, isInternetReachable, checkConnection } = useNetworkStatus();
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  // Check for user session on app load
  useEffect(() => {
    async function checkSession() {
      const { data } = await supabase.auth.getSession();
      setUser(data.session?.user || null);
      setAuthInitialized(true);
      
      // Set up auth state change listener
      const { data: authListener } = supabase.auth.onAuthStateChange(
        async (event, session) => {
          setUser(session?.user || null);
        }
      );
      
      return () => {
        authListener.subscription.unsubscribe();
      };
    }
    
    checkSession();
  }, []);

  // Use the protected route hook
  useProtectedRoute(user);

  useEffect(() => {
    if (loaded && authInitialized) {
      SplashScreen.hideAsync();
    }
  }, [loaded, authInitialized]);

  if (!loaded || !authInitialized) {
    return null;
  }

  // Check if we have network connectivity
  const hasConnection = isConnected && isInternetReachable;
  
  // Show offline screen if no internet connection
  if (hasConnection === false) {
    return (
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <OfflineScreen onRetry={checkConnection} />
        <StatusBar style="auto" />
      </ThemeProvider>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Slot />
        <StatusBar style="auto" />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
