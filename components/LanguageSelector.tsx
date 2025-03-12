import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StyleProp, ViewStyle } from 'react-native';
import { IconSymbol } from './ui/IconSymbol.ios';

type Language = 'en' | 'zh' | 'es' | 'fr';

interface LanguageSelectorProps {
  selectedLanguage?: Language;
  onSelectLanguage?: (language: Language) => void;
  style?: StyleProp<ViewStyle>;
}

export default function LanguageSelector({ 
  selectedLanguage = 'en', 
  onSelectLanguage,
  style
}: LanguageSelectorProps) {
  // Toggle selected language when either bubble is pressed
  const toggleLanguage = (language: Language) => {
    if (onSelectLanguage) {
      onSelectLanguage(language);
    }
  };

  return (
    <View style={[styles.container, style]}>
      {/* Right Bubble */}
      <View style={styles.bubbleWrapper}>
        <IconSymbol 
          name="bubble.right.fill" 
          color="#1e1e1e" 
          size={150} 
          style={styles.leftBubbleIcon}
        />
        <TouchableOpacity 
          style={[styles.bubble, styles.leftBubble]} 
          onPress={() => toggleLanguage('en')}
        >
          <View style={[styles.contentContainer, styles.leftLanguage]}>
            <Text style={styles.languageTitle}>English <IconSymbol name="chevron.up.chevron.down" size={14} color="#ffffff" style={styles.iconSymbol} /></Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Left Bubble */}
      <View style={styles.bubbleWrapper}>
        <IconSymbol 
          name="bubble.right.fill" 
          color="#1e1e1e" 
          size={150} 
          style={styles.rightBubbleIcon}
        />
        <TouchableOpacity 
          style={[styles.bubble, styles.rightBubble]} 
          onPress={() => toggleLanguage('zh')}
        >
          <View style={[styles.contentContainer, styles.rightLanguage]}>
            <Text style={styles.languageTitle}>Chinese <IconSymbol name="chevron.up.chevron.down" size={14} color="#ffffff" style={styles.iconSymbol} /></Text>
          </View>
        </TouchableOpacity>
      </View>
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
  },
  leftBubbleIcon: {
    position: 'absolute',
    top: -70, // Lower position for left bubble
    left: 0,
    transform: [{ scaleX: -1 }],  // Flip horizontally
    zIndex: -1, // Place behind the content
  },
  rightBubbleIcon: {
    position: 'absolute',
    top: -160, // Higher position for right bubble
    right: 0,
    zIndex: -1, // Place behind the content
  },
  bubble: {
    padding: 15,
    width: '100%',
    minHeight: 70,
    zIndex: 1,
  },
  leftBubble: {
    marginRight: 4,
  },
  rightBubble: {
    marginLeft: 4,
  },
  contentContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 2, // Ensure text appears above the bubble icon
  },
  languageTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  iconSymbol: {
    marginLeft: 2,
    marginBottom: -2, // Optional: Adjust vertical alignment if needed
  },
  leftLanguage: {
    paddingLeft: 40, // Adjust as needed
    alignItems: 'flex-start', // Align to left
    marginTop: -80,
    marginLeft: 0,
  },
  rightLanguage: {
    paddingRight: 15, // Adjust as needed
    alignItems: 'flex-end', // Align to right
    marginTop: -270,
    marginLeft: 15,
  },
});
