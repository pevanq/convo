import { StyleSheet, Platform, ScrollView, View, Button, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HelloWave } from '@/components/HelloWave';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView'; 
import { MenuView, MenuComponentRef } from '@react-native-menu/menu';
import { useRef, useState, useEffect } from 'react';
import { Audio } from 'expo-av';

export default function HomeScreen() {
  const menuRef = useRef<MenuComponentRef>(null);
  const [sound, setSound] = useState();

  async function playSound() {
    await Audio.setAudioModeAsync({
            allowsRecordingIOS: false,
            staysActiveInBackground: false,
            playsInSilentModeIOS: false,
          });
    
    console.log('Loading Sound');
    const { sound } = await Audio.Sound.createAsync(
      require('@/assets/ring.mp3')
    );
    setSound(sound);

    console.log('Playing Sound');
    await sound.playAsync(); 
  }

  useEffect(() => {
    return sound
      ? () => {
          console.log('Unloading Sound');
          sound.unloadAsync(); 
        }
      : undefined;
  }, [sound]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container}>
        <ThemedView style={styles.titleContainer}>
          <ThemedText type="title">Welcome!</ThemedText>
          <HelloWave />
        </ThemedView>
        <ThemedView style={styles.stepContainer}>
          <ThemedText type="subtitle">Try it</ThemedText>
          
          {/* Audio Button */}
          <View style={styles.audioContainer}>
            <Button title="Play Sound" onPress={playSound} />
          </View>
          
          {/* Make sure MenuView is properly imported and wrapped */}
          <View>
            <MenuView
              ref={menuRef}
              title="Menu Title"
              onPressAction={({ nativeEvent }) => {
                console.warn(JSON.stringify(nativeEvent));
              }}
              actions={[
                {
                  id: 'add',
                  title: 'Add',
                  titleColor: '#2367A2',
                  image: Platform.select({
                    ios: 'plus',
                    android: 'ic_menu_add',
                  }),
                  imageColor: '#2367A2',
                  subactions: [
                    {
                      id: 'nested1',
                      title: 'Nested action',
                      titleColor: 'rgba(250,180,100,0.5)',
                      subtitle: 'State is mixed',
                      image: Platform.select({
                        ios: 'heart.fill',
                        android: 'ic_menu_today',
                      }),
                      imageColor: 'rgba(100,200,250,0.3)',
                      state: 'mixed',
                    },
                    {
                      id: 'nestedDestructive',
                      title: 'Destructive Action',
                      attributes: {
                        destructive: true,
                      },
                      image: Platform.select({
                        ios: 'trash',
                        android: 'ic_menu_delete',
                      }),
                    },
                  ],
                },
                {
                  id: 'share',
                  title: 'Share Action',
                  titleColor: '#46F289',
                  subtitle: 'Share action on SNS',
                  image: Platform.select({
                    ios: 'square.and.arrow.up',
                    android: 'ic_menu_share',
                  }),
                  imageColor: '#46F289',
                  state: 'on',
                },
                {
                  id: 'destructive',
                  title: 'Destructive Action',
                  attributes: {
                    destructive: true,
                  },
                  image: Platform.select({
                    ios: 'trash',
                    android: 'ic_menu_delete',
                  }),
                },
              ]}
              shouldOpenOnLongPress={false}
            >
              <View style={styles.button}>
                <Text style={styles.buttonText}>Test</Text>
              </View>
            </MenuView>
          </View>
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
  stepContainer: {
    gap: 8,
    marginBottom: 8,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  audioContainer: {
    marginVertical: 10,
  },
});
