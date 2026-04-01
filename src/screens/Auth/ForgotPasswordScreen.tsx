import React, {useState} from 'react';
import {View, Text, StyleSheet, Alert, TouchableOpacity} from 'react-native';
import {COLORS, SIZES} from '../../utils/theme';
import Button from '../../components/Button';
import Input from '../../components/Input';
import {supabase} from '../../services/supabase';
import BadgeIcon from '../../components/BadgeIcon';
import {normalizeEmail} from '../../utils/email';

const ForgotPasswordScreen = ({navigation}: any) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    if (!email) {
      Alert.alert('Hata', 'Lütfen e-posta adresinizi girin.');
      return;
    }
    setLoading(true);
    try {
      const {error} = await supabase.auth.resetPasswordForEmail(normalizeEmail(email));
      if (error) throw error;
      Alert.alert(
        'Başarılı',
        'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.',
        [{text: 'Tamam', onPress: () => navigation.goBack()}],
      );
    } catch (error: any) {
      Alert.alert('Hata', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
        <View style={styles.backIconWrap}>
          <BadgeIcon label=">" size={22} color={COLORS.primary} backgroundColor="transparent" />
        </View>
      </TouchableOpacity>
      <View style={styles.icon}>
        <BadgeIcon label="SF" size={64} color={COLORS.primary} backgroundColor="#F3ECFA" />
      </View>
      <Text style={styles.title}>Şifremi Unuttum</Text>
      <Text style={styles.subtitle}>
        E-posta adresinizi girin, size şifre sıfırlama bağlantısı gönderelim.
      </Text>
      <Input
        placeholder="E-posta"
        value={email}
        onChangeText={setEmail}
        icon="email-outline"
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
      />
      <Button title="GÖNDER" onPress={handleReset} loading={loading} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: SIZES.padding * 1.5,
    justifyContent: 'center',
  },
  back: {
    position: 'absolute',
    top: 60,
    left: 24,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIconWrap: {
    transform: [{rotate: '180deg'}],
  },
  icon: {
    alignSelf: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: SIZES.xxl,
    fontWeight: '800',
    color: COLORS.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: SIZES.md,
    color: COLORS.gray,
    textAlign: 'center',
    marginBottom: 24,
  },
});

export default ForgotPasswordScreen;
