// import React, { useCallback, useEffect, useState } from 'react';
// import {
//   Alert,
//   Platform,
//   Pressable,
//   ScrollView,
//   StatusBar,
//   StyleSheet,
//   Text,
//   useWindowDimensions,
//   View,
// } from 'react-native';
// import { useFocusEffect, useNavigation } from '@react-navigation/native';
// import { NativeStackNavigationProp } from '@react-navigation/native-stack';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
// import { RootStackParamList } from '../../type/type';
// import { getSecureItem, setSecureItem } from '../../utils/secureStorage';
// import { clearAllSession } from '../../services/internalAuth';

// type Nav = NativeStackNavigationProp<RootStackParamList>;

// // ---------- Theme ----------
// const COLORS = {
//   primary: '#1a5fb4',
//   bg: '#f4f6fa',
//   surface: '#ffffff',
//   border: '#e6e9ef',
//   text: '#16202e',
//   muted: '#6b778a',
//   faint: '#9aa5b5',
// };

// const MAX_CONTENT_WIDTH = 600; // keeps layout tidy on tablets
// const H_PADDING = 14;
// const GAP = 10;

// // ---------- Config ----------
// type DashboardCardConfig = {
//   key: string;
//   title: string;
//   subtitle: string;
//   icon: string;
//   color: string; // accent colour
//   tint: string; // light background for the icon bubble
//   // Leave route undefined for modules that are not built yet.
//   route?: 'LotLocation' | 'SelectCustomer';
// };

// // To add / change a main card, edit this list.
// // When Field Collection or Management screens are ready, just add their `route`.
// const CARDS: DashboardCardConfig[] = [
//   {
//     key: 'customer',
//     title: 'Customer',
//     subtitle: 'Orders, stock & more',
//     icon: 'people',
//     color: '#1a5fb4',
//     tint: '#e3f2fd',
//     route: 'SelectCustomer',
//   },
//   {
//     key: 'field',
//     title: 'Field Collection',
//     subtitle: 'Payments & collections',
//     icon: 'account-balance-wallet',
//     color: '#2e7d32',
//     tint: '#e8f5e9',
//     // route: 'FieldCollection',
//   },
//   {
//     key: 'supervisor',
//     title: 'Supervisor',
//     subtitle: 'Search location, PreGRN & more',
//     icon: 'location-on',
//     color: '#ef6c00',
//     tint: '#fff3e0',
//     route: 'LotLocation',
//   },
//   {
//     key: 'management',
//     title: 'Management',
//     subtitle: 'Reports & overview',
//     icon: 'bar-chart',
//     color: '#6a1b9a',
//     tint: '#f3e5f5',
//     // route: 'Management',
//   },
// ];

// const METRICS = [
//   {
//     key: 'util',
//     value: '92%',
//     label: 'Utilization',
//     icon: 'speed',
//     color: '#1a5fb4',
//   },
//   {
//     key: 'sku',
//     value: '248',
//     label: 'Active SKUs',
//     icon: 'inventory-2',
//     color: '#ef6c00',
//   },
//   {
//     key: 'duty',
//     value: '11',
//     label: 'On duty',
//     icon: 'groups',
//     color: '#2e7d32',
//   },
// ];

// const QUICK_ACTIONS = [
//   { key: 'inventory', label: 'Inventory', icon: 'inventory' },
//   { key: 'reports', label: 'Reports', icon: 'assessment' },
//   { key: 'collection', label: 'Collection', icon: 'payments' },
//   { key: 'tasks', label: 'Tasks', icon: 'checklist' },
//   { key: 'shipments', label: 'Shipments', icon: 'local-shipping' },
//   { key: 'settings', label: 'Settings', icon: 'settings' },
// ];

// const ACTIVITY = [
//   {
//     key: 'a1',
//     title: 'Inventory updated',
//     time: '2h ago',
//     icon: 'inventory-2',
//     color: '#1a5fb4',
//   },
//   {
//     key: 'a2',
//     title: 'New order received',
//     time: '5h ago',
//     icon: 'shopping-cart',
//     color: '#ef6c00',
//   },
//   {
//     key: 'a3',
//     title: 'Report generated',
//     time: 'Yesterday',
//     icon: 'description',
//     color: '#6a1b9a',
//   },
//   {
//     key: 'a4',
//     title: 'Team check-in complete',
//     time: '2d ago',
//     icon: 'how-to-reg',
//     color: '#2e7d32',
//   },
// ];

// const getGreeting = () => {
//   const h = new Date().getHours();
//   if (h < 12) return 'Good morning';
//   if (h < 17) return 'Good afternoon';
//   return 'Good evening';
// };

// // ---------- Screen ----------
// const InternalDashboardScreen: React.FC = () => {
//   const navigation = useNavigation<Nav>();
//   const { width } = useWindowDimensions();
//   const [displayName, setDisplayName] = useState('');

//   const contentWidth = Math.min(width, MAX_CONTENT_WIDTH);
//   const cardWidth = (contentWidth - H_PADDING * 2 - GAP) / 2;

//   const handleLogout = () => {
//     Alert.alert('Logout', 'Do you want to log out?', [
//       { text: 'Cancel', style: 'cancel' },
//       {
//         text: 'Logout',
//         style: 'destructive',
//         onPress: async () => {
//           await clearAllSession();
//           navigation.reset({
//             index: 0,
//             routes: [{ name: 'OtpVerificationScreen' as any }],
//           });
//         },
//       },
//     ]);
//   };

//   useFocusEffect(
//     useCallback(() => {
//       setSecureItem('openedFromDashboard', '0');
//     }, []),
//   );

//   const handleCardPress = (card: DashboardCardConfig) => {
//     if (!card.route) {
//       Alert.alert(card.title, 'This module is coming soon.');
//       return;
//     }
//     navigation.navigate(card.route as any);
//   };

//   const handleQuickAction = (label: string) => {
//     Alert.alert(label, 'This module is coming soon.');
//   };

//   const initial = (displayName.trim().charAt(0) || '?').toUpperCase();

//   return (
//     <SafeAreaView style={styles.safe} edges={['top']}>
//       <StatusBar
//         barStyle="light-content"
//         backgroundColor={COLORS.primary}
//         translucent={false}
//       />

//       {/* Header (fixed) */}
//       <View style={styles.header}>
//         <View style={styles.headerInner}>
//           <View style={styles.avatar}>
//             <Text style={styles.avatarText}>{initial}</Text>
//           </View>
//           <View style={styles.headerText}>
//             <Text style={styles.greeting}>{getGreeting()}</Text>
//             <Text style={styles.name} numberOfLines={1}>
//               {displayName || 'Welcome'}
//             </Text>
//           </View>
//           <Pressable
//             onPress={handleLogout}
//             hitSlop={8}
//             accessibilityRole="button"
//             accessibilityLabel="Logout"
//             android_ripple={{ color: 'rgba(255,255,255,0.2)', radius: 18 }}
//             style={({ pressed }) => [
//               styles.logoutBtn,
//               pressed && Platform.OS === 'ios' && { opacity: 0.6 },
//             ]}
//           >
//             <MaterialIcons name="logout" size={18} color="#ffffff" />
//           </Pressable>
//         </View>
//       </View>

//       <ScrollView
//         style={styles.scroll}
//         contentContainerStyle={styles.scrollContent}
//         showsVerticalScrollIndicator={false}
//       >
//         <View style={[styles.content, { width: contentWidth }]}>
//           {/* Metrics */}
//           {/* <View style={styles.metricsCard}>
//             {METRICS.map((m, i) => (
//               <React.Fragment key={m.key}>
//                 {i > 0 && <View style={styles.metricDivider} />}
//                 <View style={styles.metricItem}>
//                   <MaterialIcons name={m.icon} size={16} color={m.color} />
//                   <Text style={styles.metricValue}>{m.value}</Text>
//                   <Text style={styles.metricLabel} numberOfLines={1}>
//                     {m.label}
//                   </Text>
//                 </View>
//               </React.Fragment>
//             ))}
//           </View> */}

//           {/* Main menu */}
//           {/* <Text style={styles.sectionTitle}>Main menu</Text> */}
//           <View style={styles.grid}>
//             {CARDS.map(card => {
//               const comingSoon = !card.route;
//               return (
//                 <Pressable
//                   key={card.key}
//                   onPress={() => handleCardPress(card)}
//                   accessibilityRole="button"
//                   accessibilityLabel={card.title}
//                   android_ripple={{ color: card.tint }}
//                   style={({ pressed }) => [
//                     styles.card,
//                     { width: cardWidth },
//                     pressed && Platform.OS === 'ios' && styles.cardPressed,
//                   ]}
//                 >
//                   <View style={styles.cardTop}>
//                     <View
//                       style={[styles.cardIcon, { backgroundColor: card.tint }]}
//                     >
//                       <MaterialIcons
//                         name={card.icon}
//                         size={18}
//                         color={card.color}
//                       />
//                     </View>
//                     {comingSoon && (
//                       <View style={styles.soonBadge}>
//                         <Text style={styles.soonText}>Soon</Text>
//                       </View>
//                     )}
//                   </View>
//                   <Text style={styles.cardTitle} numberOfLines={1}>
//                     {card.title}
//                   </Text>
//                   <Text style={styles.cardSubtitle} numberOfLines={2}>
//                     {card.subtitle}
//                   </Text>
//                 </Pressable>
//               );
//             })}
//           </View>

//           {/* Quick actions */}
//           {/* <Text style={styles.sectionTitle}>Quick actions</Text>
//           <ScrollView
//             horizontal
//             showsHorizontalScrollIndicator={false}
//             contentContainerStyle={styles.chipsRow}
//           >
//             {QUICK_ACTIONS.map(a => (
//               <Pressable
//                 key={a.key}
//                 onPress={() => handleQuickAction(a.label)}
//                 accessibilityRole="button"
//                 android_ripple={{ color: COLORS.border }}
//                 style={({ pressed }) => [
//                   styles.chip,
//                   pressed && Platform.OS === 'ios' && styles.cardPressed,
//                 ]}
//               >
//                 <MaterialIcons name={a.icon} size={15} color={COLORS.primary} />
//                 <Text style={styles.chipText}>{a.label}</Text>
//               </Pressable>
//             ))}
//           </ScrollView> */}

//           {/* Recent activity */}
//           {/* <View style={styles.sectionRow}>
//             <Text style={[styles.sectionTitle, styles.sectionTitleInline]}>
//               Recent activity
//             </Text>
//             <Pressable hitSlop={8}>
//               <Text style={styles.link}>View all</Text>
//             </Pressable>
//           </View> */}
//           {/* <View style={styles.activityCard}>
//             {ACTIVITY.map((a, i) => (
//               <View
//                 key={a.key}
//                 style={[
//                   styles.activityRow,
//                   i < ACTIVITY.length - 1 && styles.activityDivider,
//                 ]}
//               >
//                 <View
//                   style={[
//                     styles.activityIcon,
//                     { backgroundColor: a.color + '1A' },
//                   ]}
//                 >
//                   <MaterialIcons name={a.icon} size={14} color={a.color} />
//                 </View>
//                 <Text style={styles.activityTitle} numberOfLines={1}>
//                   {a.title}
//                 </Text>
//                 <Text style={styles.activityTime}>{a.time}</Text>
//               </View>
//             ))}
//           </View> */}
//         </View>
//       </ScrollView>
//     </SafeAreaView>
//   );
// };

// const shadow = Platform.select({
//   ios: {
//     shadowColor: '#0b1b33',
//     shadowOpacity: 0.05,
//     shadowRadius: 6,
//     shadowOffset: { width: 0, height: 1 },
//   },
//   android: { elevation: 1 },
//   default: {},
// });

// const styles = StyleSheet.create({
//   safe: {
//     flex: 1,
//     backgroundColor: COLORS.primary,
//   },

//   // Header
//   header: {
//     backgroundColor: COLORS.primary,
//     paddingHorizontal: H_PADDING,
//     paddingTop: 4,
//     paddingBottom: 14,
//   },
//   headerInner: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     width: '100%',
//     maxWidth: MAX_CONTENT_WIDTH,
//     alignSelf: 'center',
//   },
//   avatar: {
//     width: 36,
//     height: 36,
//     borderRadius: 18,
//     backgroundColor: 'rgba(255,255,255,0.2)',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   avatarText: {
//     color: '#ffffff',
//     fontSize: 15,
//     fontWeight: '700',
//   },
//   headerText: {
//     flex: 1,
//     marginHorizontal: 10,
//   },
//   greeting: {
//     color: 'rgba(255,255,255,0.8)',
//     fontSize: 11,
//     fontWeight: '500',
//   },
//   name: {
//     color: '#ffffff',
//     fontSize: 16,
//     fontWeight: '700',
//     marginTop: 1,
//   },
//   logoutBtn: {
//     width: 36,
//     height: 36,
//     borderRadius: 18,
//     alignItems: 'center',
//     justifyContent: 'center',
//     backgroundColor: 'rgba(255,255,255,0.16)',
//   },

//   // Scroll
//   scroll: {
//     flex: 1,
//     backgroundColor: COLORS.bg,
//     borderTopLeftRadius: 18,
//     borderTopRightRadius: 18,
//   },
//   scrollContent: {
//     alignItems: 'center',
//     paddingBottom: 24,
//   },
//   content: {
//     paddingHorizontal: H_PADDING,
//     paddingTop: 14,
//   },

//   // Metrics
//   metricsCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: COLORS.surface,
//     borderRadius: 12,
//     borderWidth: StyleSheet.hairlineWidth,
//     borderColor: COLORS.border,
//     paddingVertical: 10,
//     ...shadow,
//   },
//   metricItem: {
//     flex: 1,
//     alignItems: 'center',
//   },
//   metricValue: {
//     fontSize: 15,
//     fontWeight: '700',
//     color: COLORS.text,
//     marginTop: 3,
//   },
//   metricLabel: {
//     fontSize: 10,
//     color: COLORS.muted,
//     marginTop: 1,
//   },
//   metricDivider: {
//     width: 1,
//     height: 28,
//     backgroundColor: COLORS.border,
//   },

//   // Sections
//   sectionTitle: {
//     fontSize: 14,
//     fontWeight: '700',
//     color: COLORS.text,
//     marginTop: 18,
//     marginBottom: 8,
//   },
//   sectionTitleInline: {
//     marginTop: 0,
//     marginBottom: 0,
//   },
//   sectionRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginTop: 18,
//     marginBottom: 8,
//   },
//   link: {
//     fontSize: 12,
//     fontWeight: '600',
//     color: COLORS.primary,
//   },

//   // Main cards
//   grid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: GAP,
//   },
//   card: {
//     backgroundColor: COLORS.surface,
//     borderRadius: 12,
//     borderWidth: StyleSheet.hairlineWidth,
//     borderColor: COLORS.border,
//     padding: 12,
//     overflow: 'hidden',
//     ...shadow,
//   },
//   cardPressed: {
//     opacity: 0.7,
//     transform: [{ scale: 0.98 }],
//   },
//   cardTop: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     justifyContent: 'space-between',
//     marginBottom: 8,
//   },
//   cardIcon: {
//     width: 32,
//     height: 32,
//     borderRadius: 9,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   soonBadge: {
//     backgroundColor: '#f1f3f7',
//     borderRadius: 6,
//     paddingHorizontal: 6,
//     paddingVertical: 2,
//   },
//   soonText: {
//     fontSize: 9,
//     fontWeight: '700',
//     color: COLORS.muted,
//   },
//   cardTitle: {
//     fontSize: 13,
//     fontWeight: '700',
//     color: COLORS.text,
//   },
//   cardSubtitle: {
//     fontSize: 11,
//     color: COLORS.muted,
//     marginTop: 2,
//     lineHeight: 14,
//   },

//   // Quick actions
//   chipsRow: {
//     gap: 8,
//     paddingRight: H_PADDING,
//   },
//   chip: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 5,
//     height: 34,
//     paddingHorizontal: 12,
//     borderRadius: 17,
//     backgroundColor: COLORS.surface,
//     borderWidth: StyleSheet.hairlineWidth,
//     borderColor: COLORS.border,
//     overflow: 'hidden',
//   },
//   chipText: {
//     fontSize: 12,
//     fontWeight: '600',
//     color: COLORS.text,
//   },

//   // Activity
//   activityCard: {
//     backgroundColor: COLORS.surface,
//     borderRadius: 12,
//     borderWidth: StyleSheet.hairlineWidth,
//     borderColor: COLORS.border,
//     paddingHorizontal: 12,
//     ...shadow,
//   },
//   activityRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingVertical: 9,
//   },
//   activityDivider: {
//     borderBottomWidth: StyleSheet.hairlineWidth,
//     borderBottomColor: COLORS.border,
//   },
//   activityIcon: {
//     width: 26,
//     height: 26,
//     borderRadius: 8,
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginRight: 10,
//   },
//   activityTitle: {
//     flex: 1,
//     fontSize: 13,
//     fontWeight: '600',
//     color: COLORS.text,
//   },
//   activityTime: {
//     fontSize: 11,
//     color: COLORS.faint,
//     marginLeft: 8,
//   },
// });

// export default InternalDashboardScreen;

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  ImageSourcePropType,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { RootStackParamList } from '../../type/type';
import { getSecureItem, setSecureItem } from '../../utils/secureStorage';
import { clearAllSession } from '../../services/internalAuth';

import InternalHeader from '../../components/Internal/InternalHeader';

type Nav = NativeStackNavigationProp<RootStackParamList>;

// ---------- Theme ----------
const COLORS = {
  primary: '#1a5fb4',
  bg: '#f4f6fa',
  surface: '#ffffff',
  border: '#e6e9ef',
  text: '#16202e',
  muted: '#6b778a',
};

const MAX_CONTENT_WIDTH = 600; // keeps layout tidy on tablets
const H_PADDING = 14;
const GAP = 10;
const BANNER_HEIGHT = 140; // keep small: dashboard, not a gallery
const BANNER_INTERVAL = 4000; // auto-slide every 4s

// ---------- Banner images ----------
// Put your photos in src/assets/images/ and list them here.
// Local file:  source: require('../../assets/images/warehouse.jpg')
// From server: source: { uri: 'https://your-domain.com/images/warehouse.jpg' }
type BannerConfig = {
  key: string;
  source: ImageSourcePropType;
  caption: string;
};

const BANNERS: BannerConfig[] = [
  {
    key: 'warehouse',
    source: require('../../assets/Carousel/c4.jpg'),
    caption: '',
  },
  {
    key: 'outside',
    source: require('../../assets/s3.jpeg'),
    caption: '',
  },
  {
    key: 'vehicles',
    source: require('../../assets/Carousel/s3.png'),
    caption: '',
  },
];

// ---------- Cards ----------
type DashboardCardConfig = {
  key: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  tint: string;
  // Leave route undefined for modules that are not built yet.
  route?: 'Supervisor' | 'SelectCustomer' | 'FieldCollection';
};

const CARDS: DashboardCardConfig[] = [
  {
    key: 'customer',
    title: 'Customer',
    subtitle: 'Orders, stock & more',
    icon: 'people',
    color: '#1a5fb4',
    tint: '#e3f2fd',
    route: 'SelectCustomer',
  },
  {
    key: 'field',
    title: 'Field Collection',
    subtitle: 'Payments & collections',
    icon: 'account-balance-wallet',
    color: '#ef6c00',
    tint: '#fff3e0',
    route: 'FieldCollection',
  },
  {
    key: 'supervisor',
    title: 'Supervisor',
    subtitle: 'Search location, PreGRN & more',
    icon: 'location-on',
    // color: '#ef6c00',
    color: '#ef6c00',
    tint: '#fff3e0',
    route: 'Supervisor',
  },
  {
    key: 'management',
    title: 'Management',
    subtitle: 'Reports & overview',
    icon: 'bar-chart',
    // color: '#6a1b9a',
    color: '#1a5fb4',
    tint: '#e3f2fd',
    // route: 'Management',
  },
];

// ---------- Screen ----------
const InternalDashboardScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { width } = useWindowDimensions();
  const [displayName, setDisplayName] = useState('');
  const [bannerIndex, setBannerIndex] = useState(0);
  const bannerRef = useRef<ScrollView>(null);

  const contentWidth = Math.min(width, MAX_CONTENT_WIDTH);
  const innerWidth = contentWidth - H_PADDING * 2;
  const cardWidth = (innerWidth - GAP) / 2;

  // First name only
  const firstName = displayName.trim().split(/\s+/)[0] || '';
  const initial = (firstName.charAt(0) || '?').toUpperCase();

  // Load the user's name. Change 'userName' to whatever key you save it under at login.
  useEffect(() => {
    (async () => {
      try {
        const name = await getSecureItem('Disp_name'); // was 'userName'
        if (name) setDisplayName(name);
      } catch {
        // ignore
      }
    })();
  }, []);

  // Auto-slide banner
  useEffect(() => {
    if (BANNERS.length < 2) return;
    const id = setInterval(() => {
      setBannerIndex(prev => {
        const next = (prev + 1) % BANNERS.length;
        bannerRef.current?.scrollTo({ x: next * innerWidth, animated: true });
        return next;
      });
    }, BANNER_INTERVAL);
    return () => clearInterval(id);
  }, [innerWidth]);

  const onBannerScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / innerWidth);
    setBannerIndex(i);
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Do you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await clearAllSession();
          navigation.reset({
            index: 0,
            routes: [{ name: 'OtpVerificationScreen' as any }],
          });
        },
      },
    ]);
  };

  useFocusEffect(
    useCallback(() => {
      setSecureItem('openedFromDashboard', '0');
    }, []),
  );

  const handleCardPress = (card: DashboardCardConfig) => {
    if (!card.route) {
      Alert.alert(card.title, 'This module is coming soon.');
      return;
    }
    navigation.navigate(card.route as any);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={COLORS.primary}
        translucent={false}
      />

      {/* Header (fixed) */}
      <InternalHeader name={firstName} onLogout={handleLogout} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.content, { width: contentWidth }]}>
          {/* Image banner */}
          <View style={[styles.banner, { width: innerWidth }]}>
            <ScrollView
              ref={bannerRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={onBannerScrollEnd}
              scrollEventThrottle={16}
            >
              {BANNERS.map(b => (
                <View
                  key={b.key}
                  style={{ width: innerWidth, height: BANNER_HEIGHT }}
                >
                  <Image
                    source={b.source}
                    style={styles.bannerImage}
                    resizeMode="cover"
                  />
                  <View style={styles.bannerCaptionWrap}>
                    <Text style={styles.bannerCaption} numberOfLines={1}>
                      {b.caption}
                    </Text>
                  </View>
                </View>
              ))}
            </ScrollView>

            {BANNERS.length > 1 && (
              <View style={styles.dots}>
                {BANNERS.map((b, i) => (
                  <View
                    key={b.key}
                    style={[styles.dot, i === bannerIndex && styles.dotActive]}
                  />
                ))}
              </View>
            )}
          </View>
          <Text style={styles.sectionTitle}>Quick Access</Text>

          {/* Main menu */}
          <View style={styles.grid}>
            {CARDS.map(card => {
              const comingSoon = !card.route;
              return (
                <Pressable
                  key={card.key}
                  onPress={() => handleCardPress(card)}
                  accessibilityRole="button"
                  accessibilityLabel={card.title}
                  android_ripple={{ color: card.tint }}
                  style={({ pressed }) => [
                    styles.card,
                    { width: cardWidth },
                    pressed && Platform.OS === 'ios' && styles.cardPressed,
                  ]}
                >
                  <View style={styles.cardTop}>
                    <View
                      style={[styles.cardIcon, { backgroundColor: card.tint }]}
                    >
                      <MaterialIcons
                        name={card.icon}
                        size={18}
                        color={card.color}
                      />
                    </View>
                    {comingSoon && (
                      <View style={styles.soonBadge}>
                        <Text style={styles.soonText}>Soon</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {card.title}
                  </Text>
                  <Text style={styles.cardSubtitle} numberOfLines={2}>
                    {card.subtitle}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const shadow = Platform.select({
  ios: {
    shadowColor: '#0b1b33',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 },
  },
  android: { elevation: 1 },
  default: {},
});

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },

  // Header
  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: H_PADDING,
    paddingTop: 4,
    paddingBottom: 14,
  },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  headerText: {
    flex: 1,
    marginHorizontal: 10,
  },
  name: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
  },
  logoutBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },

  // Scroll
  scroll: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  scrollContent: {
    alignItems: 'center',
    paddingBottom: 24,
  },
  content: {
    paddingHorizontal: H_PADDING,
    paddingTop: 14,
  },

  // Banner
  banner: {
    height: BANNER_HEIGHT,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: COLORS.border,
    marginBottom: 14,
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  bannerCaptionWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  bannerCaption: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  dots: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    gap: 4,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  dotActive: {
    width: 14,
    backgroundColor: '#ffffff',
  },

  // Main cards
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    padding: 12,
    overflow: 'hidden',
    ...shadow,
  },
  cardPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cardIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soonBadge: {
    backgroundColor: '#f1f3f7',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  soonText: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.muted,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  cardSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 2,
    lineHeight: 14,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 10,
  },
});

export default InternalDashboardScreen;
