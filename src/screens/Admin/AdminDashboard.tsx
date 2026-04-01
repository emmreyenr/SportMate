import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
  RefreshControl,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {COLORS, SIZES, SHADOWS} from '../../utils/theme';
import {supabase} from '../../services/supabase';
import {useAuth} from '../../context/AuthContext';
import BadgeIcon from '../../components/BadgeIcon';
import AppAvatar from '../../components/AppAvatar';
import SportMateIcon from '../../components/SportMateIcon';

const {width} = Dimensions.get('window');

const TAB_ITEMS = [
  {key: 'overview', symbol: 'PY', label: 'Genel'},
  {key: 'users', symbol: 'KL', label: 'Kullanıcılar'},
  {key: 'reports', symbol: 'SY', label: 'Şikayetler'},
] as const;

const STAT_ITEMS = [
  {key: 'totalUsers', symbol: 'KU', label: 'Kullanıcılar', color: COLORS.primary},
  {key: 'totalInstructors', symbol: 'EG', label: 'Eğitimciler', color: '#FF9500'},
  {key: 'totalMatches', symbol: 'ES', label: 'Eşleşmeler', color: COLORS.success},
  {key: 'totalRentals', symbol: 'KR', label: 'Kiralamalar', color: '#2196F3'},
  {key: 'totalLessons', symbol: 'DR', label: 'Dersler', color: '#E91E63'},
  {key: 'totalReviews', symbol: 'YP', label: 'Değerlendirmeler', color: COLORS.secondary},
] as const;

const QUICK_ACTIONS = [
  {symbol: 'KY', label: 'Kullanıcı\nYönet', color: COLORS.primary},
  {symbol: 'SG', label: 'Şikayetleri\nGör', color: COLORS.danger},
  {symbol: 'AY', label: 'Ayarlar', color: COLORS.gray},
  {symbol: 'RP', label: 'Raporlar', color: COLORS.success},
] as const;

const ADMIN_SETTINGS_KEY = 'sportmate_admin_settings';

const DEFAULT_ADMIN_SETTINGS = {
  autoRefresh: true,
  showGrowthChart: true,
  showDistributionChart: true,
  confirmBeforeBan: true,
  highlightSupportRequests: true,
  highlightInstructorApplications: true,
};

const IconChip = ({
  symbol,
  color = COLORS.primary,
  backgroundColor = '#F4ECFB',
  size = 28,
}: {
  symbol: string;
  color?: string;
  backgroundColor?: string;
  size?: number;
}) => (
  <View
    style={[
      styles.iconChip,
      {
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor,
      },
    ]}>
    <SportMateIcon name={symbol} size={Math.max(12, size * 0.58)} color={color} />
  </View>
);

const AdminDashboard = ({navigation}: any) => {
  const {signOut, profile} = useAuth();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalInstructors: 0,
    totalMatches: 0,
    totalRentals: 0,
    totalLessons: 0,
    totalReviews: 0,
  });
  const [recentUsers, setRecentUsers] = useState<any[]>([]);
  const [pendingInstructorApps, setPendingInstructorApps] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [supportRequests, setSupportRequests] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'reports'>('overview');
  const [showAdminSettings, setShowAdminSettings] = useState(false);
  const [adminSettings, setAdminSettings] = useState(DEFAULT_ADMIN_SETTINGS);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    loadAdminSettings();
  }, []);

  useEffect(() => {
    if (!adminSettings.autoRefresh) {
      return;
    }

    const timer = setInterval(() => {
      fetchDashboardData();
    }, 45000);

    return () => clearInterval(timer);
  }, [adminSettings.autoRefresh]);

  const loadAdminSettings = async () => {
    try {
      const raw = await AsyncStorage.getItem(ADMIN_SETTINGS_KEY);
      if (!raw) {
        return;
      }

      const parsed = JSON.parse(raw);
      setAdminSettings({
        ...DEFAULT_ADMIN_SETTINGS,
        ...parsed,
      });
    } catch (error) {
      console.warn('Admin settings load error:', error);
    }
  };

  const persistAdminSettings = async (nextSettings: typeof DEFAULT_ADMIN_SETTINGS) => {
    setAdminSettings(nextSettings);
    try {
      await AsyncStorage.setItem(ADMIN_SETTINGS_KEY, JSON.stringify(nextSettings));
    } catch (error) {
      console.warn('Admin settings save error:', error);
    }
  };

  const toggleAdminSetting = async (key: keyof typeof DEFAULT_ADMIN_SETTINGS) => {
    const nextSettings = {
      ...adminSettings,
      [key]: !adminSettings[key],
    };
    await persistAdminSettings(nextSettings);
  };

  const fetchDashboardData = async () => {
    try {
      // Fetch counts
      const [usersRes, instructorsRes, matchesRes, rentalsRes, lessonsRes, reviewsRes] =
        await Promise.all([
          supabase.from('profiles').select('id', {count: 'exact', head: true}).eq('role', 'user'),
          supabase.from('profiles').select('id', {count: 'exact', head: true}).eq('role', 'instructor'),
          supabase.from('match_requests').select('id', {count: 'exact', head: true}),
          supabase.from('rental_bookings').select('id', {count: 'exact', head: true}),
          supabase.from('lessons').select('id', {count: 'exact', head: true}),
          supabase.from('reviews').select('id', {count: 'exact', head: true}),
        ]);

      setStats({
        totalUsers: usersRes.count || 0,
        totalInstructors: instructorsRes.count || 0,
        totalMatches: matchesRes.count || 0,
        totalRentals: rentalsRes.count || 0,
        totalLessons: lessonsRes.count || 0,
        totalReviews: reviewsRes.count || 0,
      });

      // Recent users
      const {data: recent} = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', {ascending: false})
        .limit(10);
      if (recent) setRecentUsers(recent);

      const {data: pending, error: pendingError} = await supabase
        .from('profiles')
        .select('*')
        .eq('instructor_status', 'pending')
        .order('created_at', {ascending: false})
        .limit(20);

      const {data: mirroredInstructorReports} = await supabase
        .from('reports')
        .select('id, reporter_id, created_at, status, description, reporter:profiles!reporter_id(*)')
        .eq('reason', 'Eğitimci Başvurusu')
        .eq('status', 'pending')
        .order('created_at', {ascending: false})
        .limit(20);

      const profilePendingApps = pending || [];
      const mirroredPendingApps =
        mirroredInstructorReports?.map(item => {
          const reporterProfile = Array.isArray(item.reporter)
            ? item.reporter[0]
            : item.reporter;
          const parsedApplication =
            typeof item.description === 'string'
              ? (() => {
                  try {
                    return JSON.parse(item.description);
                  } catch {
                    return undefined;
                  }
                })()
              : undefined;

          return {
            ...(reporterProfile || {}),
            id: reporterProfile?.id || item.reporter_id,
            report_id: item.id,
            created_at: item.created_at,
            instructor_application: parsedApplication,
            instructor_status: 'pending',
          };
        }) || [];

      const mergedPendingApps = [
        ...profilePendingApps,
        ...mirroredPendingApps.filter(
          mirrored => !profilePendingApps.some(profileItem => profileItem.id === mirrored.id),
        ),
      ];

      setPendingInstructorApps(pendingError ? mirroredPendingApps : mergedPendingApps);

      // Reports
      const {data: reps} = await supabase
        .from('reports')
        .select('*, reporter:profiles!reporter_id(full_name), reported:profiles!reported_id(full_name)')
        .order('created_at', {ascending: false})
        .limit(20);
      if (reps) setReports(reps);

      // Support requests
      const {data: supportData} = await supabase
        .from('help_requests')
        .select(
          '*, user:profiles!user_id(full_name, email, avatar_url, avatar_style, avatar_config, gender)',
        )
        .order('created_at', {ascending: false})
        .limit(20);
      if (supportData) setSupportRequests(supportData);
    } catch (e) {
      console.error('Dashboard fetch error:', e);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  };

  const banUser = async (userId: string, userName: string) => {
    const executeBan = async () => {
      await supabase
        .from('profiles')
        .update({banned: true})
        .eq('id', userId);
      Alert.alert('Engellendi', `${userName} engellendi.`);
      fetchDashboardData();
    };

    if (!adminSettings.confirmBeforeBan) {
      executeBan();
      return;
    }

    Alert.alert(
      'Kullanıcı Engelle',
      `${userName} kullanıcısını engellemek istediğinden emin misin?`,
      [
        {text: 'İptal', style: 'cancel'},
        {
          text: 'Engelle',
          style: 'destructive',
          onPress: executeBan,
        },
      ],
    );
  };

  const resolveReport = async (reportId: string) => {
    await supabase.from('reports').update({status: 'resolved'}).eq('id', reportId);
    Alert.alert('Çözüldü', 'Şikayet çözüldü olarak işaretlendi.');
    fetchDashboardData();
  };

  const resolveSupportRequest = async (requestId: string) => {
    await supabase.from('help_requests').update({status: 'closed'}).eq('id', requestId);
    Alert.alert('Tamamlandı', 'Destek talebi kapatıldı.');
    fetchDashboardData();
  };

  const reviewInstructorApplication = async (
    userId: string,
    decision: 'approved' | 'rejected',
    userName: string,
    reportId?: string,
  ) => {
    let remainingUpdates = {
      instructor_status: decision === 'approved' ? 'approved' : 'none',
      role: decision === 'approved' ? 'instructor' : 'user',
    } as Record<string, any>;

    while (Object.keys(remainingUpdates).length > 0) {
      const response = await supabase
        .from('profiles')
        .update(remainingUpdates)
        .eq('id', userId);

      if (!response.error) {
        break;
      }

      const missingColumnMatch = response.error.message?.match(/Could not find the '([^']+)' column/i);
      const missingColumn = missingColumnMatch?.[1];

      if (!missingColumn || !(missingColumn in remainingUpdates)) {
        throw response.error;
      }

      delete remainingUpdates[missingColumn];
    }

    if (reportId) {
      await supabase.from('reports').update({status: 'resolved'}).eq('id', reportId);
    }

    Alert.alert(
      decision === 'approved' ? 'Onaylandı' : 'Reddedildi',
      `${userName} için eğitimci başvurusu ${
        decision === 'approved' ? 'onaylandı' : 'reddedildi'
      }.`,
    );
    fetchDashboardData();
  };

  const handleQuickAction = (symbol: string) => {
    if (symbol === 'KY') {
      setActiveTab('users');
      return;
    }

    if (symbol === 'SG') {
      setActiveTab('reports');
      return;
    }

    if (symbol === 'AY') {
      setShowAdminSettings(prev => !prev);
      return;
    }

    if (symbol === 'RP') {
      Alert.alert(
        'Hızlı Rapor',
        `Kullanıcı: ${stats.totalUsers}\nEğitimci: ${stats.totalInstructors}\nKiralama: ${stats.totalRentals}\nDers: ${stats.totalLessons}\nDeğerlendirme: ${stats.totalReviews}`,
      );
    }
  };

  const StatCard = ({symbol, label, value, color}: any) => (
    <View style={[styles.statCard, {borderLeftColor: color}]}>
      <BadgeIcon
        label={symbol}
        size={30}
        color={color}
        backgroundColor={`${color}14`}
        outlineColor={`${color}55`}
        rounded={false}
      />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Admin Paneli</Text>
          <Text style={styles.headerSubtitle}>SportMate Kontrol Merkezi</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={signOut}>
          <IconChip
            symbol="CK"
            size={26}
            color={COLORS.danger}
            backgroundColor="#FFF0F0"
          />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {TAB_ITEMS.map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key as any)}>
            <BadgeIcon
              label={tab.symbol}
              size={18}
              color={activeTab === tab.key ? COLORS.white : COLORS.primary}
              backgroundColor={
                activeTab === tab.key ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.65)'
              }
            />
            <Text
              style={[
                styles.tabText,
                activeTab === tab.key && styles.tabTextActive,
              ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        {activeTab === 'overview' && (
          <>
            {(adminSettings.highlightInstructorApplications && pendingInstructorApps.length > 0) ||
            (adminSettings.highlightSupportRequests &&
              supportRequests.filter(item => item.status !== 'closed').length > 0) ? (
              <View style={styles.priorityCard}>
                <Text style={styles.priorityTitle}>Yonetim Oncelikleri</Text>
                {adminSettings.highlightInstructorApplications &&
                pendingInstructorApps.length > 0 ? (
                  <TouchableOpacity
                    style={styles.priorityRow}
                    onPress={() => setActiveTab('users')}>
                    <BadgeIcon
                      label="EG"
                      size={24}
                      color="#FF9500"
                      backgroundColor="#FFF1E0"
                    />
                    <View style={styles.priorityTextWrap}>
                      <Text style={styles.priorityRowTitle}>Bekleyen eğitmen başvuruları</Text>
                      <Text style={styles.priorityRowSubtitle}>
                        {pendingInstructorApps.length} başvuru onay bekliyor
                      </Text>
                    </View>
                  </TouchableOpacity>
                ) : null}
                {adminSettings.highlightSupportRequests &&
                supportRequests.filter(item => item.status !== 'closed').length > 0 ? (
                  <TouchableOpacity
                    style={styles.priorityRow}
                    onPress={() => setActiveTab('reports')}>
                    <BadgeIcon
                      label="DS"
                      size={24}
                      color={COLORS.primary}
                      backgroundColor="#F1E9FB"
                    />
                    <View style={styles.priorityTextWrap}>
                      <Text style={styles.priorityRowTitle}>Açık destek talepleri</Text>
                      <Text style={styles.priorityRowSubtitle}>
                        {
                          supportRequests.filter(item => item.status !== 'closed')
                            .length
                        }{' '}
                        talep yanıt bekliyor
                      </Text>
                    </View>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null}

            {/* Stats Grid */}
            <View style={styles.statsGrid}>
              {STAT_ITEMS.map(item => (
                <StatCard
                  key={item.key}
                  symbol={item.symbol}
                  label={item.label}
                  value={stats[item.key]}
                  color={item.color}
                />
              ))}
            </View>

            {/* Chart Placeholder */}
            {adminSettings.showGrowthChart ? (
              <View style={styles.chartCard}>
                <Text style={styles.chartTitle}>Haftalık Kullanıcı Artışı</Text>
                <View style={styles.chartPlaceholder}>
                  <View style={styles.barChart}>
                    {[40, 65, 45, 80, 55, 90, 70].map((h, i) => (
                      <View key={i} style={styles.barContainer}>
                        <View
                          style={[
                            styles.bar,
                            {
                              height: h,
                              backgroundColor: i === 5 ? COLORS.secondary : COLORS.primary,
                            },
                          ]}
                        />
                        <Text style={styles.barLabel}>
                          {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'][i]}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            ) : null}

            {/* Activity Chart */}
            {adminSettings.showDistributionChart ? (
              <View style={styles.chartCard}>
                <Text style={styles.chartTitle}>Spor Dağılımı</Text>
                <View style={styles.sportDistribution}>
                  {[
                    {name: 'Futbol', pct: 35, color: '#4CAF50'},
                    {name: 'Basketbol', pct: 25, color: '#FF9800'},
                    {name: 'Tenis', pct: 20, color: '#E91E63'},
                    {name: 'Fitness', pct: 12, color: '#2196F3'},
                    {name: 'Diğer', pct: 8, color: COLORS.gray},
                  ].map(item => (
                    <View key={item.name} style={styles.distRow}>
                      <View style={[styles.distDot, {backgroundColor: item.color}]} />
                      <Text style={styles.distName}>{item.name}</Text>
                      <View style={styles.distBarBg}>
                        <View
                          style={[
                            styles.distBar,
                            {width: `${item.pct}%`, backgroundColor: item.color},
                          ]}
                        />
                      </View>
                      <Text style={styles.distPct}>{item.pct}%</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {/* Quick Actions */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Hızlı İşlemler</Text>
              <View style={styles.quickActions}>
                {QUICK_ACTIONS.map((action, i) => (
                  <TouchableOpacity
                    key={i}
                    style={styles.quickAction}
                    onPress={() => handleQuickAction(action.symbol)}>
                    <View style={[styles.quickActionIcon, {backgroundColor: action.color}]}>
                      <BadgeIcon
                        label={action.symbol}
                        size={34}
                        color={COLORS.white}
                        backgroundColor="rgba(255,255,255,0.18)"
                      />
                    </View>
                    <Text style={styles.quickActionLabel}>{action.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {showAdminSettings ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Admin Ayarları</Text>
                <View style={styles.settingsCard}>
                  {[
                    {
                      key: 'autoRefresh',
                      label: 'Otomatik yenileme',
                      description: 'Panel verilerini belirli aralıklarla tazeler.',
                      symbol: 'YN',
                    },
                    {
                      key: 'showGrowthChart',
                      label: 'Haftalık büyüme grafiği',
                      description: 'Kullanıcı artışı kartını görünür tutar.',
                      symbol: 'GR',
                    },
                    {
                      key: 'showDistributionChart',
                      label: 'Spor dağılımını göster',
                      description: 'Özet spor istatistik kartını gösterir.',
                      symbol: 'SP',
                    },
                    {
                      key: 'confirmBeforeBan',
                      label: 'Engellemeden önce onay iste',
                      description: 'Kullanıcı engellemede ek güvenlik sorusu açar.',
                      symbol: 'ON',
                    },
                    {
                      key: 'highlightSupportRequests',
                      label: 'Destek taleplerini öne çıkar',
                      description: 'Açık destek taleplerini üstte vurgular.',
                      symbol: 'DS',
                    },
                    {
                      key: 'highlightInstructorApplications',
                      label: 'Başvuruları öne çıkar',
                      description: 'Bekleyen eğitmen başvurularını en üstte gösterir.',
                      symbol: 'EG',
                    },
                  ].map(item => {
                    const enabled =
                      adminSettings[item.key as keyof typeof DEFAULT_ADMIN_SETTINGS];
                    return (
                      <TouchableOpacity
                        key={item.key}
                        style={[
                          styles.settingRow,
                          enabled && styles.settingRowActive,
                        ]}
                        onPress={() =>
                          toggleAdminSetting(
                            item.key as keyof typeof DEFAULT_ADMIN_SETTINGS,
                          )
                        }>
                        <BadgeIcon
                          label={item.symbol}
                          size={26}
                          color={enabled ? COLORS.white : COLORS.primary}
                          backgroundColor={
                            enabled ? 'rgba(255,255,255,0.22)' : '#F1E9FB'
                          }
                        />
                        <View style={styles.settingTextWrap}>
                          <Text
                            style={[
                              styles.settingTitle,
                              enabled && styles.settingTitleActive,
                            ]}>
                            {item.label}
                          </Text>
                          <Text
                            style={[
                              styles.settingDescription,
                              enabled && styles.settingDescriptionActive,
                            ]}>
                            {item.description}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.settingPill,
                            enabled ? styles.settingPillOn : styles.settingPillOff,
                          ]}>
                          <Text
                            style={[
                              styles.settingPillText,
                              enabled && styles.settingPillTextOn,
                            ]}>
                            {enabled ? 'Açık' : 'Kapalı'}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </>
        )}

        {activeTab === 'users' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Eğitimci Başvuruları</Text>
            {pendingInstructorApps.length === 0 ? (
              <View style={[styles.empty, {paddingTop: 6}]}>
                <Text style={styles.emptyText}>Bekleyen eğitimci başvurusu yok</Text>
              </View>
            ) : (
              pendingInstructorApps.map(applicant => (
                <View key={`pending-${applicant.id}`} style={styles.userCard}>
                  <View style={[styles.userAvatar, {backgroundColor: '#FF9500'}]}>
                    <BadgeIcon
                      label="EG"
                      size={24}
                      color="#FF9500"
                      backgroundColor="#FFF1E0"
                    />
                  </View>
                  <View style={{flex: 1}}>
                    <Text style={styles.userName}>{applicant.full_name}</Text>
                    <Text style={styles.userEmail}>{applicant.email}</Text>
                    <Text style={styles.userScore}>
                      Güven: {applicant.trust_score?.toFixed(1) || '5.0'}
                    </Text>
                  </View>
                  <View style={styles.pendingActions}>
                    <TouchableOpacity
                      style={[styles.pendingBtn, {backgroundColor: COLORS.success}]}
                      onPress={() =>
                        reviewInstructorApplication(
                          applicant.id,
                          'approved',
                          applicant.full_name,
                          applicant.report_id,
                        )
                      }>
                      <Text style={styles.pendingBtnText}>Onayla</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.pendingBtn, {backgroundColor: COLORS.danger}]}
                      onPress={() =>
                        reviewInstructorApplication(
                          applicant.id,
                          'rejected',
                          applicant.full_name,
                          applicant.report_id,
                        )
                      }>
                      <Text style={styles.pendingBtnText}>Reddet</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}

            <Text style={styles.sectionTitle}>Son Kayıtlar</Text>
            {recentUsers.map(u => (
              <View key={u.id} style={styles.userCard}>
                <View style={styles.avatarWrap}>
                  <AppAvatar
                    name={u.full_name}
                    avatarUrl={u.avatar_url}
                    avatarStyle={u.avatar_style}
                    gender={u.gender}
                    avatarConfig={u.avatar_config}
                    size={44}
                  />
                </View>
                <View style={{flex: 1}}>
                  <Text style={styles.userName}>{u.full_name}</Text>
                  <Text style={styles.userEmail}>{u.email}</Text>
                  <View style={styles.userMeta}>
                    <View
                      style={[
                        styles.userRole,
                        {
                          backgroundColor:
                            u.role === 'admin'
                              ? COLORS.danger
                              : u.role === 'instructor'
                              ? '#FF9500'
                              : COLORS.primary,
                        },
                      ]}>
                      <Text style={styles.userRoleText}>
                        {u.role === 'admin'
                          ? 'Admin'
                          : u.role === 'instructor'
                          ? 'Eğitimci'
                          : 'Kullanıcı'}
                      </Text>
                    </View>
                    <Text style={styles.userScore}>
                      ⭐ {u.trust_score?.toFixed(1) || '5.0'}
                    </Text>
                  </View>
                </View>
                {u.role !== 'admin' && (
                  <TouchableOpacity
                    style={styles.banBtn}
                    onPress={() => banUser(u.id, u.full_name)}>
                    <BadgeIcon
                      label="BAN"
                      size={20}
                      color={COLORS.danger}
                      backgroundColor="#FFF0F0"
                    />
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        {activeTab === 'reports' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Destek Talepleri</Text>
            {supportRequests.length === 0 ? (
              <View style={[styles.empty, {paddingTop: 6}]}>
                <Text style={styles.emptyText}>Henüz destek talebi yok</Text>
              </View>
            ) : (
              supportRequests.map(request => (
                <View key={`support-${request.id}`} style={styles.reportCard}>
                  <View style={styles.reportHeader}>
                    <BadgeIcon
                      label="DS"
                      size={22}
                      color={COLORS.primary}
                      backgroundColor="#F1E9FB"
                    />
                    <Text style={styles.reportTitle}>{request.topic}</Text>
                    <View
                      style={[
                        styles.reportStatus,
                        {
                          backgroundColor:
                            request.status === 'closed'
                              ? COLORS.success
                              : COLORS.warning,
                        },
                      ]}>
                      <Text style={styles.reportStatusText}>
                        {request.status === 'closed' ? 'Kapandı' : 'Açık'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.reportDetail}>
                    Kullanıcı: {request.user?.full_name || 'Bilinmiyor'}
                  </Text>
                  <Text style={styles.reportDetail}>
                    E-posta: {request.user?.email || 'Bilinmiyor'}
                  </Text>
                  <Text style={styles.reportDesc}>{request.message}</Text>
                  {request.status !== 'closed' && (
                    <View style={styles.reportActions}>
                      <TouchableOpacity
                        style={[styles.reportBtn, {backgroundColor: COLORS.success}]}
                        onPress={() => resolveSupportRequest(request.id)}>
                        <Text style={styles.reportBtnText}>Talebi Kapat</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))
            )}

            <Text style={styles.sectionTitle}>Şikayetler</Text>
            {reports.length === 0 ? (
              <View style={styles.empty}>
                <BadgeIcon
                  label="OK"
                  size={48}
                  color={COLORS.success}
                  backgroundColor="#E8F9EE"
                  outlineColor="#8CD9A8"
                  rounded={false}
                />
                <Text style={styles.emptyText}>Aktif şikayet yok!</Text>
              </View>
            ) : (
              reports.map(report => (
                <View key={report.id} style={styles.reportCard}>
                  <View style={styles.reportHeader}>
                    <BadgeIcon
                      label="SY"
                      size={22}
                      color={COLORS.danger}
                      backgroundColor="#FFF0F0"
                    />
                    <Text style={styles.reportTitle}>{report.reason}</Text>
                    <View
                      style={[
                        styles.reportStatus,
                        {
                          backgroundColor:
                            report.status === 'resolved'
                              ? COLORS.success
                              : COLORS.warning,
                        },
                      ]}>
                      <Text style={styles.reportStatusText}>
                        {report.status === 'resolved' ? 'Çözüldü' : 'Aktif'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.reportDetail}>
                    Şikayet Eden: {report.reporter?.full_name || 'Bilinmiyor'}
                  </Text>
                  <Text style={styles.reportDetail}>
                    Şikayet Edilen: {report.reported?.full_name || 'Bilinmiyor'}
                  </Text>
                  {report.description && (
                    <Text style={styles.reportDesc}>{report.description}</Text>
                  )}
                  {report.status !== 'resolved' && (
                    <View style={styles.reportActions}>
                      <TouchableOpacity
                        style={[styles.reportBtn, {backgroundColor: COLORS.success}]}
                        onPress={() => resolveReport(report.id)}>
                        <Text style={styles.reportBtnText}>Çözüldü İşaretle</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.reportBtn, {backgroundColor: COLORS.danger}]}
                        onPress={() =>
                          banUser(report.reported_id, report.reported?.full_name)
                        }>
                        <Text style={styles.reportBtnText}>Kullanıcı Engelle</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))
            )}
          </View>
        )}

        <View style={{height: 40}} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 16,
    paddingHorizontal: SIZES.padding,
    backgroundColor: COLORS.primary,
  },
  headerTitle: {
    fontSize: SIZES.xxl,
    fontWeight: '800',
    color: COLORS.white,
  },
  headerSubtitle: {
    fontSize: SIZES.sm,
    color: 'rgba(255,255,255,0.7)',
  },
  logoutBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: SIZES.padding,
    paddingVertical: 10,
    backgroundColor: COLORS.primary,
    gap: 8,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: SIZES.radius,
    backgroundColor: 'rgba(255,255,255,0.15)',
    gap: 6,
  },
  tabActive: {
    backgroundColor: COLORS.secondary,
  },
  tabText: {
    fontSize: SIZES.sm,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.8)',
  },
  tabTextActive: {
    color: COLORS.white,
  },
  iconChip: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: SIZES.padding,
    gap: 10,
  },
  statCard: {
    width: (width - 48 - 10) / 2,
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: 16,
    borderLeftWidth: 4,
    ...SHADOWS.small,
  },
  statValue: {
    fontSize: SIZES.xxxl,
    fontWeight: '800',
    color: COLORS.darkGray,
    marginTop: 6,
  },
  statLabel: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    marginTop: 2,
  },
  chartCard: {
    margin: SIZES.padding,
    marginTop: 0,
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    padding: 16,
    ...SHADOWS.medium,
  },
  priorityCard: {
    margin: SIZES.padding,
    marginTop: SIZES.padding,
    marginBottom: 0,
    padding: 16,
    borderRadius: SIZES.radiusLg,
    backgroundColor: COLORS.white,
    ...SHADOWS.medium,
  },
  priorityTitle: {
    fontSize: SIZES.lg,
    fontWeight: '800',
    color: COLORS.darkGray,
    marginBottom: 12,
  },
  priorityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  priorityTextWrap: {
    flex: 1,
  },
  priorityRowTitle: {
    fontSize: SIZES.md,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  priorityRowSubtitle: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    marginTop: 2,
  },
  chartTitle: {
    fontSize: SIZES.lg,
    fontWeight: '700',
    color: COLORS.darkGray,
    marginBottom: 16,
  },
  chartPlaceholder: {
    height: 160,
    justifyContent: 'flex-end',
  },
  barChart: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 140,
  },
  barContainer: {
    alignItems: 'center',
  },
  bar: {
    width: 28,
    borderRadius: 6,
    minHeight: 10,
  },
  barLabel: {
    fontSize: SIZES.xs,
    color: COLORS.gray,
    marginTop: 6,
  },
  sportDistribution: {
    gap: 10,
  },
  distRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  distDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  distName: {
    width: 70,
    fontSize: SIZES.sm,
    color: COLORS.darkGray,
    fontWeight: '500',
  },
  distBarBg: {
    flex: 1,
    height: 8,
    backgroundColor: COLORS.lightGray,
    borderRadius: 4,
  },
  distBar: {
    height: 8,
    borderRadius: 4,
  },
  distPct: {
    width: 35,
    fontSize: SIZES.sm,
    fontWeight: '700',
    color: COLORS.darkGray,
    textAlign: 'right',
  },
  section: {
    padding: SIZES.padding,
  },
  sectionTitle: {
    fontSize: SIZES.xl,
    fontWeight: '800',
    color: COLORS.darkGray,
    marginBottom: 12,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 12,
  },
  quickAction: {
    flex: 1,
    alignItems: 'center',
  },
  quickActionIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  quickActionLabel: {
    fontSize: SIZES.xs,
    fontWeight: '600',
    color: COLORS.darkGray,
    textAlign: 'center',
  },
  settingsCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    padding: 14,
    ...SHADOWS.medium,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 10,
    backgroundColor: '#FAF7FD',
    borderWidth: 1,
    borderColor: '#EFE5F8',
  },
  settingRowActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  settingTextWrap: {
    flex: 1,
  },
  settingTitle: {
    fontSize: SIZES.md,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  settingTitleActive: {
    color: COLORS.white,
  },
  settingDescription: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    marginTop: 2,
  },
  settingDescriptionActive: {
    color: 'rgba(255,255,255,0.82)',
  },
  settingPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  settingPillOn: {
    backgroundColor: COLORS.secondary,
  },
  settingPillOff: {
    backgroundColor: '#ECE8F1',
  },
  settingPillText: {
    fontSize: SIZES.xs,
    fontWeight: '800',
    color: COLORS.darkGray,
  },
  settingPillTextOn: {
    color: COLORS.primary,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: 14,
    marginBottom: 8,
    ...SHADOWS.small,
  },
  userAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarWrap: {
    marginRight: 12,
  },
  userName: {
    fontSize: SIZES.md,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  userEmail: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
  },
  userMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  pendingActions: {
    gap: 8,
  },
  pendingBtn: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pendingBtnText: {
    color: COLORS.white,
    fontSize: SIZES.xs,
    fontWeight: '700',
  },
  userRole: {
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 8,
  },
  userRoleText: {
    color: COLORS.white,
    fontSize: SIZES.xs,
    fontWeight: '700',
  },
  userScore: {
    fontSize: SIZES.xs,
    color: COLORS.darkGray,
  },
  banBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF0F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    color: COLORS.gray,
    fontSize: SIZES.md,
    marginTop: 8,
  },
  reportCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: 14,
    marginBottom: 10,
    ...SHADOWS.small,
  },
  reportHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reportTitle: {
    flex: 1,
    fontSize: SIZES.md,
    fontWeight: '700',
    color: COLORS.darkGray,
  },
  reportStatus: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  reportStatusText: {
    color: COLORS.white,
    fontSize: SIZES.xs,
    fontWeight: '700',
  },
  reportDetail: {
    fontSize: SIZES.sm,
    color: COLORS.gray,
    marginTop: 4,
  },
  reportDesc: {
    fontSize: SIZES.sm,
    color: COLORS.darkGray,
    marginTop: 6,
    fontStyle: 'italic',
  },
  reportActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  reportBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: SIZES.radius,
    alignItems: 'center',
  },
  reportBtnText: {
    color: COLORS.white,
    fontSize: SIZES.sm,
    fontWeight: '700',
  },
});

export default AdminDashboard;
