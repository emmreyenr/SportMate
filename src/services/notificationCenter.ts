import AsyncStorage from '@react-native-async-storage/async-storage';
import {RealtimeChannel} from '@supabase/supabase-js';
import {supabase} from './supabase';

export interface AppNotification {
  id: string;
  type: 'match' | 'lesson' | 'rental' | 'review' | 'message' | 'availability' | 'system';
  title: string;
  description: string;
  time: string;
  read: boolean;
  avatar?: {name?: string; url?: string; gender?: string; style?: string; config?: any};
}

const READ_KEY_PREFIX = 'sportmate_notification_reads_';

const getReadKey = (userId: string) => `${READ_KEY_PREFIX}${userId}`;

const readNotificationIds = async (userId: string) => {
  try {
    const raw = await AsyncStorage.getItem(getReadKey(userId));
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeNotificationIds = async (userId: string, ids: string[]) => {
  try {
    await AsyncStorage.setItem(getReadKey(userId), JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // no-op
  }
};

export const markNotificationsAsRead = async (userId: string, ids: string[]) => {
  const existing = await readNotificationIds(userId);
  await writeNotificationIds(userId, [...existing, ...ids]);
};

export const fetchUserNotifications = async (userId: string) => {
  const readIds = await readNotificationIds(userId);
  const notifications: AppNotification[] = [];

  const [matchesRes, lessonRes, reviewRes, rentalRes, threadRes, availabilityRes] =
    await Promise.all([
      supabase
        .from('match_requests')
        .select('*, sender:profiles!sender_id(full_name, avatar_url, gender, avatar_style, avatar_config)')
        .eq('receiver_id', userId)
        .order('created_at', {ascending: false})
        .limit(12),
      supabase
        .from('lesson_bookings')
        .select(
          '*, student:profiles!student_id(full_name, avatar_url, gender, avatar_style, avatar_config), lesson:lessons!lesson_id(title, instructor_id)',
        )
        .order('created_at', {ascending: false})
        .limit(12),
      supabase
        .from('reviews')
        .select('*, reviewer:profiles!reviewer_id(full_name, avatar_url, gender, avatar_style, avatar_config)')
        .eq('reviewed_id', userId)
        .order('created_at', {ascending: false})
        .limit(12),
      supabase
        .from('rental_bookings')
        .select('*, rental:rentals!rental_id(name)')
        .eq('user_id', userId)
        .order('created_at', {ascending: false})
        .limit(12),
      supabase
        .from('chat_threads')
        .select(
          '*, peer_a:profiles!user_a(full_name, avatar_url, gender, avatar_style, avatar_config), peer_b:profiles!user_b(full_name, avatar_url, gender, avatar_style, avatar_config)',
        )
        .or(`user_a.eq.${userId},user_b.eq.${userId}`)
        .order('updated_at', {ascending: false})
        .limit(12),
      supabase
        .from('availability_posts')
        .select('*, user:profiles!user_id(full_name, avatar_url, gender, avatar_style, avatar_config)')
        .neq('user_id', userId)
        .eq('status', 'active')
        .order('created_at', {ascending: false})
        .limit(12),
    ]);

  matchesRes.data?.forEach(match => {
    const id = `match-${match.id}-${match.created_at}`;
    notifications.push({
      id,
      type: 'match',
      title: 'Yeni eşleşme isteği',
      description: `${match.sender?.full_name || 'Bir kullanıcı'} seni ${match.sport} için eşleşmeye çağırdı.`,
      time: match.created_at,
      read: readIds.includes(id) || match.status !== 'pending',
      avatar: {
        name: match.sender?.full_name,
        url: match.sender?.avatar_url,
        gender: match.sender?.gender,
        style: match.sender?.avatar_style,
        config: match.sender?.avatar_config,
      },
    });
  });

  lessonRes.data?.forEach(booking => {
    if (booking.lesson?.instructor_id !== userId && booking.student_id !== userId) {
      return;
    }

    const id = `lesson-${booking.id}-${booking.updated_at || booking.created_at}`;
    const ownBooking = booking.student_id === userId;
    notifications.push({
      id,
      type: 'lesson',
      title: ownBooking ? 'Ders güncellendi' : 'Yeni ders kaydı',
      description: ownBooking
        ? `"${booking.lesson?.title || 'Ders'}" kaydının durumu ${booking.status}.`
        : `${booking.student?.full_name || 'Bir öğrenci'} "${booking.lesson?.title || 'Ders'}" için kayıt gönderdi.`,
      time: booking.updated_at || booking.created_at,
      read: readIds.includes(id) || booking.status !== 'pending',
      avatar: ownBooking
        ? undefined
        : {
            name: booking.student?.full_name,
            url: booking.student?.avatar_url,
            gender: booking.student?.gender,
            style: booking.student?.avatar_style,
            config: booking.student?.avatar_config,
          },
    });
  });

  reviewRes.data?.forEach(review => {
    const id = `review-${review.id}-${review.created_at}`;
    notifications.push({
      id,
      type: 'review',
      title: 'Yeni değerlendirme',
      description: `${review.reviewer?.full_name || 'Bir kullanıcı'} sana ${review.rating} yıldız verdi.`,
      time: review.created_at,
      read: readIds.includes(id),
      avatar: {
        name: review.reviewer?.full_name,
        url: review.reviewer?.avatar_url,
        gender: review.reviewer?.gender,
        style: review.reviewer?.avatar_style,
        config: review.reviewer?.avatar_config,
      },
    });
  });

  rentalRes.data?.forEach(booking => {
    const id = `rental-${booking.id}-${booking.updated_at || booking.created_at}`;
    notifications.push({
      id,
      type: 'rental',
      title: booking.status === 'confirmed' ? 'Kiralama onaylandı' : 'Kiralama güncellendi',
      description: `"${booking.rental?.name || 'Kiralama'}" talebinin durumu ${booking.status}.`,
      time: booking.updated_at || booking.created_at,
      read: readIds.includes(id) || booking.status === 'completed',
    });
  });

  threadRes.data?.forEach(thread => {
    const isUserA = thread.user_a === userId;
    const readAt = isUserA ? thread.read_by_user_a_at : thread.read_by_user_b_at;
    const peer = isUserA ? thread.peer_b : thread.peer_a;
    if (!thread.last_message) {
      return;
    }

    const id = `message-${thread.id}-${thread.updated_at}`;
    const isUnread =
      !readIds.includes(id) &&
      (!readAt || new Date(readAt).getTime() < new Date(thread.updated_at).getTime());

    notifications.push({
      id,
      type: 'message',
      title: 'Yeni mesaj',
      description: `${peer?.full_name || 'Biri'}: ${thread.last_message}`,
      time: thread.updated_at,
      read: !isUnread,
      avatar: {
        name: peer?.full_name,
        url: peer?.avatar_url,
        gender: peer?.gender,
        style: peer?.avatar_style,
        config: peer?.avatar_config,
      },
    });
  });

  availabilityRes.data?.forEach(post => {
    const id = `availability-${post.id}-${post.created_at}`;
    notifications.push({
      id,
      type: 'availability',
      title: 'Yeni müsaitlik ilanı',
      description: `${post.user?.full_name || 'Bir sporcu'} ${post.sport} için ${post.available_date} ${post.time_label} aralığında müsait.`,
      time: post.created_at,
      read: readIds.includes(id),
      avatar: {
        name: post.user?.full_name,
        url: post.user?.avatar_url,
        gender: post.user?.gender,
        style: post.user?.avatar_style,
        config: post.user?.avatar_config,
      },
    });
  });

  return notifications.sort(
    (left, right) => new Date(right.time).getTime() - new Date(left.time).getTime(),
  );
};

export const subscribeToNotificationEvents = (
  userId: string,
  onChange: () => void,
) => {
  const channel: RealtimeChannel = supabase
    .channel(`notifications-${userId}`)
    .on(
      'postgres_changes',
      {event: '*', schema: 'public', table: 'chat_threads'},
      onChange,
    )
    .on(
      'postgres_changes',
      {event: '*', schema: 'public', table: 'match_requests'},
      onChange,
    )
    .on(
      'postgres_changes',
      {event: '*', schema: 'public', table: 'lesson_bookings'},
      onChange,
    )
    .on(
      'postgres_changes',
      {event: '*', schema: 'public', table: 'rental_bookings'},
      onChange,
    )
    .on(
      'postgres_changes',
      {event: '*', schema: 'public', table: 'reviews'},
      onChange,
    )
    .on(
      'postgres_changes',
      {event: '*', schema: 'public', table: 'availability_posts'},
      onChange,
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};
