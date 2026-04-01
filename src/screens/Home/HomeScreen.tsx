import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import {COLORS, SIZES, SHADOWS} from '../../utils/theme';
import {useAuth} from '../../context/AuthContext';
import {supabase} from '../../services/supabase';
import SportCard from '../../components/SportCard';
import BadgeIcon from '../../components/BadgeIcon';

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

const HomeScreen = ({navigation}: any) => {
  const {profile} = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [matchingStatus, setMatchingStatus] = useState<string | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const {data} = await supabase
        .from('profiles')
        .select('*')
        .neq('id', profile?.id ?? '')
        .eq('role', 'user')
        .order('trust_score', {ascending: false})
        .limit(20);
      if (data) setUsers(data);
    } catch (e) {
      console.error(e);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchUsers();
    setRefreshing(false);
  };

  const startMatching = (sport: string) => {
    setMatchingStatus(`${sport} partneri aranıyor...`);
    setTimeout(() => setMatchingStatus(null), 2500);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Merhaba,</Text>
          <Text style={styles.name}>{profile?.full_name || 'Sporcu'} 👋</Text>
        </View>
        <TouchableOpacity
          style={styles.notifButton}
          onPress={() => navigation.navigate('Notifications')}>
          <BadgeIcon label="BL" size={26} color={COLORS.primary} backgroundColor="#F3ECFA" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {matchingStatus ? (
          <View style={styles.matchBanner}>
            <BadgeIcon label="..." size={26} color={COLORS.white} backgroundColor="rgba(255,255,255,0.16)" />
            <Text style={styles.matchBannerText}>{matchingStatus}</Text>
          </View>
        ) : (
          <View style={styles.quickMatch}>
            <Text style={styles.sectionTitle}>⚡ Hızlı Eşleşme</Text>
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
            <Text style={styles.sectionTitle}>🎯 Haftalık Hedefler</Text>
            <BadgeIcon label=">" size={20} color={COLORS.primary} backgroundColor="#F3ECFA" />
          </View>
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
          <Text style={styles.sectionTitle}>🤝 Partner Önerileri</Text>
          {users.length === 0 ? (
            <View style={styles.emptyState}>
              <BadgeIcon label="ARA" size={54} color={COLORS.lightGray} backgroundColor={COLORS.white} />
              <Text style={styles.emptyText}>Henüz partner bulunamadı</Text>
            </View>
          ) : (
            users.map(u => (
              <SportCard
                key={u.id}
                name={u.full_name}
                sportLevel={u.sport_level || 'Orta'}
                trustScore={u.trust_score || 4.5}
                sport={u.favorite_sports?.[0] || 'Futbol'}
                avatarUrl={u.avatar_url}
                gender={u.gender}
                avatarStyle={u.avatar_style}
                onPress={() => navigation.navigate('UserProfile', {userId: u.id})}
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
  notifButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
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
    marginBottom: 12,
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
  emptyState: {
    alignItems: 'center',
    paddingVertical: 36,
  },
  emptyText: {
    marginTop: 10,
    color: COLORS.gray,
    fontSize: SIZES.md,
  },
});

export default HomeScreen;
