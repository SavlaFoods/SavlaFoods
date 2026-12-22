//SupervisorGrnDetailsScreen.tsx
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import axios from 'axios';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { COLORS, LAYOUT } from '../../../type/Theme';
import { SafeAreaView } from 'react-native-safe-area-context';
// adjust this path if your config file lives elsewhere
import { API_ENDPOINTS, getAuthHeaders } from '../../../config/api.config';

export type GrnItem = {
  lotNo: string;
  item: string;
  itemMarks: string;
  vakalNo: string;
  batchNo: string;
  expiryDate: string;
  location: string;
  scheme: string;
  quantity: number | null; // null = not sent by API
  receivedQty: number | null; // null = not sent by API
  deletedQty: number | null; // null = not sent by API
  balancedQty: number | null; // null = not sent by API
  transhipment: 'YES' | 'NO';
};

export type GrnDetails = {
  partyName: string;
  date: string;
  address: string;
  preGrnNo: string;
  gatePassNo: string;
  vehicleNo: string;
  billMaking: 'YES' | 'NO';
  items: GrnItem[];
};

type Column = {
  key: keyof GrnItem;
  title: string;
  width: number;
};

const COLUMNS: Column[] = [
  { key: 'lotNo', title: 'Lot No', width: 80 },
  { key: 'item', title: 'Item', width: 140 },
  { key: 'itemMarks', title: 'Item Marks', width: 120 },
  { key: 'vakalNo', title: 'Vakal No', width: 90 },
  { key: 'batchNo', title: 'Batch No', width: 90 },
  { key: 'expiryDate', title: 'Expiry Date', width: 100 },
  { key: 'location', title: 'Location', width: 90 },
  { key: 'scheme', title: 'Scheme', width: 160 },
  { key: 'quantity', title: 'Quantity', width: 90 },
  { key: 'receivedQty', title: 'Received Qty', width: 110 },
  { key: 'deletedQty', title: 'Deleted Qty', width: 100 },
  { key: 'balancedQty', title: 'Balanced Qty', width: 110 },
  { key: 'transhipment', title: 'Transhipment', width: 110 },
];

const NO_WIDTH = 40;

/* ---------- API ---------- */

// Same endpoint and response shape as the client GrnDetailsScreen
export type GrnDetailsParams = {
  grnId: number;
  preGrnNo: string;
  customerId?: number;
};

type ApiHeader = {
  CUSTOMER_NAME?: string | null;
  PRE_GRN_NO?: string | number | null;
  GRN_DATE?: string | null;
  GATEPASS_NO?: string | number | null;
  ADDRESS?: string | null;
  VEHICLE_NO?: string | null;
  BILL_MAKING?: string | null;
};

type ApiItem = {
  LOT_NO?: number | null;
  ITEM_NAME?: string | null;
  ITEM_MARKS?: string | null;
  VAKAL_NO?: string | null;
  BATCH_NO?: string | null;
  EXPIRY_DATE?: string | null;
  LOCATION?: string | null;
  SCHEME?: string | null;
  QUANTITY?: number | null;
  RECEIVED_QTY?: number | null;
  DELETED_QTY?: number | null;
  BALANCE_QTY?: number | null;
  IS_TRANSSHIPMENT?: string | null;
};

type ApiResponse = { header?: ApiHeader; details?: ApiItem[] };

const text = (v: string | number | null | undefined, fallback = '-') =>
  v === null || v === undefined || v === '' ? fallback : String(v).trim();

const num = (v: number | null | undefined) =>
  v === null || v === undefined ? null : Number(v);

const yesNo = (
  v: string | null | undefined,
  fallback: 'YES' | 'NO',
): 'YES' | 'NO' => {
  if (!v) return fallback;
  return ['YES', 'Y'].includes(v.trim().toUpperCase()) ? 'YES' : 'NO';
};

// 2026-12-22T00:00:00 -> 22/12/2026, other formats are left as they are
const dateText = (v: string | null | undefined, fallback = '-') =>
  text(v, fallback).replace(/^(\d{4})-(\d{2})-(\d{2}).*$/, '$3/$2/$1');

const mapItem = (r: ApiItem): GrnItem => ({
  lotNo: text(r.LOT_NO),
  item: text(r.ITEM_NAME),
  itemMarks: text(r.ITEM_MARKS),
  vakalNo: text(r.VAKAL_NO),
  batchNo: text(r.BATCH_NO),
  expiryDate: dateText(r.EXPIRY_DATE),
  location: text(r.LOCATION),
  scheme: text(r.SCHEME),
  quantity: num(r.QUANTITY),
  receivedQty: num(r.RECEIVED_QTY),
  deletedQty: num(r.DELETED_QTY),
  balancedQty: num(r.BALANCE_QTY),
  transhipment: yesNo(r.IS_TRANSSHIPMENT, 'NO'),
});

// Header values the API does not send are kept from the list row
const mapDetails = (json: ApiResponse, base: GrnDetails): GrnDetails => {
  const h = json.header ?? {};
  return {
    partyName: text(h.CUSTOMER_NAME, base.partyName),
    date: dateText(h.GRN_DATE, base.date),
    address: text(h.ADDRESS, base.address),
    preGrnNo: text(h.PRE_GRN_NO, base.preGrnNo),
    gatePassNo: text(h.GATEPASS_NO, base.gatePassNo),
    vehicleNo: text(h.VEHICLE_NO, base.vehicleNo),
    billMaking: yesNo(h.BILL_MAKING, base.billMaking),
    // the API can send a total row without LOT_NO: leave it out
    items: (json.details ?? []).filter(r => r.LOT_NO).map(mapItem),
  };
};

// TODO: once the backend confirms which number the API expects, keep only that one
const fetchDetails = async (
  { grnId, preGrnNo, customerId }: GrnDetailsParams,
  signal: AbortSignal,
): Promise<ApiResponse> => {
  const headers = await getAuthHeaders();
  const query = customerId ? `?customerId=${customerId}` : '';

  for (const grnNo of [String(grnId), preGrnNo]) {
    const url = `${API_ENDPOINTS.GET_GRN_DETAILS}/${grnNo}${query}`;
    try {
      const { data } = await axios.get<ApiResponse>(url, { headers, signal });
      // never show a different GRN: the Pre GRN number must match the row
      const found = String(data?.header?.PRE_GRN_NO ?? '').trim();
      console.log('GRN details', url, 'returned Pre GRN', found || 'none');
      if (found === preGrnNo) return data;
    } catch (e) {
      if (!axios.isAxiosError(e) || e.response?.status !== 404) throw e;
      console.log('GRN details 404', url, JSON.stringify(e.response.data));
    }
  }
  throw new Error(`Details not found for Pre GRN ${preGrnNo}`);
};

const Field: React.FC<{ label: string; value: string }> = ({
  label,
  value,
}) => (
  <View style={styles.field}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <Text style={styles.fieldValue}>{value || '-'}</Text>
  </View>
);

const Cell: React.FC<{ width: number; text: string; bold?: boolean }> = ({
  width,
  text,
  bold,
}) => (
  <View style={[styles.cell, { width }]}>
    <Text style={[styles.cellText, bold && styles.bold]}>{text}</Text>
  </View>
);

const SupervisorGrnDetailsScreen: React.FC<{
  details: GrnDetails; // shown until the API responds
  params?: GrnDetailsParams; // pass to load from the API
  onBack: () => void;
}> = ({ details: initial, params, onBack }) => {
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, LAYOUT.MAX_CONTENT_WIDTH);
  const twoColumns = contentWidth >= 600;

  const [fetched, setFetched] = useState<GrnDetails | null>(null);
  const [loading, setLoading] = useState(params !== undefined);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0); // bumped by Retry

  const details = fetched ?? initial;
  const { grnId, preGrnNo, customerId } = params ?? {};

  // `initial` is a new object on every parent render, so it is deliberately
  // left out of the dependencies to avoid refetching in a loop
  const load = useCallback(
    async (signal: AbortSignal) => {
      if (grnId === undefined || preGrnNo === undefined) return;
      setLoading(true);
      setError(null);
      try {
        const data = await fetchDetails(
          { grnId, preGrnNo, customerId },
          signal,
        );
        if (!signal.aborted) setFetched(mapDetails(data, initial));
      } catch (e: any) {
        if (!signal.aborted) {
          setError(e?.message || 'Unable to load GRN details');
        }
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [grnId, preGrnNo, customerId],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load, attempt]);

  const sum = (
    key: 'quantity' | 'receivedQty' | 'deletedQty' | 'balancedQty',
  ) =>
    details.items.some(i => i[key] !== null)
      ? String(details.items.reduce((total, i) => total + (i[key] ?? 0), 0))
      : '-';

  const totalFor = (key: keyof GrnItem) => {
    if (key === 'scheme') return 'Total';
    if (
      key === 'quantity' ||
      key === 'receivedQty' ||
      key === 'deletedQty' ||
      key === 'balancedQty'
    ) {
      return sum(key);
    }
    return '';
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          hitSlop={16}
          style={styles.back}
          accessibilityLabel="Back"
        >
          <MaterialIcons name="arrow-back" size={24} color={COLORS.text} />
        </Pressable>
        <Text style={styles.title}>GRN Details</Text>
        <View style={styles.back} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.content, { width: contentWidth }]}>
          {/* ---------- Header details ---------- */}
          <View style={styles.card}>
            <Text style={styles.section}>GRN HEADER DETAILS</Text>
            <View style={twoColumns && styles.columns}>
              <View style={twoColumns && styles.column}>
                <Field label="PARTY'S NAME" value={details.partyName} />
                <Field label="DATE" value={details.date} />
                <Field label="ADDRESS" value={details.address} />
              </View>
              <View style={twoColumns && styles.column}>
                <Field label="PRE GRN NO." value={details.preGrnNo} />
                <Field label="GATE PASS NO." value={details.gatePassNo} />
                <Field label="VEHICLE NO." value={details.vehicleNo} />
                <Field label="BILL MAKING" value={details.billMaking} />
              </View>
            </View>
          </View>

          {/* ---------- Item details ---------- */}
          <View style={styles.card}>
            <Text style={styles.section}>GRN DETAILS</Text>
            {loading ? (
              <View style={styles.stateBox}>
                <ActivityIndicator color={COLORS.blue} />
              </View>
            ) : error ? (
              <View style={styles.stateBox}>
                <Text style={styles.stateText}>{error}</Text>
                <Pressable
                  style={styles.retryBtn}
                  onPress={() => setAttempt(n => n + 1)}
                >
                  <Text style={styles.retryText}>Retry</Text>
                </Pressable>
              </View>
            ) : details.items.length === 0 ? (
              <View style={styles.stateBox}>
                <Text style={styles.stateText}>No items found.</Text>
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator>
                <View>
                  <View style={styles.headRow}>
                    <Cell bold width={NO_WIDTH} text="#" />
                    {COLUMNS.map(c => (
                      <Cell bold key={c.key} width={c.width} text={c.title} />
                    ))}
                  </View>

                  {details.items.map((row, index) => (
                    <View key={index} style={styles.row}>
                      <Cell width={NO_WIDTH} text={String(index + 1)} />
                      {COLUMNS.map(c => (
                        <Cell
                          key={c.key}
                          width={c.width}
                          text={String(row[c.key] ?? '-')}
                        />
                      ))}
                    </View>
                  ))}

                  <View style={[styles.row, styles.totalRow]}>
                    <Cell width={NO_WIDTH} text="" />
                    {COLUMNS.map(c => (
                      <Cell
                        bold
                        key={c.key}
                        width={c.width}
                        text={totalFor(c.key)}
                      />
                    ))}
                  </View>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  back: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  scrollContent: { alignItems: 'center', paddingBottom: 24 },
  content: { paddingHorizontal: LAYOUT.H_PADDING, paddingTop: 14 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: LAYOUT.RADIUS,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: LAYOUT.GAP,
  },
  section: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.orange,
    marginBottom: 6,
  },
  columns: { flexDirection: 'row' },
  column: { flex: 1, paddingRight: 12 },
  field: { marginTop: 12 },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  fieldValue: { fontSize: 13, color: COLORS.text, marginTop: 4 },

  headRow: {
    flexDirection: 'row',
    borderBottomWidth: 2,
    borderBottomColor: COLORS.border,
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  totalRow: { backgroundColor: COLORS.bg },
  cell: { paddingHorizontal: 8, paddingVertical: 12 },
  cellText: { fontSize: 12, color: COLORS.text },
  bold: { fontWeight: '700' },

  stateBox: { paddingVertical: 28, alignItems: 'center' },
  stateText: { color: COLORS.muted, fontSize: 13, marginBottom: 12 },
  retryBtn: {
    height: 38,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: '#1a5fb4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});

export default SupervisorGrnDetailsScreen;
