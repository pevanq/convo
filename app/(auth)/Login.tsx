import React, { useEffect, useState } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  TouchableOpacity, 
  Image, 
  ActivityIndicator,
  SafeAreaView,
  Platform,
  TextInput,
  KeyboardAvoidingView,
  ScrollView
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { supabase } from '../../utils/supabase';
import { useThemeColor } from '../../hooks/useThemeColor';
import { useColorScheme } from '../../hooks/useColorScheme';

export default function LoginScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [showOAuthOptions, setShowOAuthOptions] = useState(true);
  const colorScheme = useColorScheme();
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const tintColor = useThemeColor({}, 'tint');

  const [isNavigationReady, setIsNavigationReady] = useState(false);
  
  // Set navigation ready after initial render
  useEffect(() => {
    const timeout = setTimeout(() => {
      setIsNavigationReady(true);
      // Check if user is already signed in
      checkSession();
    }, 100);
    
    return () => clearTimeout(timeout);
  }, []);

  async function checkSession() {
    if (!isNavigationReady) return;
    
    const { data, error } = await supabase.auth.getSession();
    if (data?.session) {
      // User is already signed in, redirect to convo screen
      router.replace('/(tabs)/convo');
    }
  }

  async function handleEmailAuth() {
    if (!email || !password) {
      setError('Please enter both email and password');
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      
      if (isLogin) {
        // Sign in with email and password
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password
        });
        
        if (error) throw error;
      } else {
        // Sign up with email and password
        const { data, error } = await supabase.auth.signUp({
          email,
          password
        });
        
        if (error) throw error;
        
        if (data.user?.identities?.length === 0) {
          setError('This email is already registered. Please sign in instead.');
          setIsLogin(true);
          return;
        }
        
        if (!data.session) {
          // If email confirmation is required
          setError('Please check your email for a confirmation link.');
          return;
        }
      }
      
      // If we get here, either sign in or sign up was successful
      // The auth state change listener in _layout.tsx will handle the redirect
    } catch (err: any) {
      console.error('Error with email auth:', err);
      setError(err.message || 'An error occurred during authentication');
    } finally {
      setLoading(false);
    }
  }

  async function signInWithProvider(provider: 'google' | 'facebook') {
    try {
      setLoading(true);
      setError(null);
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: Platform.OS === 'web' 
            ? window.location.origin 
            : 'com.pevanq.expotest://login-callback',
          scopes: provider === 'google' ? 'email profile' : 'email'
        }
      });
      
      if (error) throw error;
      
      // The auth flow will redirect the user away from the app
      // When they return, the useEffect hook will check their session
      // and redirect them to the convo screen if they're signed in
    } catch (err: any) {
      console.error('Error signing in:', err);
      setError(err.message || 'An error occurred during sign in');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1, width: '100%' }}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.logoContainer}>
            <Image 
              source={require('../../assets/images/splash-icon.png')} 
              style={styles.logo} 
              resizeMode="contain"
            />
            <Text style={[styles.title, { color: textColor }]}>Welcome to Convo</Text>
            <Text style={[styles.subtitle, { color: textColor }]}>
              {isLogin ? 'Sign in to continue' : 'Create an account'}
            </Text>
          </View>
          
          {error && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}
          
          <View style={styles.formContainer}>
            <TextInput
              style={[styles.input, { borderColor: tintColor, color: textColor }]}
              placeholder="Email"
              placeholderTextColor="#999"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
            
            <TextInput
              style={[styles.input, { borderColor: tintColor, color: textColor }]}
              placeholder="Password"
              placeholderTextColor="#999"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
            
            <TouchableOpacity
              style={[styles.button, { backgroundColor: tintColor }]}
              onPress={handleEmailAuth}
              disabled={loading}
            >
              <Text style={[styles.buttonText]}>
                {isLogin ? 'Sign In' : 'Register'}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              onPress={() => setIsLogin(!isLogin)}
              style={styles.switchModeButton}
            >
              <Text style={[styles.switchModeText, { color: tintColor }]}>
                {isLogin ? 'Need an account? Register' : 'Already have an account? Sign In'}
              </Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.dividerContainer}>
            <View style={[styles.divider, { backgroundColor: textColor }]} />
            <Text style={[styles.dividerText, { color: textColor }]}>OR</Text>
            <View style={[styles.divider, { backgroundColor: textColor }]} />
          </View>
          
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.button, styles.googleButton]}
              onPress={() => signInWithProvider('google')}
              disabled={loading}
            >
              <Image 
                source={{ uri: 'https://developers.google.com/identity/images/g-logo.png' }} 
                style={styles.buttonIcon} 
              />
              <Text style={styles.googleButtonText}>
                {isLogin ? 'Sign in with Google' : 'Register with Google'}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.button, styles.facebookButton]}
              onPress={() => signInWithProvider('facebook')}
              disabled={loading}
            >
              <Image 
                source={{ uri: 'https://www.facebook.com/images/fb_icon_325x325.png' }} 
                style={styles.buttonIcon} 
              />
              <Text style={styles.facebookButtonText}>
                {isLogin ? 'Sign in with Facebook' : 'Register with Facebook'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      
      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={tintColor} />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
    width: '100%',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  logo: {
    width: 100,
    height: 100,
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 17,
    opacity: 0.7,
    marginBottom: 10,
    textAlign: 'center',
  },
  formContainer: {
    width: '100%',
    maxWidth: 320,
    marginBottom: 20,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 16,
    paddingHorizontal: 12,
    fontSize: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  buttonContainer: {
    width: '100%',
    maxWidth: 320,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  buttonText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonIcon: {
    width: 24,
    height: 24,
    marginRight: 12,
  },
  googleButton: {
    backgroundColor: '#ffffff',
  },
  googleButtonText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
  },
  facebookButton: {
    backgroundColor: '#1877F2',
  },
  facebookButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  switchModeButton: {
    alignItems: 'center',
    marginTop: 8,
  },
  switchModeText: {
    fontSize: 14,
    fontWeight: '500',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: 320,
    marginVertical: 20,
  },
  divider: {
    flex: 1,
    height: 1,
    opacity: 0.3,
  },
  dividerText: {
    marginHorizontal: 10,
    fontSize: 14,
    opacity: 0.7,
  },
  errorContainer: {
    backgroundColor: '#ffebee',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
    width: '100%',
    maxWidth: 320,
  },
  errorText: {
    color: '#d32f2f',
    textAlign: 'center',
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
});
