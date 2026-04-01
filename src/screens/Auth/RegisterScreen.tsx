import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import {COLORS, SIZES} from '../../utils/theme';
import Button from '../../components/Button';
import Input from '../../components/Input';
import {useAuth} from '../../context/AuthContext';
import AppAvatar from '../../components/AppAvatar';
import BadgeIcon from '../../components/BadgeIcon';
import {launchImageLibrary} from 'react-native-image-picker';
import {normalizeEmail} from '../../utils/email';

const SPORTS = [
  {id: 'futbol', name: 'Futbol', glyph: 'FT', color: '#2E8B57', soft: '#E6F7EE'},
  {id: 'basketbol', name: 'Basketbol', glyph: 'BS', color: '#F28C28', soft: '#FFF0E2'},
  {id: 'tenis', name: 'Tenis', glyph: 'TN', color: '#7A9E1F', soft: '#EFF7D9'},
  {id: 'voleybol', name: 'Voleybol', glyph: 'VL', color: '#FF6B8A', soft: '#FFE8EE'},
  {id: 'yuzme', name: 'Yüzme', glyph: 'YZ', color: '#1F8EFA', soft: '#E8F3FF'},
  {id: 'kosu', name: 'Koşu', glyph: 'KS', color: '#9B51E0', soft: '#F1E7FF'},
  {id: 'bisiklet', name: 'Bisiklet', glyph: 'BK', color: '#00A896', soft: '#E2F8F5'},
  {id: 'fitness', name: 'Fitness', glyph: 'FN', color: '#E63946', soft: '#FFE7EA'},
];

const LEVELS = [
  {label: 'Başlangıç', glyph: 'SV', color: '#4CAF50', soft: '#E8F5E9'},
  {label: 'Orta', glyph: 'SV', color: '#FF9800', soft: '#FFF3E0'},
  {label: 'İleri', glyph: 'SV', color: '#7E57C2', soft: '#F1EBFF'},
];

const GENDERS = [
  {id: 'female', label: 'Kadın', glyph: 'KADIN', color: '#E93F7A', soft: '#FFE5EF'},
  {id: 'male', label: 'Erkek', glyph: 'ERKEK', color: '#2D7FF9', soft: '#E7F0FF'},
  {id: 'other', label: 'Belirtmek İstemiyorum', glyph: 'DIGER', color: '#7E57C2', soft: '#F2E9FF'},
];

const AVATAR_STYLES = [
  {id: 'energy', label: 'Enerji'},
  {id: 'sky', label: 'Gokyuzu'},
  {id: 'mint', label: 'Mint'},
  {id: 'sunset', label: 'Gunes'},
];

const ArrowGlyph = ({direction = 'left', color = COLORS.primary}: {direction?: 'left' | 'right'; color?: string}) => (
  <View style={direction === 'left' ? styles.arrowLeft : undefined}>
    <BadgeIcon label=">" size={22} color={color} backgroundColor="transparent" />
  </View>
);

const BadgeGlyph = ({
  label,
  color,
  selected = false,
}: {
  label: string;
  color: string;
  selected?: boolean;
}) => (
  <View
    style={[
      styles.glyphBadge,
      {backgroundColor: selected ? 'rgba(255,255,255,0.22)' : COLORS.white},
    ]}>
    <BadgeIcon
      label={label}
      size={24}
      color={selected ? COLORS.white : color}
      backgroundColor="transparent"
    />
  </View>
);

const RegisterScreen = ({navigation}: any) => {
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedSports, setSelectedSports] = useState<string[]>([]);
  const [sportLevel, setSportLevel] = useState('Orta');
  const [gender, setGender] = useState<'male' | 'female' | 'other' | null>(null);
  const [avatarStyle, setAvatarStyle] = useState('energy');
  const [avatarUri, setAvatarUri] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const {signUp} = useAuth();

  const toggleSport = (sportId: string) => {
    setSelectedSports(prev =>
      prev.includes(sportId)
        ? prev.filter(s => s !== sportId)
        : [...prev, sportId],
    );
  };

  const handleNext = () => {
    if (!fullName || !email || !password) {
      Alert.alert('Hata', 'Lütfen tüm alanları doldurun.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Hata', 'Şifreler eşleşmiyor.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Hata', 'Şifre en az 6 karakter olmalı.');
      return;
    }
    if (!gender) {
      Alert.alert('Hata', 'Lütfen cinsiyet seçin.');
      return;
    }
    setStep(2);
  };

  const pickProfilePhoto = async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
      quality: 0.8,
    });
    const uri = result.assets?.[0]?.uri;
    if (uri) {
      setAvatarUri(uri);
    }
  };

  const handleRegister = async () => {
    if (selectedSports.length === 0) {
      Alert.alert('Hata', 'En az bir spor dalı seçin.');
      return;
    }
    setLoading(true);
    try {
      const cleanEmail = normalizeEmail(email);
      const result = await signUp({
        email: cleanEmail,
        password,
        fullName: fullName.trim(),
        gender: gender || 'other',
        avatarUrl: avatarUri,
        avatarStyle,
        favoriteSports: selectedSports,
        sportLevel,
      });

      if (result?.session) {
        Alert.alert('Başarılı', 'Hesabınız oluşturuldu! Hesabınıza giriş yapıldı.');
      } else {
        Alert.alert(
          'Başarılı',
          'Hesabınız oluşturuldu! E-posta onayından sonra giriş yapabilirsiniz.',
          [
            {
              text: 'Tamam',
              onPress: () => {
                if (navigation.canGoBack()) {
                  navigation.goBack();
                }
              },
            },
          ],
        );
      }
    } catch (error: any) {
      Alert.alert('Kayıt Hatası', error.message || 'Kayıt yapılamadı.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => (step === 2 ? setStep(1) : navigation.goBack())}>
          <ArrowGlyph direction="left" />
        </TouchableOpacity>

        <Text style={styles.title}>
          {step === 1 ? 'Hesap Oluştur' : 'Spor Tercihler'}
        </Text>
        <Text style={styles.subtitle}>
          {step === 1
            ? 'SportMate ailesine katıl!'
            : 'Hangi sporlara ilgi duyuyorsun?'}
        </Text>

        {/* Step indicators */}
        <View style={styles.steps}>
          <View style={[styles.stepDot, step >= 1 && styles.stepActive]} />
          <View style={styles.stepLine} />
          <View style={[styles.stepDot, step >= 2 && styles.stepActive]} />
        </View>

        {step === 1 ? (
          <View style={styles.form}>
            <Input
              placeholder="Ad Soyad"
              value={fullName}
              onChangeText={setFullName}
              icon="account-outline"
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
            />
            <Input
              placeholder="E-posta"
              value={email}
              onChangeText={setEmail}
              icon="email-outline"
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
            />
            <Input
              placeholder="Şifre"
              value={password}
              onChangeText={setPassword}
              icon="lock-outline"
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
            />
            <Input
              placeholder="Şifre Tekrar"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              icon="lock-check-outline"
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
            />
            <Text style={styles.sectionTitle}>Profil</Text>
            <View style={styles.profileSetupCard}>
              <View style={styles.avatarPreviewRow}>
                {avatarUri ? (
                  <Image source={{uri: avatarUri}} style={styles.avatarPhotoPreview} />
                ) : (
                  <AppAvatar
                    name={fullName || 'Sport Mate'}
                    gender={gender || undefined}
                    avatarStyle={avatarStyle}
                    size={76}
                  />
                )}
                <View style={styles.avatarActions}>
                  <Text style={styles.avatarTitle}>Profil fotoğrafı opsiyonel</Text>
                  <TouchableOpacity style={styles.photoButton} onPress={pickProfilePhoto}>
                    <BadgeIcon label="+" size={22} color={COLORS.white} backgroundColor={COLORS.primary} />
                    <Text style={styles.photoButtonText}>
                      {avatarUri ? 'Fotoğrafı Değiştir' : 'Fotoğraf Seç'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={styles.subSectionTitle}>Cinsiyet</Text>
              <View style={styles.genderRow}>
                {GENDERS.map(item => {
                  const isSelected = gender === item.id;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[
                        styles.genderChip,
                        {backgroundColor: isSelected ? item.color : item.soft},
                      ]}
                      onPress={() => setGender(item.id as 'male' | 'female' | 'other')}>
                      <BadgeIcon
                        label={item.glyph}
                        size={24}
                        color={isSelected ? COLORS.white : item.color}
                        backgroundColor={isSelected ? 'rgba(255,255,255,0.22)' : COLORS.white}
                      />
                      <Text
                        style={[
                          styles.genderChipText,
                          isSelected && styles.genderChipTextSelected,
                        ]}>
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.subSectionTitle}>Avatar Stili</Text>
              <View style={styles.avatarStyleGrid}>
                {AVATAR_STYLES.map(style => {
                  const isSelected = avatarStyle === style.id;
                  return (
                    <TouchableOpacity
                      key={style.id}
                      style={[
                        styles.avatarStyleOption,
                        isSelected && styles.avatarStyleOptionSelected,
                      ]}
                      onPress={() => setAvatarStyle(style.id)}>
                      <AppAvatar
                        name={fullName || style.label}
                        gender={gender || undefined}
                        avatarStyle={style.id}
                        size={48}
                      />
                      <Text style={styles.avatarStyleText}>{style.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
            <Button
              title="DEVAM ET"
              onPress={handleNext}
              variant="primary"
              icon={
                <View style={styles.buttonArrowWrap}>
                  <ArrowGlyph direction="right" color={COLORS.white} />
                </View>
              }
            />
          </View>
        ) : (
          <View style={styles.form}>
            <Text style={styles.sectionTitle}>Spor Dalları</Text>
            <View style={styles.sportsGrid}>
              {SPORTS.map(sport => {
                const isSelected = selectedSports.includes(sport.id);

                return (
                  <TouchableOpacity
                    key={sport.id}
                    style={[
                      styles.sportItem,
                      {backgroundColor: isSelected ? sport.color : sport.soft},
                      isSelected && styles.sportSelected,
                    ]}
                    onPress={() => toggleSport(sport.id)}>
                    <BadgeGlyph
                      label={sport.glyph}
                      color={sport.color}
                      selected={isSelected}
                    />
                    <Text
                      style={[
                        styles.sportLabel,
                        isSelected && styles.sportLabelSelected,
                      ]}>
                      {sport.name}
                    </Text>
                    {isSelected ? (
                      <View style={styles.selectedPill}>
                        <BadgeIcon
                          label="OK"
                          size={16}
                          color={COLORS.white}
                          backgroundColor="transparent"
                        />
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.sectionTitle}>Seviye</Text>
            <View style={styles.levelRow}>
              {LEVELS.map(level => {
                const isSelected = sportLevel === level.label;

                return (
                  <TouchableOpacity
                    key={level.label}
                    style={[
                      styles.levelItem,
                      {backgroundColor: isSelected ? level.color : level.soft},
                      isSelected && styles.levelSelected,
                    ]}
                    onPress={() => setSportLevel(level.label)}>
                    <BadgeGlyph
                      label={level.glyph}
                      color={level.color}
                      selected={isSelected}
                    />
                    <Text
                      style={[
                        styles.levelText,
                        isSelected && styles.levelTextSelected,
                      ]}>
                      {level.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={{height: 16}} />
            <Button
              title="KAYIT OL"
              onPress={handleRegister}
              variant="secondary"
              loading={loading}
            />
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flexGrow: 1,
    padding: SIZES.padding * 1.5,
    paddingTop: 60,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  arrowLeft: {
    transform: [{rotate: '180deg'}],
  },
  buttonArrowWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 2,
  },
  title: {
    fontSize: SIZES.xxxl,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: SIZES.md,
    color: COLORS.gray,
    marginBottom: 20,
  },
  steps: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  stepDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.lightGray,
  },
  stepActive: {
    backgroundColor: COLORS.primary,
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: COLORS.lightGray,
    marginHorizontal: 8,
  },
  form: {},
  sectionTitle: {
    fontSize: SIZES.lg,
    fontWeight: '700',
    color: COLORS.darkGray,
    marginBottom: 12,
  },
  profileSetupCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatarPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarPhotoPreview: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: COLORS.secondary,
  },
  avatarActions: {
    flex: 1,
    marginLeft: 14,
  },
  avatarTitle: {
    fontSize: SIZES.md,
    fontWeight: '700',
    color: COLORS.darkGray,
    marginBottom: 10,
  },
  photoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    backgroundColor: '#F3ECFA',
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  photoButtonText: {
    color: COLORS.primary,
    fontSize: SIZES.sm,
    fontWeight: '700',
  },
  subSectionTitle: {
    fontSize: SIZES.sm,
    fontWeight: '800',
    color: COLORS.gray,
    marginBottom: 8,
  },
  genderRow: {
    gap: 8,
    marginBottom: 16,
  },
  genderChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: SIZES.radius,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 10,
  },
  genderChipText: {
    flex: 1,
    fontSize: SIZES.sm,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  genderChipTextSelected: {
    color: COLORS.white,
  },
  avatarStyleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  avatarStyleOption: {
    width: '47%',
    backgroundColor: '#FBF8FF',
    borderRadius: SIZES.radius,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatarStyleOptionSelected: {
    borderColor: COLORS.primary,
    backgroundColor: '#F5EDFB',
  },
  avatarStyleText: {
    fontSize: SIZES.sm,
    fontWeight: '700',
    color: COLORS.darkGray,
    marginTop: 8,
  },
  sportsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 24,
  },
  sportItem: {
    width: '22%',
    aspectRatio: 1,
    borderRadius: SIZES.radius,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.72)',
    position: 'relative',
    overflow: 'hidden',
  },
  sportSelected: {
    borderColor: 'rgba(255,255,255,0.32)',
    shadowColor: COLORS.black,
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 4,
  },
  glyphBadge: {
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sportLabel: {
    fontSize: SIZES.xs,
    fontWeight: '700',
    color: COLORS.darkGray,
    marginTop: 6,
  },
  sportLabelSelected: {
    color: COLORS.white,
  },
  selectedPill: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 24,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  levelRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  levelItem: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: SIZES.radius,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.78)',
    flexDirection: 'row',
    gap: 12,
  },
  levelSelected: {
    borderColor: 'rgba(255,255,255,0.3)',
    shadowColor: COLORS.black,
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
  },
  levelText: {
    fontSize: SIZES.md,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  levelTextSelected: {
    color: COLORS.white,
  },
});

export default RegisterScreen;
