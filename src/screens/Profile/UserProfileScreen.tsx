import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import {COLORS, SIZES} from '../../utils/theme';
import {useAuth} from '../../context/AuthContext';
import {supabase} from '../../services/supabase';
import Button from '../../components/Button';
import BadgeIcon from '../../components/BadgeIcon';
import AppAvatar from '../../components/AppAvatar';

const UserProfileScreen = ({route, navigation}: any) => {
  const {userId} = route.params;
  const {user} = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [rating, setRating] = useState(0);
  const [reviews, setReviews] = useState<any[]>([]);

  useEffect(() => {
    fetchProfile();
    fetchReviews();
  }, [userId]);

  const fetchProfile = async () => {
    const {data} = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (data) setProfile(data);
  };

  const fetchReviews = async () => {
    const {data} = await supabase
      .from('reviews')
      .select(
        '*, reviewer:profiles!reviewer_id(full_name, avatar_url, gender, avatar_style, avatar_config)',
      )
      .eq('reviewed_id', userId)
      .order('created_at', {ascending: false})
      .limit(10);
    if (data) setReviews(data);
  };

  const submitRating = async () => {
    if (rating === 0) {
      Alert.alert('Hata', 'Lütfen bir puan seçin.');
      return;
    }
    try {
      await supabase.from('reviews').insert({
        reviewer_id: user?.id,
        reviewed_id: userId,
        rating,
        comment: '',
      });
      Alert.alert('Başarılı', 'Değerlendirmeniz kaydedildi!');
      fetchReviews();
      setRating(0);
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    }
  };

  const sendMatchRequest = async () => {
    try {
      await supabase.from('match_requests').insert({
        sender_id: user?.id,
        receiver_id: userId,
        status: 'pending',
        sport: profile?.favorite_sports?.[0] || 'Futbol',
      });
      Alert.alert('Gönderildi!', 'Eşleşme isteği gönderildi.');
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    }
  };

  const openChat = () => {
    if (profile?.privacy_settings?.allow_messages === false) {
      Alert.alert('Mesaj Kapalı', 'Bu kullanıcı şu an doğrudan mesaj almayı kapatmış.');
      return;
    }
    const parent = navigation.getParent?.();
    parent?.navigate('ChatTab', {
      screen: 'ChatMain',
      params: {
        composeUserId: userId,
        composeUserName: profile?.full_name,
      },
    });
  };

  if (!profile) {
    return (
      <View style={styles.loading}>
        <Text>Yükleniyor...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
        <View style={styles.backIconWrap}>
          <BadgeIcon label=">" size={22} color={COLORS.white} backgroundColor="transparent" />
        </View>
      </TouchableOpacity>

      <View style={styles.header}>
        <AppAvatar
          name={profile.full_name}
          avatarUrl={profile.avatar_url}
          gender={profile.gender}
          avatarStyle={profile.avatar_style}
          avatarConfig={profile.avatar_config}
          size={96}
        />
        <Text style={styles.name}>{profile.full_name}</Text>
        <View style={styles.row}>
          <View style={styles.badge}>
            <BadgeIcon label="GP" size={18} color={COLORS.danger} backgroundColor="#FFEDEE" />
            <Text style={styles.badgeText}>{profile.trust_score?.toFixed(1) || '5.0'}</Text>
          </View>
          <View style={styles.badge}>
            <BadgeIcon label="SV" size={18} color={COLORS.primary} backgroundColor="#F3ECFA" />
            <Text style={styles.badgeText}>{profile.sport_level || 'Orta'}</Text>
          </View>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.sportsRow}>
          {(profile.favorite_sports || []).map((sport: string) => (
            <View key={sport} style={styles.sportChip}>
              <Text style={styles.sportChipText}>{sport}</Text>
            </View>
          ))}
        </View>

        {profile.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}

        <View style={styles.actionRow}>
          <Button
            title="MESAJ GÖNDER"
            onPress={openChat}
            variant="outline"
            style={styles.actionButton}
          />
          <Button
            title="MAÇ YAP"
            onPress={sendMatchRequest}
            variant="secondary"
            style={styles.actionButton}
          />
        </View>

        <View style={styles.rateSection}>
          <Text style={styles.sectionTitle}>Değerlendir</Text>
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map(i => (
              <TouchableOpacity key={i} onPress={() => setRating(i)} style={styles.starPick}>
                <Text style={[styles.starText, i <= rating && styles.starTextActive]}>
                  {i <= rating ? '★' : '☆'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {rating > 0 ? <Button title="PUANI GÖNDER" onPress={submitRating} style={{marginTop: 12}} /> : null}
        </View>

        <Text style={styles.sectionTitle}>Değerlendirmeler</Text>
        {reviews.length === 0 ? (
          <Text style={styles.emptyText}>Henüz değerlendirme yok</Text>
        ) : (
          reviews.map(review => (
            <View key={review.id} style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <AppAvatar
                  name={review.reviewer?.full_name}
                  avatarUrl={review.reviewer?.avatar_url}
                  gender={review.reviewer?.gender}
                  avatarStyle={review.reviewer?.avatar_style}
                  avatarConfig={review.reviewer?.avatar_config}
                  size={34}
                />
                <View style={{flex: 1, marginLeft: 8}}>
                  <Text style={styles.reviewName}>{review.reviewer?.full_name || 'Anonim'}</Text>
                  <Text style={styles.reviewStars}>
                    {Array.from({length: 5}, (_, i) => (i < review.rating ? '★' : '☆')).join(' ')}
                  </Text>
                </View>
              </View>
              {review.comment ? <Text style={styles.reviewComment}>{review.comment}</Text> : null}
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  back: {
    position: 'absolute',
    top: 56,
    left: 20,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIconWrap: {
    transform: [{rotate: '180deg'}],
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: 80,
    paddingBottom: 30,
    alignItems: 'center',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  name: {
    fontSize: SIZES.xxl,
    fontWeight: '800',
    color: COLORS.white,
    marginTop: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: SIZES.sm,
    fontWeight: '700',
  },
  content: {
    padding: SIZES.padding,
  },
  sportsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sportChip: {
    backgroundColor: '#F1E6FA',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  sportChipText: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: SIZES.sm,
  },
  bio: {
    color: COLORS.darkGray,
    fontSize: SIZES.md,
    lineHeight: 22,
    marginTop: 16,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
  },
  rateSection: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    padding: 16,
    marginTop: 18,
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: SIZES.lg,
    fontWeight: '800',
    color: COLORS.darkGray,
    marginBottom: 10,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  starPick: {
    paddingVertical: 4,
  },
  starText: {
    fontSize: 30,
    color: COLORS.lightGray,
  },
  starTextActive: {
    color: COLORS.secondary,
  },
  emptyText: {
    color: COLORS.gray,
    marginTop: 8,
  },
  reviewCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    padding: 14,
    marginBottom: 10,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewName: {
    fontSize: SIZES.md,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  reviewStars: {
    color: COLORS.secondary,
    fontSize: 12,
    marginTop: 2,
  },
  reviewComment: {
    marginTop: 8,
    color: COLORS.gray,
    fontSize: SIZES.sm,
  },
});

export default UserProfileScreen;
