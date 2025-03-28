import { StyleSheet, Platform, ScrollView, View, Button, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HelloWave } from '@/components/HelloWave';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useThemeColor } from '@/hooks/useThemeColor';
import { MenuView, MenuComponentRef } from '@react-native-menu/menu';
import { useRef, useState, useEffect } from 'react';
import { Audio } from 'expo-av';

export default function HomeScreen() {
  const backgroundColor = useThemeColor({}, 'background');

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor }]}>
      <ScrollView style={[styles.container, { backgroundColor }]}>
        <ThemedView style={styles.titleContainer}>
          <ThemedText type="title">Welcome!</ThemedText>
          <HelloWave />
        </ThemedView>
        <ThemedView style={styles.bodyContainer}>
          <ThemedText type="subtitle">Thank you for using Convo</ThemedText>
          
          <ThemedText style={styles.paragraph}>
            Convo is a real-time language translation app that makes it easy to communicate with people who speak different languages.
          </ThemedText>
          
          <ThemedText style={styles.paragraph}>
            Simply select two languages, press the button, and start your conversation! If something doesn't seem right or it isn't responding as expected, you can restart the conversation anytime.
          </ThemedText>
          
          <ThemedText style={styles.paragraph}>
            Please note that if you're using an iPhone Mini or Max, the UI may appear slightly misaligned. Optimization is still in progress—thank you for your patience!
          </ThemedText>
          
          <ThemedText style={[styles.paragraph, styles.note]}>
            The developer is currently on a journey along the Camino de Santiago (French Way), probably lost in deep thought (or just lost). Wish him luck!
          </ThemedText>
        </ThemedView>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    padding: 16,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  bodyContainer: {
    marginBottom: 16,
  },
  paragraph: {
    marginTop: 12,
    lineHeight: 22,
  },
  note: {
    marginTop: 16,
    fontStyle: 'italic',
  },
});
