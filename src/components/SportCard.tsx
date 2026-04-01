import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {COLORS, SIZES, SHADOWS} from '../utils/theme';
import BadgeIcon from './BadgeIcon';
import AppAvatar from './AppAvatar';

interface SportCardProps {
  name: string;
  sportLevel: string;
  trustScore: number;
  sport: string;
  avatarUrl?: string;
  gender?: 'male' | 'female' | 'other';
  avatarStyle?: string;
  onPress: () => void;
}

const getSportGlyph = (sport: string): string => {
  const icons: Record<string, string> = {
    futbol: 'FT',
    basketbol: 'BS',
    tenis: 'TN',
    voleybol: 'VL',
    yuzme: 'YZ',
    koşu: 'KS',
    kosu: 'KS',
    bisiklet: 'BK',
    fitness: 'FN',
  };
  return icons[sport.toLowerCase()] || 'SP';
};

const SportCard: React.FC<SportCardProps> = ({
  name,
  sportLevel,
  trustScore,
  sport,
  avatarUrl,
  gender,
  avatarStyle,
  onPress,
}) => {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.88}>
      <View style={styles.header}>
        <AppAvatar
          name={name}
          avatarUrl={avatarUrl}
          gender={gender}
          avatarStyle={avatarStyle}
          size={52}
        />
        <View style={styles.info}>
          <Text style={styles.name}>{name}</Text>
          <View style={styles.badges}>
            <View style={styles.badge}>
              <BadgeIcon label="GP" size={22} color={COLORS.danger} backgroundColor="#FFEDEE" />
              <Text style={styles.badgeText}>{trustScore.toFixed(1)}/5</Text>
            </View>
            <View style={[styles.badge, styles.sportBadge]}>
              <BadgeIcon label={getSportGlyph(sport)} size={22} color={COLORS.primary} backgroundColor="#FFFFFF" />
              <Text style={styles.badgeText}>{sportLevel}</Text>
            </View>
          </View>
        </View>
        <BadgeIcon label={getSportGlyph(sport)} size={38} color={COLORS.secondary} backgroundColor="#FFF8E1" />
      </View>
      <View style={styles.footer}>
        <Text style={styles.sportName}>{sport}</Text>
        <View style={styles.matchButton}>
          <BadgeIcon label="ES" size={20} color={COLORS.white} backgroundColor="rgba(255,255,255,0.18)" />
          <Text style={styles.matchText}>Eşleş</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    padding: 16,
    marginBottom: 12,
    ...SHADOWS.medium,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    marginLeft: 12,
  },
  name: {
    fontSize: SIZES.lg,
    fontWeight: '700',
    color: COLORS.black,
    marginBottom: 4,
  },
  badges: {
    flexDirection: 'row',
    gap: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  sportBadge: {
    backgroundColor: '#F0E6F6',
  },
  badgeText: {
    fontSize: SIZES.xs,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  sportName: {
    fontSize: SIZES.md,
    color: COLORS.gray,
    fontWeight: '500',
  },
  matchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  matchText: {
    color: COLORS.white,
    fontSize: SIZES.sm,
    fontWeight: '700',
  },
});

export default SportCard;
