import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RootStackParamList } from '../../../type/type';
import { getSecureItem } from '../../../utils/secureStorage';
import { API_ENDPOINTS } from '../../../config/api.config'; // <- add LOT_HISTORY here

// ---------------------------------------------------------------------
// Types (inferred from the fields the UI reads)
// ---------------------------------------------------------------------
type LotCurrentLocation = {
  STOCK_LOT_LOC_ID: number | string;
  LOCATION_NAME: string;
  SUB_LOCATION_NAME: string;
  UNIT_NAME: string;
  LOCATION_TYPE: string;
  AVAILABLE_QTY: number | string;
  TOTAL_BOXES: number | string;
  PLACED_ON: string;
  LAST_BILLING_DATE: string;
  NEXT_SCHEDULE_DATE: string;
  MULTIPLE_OWNER: string;
};

type LotMovementHistoryItem = {
  ID: number | string;
  MOVED_ON: string;
  MOVED_QTY: number | string;
  OLD_LOCATION: string;
  NEW_LOCATION: string;
  CREATEDBY: string;
  BOX_NO?: number | string | null;
  STATUS: string;
};

type LotHistoryResponse = {
  success: boolean;
  message?: string;
  lotNo: number | string;
  totalAvailableQty: number | string;
  totalBoxes: number | string;
  locationCount: number | string;
  currentLocations: LotCurrentLocation[];
  movementHistory: LotMovementHistoryItem[];
  customer?: { customerId: number; customerName: string };
  customers?: { customerId: number; customerName: string }[];
};

type ApiError = { message: string; status?: number };

// ---------------------------------------------------------------------
// Theme (same palette as LotSearchResultsScreen)
// ---------------------------------------------------------------------
const COLORS = {
  primary: '#F48221',
  primarySoft: '#FDEBDA',
  surface: '#FFFFFF',
  bg: '#FFF8F1',
  ink: '#473c3c',
  subtle: '#6b6464',
  faint: '#999999',
  border: '#EFE3D7',
  success: '#2E9E5B',
  danger: '#c62828',
};

// Guess at the original mapping; tweak to your real STATUS values.
const getStatusColor = (status: string) => {
  const s = (status || '').toUpperCase();
  if (/(COMPLETE|SUCCESS|APPROVED|DONE|MOVED)/.test(s)) return COLORS.success;
  if (/(CANCEL|REJECT|FAIL)/.test(s)) return COLORS.danger;
  if (/(PENDING|PROGRESS|WAIT)/.test(s)) return COLORS.primary;
  return COLORS.subtle;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type LotHistoryRouteProp = RouteProp<RootStackParamList, 'LotHistoryScreen'>;

const parseDate = (value: string) =>
  new Date(value.includes(' ') ? value.replace(' ', 'T') : value);

const formatDate = (value: string) => {
  if (!value) return '—';
  const d = parseDate(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatDateTime = (value: string) => {
  if (!value) return '—';
  const d = parseDate(value);
  if (isNaN(d.getTime())) return value;
  const datePart = d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
};

const Stat: React.FC<{
  label: string;
  value: string | number;
  accent?: boolean;
}> = ({ label, value, accent }) => (
  <View style={styles.stat}>
    <Text style={styles.statLabel} numberOfLines={1}>
      {label}
    </Text>
    <Text
      style={[styles.statValue, accent && styles.statValueAccent]}
      numberOfLines={2}
    >
      {value}
    </Text>
  </View>
);

const MetaRow: React.FC<{
  label: string;
  value: string | number;
  warn?: boolean;
  last?: boolean;
}> = ({ label, value, warn, last }) => (
  <View style={[styles.metaRow, !last && styles.metaRowDivider]}>
    <Text style={styles.metaRowLabel}>{label}</Text>
    <Text style={[styles.metaRowValue, warn && styles.metaRowValueWarn]}>
      {value}
    </Text>
  </View>
);

const CurrentLocationCard: React.FC<{ loc: LotCurrentLocation }> = ({
  loc,
}) => (
  <View style={styles.locCard}>
    <View style={styles.locCardHeader}>
      <View style={styles.locHeaderText}>
        <Text style={styles.locName} numberOfLines={1}>
          {loc.LOCATION_NAME}
        </Text>
        <Text style={styles.locSubName} numberOfLines={1}>
          {loc.SUB_LOCATION_NAME} · {loc.UNIT_NAME}
        </Text>
      </View>
      <View style={styles.locTypeBadge}>
        <Text style={styles.locTypeBadgeText}>{loc.LOCATION_TYPE}</Text>
      </View>
    </View>

    <View style={styles.locHeroRow}>
      <View style={styles.locHeroStat}>
        <Text style={[styles.locHeroValue, styles.locHeroValueAccent]}>
          {loc.AVAILABLE_QTY}
        </Text>
        <Text style={styles.locHeroLabel}>Available</Text>
      </View>
      <View style={styles.locHeroDivider} />
      <View style={styles.locHeroStat}>
        <Text style={styles.locHeroValue}>{loc.TOTAL_BOXES}</Text>
        <Text style={styles.locHeroLabel}>Boxes</Text>
      </View>
    </View>

    <View style={styles.metaList}>
      <MetaRow label="Placed On" value={formatDate(loc.PLACED_ON)} />
      <MetaRow label="Last Billing" value={formatDate(loc.LAST_BILLING_DATE)} />
      <MetaRow
        label="Next Schedule"
        value={formatDate(loc.NEXT_SCHEDULE_DATE)}
      />
      <MetaRow
        label="Multiple Owner"
        value={loc.MULTIPLE_OWNER}
        warn={loc.MULTIPLE_OWNER === 'YES'}
        last
      />
    </View>
  </View>
);

const MovementRow: React.FC<{
  item: LotMovementHistoryItem;
  isLast: boolean;
}> = ({ item, isLast }) => {
  const statusColor = getStatusColor(item.STATUS);

  return (
    <View style={styles.moveRow}>
      <View style={styles.railColumn}>
        <View style={[styles.railDot, { backgroundColor: statusColor }]} />
        {!isLast && <View style={styles.railLine} />}
      </View>

      <View style={styles.moveContent}>
        <View style={styles.moveTopRow}>
          <Text style={styles.moveDate}>{formatDateTime(item.MOVED_ON)}</Text>
          <View style={styles.qtyChip}>
            <Text style={styles.qtyChipText}>{item.MOVED_QTY} qty</Text>
          </View>
        </View>

        <View style={styles.moveLocationRow}>
          <Text style={styles.moveLocationText} numberOfLines={1}>
            {item.OLD_LOCATION}
          </Text>
          <Text style={styles.moveArrow}>→</Text>
          <Text
            style={[styles.moveLocationText, styles.moveLocationNew]}
            numberOfLines={1}
          >
            {item.NEW_LOCATION}
          </Text>
        </View>

        <View style={styles.moveMetaRow}>
          <Text style={styles.moveMetaText}>By {item.CREATEDBY}</Text>
          {item.BOX_NO != null && (
            <Text style={styles.moveMetaText}>· Box {item.BOX_NO}</Text>
          )}
          <View
            style={[styles.statusPill, { backgroundColor: `${statusColor}1a` }]}
          >
            <Text style={[styles.statusPillText, { color: statusColor }]}>
              {item.STATUS}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const LotHistoryScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<LotHistoryRouteProp>();
  const { lotNo, companyId } = route.params as {
    lotNo: string | number;
    companyId: string | number;
  };

  const [data, setData] = useState<LotHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadHistory = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const token = await getSecureItem('userToken').catch(() => null);
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        };
        const url = (API_ENDPOINTS as any).LOT_HISTORY(lotNo, companyId);

        const res = await fetch(url, { method: 'GET', headers });
        const rawText = await res.text();

        let json: LotHistoryResponse;
        try {
          json = JSON.parse(rawText);
        } catch {
          throw {
            message:
              res.status === 401 || res.status === 403
                ? 'Not authorized. Please log in again.'
                : `Server returned an unexpected response (status ${res.status}).`,
            status: res.status,
          } as ApiError;
        }

        if (!res.ok || !json.success) {
          throw {
            message: json.message || 'Failed to load lot history.',
            status: res.status,
          } as ApiError;
        }

        setData(json);
      } catch (err) {
        const apiError = err as ApiError;
        console.error('[LotHistoryScreen] loadHistory error:', apiError);
        setError(apiError.message || 'Failed to load lot history.');
        setData(null);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [lotNo, companyId],
  );

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const renderBody = () => {
    if (loading) {
      return (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.centerStateText}>Loading history...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.centerState}>
          <Text style={styles.centerStateTitle}>Something went wrong</Text>
          <Text style={styles.centerStateText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => loadHistory()}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (!data) return null;

    const customerName =
      data.customers?.map(c => c.customerName).join(', ') ||
      data.customer?.customerName ||
      '';

    return (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadHistory(true)}
            tintColor={COLORS.primary}
          />
        }
      >
        <View style={styles.summaryCard}>
          <View style={styles.lotBadge}>
            <Text style={styles.lotBadgeText}>LOT {data.lotNo}</Text>
          </View>
          {!!customerName && (
            <View style={styles.customerBox}>
              <Text style={styles.statLabel}>Party Name</Text>
              <Text style={styles.statValue}>{customerName}</Text>
            </View>
          )}
          <View style={styles.summaryStatsRow}>
            <Stat
              label="Total Available"
              value={data.totalAvailableQty}
              accent
            />
            <Stat label="Total Boxes" value={data.totalBoxes} />
            <Stat label="Locations" value={data.locationCount} />
          </View>
        </View>

        {/* <View style={styles.section}>
          <Text style={styles.sectionTitle}>Current Location(s)</Text>
          {data.currentLocations.map(loc => (
            <CurrentLocationCard key={loc.STOCK_LOT_LOC_ID} loc={loc} />
          ))}
        </View> */}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Movement History</Text>
          {data.movementHistory.length === 0 ? (
            <View style={styles.emptyHistory}>
              <Text style={styles.centerStateText}>
                No movement records for this lot yet.
              </Text>
            </View>
          ) : (
            <View style={styles.timelineCard}>
              {data.movementHistory.map((item, idx) => (
                <MovementRow
                  key={item.ID}
                  item={item}
                  isLast={idx === data.movementHistory.length - 1}
                />
              ))}
            </View>
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.surface} />

      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle} numberOfLines={1}>
          Lot History
        </Text>
        <View style={styles.backButton} />
      </View>

      {renderBody()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.surface },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingVertical: 8,
    minHeight: 50,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: { fontSize: 30, color: COLORS.ink, fontWeight: '400' },
  topBarTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.ink,
    textAlign: 'center',
  },

  scroll: { flex: 1, backgroundColor: COLORS.bg },
  scrollContent: { padding: 16 },

  centerState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingTop: 80,
    backgroundColor: COLORS.bg,
  },
  centerStateTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 6,
    textAlign: 'center',
  },
  centerStateText: {
    fontSize: 13.5,
    color: COLORS.subtle,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryButtonText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },

  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  lotBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primarySoft,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: 8,
  },
  lotBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.3,
  },
  summaryStatsRow: {
    marginTop: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  stat: { marginBottom: 14 },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.subtle,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: 3,
  },
  statValue: { fontSize: 14, fontWeight: '600', color: COLORS.ink },
  statValueAccent: { color: COLORS.success },
  section: { marginTop: 20 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 10,
  },

  locCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    marginBottom: 8,
  },
  locCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  locHeaderText: { flex: 1, marginRight: 8 },
  locName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
    marginBottom: 2,
  },
  locSubName: { fontSize: 12, fontWeight: '500', color: COLORS.subtle },
  locTypeBadge: {
    backgroundColor: COLORS.bg,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  locTypeBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.subtle,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  locHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderRadius: 10,
    paddingVertical: 9,
    marginBottom: 8,
  },
  locHeroStat: { flex: 1, alignItems: 'center' },
  locHeroDivider: { width: 1, height: 28, backgroundColor: COLORS.border },
  locHeroValue: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.ink,
    marginBottom: 1,
  },
  locHeroValueAccent: { color: COLORS.success },
  locHeroLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.subtle,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },

  metaList: { borderTopWidth: 1, borderTopColor: COLORS.border },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
  },
  metaRowDivider: { borderBottomWidth: 1, borderBottomColor: '#f1f2f4' },
  metaRowLabel: { fontSize: 12, fontWeight: '500', color: COLORS.subtle },
  metaRowValue: { fontSize: 12.5, fontWeight: '700', color: COLORS.ink },
  metaRowValueWarn: { color: COLORS.danger },

  emptyHistory: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: 'center',
  },

  timelineCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 4,
  },
  moveRow: { flexDirection: 'row' },
  railColumn: { width: 18, alignItems: 'center' },
  railDot: { width: 10, height: 10, borderRadius: 5, marginTop: 3 },
  railLine: {
    flex: 1,
    width: 2,
    backgroundColor: COLORS.border,
    marginTop: 2,
    marginBottom: 2,
  },
  moveContent: { flex: 1, paddingLeft: 10, paddingBottom: 18 },
  moveTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  moveDate: { fontSize: 11.5, fontWeight: '600', color: COLORS.subtle },
  qtyChip: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  qtyChipText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  moveLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  moveLocationText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.subtle,
    maxWidth: '42%',
  },
  moveLocationNew: { color: COLORS.ink, fontWeight: '700' },
  moveArrow: { fontSize: 14, color: COLORS.faint, marginHorizontal: 6 },
  moveMetaRow: { flexDirection: 'row', alignItems: 'center' },
  moveMetaText: {
    fontSize: 11.5,
    color: COLORS.faint,
    fontWeight: '500',
    marginRight: 6,
  },
  statusPill: {
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 'auto',
  },
  statusPillText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
  customerBox: { marginBottom: 12 },
});

export default LotHistoryScreen;
