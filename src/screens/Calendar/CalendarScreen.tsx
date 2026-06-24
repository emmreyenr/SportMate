import React, {useEffect, useMemo, useState} from 'react';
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
import {cacheGet, cacheSet} from '../../services/offlineCache';
import BadgeIcon from '../../components/BadgeIcon';

interface CalendarEvent {
  id: string;
  type: 'lesson' | 'rental' | 'match' | 'availability';
  title: string;
  description: string;
  date: string;
  status: string;
}

const TYPE_CONFIG: Record<string, {icon: string; color: string; bg: string; label: string}> = {
  lesson: {icon: 'DR', color: '#E91E63', bg: '#FCE4EC', label: 'Ders'},
  rental: {icon: 'KR', color: '#2196F3', bg: '#E3F2FD', label: 'Kiralama'},
  match: {icon: 'ES', color: '#4CAF50', bg: '#EAF8EF', label: 'Esleme'},
  availability: {icon: 'MS', color: '#FF9500', bg: '#FFF3E0', label: 'Musaitlik'},
};

const STATUS_COLORS: Record<string, string> = {
  pending: COLORS.warning,
  confirmed: COLORS.success,
  cancelled: COLORS.danger,
  completed: COLORS.primary,
  active: '#2196F3',
};

const CalendarScreen = ({navigation}: any) => {
  const {user} = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));

  const dates = useMemo(() =>
    Array.from({length: 14}, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() + i - 3);
      return {
        value: d.toISOString().slice(0, 10),
        day: d.getDate(),
        dayName: d.toLocaleDateString('tr-TR', {weekday: 'short'}),
        isToday: d.toDateString() === new Date().toDateString(),
      };
    }),
  []);

  useEffect(() => {
    loadEvents();
  }, [user?.id]);

  const loadEvents = async () => {
    if (!user?.id) return;

    const cached = await cacheGet<CalendarEvent[]>('calendar_events');
    if (cached) setEvents(cached);

    try {
      const allEvents: CalendarEvent[] = [];

      // Lesson bookings
      const {data: lessonBookings} = await supabase
        .from('lesson_bookings')
        .select('*, lesson:lessons!lesson_id(title, sport, price)')
        .eq('student_id', user.id)
        .order('created_at', {ascending: false})
        .limit(20);

      lessonBookings?.forEach(lb => {
        allEvents.push({
          id: `lesson-${lb.id}`,
          type: 'lesson',
          title: lb.lesson?.title || 'Ders',
          description: `${lb.lesson?.sport} - ${lb.lesson?.price} TL`,
          date: lb.created_at?.slice(0, 10),
          status: lb.status,
        });
      });

      // Rental bookings
      const {data: rentalBookings} = await supabase
        .from('rental_bookings')
        .select('*, rental:rentals!rental_id(name, sport, price)')
        .eq('user_id', user.id)
        .order('booking_date', {ascending: false})
        .limit(20);

      rentalBookings?.forEach(rb => {
        allEvents.push({
          id: `rental-${rb.id}`,
          type: 'rental',
          title: rb.rental?.name || 'Kiralama',
          description: `${rb.rental?.sport} - ${rb.rental?.price} TL`,
          date: rb.booking_date?.slice(0, 10),
          status: rb.status,
        });
      });

      // Match requests
      const {data: matches} = await supabase
        .from('match_requests')
        .select('*, sender:profiles!sender_id(full_name), receiver:profiles!receiver_id(full_name)')
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order('created_at', {ascending: false})
        .limit(20);

      matches?.forEach(m => {
        const otherName = m.sender_id === user.id ? m.receiver?.full_name : m.sender?.full_name;
        allEvents.push({
          id: `match-${m.id}`,
          type: 'match',
          title: `${m.sport} Esleme`,
          description: `${otherName || 'Partner'} ile`,
          date: m.scheduled_at?.slice(0, 10) || m.created_at?.slice(0, 10),
          status: m.status,
        });
      });

      // Availability posts
      const {data: avails} = await supabase
        .from('availability_posts')
        .select('*')
        .eq('user_id', user.id)
        .order('available_date', {ascending: false})
        .limit(10);

      avails?.forEach(a => {
        allEvents.push({
          id: `avail-${a.id}`,
          type: 'availability',
          title: `${a.sport} Musaitlik`,
          description: `${a.time_label}${a.location ? ` - ${a.location}` : ''}`,
          date: a.available_date,
          status: a.status,
        });
      });

      setEvents(allEvents);
      await cacheSet('calendar_events', allEvents);
    } catch (e) {
      console.error('Calendar fetch error:', e);
    }
  };

  const eventsForDate = events.filter(e => e.date === selectedDate);
  const eventDates = new Set(events.map(e => e.date));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <View style={styles.backIcon}>
            <BadgeIcon label=">" size={20} color={COLORS.primary} backgroundColor="transparent" />
          </View>
        </TouchableOpacity>
        <View style={{flex: 1}}>
          <Text style={styles.title}>Takvim</Text>
          <Text style={styles.subtitle}>Ders, kiralama ve esleme planlarin</Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.dateStrip}>
        {dates.map(d => {
          const isSelected = selectedDate === d.value;
          const hasEvents = eventDates.has(d.value);
          return (
            <TouchableOpacity
              key={d.value}
              style={[
                styles.dateItem,
                isSelected && styles.dateItemSelected,
                d.isToday && !isSelected && styles.dateItemToday,
              ]}
              onPress={() => setSelectedDate(d.value)}>
              <Text style={[styles.dateDayName, isSelected && styles.dateTextSelected]}>
                {d.dayName}
              </Text>
              <Text style={[styles.dateDay, isSelected && styles.dateTextSelected]}>
                {d.day}
              </Text>
              {hasEvents && <View style={[styles.dateDot, isSelected && styles.dateDotSelected]} />}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
        <Text style={styles.dateLabel}>
          {new Date(selectedDate).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long', year: 'numeric', weekday: 'long'})}
        </Text>

        {eventsForDate.length === 0 ? (
          <View style={styles.emptyState}>
            <BadgeIcon label="MS" size={48} color={COLORS.lightGray} backgroundColor={COLORS.white} />
            <Text style={styles.emptyText}>Bu gun icin planlanmis etkinlik yok</Text>
          </View>
        ) : (
          eventsForDate.map(event => {
            const config = TYPE_CONFIG[event.type];
            return (
              <View key={event.id} style={styles.card}>
                <View style={[styles.cardIcon, {backgroundColor: config.bg}]}>
                  <BadgeIcon label={config.icon} size={28} color={config.color} backgroundColor={config.bg} />
                </View>
                <View style={styles.cardContent}>
                  <View style={styles.cardTop}>
                    <Text style={styles.cardTitle}>{event.title}</Text>
                    <View style={[styles.statusBadge, {backgroundColor: STATUS_COLORS[event.status] || COLORS.gray}]}>
                      <Text style={styles.statusText}>
                        {event.status === 'pending' ? 'Bekliyor' :
                         event.status === 'confirmed' ? 'Onaylandi' :
                         event.status === 'cancelled' ? 'Iptal' :
                         event.status === 'completed' ? 'Tamamlandi' :
                         event.status === 'active' ? 'Aktif' : event.status}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.cardDesc}>{event.description}</Text>
                  <View style={styles.cardTypeBadge}>
                    <Text style={[styles.cardTypeText, {color: config.color}]}>{config.label}</Text>
                  </View>
                </View>
              </View>
            );
          })
        )}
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
  dateStrip: {
    paddingHorizontal: SIZES.padding,
    paddingVertical: 12,
    gap: 8,
  },
  dateItem: {
    width: 56,
    height: 74,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.small,
  },
  dateItemSelected: {
    backgroundColor: COLORS.primary,
  },
  dateItemToday: {
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  dateDayName: {
    fontSize: SIZES.xs,
    fontWeight: '600',
    color: COLORS.gray,
  },
  dateDay: {
    fontSize: SIZES.xl,
    fontWeight: '800',
    color: COLORS.darkGray,
    marginTop: 2,
  },
  dateTextSelected: {
    color: COLORS.white,
  },
  dateDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.secondary,
    marginTop: 4,
  },
  dateDotSelected: {
    backgroundColor: COLORS.white,
  },
  list: {
    padding: SIZES.padding,
  },
  dateLabel: {
    fontSize: SIZES.md,
    fontWeight: '700',
    color: COLORS.darkGray,
    marginBottom: 12,
    textTransform: 'capitalize',
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 50,
  },
  emptyText: {
    marginTop: 12,
    color: COLORS.gray,
    fontSize: SIZES.md,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    padding: 14,
    marginBottom: 10,
    ...SHADOWS.small,
  },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContent: {
    flex: 1,
    marginLeft: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: SIZES.md,
    fontWeight: '800',
    color: COLORS.darkGray,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusText: {
    fontSize: SIZES.xs,
    fontWeight: '700',
    color: COLORS.white,
  },
  cardDesc: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    marginTop: 4,
  },
  cardTypeBadge: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: COLORS.background,
  },
  cardTypeText: {
    fontSize: SIZES.xs,
    fontWeight: '700',
  },
});

export default CalendarScreen;
