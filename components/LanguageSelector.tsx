import React, { useRef, useMemo } from 'react';
import { View, StyleSheet, StyleProp, ViewStyle, Platform } from 'react-native';
import { ThemedText } from './ThemedText';
import { IconSymbol } from './ui/IconSymbol.ios';
import { useThemeColor } from '../hooks/useThemeColor';
import { MenuView, MenuComponentRef, MenuAction } from '@react-native-menu/menu';
import { LanguageCode, LANGUAGES, getLanguageDisplayName } from '../constants/Languages';

type BubblePosition = 'left' | 'right' | 'both';

interface LanguageSelectorProps {
  selectedLanguage?: LanguageCode;
  onSelectLanguage?: (language: LanguageCode, position: 'left' | 'right') => void;
  style?: StyleProp<ViewStyle>;
  position?: BubblePosition; // New prop to control which bubble to show
  sourceLanguage: LanguageCode;   // Language for left bubble
  targetLanguage: LanguageCode;  // Language for right bubble
}

export default function LanguageSelector({ 
  selectedLanguage, 
  onSelectLanguage,
  style,
  position = 'both',
  sourceLanguage,
  targetLanguage
}: LanguageSelectorProps) {
  const bubbleColor = useThemeColor({}, 'bubbleBackground');
  const textColor = useThemeColor({}, 'text');
  // Create refs for the menu components
  const leftMenuRef = useRef<MenuComponentRef>(null);
  const rightMenuRef = useRef<MenuComponentRef>(null);

  // Handle menu action selection
  const handleMenuAction = (language: LanguageCode, isLeftBubble: boolean) => {
    if (onSelectLanguage) {
      onSelectLanguage(language, isLeftBubble ? 'left' : 'right');
    }
  };

  // Generate menu actions for a specific bubble
  const generateMenuActions = (currentLanguage: LanguageCode, otherLanguage: LanguageCode): MenuAction[] => {
    return LANGUAGES.map(lang => {
      // Check if this language is already selected in the other bubble
      const isSelectedInOtherBubble = otherLanguage === lang.code;
      
      return {
        id: lang.code,
        title: lang.displayName,
        titleColor: currentLanguage === lang.code ? '#46F289' : undefined,
        state: currentLanguage === lang.code ? 'on' : 'off',
        image: Platform.select({
          ios: 'globe',
          android: 'ic_menu_mapmode',
        }),
        // Disable if already selected in the other bubble
        attributes: isSelectedInOtherBubble ? { disabled: true } : undefined,
      };
    });
  };

  // Memoize the menu actions to avoid recreating them on every render
  const leftMenuActions = useMemo(() => 
    generateMenuActions(sourceLanguage, targetLanguage), 
    [sourceLanguage, targetLanguage]
  );
  
  const rightMenuActions = useMemo(() => 
    generateMenuActions(targetLanguage, sourceLanguage), 
    [sourceLanguage, targetLanguage]
  );

  return (
    <View style={[styles.container, style]}>
      {/* Left Bubble */}
      {(position === 'left' || position === 'both') && (
        <View style={styles.bubbleWrapper}>
          <IconSymbol 
            name="bubble.right.fill" 
            color={bubbleColor} 
            size={150} 
            style={styles.leftBubbleIcon}
          />
          <View style={styles.touchableEnglish}>
            <MenuView
              ref={leftMenuRef}
              title="Select Language"
              onPressAction={({ nativeEvent }) => {
                // Access the event property which contains the action ID
                handleMenuAction(nativeEvent.event as LanguageCode, true);
              }}
              actions={leftMenuActions}
            >
              <ThemedText style={[styles.languageTitle, { color: textColor }]}>
                {getLanguageDisplayName(sourceLanguage)} 
                <IconSymbol name="chevron.up.chevron.down" size={14} color={textColor} style={styles.iconSymbol} />
              </ThemedText>
            </MenuView>
          </View>
        </View>
      )}

      {/* Right Bubble */}
      {(position === 'right' || position === 'both') && (
        <View style={styles.bubbleWrapper}>
          <IconSymbol   
            name="bubble.right.fill" 
            color={bubbleColor} 
            size={150} 
            style={styles.rightBubbleIcon}
          />
          <View style={styles.touchableChinese}>
            <MenuView
              ref={rightMenuRef}
              title="Select Language"
              onPressAction={({ nativeEvent }) => {
                // Access the event property which contains the action ID
                handleMenuAction(nativeEvent.event as LanguageCode, false);
              }}
              actions={rightMenuActions}
            >
              <ThemedText style={[styles.languageTitle, { color: textColor }]}>
                {getLanguageDisplayName(targetLanguage)} 
                <IconSymbol name="chevron.up.chevron.down" size={14} color={textColor} style={styles.iconSymbol} />
              </ThemedText>
            </MenuView>
          </View>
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
    fontSize: 16,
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
    right: 32, 
    padding: 10,
    zIndex: 10,
  },
});
