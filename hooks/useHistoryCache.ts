import { useState, useCallback } from 'react';
import { HistoryStorage } from '@/utils/historyStorage';
import { supabase } from '@/utils/supabase';

interface Session {
  id: string;
  start_time: string;
  duration: string;
  transcription_text: string;
  user_id: string;
}

export const useHistoryCache = () => {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const loadHistory = useCallback(async (forceSync = false) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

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
      console.error('History cache error:', error);
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, []);

  const addSession = useCallback(async (session: Session) => {
    await HistoryStorage.addSession(session);
    setSessions(prev => [session, ...prev.filter(s => s.id !== session.id)]);
  }, []);

  return {
    sessions,
    loading,
    syncing,
    loadHistory,
    addSession,
  };
};