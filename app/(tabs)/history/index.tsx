import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useThemeColor } from '@/hooks/useThemeColor';
import { supabase } from '@/utils/supabase';
import { HistoryStorage } from '@/utils/historyStorage';
import { useFocusEffect, useRouter } from 'expo-router';
import { format } from 'date-fns';

interface Session {
  id: string;
  start_time: string;
  duration: string;
  transcription_text: string;
  user_id: string;
}

export default function HistoryScreen() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const router = useRouter();
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const iconColor = useThemeColor({}, 'icon');

  const loadHistory = async (forceSync = false) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      // Load cached history first
      if (!forceSync) {
        const cached = await HistoryStorage.getCachedHistory();
        if (cached.length > 0) {
          setSessions(cached);
          setLoading(false);
        }
      }

      // Check if sync is needed
      const shouldSync = forceSync || await HistoryStorage.shouldSync();
      
      if (shouldSync) {
        setSyncing(true);
        const cloudData = await HistoryStorage.syncFromCloud(user.id);
        setSessions(cloudData);
      }
      
    } catch (error) {
      console.error('Load history error:', error);
    } finally {
      setLoading(false);
      setSyncing(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadHistory(true); // Force sync
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [])
  );

  const renderHistoryItem = ({ item }: { item: Session }) => (
    <TouchableOpacity 
      style={[styles.historyItem, { backgroundColor }]}
      onPress={() => router.push(`/history/${item.id}`)}
    >
      <View style={styles.historyContent}>
        <Text style={[styles.title, { color: textColor }]} numberOfLines={1}>
          {item.transcription_text ? item.transcription_text.split('\n')[0] : 'New Transcription'}
        </Text>
        <View style={styles.messageRow}>
          <Text style={[styles.duration, { color: iconColor }]} numberOfLines={1}>
            {format(new Date(item.start_time), 'yyyy-MM-dd HH:mm')}
          </Text>
          <Text style={[styles.timestamp, { color: iconColor }]}>{item.duration}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderHeader = () => (
    <View style={[styles.header, { backgroundColor, borderBottomColor: iconColor }]}>
      <Text style={[styles.headerTitle, { color: textColor }]}>History</Text>
      {syncing && (
        <View style={styles.syncIndicator}>
          <ActivityIndicator size="small" color={iconColor} />
          <Text style={[styles.syncText, { color: iconColor }]}>Syncing...</Text>
        </View>
      )}
    </View>
  );

  if (loading && sessions.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      {renderHeader()}
      <FlatList
        data={sessions}
        renderItem={renderHistoryItem}
        keyExtractor={(item) => item.id}
        style={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={iconColor}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: textColor }]}>
              Start a new convo or transcription to see the results here.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
  },
  headerTitle: {
    fontSize: 34,
    fontWeight: 'bold',
  },
  list: {
    flex: 1,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(150, 150, 150, 0.2)',
  },
  historyContent: {
    flex: 1,
  },
  messageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
  },
  timestamp: {
    fontSize: 15,
  },
  duration: {
    fontSize: 15,
    flex: 1,
    marginRight: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 50,
  },
  emptyText: {
    fontSize: 18,
  },
  syncIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  syncText: {
    marginLeft: 4,
    fontSize: 12,
  },
});
