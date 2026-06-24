import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import {COLORS, SIZES, SHADOWS} from '../../utils/theme';
import {useAuth} from '../../context/AuthContext';
import {supabase} from '../../services/supabase';
import BadgeIcon from '../../components/BadgeIcon';

interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  bg: string;
  category: 'social' | 'sport' | 'community';
  requirement: number;
  current: number;
  earned: boolean;
}

const AchievementsScreen = ({navigation}: any) => {
  const {user, profile} = useAuth();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [activeCategory, setActiveCategory] = useState<'all' | 'social' | 'sport' | 'community'>('all');

  useEffect(() => {
    loadAchievements();
  }, [user?.id]);

  const loadAchievements = async () => {
    if (!user?.id) return;

    try {
      const [matchRes, reviewRes, lessonRes, rentalRes, chatRes, availRes] = await Promise.all([
        supabase.from('match_requests').select('id', {count: 'exact', head: true}).or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`),
        supabase.from('reviews').select('id', {count: 'exact', head: true}).eq('reviewer_id', user.id),
        supabase.from('lesson_bookings').select('id', {count: 'exact', head: true}).eq('student_id', user.id),
        supabase.from('rental_bookings').select('id', {count: 'exact', head: true}).eq('user_id', user.id),
        supabase.from('chat_threads').select('id', {count: 'exact', head: true}).or(`user_a.eq.${user.id},user_b.eq.${user.id}`),
        supabase.from('availability_posts').select('id', {count: 'exact', head: true}).eq('user_id', user.id),
      ]);

      const matchCount = matchRes.count || 0;
      const reviewCount = reviewRes.count || 0;
      const lessonCount = lessonRes.count || 0;
      const rentalCount = rentalRes.count || 0;
      const chatCount = chatRes.count || 0;
      const availCount = availRes.count || 0;
      const hasBio = Boolean(profile?.bio);
      const hasPhone = Boolean(profile?.phone);
      const hasSports = (profile?.favorite_sports?.length || 0) > 0;
      const profileScore = (hasBio ? 1 : 0) + (hasPhone ? 1 : 0) + (hasSports ? 1 : 0);

      const allAchievements: Achievement[] = [
        // Social
        {
          id: 'first_match', title: 'Ilk Adim', description: 'Ilk esleme istegini gonder',
          icon: 'ES', color: '#4CAF50', bg: '#EAF8EF', category: 'social',
          requirement: 1, current: matchCount, earned: matchCount >= 1,
        },
        {
          id: 'social_butterfly', title: 'Sosyal Kelebek', description: '5 farkli kisiyle sohbet baslat',
          icon: 'CH', color: COLORS.primary, bg: '#F3ECFA', category: 'social',
          requirement: 5, current: chatCount, earned: chatCount >= 5,
        },
        {
          id: 'matchmaker', title: 'Eslestirici', description: '10 esleme istegi gonder',
          icon: 'ES', color: '#FF9800', bg: '#FFF3E0', category: 'social',
          requirement: 10, current: matchCount, earned: matchCount >= 10,
        },
        {
          id: 'reviewer', title: 'Degerlendirici', description: '3 degerlendirme yap',
          icon: 'PU', color: '#FF9500', bg: '#FFF4E5', category: 'social',
          requirement: 3, current: reviewCount, earned: reviewCount >= 3,
        },
        {
          id: 'critic', title: 'Elestirmen', description: '10 degerlendirme yap',
          icon: 'PU', color: '#E91E63', bg: '#FCE4EC', category: 'social',
          requirement: 10, current: reviewCount, earned: reviewCount >= 10,
        },
        // Sport
        {
          id: 'first_lesson', title: 'Ogrenci', description: 'Ilk dersine kayit ol',
          icon: 'DR', color: '#E91E63', bg: '#FCE4EC', category: 'sport',
          requirement: 1, current: lessonCount, earned: lessonCount >= 1,
        },
        {
          id: 'dedicated', title: 'Azimli', description: '5 derse kayit ol',
          icon: 'DR', color: '#9C27B0', bg: '#F3E5F5', category: 'sport',
          requirement: 5, current: lessonCount, earned: lessonCount >= 5,
        },
        {
          id: 'first_rental', title: 'Kiracim', description: 'Ilk kiralama talebini olustur',
          icon: 'KR', color: '#2196F3', bg: '#E3F2FD', category: 'sport',
          requirement: 1, current: rentalCount, earned: rentalCount >= 1,
        },
        {
          id: 'available', title: 'Hazir Ol!', description: 'Musaitlik ilani paylas',
          icon: 'MS', color: '#00BCD4', bg: '#E0F7FA', category: 'sport',
          requirement: 1, current: availCount, earned: availCount >= 1,
        },
        // Community
        {
          id: 'profile_complete', title: 'Tam Profil', description: 'Profilini tamamla (bio, telefon, spor dallar)',
          icon: 'PR', color: '#607D8B', bg: '#ECEFF1', category: 'community',
          requirement: 3, current: profileScore, earned: profileScore >= 3,
        },
        {
          id: 'trusted', title: 'Guvenilir', description: '4.5+ guven puani kazan',
          icon: 'GP', color: '#F44336', bg: '#FFEBEE', category: 'community',
          requirement: 1, current: (profile?.trust_score || 0) >= 4.5 ? 1 : 0, earned: (profile?.trust_score || 0) >= 4.5,
        },
        {
          id: 'veteran', title: 'Veteran', description: '25 toplam aktivite',
          icon: 'SP', color: '#795548', bg: '#EFEBE9', category: 'community',
          requirement: 25, current: matchCount + reviewCount + lessonCount + rentalCount,
          earned: matchCount + reviewCount + lessonCount + rentalCount >= 25,
        },
      ];

      setAchievements(allAchievements);
    } catch (e) {
      console.error('Achievements fetch error:', e);
    }
  };

  const filtered = activeCategory === 'all'
    ? achievements
    : achievements.filter(a => a.category === activeCategory);

  const earnedCount = achievements.filter(a => a.earned).length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <View style={styles.backIcon}>
            <BadgeIcon label=">" size={20} color={COLORS.primary} backgroundColor="transparent" />
          </View>
        </TouchableOpacity>
        <View style={{flex: 1}}>
          <Text style={styles.title}>Basarilar</Text>
          <Text style={styles.subtitle}>{earnedCount}/{achievements.length} rozet kazanildi</Text>
        </View>
      </View>

      <View style={styles.progressBar}>
        <View style={[styles.progressFill, {width: `${achievements.length > 0 ? (earnedCount / achievements.length) * 100 : 0}%`}]} />
      </View>

      <View style={styles.categories}>
        {([
          {key: 'all', label: 'Tumu'},
          {key: 'social', label: 'Sosyal'},
          {key: 'sport', label: 'Spor'},
          {key: 'community', label: 'Topluluk'},
        ] as const).map(cat => {
          const isActive = activeCategory === cat.key;
          return (
            <TouchableOpacity
              key={cat.key}
              style={[styles.catChip, isActive && styles.catChipActive]}
              onPress={() => setActiveCategory(cat.key)}>
              <Text style={[styles.catText, isActive && styles.catTextActive]}>{cat.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
        {filtered.map(achievement => {
          const progress = Math.min(achievement.current / achievement.requirement, 1);
          return (
            <View key={achievement.id} style={[styles.card, achievement.earned && styles.cardEarned]}>
              <View style={[styles.iconWrap, {backgroundColor: achievement.earned ? achievement.bg : '#F0F0F0'}]}>
                <BadgeIcon
                  label={achievement.icon}
                  size={40}
                  color={achievement.earned ? achievement.color : COLORS.lightGray}
                  backgroundColor={achievement.earned ? achievement.bg : '#F0F0F0'}
                />
              </View>
              <View style={styles.cardContent}>
                <Text style={[styles.cardTitle, !achievement.earned && styles.cardTitleLocked]}>
                  {achievement.title}
                </Text>
                <Text style={styles.cardDesc}>{achievement.description}</Text>
                <View style={styles.cardProgress}>
                  <View style={styles.cardProgressBar}>
                    <View style={[
                      styles.cardProgressFill,
                      {
                        width: `${progress * 100}%`,
                        backgroundColor: achievement.earned ? achievement.color : COLORS.lightGray,
                      },
                    ]} />
                  </View>
                  <Text style={styles.cardProgressText}>
                    {achievement.current}/{achievement.requirement}
                  </Text>
                </View>
              </View>
              {achievement.earned && (
                <BadgeIcon label="OK" size={24} color={COLORS.success} backgroundColor="#E8F8EE" />
              )}
            </View>
          );
        })}
        <View style={{height: 30}} />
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
    fontSize: SIZES.xxl,
    fontWeight: '800',
    color: COLORS.primary,
  },
  subtitle: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    marginTop: 2,
  },
  progressBar: {
    height: 4,
    backgroundColor: COLORS.lightGray,
  },
  progressFill: {
    height: 4,
    backgroundColor: COLORS.success,
  },
  categories: {
    flexDirection: 'row',
    paddingHorizontal: SIZES.padding,
    paddingVertical: 10,
    gap: 8,
  },
  catChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: SIZES.radius,
    backgroundColor: COLORS.white,
    alignItems: 'center',
  },
  catChipActive: {
    backgroundColor: COLORS.primary,
  },
  catText: {
    fontSize: SIZES.sm,
    fontWeight: '700',
    color: COLORS.primary,
  },
  catTextActive: {
    color: COLORS.white,
  },
  list: {
    padding: SIZES.padding,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    padding: 14,
    marginBottom: 10,
    ...SHADOWS.small,
  },
  cardEarned: {
    borderWidth: 1.5,
    borderColor: '#BDE7C8',
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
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
  cardTitleLocked: {
    color: COLORS.gray,
  },
  cardDesc: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    marginTop: 2,
  },
  cardProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  cardProgressBar: {
    flex: 1,
    height: 4,
    backgroundColor: COLORS.lightGray,
    borderRadius: 2,
  },
  cardProgressFill: {
    height: 4,
    borderRadius: 2,
  },
  cardProgressText: {
    fontSize: SIZES.xs,
    fontWeight: '700',
    color: COLORS.gray,
    minWidth: 30,
  },
});

export default AchievementsScreen;
