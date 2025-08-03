import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, SafeAreaView, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '@/utils/supabase';
import { useThemeColor } from '@/hooks/useThemeColor';
import { Ionicons } from '@expo/vector-icons';

interface Session {
  id: string;
  transcription_text: string;
  translation_text: string;
}

export default function SessionDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const tintColor = useThemeColor({}, 'tint');

  useEffect(() => {
    if (id) {
      const fetchSession = async () => {
        const { data, error } = await supabase
          .from('transcription_server_responses')
          .select('id, transcription_text, translation_text')
          .eq('id', id)
          .single();

        if (error) {
          console.error('Error fetching session details:', error);
        } else {
          setSession(data);
        }
        setLoading(false);
      };

      fetchSession();
    }
  }, [id]);

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" />
      </SafeAreaView>
    );
  }

  if (!session) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: textColor }}>Session not found.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={tintColor} />
          <Text style={[styles.backButtonText, { color: tintColor }]}>History</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textColor }]}>Details</Text>
      </View>
      <ScrollView contentContainerStyle={styles.contentContainer}>
        <Text style={[styles.text, { color: textColor }]}>{session.transcription_text}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(150, 150, 150, 0.2)',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 17,
    marginLeft: 6,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    position: 'absolute',
    left: '50%',
    transform: [{ translateX: -25 }],
  },
  contentContainer: {
    padding: 16,
  },
  text: {
    fontSize: 16,
  },
});
