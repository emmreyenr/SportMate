import React, {useState} from 'react';
import {View, TextInput, StyleSheet, Text, TouchableOpacity, TextInputProps} from 'react-native';
import {COLORS, SIZES} from '../utils/theme';
import SportMateIcon from './SportMateIcon';

interface InputProps {
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  icon?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  error?: string;
  multiline?: boolean;
  autoComplete?: TextInputProps['autoComplete'];
  textContentType?: TextInputProps['textContentType'];
  autoCorrect?: boolean;
  spellCheck?: boolean;
}

const Input: React.FC<InputProps> = ({
  placeholder,
  value,
  onChangeText,
  icon,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'none',
  error,
  multiline = false,
  autoComplete,
  textContentType,
  autoCorrect = false,
  spellCheck = false,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState(false);

  const leadingIcon = (() => {
    switch (icon) {
      case 'email-outline':
        return 'email-outline';
      case 'lock-outline':
      case 'lock-check-outline':
        return 'lock-outline';
      case 'account-outline':
        return 'account-outline';
      case 'phone-outline':
        return 'phone-outline';
      case 'information-outline':
        return 'information-outline';
      case 'book-outline':
        return 'book-outline';
      case 'currency-try':
        return 'currency-try';
      case 'text':
        return 'text';
      default:
        return null;
    }
  })();

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.inputContainer,
          multiline && styles.inputContainerMultiline,
          focused && styles.focused,
          error ? styles.errorBorder : null,
        ]}>
        {leadingIcon ? (
          <View
            style={[
              styles.leadingBadge,
              multiline && styles.leadingBadgeMultiline,
              focused && styles.leadingBadgeFocused,
            ]}>
            <SportMateIcon
              name={leadingIcon}
              size={18}
              color={focused ? COLORS.primary : '#8D6AA7'}
            />
          </View>
        ) : null}
        <TextInput
          style={[styles.input, multiline && styles.multiline]}
          placeholder={placeholder}
          placeholderTextColor={COLORS.gray}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry && !showPassword}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          textContentType={textContentType}
          autoCorrect={autoCorrect}
          spellCheck={spellCheck}
          contextMenuHidden={false}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          multiline={multiline}
        />
        {secureTextEntry && (
          <TouchableOpacity
            onPress={() => setShowPassword(!showPassword)}
            style={styles.actionButton}>
            <View style={styles.eyeIcon}>
              <View style={styles.eyeOuter} />
              <View style={[styles.eyePupil, showPassword && styles.eyePupilOpen]} />
              {!showPassword && <View style={styles.eyeSlash} />}
            </View>
          </TouchableOpacity>
        )}
      </View>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 52,
  },
  inputContainerMultiline: {
    minHeight: 104,
    height: 'auto',
    alignItems: 'flex-start',
    paddingTop: 10,
    paddingBottom: 10,
  },
  focused: {
    borderColor: COLORS.primary,
  },
  errorBorder: {
    borderColor: COLORS.danger,
  },
  leadingBadge: {
    minWidth: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#F3ECFA',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    paddingHorizontal: 6,
  },
  leadingBadgeMultiline: {
    marginTop: 2,
  },
  leadingBadgeFocused: {
    backgroundColor: '#E7D6F6',
  },
  actionButton: {
    marginLeft: 10,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  input: {
    flex: 1,
    fontSize: SIZES.md,
    color: COLORS.black,
  },
  eyeIcon: {
    width: 22,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  eyeOuter: {
    position: 'absolute',
    width: 20,
    height: 12,
    borderWidth: 1.6,
    borderColor: COLORS.gray,
    borderRadius: 10,
  },
  eyePupil: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.gray,
  },
  eyePupilOpen: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
  },
  eyeSlash: {
    position: 'absolute',
    width: 18,
    height: 1.6,
    backgroundColor: COLORS.gray,
    transform: [{rotate: '-28deg'}],
  },
  multiline: {
    minHeight: 82,
    textAlignVertical: 'top',
    paddingTop: 8,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: SIZES.sm,
    marginTop: 4,
    marginLeft: 4,
  },
});

export default Input;
