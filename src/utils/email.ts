const TURKISH_EMAIL_MAP: Record<string, string> = {
  ç: 'c',
  ğ: 'g',
  ı: 'i',
  İ: 'i',
  ö: 'o',
  ş: 's',
  ü: 'u',
  Ç: 'c',
  Ğ: 'g',
  Ö: 'o',
  Ş: 's',
  Ü: 'u',
};

export const normalizeEmail = (value: string) =>
  value
    .trim()
    .replace(/\s+/g, '')
    .replace(/[çğıİöşüÇĞÖŞÜ]/g, char => TURKISH_EMAIL_MAP[char] || char)
    .toLowerCase();
