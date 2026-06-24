import React, {useCallback, useEffect, useMemo, useState} from 'react';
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
import {supabase} from '../../services/supabase';
import {cacheGet, cacheSet} from '../../services/offlineCache';
import {fetchActivityFeed} from '../../services/activityFeed';
import {
  fetchUserNotifications,
  subscribeToNotificationEvents,
} from '../../services/notificationCenter';
import SportCard from '../../components/SportCard';
import BadgeIcon from '../../components/BadgeIcon';
import AppAvatar from '../../components/AppAvatar';

const WEEKLY_GOALS = [
  {id: '1', icon: 'KS', label: 'Koşu', target: 3, done: 2},
  {id: '2', icon: 'FN', label: 'Fitness', target: 4, done: 4},
  {id: '3', icon: 'FT', label: 'Futbol', target: 2, done: 1},
  {id: '4', icon: 'TN', label: 'Tenis', target: 1, done: 0},
];

const QUICK_MATCH = [
  {sport: 'Futbol', icon: 'FT', color: '#4CAF50'},
  {sport: 'Basketbol', icon: 'BS', color: '#FF9800'},
  {sport: 'Tenis', icon: 'TN', color: '#E91E63'},
  {sport: 'Voleybol', icon: 'VL', color: '#2196F3'},
];

const SPORT_FILTERS = ['Tümü', 'Futbol', 'Basketbol', 'Tenis', 'Voleybol'];
const LEVEL_FILTERS = ['Tümü', 'Başlangıç', 'Orta', 'İleri'];
const CACHE_KEY_USERS = 'home_partner_suggestions';
const CACHE_KEY_HOME_NOTIFICATIONS = 'home_notifications_preview';
const CACHE_KEY_HOME_FEED = 'home_feed_preview';

const quickActions = [
  {id: 'notifications', title: 'Bildirimler', icon: 'BL', screen: 'Notifications', color: COLORS.primary},
  {id: 'map', title: 'Harita', icon: 'HR', screen: 'MapView', color: '#1E88E5'},
  {id: 'feed', title: 'Akış', icon: 'AK', screen: 'ActivityFeed', color: '#FF9800'},
  {id: 'calendar', title: 'Takvim', icon: 'CAL', screen: 'Calendar', color: '#00A896'},
];

const HomeScreen = ({navigation}: any) => {
  const {profile, user} = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [matchingStatus, setMatchingStatus] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedSport, setSelectedSport] = useState('Tümü');
  const [selectedLevel, setSelectedLevel] = useState('Tümü');
  const [notifications, setNotifications] = useState<any[]>([]);
  const [feedHighlights, setFeedHighlights] = useState<any[]>([]);

  const openNotifications = useCallback(() => {
    navigation.push('Notifications');
  }, [navigation]);

  useEffect(() => {
    let isMounted = true;
    let feedTimeout: ReturnType<typeof setTimeout> | undefined;

    if (!user?.id && !profile?.id) {
      return;
    }

    loadHomeData();
    feedTimeout = setTimeout(() => {
      if (isMounted) {
        loadFeed();
      }
    }, 350);

    return () => {
      isMounted = false;
      if (feedTimeout) {
        clearTimeout(feedTimeout);
      }
    };
  }, [user?.id, profile?.id]);

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    const unsubscribe = subscribeToNotificationEvents(user.id, () => {
      loadNotifications();
    });

    return unsubscribe;
  }, [user?.id]);

  const loadHomeData = async () => {
    await Promise.all([fetchUsers(), loadNotifications()]);
  };

  const fetchUsers = async () => {
    try {
      const cached = await cacheGet<any[]>(CACHE_KEY_USERS);
      if (cached?.length) {
        setUsers(cached);
      }

      const {data} = await supabase
        .from('profiles')
        .select(
          'id, full_name, sport_level, trust_score, favorite_sports, avatar_url, gender, avatar_style',
        )
        .neq('id', profile?.id ?? '')
        .eq('role', 'user')
        .order('trust_score', {ascending: false})
        .limit(8);
      if (data) {
        setUsers(data);
        await cacheSet(CACHE_KEY_USERS, data);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const loadNotifications = async () => {
    if (!user?.id) {
      return;
    }

    const cached = await cacheGet<any[]>(CACHE_KEY_HOME_NOTIFICATIONS);
    if (cached?.length) {
      setNotifications(cached);
      setUnreadCount(cached.filter(item => !item.read).length);
    }

    try {
      const items = await fetchUserNotifications(user.id);
      setNotifications(items.slice(0, 2));
      setUnreadCount(items.filter(item => !item.read).length);
      await cacheSet(CACHE_KEY_HOME_NOTIFICATIONS, items.slice(0, 2));
    } catch (error) {
      console.error('Home notification error:', error);
    }
  };

  const loadFeed = async () => {
    const cached = await cacheGet<any[]>(CACHE_KEY_HOME_FEED);
    if (cached?.length) {
      setFeedHighlights(cached);
    }

    try {
      const items = await fetchActivityFeed();
      const preview = items.slice(0, 2);
      setFeedHighlights(preview);
      await cacheSet(CACHE_KEY_HOME_FEED, preview);
    } catch (error) {
      console.error('Home feed error:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadHomeData();
    setRefreshing(false);
  };

  const startMatching = (sport: string) => {
    setMatchingStatus(`${sport} partneri aranıyor...`);
    setTimeout(() => setMatchingStatus(null), 2500);
  };

  const filteredUsers = useMemo(
    () =>
      users.filter(userItem => {
        const sportMatch =
          selectedSport === 'Tümü' ||
          (userItem.favorite_sports && userItem.favorite_sports.includes(selectedSport));
        const levelMatch =
          selectedLevel === 'Tümü' || userItem.sport_level === selectedLevel;
        return sportMatch && levelMatch;
      }),
    [selectedLevel, selectedSport, users],
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Merhaba,</Text>
          <Text style={styles.name}>{profile?.full_name || 'Sporcu'} 👋</Text>
          <Text style={styles.headerMeta}>
            {unreadCount > 0
              ? `${unreadCount} yeni bildirim seni bekliyor`
              : 'Bugün yeni bağlantılar kurmaya hazır mısın?'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.notifButton}
          onPress={openNotifications}>
          <BadgeIcon label="BL" size={26} color={COLORS.primary} backgroundColor="#F3ECFA" />
          {unreadCount > 0 ? (
            <View style={styles.notifBadge}>
              <Text style={styles.notifBadgeText}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View style={styles.quickActionGrid}>
          {quickActions.map(action => (
            <TouchableOpacity
              key={action.id}
              style={styles.quickActionCard}
              onPress={() => {
                if (action.screen === 'Notifications') {
                  openNotifications();
                  return;
                }
                navigation.navigate(action.screen);
              }}>
              <BadgeIcon
                label={action.icon}
                size={34}
                color={COLORS.white}
                backgroundColor={action.color}
              />
              <Text style={styles.quickActionTitle}>{action.title}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {matchingStatus ? (
          <View style={styles.matchBanner}>
            <BadgeIcon label="..." size={26} color={COLORS.white} backgroundColor="rgba(255,255,255,0.16)" />
            <Text style={styles.matchBannerText}>{matchingStatus}</Text>
          </View>
        ) : (
          <View style={styles.quickMatch}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>⚡ Hızlı Eşleşme</Text>
              <TouchableOpacity onPress={() => navigation.navigate('MapView')}>
                <Text style={styles.sectionLink}>Haritada gör</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {QUICK_MATCH.map(item => (
                <TouchableOpacity
                  key={item.sport}
                  style={[styles.quickItem, {borderColor: item.color}]}
                  onPress={() => startMatching(item.sport)}>
                  <View style={[styles.quickIcon, {backgroundColor: item.color}]}>
                    <BadgeIcon
                      label={item.icon}
                      size={30}
                      color={COLORS.white}
                      backgroundColor="rgba(255,255,255,0.12)"
                    />
                  </View>
                  <Text style={styles.quickLabel}>{item.sport}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>🔔 Canlı Bildirimler</Text>
            <TouchableOpacity onPress={openNotifications}>
              <Text style={styles.sectionLink}>Tümünü aç</Text>
            </TouchableOpacity>
          </View>
          {notifications.length === 0 ? (
            <View style={styles.emptyStrip}>
              <BadgeIcon label="BL" size={24} color={COLORS.lightGray} backgroundColor={COLORS.white} />
              <Text style={styles.emptyStripText}>Şimdilik yeni bildirim yok.</Text>
            </View>
          ) : (
            notifications.map(item => (
              <TouchableOpacity
                key={item.id}
                style={[styles.notificationCard, !item.read && styles.notificationCardUnread]}
                onPress={openNotifications}>
                {item.avatar?.name ? (
                  <AppAvatar
                    name={item.avatar.name}
                    avatarUrl={item.avatar.url}
                    gender={item.avatar.gender as any}
                    avatarStyle={item.avatar.style}
                    avatarConfig={item.avatar.config}
                    size={42}
                  />
                ) : (
                  <BadgeIcon label="BL" size={42} color={COLORS.primary} backgroundColor="#F3ECFA" />
                )}
                <View style={styles.notificationContent}>
                  <Text style={styles.notificationTitle}>{item.title}</Text>
                  <Text style={styles.notificationDesc} numberOfLines={2}>
                    {item.description}
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🎯 Haftalık Hedefler</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {WEEKLY_GOALS.map(goal => (
              <View key={goal.id} style={styles.goalCard}>
                <BadgeIcon
                  label={goal.icon}
                  size={30}
                  color={goal.done >= goal.target ? COLORS.success : COLORS.primary}
                  backgroundColor={goal.done >= goal.target ? '#EAF8EF' : '#F3ECFA'}
                />
                <Text style={styles.goalLabel}>{goal.label}</Text>
                <Text style={styles.goalProgress}>
                  {goal.done}/{goal.target}
                </Text>
                <View style={styles.progressBar}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.min((goal.done / goal.target) * 100, 100)}%`,
                        backgroundColor:
                          goal.done >= goal.target ? COLORS.success : COLORS.primary,
                      },
                    ]}
                  />
                </View>
              </View>
            ))}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>📣 Topluluk Akışı</Text>
            <TouchableOpacity onPress={() => navigation.navigate('ActivityFeed')}>
              <Text style={styles.sectionLink}>Akışı aç</Text>
            </TouchableOpacity>
          </View>
          {feedHighlights.length === 0 ? (
            <View style={styles.emptyStrip}>
              <BadgeIcon label="AK" size={24} color={COLORS.lightGray} backgroundColor={COLORS.white} />
              <Text style={styles.emptyStripText}>Henüz paylaşım yok.</Text>
            </View>
          ) : (
            feedHighlights.map(item => (
              <TouchableOpacity
                key={item.id}
                style={styles.feedCard}
                onPress={() => navigation.navigate('ActivityFeed')}>
                <AppAvatar
                  name={item.user?.full_name}
                  avatarUrl={item.user?.avatar_url}
                  gender={item.user?.gender as any}
                  avatarStyle={item.user?.avatar_style}
                  avatarConfig={item.user?.avatar_config}
                  size={42}
                />
                <View style={styles.feedContent}>
                  <Text style={styles.feedTitle}>{item.title}</Text>
                  <Text style={styles.feedDesc} numberOfLines={2}>
                    {item.description}
                  </Text>
                </View>
                <BadgeIcon label={item.type === 'post' ? 'PH' : 'AK'} size={24} color={COLORS.primary} backgroundColor="#F3ECFA" />
              </TouchableOpacity>
            ))
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>🤝 Partner Önerileri</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Achievements')}>
              <Text style={styles.sectionLink}>Rozetler</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.filterLabel}>Spor</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
            {SPORT_FILTERS.map(sport => (
              <TouchableOpacity
                key={sport}
                style={[
                  styles.filterChip,
                  selectedSport === sport && styles.filterChipActive,
                ]}
                onPress={() => setSelectedSport(sport)}>
                <Text
                  style={[
                    styles.filterChipText,
                    selectedSport === sport && styles.filterChipTextActive,
                  ]}>
                  {sport}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.filterLabel}>Seviye</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
            {LEVEL_FILTERS.map(level => (
              <TouchableOpacity
                key={level}
                style={[
                  styles.filterChip,
                  selectedLevel === level && styles.filterChipActive,
                ]}
                onPress={() => setSelectedLevel(level)}>
                <Text
                  style={[
                    styles.filterChipText,
                    selectedLevel === level && styles.filterChipTextActive,
                  ]}>
                  {level}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {filteredUsers.length === 0 ? (
            <View style={styles.emptyState}>
              <BadgeIcon label="ARA" size={54} color={COLORS.lightGray} backgroundColor={COLORS.white} />
              <Text style={styles.emptyText}>Henüz partner bulunamadı</Text>
            </View>
          ) : (
            filteredUsers.map(userItem => (
              <SportCard
                key={userItem.id}
                name={userItem.full_name}
                sportLevel={userItem.sport_level || 'Orta'}
                trustScore={userItem.trust_score || 4.5}
                sport={userItem.favorite_sports?.[0] || 'Futbol'}
                avatarUrl={userItem.avatar_url}
                gender={userItem.gender}
                avatarStyle={userItem.avatar_style}
                onPress={() => navigation.navigate('UserProfile', {userId: userItem.id})}
              />
            ))
          )}
        </View>
      </ScrollView>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SIZES.padding,
    paddingTop: 60,
    backgroundColor: COLORS.white,
    borderBottomLeftRadius: SIZES.radiusLg,
    borderBottomRightRadius: SIZES.radiusLg,
    ...SHADOWS.small,
  },
  greeting: {
    fontSize: SIZES.md,
    color: COLORS.gray,
  },
  name: {
    fontSize: SIZES.xxl,
    fontWeight: '800',
    color: COLORS.primary,
  },
  headerMeta: {
    marginTop: 4,
    fontSize: SIZES.sm,
    color: COLORS.gray,
  },
  notifButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notifBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.danger,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  notifBadgeText: {
    color: COLORS.white,
    fontSize: SIZES.xs,
    fontWeight: '700',
  },
  quickActionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: SIZES.padding,
    paddingTop: SIZES.padding,
    gap: 12,
  },
  quickActionCard: {
    width: '47%',
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    paddingVertical: 16,
    alignItems: 'center',
    gap: 10,
    ...SHADOWS.small,
  },
  quickActionTitle: {
    fontSize: SIZES.md,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  matchBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    margin: SIZES.padding,
    padding: 16,
    borderRadius: SIZES.radiusLg,
    gap: 12,
  },
  matchBannerText: {
    color: COLORS.white,
    fontSize: SIZES.lg,
    fontWeight: '700',
  },
  quickMatch: {
    padding: SIZES.padding,
  },
  quickItem: {
    alignItems: 'center',
    marginRight: 14,
    borderWidth: 2,
    borderRadius: SIZES.radiusLg,
    padding: 12,
    width: 88,
  },
  quickIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  quickLabel: {
    fontSize: SIZES.sm,
    fontWeight: '600',
    color: COLORS.darkGray,
    textAlign: 'center',
  },
  section: {
    padding: SIZES.padding,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: SIZES.xl,
    fontWeight: '800',
    color: COLORS.darkGray,
  },
  sectionLink: {
    fontSize: SIZES.sm,
    fontWeight: '700',
    color: COLORS.primary,
  },
  notificationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: 12,
    marginBottom: 10,
    ...SHADOWS.small,
  },
  notificationCardUnread: {
    borderWidth: 1,
    borderColor: '#E6D5F7',
  },
  notificationContent: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: SIZES.md,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  notificationDesc: {
    marginTop: 3,
    color: COLORS.gray,
    fontSize: SIZES.sm,
    lineHeight: 18,
  },
  feedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: 12,
    marginBottom: 10,
    ...SHADOWS.small,
  },
  feedContent: {
    flex: 1,
  },
  feedTitle: {
    fontSize: SIZES.md,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  feedDesc: {
    marginTop: 4,
    color: COLORS.gray,
    fontSize: SIZES.sm,
    lineHeight: 18,
  },
  goalCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: 14,
    marginRight: 10,
    width: 104,
    alignItems: 'center',
    ...SHADOWS.small,
  },
  goalLabel: {
    fontSize: SIZES.sm,
    fontWeight: '600',
    color: COLORS.darkGray,
    marginTop: 8,
  },
  goalProgress: {
    fontSize: SIZES.xs,
    color: COLORS.gray,
    marginTop: 2,
  },
  progressBar: {
    width: '100%',
    height: 4,
    backgroundColor: COLORS.lightGray,
    borderRadius: 2,
    marginTop: 8,
  },
  progressFill: {
    height: 4,
    borderRadius: 2,
  },
  filterLabel: {
    fontSize: SIZES.sm,
    fontWeight: '600',
    color: COLORS.gray,
    marginBottom: 6,
  },
  filterRow: {
    marginBottom: 10,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: SIZES.sm,
    fontWeight: '600',
    color: COLORS.darkGray,
  },
  filterChipTextActive: {
    color: COLORS.white,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 36,
  },
  emptyText: {
    marginTop: 10,
    color: COLORS.gray,
    fontSize: SIZES.md,
  },
  emptyStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.white,
    padding: 14,
    borderRadius: SIZES.radius,
    ...SHADOWS.small,
  },
  emptyStripText: {
    color: COLORS.gray,
    fontSize: SIZES.sm,
  },
});

export default HomeScreen;
