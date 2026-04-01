import React, {useEffect, useState} from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {COLORS, SHADOWS, SIZES} from '../../utils/theme';
import {useAuth} from '../../context/AuthContext';
import {supabase} from '../../services/supabase';
import BadgeIcon from '../../components/BadgeIcon';
import Input from '../../components/Input';

const ChatConversationScreen = ({navigation, route}: any) => {
  const {threadId, peerName} = route.params;
  const {user} = useAuth();
  const [messages, setMessages] = useState<any[]>([]);
  const [draft, setDraft] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchMessages();
    markThreadAsRead();
  }, [threadId]);

  const fetchMessages = async () => {
    try {
      const {data} = await supabase
        .from('chat_messages')
        .select('*, sender:profiles!sender_id(full_name)')
        .eq('thread_id', threadId)
        .order('created_at', {ascending: true});
      if (data) {
        setMessages(data);
      }
    } catch (e) {
      console.error('Chat message fetch error:', e);
    }
  };

  const markThreadAsRead = async () => {
    if (!user?.id) {
      return;
    }

    try {
      const {data: thread} = await supabase
        .from('chat_threads')
        .select('id, user_a, user_b')
        .eq('id', threadId)
        .single();

      if (!thread) {
        return;
      }

      await supabase
        .from('chat_threads')
        .update(
          thread.user_a === user.id
            ? {read_by_user_a_at: new Date().toISOString()}
            : {read_by_user_b_at: new Date().toISOString()},
        )
        .eq('id', threadId);
    } catch (e) {
      console.error('Chat read error:', e);
    }
  };

  const sendMessage = async () => {
    const content = draft.trim();
    if (!content) {
      return;
    }

    try {
      await supabase.from('chat_messages').insert({
        thread_id: threadId,
        sender_id: user?.id,
        content,
      });
      setDraft('');
      fetchMessages();
      markThreadAsRead();
    } catch (e) {
      console.error('Chat send error:', e);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchMessages();
    setRefreshing(false);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <View style={styles.backIcon}>
            <BadgeIcon label=">" size={20} color={COLORS.primary} backgroundColor="transparent" />
          </View>
        </TouchableOpacity>
        <View style={{flex: 1}}>
          <Text style={styles.title}>{peerName || 'Sohbet'}</Text>
          <Text style={styles.subtitle}>SportMate mesajlaşması</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.messages}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}>
        {messages.length === 0 ? (
          <View style={styles.emptyState}>
            <BadgeIcon label="CH" size={58} color={COLORS.lightGray} backgroundColor={COLORS.white} />
            <Text style={styles.emptyText}>Henüz mesaj yok. İlk mesajı sen gönder.</Text>
          </View>
        ) : (
          messages.map(message => {
            const isMine = message.sender_id === user?.id;
            return (
              <View
                key={message.id}
                style={[
                  styles.messageBubble,
                  isMine ? styles.messageMine : styles.messageOther,
                ]}>
                <Text style={[styles.messageText, isMine && styles.messageTextMine]}>
                  {message.content}
                </Text>
                <Text style={[styles.messageMeta, isMine && styles.messageMetaMine]}>
                  {message.sender?.full_name || 'SportMate'} •{' '}
                  {new Date(message.created_at).toLocaleTimeString('tr-TR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>

      <View style={styles.composer}>
        <Input
          placeholder="Mesajını yaz"
          value={draft}
          onChangeText={setDraft}
          icon="text"
        />
        <TouchableOpacity style={styles.sendButton} onPress={sendMessage}>
          <BadgeIcon label=">" size={20} color={COLORS.white} backgroundColor="transparent" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 58,
    paddingHorizontal: SIZES.padding,
    paddingBottom: 14,
    backgroundColor: COLORS.white,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3ECFA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    transform: [{rotate: '180deg'}],
  },
  title: {
    fontSize: SIZES.xl,
    fontWeight: '800',
    color: COLORS.primary,
  },
  subtitle: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    marginTop: 2,
  },
  messages: {
    padding: SIZES.padding,
    paddingBottom: 120,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 90,
  },
  emptyText: {
    marginTop: 14,
    color: COLORS.gray,
    fontSize: SIZES.md,
  },
  messageBubble: {
    maxWidth: '82%',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 10,
    ...SHADOWS.small,
  },
  messageMine: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primary,
  },
  messageOther: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.white,
  },
  messageText: {
    color: COLORS.darkGray,
    fontSize: SIZES.md,
    lineHeight: 20,
  },
  messageTextMine: {
    color: COLORS.white,
  },
  messageMeta: {
    marginTop: 8,
    fontSize: SIZES.xs,
    color: COLORS.gray,
  },
  messageMetaMine: {
    color: 'rgba(255,255,255,0.72)',
  },
  composer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: SIZES.padding,
    paddingTop: 12,
    paddingBottom: 24,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default ChatConversationScreen;
