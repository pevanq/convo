import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Alert, SafeAreaView, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { supabase } from '@/utils/supabase';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useThemeColor } from '@/hooks/useThemeColor';
import { IconSymbol } from '@/components/ui/IconSymbol';

export default function SettingsScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const tintColor = useThemeColor({}, 'tint');
  const iconColor = useThemeColor({}, 'icon');
  const bubbleBackground = useThemeColor({}, 'bubbleBackground');

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              console.log('Attempting to sign out...');
              
              // First sign out the user
              await supabase.auth.signOut({ scope: 'global' });
              console.log('User signed out');
              
            } catch (error) {
              console.error('Error signing out:', error);
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: textColor }]}>Settings</Text>
        </View>

        <View style={[styles.section, { backgroundColor: bubbleBackground }]}>
          <Text style={[styles.sectionHeader, { color: textColor }]}>Account</Text>
          
          <TouchableOpacity 
            style={styles.settingItem}
            onPress={handleLogout}
          >
            <View style={styles.settingContent}>
              <IconSymbol name="rectangle.portrait.and.arrow.right" size={22} color={iconColor} />
              <Text style={[styles.settingText, { color: textColor }]}>Logout</Text>
            </View>
            <IconSymbol name="chevron.right" size={18} color={iconColor} />
          </TouchableOpacity>
        </View>

        {/* Uncomment the following sections to add more settings */}
        {/* <View style={[styles.section, { backgroundColor: bubbleBackground }]}>
          <Text style={[styles.sectionHeader, { color: textColor }]}>App</Text>
          
          <TouchableOpacity style={styles.settingItem}>
            <View style={styles.settingContent}>
              <IconSymbol name="bell.fill" size={22} color={iconColor} />
              <Text style={[styles.settingText, { color: textColor }]}>Notifications</Text>
            </View>
            <IconSymbol name="chevron.right" size={18} color={iconColor} />
          </TouchableOpacity>
          
          <View style={styles.separator} />
          
          <TouchableOpacity style={styles.settingItem}>
            <View style={styles.settingContent}>
              <IconSymbol name="lock.fill" size={22} color={iconColor} />
              <Text style={[styles.settingText, { color: textColor }]}>Privacy</Text>
            </View>
            <IconSymbol name="chevron.right" size={18} color={iconColor} />
          </TouchableOpacity>
        </View>

        <View style={[styles.section, { backgroundColor: bubbleBackground }]}>
          <Text style={[styles.sectionHeader, { color: textColor }]}>About</Text>
          
          <TouchableOpacity style={styles.settingItem}>
            <View style={styles.settingContent}>
              <IconSymbol name="info.circle.fill" size={22} color={iconColor} />
              <Text style={[styles.settingText, { color: textColor }]}>App Info</Text>
            </View>
            <IconSymbol name="chevron.right" size={18} color={iconColor} />
          </TouchableOpacity>
          
          <View style={styles.separator} />
          
          <TouchableOpacity style={styles.settingItem}>
            <View style={styles.settingContent}>
              <IconSymbol name="doc.text.fill" size={22} color={iconColor} />
              <Text style={[styles.settingText, { color: textColor }]}>Terms of Service</Text>
            </View>
            <IconSymbol name="chevron.right" size={18} color={iconColor} />
          </TouchableOpacity>
          
          <View style={styles.separator} />
          
          <TouchableOpacity style={styles.settingItem}>
            <View style={styles.settingContent}>
              <IconSymbol name="hand.raised.fill" size={22} color={iconColor} />
              <Text style={[styles.settingText, { color: textColor }]}>Privacy Policy</Text>
            </View>
            <IconSymbol name="chevron.right" size={18} color={iconColor} />
          </TouchableOpacity>
        </View> */}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    marginBottom: 8,
  },
  section: {
    borderRadius: 12,
    marginBottom: 20,
    overflow: 'hidden',
  },
  sectionHeader: {
    fontSize: 17,
    fontWeight: '600',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  settingContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingText: {
    fontSize: 17,
    marginLeft: 12,
  },
  separator: {
    height: 1,
    marginLeft: 54,
    backgroundColor: 'rgba(150, 150, 150, 0.2)',
  },
});
