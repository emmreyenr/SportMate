import React, {useEffect, useMemo, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import {launchImageLibrary} from 'react-native-image-picker';
import {COLORS, SIZES, SHADOWS} from '../../utils/theme';
import {supabase} from '../../services/supabase';
import {
  AvatarConfig,
  Gender,
  PrivacySettings,
  useAuth,
} from '../../context/AuthContext';
import Button from '../../components/Button';
import Input from '../../components/Input';
import BadgeIcon from '../../components/BadgeIcon';
import AppAvatar from '../../components/AppAvatar';

const AVATAR_STYLES = [
  {id: 'energy', label: 'Enerji'},
  {id: 'sky', label: 'Gokyuzu'},
  {id: 'mint', label: 'Mint'},
  {id: 'sunset', label: 'Gunes'},
];

const GENDERS = [
  {id: 'female', label: 'Kadın', color: '#E93F7A', soft: '#FFE5EF'},
  {id: 'male', label: 'Erkek', color: '#2D7FF9', soft: '#E7F0FF'},
  {id: 'other', label: 'Belirtmek İstemiyorum', color: '#7E57C2', soft: '#F2E9FF'},
];

const LEVELS = ['Başlangıç', 'Orta', 'İleri'];

const SKIN_OPTIONS = [
  {id: 'acik', label: 'Açık', color: '#F8D6C2'},
  {id: 'bugday', label: 'Buğday', color: '#E5B18A'},
  {id: 'esmer', label: 'Esmer', color: '#B97852'},
  {id: 'koyu', label: 'Koyu', color: '#6F4938'},
];

const HAIR_COLOR_OPTIONS = [
  {id: 'sarisin', label: 'Sarışın', color: '#F3D06B'},
  {id: 'kumral', label: 'Kumral', color: '#8B5E3C'},
  {id: 'siyah', label: 'Siyah', color: '#2E2320'},
  {id: 'kizil', label: 'Kızıl', color: '#C45C37'},
];

const HAIR_STYLE_OPTIONS = [
  {id: 'short', label: 'Kısa'},
  {id: 'curly', label: 'Kıvırcık'},
  {id: 'ponytail', label: 'At Kuyruğu'},
  {id: 'buzz', label: 'Modern Kısa'},
];

const OUTFIT_OPTIONS = [
  {id: 'mor', label: 'Mor', color: '#6B2D8B'},
  {id: 'mavi', label: 'Mavi', color: '#2D7FF9'},
  {id: 'yesil', label: 'Yeşil', color: '#0E9F8A'},
  {id: 'turuncu', label: 'Turuncu', color: '#E86A33'},
  {id: 'kirmizi', label: 'Kırmızı', color: '#D9485C'},
];

const ACCESSORY_OPTIONS = [
  {id: 'none', label: 'Sade'},
  {id: 'glasses', label: 'Gözlüklü'},
  {id: 'bandana', label: 'Bandanalı'},
];

const DEFAULT_PRIVACY: PrivacySettings = {
  show_email: false,
  show_phone: false,
  allow_messages: true,
  show_availability: true,
};

const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  skin_tone: 'acik',
  hair_style: 'short',
  hair_color: 'kumral',
  outfit_color: 'mor',
  accessory: 'none',
};

const ProfileScreen = ({navigation}: any) => {
  const {profile, signOut, updateProfile, role, user} = useAuth();
  const [editing, setEditing] = useState(false);
  const [showInstructorForm, setShowInstructorForm] = useState(false);
  const [showPrivacySettings, setShowPrivacySettings] = useState(false);
  const [showHelpDesk, setShowHelpDesk] = useState(false);
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [gender, setGender] = useState<Gender | null>(profile?.gender || null);
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [avatarStyle, setAvatarStyle] = useState(profile?.avatar_style || 'energy');
  const [sportLevel, setSportLevel] = useState(profile?.sport_level || 'Orta');
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(
    profile?.avatar_config || DEFAULT_AVATAR_CONFIG,
  );
  const [privacySettings, setPrivacySettings] = useState<PrivacySettings>(
    profile?.privacy_settings || DEFAULT_PRIVACY,
  );
  const [helpTopic, setHelpTopic] = useState('');
  const [helpMessage, setHelpMessage] = useState('');
  const [yearsExperience, setYearsExperience] = useState('');
  const [lessonFocus, setLessonFocus] = useState('');
  const [certificate, setCertificate] = useState('');
  const [availability, setAvailability] = useState('');
  const [motivation, setMotivation] = useState('');

  const instructorStatus = profile?.instructor_status || 'none';

  useEffect(() => {
    if (!profile) {
      return;
    }
    setFullName(profile.full_name || '');
    setBio(profile.bio || '');
    setPhone(profile.phone || '');
    setGender(profile.gender || null);
    setAvatarUrl(profile.avatar_url || '');
    setAvatarStyle(profile.avatar_style || 'energy');
    setSportLevel(profile.sport_level || 'Orta');
    setAvatarConfig(profile.avatar_config || DEFAULT_AVATAR_CONFIG);
    setPrivacySettings(profile.privacy_settings || DEFAULT_PRIVACY);
  }, [profile]);

  const trustChecklist = useMemo(() => {
    const trustScore = profile?.trust_score || 0;
    const strongTrust = trustScore >= 4.3;
    const completeProfile = Boolean(fullName.trim() && phone.trim() && gender);
    const hasSports = Boolean(profile?.favorite_sports?.length);
    const experienceOkay = Number(yearsExperience || 0) >= 2;
    const docsOkay = certificate.trim().length >= 8;
    return [
      strongTrust,
      completeProfile,
      hasSports,
      experienceOkay,
      docsOkay,
    ];
  }, [certificate, fullName, gender, phone, profile?.favorite_sports, profile?.trust_score, yearsExperience]);

  const trustScoreValue = trustChecklist.filter(Boolean).length;

  const renderStars = (score: number) => {
    const rounded = Math.round(score);
    return (
      <Text style={styles.starsText}>
        {Array.from({length: 5}, (_, i) => (i < rounded ? '★' : '☆')).join(' ')}
      </Text>
    );
  };

  const pickProfilePhoto = async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
      quality: 0.8,
    });
    const uri = result.assets?.[0]?.uri;
    if (uri) {
      setAvatarUrl(uri);
    }
  };

  const handleSave = async () => {
    if (!gender) {
      Alert.alert('Eksik Bilgi', 'Lütfen cinsiyet seçin.');
      return;
    }

    try {
      await updateProfile({
        full_name: fullName,
        bio,
        phone,
        gender,
        avatar_url: avatarUrl || undefined,
        avatar_style: avatarStyle,
        avatar_config: avatarConfig,
        sport_level: sportLevel,
      });
      setEditing(false);
      Alert.alert('Başarılı', 'Profil güncellendi!');
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    }
  };

  const handleInstructorApply = async () => {
    if (!yearsExperience || !lessonFocus || !certificate || !availability || !motivation) {
      Alert.alert('Eksik Bilgi', 'Başvuru için tüm alanları doldur.');
      return;
    }

    try {
      const instructorApplicationPayload = {
        years_experience: yearsExperience,
        lesson_focus: lessonFocus,
        certificate,
        availability,
        motivation,
      };

      await updateProfile({
        full_name: fullName,
        bio,
        phone,
        gender: gender || undefined,
        avatar_url: avatarUrl || undefined,
        avatar_style: avatarStyle,
        avatar_config: avatarConfig,
        sport_level: sportLevel,
        instructor_status: 'pending',
        instructor_application: instructorApplicationPayload,
      });

      const {error: reportError} = await supabase.from('reports').insert({
        reporter_id: user?.id,
        reported_id: user?.id,
        reason: 'Eğitimci Başvurusu',
        description: JSON.stringify(instructorApplicationPayload),
        status: 'pending',
      });

      if (reportError) {
        console.warn('Instructor application mirror failed:', reportError.message);
      }

      setShowInstructorForm(false);
      Alert.alert('Başvuru Alındı', 'Başvurun admin onayına gönderildi. Onay gelene kadar kullanıcı olarak devam edeceksin.');
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    }
  };

  const handleSavePrivacy = async () => {
    try {
      await updateProfile({
        privacy_settings: privacySettings,
      });
      setShowPrivacySettings(false);
      Alert.alert('Kaydedildi', 'Gizlilik tercihlerin güncellendi.');
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    }
  };

  const handleSendHelp = async () => {
    if (!helpTopic.trim() || !helpMessage.trim()) {
      Alert.alert('Eksik Bilgi', 'Konu ve mesaj alanlarını doldur.');
      return;
    }

    try {
      const topic = helpTopic.trim();
      const message = helpMessage.trim();

      const {error} = await supabase
        .from('help_requests')
        .insert({
          user_id: user?.id,
          topic,
          message,
        })
        .select()
        .single();
      if (error) throw error;

      // Support requests are also mirrored into reports so admins can see them
      // even before custom help-request policies are applied in Supabase.
      const {error: reportError} = await supabase.from('reports').insert({
        reporter_id: user?.id,
        reported_id: user?.id,
        reason: `Destek Talebi: ${topic}`,
        description: message,
        status: 'pending',
      });

      if (reportError) {
        console.warn('Support request mirror failed:', reportError.message);
      }

      setHelpTopic('');
      setHelpMessage('');
      setShowHelpDesk(false);
      Alert.alert('Gönderildi', 'Destek talebin ekibe ulaştı.');
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    }
  };

  const handleLogout = () => {
    Alert.alert('Çıkış Yap', 'Çıkış yapmak istediğinden emin misin?', [
      {text: 'İptal', style: 'cancel'},
      {text: 'Çıkış', style: 'destructive', onPress: signOut},
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          <AppAvatar
            name={fullName || profile?.full_name}
            avatarUrl={avatarUrl || profile?.avatar_url}
            avatarStyle={avatarStyle || profile?.avatar_style}
            avatarConfig={avatarConfig}
            gender={(gender || profile?.gender) as Gender | undefined}
            size={96}
          />
          <TouchableOpacity style={styles.editAvatar} onPress={pickProfilePhoto}>
            <BadgeIcon label="+" size={20} color={COLORS.black} backgroundColor={COLORS.secondary} />
          </TouchableOpacity>
        </View>

        <Text style={styles.name}>{profile?.full_name}</Text>
        <Text style={styles.email}>{profile?.email}</Text>

        <View style={styles.scoreContainer}>
          <View style={styles.scoreItem}>
            <Text style={styles.scoreValue}>{profile?.trust_score?.toFixed(1) || '5.0'}</Text>
            {renderStars(profile?.trust_score || 5)}
            <Text style={styles.scoreLabel}>Güven Puanı</Text>
          </View>
          <View style={styles.scoreDivider} />
          <View style={styles.scoreItem}>
            <Text style={styles.scoreValue}>{profile?.sport_level || 'Orta'}</Text>
            <BadgeIcon label="SV" size={22} color={COLORS.primary} backgroundColor="rgba(255,255,255,0.85)" />
            <Text style={styles.scoreLabel}>Spor Seviyesi</Text>
          </View>
        </View>

        <View style={[styles.roleBadge, role === 'instructor' && styles.instructorBadge]}>
          <BadgeIcon
            label={role === 'instructor' ? 'EG' : 'KU'}
            size={18}
            color={role === 'instructor' ? '#FF9500' : COLORS.primary}
            backgroundColor={COLORS.white}
          />
          <Text style={[styles.roleText, role === 'instructor' && styles.roleTextDark]}>
            {role === 'instructor' ? 'Eğitimci' : 'Kullanıcı'}
          </Text>
        </View>

        {instructorStatus === 'pending' ? (
          <View style={styles.pendingBanner}>
            <Text style={styles.pendingBannerText}>Eğitimci başvurun değerlendirme aşamasında.</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.content}>
        {editing ? (
          <>
            <Input
              placeholder="Ad Soyad"
              value={fullName}
              onChangeText={setFullName}
              icon="account-outline"
            />
            <Input
              placeholder="Hakkında"
              value={bio}
              onChangeText={setBio}
              icon="information-outline"
              multiline
            />
            <Input
              placeholder="Telefon"
              value={phone}
              onChangeText={setPhone}
              icon="phone-outline"
              keyboardType="phone-pad"
            />

            <Text style={styles.formTitle}>Cinsiyet</Text>
            <View style={styles.genderRow}>
              {GENDERS.map(item => {
                const isSelected = gender === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.genderChip, {backgroundColor: isSelected ? item.color : item.soft}]}
                    onPress={() => setGender(item.id as Gender)}>
                    <BadgeIcon
                      label={
                        item.id === 'female'
                          ? 'KADIN'
                          : item.id === 'male'
                          ? 'ERKEK'
                          : 'DIGER'
                      }
                      size={24}
                      color={isSelected ? COLORS.white : item.color}
                      backgroundColor={isSelected ? 'rgba(255,255,255,0.22)' : COLORS.white}
                    />
                    <Text style={[styles.genderText, isSelected && styles.genderTextSelected]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.formTitle}>Avatar Stili</Text>
            <View style={styles.avatarStyleGrid}>
              {AVATAR_STYLES.map(style => (
                <TouchableOpacity
                  key={style.id}
                  style={[
                    styles.avatarStyleCard,
                    avatarStyle === style.id && styles.avatarStyleCardSelected,
                  ]}
                  onPress={() => setAvatarStyle(style.id)}>
                  <AppAvatar
                    name={fullName || style.label}
                    avatarStyle={style.id}
                    avatarConfig={avatarConfig}
                    gender={gender || undefined}
                    size={48}
                  />
                  <Text style={styles.avatarStyleCardText}>{style.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.formTitle}>Spor Seviyesi</Text>
            <View style={styles.levelRow}>
              {LEVELS.map(level => {
                const isSelected = sportLevel === level;
                return (
                  <TouchableOpacity
                    key={level}
                    style={[styles.levelChip, isSelected && styles.levelChipSelected]}
                    onPress={() => setSportLevel(level)}>
                    <BadgeIcon
                      label="SV"
                      size={18}
                      color={isSelected ? COLORS.white : COLORS.primary}
                      backgroundColor={isSelected ? 'rgba(255,255,255,0.18)' : '#F1E8FA'}
                    />
                    <Text style={[styles.levelChipText, isSelected && styles.levelChipTextSelected]}>
                      {level}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.formTitle}>Avatar Stüdyosu</Text>
            <Text style={styles.formHint}>
              Ten, saç ve aksesuar kombinasyonlarını değiştirip kendine yakın bir avatar oluştur.
            </Text>
            <View style={styles.avatarStudioPreview}>
              <AppAvatar
                name={fullName || profile?.full_name}
                avatarUrl={avatarUrl || undefined}
                avatarStyle={avatarStyle}
                avatarConfig={avatarConfig}
                gender={gender || undefined}
                size={84}
              />
            </View>

            <Text style={styles.formTitle}>Ten Rengi</Text>
            <View style={styles.optionWrap}>
              {SKIN_OPTIONS.map(option => {
                const isSelected = avatarConfig.skin_tone === option.id;
                return (
                  <TouchableOpacity
                    key={option.id}
                    style={[
                      styles.optionChip,
                      isSelected && styles.optionChipSelected,
                    ]}
                    onPress={() =>
                      setAvatarConfig(prev => ({...prev, skin_tone: option.id as any}))
                    }>
                    <View style={[styles.colorDot, {backgroundColor: option.color}]} />
                    <Text style={styles.optionChipText}>{option.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.formTitle}>Saç Rengi</Text>
            <View style={styles.optionWrap}>
              {HAIR_COLOR_OPTIONS.map(option => {
                const isSelected = avatarConfig.hair_color === option.id;
                return (
                  <TouchableOpacity
                    key={option.id}
                    style={[
                      styles.optionChip,
                      isSelected && styles.optionChipSelected,
                    ]}
                    onPress={() =>
                      setAvatarConfig(prev => ({...prev, hair_color: option.id as any}))
                    }>
                    <View style={[styles.colorDot, {backgroundColor: option.color}]} />
                    <Text style={styles.optionChipText}>{option.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.formTitle}>Saç Modeli</Text>
            <View style={styles.optionWrap}>
              {HAIR_STYLE_OPTIONS.map(option => (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.optionChip,
                    avatarConfig.hair_style === option.id && styles.optionChipSelected,
                  ]}
                  onPress={() =>
                    setAvatarConfig(prev => ({...prev, hair_style: option.id as any}))
                  }>
                  <BadgeIcon label="PR" size={18} color={COLORS.primary} backgroundColor="#F1E8FA" />
                  <Text style={styles.optionChipText}>{option.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.formTitle}>Kıyafet</Text>
            <View style={styles.optionWrap}>
              {OUTFIT_OPTIONS.map(option => (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.optionChip,
                    avatarConfig.outfit_color === option.id && styles.optionChipSelected,
                  ]}
                  onPress={() =>
                    setAvatarConfig(prev => ({...prev, outfit_color: option.id as any}))
                  }>
                  <View style={[styles.colorDot, {backgroundColor: option.color}]} />
                  <Text style={styles.optionChipText}>{option.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.formTitle}>Aksesuar</Text>
            <View style={styles.optionWrap}>
              {ACCESSORY_OPTIONS.map(option => (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.optionChip,
                    avatarConfig.accessory === option.id && styles.optionChipSelected,
                  ]}
                  onPress={() =>
                    setAvatarConfig(prev => ({...prev, accessory: option.id as any}))
                  }>
                  <BadgeIcon
                    label={option.id === 'glasses' ? 'GL' : option.id === 'bandana' ? 'YR' : 'PR'}
                    size={18}
                    color={COLORS.primary}
                    backgroundColor="#F1E8FA"
                  />
                  <Text style={styles.optionChipText}>{option.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.photoPicker} onPress={pickProfilePhoto}>
              <BadgeIcon label="+" size={24} color={COLORS.white} backgroundColor={COLORS.primary} />
              <Text style={styles.photoPickerText}>
                {avatarUrl ? 'Fotoğrafı yenile' : 'İstersen profil fotoğrafı ekle'}
              </Text>
            </TouchableOpacity>

            <Button title="KAYDET" onPress={handleSave} />
            <View style={{height: 8}} />
            <Button title="İPTAL" onPress={() => setEditing(false)} variant="outline" />
          </>
        ) : showInstructorForm ? (
          <>
            <Text style={styles.sectionTitle}>Eğitimci Başvurusu</Text>
            <Text style={styles.formHint}>
              Bu form admin incelemesine gider. Hazırlık puanı sadece profilinin ne kadar güçlü olduğunu gösterir.
            </Text>
            <View style={styles.trustBox}>
              <Text style={styles.trustScoreBig}>{trustScoreValue}/5</Text>
              <Text style={styles.trustHint}>Hazırlık puanın</Text>
            </View>
            <Input
              placeholder="Kaç yıldır aktif olarak eğitim veriyorsun?"
              value={yearsExperience}
              onChangeText={setYearsExperience}
              icon="book-outline"
              keyboardType="numeric"
            />
            <Input
              placeholder="Hangi spor dallarında eğitim veriyorsun?"
              value={lessonFocus}
              onChangeText={setLessonFocus}
              icon="information-outline"
            />
            <Input
              placeholder="Sertifika, lisans veya kulüp deneyimi"
              value={certificate}
              onChangeText={setCertificate}
              icon="information-outline"
              multiline
            />
            <Input
              placeholder="Müsait olduğun günler / saatler"
              value={availability}
              onChangeText={setAvailability}
              icon="phone-outline"
            />
            <Input
              placeholder="Neden iyi bir eğitimci olacağını anlat"
              value={motivation}
              onChangeText={setMotivation}
              icon="text"
              multiline
            />
            <Button title="BAŞVURUYU GÖNDER" onPress={handleInstructorApply} />
            <View style={{height: 8}} />
            <Button title="VAZGEÇ" onPress={() => setShowInstructorForm(false)} variant="outline" />
          </>
        ) : showPrivacySettings ? (
          <>
            <Text style={styles.sectionTitle}>Gizlilik Ayarları</Text>
            <Text style={styles.formHint}>
              Profilinde hangi bilgilerin görüneceğini ve sana mesaj atılıp atılamayacağını buradan yönetebilirsin.
            </Text>

            {[
              {
                key: 'show_email',
                label: 'E-posta bilgim profilimde görünsün',
              },
              {
                key: 'show_phone',
                label: 'Telefon bilgim profilimde görünsün',
              },
              {
                key: 'allow_messages',
                label: 'Diğer kullanıcılar bana mesaj atabilsin',
              },
              {
                key: 'show_availability',
                label: 'Müsaitlik ilanlarım listelerde gözüksün',
              },
            ].map(item => {
              const isSelected = Boolean(privacySettings[item.key as keyof PrivacySettings]);
              return (
                <TouchableOpacity
                  key={item.key}
                  style={[styles.privacyRow, isSelected && styles.privacyRowActive]}
                  onPress={() =>
                    setPrivacySettings(prev => ({
                      ...prev,
                      [item.key]: !prev[item.key as keyof PrivacySettings],
                    }))
                  }>
                  <BadgeIcon
                    label={isSelected ? 'OK' : 'GL'}
                    size={22}
                    color={isSelected ? COLORS.success : COLORS.primary}
                    backgroundColor={isSelected ? '#E8F8EE' : '#F3ECFA'}
                  />
                  <Text style={styles.privacyText}>{item.label}</Text>
                </TouchableOpacity>
              );
            })}

            <Button title="AYARLARI KAYDET" onPress={handleSavePrivacy} />
            <View style={{height: 8}} />
            <Button
              title="GERİ DÖN"
              variant="outline"
              onPress={() => setShowPrivacySettings(false)}
            />
          </>
        ) : showHelpDesk ? (
          <>
            <Text style={styles.sectionTitle}>Yardım & Destek</Text>
            <Text style={styles.formHint}>
              Bir sorun yaşadıysan veya önerin varsa bize yaz. Destek talebin kayıt altına alınır.
            </Text>
            <Input
              placeholder="Konu"
              value={helpTopic}
              onChangeText={setHelpTopic}
              icon="information-outline"
            />
            <Input
              placeholder="Sorununu veya önerini yaz"
              value={helpMessage}
              onChangeText={setHelpMessage}
              icon="text"
              multiline
            />
            <Button title="TALEBİ GÖNDER" onPress={handleSendHelp} />
            <View style={{height: 8}} />
            <Button
              title="GERİ DÖN"
              variant="outline"
              onPress={() => setShowHelpDesk(false)}
            />
          </>
        ) : (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Spor Dalları</Text>
              <View style={styles.sportsRow}>
                {(profile?.favorite_sports || []).map((sport: string) => (
                  <View key={sport} style={styles.sportChip}>
                    <Text style={styles.sportChipText}>{sport}</Text>
                  </View>
                ))}
                {(!profile?.favorite_sports || profile.favorite_sports.length === 0) && (
                  <Text style={styles.emptyText}>Henüz spor dalı eklenmedi</Text>
                )}
              </View>
            </View>

            {profile?.bio ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Hakkında</Text>
                <Text style={styles.bioText}>{profile.bio}</Text>
              </View>
            ) : null}

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Fotoğraf Galerisi</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.galleryScroll}>
                {AVATAR_STYLES.map(style => (
                  <View key={style.id} style={styles.galleryCard}>
                    <AppAvatar
                      name={fullName || profile?.full_name}
                      avatarStyle={style.id}
                      avatarConfig={avatarConfig}
                      gender={(gender || profile?.gender) as Gender | undefined}
                      size={72}
                    />
                    <Text style={styles.galleryLabel}>{style.label}</Text>
                  </View>
                ))}
              </ScrollView>
            </View>

            <View style={styles.menu}>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => {
                  setShowPrivacySettings(false);
                  setShowHelpDesk(false);
                  setShowInstructorForm(false);
                  setEditing(true);
                }}>
                <BadgeIcon label="PR" size={24} color={COLORS.primary} backgroundColor="#F3ECFA" />
                <Text style={styles.menuText}>Profili Düzenle</Text>
                <BadgeIcon label=">" size={18} color={COLORS.gray} backgroundColor="transparent" />
              </TouchableOpacity>

              {role === 'user' && (
                <TouchableOpacity style={styles.menuItem} onPress={() => setShowInstructorForm(true)}>
                  <BadgeIcon label="EG" size={24} color="#FF9500" backgroundColor="#FFF3E0" />
                  <Text style={styles.menuText}>Eğitimci Ol</Text>
                  <BadgeIcon label=">" size={18} color={COLORS.gray} backgroundColor="transparent" />
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => {
                  setEditing(false);
                  setShowHelpDesk(false);
                  setShowPrivacySettings(true);
                }}>
                <BadgeIcon label="GL" size={24} color={COLORS.success} backgroundColor="#E8F8EE" />
                <Text style={styles.menuText}>Gizlilik Ayarları</Text>
                <BadgeIcon label=">" size={18} color={COLORS.gray} backgroundColor="transparent" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => {
                  setEditing(false);
                  setShowPrivacySettings(false);
                  setShowHelpDesk(true);
                }}>
                <BadgeIcon label="YR" size={24} color={COLORS.warning} backgroundColor="#FFF4E5" />
                <Text style={styles.menuText}>Yardım & Destek</Text>
                <BadgeIcon label=">" size={18} color={COLORS.gray} backgroundColor="transparent" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => navigation.navigate('Achievements')}>
                <BadgeIcon label="SP" size={24} color="#FF9500" backgroundColor="#FFF3E0" />
                <Text style={styles.menuText}>Başarılarım</Text>
                <BadgeIcon label=">" size={18} color={COLORS.gray} backgroundColor="transparent" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => navigation.navigate('Calendar')}>
                <BadgeIcon label="MS" size={24} color="#2196F3" backgroundColor="#E3F2FD" />
                <Text style={styles.menuText}>Takvimim</Text>
                <BadgeIcon label=">" size={18} color={COLORS.gray} backgroundColor="transparent" />
              </TouchableOpacity>

              <TouchableOpacity style={[styles.menuItem, styles.logoutItem]} onPress={handleLogout}>
                <BadgeIcon label="CK" size={24} color={COLORS.danger} backgroundColor="#FFECEC" />
                <Text style={[styles.menuText, {color: COLORS.danger}]}>Çıkış Yap</Text>
                <BadgeIcon label=">" size={18} color={COLORS.danger} backgroundColor="transparent" />
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 120,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 84 : 64,
    paddingBottom: 26,
    alignItems: 'center',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  avatarContainer: {
    position: 'relative',
  },
  editAvatar: {
    position: 'absolute',
    right: 0,
    bottom: 0,
  },
  name: {
    fontSize: SIZES.xxl,
    fontWeight: '800',
    color: COLORS.white,
    marginTop: 12,
  },
  email: {
    fontSize: SIZES.sm,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
  },
  scoreContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: SIZES.radiusLg,
    padding: 16,
    marginTop: 20,
    marginHorizontal: 24,
    width: '88%',
  },
  scoreItem: {
    flex: 1,
    alignItems: 'center',
  },
  scoreValue: {
    fontSize: SIZES.xl,
    fontWeight: '800',
    color: COLORS.white,
  },
  starsText: {
    color: COLORS.secondary,
    fontSize: 14,
    marginTop: 4,
  },
  scoreLabel: {
    fontSize: SIZES.xs,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 6,
    textAlign: 'center',
  },
  scoreDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.3)',
    marginHorizontal: 16,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: COLORS.secondary,
    marginTop: 12,
  },
  instructorBadge: {
    backgroundColor: '#FFE3C7',
  },
  roleText: {
    color: COLORS.black,
    fontSize: SIZES.sm,
    fontWeight: '700',
  },
  roleTextDark: {
    color: '#8F4700',
  },
  pendingBanner: {
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  pendingBannerText: {
    color: COLORS.white,
    fontSize: SIZES.sm,
    fontWeight: '600',
    textAlign: 'center',
  },
  content: {
    padding: SIZES.padding,
    paddingTop: 18,
  },
  formTitle: {
    fontSize: SIZES.sm,
    fontWeight: '800',
    color: COLORS.gray,
    marginBottom: 8,
    marginTop: 8,
  },
  genderRow: {
    gap: 8,
    marginBottom: 10,
  },
  genderChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: SIZES.radius,
  },
  genderText: {
    fontSize: SIZES.sm,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  genderTextSelected: {
    color: COLORS.white,
  },
  avatarStyleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12,
  },
  levelRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  levelChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: SIZES.radius,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  levelChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  levelChipText: {
    color: COLORS.darkGray,
    fontSize: SIZES.sm,
    fontWeight: '700',
  },
  levelChipTextSelected: {
    color: COLORS.white,
  },
  avatarStyleCard: {
    width: '47%',
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: SIZES.radius,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatarStyleCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: '#F8F1FF',
  },
  avatarStyleCardText: {
    marginTop: 8,
    fontSize: SIZES.sm,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  avatarStudioPreview: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    alignItems: 'center',
    paddingVertical: 14,
    marginBottom: 12,
    ...SHADOWS.small,
  },
  optionWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  optionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  optionChipSelected: {
    borderColor: COLORS.primary,
    backgroundColor: '#F7F0FD',
  },
  optionChipText: {
    color: COLORS.darkGray,
    fontSize: SIZES.sm,
    fontWeight: '700',
  },
  colorDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  photoPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  photoPickerText: {
    color: COLORS.primary,
    fontSize: SIZES.sm,
    fontWeight: '700',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: SIZES.xl,
    fontWeight: '800',
    color: COLORS.darkGray,
    marginBottom: 10,
  },
  sportsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sportChip: {
    backgroundColor: '#F1E6FA',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  sportChipText: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: SIZES.sm,
  },
  emptyText: {
    color: COLORS.gray,
    fontSize: SIZES.md,
  },
  bioText: {
    color: COLORS.darkGray,
    fontSize: SIZES.md,
    lineHeight: 22,
  },
  menu: {
    gap: 10,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    paddingHorizontal: 14,
    paddingVertical: 16,
    ...SHADOWS.small,
  },
  menuText: {
    flex: 1,
    marginLeft: 12,
    fontSize: SIZES.md,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  logoutItem: {
    marginTop: 4,
  },
  galleryScroll: {
    gap: 12,
    paddingVertical: 4,
  },
  galleryCard: {
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    ...SHADOWS.small,
  },
  galleryLabel: {
    marginTop: 8,
    fontSize: SIZES.sm,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  formHint: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    lineHeight: 20,
    marginBottom: 12,
  },
  trustBox: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 14,
    ...SHADOWS.small,
  },
  trustScoreBig: {
    fontSize: 32,
    fontWeight: '900',
    color: COLORS.primary,
  },
  trustHint: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    marginTop: 4,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 10,
    ...SHADOWS.small,
  },
  privacyRowActive: {
    borderWidth: 1.5,
    borderColor: '#BDE7C8',
  },
  privacyText: {
    flex: 1,
    color: COLORS.darkGray,
    fontSize: SIZES.sm,
    fontWeight: '700',
    lineHeight: 20,
  },
});

export default ProfileScreen;
