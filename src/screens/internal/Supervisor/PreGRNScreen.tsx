// import React, {
//   useCallback,
//   useEffect,
//   useMemo,
//   useRef,
//   useState,
// } from 'react';
// import {
//   ActivityIndicator,
//   Alert,
//   FlatList,
//   Modal,
//   Platform,
//   Pressable,
//   ScrollView,
//   StatusBar,
//   StyleSheet,
//   Text,
//   TextInput,
//   useWindowDimensions,
//   View,
// } from 'react-native';
// import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
// import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
// import DateTimePicker from '@react-native-community/datetimepicker';
// import { COLORS, LAYOUT } from '../../../type/Theme';
// import ScreenHeader from '../../../components/Internal/ScreenHeader';
// import GRNDetailsScreen, { GrnDetails } from './GRNDetailsScreen';
// import { API_ENDPOINTS } from '../../../config/api.config';

// type PreGrn = {
//   id: string; // preGrnNo
//   grnId: number;
//   srNo: number;
//   customer: string;
//   broker: string;
//   financialCharge: string;
//   invoiceTo: string;
//   gatePassNo: string;
//   challanNo: string;
//   status: 'NEW' | 'CLOSED';
//   billMaking: 'YES' | 'NO';
//   createdOn: string; // dd/MM/yyyy
//   canModify: boolean;
//   canClose: boolean;
// };

// type PreGrnApiRow = {
//   srNo: number;
//   grnId: number;
//   preGrnNo: number;
//   customer: string;
//   brokerId: number | null;
//   financialChargeId: number | null;
//   invoiceTo: string;
//   gatePassNo: string | null;
//   challanNo: string | null;
//   status: 'NEW' | 'CLOSED';
//   billMaking: 'YES' | 'NO';
//   createdOn: string;
//   canModify: boolean;
//   canClose: boolean;
// };

// type PreGrnListResponse = {
//   success: boolean;
//   message?: string;
//   page: number;
//   pageSize: number;
//   totalRecords: number;
//   totalPages: number;
//   data: PreGrnApiRow[];
// };

// type Filters = {
//   preGrnNo: string;
//   customer: string;
//   gatePass: string;
//   status: string;
//   fromDate: Date;
//   toDate: Date;
// };

// // TODO: take these from your auth / session store
// const UNIT_ID = 3;
// const FIN_YEAR_ID = 23;

// const dash = (v: string | number | null | undefined) =>
//   v === null || v === undefined || v === '' ? '-' : String(v);

// const mapRow = (r: PreGrnApiRow): PreGrn => ({
//   id: String(r.preGrnNo),
//   grnId: r.grnId,
//   srNo: r.srNo,
//   customer: r.customer,
//   broker: dash(r.brokerId), // TODO: API returns only an ID; map to a name if available
//   financialCharge: dash(r.financialChargeId),
//   invoiceTo: r.invoiceTo,
//   gatePassNo: dash(r.gatePassNo),
//   challanNo: dash(r.challanNo),
//   status: r.status,
//   billMaking: r.billMaking,
//   createdOn: r.createdOn,
//   canModify: r.canModify,
//   canClose: r.canClose,
// });

// const PAGE_SIZE = 10;
// const STATUS_OPTIONS = ['All', 'NEW', 'CLOSED'];
// const CUSTOMER_OPTIONS = [
//   '--SELECT--',
//   'HASHTAG INDIA PRIVATE LIMITED',
//   'BASIL TRADING',
//   'KHARAWALA PRODUCTS',
//   'DEV CHEMICALS',
//   'RAMANLAL VITHALDAS & CO',
//   'PRABHAVIK INTERNATIONAL',
//   'KDS INTERNATIONAL',
//   'MUTHA NUTROMA',
//   'DANG ENTERPRISES',
// ];

// // TODO: replace with the details API response
// const toDetails = (r: PreGrn): GrnDetails => ({
//   partyName: r.customer,
//   date: r.createdOn,
//   address:
//     'SHOP B-22, PLOT NO-12 A, FAKIRA MARKET, SECTOR-15, NERUL EAST, NAVI MUMBAI, MAHARASHTRA, INDIA. PINCODE - 400706',
//   preGrnNo: r.id,
//   gatePassNo: r.gatePassNo,
//   vehicleNo: 'INTERNAL',
//   billMaking: r.billMaking,
//   items: [
//     {
//       lotNo: '22205',
//       item: 'ANJIR BOX 12',
//       itemMarks: 'HIMMAT',
//       vakalNo: 'D 12',
//       batchNo: '-',
//       expiryDate: '31/08/2028',
//       location: '-',
//       scheme: 'REGULAR NORMAL',
//       quantity: 5,
//       receivedQty: 5,
//       deletedQty: 0,
//       balancedQty: 0,
//       transhipment: 'NO',
//     },
//     {
//       lotNo: '22206',
//       item: 'ANJIR BOX 12',
//       itemMarks: 'OMAR SHAHI',
//       vakalNo: '35',
//       batchNo: '-',
//       expiryDate: '31/12/2027',
//       location: '-',
//       scheme: 'REGULAR NORMAL',
//       quantity: 5,
//       receivedQty: 5,
//       deletedQty: 0,
//       balancedQty: 0,
//       transhipment: 'NO',
//     },
//   ],
// });
// // Table column widths
// const W = {
//   no: 44,
//   details: 80,
//   customer: 210,
//   broker: 80,
//   fin: 130,
//   invoice: 100,
//   gate: 110,
//   challan: 100,
//   status: 90,
//   bill: 100,
//   created: 110,
//   print: 64,
//   modify: 70,
//   close: 80,
// };
// const TABLE_WIDTH = Object.values(W).reduce((a, b) => a + b, 0);

// /* ---------- helpers ---------- */

// const fmt = (d: Date) => {
//   const dd = String(d.getDate()).padStart(2, '0');
//   const mm = String(d.getMonth() + 1).padStart(2, '0');
//   return `${dd}/${mm}/${d.getFullYear()}`;
// };

// const startOfDayMs = (d: Date) =>
//   new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
// /* ---------- field components ---------- */

// const Label: React.FC<{ text: string }> = ({ text }) => (
//   <Text style={styles.label}>{text}</Text>
// );

// const SelectField: React.FC<{
//   value: string;
//   options: string[];
//   onChange: (v: string) => void;
//   title: string;
// }> = ({ value, options, onChange, title }) => {
//   const [open, setOpen] = useState(false);
//   return (
//     <>
//       <Pressable style={styles.input} onPress={() => setOpen(true)}>
//         <Text style={styles.inputText} numberOfLines={1}>
//           {value}
//         </Text>
//         <MaterialIcons name="arrow-drop-down" size={22} color={COLORS.muted} />
//       </Pressable>

//       <Modal
//         visible={open}
//         transparent
//         animationType="fade"
//         onRequestClose={() => setOpen(false)}
//       >
//         <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
//           <View style={styles.sheet}>
//             <Text style={styles.sheetTitle}>{title}</Text>
//             <FlatList
//               data={options}
//               keyExtractor={o => o}
//               renderItem={({ item }) => (
//                 <Pressable
//                   style={styles.sheetRow}
//                   onPress={() => {
//                     onChange(item);
//                     setOpen(false);
//                   }}
//                 >
//                   <Text
//                     style={[
//                       styles.sheetRowText,
//                       item === value && styles.sheetRowActive,
//                     ]}
//                   >
//                     {item}
//                   </Text>
//                   {item === value && (
//                     <MaterialIcons
//                       name="check"
//                       size={18}
//                       color={COLORS.orange}
//                     />
//                   )}
//                 </Pressable>
//               )}
//             />
//           </View>
//         </Pressable>
//       </Modal>
//     </>
//   );
// };

// const DateField: React.FC<{ value: Date; onChange: (d: Date) => void }> = ({
//   value,
//   onChange,
// }) => {
//   const [show, setShow] = useState(false);
//   const [draft, setDraft] = useState(value);

//   const open = () => {
//     setDraft(value);
//     setShow(true);
//   };
//   const close = () => setShow(false);
//   const done = () => {
//     onChange(draft);
//     close();
//   };

//   return (
//     <>
//       <Pressable style={styles.input} onPress={open}>
//         <Text style={styles.inputText}>{fmt(value)}</Text>
//         <MaterialIcons name="calendar-today" size={18} color={COLORS.muted} />
//       </Pressable>

//       {Platform.OS === 'ios' ? (
//         <Modal
//           visible={show}
//           transparent
//           animationType="slide"
//           onRequestClose={close}
//         >
//           <View style={styles.dateOverlay}>
//             <Pressable style={styles.dateOutside} onPress={close} />
//             <View style={styles.dateSheet}>
//               <View style={styles.dateToolbar}>
//                 <Pressable onPress={close} hitSlop={12}>
//                   <Text style={styles.dateCancel}>Cancel</Text>
//                 </Pressable>
//                 <Pressable onPress={done} hitSlop={12}>
//                   <Text style={styles.dateDone}>Done</Text>
//                 </Pressable>
//               </View>
//               <DateTimePicker
//                 value={draft}
//                 mode="date"
//                 display="spinner"
//                 themeVariant="light"
//                 onChange={(_, d) => d && setDraft(d)}
//               />
//             </View>
//           </View>
//         </Modal>
//       ) : (
//         show && (
//           <DateTimePicker
//             value={value}
//             mode="date"
//             display="default"
//             onChange={(event, d) => {
//               close();
//               if (event.type === 'set' && d) onChange(d);
//             }}
//           />
//         )
//       )}
//     </>
//   );
// };

// /* ---------- table cells ---------- */

// const Cell: React.FC<{
//   w: number;
//   text: string;
//   header?: boolean;
//   bold?: boolean;
//   color?: string;
// }> = ({ w, text, header, bold, color }) => (
//   <View style={[styles.cell, { width: w }]}>
//     <Text
//       style={[
//         header ? styles.headText : styles.cellText,
//         bold && { fontWeight: '700' },
//         color ? { color } : null,
//       ]}
//       numberOfLines={2}
//     >
//       {text}
//     </Text>
//   </View>
// );

// /* ---------- screen ---------- */

// const PreGRNScreen: React.FC = () => {
//   const { width } = useWindowDimensions();
//   const contentWidth = Math.min(width, LAYOUT.MAX_CONTENT_WIDTH);

//   const today = useMemo(() => new Date(), []);
//   const defaultFilters: Filters = useMemo(
//     () => ({
//       preGrnNo: '',
//       customer: CUSTOMER_OPTIONS[0],
//       gatePass: '',
//       status: 'All',
//       fromDate: today,
//       toDate: today,
//     }),
//     [today],
//   );

//   // Form inputs (what the user is typing)
//   const [preGrnNo, setPreGrnNo] = useState('');
//   const [customer, setCustomer] = useState(CUSTOMER_OPTIONS[0]);
//   const [gatePass, setGatePass] = useState('');
//   const [status, setStatus] = useState('All');
//   const [fromDate, setFromDate] = useState(today);
//   const [toDate, setToDate] = useState(today);

//   // Filters actually applied (used for paging so unsaved edits don't leak in)
//   const [applied, setApplied] = useState<Filters>(defaultFilters);

//   const [rows, setRows] = useState<PreGrn[]>([]);
//   const [page, setPage] = useState(1); // 1-based, matches API
//   const [totalPages, setTotalPages] = useState(1);
//   const [totalRecords, setTotalRecords] = useState(0);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState<string | null>(null);
//   const [selected, setSelected] = useState<PreGrn | null>(null);
//   const reqId = useRef(0);

//   const showingFrom = totalRecords === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
//   const showingTo = Math.min(page * PAGE_SIZE, totalRecords);

//   const loadList = useCallback(async (pageNo: number, f: Filters) => {
//     const id = ++reqId.current; // ignore stale responses
//     setLoading(true);
//     setError(null);
//     try {
//       const body: Record<string, unknown> = {
//         status: f.status === 'All' ? '' : f.status,
//         customerName: f.customer === '--SELECT--' ? '' : f.customer,
//         fromDate: fmt(f.fromDate),
//         toDate: fmt(f.toDate),
//         unitId: UNIT_ID,
//         finYearId: FIN_YEAR_ID,
//         page: pageNo,
//         pageSize: PAGE_SIZE,
//       };
//       // Not in your sample request; confirm the backend field names
//       if (f.preGrnNo.trim()) body.preGrnNo = Number(f.preGrnNo.trim());
//       if (f.gatePass.trim()) body.gatePassNo = f.gatePass.trim();

//       const res = await fetch(API_ENDPOINTS.PRE_GRN_LIST, {
//         method: 'POST',
//         headers: {
//           'Content-Type': 'application/json',
//           Accept: 'application/json',
//           // TODO: Authorization: `Bearer ${token}`,
//         },
//         body: JSON.stringify(body),
//       });
//       if (!res.ok) throw new Error(`Server error (${res.status})`);

//       const json: PreGrnListResponse = await res.json();
//       if (!json.success) throw new Error(json.message || 'Request failed');
//       if (id !== reqId.current) return;

//       setRows(json.data.map(mapRow));
//       setPage(json.page);
//       setTotalPages(Math.max(1, json.totalPages));
//       setTotalRecords(json.totalRecords);
//     } catch (e: any) {
//       if (id !== reqId.current) return;
//       setRows([]);
//       setTotalPages(1);
//       setTotalRecords(0);
//       setPage(1);
//       setError(e?.message || 'Unable to load Pre GRN list');
//     } finally {
//       if (id === reqId.current) setLoading(false);
//     }
//   }, []);

//   // Initial load
//   useEffect(() => {
//     loadList(1, defaultFilters);
//   }, [loadList, defaultFilters]);

//   const handleSearch = () => {
//     if (startOfDayMs(fromDate) > startOfDayMs(toDate)) {
//       Alert.alert('Invalid dates', 'From Date cannot be after To Date.');
//       return;
//     }
//     const f: Filters = {
//       preGrnNo,
//       customer,
//       gatePass,
//       status,
//       fromDate,
//       toDate,
//     };
//     setApplied(f);
//     loadList(1, f);
//   };

//   const handleClear = () => {
//     setPreGrnNo('');
//     setCustomer(CUSTOMER_OPTIONS[0]);
//     setGatePass('');
//     setStatus('All');
//     setFromDate(today);
//     setToDate(today);
//     setApplied(defaultFilters);
//     loadList(1, defaultFilters);
//   };

//   const goToPage = (p: number) => loadList(p, applied);

//   const handleAddNew = () => {
//     // TODO: navigation.navigate('PreGRNForm') once that screen exists.
//     Alert.alert('Add New', 'Pre GRN form is coming soon.');
//   };

//   const handleDetails = (r: PreGrn) => setSelected(r);
//   const handlePrint = (r: PreGrn) =>
//     Alert.alert('Print', `Print Pre GRN ${r.id}?`); // TODO
//   const handleModify = (r: PreGrn) =>
//     Alert.alert('Modify', `Modify Pre GRN ${r.id}`); // TODO

//   const handleClose = (r: PreGrn) =>
//     Alert.alert('Close Pre GRN', `Close Pre GRN ${r.id}?`, [
//       { text: 'Cancel', style: 'cancel' },
//       {
//         text: 'Close',
//         style: 'destructive',
//         onPress: () => {
//           // TODO: await closeApi(r.grnId); then reload:
//           // loadList(page, applied);
//           setRows(prev =>
//             prev.map(x =>
//               x.grnId === r.grnId
//                 ? { ...x, status: 'CLOSED', canClose: false, canModify: false }
//                 : x,
//             ),
//           );
//         },
//       },
//     ]);

//   return (
//     <SafeAreaView style={styles.safe} edges={['top']}>
//       <StatusBar
//         barStyle="dark-content"
//         backgroundColor={COLORS.bg}
//         translucent={false}
//       />

//       <ScreenHeader title="Pre GRN List" />

//       <ScrollView
//         style={styles.scroll}
//         contentContainerStyle={styles.scrollContent}
//         keyboardShouldPersistTaps="handled"
//         showsVerticalScrollIndicator={false}
//       >
//         <View style={[styles.content, { width: contentWidth }]}>
//           {/* ---------- Filters ---------- */}
//           <View style={styles.card}>
//             <Label text="Pre GRN No" />
//             <TextInput
//               style={styles.input}
//               value={preGrnNo}
//               onChangeText={setPreGrnNo}
//               keyboardType="number-pad"
//             />

//             <Label text="Customer Name" />
//             <SelectField
//               title="Customer Name"
//               value={customer}
//               options={CUSTOMER_OPTIONS}
//               onChange={setCustomer}
//             />

//             <Label text="Gate Pass" />
//             <TextInput
//               style={styles.input}
//               value={gatePass}
//               onChangeText={setGatePass}
//               keyboardType="number-pad"
//             />

//             <Label text="Status" />
//             <SelectField
//               title="Status"
//               value={status}
//               options={STATUS_OPTIONS}
//               onChange={setStatus}
//             />

//             <View style={styles.dateRow}>
//               <View style={styles.dateCol}>
//                 <Label text="From Date" />
//                 <DateField value={fromDate} onChange={setFromDate} />
//               </View>
//               <View style={styles.dateGap} />
//               <View style={styles.dateCol}>
//                 <Label text="To Date" />
//                 <DateField value={toDate} onChange={setToDate} />
//               </View>
//             </View>

//             <View style={styles.btnRow}>
//               <Pressable style={styles.btn} onPress={handleSearch}>
//                 <Text style={styles.btnText}>Search</Text>
//               </Pressable>
//               <Pressable style={styles.btn} onPress={handleClear}>
//                 <Text style={styles.btnText}>Clear</Text>
//               </Pressable>
//               <Pressable style={styles.btn} onPress={handleAddNew}>
//                 <Text style={styles.btnText}>Add New</Text>
//               </Pressable>
//             </View>
//           </View>

//           {/* ---------- Table ---------- */}
//           <View style={[styles.card, styles.tableCard]}>
//             <ScrollView horizontal showsHorizontalScrollIndicator>
//               <View style={{ width: TABLE_WIDTH }}>
//                 {/* Header */}
//                 <View style={styles.headRow}>
//                   <Cell header w={W.no} text="#" />
//                   <Cell header w={W.details} text="Details" />
//                   <Cell header w={W.customer} text="Customer" />
//                   <Cell header w={W.broker} text="Broker" />
//                   <Cell header w={W.fin} text="Financial Charge" />
//                   <Cell header w={W.invoice} text="Invoice To" />
//                   <Cell header w={W.gate} text="Gate Pass No" />
//                   <Cell header w={W.challan} text="Challan No" />
//                   <Cell header w={W.status} text="Status" />
//                   <Cell header w={W.bill} text="Bill Making" />
//                   <Cell header w={W.created} text="Created On" />
//                   <Cell header w={W.print} text="Print" />
//                   <Cell header w={W.modify} text="Modify" />
//                   <Cell header w={W.close} text="Close" />
//                 </View>

//                 {/* Body */}
//                 {loading ? (
//                   <View style={styles.stateBox}>
//                     <ActivityIndicator color={COLORS.blue} />
//                   </View>
//                 ) : error ? (
//                   <View style={styles.stateBox}>
//                     <Text style={styles.errorText}>{error}</Text>
//                     <Pressable
//                       style={styles.retryBtn}
//                       onPress={() => goToPage(page)}
//                     >
//                       <Text style={styles.btnText}>Retry</Text>
//                     </Pressable>
//                   </View>
//                 ) : rows.length === 0 ? (
//                   <Text style={styles.empty}>No Pre GRN found.</Text>
//                 ) : (
//                   rows.map((r, i) => (
//                     <View
//                       key={r.grnId}
//                       style={[styles.bodyRow, i % 2 === 0 && styles.rowAlt]}
//                     >
//                       <Cell w={W.no} text={String(r.srNo)} />

//                       <Pressable
//                         style={[styles.cell, { width: W.details }]}
//                         onPress={() => handleDetails(r)}
//                       >
//                         <Text style={styles.link}>{r.id}</Text>
//                       </Pressable>

//                       <Cell w={W.customer} text={r.customer} />
//                       <Cell w={W.broker} text={r.broker} />
//                       <Cell w={W.fin} text={r.financialCharge} />
//                       <Cell w={W.invoice} text={r.invoiceTo} />
//                       <Cell w={W.gate} text={r.gatePassNo} />
//                       <Cell w={W.challan} text={r.challanNo} />
//                       <Cell w={W.status} text={r.status} />
//                       <Cell w={W.bill} text={r.billMaking} />
//                       <Cell w={W.created} text={r.createdOn} />

//                       <Pressable
//                         style={[styles.cell, { width: W.print }]}
//                         onPress={() => handlePrint(r)}
//                         accessibilityLabel="Print"
//                       >
//                         <MaterialIcons
//                           name="print"
//                           size={20}
//                           color={COLORS.blue}
//                         />
//                       </Pressable>

//                       {r.canModify ? (
//                         <Pressable
//                           style={[styles.cell, { width: W.modify }]}
//                           onPress={() => handleModify(r)}
//                           accessibilityLabel="Modify"
//                         >
//                           <MaterialIcons
//                             name="edit"
//                             size={20}
//                             color={COLORS.text}
//                           />
//                         </Pressable>
//                       ) : (
//                         <Cell w={W.modify} text="-" />
//                       )}

//                       {r.canClose ? (
//                         <Pressable
//                           style={[styles.cell, { width: W.close }]}
//                           onPress={() => handleClose(r)}
//                           accessibilityLabel="Close"
//                         >
//                           <Text style={styles.link}>Close</Text>
//                         </Pressable>
//                       ) : (
//                         <Cell
//                           w={W.close}
//                           text={r.status === 'CLOSED' ? 'Closed' : '-'}
//                         />
//                       )}
//                     </View>
//                   ))
//                 )}
//               </View>
//             </ScrollView>

//             {/* Footer: count + paging */}
//             <View style={styles.footer}>
//               <Text style={styles.count}>
//                 Showing {showingFrom} to {showingTo} of {totalRecords} entries
//               </Text>
//               <View style={styles.pager}>
//                 <Pressable
//                   disabled={loading || page <= 1}
//                   onPress={() => goToPage(page - 1)}
//                   style={[
//                     styles.pageBtn,
//                     (loading || page <= 1) && styles.pageBtnOff,
//                   ]}
//                 >
//                   <Text style={styles.pageText}>Previous</Text>
//                 </Pressable>
//                 <View style={[styles.pageBtn, styles.pageBtnActive]}>
//                   <Text style={[styles.pageText, { color: '#fff' }]}>
//                     {page} / {totalPages}
//                   </Text>
//                 </View>
//                 <Pressable
//                   disabled={loading || page >= totalPages}
//                   onPress={() => goToPage(page + 1)}
//                   style={[
//                     styles.pageBtn,
//                     (loading || page >= totalPages) && styles.pageBtnOff,
//                   ]}
//                 >
//                   <Text style={styles.pageText}>Next</Text>
//                 </Pressable>
//               </View>
//             </View>
//           </View>
//         </View>
//       </ScrollView>

//       <Modal
//         visible={selected !== null}
//         animationType="slide"
//         onRequestClose={() => setSelected(null)}
//       >
//         <SafeAreaProvider>
//           {selected && (
//             <GRNDetailsScreen
//               details={toDetails(selected)}
//               onBack={() => setSelected(null)}
//             />
//           )}
//         </SafeAreaProvider>
//       </Modal>
//     </SafeAreaView>
//   );
// };

// const styles = StyleSheet.create({
//   safe: { flex: 1, backgroundColor: COLORS.bg },
//   scroll: { flex: 1, backgroundColor: COLORS.bg },
//   scrollContent: { alignItems: 'center', paddingBottom: 24 },
//   content: { paddingHorizontal: LAYOUT.H_PADDING, paddingTop: 14 },

//   card: {
//     backgroundColor: COLORS.surface,
//     borderRadius: LAYOUT.RADIUS,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     padding: 14,
//     marginBottom: LAYOUT.GAP,
//   },
//   tableCard: { padding: 0, overflow: 'hidden' },

//   label: {
//     fontSize: 12,
//     fontWeight: '700',
//     color: COLORS.text,
//     marginBottom: 6,
//     marginTop: 10,
//   },
//   input: {
//     height: 44,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 8,
//     paddingHorizontal: 12,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     fontSize: 14,
//     color: COLORS.text,
//     backgroundColor: COLORS.surface,
//   },
//   inputText: { flex: 1, fontSize: 14, color: COLORS.text },
//   //date
//   dateOverlay: {
//     flex: 1,
//     justifyContent: 'flex-end',
//     backgroundColor: 'rgba(0,0,0,0.4)',
//   },
//   dateOutside: { flex: 1 },
//   dateSheet: {
//     backgroundColor: '#FFFFFF',
//     borderTopLeftRadius: 16,
//     borderTopRightRadius: 16,
//     paddingBottom: 24,
//   },
//   dateToolbar: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     padding: 16,
//     borderBottomWidth: 1,
//     borderBottomColor: COLORS.border,
//   },
//   dateCancel: { fontSize: 16, color: COLORS.muted },
//   dateDone: { fontSize: 16, fontWeight: '700', color: COLORS.blue },
//   dateRow: { flexDirection: 'row' },
//   dateCol: { flex: 1 },
//   dateGap: { width: 12 },

//   btnRow: { flexDirection: 'row', marginTop: 18 },
//   btn: {
//     flex: 1,
//     height: 42,
//     borderRadius: 8,
//     backgroundColor: '#1a5fb4',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginRight: 8,
//   },
//   btnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },

//   /* table */
//   headRow: {
//     flexDirection: 'row',
//     backgroundColor: COLORS.bg,
//     borderBottomWidth: 2,
//     borderBottomColor: COLORS.border,
//   },
//   bodyRow: {
//     flexDirection: 'row',
//     borderBottomWidth: 1,
//     borderBottomColor: COLORS.border,
//     minHeight: 52,
//   },
//   rowAlt: { backgroundColor: '#FAFAFA' },
//   cell: {
//     paddingHorizontal: 8,
//     paddingVertical: 10,
//     justifyContent: 'center',
//   },
//   headText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
//   cellText: { fontSize: 12, color: COLORS.text },
//   link: { fontSize: 12, color: COLORS.blue },
//   empty: {
//     textAlign: 'center',
//     color: COLORS.muted,
//     paddingVertical: 24,
//     width: '100%',
//   },

//   /* footer */
//   footer: { padding: 12 },
//   count: { fontSize: 12, color: COLORS.muted, marginBottom: 10 },
//   pager: { flexDirection: 'row', justifyContent: 'flex-end' },
//   pageBtn: {
//     paddingHorizontal: 12,
//     paddingVertical: 8,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     marginLeft: -1,
//     backgroundColor: COLORS.surface,
//   },
//   pageBtnActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
//   pageBtnOff: { opacity: 0.4 },
//   pageText: { fontSize: 12, color: COLORS.text },

//   /* select modal */
//   backdrop: {
//     flex: 1,
//     backgroundColor: 'rgba(0,0,0,0.4)',
//     justifyContent: 'center',
//     padding: 24,
//   },
//   sheet: {
//     backgroundColor: COLORS.surface,
//     borderRadius: LAYOUT.RADIUS,
//     maxHeight: '70%',
//     paddingVertical: 8,
//   },
//   sheetTitle: {
//     fontSize: 14,
//     fontWeight: '700',
//     color: COLORS.text,
//     paddingHorizontal: 16,
//     paddingVertical: 10,
//   },
//   sheetRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     paddingHorizontal: 16,
//     paddingVertical: 12,
//   },
//   sheetRowText: { fontSize: 14, color: COLORS.text, flex: 1 },
//   sheetRowActive: { fontWeight: '700', color: COLORS.orangeDark },
//   stateBox: { paddingVertical: 28, alignItems: 'center', width: '100%' },
//   errorText: { color: COLORS.muted, fontSize: 13, marginBottom: 12 },
//   retryBtn: {
//     height: 38,
//     paddingHorizontal: 20,
//     borderRadius: 8,
//     backgroundColor: '#1a5fb4',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
// });

// export default PreGRNScreen;

//PreGRNScreen.tsx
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
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { COLORS, LAYOUT } from '../../../type/Theme';
import ScreenHeader from '../../../components/Internal/ScreenHeader';
import SupervisorGrnDetailsScreen, {
  GrnDetails,
} from './SupervisorGrnDetailsScreen';
// adjust this path if your config file lives elsewhere
import { API_ENDPOINTS, getAuthHeaders } from '../../../config/api.config';
import PreGRNFormScreen from './PreGRNFormScreen';

/* ---------- types ---------- */

type PreGrn = {
  id: string; // preGrnNo
  grnId: number;
  srNo: number;
  customer: string;
  broker: string;
  financialCharge: string;
  invoiceTo: string;
  gatePassNo: string;
  challanNo: string;
  status: 'NEW' | 'CLOSED' | 'DELETED';
  billMaking: 'YES' | 'NO';
  createdOn: string; // dd/MM/yyyy
  canModify: boolean;
  canClose: boolean;
};

type PreGrnApiRow = {
  srNo: number;
  grnId: number;
  preGrnNo: number;
  customer?: string | null;
  customerName?: string | null;
  CUSTOMER_NAME?: string | null;
  DISP_NAME?: string | null;
  brokerId: number | null;
  financialChargeId: number | null;
  invoiceTo: string;
  gatePassNo: string | null;
  challanNo: string | null;
  status: 'NEW' | 'CLOSED' | 'DELETED';
  billMaking: 'YES' | 'NO';
  createdOn: string;
  canModify: boolean;
  canClose: boolean;
};

type PreGrnListResponse = {
  success: boolean;
  message?: string;
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
  data: PreGrnApiRow[];
};

type CustomerOption = { id: number; name: string; display: string };

type AllCustomersResponse = {
  success: boolean;
  message?: string;
  count: number;
  data: {
    FK_CUSTOMER_ID: number;
    DISP_NAME: string | null;
    CUSTOMER_NAME: string;
    FK_UNIT_IDS: string | null;
    UNIT_NAME: string | null;
  }[];
};

type Filters = {
  preGrnNo: string;
  customer: string;
  gatePass: string;
  status: string;
  fromDate: Date;
  toDate: Date;
};

/* ---------- constants ---------- */

const PAGE_SIZE = 10;
const STATUS_OPTIONS = ['All', 'NEW', 'CLOSED', 'DELETED'];
const NO_CUSTOMER = '--SELECT--';

// TODO: take these from your login / session data
const UNIT_ID = 3;
const FIN_YEAR_ID = 23;

// Table column widths
const W = {
  no: 44,
  details: 80,
  customer: 210,
  broker: 80,
  fin: 130,
  invoice: 100,
  gate: 110,
  challan: 100,
  status: 90,
  bill: 100,
  created: 110,
  // print: 64,
  // modify: 70,
  // close: 80,
};
const TABLE_WIDTH = Object.values(W).reduce((a, b) => a + b, 0);

/* ---------- helpers ---------- */

const fmt = (d: Date) => {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
};

const startOfDayMs = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

const dash = (v: string | number | null | undefined) =>
  v === null || v === undefined || v === '' ? '-' : String(v);

const mapRow = (r: PreGrnApiRow): PreGrn => ({
  id: String(r.preGrnNo),
  grnId: r.grnId,
  srNo: r.srNo,
  customer: dash(
    r.customer ?? r.customerName ?? r.CUSTOMER_NAME ?? r.DISP_NAME,
  ).trim(),
  broker: dash(r.brokerId), // API returns only an ID
  financialCharge: dash(r.financialChargeId),
  invoiceTo: r.invoiceTo,
  gatePassNo: dash(r.gatePassNo),
  challanNo: dash(r.challanNo),
  status: r.status,
  billMaking: r.billMaking,
  createdOn: r.createdOn,
  canModify: r.canModify,
  canClose: r.canClose,
});

// Shown in the header while the details API is loading
const toDetails = (r: PreGrn): GrnDetails => ({
  partyName: r.customer,
  date: r.createdOn,
  address: '-',
  preGrnNo: r.id,

  gatePassNo: r.gatePassNo,
  vehicleNo: '-',
  billMaking: r.billMaking,
  items: [],
});

/* ---------- field components ---------- */

const Label: React.FC<{ text: string }> = ({ text }) => (
  <Text style={styles.label}>{text}</Text>
);

const SelectField: React.FC<{
  value: string;
  options: string[];
  onChange: (v: string) => void;
  title: string;
}> = ({ value, options, onChange, title }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable style={styles.input} onPress={() => setOpen(true)}>
        <Text style={styles.inputText} numberOfLines={1}>
          {value}
        </Text>
        <MaterialIcons name="arrow-drop-down" size={22} color={COLORS.muted} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{title}</Text>
            <FlatList
              data={options}
              keyExtractor={o => o}
              renderItem={({ item }) => (
                <Pressable
                  style={styles.sheetRow}
                  onPress={() => {
                    onChange(item);
                    setOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.sheetRowText,
                      item === value && styles.sheetRowActive,
                    ]}
                  >
                    {item}
                  </Text>
                  {item === value && (
                    <MaterialIcons
                      name="check"
                      size={18}
                      color={COLORS.orange}
                    />
                  )}
                </Pressable>
              )}
            />
          </View>
        </Pressable>
      </Modal>
    </>
  );
};

// Searchable dropdown for the long customer list (loaded from the API)
const CustomerSelectField: React.FC<{
  value: string;
  options: CustomerOption[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onChange: (v: string) => void;
}> = ({ value, options, loading, error, onRetry, onChange }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const data = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? options.filter(o => o.display.toLowerCase().includes(q))
      : options;
    return [{ id: 0, name: NO_CUSTOMER, display: NO_CUSTOMER }, ...list];
  }, [options, query]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <>
      <Pressable style={styles.input} onPress={() => setOpen(true)}>
        <Text style={styles.inputText} numberOfLines={1}>
          {value}
        </Text>
        {loading ? (
          <ActivityIndicator size="small" color={COLORS.muted} />
        ) : (
          <MaterialIcons
            name="arrow-drop-down"
            size={22}
            color={COLORS.muted}
          />
        )}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={close}
      >
        <Pressable style={styles.backdrop} onPress={close}>
          <Pressable
            style={[styles.sheet, styles.customerSheet]}
            onPress={() => {}}
          >
            <Text style={styles.sheetTitle}>Customer Name</Text>
            <TextInput
              style={[styles.input, styles.searchInput]}
              value={query}
              onChangeText={setQuery}
              placeholder="Search customer"
              placeholderTextColor={COLORS.muted}
              autoCorrect={false}
              autoCapitalize="characters"
            />

            {error ? (
              <View style={styles.stateBox}>
                <Text style={styles.errorText}>{error}</Text>
                <Pressable style={styles.retryBtn} onPress={onRetry}>
                  <Text style={styles.btnText}>Retry</Text>
                </Pressable>
              </View>
            ) : (
              <FlatList
                data={data}
                keyExtractor={o => String(o.id)}
                keyboardShouldPersistTaps="handled"
                initialNumToRender={20}
                maxToRenderPerBatch={20}
                windowSize={7}
                ListEmptyComponent={
                  <Text style={styles.empty}>No customers found.</Text>
                }
                renderItem={({ item }) => {
                  const active = item.name === value;
                  return (
                    <Pressable
                      style={styles.sheetRow}
                      onPress={() => {
                        onChange(item.name);
                        close();
                      }}
                    >
                      <Text
                        style={[
                          styles.sheetRowText,
                          active && styles.sheetRowActive,
                        ]}
                      >
                        {item.display}
                      </Text>
                      {active && (
                        <MaterialIcons
                          name="check"
                          size={18}
                          color={COLORS.orange}
                        />
                      )}
                    </Pressable>
                  );
                }}
              />
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

const DateField: React.FC<{ value: Date; onChange: (d: Date) => void }> = ({
  value,
  onChange,
}) => {
  const [show, setShow] = useState(false);
  const [draft, setDraft] = useState(value);

  const open = () => {
    setDraft(value);
    setShow(true);
  };
  const close = () => setShow(false);
  const done = () => {
    onChange(draft);
    close();
  };

  return (
    <>
      <Pressable style={styles.input} onPress={open}>
        <Text style={styles.inputText}>{fmt(value)}</Text>
        <MaterialIcons name="calendar-today" size={18} color={COLORS.muted} />
      </Pressable>

      {Platform.OS === 'ios' ? (
        <Modal
          visible={show}
          transparent
          animationType="slide"
          onRequestClose={close}
        >
          <View style={styles.dateOverlay}>
            <Pressable style={styles.dateOutside} onPress={close} />
            <View style={styles.dateSheet}>
              <View style={styles.dateToolbar}>
                <Pressable onPress={close} hitSlop={12}>
                  <Text style={styles.dateCancel}>Cancel</Text>
                </Pressable>
                <Pressable onPress={done} hitSlop={12}>
                  <Text style={styles.dateDone}>Done</Text>
                </Pressable>
              </View>
              <DateTimePicker
                value={draft}
                mode="date"
                display="spinner"
                themeVariant="light"
                onChange={(_, d) => d && setDraft(d)}
              />
            </View>
          </View>
        </Modal>
      ) : (
        show && (
          <DateTimePicker
            value={value}
            mode="date"
            display="default"
            onChange={(event, d) => {
              close();
              if (event.type === 'set' && d) onChange(d);
            }}
          />
        )
      )}
    </>
  );
};

/* ---------- table cells ---------- */

const Cell: React.FC<{
  w: number;
  text: string;
  header?: boolean;
  bold?: boolean;
  color?: string;
}> = ({ w, text, header, bold, color }) => (
  <View style={[styles.cell, { width: w }]}>
    <Text
      style={[
        header ? styles.headText : styles.cellText,
        bold && { fontWeight: '700' },
        color ? { color } : null,
      ]}
      numberOfLines={2}
    >
      {text}
    </Text>
  </View>
);

/* ---------- screen ---------- */

const PreGRNScreen: React.FC = () => {
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, LAYOUT.MAX_CONTENT_WIDTH);

  const today = useMemo(() => new Date(), []);
  const defaultFilters: Filters = useMemo(
    () => ({
      preGrnNo: '',
      customer: NO_CUSTOMER,
      gatePass: '',
      status: 'All',
      fromDate: today,
      toDate: today,
    }),
    [today],
  );

  // form inputs (what the user is typing)
  const [preGrnNo, setPreGrnNo] = useState('');
  const [customer, setCustomer] = useState(NO_CUSTOMER);
  const [gatePass, setGatePass] = useState('');
  const [status, setStatus] = useState('All');
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);

  // filters actually applied (used for paging)
  const [applied, setApplied] = useState<Filters>(defaultFilters);

  // customers dropdown data
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [custLoading, setCustLoading] = useState(false);
  const [custError, setCustError] = useState<string | null>(null);

  // list data
  const [rows, setRows] = useState<PreGrn[]>([]);
  const [page, setPage] = useState(1); // 1-based, matches API
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<PreGrn | null>(null);
  const [searched, setSearched] = useState(false); // table shows only after Search
  const reqId = useRef(0);

  const [showForm, setShowForm] = useState(false);
  const showingFrom = totalRecords === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const showingTo = Math.min(page * PAGE_SIZE, totalRecords);

  /* ----- API: customers ----- */
  const loadCustomers = useCallback(async () => {
    setCustLoading(true);
    setCustError(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(API_ENDPOINTS.ALL_CUSTOMERS, {
        method: 'GET', // change to POST if your backend expects it
        headers,
      });
      if (!res.ok) throw new Error(`Server error (${res.status})`);

      const json: AllCustomersResponse = await res.json();
      if (!json.success) throw new Error(json.message || 'Request failed');

      setCustomers(
        json.data.map(c => ({
          id: c.FK_CUSTOMER_ID,
          name: c.CUSTOMER_NAME.trim(),
          display: (c.DISP_NAME || c.CUSTOMER_NAME).trim(),
        })),
      );
    } catch (e: any) {
      setCustError(e?.message || 'Unable to load customers');
    } finally {
      setCustLoading(false);
    }
  }, []);

  /* ----- API: Pre GRN list ----- */
  const loadList = useCallback(async (pageNo: number, f: Filters) => {
    const id = ++reqId.current; // ignore stale responses
    setLoading(true);
    setError(null);
    try {
      const body: Record<string, unknown> = {
        status: f.status === 'All' ? '' : f.status,
        customerName: f.customer === NO_CUSTOMER ? '' : f.customer,
        fromDate: fmt(f.fromDate),
        toDate: fmt(f.toDate),
        unitId: UNIT_ID,
        finYearId: FIN_YEAR_ID,
        page: pageNo,
        pageSize: PAGE_SIZE,
      };
      // Not in your sample request: confirm these field names with the backend
      if (f.preGrnNo.trim()) body.preGrnNo = Number(f.preGrnNo.trim());
      if (f.gatePass.trim()) body.gatePassNo = f.gatePass.trim();

      const headers = await getAuthHeaders();
      const res = await fetch(API_ENDPOINTS.PRE_GRN_LIST, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`Server error (${res.status})`);

      const json: PreGrnListResponse = await res.json();
      if (!json.success) throw new Error(json.message || 'Request failed');
      if (id !== reqId.current) return;

      // debug: check the first row's keys in Metro if a column is empty
      console.log('preGrn first row', JSON.stringify(json.data?.[0]));
      setRows((json.data || []).map(mapRow));
      setPage(json.page);
      setTotalPages(Math.max(1, json.totalPages));
      setTotalRecords(json.totalRecords);
    } catch (e: any) {
      if (id !== reqId.current) return;
      setRows([]);
      setTotalPages(1);
      setTotalRecords(0);
      setPage(1);
      setError(e?.message || 'Unable to load Pre GRN list');
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  /* ----- handlers ----- */
  const handleSearch = () => {
    if (startOfDayMs(fromDate) > startOfDayMs(toDate)) {
      Alert.alert('Invalid dates', 'From Date cannot be after To Date.');
      return;
    }
    const f: Filters = {
      preGrnNo,
      customer,
      gatePass,
      status,
      fromDate,
      toDate,
    };
    setApplied(f);
    setSearched(true);
    loadList(1, f);
  };

  const handleClear = () => {
    setPreGrnNo('');
    setCustomer(NO_CUSTOMER);
    setGatePass('');
    setStatus('All');
    setFromDate(today);
    setToDate(today);
    setApplied(defaultFilters);
    // hide the table again and ignore any request still in flight
    reqId.current++;
    setSearched(false);
    setRows([]);
    setPage(1);
    setTotalPages(1);
    setTotalRecords(0);
    setError(null);
    setLoading(false);
  };

  const goToPage = (p: number) => loadList(p, applied);
  const handleAddNew = () => setShowForm(true);

  const handleDetails = (r: PreGrn) => setSelected(r);
  const handlePrint = (r: PreGrn) =>
    Alert.alert('Print', `Print Pre GRN ${r.id}?`); // TODO
  const handleModify = (r: PreGrn) =>
    Alert.alert('Modify', `Modify Pre GRN ${r.id}`); // TODO

  const handleClose = (r: PreGrn) =>
    Alert.alert('Close Pre GRN', `Close Pre GRN ${r.id}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Close',
        style: 'destructive',
        onPress: () => {
          // TODO: call your close API with r.grnId, then reload:
          // await closeApi(r.grnId); loadList(page, applied);
          setRows(prev =>
            prev.map(x =>
              x.grnId === r.grnId
                ? { ...x, status: 'CLOSED', canClose: false, canModify: false }
                : x,
            ),
          );
        },
      },
    ]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={COLORS.bg}
        translucent={false}
      />

      <ScreenHeader title="Pre GRN List" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.content, { width: contentWidth }]}>
          {/* ---------- Filters ---------- */}
          <View style={styles.card}>
            <Label text="Pre GRN No" />
            <TextInput
              style={styles.input}
              value={preGrnNo}
              onChangeText={setPreGrnNo}
              keyboardType="number-pad"
            />

            <Label text="Customer Name" />
            <CustomerSelectField
              value={customer}
              options={customers}
              loading={custLoading}
              error={custError}
              onRetry={loadCustomers}
              onChange={setCustomer}
            />

            <Label text="Gate Pass" />
            <TextInput
              style={styles.input}
              value={gatePass}
              onChangeText={setGatePass}
              keyboardType="number-pad"
            />

            <Label text="Status" />
            <SelectField
              title="Status"
              value={status}
              options={STATUS_OPTIONS}
              onChange={setStatus}
            />

            <View style={styles.dateRow}>
              <View style={styles.dateCol}>
                <Label text="From Date" />
                <DateField value={fromDate} onChange={setFromDate} />
              </View>
              <View style={styles.dateGap} />
              <View style={styles.dateCol}>
                <Label text="To Date" />
                <DateField value={toDate} onChange={setToDate} />
              </View>
            </View>

            <View style={styles.btnRow}>
              <Pressable style={styles.btn} onPress={handleSearch}>
                <Text style={styles.btnText}>Search</Text>
              </Pressable>
              <Pressable style={styles.btn} onPress={handleClear}>
                <Text style={styles.btnText}>Clear</Text>
              </Pressable>
              {/* <Pressable style={styles.btn} onPress={handleAddNew}>
                <Text style={styles.btnText}>Add New</Text>
              </Pressable> */}
            </View>
          </View>

          {/* ---------- Loading / error / no results (no table) ---------- */}
          {searched && rows.length === 0 && (
            <View style={styles.card}>
              <View style={styles.stateBox}>
                {loading ? (
                  <ActivityIndicator color={COLORS.blue} />
                ) : error ? (
                  <>
                    <Text style={styles.errorText}>{error}</Text>
                    <Pressable
                      style={styles.retryBtn}
                      onPress={() => goToPage(page)}
                    >
                      <Text style={styles.btnText}>Retry</Text>
                    </Pressable>
                  </>
                ) : (
                  <Text style={styles.errorText}>No Pre GRN found.</Text>
                )}
              </View>
            </View>
          )}

          {/* ---------- Table (only when there are results) ---------- */}
          {searched && rows.length > 0 && (
            <View style={[styles.card, styles.tableCard]}>
              <ScrollView horizontal showsHorizontalScrollIndicator>
                <View style={{ width: TABLE_WIDTH }}>
                  {/* Header */}
                  <View style={styles.headRow}>
                    <Cell header w={W.no} text="#" />
                    <Cell header w={W.details} text="Details" />
                    <Cell header w={W.customer} text="Customer" />
                    <Cell header w={W.broker} text="Broker" />
                    <Cell header w={W.fin} text="Financial Charge" />
                    <Cell header w={W.invoice} text="Invoice To" />
                    <Cell header w={W.gate} text="Gate Pass No" />
                    <Cell header w={W.challan} text="Challan No" />
                    <Cell header w={W.status} text="Status" />
                    <Cell header w={W.bill} text="Bill Making" />
                    <Cell header w={W.created} text="Created On" />
                    {/* <Cell header w={W.print} text="Print" /> */}
                    {/* <Cell header w={W.modify} text="Modify" /> */}
                    {/* <Cell header w={W.close} text="Close" /> */}
                  </View>

                  {/* Body */}
                  {loading ? (
                    <View style={styles.stateBox}>
                      <ActivityIndicator color={COLORS.blue} />
                    </View>
                  ) : error ? (
                    <View style={styles.stateBox}>
                      <Text style={styles.errorText}>{error}</Text>
                      <Pressable
                        style={styles.retryBtn}
                        onPress={() => goToPage(page)}
                      >
                        <Text style={styles.btnText}>Retry</Text>
                      </Pressable>
                    </View>
                  ) : rows.length === 0 ? (
                    <Text style={styles.empty}>No Pre GRN found.</Text>
                  ) : (
                    rows.map((r, i) => (
                      <View
                        key={r.grnId}
                        style={[styles.bodyRow, i % 2 === 0 && styles.rowAlt]}
                      >
                        <Cell w={W.no} text={String(r.srNo)} />

                        {/* <Pressable
                          style={[styles.cell, { width: W.details }]}
                          onPress={() => handleDetails(r)}
                        >
                          <Text style={styles.link}>{r.id}</Text>
                        </Pressable> */}
                        <Cell w={W.details} text={r.id} />
                        <Cell w={W.customer} text={r.customer} />
                        <Cell w={W.broker} text={r.broker} />
                        <Cell w={W.fin} text={r.financialCharge} />
                        <Cell w={W.invoice} text={r.invoiceTo} />
                        <Cell w={W.gate} text={r.gatePassNo} />
                        <Cell w={W.challan} text={r.challanNo} />
                        <Cell w={W.status} text={r.status} />
                        <Cell w={W.bill} text={r.billMaking} />
                        <Cell w={W.created} text={r.createdOn} />

                        {/* <Pressable
                          style={[styles.cell, { width: W.print }]}
                          onPress={() => handlePrint(r)}
                          accessibilityLabel="Print"
                        >
                          <MaterialIcons
                            name="print"
                            size={20}
                            color={COLORS.blue}
                          />
                        </Pressable> */}

                        {/* {r.canModify ? (
                          <Pressable
                            style={[styles.cell, { width: W.modify }]}
                            onPress={() => handleModify(r)}
                            accessibilityLabel="Modify"
                          >
                            <MaterialIcons
                              name="edit"
                              size={20}
                              color={COLORS.text}
                            />
                          </Pressable>
                        ) : (
                          <Cell w={W.modify} text="-" />
                        )} */}

                        {/* {r.canClose ? (
                          <Pressable
                            style={[styles.cell, { width: W.close }]}
                            onPress={() => handleClose(r)}
                            accessibilityLabel="Close"
                          >
                            <Text style={styles.link}>Close</Text>
                          </Pressable>
                        ) : (
                          <Cell
                            w={W.close}
                            text={r.status === 'CLOSED' ? 'Closed' : '-'}
                          />
                        )} */}
                      </View>
                    ))
                  )}
                </View>
              </ScrollView>

              {/* Footer: count + paging */}
              <View style={styles.footer}>
                <Text style={styles.count}>
                  Showing {showingFrom} to {showingTo} of {totalRecords} entries
                </Text>
                <View style={styles.pager}>
                  <Pressable
                    disabled={loading || page <= 1}
                    onPress={() => goToPage(page - 1)}
                    style={[
                      styles.pageBtn,
                      (loading || page <= 1) && styles.pageBtnOff,
                    ]}
                  >
                    <Text style={styles.pageText}>Previous</Text>
                  </Pressable>
                  <View style={[styles.pageBtn, styles.pageBtnActive]}>
                    <Text style={[styles.pageText, { color: '#fff' }]}>
                      {page} / {totalPages}
                    </Text>
                  </View>
                  <Pressable
                    disabled={loading || page >= totalPages}
                    onPress={() => goToPage(page + 1)}
                    style={[
                      styles.pageBtn,
                      (loading || page >= totalPages) && styles.pageBtnOff,
                    ]}
                  >
                    <Text style={styles.pageText}>Next</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={selected !== null}
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        <SafeAreaProvider>
          {selected && (
            <SupervisorGrnDetailsScreen
              details={toDetails(selected)}
              params={{
                grnId: selected.grnId,
                preGrnNo: selected.id,
                customerId: customers.find(
                  c =>
                    c.name === selected.customer ||
                    c.display === selected.customer,
                )?.id,
              }}
              onBack={() => setSelected(null)}
            />
          )}
        </SafeAreaProvider>
      </Modal>

      <PreGRNFormScreen
        visible={showForm}
        customers={customers.map(c => c.name)}
        onClose={() => setShowForm(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { flex: 1, backgroundColor: COLORS.bg },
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
  tableCard: { padding: 0, overflow: 'hidden' },

  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.surface,
  },
  inputText: { flex: 1, fontSize: 14, color: COLORS.text },
  searchInput: { marginHorizontal: 12, marginBottom: 6 },

  // date
  dateOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  dateOutside: { flex: 1 },
  dateSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 24,
  },
  dateToolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dateCancel: { fontSize: 16, color: COLORS.muted },
  dateDone: { fontSize: 16, fontWeight: '700', color: COLORS.blue },
  dateRow: { flexDirection: 'row' },
  dateCol: { flex: 1 },
  dateGap: { width: 12 },

  btnRow: { flexDirection: 'row', marginTop: 18 },
  btn: {
    flex: 1,
    height: 42,
    borderRadius: 8,
    backgroundColor: '#1a5fb4',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  btnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },

  /* table */
  headRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.bg,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.border,
  },
  bodyRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    minHeight: 52,
  },
  rowAlt: { backgroundColor: '#FAFAFA' },
  cell: {
    paddingHorizontal: 8,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  headText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  cellText: { fontSize: 12, color: COLORS.text },
  link: { fontSize: 12 },
  empty: {
    textAlign: 'center',
    color: COLORS.muted,
    paddingVertical: 24,
    width: '100%',
  },

  /* loading / error */
  stateBox: { paddingVertical: 28, alignItems: 'center', width: '100%' },
  errorText: { color: COLORS.muted, fontSize: 13, marginBottom: 12 },
  retryBtn: {
    height: 38,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: '#1a5fb4',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* footer */
  footer: { padding: 12 },
  count: { fontSize: 12, color: COLORS.muted, marginBottom: 10 },
  pager: { flexDirection: 'row', justifyContent: 'flex-end' },
  pageBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginLeft: -1,
    backgroundColor: COLORS.surface,
  },
  pageBtnActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  pageBtnOff: { opacity: 0.4 },
  pageText: { fontSize: 12, color: COLORS.text },

  /* select modal */
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderRadius: LAYOUT.RADIUS,
    maxHeight: '70%',
    paddingVertical: 8,
  },
  customerSheet: { height: '80%', maxHeight: '80%' },
  sheetTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sheetRowText: { fontSize: 14, color: COLORS.text, flex: 1 },
  sheetRowActive: { fontWeight: '700', color: COLORS.orangeDark },
});

export default PreGRNScreen;
