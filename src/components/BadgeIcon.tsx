import React from 'react';
import {View, StyleSheet} from 'react-native';
import {COLORS} from '../utils/theme';
import SportMateIcon from './SportMateIcon';

interface BadgeIconProps {
  label: string;
  size?: number;
  color?: string;
  backgroundColor?: string;
  rounded?: boolean;
  outlineColor?: string;
}

const BadgeIcon: React.FC<BadgeIconProps> = ({
  label,
  size = 22,
  color = COLORS.primary,
  backgroundColor = '#F3ECFA',
  rounded = true,
  outlineColor,
}) => {
  const radius = rounded ? size / 2 : 10;

  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor,
          borderColor: outlineColor ?? 'transparent',
        },
      ]}>
      <SportMateIcon name={label} size={Math.max(12, size * 0.58)} color={color} />
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
});

export default BadgeIcon;
