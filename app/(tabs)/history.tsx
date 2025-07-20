import React from 'react';
import {
View,
Text,
FlatList,
TouchableOpacity,
StyleSheet,
SafeAreaView,
} from 'react-native';
import { useThemeColor } from '@/hooks/useThemeColor';

interface historyItem {
id: string;
title: string;
timestamp: string;
duration: string;
}

const mockData: historyItem[] = [
{
    id: '1',
    title: 'New Conversation',
    timestamp: '2025-01-01 14:30',
    duration: '00:15:30',
},
{
    id: '2',
    title: 'New Conversation',
    timestamp: '2025-01-01 13:15',
    duration: '00:10:00',
},
{
    id: '3',
    title: 'New Transcription',
    timestamp: '2025-01-01 12:00',
    duration: '00:05:00',
},
];

export default function historyScreen() {
const backgroundColor = useThemeColor({}, 'background');
const textColor = useThemeColor({}, 'text');
const iconColor = useThemeColor({}, 'icon');

const renderHistoryItem = ({ item }: { item: historyItem }) => (
    <TouchableOpacity style={[styles.historyItem, { backgroundColor: backgroundColor }]}>
        <View style={styles.historyContent}>
            <Text style={[styles.title, { color: textColor }]}>
                {item.title}
            </Text>
            <View style={styles.messageRow}>
                <Text style={[styles.duration, { color: iconColor }]} numberOfLines={1}>
                    {item.timestamp}
                </Text>
                <Text style={[styles.timestamp, { color: iconColor }]}>{item.duration}</Text>
            </View>
        </View>
    </TouchableOpacity>
);

return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
        <View style={[styles.header, { backgroundColor: backgroundColor, borderBottomColor: iconColor }]}>
            <Text style={[styles.headerTitle, { color: textColor }]}>History</Text>
        </View>
        <FlatList
            data={mockData}
            renderItem={renderHistoryItem}
            keyExtractor={(item) => item.id}
            style={styles.list}
            showsVerticalScrollIndicator={false}
        />
    </SafeAreaView>
);
}

const styles = StyleSheet.create({
container: {
    flex: 1,
},
header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
},
headerTitle: {
    fontSize: 34,
    fontWeight: 'bold',
},
list: {
    flex: 1,
},
historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(150, 150, 150, 0.2)',
},
historyContent: {
    flex: 1,
},
messageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
},
historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
},
title: {
    fontSize: 16,
    fontWeight: 'bold',
},
timestamp: {
    fontSize: 14,
},
duration: {
    fontSize: 14,
    flex: 1,
    marginRight: 8,
},
});