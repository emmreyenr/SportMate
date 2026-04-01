import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import {COLORS, SIZES, SHADOWS} from '../../utils/theme';
import {supabase} from '../../services/supabase';
import {useAuth} from '../../context/AuthContext';
import BadgeIcon from '../../components/BadgeIcon';
import AppAvatar from '../../components/AppAvatar';

const LessonListScreen = ({navigation}: any) => {
  const {user} = useAuth();
  const [lessons, setLessons] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchLessons();
  }, []);

  const fetchLessons = async () => {
    const {data} = await supabase
      .from('lessons')
      .select(
        '*, instructor:profiles!instructor_id(full_name, trust_score, avatar_url, gender, avatar_style, avatar_config, privacy_settings)',
      )
      .eq('available', true)
      .order('created_at', {ascending: false});
    if (data) setLessons(data);
  };

  const bookLesson = async (lesson: any) => {
    Alert.alert(
      'Ders Kaydı',
      `${lesson.title}\nEğitimci: ${lesson.instructor?.full_name}\nFiyat: ${lesson.price} TL\n\nBu derse kayıt olmak ister misin?`,
      [
        {text: 'İptal', style: 'cancel'},
        {
          text: 'Kayıt Ol',
          onPress: async () => {
            try {
              await supabase.from('lesson_bookings').insert({
                lesson_id: lesson.id,
                student_id: user?.id,
                status: 'pending',
              });
              Alert.alert('Başarılı', 'Ders kaydınız alındı! Eğitimci onayı bekleniyor.');
            } catch (e: any) {
              Alert.alert('Hata', e.message);
            }
          },
        },
      ],
    );
  };

  const openInstructorChat = (lesson: any) => {
    if (lesson.instructor?.privacy_settings?.allow_messages === false) {
      Alert.alert('Mesaj Kapalı', 'Bu eğitmen şu an doğrudan mesaj almayı kapatmış.');
      return;
    }
    const parent = navigation.getParent?.();
    parent?.navigate('ChatTab', {
      screen: 'ChatMain',
      params: {
        composeUserId: lesson.instructor_id,
        composeUserName: lesson.instructor?.full_name || 'Eğitimci',
      },
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Eğitim Dersleri</Text>
        <Text style={styles.subtitle}>Profesyonel eğitimcilerden ders al</Text>
      </View>

      <FlatList
        data={lessons}
        keyExtractor={item => item.id}
        refreshing={refreshing}
        onRefresh={async () => {
          setRefreshing(true);
          await fetchLessons();
          setRefreshing(false);
        }}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <BadgeIcon label="DR" size={48} color={COLORS.lightGray} backgroundColor={COLORS.white} />
            <Text style={styles.emptyText}>Henüz ders bulunamadı</Text>
          </View>
        }
        renderItem={({item}) => (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <BadgeIcon label="EG" size={42} color={COLORS.primary} backgroundColor="#F0E6F6" />
              <View style={{flex: 1, marginLeft: 12}}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardSport}>{item.sport}</Text>
              </View>
              <Text style={styles.price}>{item.price} TL</Text>
            </View>

            <View style={styles.instructorRow}>
              <AppAvatar
                name={item.instructor?.full_name}
                avatarUrl={item.instructor?.avatar_url}
                gender={item.instructor?.gender}
                avatarStyle={item.instructor?.avatar_style}
                avatarConfig={item.instructor?.avatar_config}
                size={34}
              />
              <Text style={styles.instructorName}>
                {item.instructor?.full_name || 'Eğitimci'}
              </Text>
              <View style={styles.ratingBadge}>
                <BadgeIcon label="PU" size={18} color={COLORS.secondary} backgroundColor="#FFF8E1" />
                <Text style={styles.ratingText}>
                  {item.instructor?.trust_score?.toFixed(1) || '5.0'}
                </Text>
              </View>
            </View>

            {item.description ? <Text style={styles.desc}>{item.description}</Text> : null}

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.messageButton}
                onPress={() => openInstructorChat(item)}>
                <BadgeIcon label="CH" size={18} color={COLORS.primary} backgroundColor="transparent" />
                <Text style={styles.messageText}>MESAJ</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.bookButton} onPress={() => bookLesson(item)}>
                <BadgeIcon label=">" size={18} color={COLORS.white} backgroundColor="rgba(255,255,255,0.18)" />
                <Text style={styles.bookText}>DERS AL</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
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
    paddingBottom: 16,
    paddingHorizontal: SIZES.padding,
    backgroundColor: COLORS.white,
  },
  title: {
    fontSize: SIZES.xxl,
    fontWeight: '800',
    color: COLORS.primary,
  },
  subtitle: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    marginTop: 4,
  },
  list: {
    padding: SIZES.padding,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    color: COLORS.gray,
    fontSize: SIZES.md,
    marginTop: 8,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    padding: 16,
    marginBottom: 12,
    ...SHADOWS.medium,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: SIZES.lg,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  cardSport: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
  },
  price: {
    fontSize: SIZES.xl,
    fontWeight: '800',
    color: COLORS.primary,
  },
  instructorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  instructorName: {
    flex: 1,
    fontSize: SIZES.md,
    color: COLORS.darkGray,
    fontWeight: '500',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF8E1',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  ratingText: {
    fontSize: SIZES.xs,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  desc: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    marginTop: 8,
    lineHeight: 20,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  messageButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: SIZES.radius,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: '#F6F0FB',
  },
  messageText: {
    color: COLORS.primary,
    fontSize: SIZES.sm,
    fontWeight: '800',
  },
  bookButton: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.secondary,
    paddingVertical: 10,
    borderRadius: SIZES.radius,
    gap: 8,
  },
  bookText: {
    color: COLORS.white,
    fontSize: SIZES.md,
    fontWeight: '700',
  },
});

export default LessonListScreen;
