import React, {useEffect, useMemo, useState} from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {COLORS, SIZES, SHADOWS} from '../../utils/theme';
import {useAuth} from '../../context/AuthContext';
import {cacheGet, cacheSet} from '../../services/offlineCache';
import {
  AppNotification,
  fetchUserNotifications,
  markNotificationsAsRead,
  subscribeToNotificationEvents,
} from '../../services/notificationCenter';
import BadgeIcon from '../../components/BadgeIcon';
import AppAvatar from '../../components/AppAvatar';

const CACHE_KEY_NOTIFICATIONS = 'notifications_screen';

const TYPE_CONFIG: Record<string, {icon: string; color: string; bg: string}> = {
  match: {icon: 'ES', color: '#4CAF50', bg: '#EAF8EF'},
  lesson: {icon: 'DR', color: '#E91E63', bg: '#FCE4EC'},
  rental: {icon: 'KR', color: '#2196F3', bg: '#E3F2FD'},
  review: {icon: 'PU', color: '#FF9500', bg: '#FFF3E0'},
  message: {icon: 'CH', color: COLORS.primary, bg: '#F3ECFA'},
  availability: {icon: 'MS', color: '#00A896', bg: '#E8FBF7'},
  system: {icon: 'BL', color: COLORS.gray, bg: '#F4F4F4'},
};

const timeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'az önce';
  if (mins < 60) return `${mins} dk önce`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} saat önce`;
  const days = Math.floor(hours / 24);
  return `${days} gün önce`;
};

const NotificationsScreen = ({navigation}: any) => {
  const {user} = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadNotifications();
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    const unsubscribe = subscribeToNotificationEvents(user.id, loadNotifications);
    return unsubscribe;
  }, [user?.id]);

  const loadNotifications = async () => {
    if (!user?.id) return;

    const cached = await cacheGet<AppNotification[]>(CACHE_KEY_NOTIFICATIONS);
    if (cached?.length) {
      setNotifications(cached);
    }

    try {
      const results = await fetchUserNotifications(user.id);
      setNotifications(results);
      await cacheSet(CACHE_KEY_NOTIFICATIONS, results);
    } catch (error) {
      console.error('Notifications fetch error:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  };

  const markAllRead = async () => {
    if (!user?.id) {
      return;
    }

    await markNotificationsAsRead(
      user.id,
      notifications.filter(item => !item.read).map(item => item.id),
    );
    await loadNotifications();
  };

  const unread = useMemo(
    () => notifications.filter(item => !item.read),
    [notifications],
  );
  const read = useMemo(
    () => notifications.filter(item => item.read),
    [notifications],
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <View style={styles.backIcon}>
            <BadgeIcon label=">" size={20} color={COLORS.primary} backgroundColor="transparent" />
          </View>
        </TouchableOpacity>
        <View style={{flex: 1}}>
          <Text style={styles.title}>Bildirimler</Text>
          <Text style={styles.subtitle}>{unread.length} okunmamış bildirim</Text>
        </View>
        <TouchableOpacity style={styles.markAllButton} onPress={markAllRead}>
          <BadgeIcon label="OK" size={20} color={COLORS.success} backgroundColor="#E9F8EF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {notifications.length === 0 ? (
          <View style={styles.emptyState}>
            <BadgeIcon label="BL" size={56} color={COLORS.lightGray} backgroundColor={COLORS.white} />
            <Text style={styles.emptyText}>Henüz bildirim yok</Text>
          </View>
        ) : (
          <>
            {unread.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Yeni</Text>
                {unread.map(renderNotification)}
              </View>
            ) : null}
            {read.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Önceki</Text>
                {read.map(renderNotification)}
              </View>
            ) : null}
          </>
        )}
        <View style={{height: 30}} />
      </ScrollView>
    </View>
  );
};

const renderNotification = (item: AppNotification) => {
  const config = TYPE_CONFIG[item.type] || TYPE_CONFIG.system;
  return (
    <View key={item.id} style={[styles.card, !item.read && styles.cardUnread]}>
      {item.avatar?.name ? (
        <AppAvatar
          name={item.avatar.name}
          avatarUrl={item.avatar.url}
          gender={item.avatar.gender as any}
          avatarStyle={item.avatar.style}
          avatarConfig={item.avatar.config}
          size={44}
        />
      ) : (
        <BadgeIcon label={config.icon} size={44} color={config.color} backgroundColor={config.bg} />
      )}
      <View style={styles.cardContent}>
        <View style={styles.cardTop}>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <Text style={styles.cardTime}>{timeAgo(item.time)}</Text>
        </View>
        <Text style={styles.cardDesc} numberOfLines={2}>
          {item.description}
        </Text>
      </View>
    </View>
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
  markAllButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: SIZES.xxl,
    fontWeight: '800',
    color: COLORS.primary,
  },
  subtitle: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    marginTop: 2,
  },
  list: {
    padding: SIZES.padding,
  },
  section: {
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: SIZES.lg,
    fontWeight: '800',
    color: COLORS.darkGray,
    marginBottom: 10,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 80,
  },
  emptyText: {
    marginTop: 12,
    color: COLORS.gray,
    fontSize: SIZES.md,
  },
  card: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 12,
    borderRadius: SIZES.radiusLg,
    marginBottom: 10,
    ...SHADOWS.small,
  },
  cardUnread: {
    borderWidth: 1,
    borderColor: '#E3D2F3',
  },
  cardContent: {
    flex: 1,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: SIZES.md,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  cardTime: {
    fontSize: SIZES.xs,
    color: COLORS.gray,
  },
  cardDesc: {
    marginTop: 4,
    fontSize: SIZES.sm,
    lineHeight: 18,
    color: COLORS.gray,
  },
});

export default NotificationsScreen;
