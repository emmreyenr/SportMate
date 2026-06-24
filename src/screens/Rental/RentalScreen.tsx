import React, {useEffect, useMemo, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  FlatList,
  Modal,
  ScrollView,
} from 'react-native';
import {COLORS, SIZES, SHADOWS} from '../../utils/theme';
import {supabase} from '../../services/supabase';
import {useAuth} from '../../context/AuthContext';
import BadgeIcon from '../../components/BadgeIcon';
import {cacheGet, cacheSet} from '../../services/offlineCache';
import PhotoStrip from '../../components/PhotoStrip';
import Input from '../../components/Input';

type SportFilter = 'Tumu' | 'Futbol' | 'Basketbol' | 'Tenis' | 'Voleybol';
type PriceSort = 'none' | 'asc' | 'desc';

const SPORT_FILTERS: SportFilter[] = ['Tumu', 'Futbol', 'Basketbol', 'Tenis', 'Voleybol'];

const CACHE_KEY_EQUIPMENT = 'rentals_equipment';

const DEMO_EQUIPMENT = [
  {
    id: '4',
    name: 'Wilson Tenis Raketi',
    type: 'ekipman',
    sport: 'Tenis',
    price: 1550,
    location: 'Ekipman Kiralik',
    description: 'Wilson Pro Staff profesyonel raket',
    available: true,
    rating: 4.9,
    review_count: 32,
    owner_name: 'Court Supply',
    owner_rating: 4.8,
    available_slots: ['Bugun 14:00', 'Yarin 10:00', 'Yarin 18:00'],
    gallery_urls: [
      'https://images.unsplash.com/photo-1542144612-1b3641ec3459?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    id: '5',
    name: 'Nike Futbol Topu',
    type: 'ekipman',
    sport: 'Futbol',
    price: 250,
    location: 'Ekipman Kiralik',
    description: 'FIFA onayli mac topu',
    available: true,
    rating: 4.5,
    review_count: 18,
    owner_name: 'Goal House',
    owner_rating: 4.7,
    available_slots: ['Bugun 16:00', 'Yarin 12:00', 'Yarin 19:00'],
    gallery_urls: [
      'https://images.unsplash.com/photo-1517466787929-bc90951d0974?auto=format&fit=crop&w=900&q=80',
    ],
  },
];

const getSportGlyph = (sport?: string) => {
  const map: Record<string, string> = {
    Tenis: 'TN',
    Futbol: 'FT',
    Basketbol: 'BS',
    Voleybol: 'VL',
    Fitness: 'FN',
  };
  return map[sport || ''] || 'SP';
};

const enrichItem = (item: any) => ({
  rating: 4.7,
  review_count: 24,
  owner_name: 'Ekipman Sahibi',
  owner_rating: 4.8,
  available_slots: ['Bugun 15:00', 'Yarin 11:00'],
  gallery_urls: item.gallery_urls || [],
  ...item,
});

const RentalScreen = () => {
  const [equipment, setEquipment] = useState<any[]>(DEMO_EQUIPMENT);
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [sportFilter, setSportFilter] = useState<SportFilter>('Tumu');
  const [priceSort, setPriceSort] = useState<PriceSort>('none');
  const [locationQuery, setLocationQuery] = useState('');
  const {user} = useAuth();

  useEffect(() => {
    loadCachedRentals();
    fetchRentals();
  }, []);

  const loadCachedRentals = async () => {
    const cachedEquipment = await cacheGet<any[]>(CACHE_KEY_EQUIPMENT);
    if (cachedEquipment && cachedEquipment.length > 0) {
      setEquipment(cachedEquipment);
    }
  };

  const fetchRentals = async () => {
    const {data: equipData} = await supabase
      .from('rentals')
      .select('*')
      .eq('type', 'ekipman')
      .eq('available', true);
    if (equipData && equipData.length > 0) {
      const enriched = equipData.map(item => enrichItem(item));
      setEquipment(enriched);
      await cacheSet(CACHE_KEY_EQUIPMENT, enriched);
    }
  };

  const openRentalDetails = (item: any) => {
    setSelectedItem(item);
    setSelectedSlot(item.available_slots?.[0] || '');
  };

  const confirmRental = async () => {
    if (!selectedItem) return;
    if (!selectedSlot) {
      Alert.alert('Eksik Bilgi', 'Lutfen bir saat sec.');
      return;
    }

    try {
      await supabase.from('rental_bookings').insert({
        rental_id: selectedItem.id,
        user_id: user?.id,
        status: 'pending',
        booking_date: new Date().toISOString(),
      });
      Alert.alert(
        'Talep Olusturuldu',
        `${selectedItem.name} icin ${selectedSlot} saatine kiralama talebin gonderildi.`,
      );
      setSelectedItem(null);
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    }
  };

  const togglePriceSort = () => {
    setPriceSort(prev => {
      if (prev === 'none') return 'asc';
      if (prev === 'asc') return 'desc';
      return 'none';
    });
  };

  const priceSortLabel = useMemo(() => {
    if (priceSort === 'asc') return 'Fiyat: Artan';
    if (priceSort === 'desc') return 'Fiyat: Azalan';
    return 'Fiyat Sirala';
  }, [priceSort]);

  const data = useMemo(() => {
    let items = equipment;

    if (sportFilter !== 'Tumu') {
      items = items.filter(item => item.sport === sportFilter);
    }

    if (locationQuery.trim()) {
      const normalizedQuery = locationQuery.trim().toLowerCase();
      items = items.filter(item =>
        `${item.location || ''} ${item.name || ''}`.toLowerCase().includes(normalizedQuery),
      );
    }

    if (priceSort === 'asc') {
      items = [...items].sort((a, b) => a.price - b.price);
    } else if (priceSort === 'desc') {
      items = [...items].sort((a, b) => b.price - a.price);
    }

    return items;
  }, [equipment, sportFilter, priceSort, locationQuery]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Ekipman Kirala</Text>
        <Text style={styles.subtitle}>Sadece ekipman kiralama listeleri burada yer alir.</Text>
      </View>

      <View style={styles.filterSection}>
        <Input
          placeholder="Konum veya alan adı ile filtrele"
          value={locationQuery}
          onChangeText={setLocationQuery}
          icon="phone-outline"
          autoCapitalize="words"
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sportFilterRow}>
          {SPORT_FILTERS.map(sport => {
            const isActive = sportFilter === sport;
            return (
              <TouchableOpacity
                key={sport}
                style={[styles.sportChip, isActive && styles.sportChipActive]}
                onPress={() => setSportFilter(sport)}>
                {sport !== 'Tumu' && (
                  <BadgeIcon
                    label={getSportGlyph(sport)}
                    size={16}
                    color={isActive ? COLORS.white : COLORS.primary}
                    backgroundColor={isActive ? 'rgba(255,255,255,0.16)' : '#F3ECFA'}
                  />
                )}
                <Text style={[styles.sportChipText, isActive && styles.sportChipTextActive]}>
                  {sport === 'Tumu' ? 'Tumu' : sport}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        <TouchableOpacity
          style={[styles.priceSortButton, priceSort !== 'none' && styles.priceSortButtonActive]}
          onPress={togglePriceSort}>
          <BadgeIcon
            label="TL"
            size={16}
            color={priceSort !== 'none' ? COLORS.white : COLORS.primary}
            backgroundColor={priceSort !== 'none' ? 'rgba(255,255,255,0.16)' : '#F3ECFA'}
          />
          <Text style={[styles.priceSortText, priceSort !== 'none' && styles.priceSortTextActive]}>
            {priceSortLabel}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={data}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({item}) => (
          <View style={styles.card}>
              <View style={styles.cardImage}>
              <BadgeIcon
                label={getSportGlyph(item.sport)}
                size={56}
                color={COLORS.primary}
                backgroundColor="#F3ECFA"
              />
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <View style={styles.metaRow}>
                <BadgeIcon label="KM" size={18} color={COLORS.gray} backgroundColor="#F7F7F7" />
                <Text style={styles.cardLocation}>{item.location}</Text>
              </View>
              <View style={styles.metaRow}>
                <BadgeIcon label="PU" size={18} color={COLORS.secondary} backgroundColor="#FFF8E1" />
                <Text style={styles.metaValue}>
                  {item.rating?.toFixed(1)} puan * {item.review_count} degerlendirme
                </Text>
              </View>
              <View style={styles.metaRow}>
                <BadgeIcon label="MS" size={18} color={COLORS.success} backgroundColor="#EAF8EF" />
                <Text style={styles.metaValue}>
                  {item.available_slots?.[0]} ve sonrasi musait
                </Text>
              </View>
              <PhotoStrip images={item.gallery_urls} label="Galeri" compact />
              {item.description ? <Text style={styles.cardDesc}>{item.description}</Text> : null}
              <View style={styles.cardFooter}>
                <View>
                  <Text style={styles.priceLabel}>Fiyat</Text>
                  <Text style={styles.price}>{item.price} TL</Text>
                </View>
                <TouchableOpacity
                  style={[
                    styles.detailButton,
                    styles.detailButtonAlt,
                  ]}
                  onPress={() => openRentalDetails(item)}>
                  <Text
                    style={[
                      styles.detailButtonText,
                      styles.detailButtonTextAlt,
                    ]}>
                    Detaylari Gor
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      />

      <Modal visible={!!selectedItem} transparent animationType="slide" onRequestClose={() => setSelectedItem(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {selectedItem ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.modalHeader}>
                  <BadgeIcon
                    label={getSportGlyph(selectedItem.sport)}
                    size={54}
                    color={COLORS.primary}
                    backgroundColor="#F3ECFA"
                  />
                  <View style={{flex: 1, marginLeft: 12}}>
                    <Text style={styles.modalTitle}>{selectedItem.name}</Text>
                    <Text style={styles.modalSubtitle}>{selectedItem.location}</Text>
                  </View>
                </View>

                <View style={styles.infoCard}>
                  <Text style={styles.infoTitle}>Ozet</Text>
                  <Text style={styles.infoLine}>Puan: {selectedItem.rating?.toFixed(1)} / 5</Text>
                  <Text style={styles.infoLine}>Degerlendirme: {selectedItem.review_count}</Text>
                  <Text style={styles.infoLine}>Sahip: {selectedItem.owner_name}</Text>
                  <Text style={styles.infoLine}>Sahip Puani: {selectedItem.owner_rating?.toFixed(1)}</Text>
                </View>

                <View style={styles.infoCard}>
                  <Text style={styles.infoTitle}>Aciklama</Text>
                  <Text style={styles.infoLine}>{selectedItem.description}</Text>
                </View>

                <PhotoStrip images={selectedItem.gallery_urls} label="Saha / ekipman galeri" />

                <View style={styles.infoCard}>
                  <Text style={styles.infoTitle}>Musait Zamanlar</Text>
                  <View style={styles.slotWrap}>
                    {(selectedItem.available_slots || []).map((slot: string) => {
                      const active = slot === selectedSlot;
                      return (
                        <TouchableOpacity
                          key={slot}
                          style={[styles.slotChip, active && styles.slotChipActive]}
                          onPress={() => setSelectedSlot(slot)}>
                          <Text style={[styles.slotText, active && styles.slotTextActive]}>
                            {slot}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.modalFooter}>
                  <View>
                    <Text style={styles.priceLabel}>Talep fiyati</Text>
                    <Text style={styles.price}>{selectedItem.price} TL</Text>
                  </View>
                  <View style={styles.footerActions}>
                    <TouchableOpacity style={styles.secondaryBtn} onPress={() => setSelectedItem(null)}>
                      <Text style={styles.secondaryBtnText}>Vazgec</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.primaryBtn,
                        styles.primaryBtnAlt,
                      ]}
                      onPress={confirmRental}>
                      <Text
                        style={[
                          styles.primaryBtnText,
                          styles.primaryBtnTextAlt,
                        ]}>
                        Talep Gonder
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </ScrollView>
            ) : null}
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
    paddingTop: 60,
    paddingBottom: 16,
    paddingHorizontal: SIZES.padding,
    backgroundColor: COLORS.white,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
    marginTop: 4,
  },
  filterSection: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SIZES.padding,
    paddingBottom: 12,
    gap: 8,
  },
  sportFilterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 4,
  },
  sportChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sportChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  sportChipText: {
    fontSize: SIZES.sm,
    fontWeight: '700',
    color: COLORS.primary,
  },
  sportChipTextActive: {
    color: COLORS.white,
  },
  priceSortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  priceSortButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  priceSortText: {
    fontSize: SIZES.sm,
    fontWeight: '700',
    color: COLORS.primary,
  },
  priceSortTextActive: {
    color: COLORS.white,
  },
  list: {
    padding: SIZES.padding,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    marginBottom: 14,
    overflow: 'hidden',
    ...SHADOWS.medium,
  },
  cardImage: {
    height: 120,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContent: {
    padding: 14,
  },
  cardTitle: {
    fontSize: SIZES.lg,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  cardLocation: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
  },
  metaValue: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
  },
  cardDesc: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    marginTop: 8,
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  priceLabel: {
    fontSize: SIZES.xs,
    color: COLORS.gray,
  },
  price: {
    fontSize: SIZES.xxl,
    fontWeight: '800',
    color: COLORS.primary,
  },
  detailButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
  },
  detailButtonAlt: {
    backgroundColor: COLORS.secondary,
  },
  detailButtonText: {
    color: COLORS.white,
    fontSize: SIZES.sm,
    fontWeight: '700',
  },
  detailButtonTextAlt: {
    color: COLORS.black,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.32)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '86%',
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: SIZES.xl,
    fontWeight: '800',
    color: COLORS.darkGray,
  },
  modalSubtitle: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    marginTop: 4,
  },
  infoCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    padding: 14,
    marginBottom: 12,
    ...SHADOWS.small,
  },
  infoTitle: {
    fontSize: SIZES.md,
    fontWeight: '800',
    color: COLORS.darkGray,
    marginBottom: 8,
  },
  infoLine: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    lineHeight: 20,
  },
  slotWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  slotChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#F3ECFA',
  },
  slotChipActive: {
    backgroundColor: COLORS.primary,
  },
  slotText: {
    color: COLORS.primary,
    fontSize: SIZES.sm,
    fontWeight: '700',
  },
  slotTextActive: {
    color: COLORS.white,
  },
  modalFooter: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    padding: 14,
    marginBottom: 8,
    ...SHADOWS.small,
  },
  footerActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  secondaryBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: COLORS.darkGray,
    fontWeight: '700',
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: 'center',
  },
  primaryBtnAlt: {
    backgroundColor: COLORS.secondary,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontWeight: '700',
  },
  primaryBtnTextAlt: {
    color: COLORS.black,
  },
});

export default RentalScreen;
