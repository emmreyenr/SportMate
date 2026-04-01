import 'react-native-url-polyfill/auto';
import {createClient} from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPABASE_URL = 'https://qvxqmnifghbdjpnrhbpb.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_tEkBv5uUHoc1TFf9EKzPtw_Mv8m38Lo';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Admin email addresses - these 5 emails get admin access
export const ADMIN_EMAILS = [
  'adminemre@gmail.com',
  'adminberra@gmail.com',
  'adminemir@gmail.com',
  'adminrana@gmail.com',
  'adminzeynep@gmail.com',
];

export const isAdminEmail = (email: string): boolean => {
  return ADMIN_EMAILS.includes(email.toLowerCase());
};
