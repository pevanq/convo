import React, { useState, useRef, useEffect } from 'react';
import { SafeAreaView, StyleSheet, View, Text, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from '../../hooks/useColorScheme';
import { useThemeColor } from '../../hooks/useThemeColor';
import LanguageSelector from '../../components/LanguageSelector';
import SessionControl from '../../components/TranscribeSessionControl';
import { LanguageCode, DEFAULT_LEFT_LANGUAGE, DEFAULT_RIGHT_LANGUAGE } from '../../constants/Languages';

interface TranscriptEntry {
  id: string;
  text: string;
  timestamp: Date;
}

export default function TranscribeScreen() {
  const [transcriptEntries, setTranscriptEntries] = useState<TranscriptEntry[]>([]);
  const [sourceLanguage, setsourceLanguage] = useState<LanguageCode>(DEFAULT_LEFT_LANGUAGE);
  const [targetLanguage, settargetLanguage] = useState<LanguageCode>(DEFAULT_RIGHT_LANGUAGE);
  const scrollViewRef = useRef<ScrollView>(null);
  const colorScheme = useColorScheme();
  const backgroundColor = useThemeColor({}, 'background');
  const transcriptBackgroundColor = useThemeColor({}, 'transcriptContainer');
  const textColor = useThemeColor({}, 'text');

  const addTranscriptEntry = (text: string) => {
    const newEntry: TranscriptEntry = {
      id: Date.now().toString(),
      text,
      timestamp: new Date()
    };
    setTranscriptEntries(prev => [...prev, newEntry]);
  };

  const clearTranscript = () => {
    setTranscriptEntries([]);
  };

  // Auto-scroll to bottom when new transcript entries are added
  useEffect(() => {
    if (transcriptEntries.length > 0) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 200);
    }
  }, [transcriptEntries]);

  // Handle content size changes to auto-scroll
  const handleContentSizeChange = () => {
    if (transcriptEntries.length > 0) {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }
  };

  return (
    <>
      <StatusBar style={colorScheme === 'dark' ? "light" : "dark"} />
      <SafeAreaView style={[styles.container, { backgroundColor }]}>
        <View style={styles.sourceLanguageContainer}>
          <LanguageSelector
            position="left"
            sourceLanguage={sourceLanguage}
            targetLanguage={targetLanguage}
            onSelectLanguage={(lang, position) => {
              if (position === 'left') {
                // If trying to select the same language that's in the right bubble
                if (lang === targetLanguage) {
                  // Swap the languages
                  settargetLanguage(sourceLanguage);
                }
                // Set the new left language
                setsourceLanguage(lang);
              }
            }}
          />
        </View>

        <View style={styles.targetLanguageContainer}>
          <LanguageSelector
            position="right"
            sourceLanguage={sourceLanguage}
            targetLanguage={targetLanguage}
            onSelectLanguage={(lang, position) => {
              if (position === 'right') {
                // If trying to select the same language that's in the left bubble
                if (lang === sourceLanguage) {
                  // Swap the languages
                  setsourceLanguage(targetLanguage);
                }
                // Set the new right language
                settargetLanguage(lang);
              }
            }}
          />
        </View>
        
        <View style={styles.buttonContainer}>
          <SessionControl 
            sourceLanguage={sourceLanguage}
            targetLanguage={targetLanguage}
            onTranscriptUpdate={addTranscriptEntry}
            onClearTranscript={clearTranscript}
          />
        </View>
        
        <View style={[styles.transcriptContainer, { backgroundColor: transcriptBackgroundColor }]}>
          <ScrollView 
            ref={scrollViewRef}
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={true}
            onContentSizeChange={handleContentSizeChange}
            scrollEventThrottle={16}
            maintainVisibleContentPosition={{
              minIndexForVisible: 0,
              autoscrollToTopThreshold: 10
            }}
          >
            {transcriptEntries.map((entry, index) => (
              <View key={entry.id}>
                {index > 0 && <View style={styles.divider} />}
                <Text style={[styles.text, { color: textColor }]}>{entry.text}</Text>
              </View>
            ))}
            {transcriptEntries.length === 0 && (
              <Text style={[styles.placeholderText]}>
                Start transcription to see results here
              </Text>
            )}
          </ScrollView>
        </View>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    padding: 16,
    position: 'relative', // Make this the positioning reference
  },
  sourceLanguageContainer: {
    position: 'absolute',
    top: 135,
    left: 10,
    right: 0,
    alignItems: 'center',
  },
  targetLanguageContainer: {
    position: 'absolute',
    top: 225,
    left: 100,
    right: -250,
    alignItems: 'center',
  },
  buttonContainer: {
    position: 'absolute',
    top: 230,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  transcriptContainer: {
    position: 'absolute',
    bottom: 110, // Position from bottom
    left: '2.5%', // Center horizontally (100% - 95%)/2
    padding: 20,
    borderRadius: 30,
    backgroundColor: 'rgba(30, 30, 30, 0.8)',
    width: '95%',
    height: '50%', // Now this won't affect other components
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  text: { 
    textAlign: 'center', 
    fontSize: 20, 
    color: '#ffffff',
    lineHeight: 28,
    marginVertical: 10,
  },
  placeholderText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#888888',
    fontStyle: 'italic',
    marginTop: 10,
  },
  divider: {
    height: 1,
    backgroundColor: '#444444',
    marginVertical: 15,
    width: '100%',
  },
});
