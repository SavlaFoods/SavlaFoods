import React from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { RootStackParamList } from '../../../type/type';
import { COLORS, LAYOUT } from '../../../type/Theme';
import ScreenHeader from '../../../components/Internal/ScreenHeader';

type Nav = NativeStackNavigationProp<RootStackParamList>;

type SupervisorItem = {
  key: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  tint: string;
  // Leave route undefined until the screen is built.
  route?: 'LotLocation' | 'PreGRNScreen';
};

const ITEMS: SupervisorItem[] = [
  {
    key: 'location',
    title: 'Search Location',
    subtitle: 'Find the location of a lot in the warehouse',
    icon: 'location-on',
    color: COLORS.orange,
    tint: COLORS.orangeTint,
    route: 'LotLocation',
  },
  {
    key: 'pregrn',
    title: 'Pre GRN',
    subtitle: 'View, search and manage Pre GRN entries',
    icon: 'inventory',
    color: COLORS.blue,
    tint: COLORS.blueTint,
    route: 'PreGRNScreen',
  },
  // {
  //   key: 'maerial order - ready to dispatch',
  //   title: 'Material Order',
  //   subtitle: 'Orders Ready to Dispatch',
  //   icon: 'inventory',
  //   color: COLORS.blue,
  //   tint: COLORS.blueTint,
  //   // route: 'PreGRN',
  // },
];

const SupervisorScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, LAYOUT.MAX_CONTENT_WIDTH);

  const handlePress = (item: SupervisorItem) => {
    if (!item.route) {
      Alert.alert(item.title, 'This module is coming soon.');
      return;
    }
    navigation.navigate(item.route as any);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={COLORS.bg}
        translucent={false}
      />

      <ScreenHeader title="Supervisor" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.content, { width: contentWidth }]}>
          <Text style={styles.sectionTitle}>What would you like to do?</Text>

          {ITEMS.map(item => {
            const comingSoon = !item.route;
            return (
              <Pressable
                key={item.key}
                onPress={() => handlePress(item)}
                accessibilityRole="button"
                accessibilityLabel={item.title}
                android_ripple={{ color: item.tint }}
                style={({ pressed }) => [
                  styles.row,
                  pressed && Platform.OS === 'ios' && styles.rowPressed,
                ]}
              >
                <View style={[styles.rowIcon, { backgroundColor: item.tint }]}>
                  <MaterialIcons
                    name={item.icon}
                    size={22}
                    color={item.color}
                  />
                </View>

                <View style={styles.rowText}>
                  <Text style={styles.rowTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.rowSubtitle} numberOfLines={2}>
                    {item.subtitle}
                  </Text>
                </View>

                {comingSoon ? (
                  <View style={styles.soonBadge}>
                    <Text style={styles.soonText}>Soon</Text>
                  </View>
                ) : (
                  <MaterialIcons
                    name="chevron-right"
                    size={22}
                    color={COLORS.muted}
                  />
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scroll: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    alignItems: 'center',
    paddingBottom: 24,
  },
  content: {
    paddingHorizontal: LAYOUT.H_PADDING,
    paddingTop: 18,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: LAYOUT.RADIUS,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: LAYOUT.GAP,
    overflow: 'hidden',
  },
  rowPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  rowIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    marginHorizontal: 12,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  rowSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
    lineHeight: 16,
  },
  soonBadge: {
    backgroundColor: COLORS.orangeTint,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  soonText: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.orangeDark,
  },
});

export default SupervisorScreen;
