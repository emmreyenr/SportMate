import React, {useEffect, useMemo, useState} from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MapView, {Callout, Marker} from 'react-native-maps';
import {COLORS, SIZES, SHADOWS} from '../../utils/theme';
import {supabase} from '../../services/supabase';
import {cacheGet, cacheSet} from '../../services/offlineCache';
import {
  formatLocationLabel,
  INITIAL_REGION,
  resolveCoords,
} from '../../services/location';
import BadgeIcon from '../../components/BadgeIcon';

type MapTab = 'all' | 'rentals' | 'availability' | 'partners' | 'lessons';

const CACHE_KEY_MAP = 'map_entities';

const TAB_CONFIG = [
  {key: 'all', label: 'Tümü', icon: 'HR', color: COLORS.primary},
  {key: 'rentals', label: 'Kiralama', icon: 'KR', color: '#8E44AD'},
  {key: 'availability', label: 'Müsaitlik', icon: 'MS', color: '#00A896'},
  {key: 'partners', label: 'Partnerler', icon: 'ES', color: '#2D7FF9'},
  {key: 'lessons', label: 'Dersler', icon: 'DR', color: '#FF9800'},
] as const;

const buildTypeMeta = (type: MapTab | 'all') => {
  switch (type) {
    case 'rentals':
      return {pinColor: '#8E44AD', icon: 'KR', label: 'Kiralama'};
    case 'availability':
      return {pinColor: '#00A896', icon: 'MS', label: 'Müsaitlik'};
    case 'partners':
      return {pinColor: '#2D7FF9', icon: 'ES', label: 'Partner'};
    case 'lessons':
      return {pinColor: '#FF9800', icon: 'DR', label: 'Ders'};
    default:
      return {pinColor: COLORS.primary, icon: 'HR', label: 'SportMate'};
  }
};

const MapScreen = ({navigation}: any) => {
  const [filter, setFilter] = useState<MapTab>('all');
  const [entities, setEntities] = useState<any[]>([]);

  useEffect(() => {
    loadEntities();
  }, []);

  const loadEntities = async () => {
    const cached = await cacheGet<any[]>(CACHE_KEY_MAP);
    if (cached?.length) {
      setEntities(cached);
    }

    try {
      const [rentalsRes, availabilityRes, profilesRes, lessonsRes] = await Promise.all([
        supabase.from('rentals').select('*').eq('available', true).limit(40),
        supabase
          .from('availability_posts')
          .select(
            '*, user:profiles!user_id(id, full_name, avatar_url, favorite_sports, sport_level, location, latitude, longitude)',
          )
          .eq('status', 'active')
          .limit(40),
        supabase
          .from('profiles')
          .select('id, full_name, favorite_sports, sport_level, trust_score, location, latitude, longitude')
          .eq('role', 'user')
          .limit(40),
        supabase
          .from('lessons')
          .select(
            '*, instructor:profiles!instructor_id(id, full_name, location, latitude, longitude)',
          )
          .eq('available', true)
          .limit(30),
      ]);

      const mapped = [
        ...(rentalsRes.data || []).map(item => ({
          id: `rental-${item.id}`,
          type: 'rentals',
          title: item.name,
          subtitle: `${item.sport || 'Spor'} • ${item.price} TL`,
          description: item.description || 'Kiralama fırsatı',
          location: formatLocationLabel(item.location),
          coords: resolveCoords(item.location, item.latitude, item.longitude),
        })),
        ...(availabilityRes.data || []).map(post => ({
          id: `availability-${post.id}`,
          type: 'availability',
          title: `${post.user?.full_name || 'Sporcu'} müsait`,
          subtitle: `${post.sport} • ${post.time_label}`,
          description: post.note || 'Yeni müsaitlik ilanı',
          location: formatLocationLabel(post.location || post.user?.location),
          coords: resolveCoords(
            post.location || post.user?.location,
            post.latitude || post.user?.latitude,
            post.longitude || post.user?.longitude,
          ),
        })),
        ...(profilesRes.data || []).map(profile => ({
          id: `partner-${profile.id}`,
          type: 'partners',
          title: profile.full_name,
          subtitle: `${profile.favorite_sports?.[0] || 'Sporcu'} • ${profile.sport_level || 'Orta'}`,
          description: `${profile.trust_score?.toFixed?.(1) || '5.0'} güven puanı`,
          location: formatLocationLabel(profile.location),
          coords: resolveCoords(profile.location, profile.latitude, profile.longitude),
        })),
        ...(lessonsRes.data || []).map(lesson => ({
          id: `lesson-${lesson.id}`,
          type: 'lessons',
          title: lesson.title,
          subtitle: `${lesson.sport} • ${lesson.price} TL`,
          description: lesson.description || 'Yeni ders fırsatı',
          location: formatLocationLabel(lesson.location || lesson.instructor?.location),
          coords: resolveCoords(
            lesson.location || lesson.instructor?.location,
            lesson.latitude || lesson.instructor?.latitude,
            lesson.longitude || lesson.instructor?.longitude,
          ),
        })),
      ];

      setEntities(mapped);
      await cacheSet(CACHE_KEY_MAP, mapped);
    } catch (error) {
      console.error('Map fetch error:', error);
    }
  };

  const filteredEntities = useMemo(() => {
    if (filter === 'all') {
      return entities;
    }
    return entities.filter(item => item.type === filter);
  }, [entities, filter]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <View style={styles.backIcon}>
            <BadgeIcon label=">" size={20} color={COLORS.primary} backgroundColor="transparent" />
          </View>
        </TouchableOpacity>
        <View style={{flex: 1}}>
          <Text style={styles.title}>Harita</Text>
          <Text style={styles.subtitle}>Yakındaki saha, partner, ders ve ilanlar</Text>
        </View>
      </View>

      <View style={styles.filters}>
        {TAB_CONFIG.map(item => {
          const active = filter === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              style={[styles.filterChip, active && {backgroundColor: item.color}]}
              onPress={() => setFilter(item.key)}>
              <BadgeIcon
                label={item.icon}
                size={18}
                color={active ? COLORS.white : item.color}
                backgroundColor={active ? 'rgba(255,255,255,0.18)' : '#F5F1FA'}
              />
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <MapView style={styles.map} initialRegion={INITIAL_REGION} showsUserLocation>
        {filteredEntities.map(entity => {
          const meta = buildTypeMeta(entity.type);
          return (
            <Marker
              key={entity.id}
              coordinate={entity.coords}
              pinColor={meta.pinColor}>
              <Callout
                onPress={() =>
                  Alert.alert(
                    entity.title,
                    `${entity.subtitle}\n${entity.location}\n\n${entity.description}`,
                  )
                }>
                <View style={styles.callout}>
                  <View style={styles.calloutTop}>
                    <BadgeIcon label={meta.icon} size={24} color={meta.pinColor} backgroundColor="#F7F0FC" />
                    <Text style={styles.calloutTitle}>{entity.title}</Text>
                  </View>
                  <Text style={styles.calloutMeta}>{entity.subtitle}</Text>
                  <Text style={styles.calloutMeta}>{entity.location}</Text>
                </View>
              </Callout>
            </Marker>
          );
        })}
      </MapView>

      <View style={styles.legend}>
        <View style={styles.legendHeader}>
          <Text style={styles.legendTitle}>Yakındaki fırsatlar</Text>
          <Text style={styles.legendCount}>{filteredEntities.length} sonuç</Text>
        </View>
        {TAB_CONFIG.filter(item => item.key !== 'all').map(item => (
          <View key={item.key} style={styles.legendItem}>
            <BadgeIcon label={item.icon} size={20} color={item.color} backgroundColor="#F5F1FA" />
            <Text style={styles.legendText}>{item.label}</Text>
          </View>
        ))}
      </View>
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
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: SIZES.padding,
    paddingVertical: 10,
    backgroundColor: COLORS.white,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: COLORS.background,
  },
  filterText: {
    fontSize: SIZES.sm,
    fontWeight: '700',
    color: COLORS.primary,
  },
  filterTextActive: {
    color: COLORS.white,
  },
  map: {
    flex: 1,
  },
  callout: {
    width: 170,
    padding: 8,
  },
  calloutTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  calloutTitle: {
    flex: 1,
    fontSize: SIZES.md,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  calloutMeta: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    marginTop: 2,
  },
  legend: {
    paddingHorizontal: SIZES.padding,
    paddingVertical: 14,
    backgroundColor: COLORS.white,
    gap: 8,
    ...SHADOWS.small,
  },
  legendHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  legendTitle: {
    fontSize: SIZES.md,
    fontWeight: '800',
    color: COLORS.darkGray,
  },
  legendCount: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendText: {
    color: COLORS.gray,
    fontSize: SIZES.sm,
    fontWeight: '600',
  },
});

export default MapScreen;
