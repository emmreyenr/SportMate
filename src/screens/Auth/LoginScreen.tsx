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
} from 'react-native';
import {COLORS, SIZES, SHADOWS} from '../../utils/theme';
import Button from '../../components/Button';
import Input from '../../components/Input';
import {useAuth} from '../../context/AuthContext';
import AppLogo from '../../components/AppLogo';
import BadgeIcon from '../../components/BadgeIcon';
import {normalizeEmail} from '../../utils/email';

const LoginScreen = ({navigation}: any) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const {signIn} = useAuth();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Hata', 'Lütfen e-posta ve şifrenizi girin.');
      return;
    }
    setLoading(true);
    try {
      const cleanEmail = normalizeEmail(email);
      await signIn(cleanEmail, password);
    } catch (error: any) {
      Alert.alert('Giriş Hatası', error.message || 'Giriş yapılamadı.');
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
        {/* Logo */}
        <View style={styles.logoContainer}>
          <AppLogo width={240} height={200} />
          <Text style={styles.tagline}>SPOR ARKADAŞINI BUL, OYNA!</Text>
          <Text style={styles.subTagline}>EKİPMAN KİRALA, PROFİLLERİ PUANLA!</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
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
            autoComplete="password"
            textContentType="password"
          />

          <TouchableOpacity
            style={styles.forgotPassword}
            onPress={() => navigation.navigate('ForgotPassword')}>
            <Text style={styles.forgotText}>Şifremi Unuttum</Text>
          </TouchableOpacity>

          <Button
            title="GİRİŞ YAP"
            onPress={handleLogin}
            variant="primary"
            loading={loading}
          />

          <View style={styles.spacer} />

          <Button
            title="KAYIT OL"
            onPress={() => navigation.navigate('Register')}
            variant="secondary"
          />
        </View>

        {/* Social Login */}
        <View style={styles.socialContainer}>
          <TouchableOpacity style={styles.socialButton}>
            <View style={[styles.socialBadge, styles.googleBadge]}>
              <BadgeIcon label="GOOGLE" size={22} color="#EA4335" backgroundColor="transparent" />
            </View>
            <Text style={styles.socialText}>GOOGLE İLE DEVAM ET</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.socialButton}>
            <View style={[styles.socialBadge, styles.facebookBadge]}>
              <BadgeIcon label="FACEBOOK" size={22} color="#1877F2" backgroundColor="transparent" />
            </View>
            <Text style={styles.socialText}>FACEBOOK İLE DEVAM ET</Text>
          </TouchableOpacity>
        </View>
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
    justifyContent: 'center',
    padding: SIZES.padding * 1.5,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  tagline: {
    fontSize: SIZES.md,
    fontWeight: '700',
    color: COLORS.darkGray,
    marginTop: -8,
    letterSpacing: 1,
    textAlign: 'center',
  },
  subTagline: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    marginTop: 2,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  form: {
    marginBottom: 24,
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 16,
    marginTop: -4,
  },
  forgotText: {
    color: COLORS.primary,
    fontSize: SIZES.sm,
    fontWeight: '600',
  },
  spacer: {
    height: 12,
  },
  socialContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: SIZES.radius,
    backgroundColor: COLORS.white,
    ...SHADOWS.small,
  },
  socialBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleBadge: {
    backgroundColor: '#FFF1E8',
  },
  facebookBadge: {
    backgroundColor: '#EAF2FF',
  },
  socialText: {
    fontSize: SIZES.xs,
    fontWeight: '600',
    color: COLORS.darkGray,
  },
});

export default LoginScreen;
