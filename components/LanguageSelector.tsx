import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StyleProp, ViewStyle } from 'react-native';
import { IconSymbol } from './ui/IconSymbol.ios';

type Language = 'en' | 'zh' | 'es' | 'fr';
type BubblePosition = 'left' | 'right' | 'both';

interface LanguageSelectorProps {
  selectedLanguage?: Language;
  onSelectLanguage?: (language: Language) => void;
  style?: StyleProp<ViewStyle>;
  position?: BubblePosition; // New prop to control which bubble to show
  leftLanguage?: Language;   // Language for left bubble
  rightLanguage?: Language;  // Language for right bubble
}

export default function LanguageSelector({ 
  selectedLanguage = 'en', 
  onSelectLanguage,
  style,
  position = 'both',
  leftLanguage = 'en',
  rightLanguage = 'zh'
}: LanguageSelectorProps) {
  // Toggle selected language when either bubble is pressed
  const toggleLanguage = (language: Language) => {
    if (onSelectLanguage) {
      onSelectLanguage(language);
    }
  };

  // Get display name for a language
  const getLanguageDisplayName = (code: Language) => {
    switch(code) {
      case 'en': return 'English';
      case 'zh': return 'Chinese';
      case 'es': return 'Spanish';
      case 'fr': return 'French';
      default: return 'English';
    }
  };

  return (
    <View style={[styles.container, style]}>
      {/* Left Bubble */}
      {(position === 'left' || position === 'both') && (
        <View style={styles.bubbleWrapper}>
          <IconSymbol 
            name="bubble.right.fill" 
            color="#1e1e1e" 
            size={150} 
            style={styles.leftBubbleIcon}
          />
          <TouchableOpacity 
            style={styles.touchableEnglish}
            onPress={() => toggleLanguage(leftLanguage)}
          >
            <Text style={styles.languageTitle}>
              {getLanguageDisplayName(leftLanguage)} 
              <IconSymbol name="chevron.up.chevron.down" size={14} color="#ffffff" style={styles.iconSymbol} />
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Right Bubble */}
      {(position === 'right' || position === 'both') && (
        <View style={styles.bubbleWrapper}>
          <IconSymbol   
            name="bubble.right.fill" 
            color="#1e1e1e" 
            size={150} 
            style={styles.rightBubbleIcon}
          />
          <TouchableOpacity 
            style={styles.touchableChinese}
            onPress={() => toggleLanguage(rightLanguage)}
          >
            <Text style={styles.languageTitle}>
              {getLanguageDisplayName(rightLanguage)} 
              <IconSymbol name="chevron.up.chevron.down" size={14} color="#ffffff" style={styles.iconSymbol} />
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  bubbleWrapper: {
    position: 'relative',
    width: '50%',
    height: 200, // Ensure wrapper has sufficient height
  },
  leftBubbleIcon: {
    position: 'absolute',
    top: -50, // Adjusted from -70
    left: 10, // Adjusted from 0
    transform: [{ scaleX: -1 }],
    zIndex: -1,
  },
  rightBubbleIcon: {
    position: 'absolute',
    top: -140, // Adjusted from -160
    right: 10, // Adjusted from 0
    zIndex: -1,
  },
  languageTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  iconSymbol: {
    marginLeft: 2,
    marginBottom: -2,
  },
  touchableEnglish: {
    position: 'absolute',
    top: -10, 
    left: 40,
    padding: 10,
    zIndex: 10,
  },
  touchableChinese: {
    position: 'absolute',
    top: -100, 
    right: 30, 
    padding: 10,
    zIndex: 10,
  },
});
