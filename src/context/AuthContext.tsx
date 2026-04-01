import React, {createContext, useContext, useEffect, useState} from 'react';
import {supabase, isAdminEmail} from '../services/supabase';
import {Session, User} from '@supabase/supabase-js';

export type UserRole = 'user' | 'instructor' | 'admin';
export type Gender = 'male' | 'female' | 'other';
export type InstructorStatus = 'none' | 'pending' | 'approved';

export interface AvatarConfig {
  skin_tone?: 'acik' | 'bugday' | 'esmer' | 'koyu';
  hair_style?: 'short' | 'curly' | 'ponytail' | 'buzz';
  hair_color?: 'sarisin' | 'kumral' | 'siyah' | 'kizil';
  outfit_color?: 'mor' | 'mavi' | 'yesil' | 'turuncu' | 'kirmizi';
  accessory?: 'none' | 'glasses' | 'bandana';
}

export interface PrivacySettings {
  show_email?: boolean;
  show_phone?: boolean;
  allow_messages?: boolean;
  show_availability?: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  avatar_style?: string;
  avatar_config?: AvatarConfig;
  gender?: Gender;
  role: UserRole;
  sport_level?: string;
  trust_score: number;
  favorite_sports: string[];
  bio?: string;
  phone?: string;
  privacy_settings?: PrivacySettings;
  instructor_status?: InstructorStatus;
  instructor_application?: {
    years_experience: string;
    lesson_focus: string;
    certificate: string;
    availability: string;
    motivation: string;
  };
  created_at: string;
}

interface SignUpPayload {
  email: string;
  password: string;
  fullName: string;
  gender: Gender;
  avatarUrl?: string;
  avatarStyle?: string;
  avatarConfig?: AvatarConfig;
  favoriteSports?: string[];
  sportLevel?: string;
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  role: UserRole;
  loading: boolean;
  signUp: (payload: SignUpPayload) => Promise<any>;
  signIn: (email: string, password: string) => Promise<any>;
  signOut: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<any>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<UserRole>('user');
  const [loading, setLoading] = useState(true);

  const buildProfile = (rawProfile: any, authUser?: User | null): UserProfile => {
    const metadata = authUser?.user_metadata || {};
    return {
      ...rawProfile,
      gender: rawProfile?.gender || metadata.gender,
      avatar_style: rawProfile?.avatar_style || metadata.avatar_style,
      avatar_config: rawProfile?.avatar_config || metadata.avatar_config,
      privacy_settings:
        rawProfile?.privacy_settings || metadata.privacy_settings || {
          show_email: false,
          show_phone: false,
          allow_messages: true,
          show_availability: true,
        },
      instructor_status:
        rawProfile?.instructor_status || metadata.instructor_status || 'none',
      instructor_application:
        rawProfile?.instructor_application || metadata.instructor_application,
    } as UserProfile;
  };

  useEffect(() => {
    supabase.auth.getSession().then(({data: {session: s}}) => {
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        fetchProfile(s.user.id, s.user.email ?? '');
      } else {
        setLoading(false);
      }
    });

    const {data: {subscription}} = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        fetchProfile(s.user.id, s.user.email ?? '');
      } else {
        setProfile(null);
        setRole('user');
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId: string, email: string) => {
    try {
      const {data, error} = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error && error.code === 'PGRST116') {
        // Profile doesn't exist yet, create one
        const isAdmin = isAdminEmail(email);
        const newProfile = {
          id: userId,
          email,
          full_name: email.split('@')[0],
          role: isAdmin ? 'admin' : 'user',
          trust_score: 5.0,
          favorite_sports: [],
          avatar_config: {
            skin_tone: 'acik',
            hair_style: 'short',
            hair_color: 'kumral',
            outfit_color: 'mor',
            accessory: 'none',
          },
          privacy_settings: {
            show_email: false,
            show_phone: false,
            allow_messages: true,
            show_availability: true,
          },
        };
        const {data: created} = await supabase
          .from('profiles')
          .insert(newProfile)
          .select()
          .single();
        if (created) {
          const merged = buildProfile(created, user);
          setProfile(merged);
          setRole(merged.role as UserRole);
        }
      } else if (data) {
        // Check if this email should be admin
        if (isAdminEmail(email) && data.role !== 'admin') {
          await supabase.from('profiles').update({role: 'admin'}).eq('id', userId);
          data.role = 'admin';
        }
        const authUser = userId === user?.id ? user : null;
        const merged = buildProfile(data, authUser);
        setProfile(merged);
        setRole(merged.role as UserRole);
      }
    } catch (e) {
      console.error('Error fetching profile:', e);
    } finally {
      setLoading(false);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.id, user.email ?? '');
    }
  };

  const signUp = async ({
    email,
    password,
    fullName,
    gender,
    avatarUrl,
    avatarStyle = 'energy',
    avatarConfig = {
      skin_tone: 'acik',
      hair_style: 'short',
      hair_color: 'kumral',
      outfit_color: 'mor',
      accessory: 'none',
    },
    favoriteSports = [],
    sportLevel = 'Orta',
  }: SignUpPayload) => {
    const {data, error} = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          gender,
          avatar_style: avatarStyle,
          avatar_url: avatarUrl,
          avatar_config: avatarConfig,
          favorite_sports: favoriteSports,
          sport_level: sportLevel,
          instructor_status: 'none',
        },
      },
    });
    if (error) throw error;

    if (data.session && data.user) {
      await supabase
        .from('profiles')
        .update({
          full_name: fullName,
          avatar_url: avatarUrl || null,
          avatar_config: avatarConfig,
          sport_level: sportLevel,
          favorite_sports: favoriteSports,
        })
        .eq('id', data.user.id);
      await fetchProfile(data.user.id, email);
    }

    return data;
  };

  const signIn = async (email: string, password: string) => {
    const {data, error} = await supabase.auth.signInWithPassword({email, password});
    if (error) throw error;
    return data;
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setRole('user');
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) return;
    const authMetadataUpdates: Record<string, any> = {};
    const profileUpdates = {...updates} as Record<string, any>;

    ['gender', 'avatar_style', 'avatar_config', 'privacy_settings', 'instructor_status', 'instructor_application'].forEach(key => {
      if (key in profileUpdates) {
        authMetadataUpdates[key] = profileUpdates[key];
        if (key === 'gender' || key === 'avatar_style' || key === 'avatar_config' || key === 'privacy_settings') {
          delete profileUpdates[key];
        }
      }
    });

    if (Object.keys(authMetadataUpdates).length > 0) {
      const {error: userError} = await supabase.auth.updateUser({
        data: {
          ...user.user_metadata,
          ...authMetadataUpdates,
        },
      });
      if (userError) throw userError;
    }

    let data = profile;
    if (Object.keys(profileUpdates).length > 0) {
      let remainingUpdates = {...profileUpdates};

      while (Object.keys(remainingUpdates).length > 0) {
        const response = await supabase
          .from('profiles')
          .update(remainingUpdates)
          .eq('id', user.id)
          .select()
          .single();

        if (!response.error) {
          data = response.data as UserProfile;
          break;
        }

        const missingColumnMatch = response.error.message?.match(/Could not find the '([^']+)' column/i);
        const missingColumn = missingColumnMatch?.[1];

        if (!missingColumn || !(missingColumn in remainingUpdates)) {
          throw response.error;
        }

        delete remainingUpdates[missingColumn];
      }
    }
    if (data) {
      const merged = buildProfile(data, {
        ...user,
        user_metadata: {...user.user_metadata, ...authMetadataUpdates},
      } as User);
      setProfile(merged);
      setRole(merged.role as UserRole);
    }
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        role,
        loading,
        signUp,
        signIn,
        signOut,
        updateProfile,
        refreshProfile,
      }}>
      {children}
    </AuthContext.Provider>
  );
};
