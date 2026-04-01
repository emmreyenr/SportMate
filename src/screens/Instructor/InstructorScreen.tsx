import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import {COLORS, SIZES, SHADOWS} from '../../utils/theme';
import {useAuth} from '../../context/AuthContext';
import {supabase} from '../../services/supabase';
import Button from '../../components/Button';
import Input from '../../components/Input';
import BadgeIcon from '../../components/BadgeIcon';

const InstructorScreen = ({navigation}: any) => {
  const {profile, role} = useAuth();
  const [lessons, setLessons] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [showAddLesson, setShowAddLesson] = useState(false);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonPrice, setLessonPrice] = useState('');
  const [lessonSport, setLessonSport] = useState('Tenis');
  const [lessonDesc, setLessonDesc] = useState('');

  useEffect(() => {
    if (role === 'instructor') {
      fetchLessons();
      fetchBookings();
    }
  }, [role]);

  const fetchLessons = async () => {
    const {data} = await supabase
      .from('lessons')
      .select('*')
      .eq('instructor_id', profile?.id)
      .order('created_at', {ascending: false});
    if (data) setLessons(data);
  };

  const fetchBookings = async () => {
    const {data} = await supabase
      .from('lesson_bookings')
      .select('*, lesson:lessons(*), student:profiles!student_id(full_name, email)')
      .eq('lessons.instructor_id', profile?.id)
      .order('created_at', {ascending: false});
    if (data) setBookings(data);
  };

  const addLesson = async () => {
    if (!lessonTitle || !lessonPrice) {
      Alert.alert('Hata', 'Lütfen tüm alanları doldurun.');
      return;
    }
    try {
      await supabase.from('lessons').insert({
        instructor_id: profile?.id,
        title: lessonTitle,
        sport: lessonSport,
        price: parseInt(lessonPrice, 10),
        description: lessonDesc,
        available: true,
      });
      Alert.alert('Başarılı', 'Ders eklendi!');
      setShowAddLesson(false);
      setLessonTitle('');
      setLessonPrice('');
      setLessonDesc('');
      fetchLessons();
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    }
  };

  const handleBookingAction = async (bookingId: string, action: 'confirmed' | 'cancelled') => {
    await supabase
      .from('lesson_bookings')
      .update({status: action})
      .eq('id', bookingId);
    Alert.alert('Başarılı', action === 'confirmed' ? 'Ders onaylandı!' : 'Ders iptal edildi.');
    fetchBookings();
  };

  if (role !== 'instructor') {
    return (
      <View style={styles.notInstructor}>
        <BadgeIcon label="EG" size={64} color={COLORS.lightGray} backgroundColor={COLORS.white} />
        <Text style={styles.notTitle}>Eğitimci Paneli</Text>
        <Text style={styles.notDesc}>
          Bu panele erişmek için eğitimci olmanız gerekiyor. Profil sayfanızdan eğitimci başvurusu yapabilirsiniz.
        </Text>
        <Button
          title="Profil Sayfasına Git"
          onPress={() => navigation.navigate('ProfileTab')}
          variant="primary"
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Eğitimci Paneli</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowAddLesson(!showAddLesson)}>
          <BadgeIcon
            label={showAddLesson ? 'CLOSE' : '+'}
            size={22}
            color={showAddLesson ? COLORS.white : COLORS.primary}
            backgroundColor="rgba(255,255,255,0.24)"
          />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Add Lesson Form */}
        {showAddLesson && (
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Yeni Ders Ekle</Text>
            <Input
              placeholder="Ders Adı"
              value={lessonTitle}
              onChangeText={setLessonTitle}
              icon="book-outline"
            />
            <Input
              placeholder="Fiyat (TL)"
              value={lessonPrice}
              onChangeText={setLessonPrice}
              icon="currency-try"
              keyboardType="numeric"
            />
            <View style={styles.sportSelect}>
              {['Tenis', 'Futbol', 'Basketbol', 'Fitness', 'Yüzme'].map(sport => (
                <TouchableOpacity
                  key={sport}
                  style={[
                    styles.sportOption,
                    lessonSport === sport && styles.sportOptionActive,
                  ]}
                  onPress={() => setLessonSport(sport)}>
                  <Text
                    style={[
                      styles.sportOptionText,
                      lessonSport === sport && styles.sportOptionTextActive,
                    ]}>
                    {sport}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Input
              placeholder="Açıklama"
              value={lessonDesc}
              onChangeText={setLessonDesc}
              icon="text"
              multiline
            />
            <Button title="DERS EKLE" onPress={addLesson} variant="secondary" />
          </View>
        )}

        {/* My Lessons */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Derslerim</Text>
          {lessons.length === 0 ? (
            <View style={styles.empty}>
              <BadgeIcon label="DR" size={40} color={COLORS.lightGray} backgroundColor={COLORS.white} />
              <Text style={styles.emptyText}>Henüz ders eklemediniz</Text>
            </View>
          ) : (
            lessons.map(lesson => (
              <View key={lesson.id} style={styles.lessonCard}>
                <View style={styles.lessonHeader}>
                  <BadgeIcon label="EG" size={24} color={COLORS.primary} backgroundColor="#F0E6F6" />
                  <View style={{flex: 1, marginLeft: 10}}>
                    <Text style={styles.lessonTitle}>{lesson.title}</Text>
                    <Text style={styles.lessonSport}>{lesson.sport}</Text>
                  </View>
                  <Text style={styles.lessonPrice}>{lesson.price} TL</Text>
                </View>
                {lesson.description && (
                  <Text style={styles.lessonDesc}>{lesson.description}</Text>
                )}
              </View>
            ))
          )}
        </View>

        {/* Bookings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ders Talepleri</Text>
          {bookings.length === 0 ? (
            <View style={styles.empty}>
              <BadgeIcon label="TK" size={40} color={COLORS.lightGray} backgroundColor={COLORS.white} />
              <Text style={styles.emptyText}>Henüz ders talebi yok</Text>
            </View>
          ) : (
            bookings.map(booking => (
              <View key={booking.id} style={styles.bookingCard}>
                <View style={styles.bookingHeader}>
                  <BadgeIcon label="OG" size={20} color={COLORS.primary} backgroundColor="#F3ECFA" />
                  <Text style={styles.bookingName}>
                    {booking.student?.full_name || 'Öğrenci'}
                  </Text>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          booking.status === 'confirmed'
                            ? COLORS.success
                            : booking.status === 'cancelled'
                            ? COLORS.danger
                            : COLORS.warning,
                      },
                    ]}>
                    <Text style={styles.statusText}>
                      {booking.status === 'confirmed'
                        ? 'Onaylı'
                        : booking.status === 'cancelled'
                        ? 'İptal'
                        : 'Beklemede'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.bookingLesson}>
                  {booking.lesson?.title} - {booking.lesson?.price} TL
                </Text>
                {booking.status === 'pending' && (
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={[styles.actionBtn, {backgroundColor: COLORS.success}]}
                      onPress={() => handleBookingAction(booking.id, 'confirmed')}>
                      <Text style={styles.actionText}>Dersi Onayla</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionBtn, {backgroundColor: COLORS.danger}]}
                      onPress={() => handleBookingAction(booking.id, 'cancelled')}>
                      <Text style={styles.actionText}>İptal</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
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
  notInstructor: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    backgroundColor: COLORS.background,
  },
  notTitle: {
    fontSize: SIZES.xxl,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 16,
  },
  notDesc: {
    fontSize: SIZES.md,
    color: COLORS.gray,
    textAlign: 'center',
    marginVertical: 16,
    lineHeight: 22,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  formCard: {
    margin: SIZES.padding,
    padding: 16,
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    ...SHADOWS.medium,
  },
  formTitle: {
    fontSize: SIZES.lg,
    fontWeight: '700',
    color: COLORS.darkGray,
    marginBottom: 12,
  },
  sportSelect: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  sportOption: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sportOptionActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  sportOptionText: {
    fontSize: SIZES.sm,
    fontWeight: '600',
    color: COLORS.darkGray,
  },
  sportOptionTextActive: {
    color: COLORS.white,
  },
  section: {
    padding: SIZES.padding,
  },
  sectionTitle: {
    fontSize: SIZES.xl,
    fontWeight: '800',
    color: COLORS.darkGray,
    marginBottom: 12,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  emptyText: {
    color: COLORS.gray,
    fontSize: SIZES.md,
    marginTop: 8,
  },
  lessonCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: 14,
    marginBottom: 10,
    ...SHADOWS.small,
  },
  lessonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lessonTitle: {
    fontSize: SIZES.md,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  lessonSport: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
  },
  lessonPrice: {
    fontSize: SIZES.lg,
    fontWeight: '800',
    color: COLORS.primary,
  },
  lessonDesc: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    marginTop: 8,
  },
  bookingCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: 14,
    marginBottom: 10,
    ...SHADOWS.small,
  },
  bookingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bookingName: {
    flex: 1,
    fontSize: SIZES.md,
    fontWeight: '600',
    color: COLORS.darkGray,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  statusText: {
    color: COLORS.white,
    fontSize: SIZES.xs,
    fontWeight: '700',
  },
  bookingLesson: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    marginTop: 6,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: SIZES.radius,
    alignItems: 'center',
  },
  actionText: {
    color: COLORS.white,
    fontSize: SIZES.sm,
    fontWeight: '700',
  },
});

export default InstructorScreen;
