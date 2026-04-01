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

type TabType = 'saha' | 'ekipman';

const DEMO_VENUES = [
  {
    id: '1',
    name: 'Maslak Tenis Kortu',
    type: 'saha',
    sport: 'Tenis',
    price: 1250,
    location: 'Maslak, İstanbul',
    description: 'Profesyonel tenis kortu, aydınlatmalı',
    available: true,
    rating: 4.8,
    review_count: 61,
    owner_name: 'Maslak Sports Club',
    owner_rating: 4.9,
    available_slots: ['18:00', '19:30', '21:00'],
  },
  {
    id: '2',
    name: 'Kadıköy Halı Saha',
    type: 'saha',
    sport: 'Futbol',
    price: 800,
    location: 'Kadıköy, İstanbul',
    description: 'Kapalı halı saha, 7v7',
    available: true,
    rating: 4.6,
    review_count: 48,
    owner_name: 'Kadıköy Arena',
    owner_rating: 4.7,
    available_slots: ['17:00', '20:00', '22:00'],
  },
];

const DEMO_EQUIPMENT = [
  {
    id: '4',
    name: 'Wilson Tenis Raketi',
    type: 'ekipman',
    sport: 'Tenis',
    price: 1550,
    location: 'Ekipman Kiralık',
    description: 'Wilson Pro Staff profesyonel raket',
    available: true,
    rating: 4.9,
    review_count: 32,
    owner_name: 'Court Supply',
    owner_rating: 4.8,
    available_slots: ['Bugün 14:00', 'Yarın 10:00', 'Yarın 18:00'],
  },
  {
    id: '5',
    name: 'Nike Futbol Topu',
    type: 'ekipman',
    sport: 'Futbol',
    price: 250,
    location: 'Ekipman Kiralık',
    description: 'FIFA onaylı maç topu',
    available: true,
    rating: 4.5,
    review_count: 18,
    owner_name: 'Goal House',
    owner_rating: 4.7,
    available_slots: ['Bugün 16:00', 'Yarın 12:00', 'Yarın 19:00'],
  },
];

const getTypeGlyph = (tab: TabType) => (tab === 'saha' ? 'SH' : 'EK');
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

const enrichItem = (item: any, type: TabType) => ({
  rating: 4.7,
  review_count: 24,
  owner_name: type === 'saha' ? 'SportMate Partneri' : 'Ekipman Sahibi',
  owner_rating: 4.8,
  available_slots: type === 'saha' ? ['18:00', '20:00', '21:30'] : ['Bugün 15:00', 'Yarın 11:00'],
  ...item,
});

const RentalScreen = () => {
  const [activeTab, setActiveTab] = useState<TabType>('saha');
  const [venues, setVenues] = useState<any[]>(DEMO_VENUES);
  const [equipment, setEquipment] = useState<any[]>(DEMO_EQUIPMENT);
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const {user} = useAuth();

  useEffect(() => {
    fetchRentals();
  }, []);

  const fetchRentals = async () => {
    const {data: venueData} = await supabase
      .from('rentals')
      .select('*')
      .eq('type', 'saha')
      .eq('available', true);
    if (venueData && venueData.length > 0) {
      setVenues(venueData.map(item => enrichItem(item, 'saha')));
    }

    const {data: equipData} = await supabase
      .from('rentals')
      .select('*')
      .eq('type', 'ekipman')
      .eq('available', true);
    if (equipData && equipData.length > 0) {
      setEquipment(equipData.map(item => enrichItem(item, 'ekipman')));
    }
  };

  const openRentalDetails = (item: any) => {
    setSelectedItem(item);
    setSelectedSlot(item.available_slots?.[0] || '');
  };

  const confirmRental = async () => {
    if (!selectedItem) return;
    if (!selectedSlot) {
      Alert.alert('Eksik Bilgi', 'Lütfen bir saat seç.');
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
        'Talep Oluşturuldu',
        `${selectedItem.name} için ${selectedSlot} saatine kiralama talebin gönderildi.`,
      );
      setSelectedItem(null);
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    }
  };

  const data = useMemo(
    () => (activeTab === 'saha' ? venues : equipment),
    [activeTab, venues, equipment],
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Saha & Ekipman Kirala</Text>
      </View>

      <View style={styles.tabs}>
        {(['saha', 'ekipman'] as TabType[]).map(tab => {
          const isActive = activeTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, isActive && styles.tabActive]}
              onPress={() => setActiveTab(tab)}>
              <BadgeIcon
                label={getTypeGlyph(tab)}
                size={22}
                color={isActive ? COLORS.white : COLORS.primary}
                backgroundColor={isActive ? 'rgba(255,255,255,0.16)' : '#F3ECFA'}
              />
              <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                {tab === 'saha' ? 'Saha Kiralama' : 'Ekipman Kiralama'}
              </Text>
            </TouchableOpacity>
          );
        })}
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
                label={activeTab === 'saha' ? 'SA' : getSportGlyph(item.sport)}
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
                  {item.rating?.toFixed(1)} puan • {item.review_count} değerlendirme
                </Text>
              </View>
              <View style={styles.metaRow}>
                <BadgeIcon label="MS" size={18} color={COLORS.success} backgroundColor="#EAF8EF" />
                <Text style={styles.metaValue}>
                  {item.available_slots?.[0]} ve sonrası müsait
                </Text>
              </View>
              {item.description ? <Text style={styles.cardDesc}>{item.description}</Text> : null}
              <View style={styles.cardFooter}>
                <View>
                  <Text style={styles.priceLabel}>Fiyat</Text>
                  <Text style={styles.price}>{item.price} TL</Text>
                </View>
                <TouchableOpacity
                  style={[
                    styles.detailButton,
                    activeTab === 'ekipman' && styles.detailButtonAlt,
                  ]}
                  onPress={() => openRentalDetails(item)}>
                  <Text
                    style={[
                      styles.detailButtonText,
                      activeTab === 'ekipman' && styles.detailButtonTextAlt,
                    ]}>
                    Detayları Gör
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
                    label={selectedItem.type === 'saha' ? 'SA' : getSportGlyph(selectedItem.sport)}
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
                  <Text style={styles.infoTitle}>Özet</Text>
                  <Text style={styles.infoLine}>Puan: {selectedItem.rating?.toFixed(1)} / 5</Text>
                  <Text style={styles.infoLine}>Değerlendirme: {selectedItem.review_count}</Text>
                  <Text style={styles.infoLine}>Sahip: {selectedItem.owner_name}</Text>
                  <Text style={styles.infoLine}>Sahip Puanı: {selectedItem.owner_rating?.toFixed(1)}</Text>
                </View>

                <View style={styles.infoCard}>
                  <Text style={styles.infoTitle}>Açıklama</Text>
                  <Text style={styles.infoLine}>{selectedItem.description}</Text>
                </View>

                <View style={styles.infoCard}>
                  <Text style={styles.infoTitle}>Müsait Zamanlar</Text>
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
                    <Text style={styles.priceLabel}>Talep fiyatı</Text>
                    <Text style={styles.price}>{selectedItem.price} TL</Text>
                  </View>
                  <View style={styles.footerActions}>
                    <TouchableOpacity style={styles.secondaryBtn} onPress={() => setSelectedItem(null)}>
                      <Text style={styles.secondaryBtnText}>Vazgeç</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.primaryBtn,
                        selectedItem.type === 'ekipman' && styles.primaryBtnAlt,
                      ]}
                      onPress={confirmRental}>
                      <Text
                        style={[
                          styles.primaryBtnText,
                          selectedItem.type === 'ekipman' && styles.primaryBtnTextAlt,
                        ]}>
                        Talep Gönder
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
  title: {
    fontSize: SIZES.xxl,
    fontWeight: '800',
    color: COLORS.primary,
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: SIZES.padding,
    paddingBottom: 12,
    backgroundColor: COLORS.white,
    gap: 10,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: SIZES.radius,
    backgroundColor: COLORS.background,
  },
  tabActive: {
    backgroundColor: COLORS.primary,
  },
  tabText: {
    fontSize: SIZES.sm,
    fontWeight: '700',
    color: COLORS.primary,
  },
  tabTextActive: {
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
