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

interface ChatItem {
id: string;
title: string;
lastMessage: string;
timestamp: string;
unread?: boolean;
}

const mockData: ChatItem[] = [
{
    id: '1',
    title: 'John Doe',
    lastMessage: 'Hey, how are you doing today?',
    timestamp: '2:30 PM',
    unread: true,
},
{
    id: '2',
    title: 'Sarah Wilson',
    lastMessage: 'Thanks for the help yesterday!',
    timestamp: '1:15 PM',
},
{
    id: '3',
    title: 'Mike Johnson',
    lastMessage: 'See you at the meeting tomorrow',
    timestamp: 'Yesterday',
},
];

export default function HistoryScreen() {
const backgroundColor = useThemeColor({}, 'background');
const textColor = useThemeColor({}, 'text');
const iconColor = useThemeColor({}, 'icon');
const bubbleBackground = useThemeColor({}, 'bubbleBackground');

const renderChatItem = ({ item }: { item: ChatItem }) => (
    <TouchableOpacity style={[styles.chatItem, { backgroundColor: bubbleBackground }]}>
        <View style={styles.chatContent}>
            <View style={styles.chatHeader}>
                <Text style={[styles.title, { color: textColor }, item.unread && styles.unreadTitle]}>
                    {item.title}
                </Text>
                <Text style={[styles.timestamp, { color: iconColor }]}>{item.timestamp}</Text>
            </View>
            <Text style={[styles.lastMessage, { color: iconColor }]} numberOfLines={1}>
                {item.lastMessage}
            </Text>
        </View>
    </TouchableOpacity>
);

return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
        <View style={[styles.header, { backgroundColor: bubbleBackground, borderBottomColor: iconColor }]}>
            <Text style={[styles.headerTitle, { color: textColor }]}>History</Text>
        </View>
        <FlatList
            data={mockData}
            renderItem={renderChatItem}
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
chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(150, 150, 150, 0.2)',
},
chatContent: {
    flex: 1,
},
chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
},
title: {
    fontSize: 16,
    fontWeight: '400',
},
unreadTitle: {
    fontWeight: '600',
},
timestamp: {
    fontSize: 14,
},
lastMessage: {
    fontSize: 14,
},
unreadIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8,
},
});