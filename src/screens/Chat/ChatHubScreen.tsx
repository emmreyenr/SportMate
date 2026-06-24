import React, {useEffect, useMemo, useState} from 'react';
import {
  Alert,
  Modal,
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
import {cacheGet, cacheSet} from '../../services/offlineCache';
import BadgeIcon from '../../components/BadgeIcon';
import AppAvatar from '../../components/AppAvatar';
import Input from '../../components/Input';
import Button from '../../components/Button';

type HubTab = 'threads' | 'posts';
type PickerType = 'sport' | 'date' | 'time' | null;
const CACHE_KEY_THREADS = 'chat_hub_threads';
const CACHE_KEY_POSTS = 'chat_hub_posts';

const SPORT_OPTIONS = [
  'Futbol',
  'Basketbol',
  'Tenis',
  'Voleybol',
  'Yüzme',
  'Koşu',
  'Bisiklet',
  'Fitness',
];

const TIME_OPTIONS = [
  '07:00 - 09:00',
  '09:00 - 11:00',
  '12:00 - 14:00',
  '14:00 - 16:00',
  '17:00 - 19:00',
  '19:00 - 21:00',
  '21:00 - 23:00',
];

const toDisplaySport = (sport?: string) => {
  if (!sport) {
    return '';
  }

  const normalized = sport.trim().toLowerCase();
  return (
    SPORT_OPTIONS.find(option => option.toLowerCase() === normalized) ||
    sport.charAt(0).toUpperCase() + sport.slice(1)
  );
};

const ChatHubScreen = ({navigation, route}: any) => {
  const {user, profile} = useAuth();
  const [activeTab, setActiveTab] = useState<HubTab>('threads');
  const [threads, setThreads] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showPostModal, setShowPostModal] = useState(false);
  const [postSport, setPostSport] = useState('');
  const [postDate, setPostDate] = useState('');
  const [postTime, setPostTime] = useState('');
  const [postLocation, setPostLocation] = useState('');
  const [postNote, setPostNote] = useState('');
  const [openPicker, setOpenPicker] = useState<PickerType>(null);

  useEffect(() => {
    fetchHubData();
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    const channel = supabase
      .channel(`chat-hub-${user.id}`)
      .on('postgres_changes', {event: '*', schema: 'public', table: 'chat_threads'}, fetchHubData)
      .on('postgres_changes', {event: '*', schema: 'public', table: 'chat_messages'}, fetchHubData)
      .on('postgres_changes', {event: '*', schema: 'public', table: 'availability_posts'}, fetchHubData)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  useEffect(() => {
    const composeUserId = route.params?.composeUserId;
    if (composeUserId && user?.id) {
      ensureThreadWithUser(composeUserId, route.params?.composeUserName || 'SportMate Üyesi');
      navigation.setParams({
        composeUserId: undefined,
        composeUserName: undefined,
      });
    }
  }, [navigation, route.params, user?.id]);

  const fetchHubData = async () => {
    if (!user?.id) {
      return;
    }

    try {
      const [cachedThreads, cachedPosts] = await Promise.all([
        cacheGet<any[]>(CACHE_KEY_THREADS),
        cacheGet<any[]>(CACHE_KEY_POSTS),
      ]);

      if (cachedThreads?.length) {
        setThreads(cachedThreads);
      }
      if (cachedPosts?.length) {
        setPosts(cachedPosts);
      }

      const {data: threadRows} = await supabase
        .from('chat_threads')
        .select('*')
        .or(`user_a.eq.${user.id},user_b.eq.${user.id}`)
        .order('updated_at', {ascending: false});

      if (threadRows) {
        const peerIds = threadRows.map(thread =>
          thread.user_a === user.id ? thread.user_b : thread.user_a,
        );
        const uniquePeerIds = Array.from(new Set(peerIds));
        const {data: peerProfiles} =
          uniquePeerIds.length > 0
            ? await supabase
                .from('profiles')
                .select(
                  'id, full_name, avatar_url, avatar_style, avatar_config, gender, privacy_settings',
                )
                .in('id', uniquePeerIds)
            : {data: []};

        const peerMap = Object.fromEntries(
          (peerProfiles || []).map(peer => [peer.id, peer]),
        );

        const mappedThreads = threadRows.map(thread => {
            const peerId = thread.user_a === user.id ? thread.user_b : thread.user_a;
            const readAt =
              thread.user_a === user.id
                ? thread.read_by_user_a_at
                : thread.read_by_user_b_at;
            return {
              ...thread,
              peer: peerMap[peerId],
              isUnread:
                Boolean(thread.last_message) &&
                (!readAt ||
                  new Date(readAt).getTime() < new Date(thread.updated_at).getTime()),
            };
          });
        setThreads(mappedThreads);
        await cacheSet(CACHE_KEY_THREADS, mappedThreads);
      }

      const {data: postRows} = await supabase
        .from('availability_posts')
        .select(
          '*, user:profiles!user_id(id, full_name, avatar_url, avatar_style, avatar_config, gender, privacy_settings)',
        )
        .eq('status', 'active')
        .order('created_at', {ascending: false});

      if (postRows) {
        const visiblePosts = postRows.filter(
          post =>
            post.user_id === user.id ||
            post.user?.privacy_settings?.show_availability !== false,
        );
        setPosts(visiblePosts);
        await cacheSet(CACHE_KEY_POSTS, visiblePosts);
      }
    } catch (e) {
      console.error('Chat hub fetch error:', e);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchHubData();
    setRefreshing(false);
  };

  const ensureThreadWithUser = async (otherUserId: string, otherUserName: string) => {
    if (!user?.id) {
      return;
    }

    if (otherUserId === user.id) {
      Alert.alert('Bilgi', 'Kendinle sohbet başlatamazsın.');
      return;
    }

    try {
      const {data: existing} = await supabase
        .from('chat_threads')
        .select('*')
        .or(
          `and(user_a.eq.${user.id},user_b.eq.${otherUserId}),and(user_a.eq.${otherUserId},user_b.eq.${user.id})`,
        )
        .maybeSingle();

      let thread = existing;

      if (!thread) {
        const {data: created, error} = await supabase
          .from('chat_threads')
          .insert({
            user_a: user.id,
            user_b: otherUserId,
            title: otherUserName,
            context_type: 'direct',
            read_by_user_a_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (error) {
          throw error;
        }
        thread = created;
      }

      navigation.navigate('ChatConversation', {
        threadId: thread.id,
        peerName: otherUserName,
        peerId: otherUserId,
      });
    } catch (e: any) {
      Alert.alert('Sohbet Hatası', e.message || 'Sohbet açılamadı.');
    }
  };

  const handleCreatePost = async () => {
    if (!postSport || !postDate || !postTime) {
      Alert.alert('Eksik Bilgi', 'Spor, tarih ve saat alanlarını doldur.');
      return;
    }

    try {
      const payload = {
        user_id: user?.id,
        sport: postSport,
        available_date: postDate,
        time_label: postTime,
        location: postLocation,
        note: postNote,
      };
      const {data: createdPost, error} = await supabase
        .from('availability_posts')
        .insert(payload)
        .select()
        .single();

      if (error) {
        throw error;
      }

      if (createdPost) {
        setPosts(prev => [
          {
            ...createdPost,
            user: {
              id: user?.id,
              full_name: profile?.full_name,
              avatar_url: profile?.avatar_url,
              avatar_style: profile?.avatar_style,
              avatar_config: profile?.avatar_config,
              gender: profile?.gender,
              privacy_settings: profile?.privacy_settings,
            },
          },
          ...prev,
        ]);
      }

      setPostDate('');
      setPostTime('');
      setPostLocation('');
      setPostNote('');
      setPostSport('');
      setOpenPicker(null);
      setShowPostModal(false);
      Alert.alert('Yayınlandı', 'Müsaitlik ilanınız paylaşıldı.');
    } catch (e: any) {
      Alert.alert('İlan Hatası', e.message || 'İlan oluşturulamadı.');
    }
  };

  const threadEmptyText = useMemo(
    () =>
      activeTab === 'threads'
        ? 'Henüz sohbet başlamadı. Bir partner ya da eğitmen profiline girip mesaj atabilirsin.'
        : 'Henüz aktif müsaitlik ilanı yok.',
    [activeTab],
  );
  const unreadThreads = threads.filter(thread => thread.isUnread);
  const readThreads = threads.filter(thread => !thread.isUnread);
  const dateOptions = useMemo(
    () =>
      Array.from({length: 7}, (_, index) => {
        const date = new Date();
        date.setDate(date.getDate() + index);
        return {
          value: date.toISOString().slice(0, 10),
          label: date.toLocaleDateString('tr-TR', {
            day: '2-digit',
            month: 'long',
            weekday: 'short',
          }),
        };
      }),
    [],
  );

  const renderThreadCard = (thread: any) => (
    <TouchableOpacity
      key={thread.id}
      style={[styles.card, thread.isUnread && styles.cardUnread]}
      onPress={() =>
      navigation.navigate('ChatConversation', {
          threadId: thread.id,
          peerName: thread.peer?.full_name || thread.title || 'Sohbet',
          peerId: thread.peer?.id,
        })
      }>
      <AppAvatar
        name={thread.peer?.full_name || thread.title}
        avatarUrl={thread.peer?.avatar_url}
        avatarStyle={thread.peer?.avatar_style}
        avatarConfig={thread.peer?.avatar_config}
        gender={thread.peer?.gender}
        size={54}
      />
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle}>
          {thread.peer?.full_name || thread.title || 'SportMate Sohbeti'}
        </Text>
        <Text style={styles.cardSubtitle} numberOfLines={2}>
          {thread.last_message || 'Henüz mesaj yok. İlk mesajı sen gönder.'}
        </Text>
      </View>
      {thread.isUnread ? <View style={styles.unreadDot} /> : null}
      <BadgeIcon label=">" size={18} color={COLORS.primary} backgroundColor="transparent" />
    </TouchableOpacity>
  );

  const SelectorField = ({
    icon,
    label,
    value,
    picker,
  }: {
    icon: string;
    label: string;
    value: string;
    picker: Exclude<PickerType, null>;
  }) => {
    const isOpen = openPicker === picker;
    return (
      <TouchableOpacity
        style={[styles.selectorField, isOpen && styles.selectorFieldActive]}
        onPress={() => setOpenPicker(isOpen ? null : picker)}>
        <View style={styles.selectorLeft}>
          <BadgeIcon label={icon} size={20} color={COLORS.primary} backgroundColor="#F3ECFA" />
          <Text style={[styles.selectorText, !value && styles.selectorPlaceholder]}>
            {value || label}
          </Text>
        </View>
        <BadgeIcon label=">" size={16} color={COLORS.gray} backgroundColor="transparent" />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Sohbetler</Text>
        <Text style={styles.subtitle}>Partnerlerin ve hocalarınla aynı akışta buluş</Text>
      </View>

      <View style={styles.tabs}>
        {[
          {key: 'threads', label: 'Sohbetler', icon: 'CH'},
          {key: 'posts', label: 'Müsaitlik', icon: 'MS'},
        ].map(item => {
          const isActive = activeTab === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              style={[styles.tab, isActive && styles.tabActive]}
              onPress={() => setActiveTab(item.key as HubTab)}>
              <BadgeIcon
                label={item.icon}
                size={22}
                color={isActive ? COLORS.white : COLORS.primary}
                backgroundColor={isActive ? 'rgba(255,255,255,0.16)' : '#F1E8FA'}
              />
              <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {activeTab === 'posts' ? (
        <TouchableOpacity style={styles.postButton} onPress={() => setShowPostModal(true)}>
          <BadgeIcon label="+" size={22} color={COLORS.white} backgroundColor="rgba(255,255,255,0.18)" />
          <Text style={styles.postButtonText}>Müsaitlik İlanı Aç</Text>
        </TouchableOpacity>
      ) : null}

      <ScrollView
        style={styles.body}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {activeTab === 'threads' ? (
          threads.length === 0 ? (
            <View style={styles.emptyState}>
              <BadgeIcon label="CH" size={56} color={COLORS.lightGray} backgroundColor={COLORS.white} />
              <Text style={styles.emptyText}>{threadEmptyText}</Text>
            </View>
          ) : (
            <>
              {unreadThreads.length > 0 ? (
                <View style={styles.groupSection}>
                  <Text style={styles.groupTitle}>Okunmamış</Text>
                  {unreadThreads.map(renderThreadCard)}
                </View>
              ) : null}
              {readThreads.length > 0 ? (
                <View style={styles.groupSection}>
                  <Text style={styles.groupTitle}>Okunmuş</Text>
                  {readThreads.map(renderThreadCard)}
                </View>
              ) : null}
            </>
          )
        ) : posts.length === 0 ? (
          <View style={styles.emptyState}>
            <BadgeIcon label="MS" size={56} color={COLORS.lightGray} backgroundColor={COLORS.white} />
            <Text style={styles.emptyText}>{threadEmptyText}</Text>
          </View>
        ) : (
          posts.map(post => (
            <View key={post.id} style={styles.card}>
              <AppAvatar
                name={post.user?.full_name}
                avatarUrl={post.user?.avatar_url}
                avatarStyle={post.user?.avatar_style}
                avatarConfig={post.user?.avatar_config}
                gender={post.user?.gender}
                size={54}
              />
              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>{post.user?.full_name || 'SportMate Üyesi'}</Text>
                <Text style={styles.postMeta}>
                  {toDisplaySport(post.sport)} • {post.available_date} • {post.time_label}
                </Text>
                {post.location ? <Text style={styles.cardSubtitle}>{post.location}</Text> : null}
                {post.note ? (
                  <Text style={styles.cardSubtitle} numberOfLines={2}>
                    {post.note}
                  </Text>
                ) : null}
              </View>
              <TouchableOpacity
                style={styles.messageMini}
                onPress={() =>
                  ensureThreadWithUser(
                    post.user_id,
                    post.user?.full_name || 'SportMate Üyesi',
                  )
                }>
                <BadgeIcon label="CH" size={18} color={COLORS.white} backgroundColor="transparent" />
              </TouchableOpacity>
            </View>
          ))
        )}
        <View style={{height: 28}} />
      </ScrollView>

      <Modal
        visible={showPostModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPostModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Müsaitlik İlanı</Text>
            <SelectorField
              icon="DR"
              label="Spor dalı seç"
              value={postSport}
              picker="sport"
            />
            {openPicker === 'sport' ? (
              <View style={styles.optionPanel}>
                {SPORT_OPTIONS.map(option => (
                  <TouchableOpacity
                    key={option}
                    style={[styles.optionRow, postSport === option && styles.optionRowActive]}
                    onPress={() => {
                      setPostSport(option);
                      setOpenPicker(null);
                    }}>
                    <Text style={styles.optionRowText}>{option}</Text>
                    {postSport === option ? (
                      <BadgeIcon
                        label="OK"
                        size={16}
                        color={COLORS.success}
                        backgroundColor="#E8F8EE"
                      />
                    ) : null}
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}

            <SelectorField
              icon="MS"
              label="Tarih seç"
              value={
                postDate
                  ? dateOptions.find(option => option.value === postDate)?.label || postDate
                  : ''
              }
              picker="date"
            />
            {openPicker === 'date' ? (
              <View style={styles.optionPanel}>
                {dateOptions.map(option => (
                  <TouchableOpacity
                    key={option.value}
                    style={[styles.optionRow, postDate === option.value && styles.optionRowActive]}
                    onPress={() => {
                      setPostDate(option.value);
                      setOpenPicker(null);
                    }}>
                    <Text style={styles.optionRowText}>{option.label}</Text>
                    {postDate === option.value ? (
                      <BadgeIcon
                        label="OK"
                        size={16}
                        color={COLORS.success}
                        backgroundColor="#E8F8EE"
                      />
                    ) : null}
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}

            <SelectorField
              icon="CH"
              label="Saat aralığı seç"
              value={postTime}
              picker="time"
            />
            {openPicker === 'time' ? (
              <View style={styles.optionPanel}>
                {TIME_OPTIONS.map(option => (
                  <TouchableOpacity
                    key={option}
                    style={[styles.optionRow, postTime === option && styles.optionRowActive]}
                    onPress={() => {
                      setPostTime(option);
                      setOpenPicker(null);
                    }}>
                    <Text style={styles.optionRowText}>{option}</Text>
                    {postTime === option ? (
                      <BadgeIcon
                        label="OK"
                        size={16}
                        color={COLORS.success}
                        backgroundColor="#E8F8EE"
                      />
                    ) : null}
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}
            <Input
              placeholder="Konum"
              value={postLocation}
              onChangeText={setPostLocation}
              icon="information-outline"
            />
            <Input
              placeholder="Notunu yaz"
              value={postNote}
              onChangeText={setPostNote}
              icon="text"
              multiline
            />
            <Button title="İLANI PAYLAŞ" onPress={handleCreatePost} />
            <View style={{height: 8}} />
            <Button
              title="VAZGEÇ"
              variant="outline"
              onPress={() => setShowPostModal(false)}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 18,
    paddingHorizontal: SIZES.padding,
    backgroundColor: COLORS.white,
  },
  title: {
    fontSize: SIZES.xxl,
    fontWeight: '800',
    color: COLORS.primary,
  },
  subtitle: {
    marginTop: 4,
    fontSize: SIZES.sm,
    color: COLORS.gray,
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: SIZES.padding,
    paddingTop: 12,
    gap: 10,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: SIZES.radiusLg,
    backgroundColor: COLORS.white,
  },
  tabActive: {
    backgroundColor: COLORS.primary,
  },
  tabText: {
    fontSize: SIZES.sm,
    fontWeight: '700',
    color: COLORS.primary,
  },
  tabTextActive: {
    color: COLORS.white,
  },
  postButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: SIZES.padding,
    marginTop: 14,
    backgroundColor: COLORS.secondary,
    borderRadius: SIZES.radius,
    paddingVertical: 12,
    ...SHADOWS.small,
  },
  postButtonText: {
    color: COLORS.black,
    fontWeight: '800',
    fontSize: SIZES.md,
  },
  body: {
    paddingHorizontal: SIZES.padding,
    paddingTop: 14,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 72,
    paddingHorizontal: 24,
  },
  emptyText: {
    marginTop: 14,
    textAlign: 'center',
    color: COLORS.gray,
    fontSize: SIZES.md,
    lineHeight: 22,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    padding: 14,
    marginBottom: 12,
    ...SHADOWS.small,
  },
  cardUnread: {
    borderWidth: 1.5,
    borderColor: '#E2C0FF',
  },
  cardContent: {
    flex: 1,
    marginLeft: 12,
  },
  cardTitle: {
    fontSize: SIZES.md,
    fontWeight: '800',
    color: COLORS.darkGray,
  },
  cardSubtitle: {
    marginTop: 4,
    fontSize: SIZES.sm,
    color: COLORS.gray,
    lineHeight: 19,
  },
  postMeta: {
    marginTop: 4,
    color: COLORS.primary,
    fontSize: SIZES.xs,
    fontWeight: '700',
  },
  messageMini: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  groupSection: {
    marginBottom: 6,
  },
  groupTitle: {
    marginBottom: 8,
    color: COLORS.primary,
    fontSize: SIZES.sm,
    fontWeight: '800',
  },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.secondary,
    marginRight: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17,17,17,0.32)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 18,
    paddingBottom: 30,
  },
  selectorField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 12,
  },
  selectorFieldActive: {
    borderColor: COLORS.primary,
  },
  selectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  selectorText: {
    color: COLORS.black,
    fontSize: SIZES.md,
    fontWeight: '600',
  },
  selectorPlaceholder: {
    color: COLORS.gray,
    fontWeight: '500',
  },
  optionPanel: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    marginTop: -2,
    marginBottom: 12,
    paddingVertical: 6,
    ...SHADOWS.small,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  optionRowActive: {
    backgroundColor: '#FAF4FF',
  },
  optionRowText: {
    color: COLORS.darkGray,
    fontSize: SIZES.sm,
    fontWeight: '700',
  },
  modalTitle: {
    fontSize: SIZES.xl,
    fontWeight: '800',
    color: COLORS.darkGray,
    marginBottom: 12,
  },
});

export default ChatHubScreen;
