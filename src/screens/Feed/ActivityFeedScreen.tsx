import React, {useEffect, useState} from 'react';
import {
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {launchImageLibrary} from 'react-native-image-picker';
import {COLORS, SIZES, SHADOWS} from '../../utils/theme';
import {useAuth} from '../../context/AuthContext';
import {cacheGet, cacheSet} from '../../services/offlineCache';
import {
  createFeedPost,
  fetchActivityFeed,
  subscribeToFeed,
} from '../../services/activityFeed';
import BadgeIcon from '../../components/BadgeIcon';
import AppAvatar from '../../components/AppAvatar';
import Input from '../../components/Input';
import Button from '../../components/Button';
import PhotoStrip from '../../components/PhotoStrip';

const CACHE_KEY_FEED = 'activity_feed';

const TYPE_CONFIG: Record<string, {icon: string; color: string; label: string}> = {
  match: {icon: 'ES', color: '#4CAF50', label: 'Eşleşme'},
  review: {icon: 'PU', color: '#FF9500', label: 'Değerlendirme'},
  availability: {icon: 'MS', color: '#2196F3', label: 'Müsaitlik'},
  lesson: {icon: 'DR', color: '#E91E63', label: 'Ders'},
  rental: {icon: 'KR', color: COLORS.primary, label: 'Kiralama'},
  post: {icon: 'PH', color: '#7E57C2', label: 'Paylaşım'},
};

const timeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'az önce';
  if (mins < 60) return `${mins} dk`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} sa`;
  const days = Math.floor(hours / 24);
  return `${days} gün`;
};

const ActivityFeedScreen = ({navigation}: any) => {
  const {user} = useAuth();
  const [feed, setFeed] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showComposer, setShowComposer] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postDescription, setPostDescription] = useState('');
  const [postSport, setPostSport] = useState('');
  const [postLocation, setPostLocation] = useState('');
  const [postImage, setPostImage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadFeed();
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToFeed(loadFeed);
    return unsubscribe;
  }, []);

  const loadFeed = async () => {
    const cached = await cacheGet<any[]>(CACHE_KEY_FEED);
    if (cached?.length) {
      setFeed(cached);
    }

    try {
      const items = await fetchActivityFeed();
      setFeed(items);
      await cacheSet(CACHE_KEY_FEED, items);
    } catch (error) {
      console.error('Feed fetch error:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFeed();
    setRefreshing(false);
  };

  const pickPhoto = async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
      quality: 0.8,
    });

    const uri = result.assets?.[0]?.uri;
    if (uri) {
      setPostImage(uri);
    }
  };

  const handleCreatePost = async () => {
    if (!user?.id || !postTitle.trim() || !postDescription.trim()) {
      return;
    }

    try {
      setSubmitting(true);
      await createFeedPost({
        userId: user.id,
        title: postTitle.trim(),
        description: postDescription.trim(),
        sport: postSport.trim() || undefined,
        location: postLocation.trim() || undefined,
        imageUrl: postImage || undefined,
      });

      setPostTitle('');
      setPostDescription('');
      setPostSport('');
      setPostLocation('');
      setPostImage('');
      setShowComposer(false);
      await loadFeed();
    } catch (error) {
      console.error('Create feed post error:', error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <View style={styles.backIcon}>
            <BadgeIcon label=">" size={20} color={COLORS.primary} backgroundColor="transparent" />
          </View>
        </TouchableOpacity>
        <View style={{flex: 1}}>
          <Text style={styles.title}>Aktivite Akışı</Text>
          <Text style={styles.subtitle}>Topluluktan son paylaşımlar ve maç hikayeleri</Text>
        </View>
        <TouchableOpacity style={styles.composeButton} onPress={() => setShowComposer(true)}>
          <BadgeIcon label="+" size={22} color={COLORS.white} backgroundColor="transparent" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {feed.length === 0 ? (
          <View style={styles.emptyState}>
            <BadgeIcon label="AK" size={56} color={COLORS.lightGray} backgroundColor={COLORS.white} />
            <Text style={styles.emptyText}>Henüz aktivite yok</Text>
          </View>
        ) : (
          feed.map(item => {
            const config = TYPE_CONFIG[item.type];
            const gallery = item.gallery_urls?.length
              ? item.gallery_urls
              : item.image_url
                ? [item.image_url]
                : [];

            return (
              <View key={item.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <AppAvatar
                    name={item.user.full_name}
                    avatarUrl={item.user.avatar_url}
                    gender={item.user.gender as any}
                    avatarStyle={item.user.avatar_style}
                    avatarConfig={item.user.avatar_config}
                    size={44}
                  />
                  <View style={styles.cardHeaderText}>
                    <Text style={styles.cardUser}>{item.user.full_name}</Text>
                    <Text style={styles.cardTime}>{timeAgo(item.time)}</Text>
                  </View>
                  <View style={[styles.typeBadge, {backgroundColor: config.color}]}>
                    <BadgeIcon label={config.icon} size={16} color={COLORS.white} backgroundColor="rgba(255,255,255,0.2)" />
                    <Text style={styles.typeBadgeText}>{config.label}</Text>
                  </View>
                </View>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardDesc}>{item.description}</Text>
                {gallery.length > 0 ? <PhotoStrip images={gallery} compact label="Galeri" /> : null}
                {item.location ? (
                  <View style={styles.metaChip}>
                    <BadgeIcon label="KM" size={16} color={COLORS.primary} backgroundColor="#F3ECFA" />
                    <Text style={styles.metaText}>{item.location}</Text>
                  </View>
                ) : null}
                {item.meta ? (
                  <View style={styles.metaChip}>
                    <BadgeIcon label={config.icon} size={16} color={config.color} backgroundColor="#F6F2FB" />
                    <Text style={styles.metaText}>{item.meta}</Text>
                  </View>
                ) : null}
              </View>
            );
          })
        )}
        <View style={{height: 30}} />
      </ScrollView>

      <Modal
        visible={showComposer}
        transparent
        animationType="slide"
        onRequestClose={() => setShowComposer(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Paylaşım Oluştur</Text>
            <Input
              placeholder="Başlık"
              value={postTitle}
              onChangeText={setPostTitle}
              icon="book-outline"
              autoCapitalize="sentences"
            />
            <Input
              placeholder="Bugün ne yaptığını paylaş"
              value={postDescription}
              onChangeText={setPostDescription}
              icon="text"
              multiline
              autoCapitalize="sentences"
            />
            <Input
              placeholder="Spor dalı"
              value={postSport}
              onChangeText={setPostSport}
              icon="information-outline"
              autoCapitalize="words"
            />
            <Input
              placeholder="Konum"
              value={postLocation}
              onChangeText={setPostLocation}
              icon="phone-outline"
              autoCapitalize="words"
            />

            <TouchableOpacity style={styles.photoPicker} onPress={pickPhoto}>
              <BadgeIcon label="PH" size={22} color={COLORS.primary} backgroundColor="#F3ECFA" />
              <Text style={styles.photoPickerText}>
                {postImage ? 'Fotoğraf değiştir' : 'Fotoğraf ekle'}
              </Text>
            </TouchableOpacity>
            {postImage ? (
              <Image source={{uri: postImage}} style={styles.previewImage} resizeMode="cover" />
            ) : null}

            <View style={styles.modalActions}>
              <Button
                title="Vazgeç"
                variant="outline"
                onPress={() => setShowComposer(false)}
                style={{flex: 1}}
              />
              <Button
                title="Paylaş"
                onPress={handleCreatePost}
                loading={submitting}
                style={{flex: 1}}
              />
            </View>
          </View>
        </View>
      </Modal>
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
  composeButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.primary,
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
  cardHeaderText: {
    flex: 1,
    marginLeft: 12,
  },
  cardUser: {
    fontSize: SIZES.md,
    fontWeight: '800',
    color: COLORS.darkGray,
  },
  cardTime: {
    fontSize: SIZES.xs,
    color: COLORS.gray,
    marginTop: 3,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 14,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  typeBadgeText: {
    color: COLORS.white,
    fontSize: SIZES.xs,
    fontWeight: '800',
  },
  cardTitle: {
    fontSize: SIZES.lg,
    fontWeight: '800',
    color: COLORS.darkGray,
    marginTop: 12,
  },
  cardDesc: {
    marginTop: 8,
    color: COLORS.gray,
    fontSize: SIZES.md,
    lineHeight: 22,
  },
  metaChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#F8F4FC',
  },
  metaText: {
    color: COLORS.darkGray,
    fontSize: SIZES.sm,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingBottom: 30,
  },
  modalTitle: {
    fontSize: SIZES.xl,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 14,
  },
  photoPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: SIZES.radius,
    borderWidth: 1.2,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 12,
  },
  photoPickerText: {
    color: COLORS.darkGray,
    fontSize: SIZES.md,
    fontWeight: '600',
  },
  previewImage: {
    width: '100%',
    height: 180,
    borderRadius: SIZES.radiusLg,
    marginBottom: 16,
    backgroundColor: '#F3ECFA',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
});

export default ActivityFeedScreen;
