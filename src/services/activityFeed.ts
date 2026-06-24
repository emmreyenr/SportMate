import {supabase} from './supabase';

export interface FeedItem {
  id: string;
  type: 'match' | 'review' | 'availability' | 'lesson' | 'rental' | 'post';
  user: {
    id: string;
    full_name: string;
    avatar_url?: string;
    gender?: string;
    avatar_style?: string;
    avatar_config?: any;
  };
  title: string;
  description: string;
  time: string;
  meta?: string;
  image_url?: string;
  gallery_urls?: string[];
  location?: string;
}

const fallbackUser = (id: string, name = 'SportMate Üyesi') => ({
  id,
  full_name: name,
});

export const fetchActivityFeed = async () => {
  const items: FeedItem[] = [];

  const [matchesRes, reviewsRes, postsRes, lessonsRes, feedPostsRes] = await Promise.all([
    supabase
      .from('match_requests')
      .select(
        '*, sender:profiles!sender_id(id, full_name, avatar_url, gender, avatar_style, avatar_config), receiver:profiles!receiver_id(full_name)',
      )
      .eq('status', 'accepted')
      .order('created_at', {ascending: false})
      .limit(10),
    supabase
      .from('reviews')
      .select(
        '*, reviewer:profiles!reviewer_id(id, full_name, avatar_url, gender, avatar_style, avatar_config), reviewed:profiles!reviewed_id(full_name)',
      )
      .order('created_at', {ascending: false})
      .limit(10),
    supabase
      .from('availability_posts')
      .select(
        '*, user:profiles!user_id(id, full_name, avatar_url, gender, avatar_style, avatar_config)',
      )
      .eq('status', 'active')
      .order('created_at', {ascending: false})
      .limit(10),
    supabase
      .from('lessons')
      .select(
        '*, instructor:profiles!instructor_id(id, full_name, avatar_url, gender, avatar_style, avatar_config)',
      )
      .eq('available', true)
      .order('created_at', {ascending: false})
      .limit(10),
    supabase
      .from('feed_posts')
      .select(
        '*, user:profiles!user_id(id, full_name, avatar_url, gender, avatar_style, avatar_config)',
      )
      .order('created_at', {ascending: false})
      .limit(20),
  ]);

  matchesRes.data?.forEach(match => {
    items.push({
      id: `match-${match.id}`,
      type: 'match',
      user: match.sender || fallbackUser(match.sender_id),
      title: `${match.sender?.full_name} ve ${match.receiver?.full_name} eşleşti`,
      description: `${match.sport} için yeni bir partner eşleşmesi gerçekleşti.`,
      time: match.created_at,
      meta: match.sport,
    });
  });

  reviewsRes.data?.forEach(review => {
    items.push({
      id: `review-${review.id}`,
      type: 'review',
      user: review.reviewer || fallbackUser(review.reviewer_id),
      title: `${review.reviewer?.full_name} değerlendirme paylaştı`,
      description: `${review.reviewed?.full_name || 'Bir sporcu'} için ${review.rating} yıldız bıraktı.${review.comment ? ` "${review.comment}"` : ''}`,
      time: review.created_at,
      meta: `${review.rating}/5`,
    });
  });

  postsRes.data?.forEach(post => {
    items.push({
      id: `availability-${post.id}`,
      type: 'availability',
      user: post.user || fallbackUser(post.user_id),
      title: `${post.user?.full_name} müsaitlik ilanı açtı`,
      description: `${post.sport} • ${post.available_date} • ${post.time_label}${post.location ? ` • ${post.location}` : ''}`,
      time: post.created_at,
      meta: post.sport,
      gallery_urls: post.gallery_urls || [],
      location: post.location,
    });
  });

  lessonsRes.data?.forEach(lesson => {
    items.push({
      id: `lesson-${lesson.id}`,
      type: 'lesson',
      user: lesson.instructor || fallbackUser(lesson.instructor_id, 'Eğitimci'),
      title: `Yeni ders: ${lesson.title}`,
      description: `${lesson.sport} için yeni bir ders açıldı. ${lesson.description || `${lesson.price} TL`}`,
      time: lesson.created_at,
      meta: `${lesson.price} TL`,
      gallery_urls: lesson.gallery_urls || [],
      location: lesson.location,
    });
  });

  feedPostsRes.data?.forEach(post => {
    items.push({
      id: `post-${post.id}`,
      type: 'post',
      user: post.user || fallbackUser(post.user_id),
      title: post.title || `${post.user?.full_name || 'Bir sporcu'} paylaşım yaptı`,
      description: post.description || 'Yeni paylaşım',
      time: post.created_at,
      meta: post.sport || post.post_type || 'Paylaşım',
      image_url: post.image_url || undefined,
      gallery_urls: post.gallery_urls || [],
      location: post.location,
    });
  });

  return items.sort(
    (left, right) => new Date(right.time).getTime() - new Date(left.time).getTime(),
  );
};

export const createFeedPost = async ({
  userId,
  title,
  description,
  sport,
  location,
  imageUrl,
}: {
  userId: string;
  title: string;
  description: string;
  sport?: string;
  location?: string;
  imageUrl?: string;
}) => {
  const {data, error} = await supabase
    .from('feed_posts')
    .insert({
      user_id: userId,
      title,
      description,
      sport,
      location,
      image_url: imageUrl,
      post_type: imageUrl ? 'photo' : 'activity',
      gallery_urls: imageUrl ? [imageUrl] : [],
    })
    .select(
      '*, user:profiles!user_id(id, full_name, avatar_url, gender, avatar_style, avatar_config)',
    )
    .single();

  if (error) {
    throw error;
  }

  return data;
};

export const subscribeToFeed = (onChange: () => void) => {
  const channel = supabase
    .channel('activity-feed')
    .on('postgres_changes', {event: '*', schema: 'public', table: 'feed_posts'}, onChange)
    .on('postgres_changes', {event: '*', schema: 'public', table: 'availability_posts'}, onChange)
    .on('postgres_changes', {event: '*', schema: 'public', table: 'match_requests'}, onChange)
    .on('postgres_changes', {event: '*', schema: 'public', table: 'reviews'}, onChange)
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};
