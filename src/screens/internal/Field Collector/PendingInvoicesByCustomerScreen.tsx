// import React, {
//   useCallback,
//   useEffect,
//   useMemo,
//   useRef,
//   useState,
// } from 'react';
// import {
//   ActivityIndicator,
//   FlatList,
//   Modal,
//   Pressable,
//   ScrollView,
//   StatusBar,
//   StyleSheet,
//   Text,
//   TextInput,
//   useWindowDimensions,
//   View,
// } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
// import axios from 'axios';
// import { COLORS, LAYOUT } from '../../../type/Theme';
// import ScreenHeader from '../../../components/Internal/ScreenHeader';
// import { API_ENDPOINTS, DEFAULT_HEADERS } from '../../../config/api.config';
// import { getSecureItem } from '../../../utils/secureStorage';

// const { ALL_CUSTOMERS, INVOICE_REPORT } = API_ENDPOINTS;

// const PAGE_SIZE = 10;
// const REQUEST_TIMEOUT = 120000;
// // Server-side filter. If the API rejects 'DUE', change to 'ALL' (client filter still applies).
// const PENDING_STATUS = 'DUE';

// // The date fields were removed from the UI, but the API still expects a range.
// // We always send "very old date" -> today so every pending invoice is returned.
// // Change FROM_DATE_STR if your server limits how far back a range can go.
// const FROM_DATE_STR = '01/01/2000';

// // TODO: confirm these field names against the allCustomers response.
// const CUSTOMER_ID_KEYS = [
//   'customerCode',
//   'customerId',
//   'custCode',
//   'id',
//   'code',
// ];
// const CUSTOMER_NAME_KEYS = [
//   'customerName',
//   'custName',
//   'name',
//   'CUSTOMER_NAME',
// ];

// // Same token the internal login saved (saveInternalSession -> 'userToken').
// const authHeaders = async () => {
//   const token = await getSecureItem('userToken');
//   return {
//     ...DEFAULT_HEADERS,
//     Authorization: token ? `Bearer ${token}` : '',
//   };
// };

// const errMsg = (e: any) =>
//   e?.response?.status
//     ? `HTTP ${e.response.status}${
//         typeof e.response.data?.message === 'string'
//           ? ` – ${e.response.data.message}`
//           : ''
//       }`
//     : e?.message ?? String(e);

// /* -------------------------------------------------------------------------- */
// /*  Types & helpers                                                           */
// /* -------------------------------------------------------------------------- */

// type Customer = { id: string; name: string };
// type Row = Record<string, any>;

// const ALL: Customer = { id: '', name: 'All Customers' };

// const pick = (obj: Row, keys: string[]): string => {
//   for (const k of keys) {
//     if (obj?.[k] !== undefined && obj[k] !== null && obj[k] !== '') {
//       return String(obj[k]);
//     }
//   }
//   return '';
// };

// const extractList = (json: any): Row[] => {
//   if (Array.isArray(json)) return json;
//   if (json && typeof json === 'object') {
//     for (const k of [
//       'data',
//       'result',
//       'results',
//       'rows',
//       'customers',
//       'invoices',
//       'items',
//     ]) {
//       if (Array.isArray(json[k])) return json[k];
//     }
//   }
//   return [];
// };

// // Report shape: { headers: [...], reportData: [[...], ...] } -> array of objects
// const parseReport = (data: any): Row[] => {
//   const headers = data?.headers;
//   const body = data?.reportData;
//   if (Array.isArray(headers) && Array.isArray(body)) {
//     return body.map((r: any) =>
//       Array.isArray(r)
//         ? headers.reduce((acc: Row, h: string, i: number) => {
//             acc[h] = r[i];
//             return acc;
//           }, {})
//         : r,
//     );
//   }
//   return extractList(data);
// };

// const toNum = (v: any): number => {
//   const n = parseFloat(String(v ?? '').replace(/,/g, ''));
//   return isNaN(n) ? 0 : n;
// };

// // Pending / DUE = outstanding amount is not 0
// const isPending = (r: Row): boolean => {
//   const amtKey = Object.keys(r).find(k => /outstanding/i.test(k));
//   if (amtKey) return Math.abs(toNum(r[amtKey])) > 0.005;
//   const stKey = Object.keys(r).find(k => /payment.?status/i.test(k));
//   return stKey ? String(r[stKey]).toUpperCase() === 'DUE' : true;
// };

// // ₹1,50,000.00 (Indian grouping, no Intl dependency)
// const fmtINR = (v: any): string => {
//   const n = parseFloat(String(v ?? '').replace(/,/g, ''));
//   if (isNaN(n)) return '-';
//   const [int, dec] = Math.abs(n).toFixed(2).split('.');
//   const grouped =
//     int.length > 3
//       ? `${int.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${int.slice(
//           -3,
//         )}`
//       : int;
//   return `${n < 0 ? '-' : ''}₹${grouped}.${dec}`;
// };

// const pad = (n: number) => String(n).padStart(2, '0');
// // API expects dd/MM/yyyy
// const fmt = (d: Date) =>
//   `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;

// /* ---- customer search: punctuation-friendly -------------------------------- */

// // Lower-case and drop every punctuation / space character, keeping letters+digits.
// // "A.B. Traders (India) - 1/2*" -> "abtradersindia12"
// const normalize = (s: string): string =>
//   s.toLowerCase().replace(/[^a-z0-9]/g, '');

// // A customer matches when EITHER
// //  1. the typed text appears literally in the name (so typing ".", "*", "-", "/",
// //     "(", ")", "&", "," ... or "a.b" or "(india)" works exactly as typed), OR
// //  2. the typed text matches ignoring punctuation and spaces
// //     (so "ab traders" or "ab-traders" still finds "A.B. Traders").
// const matchesCustomer = (name: string, query: string): boolean => {
//   const q = query.trim().toLowerCase();
//   if (!q) return true;
//   if (name.toLowerCase().includes(q)) return true;
//   const nq = normalize(q);
//   // Query is only punctuation -> literal check above is the only valid test.
//   if (!nq) return false;
//   return normalize(name).includes(nq);
// };

// // 1 … 4 5 6 … 577
// const pageList = (cur: number, total: number): (number | '…')[] => {
//   const set = new Set<number>([1, total, cur - 1, cur, cur + 1]);
//   const nums = [...set].filter(n => n >= 1 && n <= total).sort((a, b) => a - b);
//   const out: (number | '…')[] = [];
//   nums.forEach((n, i) => {
//     if (i > 0 && n - nums[i - 1] > 1) out.push('…');
//     out.push(n);
//   });
//   return out;
// };

// /* ---- table columns (matched against the report headers) ------------------ */
// type ColKind = 'text' | 'moneyBold' | 'outstanding' | 'status';
// type Col = {
//   id: string;
//   title: string;
//   width: number; // computed from content at render time
//   match: RegExp;
//   kind: ColKind;
// };

// const COLS: Omit<Col, 'width'>[] = [
//   { id: 'bill', title: 'BILL NO', match: /bill/i, kind: 'text' },
//   { id: 'date', title: 'DATE', match: /date/i, kind: 'text' },
//   {
//     id: 'total',
//     title: 'TOTAL AMOUNT',
//     match: /total invoice amount|total amount/i,
//     kind: 'moneyBold',
//   },
//   {
//     id: 'out',
//     title: 'OUTSTANDING',
//     match: /outstanding/i,
//     kind: 'outstanding',
//   },
//   { id: 'status', title: 'STATUS', match: /status/i, kind: 'status' },
// ];

// /* ---- content-based column sizing ----------------------------------------- */

// // The text a cell will actually display (used for measuring and rendering).
// const cellText = (kind: ColKind, v: any): string => {
//   switch (kind) {
//     case 'moneyBold':
//     case 'outstanding':
//       return fmtINR(v);
//     case 'status':
//       return String(v ?? '').toUpperCase();
//     default:
//       return v === null || v === undefined || v === '' ? '-' : String(v);
//   }
// };

// // Approximate px per character at the font sizes used in the table.
// const CHAR_W: Record<ColKind, number> = {
//   text: 8,
//   moneyBold: 7.8,
//   outstanding: 7.8,
//   status: 7.8,
// };
// // Cell padding (10 + 10) plus pill/badge padding (8 + 8) plus a little spare.
// const CELL_PAD: Record<ColKind, number> = {
//   text: 24,
//   moneyBold: 24,
//   outstanding: 24,
//   status: 40,
// };
// const HEADER_CHAR_W = 8.4; // 11px bold + 0.6 letter spacing
// const MAX_TEXT_W = 280; // wider text wraps onto a second line

// /* -------------------------------------------------------------------------- */
// /*  Screen                                                                    */
// /* -------------------------------------------------------------------------- */

// const PendingInvoicesByCustomerScreen: React.FC = () => {
//   const { width } = useWindowDimensions();
//   const contentWidth = Math.min(width, LAYOUT.MAX_CONTENT_WIDTH);

//   const [customers, setCustomers] = useState<Customer[]>([ALL]);
//   const [customer, setCustomer] = useState<Customer>(ALL);
//   const [customersLoading, setCustomersLoading] = useState(false);
//   const [dropdownOpen, setDropdownOpen] = useState(false);
//   const [customerQuery, setCustomerQuery] = useState('');

//   const [rows, setRows] = useState<Row[]>([]);
//   const [page, setPage] = useState(1);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState<string | null>(null);
//   const [searched, setSearched] = useState(false);

//   // Ignores responses from superseded requests.
//   const requestId = useRef(0);

//   /* ---------------------------- load customers ---------------------------- */
//   useEffect(() => {
//     let cancelled = false;
//     (async () => {
//       setCustomersLoading(true);
//       try {
//         const res = await axios.get(ALL_CUSTOMERS, {
//           headers: await authHeaders(),
//           timeout: REQUEST_TIMEOUT,
//         });
//         const list = extractList(res.data);
//         const seen = new Set<string>();
//         const mapped: Customer[] = [];
//         list.forEach(c => {
//           const name = pick(c, CUSTOMER_NAME_KEYS).trim();
//           if (!name || seen.has(name.toLowerCase())) return;
//           seen.add(name.toLowerCase());
//           mapped.push({ id: pick(c, CUSTOMER_ID_KEYS), name });
//         });
//         if (!cancelled) setCustomers([ALL, ...mapped]);
//       } catch (e: any) {
//         if (!cancelled)
//           setError(`Could not load customers: ${errMsg(e)}\n${ALL_CUSTOMERS}`);
//       } finally {
//         if (!cancelled) setCustomersLoading(false);
//       }
//     })();
//     return () => {
//       cancelled = true;
//     };
//   }, []);

//   const filteredCustomers = useMemo(
//     () => customers.filter(c => matchesCustomer(c.name, customerQuery)),
//     [customers, customerQuery],
//   );

//   /* ------------------------------- search -------------------------------- */
//   const onSearch = useCallback(async () => {
//     const myId = ++requestId.current;
//     setError(null);
//     setLoading(true);
//     setSearched(true);
//     setPage(1);
//     try {
//       const body: Row = {
//         fromDate: FROM_DATE_STR,
//         toDate: fmt(new Date()),
//         paymentStatus: PENDING_STATUS,
//       };
//       // "All Customers" -> customerName omitted, so every customer is returned.
//       // Individual customer -> filter by that customer's name.
//       if (customer !== ALL) body.customerName = customer.name;

//       const res = await axios.post(INVOICE_REPORT, body, {
//         headers: await authHeaders(),
//         timeout: REQUEST_TIMEOUT,
//       });
//       if (myId !== requestId.current) return;

//       if (res.data?.success === false) {
//         setRows([]);
//         setError(res.data?.message || 'Server could not generate the report.');
//         return;
//       }
//       setRows(parseReport(res.data).filter(isPending));
//     } catch (e: any) {
//       if (myId !== requestId.current) return;
//       setRows([]);
//       setError(`Search failed: ${errMsg(e)}\n${INVOICE_REPORT}`);
//     } finally {
//       if (myId === requestId.current) setLoading(false);
//     }
//   }, [customer]);

//   /* -------------------------------- table --------------------------------- */
//   const available = contentWidth - LAYOUT.H_PADDING * 2 - 2; // card width
//   const srWidth = Math.max(48, String(rows.length).length * 9 + 28);

//   const cols = useMemo(() => {
//     const keys = rows.length ? Object.keys(rows[0]) : [];

//     const base = COLS.map(c => ({ ...c, key: keys.find(k => c.match.test(k)) }))
//       .filter(c => c.key)
//       .map(c => {
//         const key = c.key as string;
//         let longest = 0;
//         rows.forEach(r => {
//           const len = cellText(c.kind, r[key]).length;
//           if (len > longest) longest = len;
//         });
//         const headerW = c.title.length * HEADER_CHAR_W + 24;
//         let width = Math.ceil(
//           Math.max(headerW, longest * CHAR_W[c.kind] + CELL_PAD[c.kind]),
//         );
//         if (c.kind === 'text') width = Math.min(width, MAX_TEXT_W);
//         return { ...c, key, width } as Col & { key: string };
//       });

//     // Narrower than the card -> share the spare space so the table fills it.
//     const used = srWidth + base.reduce((s, c) => s + c.width, 0);
//     if (base.length && used < available) {
//       const extra = (available - used) / base.length;
//       return base.map(c => ({ ...c, width: Math.floor(c.width + extra) }));
//     }
//     return base;
//   }, [rows, available, srWidth]);

//   const tableWidth = srWidth + cols.reduce((s, c) => s + c.width, 0);

//   const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
//   const start = (page - 1) * PAGE_SIZE;
//   const pageRows = rows.slice(start, start + PAGE_SIZE);

//   const totalOutstanding = useMemo(() => {
//     const k = rows.length
//       ? Object.keys(rows[0]).find(x => /outstanding/i.test(x))
//       : undefined;
//     return k ? rows.reduce((s, r) => s + toNum(r[k]), 0) : 0;
//   }, [rows]);

//   const renderCell = (c: Col & { key: string }, r: Row) => {
//     const v = r[c.key];
//     switch (c.kind) {
//       case 'moneyBold':
//         return <Text style={[styles.tdMoney, styles.bold]}>{fmtINR(v)}</Text>;
//       case 'outstanding':
//         return (
//           <Text
//             style={[
//               styles.tdMoney,
//               styles.bold,
//               { color: Math.abs(toNum(v)) > 0 ? '#ef6c00' : COLORS.muted },
//             ]}
//           >
//             {fmtINR(v)}
//           </Text>
//         );
//       case 'status': {
//         const paid = String(v).toUpperCase() === 'PAID';
//         return (
//           <View
//             style={[styles.badge, paid ? styles.badgePaid : styles.badgeDue]}
//           >
//             <Text
//               style={[
//                 styles.badgeText,
//                 { color: paid ? '#2e7d32' : '#b3261e' },
//               ]}
//             >
//               {String(v ?? '').toUpperCase()}
//             </Text>
//           </View>
//         );
//       }
//       default:
//         return (
//           <Text style={styles.tdText} numberOfLines={2}>
//             {cellText('text', v)}
//           </Text>
//         );
//     }
//   };

//   const renderTable = () => {
//     if (loading) {
//       return <ActivityIndicator style={styles.center} color={COLORS.blue} />;
//     }
//     if (!searched) {
//       return <Text style={styles.hint}>Choose a customer and tap Search.</Text>;
//     }
//     if (rows.length === 0) {
//       return <Text style={styles.hint}>No pending invoices found.</Text>;
//     }
//     return (
//       <View style={styles.tableCard}>
//         <View style={styles.summaryRow}>
//           <Text style={styles.count}>
//             Showing {start + 1}–{Math.min(start + PAGE_SIZE, rows.length)} of{' '}
//             {rows.length} invoices
//           </Text>
//           <Text style={styles.outTotal}>Due: {fmtINR(totalOutstanding)}</Text>
//         </View>

//         <ScrollView horizontal showsHorizontalScrollIndicator>
//           <View style={{ width: tableWidth }}>
//             {/* header */}
//             <View style={[styles.tr, styles.thRow]}>
//               <Text style={[styles.th, { width: srWidth }]}>SR NO</Text>
//               {cols.map(c => (
//                 <Text key={c.id} style={[styles.th, { width: c.width }]}>
//                   {c.title}
//                 </Text>
//               ))}
//             </View>

//             {/* rows */}
//             {pageRows.map((r, i) => (
//               <View
//                 key={start + i}
//                 style={[styles.tr, i % 2 === 1 && styles.trAlt]}
//               >
//                 <Text style={[styles.td, { width: srWidth }]}>
//                   {start + i + 1}
//                 </Text>
//                 {cols.map(c => (
//                   <View key={c.id} style={[styles.cell, { width: c.width }]}>
//                     {renderCell(c, r)}
//                   </View>
//                 ))}
//               </View>
//             ))}
//           </View>
//         </ScrollView>

//         {/* pagination */}
//         <View style={styles.pager}>
//           <Pressable
//             style={[styles.pageBtn, page === 1 && styles.pageBtnOff]}
//             disabled={page === 1}
//             onPress={() => setPage(p => Math.max(1, p - 1))}
//           >
//             <MaterialIcons name="chevron-left" size={18} color={COLORS.text} />
//             <Text style={styles.pageBtnText}>Prev</Text>
//           </Pressable>

//           <View style={styles.pageNums}>
//             {pageList(page, totalPages).map((p, i) =>
//               p === '…' ? (
//                 <Text key={`e${i}`} style={styles.ellipsis}>
//                   …
//                 </Text>
//               ) : (
//                 <Pressable
//                   key={p}
//                   onPress={() => setPage(p)}
//                   style={[styles.pageNum, p === page && styles.pageNumActive]}
//                 >
//                   <Text
//                     style={[
//                       styles.pageNumText,
//                       p === page && styles.pageNumTextActive,
//                     ]}
//                   >
//                     {p}
//                   </Text>
//                 </Pressable>
//               ),
//             )}
//           </View>

//           <Pressable
//             style={[styles.pageBtn, page === totalPages && styles.pageBtnOff]}
//             disabled={page === totalPages}
//             onPress={() => setPage(p => Math.min(totalPages, p + 1))}
//           >
//             <Text style={styles.pageBtnText}>Next</Text>
//             <MaterialIcons name="chevron-right" size={18} color={COLORS.text} />
//           </Pressable>
//         </View>
//       </View>
//     );
//   };

//   /* -------------------------------- render -------------------------------- */
//   return (
//     <SafeAreaView style={styles.safe} edges={['top']}>
//       <StatusBar
//         barStyle="dark-content"
//         backgroundColor={COLORS.bg}
//         translucent={false}
//       />
//       <ScreenHeader title="Pending Invoices" />

//       <ScrollView
//         style={styles.scroll}
//         contentContainerStyle={styles.scrollContent}
//         keyboardShouldPersistTaps="handled"
//       >
//         <View style={[styles.content, { width: contentWidth }]}>
//           {/* Filters */}
//           <View style={styles.filterCard}>
//             <Text style={styles.label}>Customer</Text>
//             <Pressable
//               style={styles.input}
//               onPress={() => setDropdownOpen(true)}
//             >
//               <Text style={styles.inputText} numberOfLines={1}>
//                 {customer.name}
//               </Text>
//               {customersLoading ? (
//                 <ActivityIndicator size="small" color={COLORS.muted} />
//               ) : (
//                 <MaterialIcons
//                   name="arrow-drop-down"
//                   size={24}
//                   color={COLORS.muted}
//                 />
//               )}
//             </Pressable>

//             <Pressable
//               style={({ pressed }) => [
//                 styles.searchBtn,
//                 pressed && { opacity: 0.8 },
//               ]}
//               onPress={onSearch}
//               disabled={loading}
//               accessibilityRole="button"
//               accessibilityLabel="Search"
//             >
//               <MaterialIcons name="search" size={20} color="#fff" />
//               <Text style={styles.searchText}>Search</Text>
//             </Pressable>
//           </View>

//           {error ? <Text style={styles.error}>{error}</Text> : null}

//           {renderTable()}
//         </View>
//       </ScrollView>

//       {/* Customer dropdown */}
//       <Modal
//         visible={dropdownOpen}
//         transparent
//         animationType="fade"
//         onRequestClose={() => setDropdownOpen(false)}
//       >
//         <Pressable
//           style={styles.backdrop}
//           onPress={() => setDropdownOpen(false)}
//         >
//           <Pressable style={styles.sheet} onPress={() => {}}>
//             <TextInput
//               style={styles.searchInput}
//               placeholder="Search customer"
//               placeholderTextColor={COLORS.muted}
//               value={customerQuery}
//               onChangeText={setCustomerQuery}
//               autoCorrect={false}
//               autoCapitalize="none"
//               spellCheck={false}
//               autoComplete="off"
//               keyboardType="default"
//             />
//             <FlatList
//               data={filteredCustomers}
//               keyExtractor={(c, i) => `${c.id}-${i}`}
//               keyboardShouldPersistTaps="handled"
//               ListEmptyComponent={
//                 <Text style={styles.hint}>No customers found.</Text>
//               }
//               renderItem={({ item }) => (
//                 <Pressable
//                   style={styles.option}
//                   onPress={() => {
//                     setCustomer(item);
//                     setCustomerQuery('');
//                     setDropdownOpen(false);
//                   }}
//                 >
//                   <Text
//                     style={[
//                       styles.optionText,
//                       item === customer && styles.optionActive,
//                     ]}
//                     numberOfLines={2}
//                   >
//                     {item.name}
//                   </Text>
//                 </Pressable>
//               )}
//             />
//           </Pressable>
//         </Pressable>
//       </Modal>
//     </SafeAreaView>
//   );
// };

// const styles = StyleSheet.create({
//   safe: { flex: 1, backgroundColor: COLORS.bg },
//   scroll: { flex: 1, backgroundColor: COLORS.bg },
//   scrollContent: { alignItems: 'center', paddingBottom: 24 },
//   content: { paddingHorizontal: LAYOUT.H_PADDING, paddingTop: 18 },

//   filterCard: {
//     backgroundColor: COLORS.surface,
//     borderRadius: LAYOUT.RADIUS,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     padding: 14,
//     marginBottom: LAYOUT.GAP,
//   },
//   label: {
//     fontSize: 12,
//     fontWeight: '700',
//     color: COLORS.text,
//     marginBottom: 6,
//     marginTop: 8,
//   },
//   input: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 8,
//     paddingHorizontal: 10,
//     height: 44,
//     backgroundColor: COLORS.bg,
//   },
//   inputText: { flex: 1, fontSize: 14, color: COLORS.text },
//   searchBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     backgroundColor: COLORS.blue,
//     borderRadius: 8,
//     height: 46,
//     marginTop: 16,
//   },
//   searchText: { color: '#fff', fontSize: 15, fontWeight: '700', marginLeft: 6 },

//   error: { color: '#C62828', fontSize: 13, marginBottom: 10 },
//   hint: {
//     textAlign: 'center',
//     color: COLORS.muted,
//     fontSize: 13,
//     paddingVertical: 24,
//   },
//   center: { paddingVertical: 32 },

//   /* table */
//   tableCard: {
//     backgroundColor: COLORS.surface,
//     borderRadius: LAYOUT.RADIUS,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     overflow: 'hidden',
//   },
//   summaryRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     paddingHorizontal: 12,
//     paddingVertical: 10,
//   },
//   count: { fontSize: 12, color: COLORS.muted },
//   outTotal: { fontSize: 12, fontWeight: '700', color: '#ef6c00' },
//   tr: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     minHeight: 52,
//     paddingVertical: 6,
//     borderBottomWidth: StyleSheet.hairlineWidth,
//     borderBottomColor: COLORS.border,
//   },
//   trAlt: { backgroundColor: '#fafbfd' },
//   thRow: { backgroundColor: '#f7f9fc', minHeight: 40 },
//   th: {
//     fontSize: 11,
//     fontWeight: '700',
//     letterSpacing: 0.6,
//     color: COLORS.muted,
//     paddingHorizontal: 10,
//   },
//   td: { fontSize: 12, color: COLORS.text, paddingHorizontal: 10 },
//   tdText: { fontSize: 12, color: COLORS.text }, // inside padded cells
//   cell: { paddingHorizontal: 10, justifyContent: 'center' },
//   tdMoney: { fontSize: 12, color: COLORS.text },
//   bold: { fontWeight: '700' },
//   badge: {
//     alignSelf: 'flex-start',
//     borderRadius: 10,
//     paddingHorizontal: 8,
//     paddingVertical: 3,
//   },
//   badgeDue: { backgroundColor: '#fdecea' },
//   badgePaid: { backgroundColor: '#e6f4ea' },
//   badgeText: { fontSize: 11, fontWeight: '700' },

//   /* pagination */
//   pager: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     paddingHorizontal: 8,
//     paddingVertical: 10,
//   },
//   pageBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 8,
//     paddingHorizontal: 6,
//     height: 34,
//   },
//   pageBtnOff: { opacity: 0.4 },
//   pageBtnText: { fontSize: 12, color: COLORS.text, fontWeight: '600' },
//   pageNums: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
//   pageNum: {
//     minWidth: 30,
//     height: 30,
//     borderRadius: 8,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginHorizontal: 2,
//   },
//   pageNumActive: { backgroundColor: '#ef6c00', borderColor: '#ef6c00' },
//   pageNumText: { fontSize: 12, color: COLORS.text },
//   pageNumTextActive: { color: '#fff', fontWeight: '700' },
//   ellipsis: { color: COLORS.muted, marginHorizontal: 3 },

//   /* modals */
//   backdrop: {
//     flex: 1,
//     backgroundColor: 'rgba(0,0,0,0.4)',
//     justifyContent: 'center',
//     padding: 20,
//   },
//   sheet: {
//     backgroundColor: COLORS.surface,
//     borderRadius: LAYOUT.RADIUS,
//     maxHeight: '70%',
//     padding: 12,
//   },
//   searchInput: {
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 8,
//     paddingHorizontal: 10,
//     height: 42,
//     marginBottom: 8,
//     color: COLORS.text,
//   },
//   option: {
//     paddingVertical: 12,
//     paddingHorizontal: 6,
//     borderBottomWidth: StyleSheet.hairlineWidth,
//     borderBottomColor: COLORS.border,
//   },
//   optionText: { fontSize: 14, color: COLORS.text },
//   optionActive: { fontWeight: '700', color: COLORS.blue },
// });

// export default PendingInvoicesByCustomerScreen;

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import axios from 'axios';
import { COLORS, LAYOUT } from '../../../type/Theme';
import ScreenHeader from '../../../components/Internal/ScreenHeader';
import { API_ENDPOINTS, DEFAULT_HEADERS } from '../../../config/api.config';
import { getSecureItem } from '../../../utils/secureStorage';
import InvoicePdfViewer from './InvoicePdfViewer';

const { ALL_CUSTOMERS, INVOICE_REPORT, INVOICE_PDF } = API_ENDPOINTS;

const PAGE_SIZE = 10;
const REQUEST_TIMEOUT = 120000;
// Server-side filter. If the API rejects 'DUE', change to 'ALL' (client filter still applies).
const PENDING_STATUS = 'DUE';
// Used when a bill no is typed, so paid invoices are found too.
// If the API rejects 'ALL', try ''.
const ANY_STATUS = 'ALL';

// The date fields were removed from the UI, but the API still expects a range.
// We always send "very old date" -> today so every invoice is returned.
const FROM_DATE_STR = '01/01/2000';

// TODO: confirm these field names against the allCustomers response.
const CUSTOMER_ID_KEYS = [
  'customerCode',
  'customerId',
  'custCode',
  'id',
  'code',
];
const CUSTOMER_NAME_KEYS = [
  'customerName',
  'custName',
  'name',
  'CUSTOMER_NAME',
];

// Same token the internal login saved (saveInternalSession -> 'userToken').
const authHeaders = async () => {
  const token = await getSecureItem('userToken');
  return {
    ...DEFAULT_HEADERS,
    Authorization: token ? `Bearer ${token}` : '',
  };
};

const errMsg = (e: any) =>
  e?.response?.status
    ? `HTTP ${e.response.status}${
        typeof e.response.data?.message === 'string'
          ? ` – ${e.response.data.message}`
          : ''
      }`
    : e?.message ?? String(e);

/* -------------------------------------------------------------------------- */
/*  Types & helpers                                                           */
/* -------------------------------------------------------------------------- */

type Customer = { id: string; name: string };
type Row = Record<string, any>;

const ALL: Customer = { id: '', name: 'All Customers' };

const pick = (obj: Row, keys: string[]): string => {
  for (const k of keys) {
    if (obj?.[k] !== undefined && obj[k] !== null && obj[k] !== '') {
      return String(obj[k]);
    }
  }
  return '';
};

const extractList = (json: any): Row[] => {
  if (Array.isArray(json)) return json;
  if (json && typeof json === 'object') {
    for (const k of [
      'data',
      'result',
      'results',
      'rows',
      'customers',
      'invoices',
      'items',
    ]) {
      if (Array.isArray(json[k])) return json[k];
    }
  }
  return [];
};

// Report shape: { headers: [...], reportData: [[...], ...] } -> array of objects
const parseReport = (data: any): Row[] => {
  const headers = data?.headers;
  const body = data?.reportData;
  if (Array.isArray(headers) && Array.isArray(body)) {
    return body.map((r: any) =>
      Array.isArray(r)
        ? headers.reduce((acc: Row, h: string, i: number) => {
            acc[h] = r[i];
            return acc;
          }, {})
        : r,
    );
  }
  return extractList(data);
};

const toNum = (v: any): number => {
  const n = parseFloat(String(v ?? '').replace(/,/g, ''));
  return isNaN(n) ? 0 : n;
};

// Pending / DUE = outstanding amount is not 0
const isPending = (r: Row): boolean => {
  const amtKey = Object.keys(r).find(k => /outstanding/i.test(k));
  if (amtKey) return Math.abs(toNum(r[amtKey])) > 0.005;
  const stKey = Object.keys(r).find(k => /payment.?status/i.test(k));
  return stKey ? String(r[stKey]).toUpperCase() === 'DUE' : true;
};

// ₹1,50,000.00 (Indian grouping, no Intl dependency)
const fmtINR = (v: any): string => {
  const n = parseFloat(String(v ?? '').replace(/,/g, ''));
  if (isNaN(n)) return '-';
  const [int, dec] = Math.abs(n).toFixed(2).split('.');
  const grouped =
    int.length > 3
      ? `${int.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${int.slice(
          -3,
        )}`
      : int;
  return `${n < 0 ? '-' : ''}₹${grouped}.${dec}`;
};

const pad = (n: number) => String(n).padStart(2, '0');
// API expects dd/MM/yyyy
const fmt = (d: Date) =>
  `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;

/* ---- bill number column --------------------------------------------------- */

// Finds the "bill no / invoice no" key in a report row. Prefers a header that
// says no/number, then falls back to any "bill" header that is not a date/amount.
const billKeyOf = (r: Row | undefined): string | undefined => {
  if (!r) return undefined;
  const keys = Object.keys(r);
  return (
    keys.find(k => /(bill|invoice).?(no|num)/i.test(k)) ||
    keys.find(k => /bill/i.test(k) && !/date|amount|amt/i.test(k))
  );
};

/* ---- text search: punctuation-friendly ------------------------------------ */

// Lower-case and drop every punctuation / space character, keeping letters+digits.
// "A.B. Traders (India) - 1/2*" -> "abtradersindia12"
const normalize = (s: string): string =>
  s.toLowerCase().replace(/[^a-z0-9]/g, '');

// A customer matches when EITHER
//  1. the typed text appears literally in the name, OR
//  2. the typed text matches ignoring punctuation and spaces.
const matchesCustomer = (name: string, query: string): boolean => {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (name.toLowerCase().includes(q)) return true;
  const nq = normalize(q);
  if (!nq) return false;
  return normalize(name).includes(nq);
};

// 1 … 4 5 6 … 577
const pageList = (cur: number, total: number): (number | '…')[] => {
  const set = new Set<number>([1, total, cur - 1, cur, cur + 1]);
  const nums = [...set].filter(n => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: (number | '…')[] = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) out.push('…');
    out.push(n);
  });
  return out;
};

/* ---- table columns (matched against the report headers) ------------------ */
type ColKind = 'text' | 'moneyBold' | 'outstanding' | 'status' | 'pdf';
type Col = {
  id: string;
  title: string;
  width: number; // computed from content at render time
  match: RegExp;
  kind: ColKind;
};

const COLS: Omit<Col, 'width'>[] = [
  { id: 'bill', title: 'BILL NO', match: /bill/i, kind: 'text' },
  { id: 'date', title: 'DATE', match: /date/i, kind: 'text' },
  {
    id: 'total',
    title: 'TOTAL AMOUNT',
    match: /total invoice amount|total amount/i,
    kind: 'moneyBold',
  },
  {
    id: 'out',
    title: 'OUTSTANDING',
    match: /outstanding/i,
    kind: 'outstanding',
  },
  { id: 'status', title: 'STATUS', match: /status/i, kind: 'status' },
  // PDF button: reads the bill no from the same key as BILL NO.
  { id: 'pdf', title: 'VIEW', match: /bill/i, kind: 'pdf' },
];

/* ---- content-based column sizing ----------------------------------------- */

// The text a cell will actually display (used for measuring and rendering).
const cellText = (kind: ColKind, v: any): string => {
  switch (kind) {
    case 'moneyBold':
    case 'outstanding':
      return fmtINR(v);
    case 'status':
      return String(v ?? '').toUpperCase();
    case 'pdf':
      return 'PDF';
    default:
      return v === null || v === undefined || v === '' ? '-' : String(v);
  }
};

// Approximate px per character at the font sizes used in the table.
const CHAR_W: Record<ColKind, number> = {
  text: 8,
  moneyBold: 7.8,
  outstanding: 7.8,
  status: 7.8,
  pdf: 8,
};
// Cell padding (10 + 10) plus pill/badge padding (8 + 8) plus a little spare.
const CELL_PAD: Record<ColKind, number> = {
  text: 24,
  moneyBold: 24,
  outstanding: 24,
  status: 40,
  pdf: 40,
};
const HEADER_CHAR_W = 8.4; // 11px bold + 0.6 letter spacing
const MAX_TEXT_W = 280; // wider text wraps onto a second line

/* -------------------------------------------------------------------------- */
/*  Screen                                                                    */
/* -------------------------------------------------------------------------- */

const PendingInvoicesByCustomerScreen: React.FC = () => {
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, LAYOUT.MAX_CONTENT_WIDTH);

  const [customers, setCustomers] = useState<Customer[]>([ALL]);
  const [customer, setCustomer] = useState<Customer>(ALL);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [customerQuery, setCustomerQuery] = useState('');

  // Invoice / bill no typed by the user
  const [billNo, setBillNo] = useState('');

  const [rows, setRows] = useState<Row[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  // Which bill's PDF is currently downloading (shows a spinner on that row).
  // Which bill's PDF is currently downloading (shows a spinner on that row).
  // Bill whose PDF is open in the viewer (null = closed)
  const [viewBill, setViewBill] = useState<string | null>(null);

  // Ignores responses from superseded requests.
  const requestId = useRef(0);

  /* ---------------------------- load customers ---------------------------- */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setCustomersLoading(true);
      try {
        const res = await axios.get(ALL_CUSTOMERS, {
          headers: await authHeaders(),
          timeout: REQUEST_TIMEOUT,
        });
        const list = extractList(res.data);
        const seen = new Set<string>();
        const mapped: Customer[] = [];
        list.forEach(c => {
          const name = pick(c, CUSTOMER_NAME_KEYS).trim();
          if (!name || seen.has(name.toLowerCase())) return;
          seen.add(name.toLowerCase());
          mapped.push({ id: pick(c, CUSTOMER_ID_KEYS), name });
        });
        if (!cancelled) setCustomers([ALL, ...mapped]);
      } catch (e: any) {
        if (!cancelled)
          setError(`Could not load customers: ${errMsg(e)}\n${ALL_CUSTOMERS}`);
      } finally {
        if (!cancelled) setCustomersLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredCustomers = useMemo(
    () => customers.filter(c => matchesCustomer(c.name, customerQuery)),
    [customers, customerQuery],
  );

  /* ------------------------------- search -------------------------------- */
  const onSearch = useCallback(async () => {
    const myId = ++requestId.current;
    const typedBill = billNo.trim();
    setError(null);
    setLoading(true);
    setSearched(true);
    setPage(1);
    try {
      const body: Row = {
        fromDate: FROM_DATE_STR,
        toDate: fmt(new Date()),
        // A specific bill should be found even if it is already paid.
        paymentStatus: typedBill ? ANY_STATUS : PENDING_STATUS,
      };
      // "All Customers" -> customerName omitted, so every customer is returned.
      if (customer !== ALL) body.customerName = customer.name;

      const res = await axios.post(INVOICE_REPORT, body, {
        headers: await authHeaders(),
        timeout: REQUEST_TIMEOUT,
      });
      if (myId !== requestId.current) return;

      if (res.data?.success === false) {
        setRows([]);
        setError(res.data?.message || 'Server could not generate the report.');
        return;
      }

      let list = parseReport(res.data);
      if (typedBill) {
        const q = normalize(typedBill);
        const key = billKeyOf(list[0]);
        if (key) {
          // Prefer an exact match; otherwise fall back to "contains".
          const exact = list.filter(r => normalize(String(r[key] ?? '')) === q);
          list = exact.length
            ? exact
            : list.filter(r => normalize(String(r[key] ?? '')).includes(q));
        } else {
          list = [];
        }
      } else {
        list = list.filter(isPending);
      }
      setRows(list);
    } catch (e: any) {
      if (myId !== requestId.current) return;
      setRows([]);
      setError(`Search failed: ${errMsg(e)}\n${INVOICE_REPORT}`);
    } finally {
      if (myId === requestId.current) setLoading(false);
    }
  }, [customer, billNo]);

  /* -------------------------------- table --------------------------------- */
  const available = contentWidth - LAYOUT.H_PADDING * 2 - 2; // card width
  const srWidth = Math.max(48, String(rows.length).length * 9 + 28);

  const cols = useMemo(() => {
    const keys = rows.length ? Object.keys(rows[0]) : [];
    const billKey = billKeyOf(rows[0]);

    const base = COLS.map(c => ({
      ...c,
      key:
        c.id === 'bill' || c.id === 'pdf'
          ? billKey
          : keys.find(k => c.match.test(k)),
    }))
      .filter(c => c.key)
      .map(c => {
        const key = c.key as string;
        let longest = 0;
        rows.forEach(r => {
          const len = cellText(c.kind, r[key]).length;
          if (len > longest) longest = len;
        });
        const headerW = c.title.length * HEADER_CHAR_W + 24;
        let w = Math.ceil(
          Math.max(headerW, longest * CHAR_W[c.kind] + CELL_PAD[c.kind]),
        );
        if (c.kind === 'text') w = Math.min(w, MAX_TEXT_W);
        return { ...c, key, width: w } as Col & { key: string };
      });

    // Narrower than the card -> share the spare space so the table fills it.
    const used = srWidth + base.reduce((s, c) => s + c.width, 0);
    if (base.length && used < available) {
      const extra = (available - used) / base.length;
      return base.map(c => ({ ...c, width: Math.floor(c.width + extra) }));
    }
    return base;
  }, [rows, available, srWidth]);

  const tableWidth = srWidth + cols.reduce((s, c) => s + c.width, 0);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const start = (page - 1) * PAGE_SIZE;
  const pageRows = rows.slice(start, start + PAGE_SIZE);

  const totalOutstanding = useMemo(() => {
    const k = rows.length
      ? Object.keys(rows[0]).find(x => /outstanding/i.test(x))
      : undefined;
    return k ? rows.reduce((s, r) => s + toNum(r[k]), 0) : 0;
  }, [rows]);

  const renderCell = (c: Col & { key: string }, r: Row) => {
    const v = r[c.key];
    switch (c.kind) {
      case 'moneyBold':
        return <Text style={[styles.tdMoney, styles.bold]}>{fmtINR(v)}</Text>;
      case 'outstanding':
        return (
          <Text
            style={[
              styles.tdMoney,
              styles.bold,
              { color: Math.abs(toNum(v)) > 0 ? '#ef6c00' : COLORS.muted },
            ]}
          >
            {fmtINR(v)}
          </Text>
        );
      case 'status': {
        const paid = String(v).toUpperCase() === 'PAID';
        return (
          <View
            style={[styles.badge, paid ? styles.badgePaid : styles.badgeDue]}
          >
            <Text
              style={[
                styles.badgeText,
                { color: paid ? '#2e7d32' : '#b3261e' },
              ]}
            >
              {String(v ?? '').toUpperCase()}
            </Text>
          </View>
        );
      }
      case 'pdf': {
        const b = String(v ?? '').trim();
        return (
          <Pressable
            onPress={() => setViewBill(b)}
            disabled={!b}
            hitSlop={8}
            style={[styles.pdfBtn, !b && { opacity: 0.3 }]}
            accessibilityRole="button"
            accessibilityLabel={`View PDF for ${b}`}
          >
            <MaterialIcons name="visibility" size={22} color={COLORS.blue} />
          </Pressable>
        );
      }
      default:
        return (
          <Text style={styles.tdText} numberOfLines={2}>
            {cellText('text', v)}
          </Text>
        );
    }
  };

  const renderTable = () => {
    if (loading) {
      return <ActivityIndicator style={styles.center} color={COLORS.blue} />;
    }
    if (!searched) {
      return (
        <Text style={styles.hint}>
          Choose a customer and/or enter a bill no, then tap Search.
        </Text>
      );
    }
    if (rows.length === 0) {
      return <Text style={styles.hint}>No invoices found.</Text>;
    }
    return (
      <View style={styles.tableCard}>
        <View style={styles.summaryRow}>
          <Text style={styles.count}>
            Showing {start + 1}–{Math.min(start + PAGE_SIZE, rows.length)} of{' '}
            {rows.length} invoices
          </Text>
          <Text style={styles.outTotal}>Due: {fmtINR(totalOutstanding)}</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator>
          <View style={{ width: tableWidth }}>
            {/* header */}
            <View style={[styles.tr, styles.thRow]}>
              <Text style={[styles.th, { width: srWidth }]}>SR NO</Text>
              {cols.map(c => (
                <Text key={c.id} style={[styles.th, { width: c.width }]}>
                  {c.title}
                </Text>
              ))}
            </View>

            {/* rows */}
            {pageRows.map((r, i) => (
              <View
                key={start + i}
                style={[styles.tr, i % 2 === 1 && styles.trAlt]}
              >
                <Text style={[styles.td, { width: srWidth }]}>
                  {start + i + 1}
                </Text>
                {cols.map(c => (
                  <View key={c.id} style={[styles.cell, { width: c.width }]}>
                    {renderCell(c, r)}
                  </View>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>

        {/* pagination */}
        <View style={styles.pager}>
          <Pressable
            style={[styles.pageBtn, page === 1 && styles.pageBtnOff]}
            disabled={page === 1}
            onPress={() => setPage(p => Math.max(1, p - 1))}
          >
            <MaterialIcons name="chevron-left" size={18} color={COLORS.text} />
            <Text style={styles.pageBtnText}>Prev</Text>
          </Pressable>

          <View style={styles.pageNums}>
            {pageList(page, totalPages).map((p, i) =>
              p === '…' ? (
                <Text key={`e${i}`} style={styles.ellipsis}>
                  …
                </Text>
              ) : (
                <Pressable
                  key={p}
                  onPress={() => setPage(p)}
                  style={[styles.pageNum, p === page && styles.pageNumActive]}
                >
                  <Text
                    style={[
                      styles.pageNumText,
                      p === page && styles.pageNumTextActive,
                    ]}
                  >
                    {p}
                  </Text>
                </Pressable>
              ),
            )}
          </View>

          <Pressable
            style={[styles.pageBtn, page === totalPages && styles.pageBtnOff]}
            disabled={page === totalPages}
            onPress={() => setPage(p => Math.min(totalPages, p + 1))}
          >
            <Text style={styles.pageBtnText}>Next</Text>
            <MaterialIcons name="chevron-right" size={18} color={COLORS.text} />
          </Pressable>
        </View>
      </View>
    );
  };

  /* -------------------------------- render -------------------------------- */
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={COLORS.bg}
        translucent={false}
      />
      <ScreenHeader title="Pending Invoices" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.content, { width: contentWidth }]}>
          {/* Filters */}
          <View style={styles.filterCard}>
            <Text style={styles.label}>Customer</Text>
            <Pressable
              style={styles.input}
              onPress={() => setDropdownOpen(true)}
            >
              <Text style={styles.inputText} numberOfLines={1}>
                {customer.name}
              </Text>
              {customersLoading ? (
                <ActivityIndicator size="small" color={COLORS.muted} />
              ) : (
                <MaterialIcons
                  name="arrow-drop-down"
                  size={24}
                  color={COLORS.muted}
                />
              )}
            </Pressable>

            {/* Invoice / Bill no */}
            <Text style={styles.label}>Invoice / Bill No</Text>
            <View style={styles.input}>
              <TextInput
                style={styles.billInput}
                placeholder="e.g. 2627-V1-TR-04020"
                placeholderTextColor={COLORS.muted}
                value={billNo}
                onChangeText={setBillNo}
                autoCorrect={false}
                autoCapitalize="characters"
                spellCheck={false}
                returnKeyType="search"
                onSubmitEditing={onSearch}
              />
              {billNo ? (
                <Pressable onPress={() => setBillNo('')} hitSlop={10}>
                  <MaterialIcons name="close" size={20} color={COLORS.muted} />
                </Pressable>
              ) : null}
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.searchBtn,
                pressed && { opacity: 0.8 },
              ]}
              onPress={onSearch}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel="Search"
            >
              <MaterialIcons name="search" size={20} color="#fff" />
              <Text style={styles.searchText}>Search</Text>
            </Pressable>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          {renderTable()}
        </View>
      </ScrollView>

      {/* Customer dropdown */}
      <Modal
        visible={dropdownOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDropdownOpen(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setDropdownOpen(false)}
        >
          <Pressable style={styles.sheet} onPress={() => {}}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search customer"
              placeholderTextColor={COLORS.muted}
              value={customerQuery}
              onChangeText={setCustomerQuery}
              autoCorrect={false}
              autoCapitalize="none"
              spellCheck={false}
              autoComplete="off"
              keyboardType="default"
            />
            <FlatList
              data={filteredCustomers}
              keyExtractor={(c, i) => `${c.id}-${i}`}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <Text style={styles.hint}>No customers found.</Text>
              }
              renderItem={({ item }) => (
                <Pressable
                  style={styles.option}
                  onPress={() => {
                    setCustomer(item);
                    setCustomerQuery('');
                    setDropdownOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.optionText,
                      item === customer && styles.optionActive,
                    ]}
                    numberOfLines={2}
                  >
                    {item.name}
                  </Text>
                </Pressable>
              )}
            />
          </Pressable>
        </Pressable>
      </Modal>

      <InvoicePdfViewer
        bill={viewBill}
        url={`${INVOICE_PDF}/${encodeURIComponent(viewBill ?? '')}`}
        getHeaders={authHeaders}
        onClose={() => setViewBill(null)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { flex: 1, backgroundColor: COLORS.bg },
  scrollContent: { alignItems: 'center', paddingBottom: 24 },
  content: { paddingHorizontal: LAYOUT.H_PADDING, paddingTop: 18 },

  filterCard: {
    backgroundColor: COLORS.surface,
    borderRadius: LAYOUT.RADIUS,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: LAYOUT.GAP,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 44,
    backgroundColor: COLORS.bg,
  },
  inputText: { flex: 1, fontSize: 14, color: COLORS.text },
  billInput: { flex: 1, fontSize: 14, color: COLORS.text, padding: 0 },
  searchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.blue,
    borderRadius: 8,
    height: 46,
    marginTop: 16,
  },
  searchText: { color: '#fff', fontSize: 15, fontWeight: '700', marginLeft: 6 },

  error: { color: '#C62828', fontSize: 13, marginBottom: 10 },
  hint: {
    textAlign: 'center',
    color: COLORS.muted,
    fontSize: 13,
    paddingVertical: 24,
  },
  center: { paddingVertical: 32 },

  /* table */
  tableCard: {
    backgroundColor: COLORS.surface,
    borderRadius: LAYOUT.RADIUS,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  count: { fontSize: 12, color: COLORS.muted },
  outTotal: { fontSize: 12, fontWeight: '700', color: '#ef6c00' },
  tr: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  trAlt: { backgroundColor: '#fafbfd' },
  thRow: { backgroundColor: '#f7f9fc', minHeight: 40 },
  th: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: COLORS.muted,
    paddingHorizontal: 10,
  },
  td: { fontSize: 12, color: COLORS.text, paddingHorizontal: 10 },
  tdText: { fontSize: 12, color: COLORS.text }, // inside padded cells
  cell: { paddingHorizontal: 10, justifyContent: 'center' },
  tdMoney: { fontSize: 12, color: COLORS.text },
  bold: { fontWeight: '700' },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeDue: { backgroundColor: '#fdecea' },
  badgePaid: { backgroundColor: '#e6f4ea' },
  badgeText: { fontSize: 11, fontWeight: '700' },
  pdfBtn: { alignSelf: 'flex-start', padding: 4 },

  /* pagination */
  pager: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  pageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 6,
    height: 34,
  },
  pageBtnOff: { opacity: 0.4 },
  pageBtnText: { fontSize: 12, color: COLORS.text, fontWeight: '600' },
  pageNums: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  pageNum: {
    minWidth: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 2,
  },
  pageNumActive: { backgroundColor: '#ef6c00', borderColor: '#ef6c00' },
  pageNumText: { fontSize: 12, color: COLORS.text },
  pageNumTextActive: { color: '#fff', fontWeight: '700' },
  ellipsis: { color: COLORS.muted, marginHorizontal: 3 },

  /* modals */
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderRadius: LAYOUT.RADIUS,
    maxHeight: '70%',
    padding: 12,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 42,
    marginBottom: 8,
    color: COLORS.text,
  },
  option: {
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  optionText: { fontSize: 14, color: COLORS.text },
  optionActive: { fontWeight: '700', color: COLORS.blue },
});

export default PendingInvoicesByCustomerScreen;
