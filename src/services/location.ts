export const INITIAL_REGION = {
  latitude: 41.0082,
  longitude: 28.9784,
  latitudeDelta: 0.18,
  longitudeDelta: 0.18,
};

export const LOCATION_COORDS: Record<string, {latitude: number; longitude: number}> = {
  'maslak': {latitude: 41.1082, longitude: 29.02},
  'kadikoy': {latitude: 40.9819, longitude: 29.029},
  'besiktas': {latitude: 41.0429, longitude: 29.0045},
  'uskudar': {latitude: 41.0241, longitude: 29.0147},
  'sisli': {latitude: 41.0598, longitude: 28.9859},
  'bakirkoy': {latitude: 40.979, longitude: 28.8714},
  'levent': {latitude: 41.082, longitude: 29.0116},
  'taksim': {latitude: 41.037, longitude: 28.985},
  'atasehir': {latitude: 40.9873, longitude: 29.1244},
  'bostanci': {latitude: 40.9522, longitude: 29.0964},
};

const normalizeLocationKey = (value?: string) =>
  (value || '')
    .trim()
    .toLowerCase()
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u');

const buildDeterministicOffset = (seed: string) => {
  const chars = Array.from(seed);
  const total = chars.reduce((sum, char, index) => sum + char.charCodeAt(0) * (index + 1), 0);
  const latitudeOffset = (((total % 17) - 8) / 1000) * 4;
  const longitudeOffset = ((((Math.floor(total / 17) % 17) - 8) / 1000) * 4);
  return {
    latitude: INITIAL_REGION.latitude + latitudeOffset,
    longitude: INITIAL_REGION.longitude + longitudeOffset,
  };
};

export const resolveCoords = (
  location?: string | null,
  latitude?: number | null,
  longitude?: number | null,
) => {
  if (typeof latitude === 'number' && typeof longitude === 'number') {
    return {latitude, longitude};
  }

  const normalized = normalizeLocationKey(location || undefined);
  const matchedKey = Object.keys(LOCATION_COORDS).find(key => normalized.includes(key));
  if (matchedKey) {
    return LOCATION_COORDS[matchedKey];
  }

  return buildDeterministicOffset(normalized || 'sportmate');
};

export const formatLocationLabel = (value?: string | null) => {
  if (!value) {
    return 'İstanbul';
  }

  return value
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)
    .join(', ');
};
