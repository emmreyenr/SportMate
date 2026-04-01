import React from 'react';
import {Image, StyleSheet, View} from 'react-native';
import Svg, {Circle, Ellipse, Path, Rect} from 'react-native-svg';
import {COLORS} from '../utils/theme';
import SportMateIcon from './SportMateIcon';
import type {AvatarConfig} from '../context/AuthContext';

type Gender = 'male' | 'female' | 'other' | undefined;

interface AppAvatarProps {
  name?: string;
  avatarUrl?: string;
  avatarStyle?: string;
  avatarConfig?: AvatarConfig;
  gender?: Gender;
  size?: number;
}

const AVATAR_THEMES: Record<string, {bg: string; accent: string}> = {
  energy: {bg: '#6B2D8B', accent: '#F5C518'},
  sky: {bg: '#2D7FF9', accent: '#D9ECFF'},
  mint: {bg: '#0E9F8A', accent: '#DDF9F3'},
  sunset: {bg: '#E86A33', accent: '#FFE6D6'},
};

const getGenderIcon = (gender?: Gender) => {
  if (gender === 'female') return 'KADIN';
  if (gender === 'male') return 'ERKEK';
  if (gender === 'other') return 'DIGER';
  return null;
};

const SKIN_TONES: Record<string, string> = {
  acik: '#F8D6C2',
  bugday: '#E5B18A',
  esmer: '#B97852',
  koyu: '#6F4938',
};

const HAIR_COLORS: Record<string, string> = {
  sarisin: '#F3D06B',
  kumral: '#8B5E3C',
  siyah: '#2E2320',
  kizil: '#C45C37',
};

const OUTFIT_COLORS: Record<string, string> = {
  mor: '#6B2D8B',
  mavi: '#2D7FF9',
  yesil: '#0E9F8A',
  turuncu: '#E86A33',
  kirmizi: '#D9485C',
};

const DEFAULT_CONFIG: AvatarConfig = {
  skin_tone: 'acik',
  hair_style: 'short',
  hair_color: 'kumral',
  outfit_color: 'mor',
  accessory: 'none',
};

const HairShape = ({
  style,
  color,
}: {
  style: NonNullable<AvatarConfig['hair_style']>;
  color: string;
}) => {
  switch (style) {
    case 'curly':
      return (
        <>
          <Circle cx="34" cy="37" r="8" fill={color} />
          <Circle cx="46" cy="31" r="10" fill={color} />
          <Circle cx="58" cy="33" r="9" fill={color} />
          <Circle cx="66" cy="40" r="7" fill={color} />
        </>
      );
    case 'ponytail':
      return (
        <>
          <Path
            d="M28 44c0-15 10-24 22-24s22 8 22 24v6H28v-6z"
            fill={color}
          />
          <Path
            d="M67 46c8 3 11 10 8 18-5-3-9-7-11-13"
            fill={color}
          />
        </>
      );
    case 'buzz':
      return <Ellipse cx="50" cy="38" rx="24" ry="14" fill={color} />;
    default:
      return (
        <Path
          d="M27 46c0-16 10-26 23-26s23 10 23 26v5H27v-5z"
          fill={color}
        />
      );
  }
};

const AppAvatar: React.FC<AppAvatarProps> = ({
  name,
  avatarUrl,
  avatarStyle = 'energy',
  avatarConfig,
  gender,
  size = 72,
}) => {
  const theme = AVATAR_THEMES[avatarStyle] || AVATAR_THEMES.energy;
  const genderIcon = getGenderIcon(gender);
  const config = {...DEFAULT_CONFIG, ...avatarConfig};
  const skinColor = SKIN_TONES[config.skin_tone || 'acik'] || SKIN_TONES.acik;
  const hairColor =
    HAIR_COLORS[config.hair_color || 'kumral'] || HAIR_COLORS.kumral;
  const outfitColor =
    OUTFIT_COLORS[config.outfit_color || 'mor'] || OUTFIT_COLORS.mor;
  const innerSize = size - 10;

  if (avatarUrl) {
    return <Image source={{uri: avatarUrl}} style={[styles.image, {width: size, height: size, borderRadius: size / 2}]} />;
  }

  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: theme.bg,
          borderColor: theme.accent,
        },
      ]}>
      <Svg width={innerSize} height={innerSize} viewBox="0 0 100 100">
        <Circle cx="50" cy="50" r="48" fill={theme.accent} opacity="0.28" />
        <Rect x="22" y="66" width="56" height="28" rx="14" fill={outfitColor} />
        <Ellipse cx="50" cy="50" rx="22" ry="26" fill={skinColor} />
        <HairShape
          style={config.hair_style || 'short'}
          color={hairColor}
        />
        {config.accessory === 'glasses' ? (
          <>
            <Rect x="34" y="46" width="12" height="9" rx="3" stroke={theme.bg} strokeWidth="3" fill="none" />
            <Rect x="54" y="46" width="12" height="9" rx="3" stroke={theme.bg} strokeWidth="3" fill="none" />
            <Rect x="46" y="49" width="8" height="2.5" rx="1" fill={theme.bg} />
          </>
        ) : null}
        {config.accessory === 'bandana' ? (
          <>
            <Path d="M28 46h44v7H28z" fill={theme.bg} opacity="0.92" />
            <Path d="M66 53l5 7" stroke={theme.bg} strokeWidth="4" strokeLinecap="round" />
          </>
        ) : null}
        <Circle cx="42" cy="52" r="2.3" fill="#2E2320" />
        <Circle cx="58" cy="52" r="2.3" fill="#2E2320" />
        <Path
          d="M42 63c3 3 13 3 16 0"
          stroke="#9B5A3C"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
      {genderIcon ? (
        <View style={[styles.genderBadge, {backgroundColor: theme.accent}]}>
          <SportMateIcon name={genderIcon} size={12} color={theme.bg} />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  image: {
    borderWidth: 3,
    borderColor: COLORS.secondary,
  },
  avatar: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    position: 'relative',
  },
  genderBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
});

export default AppAvatar;
