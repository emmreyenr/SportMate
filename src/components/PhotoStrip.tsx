import React from 'react';
import {Image, ScrollView, StyleSheet, Text, View} from 'react-native';
import {COLORS, SIZES, SHADOWS} from '../utils/theme';

interface PhotoStripProps {
  images?: string[];
  label?: string;
  compact?: boolean;
}

const PhotoStrip: React.FC<PhotoStripProps> = ({images = [], label = 'Fotoğraflar', compact = false}) => {
  const validImages = images.filter(Boolean);

  if (validImages.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}>
        {validImages.map((image, index) => (
          <Image
            key={`${image}-${index}`}
            source={{uri: image}}
            style={[styles.image, compact && styles.imageCompact]}
            resizeMode="cover"
          />
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 12,
  },
  label: {
    fontSize: SIZES.sm,
    fontWeight: '700',
    color: COLORS.darkGray,
    marginBottom: 8,
  },
  row: {
    gap: 10,
    paddingRight: 6,
  },
  image: {
    width: 148,
    height: 110,
    borderRadius: SIZES.radius,
    backgroundColor: '#EFEAF6',
    ...SHADOWS.small,
  },
  imageCompact: {
    width: 108,
    height: 84,
  },
});

export default PhotoStrip;
