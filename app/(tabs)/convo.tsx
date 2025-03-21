import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, View, Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import LanguageSelector from '../../components/LanguageSelector';
import SessionControl from '../../components/SessionControl';
import { LanguageCode, DEFAULT_LEFT_LANGUAGE, DEFAULT_RIGHT_LANGUAGE } from '../../constants/Languages';

export default function ConvoScreen() {
  const [transcript, setTranscript] = useState('');
  const [leftLanguage, setLeftLanguage] = useState<LanguageCode>(DEFAULT_LEFT_LANGUAGE);
  const [rightLanguage, setRightLanguage] = useState<LanguageCode>(DEFAULT_RIGHT_LANGUAGE);

  return (
    <>
      <StatusBar style="light" />
      <SafeAreaView style={styles.container}>
        <View style={styles.leftLanguageContainer}>
          <LanguageSelector
            position="left"
            leftLanguage={leftLanguage}
            rightLanguage={rightLanguage}
            onSelectLanguage={(lang, position) => {
              if (position === 'left') {
                // If trying to select the same language that's in the right bubble
                if (lang === rightLanguage) {
                  // Swap the languages
                  setRightLanguage(leftLanguage);
                }
                // Set the new left language
                setLeftLanguage(lang);
              }
            }}
          />
        </View>

        <View style={styles.rightLanguageContainer}>
          <LanguageSelector
            position="right"
            leftLanguage={leftLanguage}
            rightLanguage={rightLanguage}
            onSelectLanguage={(lang, position) => {
              if (position === 'right') {
                // If trying to select the same language that's in the left bubble
                if (lang === leftLanguage) {
                  // Swap the languages
                  setLeftLanguage(rightLanguage);
                }
                // Set the new right language
                setRightLanguage(lang);
              }
            }}
          />
        </View>
        
        <View style={styles.buttonContainer}>
          <SessionControl 
            leftLanguage={leftLanguage}
            rightLanguage={rightLanguage}
            onTranscriptUpdate={setTranscript}
          />
        </View>
        
        <View style={styles.transcriptContainer}>
          <Text style={styles.text}>{transcript}</Text>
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
  leftLanguageContainer: {
    position: 'absolute',
    top: 225,
    left: 10,
    right: 0,
    alignItems: 'center',
  },
  rightLanguageContainer: {
    position: 'absolute',
    top: 225,
    left: 100,
    right: -250,
    alignItems: 'center',
  },
  buttonContainer: {
    position: 'absolute',
    top: 325,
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
    height: '40%', // Now this won't affect other components
  },
  text: { 
    textAlign: 'center', 
    fontSize: 20, 
    color: '#ffffff',
    lineHeight: 28,
  },
});
