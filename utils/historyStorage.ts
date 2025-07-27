import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

interface Session {
  id: string;
  start_time: string;
  duration: string;
  transcription_text: string;
  user_id: string;
}

export class HistoryStorage {
  private static CACHE_KEY = 'history_cache';
  private static LAST_SYNC_KEY = 'history_last_sync';
  private static SYNC_INTERVAL = 5 * 60 * 1000; // 5 minutes

  // Get cached history
  static async getCachedHistory(): Promise<Session[]> {
    try {
      const cached = await AsyncStorage.getItem(this.CACHE_KEY);
      return cached ? JSON.parse(cached) : [];
    } catch (error) {
      console.error('Error reading cache:', error);
      return [];
    }
  }

  // Check if sync is needed
  static async shouldSync(): Promise<boolean> {
    try {
      const lastSync = await AsyncStorage.getItem(this.LAST_SYNC_KEY);
      if (!lastSync) return true;
      
      const timeDiff = Date.now() - parseInt(lastSync);
      return timeDiff > this.SYNC_INTERVAL;
    } catch {
      return true;
    }
  }

  // Sync from cloud
  static async syncFromCloud(userId: string): Promise<Session[]> {
    try {
      const { data, error } = await supabase
        .from('transcription_sessions')
        .select('id, start_time, duration, transcription_text, user_id')
        .eq('user_id', userId)
        .order('start_time', { ascending: false });

      if (error) throw error;

      const sessions = data as Session[];
      
      // Update cache
      await AsyncStorage.setItem(this.CACHE_KEY, JSON.stringify(sessions));
      await AsyncStorage.setItem(this.LAST_SYNC_KEY, Date.now().toString());
      
      return sessions;
    } catch (error) {
      console.error('Sync error:', error);
      // Sync failed, return cached data
      return await this.getCachedHistory();
    }
  }

  // Add a new session
  static async addSession(session: Session): Promise<void> {
    try {
      // Update local cache immediately
      const cached = await this.getCachedHistory();
      const updated = [session, ...cached.filter(s => s.id !== session.id)];
      await AsyncStorage.setItem(this.CACHE_KEY, JSON.stringify(updated));
      
      // Background upload to cloud
      const { error } = await supabase
        .from('transcription_sessions')
        .upsert(session);
      
      if (error) {
        console.error('Upload error:', error);
      }
    } catch (error) {
      console.error('Add session error:', error);
    }
  }

  // Clear cache
  static async clearCache(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([this.CACHE_KEY, this.LAST_SYNC_KEY]);
    } catch (error) {
      console.error('Clear cache error:', error);
    }
  }
}