// import React, { useState, useCallback, useRef } from 'react';
// import {
//   ActivityIndicator,
//   FlatList,
//   RefreshControl,
//   ScrollView,
//   StatusBar,
//   StyleSheet,
//   Text,
//   TouchableOpacity,
//   View,
//   SafeAreaView,
// } from 'react-native';
// import {
//   useNavigation,
//   useFocusEffect,
//   useRoute,
// } from '@react-navigation/native';
// import { NativeStackNavigationProp } from '@react-navigation/native-stack';

// import axios from 'axios';
// import { API_ENDPOINTS } from '../config/api.config';
// import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
// import { useCustomer } from '../contexts/DisplayNameContext';
// import { MainStackParamList } from '../../src/type/type';
// import { LayoutWrapper } from '../components/AppLayout';

// interface ApprovedOrder {
//   orderId: number;
//   orderNo: string;
//   orderDate: string;
//   deliveryDate: string;
//   status: string;
//   transporterName: string;
//   remarks: string;
//   deliveryAddress: string;
//   customerName: string;
//   totalItems: number;
//   totalQuantity: number;
//   unitName: string;
//   items: Array<{
//     detailId: number;
//     itemId: number;
//     itemName: string;
//     lotNo: string | number;
//     itemMarks: string;
//     vakalNo: string;
//     requestedQty: number;
//     QUANTITY: number;
//     AVAILABLE_QTY: number;
//     status: string;
//     unitName: string;
//   }>;
// }

// interface ApprovedOrderResponse {
//   success: boolean;
//   message: string;
//   data: {
//     orders: ApprovedOrder[];
//     pagination: {
//       page: number;
//       limit: number;
//       totalItems: number;
//       totalPages: number;
//     };
//   };
// }

// // Units shown in the filter. `value: null` means "no unit filter" (all units).
// const UNITS: Array<{ label: string; value: string | null }> = [
//   { label: 'All Units', value: null },
//   { label: 'D-39', value: 'D-39' },
//   { label: 'D-514', value: 'D-514' },
// ];

// // How many days back the screen looks (fromDate .. toDate)
// const APPROVED_LOOKBACK_DAYS = 30;

// const toYMD = (date: Date) => {
//   const y = date.getFullYear();
//   const m = String(date.getMonth() + 1).padStart(2, '0');
//   const d = String(date.getDate()).padStart(2, '0');
//   return `${y}-${m}-${d}`;
// };

// // Ensure dates are YYYY-MM-DD without a time component
// const normalizeDate = (dateString: string) => {
//   if (!dateString) return dateString;
//   return dateString.split('T')[0].split(' ')[0];
// };

// // Requested / Dispatched / Pending quantity summary for an order
// const getQtySummary = (order: ApprovedOrder) => {
//   const requested = order.items.reduce(
//     (sum, i) => sum + (Number(i.requestedQty) || 0),
//     0,
//   );
//   const pending = order.items.reduce(
//     (sum, i) => sum + (Number(i.AVAILABLE_QTY) || 0),
//     0,
//   );
//   const dispatched = Math.max(requested - pending, 0);
//   const isPartial = dispatched > 0 && pending > 0;
//   return { requested, pending, dispatched, isPartial };
// };

// const PartialPendingScreen = () => {
//   const navigation =
//     useNavigation<NativeStackNavigationProp<MainStackParamList>>();
//   const route = useRoute();

//   const [selectedUnit, setSelectedUnit] = useState<string | null>(null);
//   const [orders, setOrders] = useState<ApprovedOrder[]>([]);
//   const [page, setPage] = useState(1);
//   const [totalPages, setTotalPages] = useState(1);
//   const [isLoading, setIsLoading] = useState(true);
//   const [isLoadingMore, setIsLoadingMore] = useState(false);
//   const [refreshing, setRefreshing] = useState(false);
//   const [error, setError] = useState<string | null>(null);

//   // Used to ignore responses from outdated requests (e.g. user switches unit quickly)
//   const requestId = useRef(0);

//   const { customerID } = useCustomer();

//   const fetchOrders = useCallback(
//     async (pageNum = 1, refresh = false) => {
//       const reqId = ++requestId.current;
//       const isStale = () => reqId !== requestId.current;

//       try {
//         if (!customerID) {
//           setError('Customer ID not found. Please login again.');
//           setIsLoading(false);
//           return;
//         }

//         if (refresh) {
//           setPage(1);
//         } else if (pageNum > 1) {
//           setIsLoadingMore(true);
//         }
//         setError(null);

//         const unitParam = selectedUnit ? { unitName: selectedUnit } : {};

//         const today = new Date();
//         const from = new Date();
//         from.setDate(today.getDate() - APPROVED_LOOKBACK_DAYS);

//         // GET /order/getPendingOrderswithstatus
//         const response = await axios.get(
//           `${API_ENDPOINTS.GET_APPROVED_ORDERS}`,
//           {
//             params: {
//               customer_id: customerID,
//               fromDate: toYMD(from),
//               toDate: toYMD(today),
//               page: pageNum,
//               limit: 10,
//               ...unitParam,
//             },
//           },
//         );

//         if (isStale()) return;

//         const result: ApprovedOrderResponse = response.data;

//         if (result.success) {
//           const normalizedOrders = (result.data?.orders || []).map(order => ({
//             ...order,
//             orderDate: normalizeDate(order.orderDate),
//             deliveryDate: normalizeDate(order.deliveryDate),
//           }));

//           setOrders(prev =>
//             refresh || pageNum === 1
//               ? normalizedOrders
//               : [...prev, ...normalizedOrders],
//           );
//           setTotalPages(result.data?.pagination?.totalPages ?? 1);
//           setPage(result.data?.pagination?.page ?? pageNum);
//         } else {
//           setError(result.message);
//         }
//       } catch (err: any) {
//         if (isStale()) return;
//         console.error('Error fetching approved orders:', err);
//         setError(err.message || 'Failed to load orders');
//       } finally {
//         if (!isStale()) {
//           setIsLoading(false);
//           setRefreshing(false);
//           setIsLoadingMore(false);
//         }
//       }
//     },
//     [customerID, selectedUnit],
//   );

//   // Runs when the screen is focused AND whenever the unit changes
//   useFocusEffect(
//     useCallback(() => {
//       setIsLoading(true);
//       fetchOrders(1, true);
//     }, [fetchOrders]),
//   );

//   const handleSelectUnit = (unit: string | null) => {
//     if (unit === selectedUnit) return;
//     // Clear the list so old unit's orders are never shown under the new unit
//     setOrders([]);
//     setPage(1);
//     setTotalPages(1);
//     setSelectedUnit(unit);
//   };

//   const onRefresh = () => {
//     setRefreshing(true);
//     fetchOrders(1, true);
//   };

//   const loadMoreOrders = () => {
//     if (!isLoadingMore && page < totalPages) {
//       fetchOrders(page + 1);
//     }
//   };

//   const formatDate = (dateString: string) => {
//     if (!dateString) return '';
//     try {
//       const datePart = dateString.split('T')[0].split(' ')[0];
//       const parts = datePart.split('-');
//       if (parts.length !== 3) return dateString;
//       const monthNames = [
//         'January',
//         'February',
//         'March',
//         'April',
//         'May',
//         'June',
//         'July',
//         'August',
//         'September',
//         'October',
//         'November',
//         'December',
//       ];
//       const monthIndex = parseInt(parts[1], 10) - 1;
//       const day = parseInt(parts[2], 10);
//       if (monthIndex < 0 || monthIndex > 11 || isNaN(day)) return dateString;
//       return `${monthNames[monthIndex]} ${day}, ${parts[0]}`;
//     } catch {
//       return dateString;
//     }
//   };

//   const handleViewDetails = (order: ApprovedOrder) => {
//     navigation.navigate('OrderDetailsScreen' as any, {
//       order,
//       unitName: order.unitName,
//       isApproved: true,
//       showDispatchInfo: true,
//     });
//   };

//   const renderOrderCard = ({ item }: { item: ApprovedOrder }) => {
//     const qty = getQtySummary(item);

//     return (
//       <View style={styles.card}>
//         <View style={styles.cardHeader}>
//           <View style={styles.cardHeaderLeft}>
//             <Text style={styles.orderNo}>Order No: {item.orderNo}</Text>
//             <Text style={styles.totalItems}>Items: {item.totalItems}</Text>
//           </View>
//           <View style={styles.headerBadges}>
//             {!!item.unitName && (
//               <View style={styles.unitBadge}>
//                 <MaterialIcons name="warehouse" size={12} color="#0284c7" />
//                 <Text style={styles.unitBadgeText}>{item.unitName}</Text>
//               </View>
//             )}
//             {qty.isPartial && (
//               <View style={styles.partialBadge}>
//                 <Text style={styles.partialBadgeText}>Partial Dispatch</Text>
//               </View>
//             )}
//           </View>
//         </View>

//         <View style={styles.dateContainer}>
//           <View style={styles.dateBox}>
//             <Text style={styles.dateLabel}>Order Date</Text>
//             <Text style={styles.dateValue}>{formatDate(item.orderDate)}</Text>
//           </View>
//           <View style={styles.dateDivider} />
//           <View style={styles.dateBox}>
//             <Text style={styles.dateLabel}>Delivery Date</Text>
//             <Text style={styles.dateValue}>
//               {formatDate(item.deliveryDate)}
//             </Text>
//           </View>
//         </View>

//         <View style={styles.bottomRow}>
//           <Text style={styles.transporterValue} numberOfLines={1}>
//             {item.transporterName || 'No transporter'}
//           </Text>
//           <TouchableOpacity
//             style={styles.viewDetails}
//             onPress={() => handleViewDetails(item)}
//           >
//             <Text style={styles.viewDetailsText}>View Details</Text>
//             <MaterialIcons name="chevron-right" size={16} color="#0284c7" />
//           </TouchableOpacity>
//         </View>
//       </View>
//     );
//   };

//   const renderFooter = () => {
//     if (!isLoadingMore) return null;
//     return (
//       <View style={styles.footerLoader}>
//         <ActivityIndicator size="small" color="#0284C7" />
//         <Text style={styles.loadingMoreText}>Loading more orders...</Text>
//       </View>
//     );
//   };

//   const renderUnitFilter = () => (
//     <View style={styles.filterBar}>
//       <ScrollView
//         horizontal
//         showsHorizontalScrollIndicator={false}
//         contentContainerStyle={styles.filterContent}
//       >
//         {UNITS.map(unit => {
//           const isActive = unit.value === selectedUnit;
//           return (
//             <TouchableOpacity
//               key={unit.label}
//               style={[styles.chip, isActive && styles.chipActive]}
//               onPress={() => handleSelectUnit(unit.value)}
//               activeOpacity={0.7}
//             >
//               {isActive && (
//                 <MaterialIcons
//                   name="check"
//                   size={14}
//                   color="#ffffff"
//                   style={styles.chipIcon}
//                 />
//               )}
//               <Text
//                 style={[styles.chipText, isActive && styles.chipTextActive]}
//               >
//                 {unit.label}
//               </Text>
//             </TouchableOpacity>
//           );
//         })}
//       </ScrollView>
//     </View>
//   );

//   const renderContent = () => {
//     if (isLoading && orders.length === 0) {
//       return (
//         <View style={styles.centered}>
//           <ActivityIndicator size="large" color="#0284C7" />
//         </View>
//       );
//     }

//     if (error && orders.length === 0) {
//       return (
//         <View style={styles.centered}>
//           <Text style={styles.errorText}>{error}</Text>
//           <TouchableOpacity
//             style={styles.retryButton}
//             onPress={() => {
//               setIsLoading(true);
//               fetchOrders(1, true);
//             }}
//           >
//             <Text style={styles.retryButtonText}>Retry</Text>
//           </TouchableOpacity>
//         </View>
//       );
//     }

//     const visibleOrders = orders.filter(order => order.totalItems > 0);

//     return (
//       <FlatList
//         data={visibleOrders}
//         keyExtractor={item => `approved-order-${item.orderId}`}
//         renderItem={renderOrderCard}
//         contentContainerStyle={styles.list}
//         refreshControl={
//           <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
//         }
//         onEndReached={loadMoreOrders}
//         onEndReachedThreshold={0.3}
//         ListFooterComponent={renderFooter}
//         showsVerticalScrollIndicator={false}
//         ListHeaderComponent={
//           visibleOrders.length > 0 ? (
//             <Text style={styles.resultsText}>
//               Showing {visibleOrders.length} order
//               {visibleOrders.length === 1 ? '' : 's'}
//               {selectedUnit ? ` in ${selectedUnit}` : ' in all units'}
//             </Text>
//           ) : null
//         }
//         ListEmptyComponent={
//           <View style={styles.emptyContainer}>
//             <MaterialIcons name="history" size={64} color="#d1d5db" />
//             <Text style={styles.emptyText}>
//               No approved orders found
//               {selectedUnit ? `\nfor unit ${selectedUnit}` : ''}
//             </Text>
//             {selectedUnit && (
//               <TouchableOpacity
//                 style={styles.clearFilterButton}
//                 onPress={() => handleSelectUnit(null)}
//               >
//                 <Text style={styles.clearFilterText}>Show all units</Text>
//               </TouchableOpacity>
//             )}
//           </View>
//         }
//       />
//     );
//   };

//   return (
//     <LayoutWrapper showHeader={true} showTabBar={false} route={route}>
//       <SafeAreaView style={styles.container}>
//         <StatusBar barStyle="dark-content" backgroundColor="#f3f4f6" />
//         {renderUnitFilter()}
//         {renderContent()}
//       </SafeAreaView>
//     </LayoutWrapper>
//   );
// };

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#f9fafb',
//   },
//   centered: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     padding: 20,
//   },
//   // Unit filter chips
//   filterBar: {
//     backgroundColor: '#ffffff',
//     borderBottomWidth: 1,
//     borderBottomColor: '#e5e7eb',
//   },
//   filterContent: {
//     paddingHorizontal: 16,
//     paddingVertical: 10,
//   },
//   chip: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingHorizontal: 14,
//     paddingVertical: 7,
//     borderRadius: 20,
//     backgroundColor: '#f3f4f6',
//     borderWidth: 1,
//     borderColor: '#e5e7eb',
//     marginRight: 8,
//   },
//   chipActive: {
//     backgroundColor: '#F48221',
//     borderColor: '#F48221',
//   },
//   chipIcon: {
//     marginRight: 4,
//   },
//   chipText: {
//     fontSize: 13,
//     fontWeight: '500',
//     color: '#4B5563',
//   },
//   chipTextActive: {
//     color: '#ffffff',
//     fontWeight: '600',
//   },
//   resultsText: {
//     fontSize: 13,
//     color: '#6B7280',
//     marginBottom: 12,
//   },
//   list: {
//     padding: 16,
//     paddingBottom: 50,
//   },
//   card: {
//     backgroundColor: '#ffffff',
//     borderRadius: 16,
//     marginBottom: 16,
//     padding: 16,
//     elevation: 2,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 1 },
//     shadowOpacity: 0.1,
//     shadowRadius: 2,
//   },
//   cardHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'flex-start',
//     marginBottom: 12,
//   },
//   cardHeaderLeft: {
//     flex: 1,
//     marginRight: 8,
//   },
//   headerBadges: {
//     alignItems: 'flex-end',
//   },
//   unitBadge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#e0f2fe',
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//     borderRadius: 12,
//   },
//   unitBadgeText: {
//     fontSize: 12,
//     fontWeight: '600',
//     color: '#0284c7',
//     marginLeft: 4,
//   },
//   partialBadge: {
//     marginTop: 6,
//     backgroundColor: '#fef3c7',
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//     borderRadius: 12,
//   },
//   partialBadgeText: {
//     fontSize: 12,
//     fontWeight: '600',
//     color: '#b45309',
//   },
//   orderNo: {
//     fontSize: 16,
//     fontWeight: '600',
//     color: '#F48221',
//   },
//   totalItems: {
//     fontSize: 14,
//     color: '#6B7280',
//     marginTop: 4,
//   },
//   dateContainer: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     marginBottom: 12,
//     backgroundColor: '#f9fafb',
//     padding: 12,
//     borderRadius: 8,
//   },
//   dateBox: {
//     flex: 1,
//   },
//   dateLabel: {
//     fontSize: 14,
//     color: '#6B7280',
//     marginBottom: 2,
//   },
//   dateValue: {
//     fontSize: 15,
//     color: '#111827',
//     fontWeight: '500',
//   },
//   dateDivider: {
//     width: 1,
//     backgroundColor: '#E5E7EB',
//     marginHorizontal: 16,
//   },
//   qtyContainer: {
//     flexDirection: 'row',
//     marginBottom: 12,
//     backgroundColor: '#f9fafb',
//     padding: 12,
//     borderRadius: 8,
//   },
//   qtyBox: {
//     flex: 1,
//     alignItems: 'center',
//   },
//   qtyLabel: {
//     fontSize: 13,
//     color: '#6B7280',
//     marginBottom: 2,
//   },
//   qtyValue: {
//     fontSize: 16,
//     color: '#111827',
//     fontWeight: '600',
//   },
//   qtyDispatched: {
//     color: '#16a34a',
//   },
//   qtyPending: {
//     color: '#dc2626',
//   },
//   qtyDivider: {
//     width: 1,
//     backgroundColor: '#E5E7EB',
//   },
//   bottomRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginTop: 4,
//   },
//   transporterValue: {
//     fontSize: 14,
//     color: '#4B5563',
//     flex: 1,
//   },
//   viewDetails: {
//     flexDirection: 'row',
//     alignItems: 'center',
//   },
//   viewDetailsText: {
//     fontSize: 14,
//     color: '#0284c7',
//     fontWeight: '500',
//     marginRight: 4,
//   },
//   footerLoader: {
//     flexDirection: 'row',
//     justifyContent: 'center',
//     alignItems: 'center',
//     padding: 16,
//     paddingBottom: 34,
//     marginBottom: 17,
//   },
//   loadingMoreText: {
//     marginLeft: 8,
//     fontSize: 14,
//     color: '#6B7280',
//   },
//   errorText: {
//     fontSize: 16,
//     color: '#EF4444',
//     textAlign: 'center',
//     padding: 16,
//   },
//   emptyContainer: {
//     alignItems: 'center',
//     justifyContent: 'center',
//     padding: 32,
//   },
//   emptyText: {
//     fontSize: 16,
//     color: '#6B7280',
//     marginTop: 16,
//     textAlign: 'center',
//   },
//   clearFilterButton: {
//     marginTop: 16,
//     paddingHorizontal: 20,
//     paddingVertical: 10,
//     borderRadius: 20,
//     borderWidth: 1,
//     borderColor: '#F48221',
//   },
//   clearFilterText: {
//     color: '#F48221',
//     fontWeight: '600',
//     fontSize: 14,
//   },
//   retryButton: {
//     marginTop: 16,
//     paddingHorizontal: 24,
//     paddingVertical: 12,
//     backgroundColor: '#0284C7',
//     borderRadius: 8,
//   },
//   retryButtonText: {
//     color: '#fff',
//     fontWeight: '500',
//     fontSize: 16,
//   },
// });

// export default PartialPendingScreen;

import React, { useState, useCallback, useRef } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  SafeAreaView,
} from 'react-native';
import {
  useNavigation,
  useFocusEffect,
  useRoute,
} from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import axios from 'axios';
import { API_ENDPOINTS } from '../config/api.config';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useCustomer } from '../contexts/DisplayNameContext';
import { MainStackParamList } from '../../src/type/type';
import { LayoutWrapper } from '../components/AppLayout';

interface ApprovedOrder {
  orderId: number;
  orderNo: string;
  orderDate: string;
  deliveryDate: string;
  status: string;
  transporterName: string;
  remarks: string;
  deliveryAddress: string;
  customerName: string;
  totalItems: number;
  totalQuantity: number;
  unitName: string;
  items: Array<{
    detailId: number;
    itemId: number;
    itemName: string;
    lotNo: string | number;
    itemMarks: string;
    vakalNo: string;
    requestedQty: number;
    QUANTITY: number;
    AVAILABLE_QTY: number;
    status: string;
    unitName: string;
  }>;
}

interface ApprovedOrderResponse {
  success: boolean;
  message: string;
  data: {
    orders: ApprovedOrder[];
    pagination: {
      page: number;
      limit: number;
      totalItems: number;
      totalPages: number;
    };
  };
}

// Units shown in the filter. `value: null` means "no unit filter" (all units).
const UNITS: Array<{ label: string; value: string | null }> = [
  { label: 'All Units', value: null },
  { label: 'D-39', value: 'D-39' },
  { label: 'D-514', value: 'D-514' },
];

// How many days back the screen looks (fromDate .. toDate)
const APPROVED_LOOKBACK_DAYS = 30;

const PAGE_SIZE = 10;
// How often the list quietly re-checks for orders that were closed on the server
const POLL_INTERVAL_MS = 10000;

const toYMD = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// Ensure dates are YYYY-MM-DD without a time component
const normalizeDate = (dateString: string) => {
  if (!dateString) return dateString;
  return dateString.split('T')[0].split(' ')[0];
};

// Requested / Dispatched / Pending quantity summary for an order
const getQtySummary = (order: ApprovedOrder) => {
  const requested = order.items.reduce(
    (sum, i) => sum + (Number(i.requestedQty) || 0),
    0,
  );
  const pending = order.items.reduce(
    (sum, i) => sum + (Number(i.AVAILABLE_QTY) || 0),
    0,
  );
  const dispatched = Math.max(requested - pending, 0);
  const isPartial = dispatched > 0 && pending > 0;
  return { requested, pending, dispatched, isPartial };
};

const PartialPendingScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const route = useRoute();

  const [selectedUnit, setSelectedUnit] = useState<string | null>(null);
  const [orders, setOrders] = useState<ApprovedOrder[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Used to ignore responses from outdated requests (e.g. user switches unit quickly)
  const requestId = useRef(0);
  // Latest page / busy state, readable from the polling timer without re-creating it
  const pageRef = useRef(1);
  const busyRef = useRef(false);
  pageRef.current = page;
  busyRef.current = isLoading || isLoadingMore || refreshing;

  const { customerID } = useCustomer();

  // silent = background refresh: no loader, no error banner. It re-fetches every
  // page loaded so far in one call, so the list never jumps back to page 1.
  const fetchOrders = useCallback(
    async (pageNum = 1, refresh = false, silent = false) => {
      const reqId = ++requestId.current;
      const isStale = () => reqId !== requestId.current;

      try {
        if (!customerID) {
          if (!silent) {
            setError('Customer ID not found. Please login again.');
            setIsLoading(false);
          }
          return;
        }

        if (!silent) {
          if (refresh) {
            setPage(1);
          } else if (pageNum > 1) {
            setIsLoadingMore(true);
          }
          setError(null);
        }

        const unitParam = selectedUnit ? { unitName: selectedUnit } : {};

        const today = new Date();
        const from = new Date();
        from.setDate(today.getDate() - APPROVED_LOOKBACK_DAYS);

        // GET /order/getPendingOrderswithstatus
        const response = await axios.get(
          `${API_ENDPOINTS.GET_APPROVED_ORDERS}`,
          {
            params: {
              customer_id: customerID,
              fromDate: toYMD(from),
              toDate: toYMD(today),
              page: silent ? 1 : pageNum,
              limit: silent
                ? PAGE_SIZE * Math.max(pageRef.current, 1)
                : PAGE_SIZE,
              ...unitParam,
            },
          },
        );

        if (isStale()) return;

        const result: ApprovedOrderResponse = response.data;

        if (result.success) {
          const normalizedOrders = (result.data?.orders || []).map(order => ({
            ...order,
            orderDate: normalizeDate(order.orderDate),
            deliveryDate: normalizeDate(order.deliveryDate),
          }));

          setOrders(prev =>
            silent || refresh || pageNum === 1
              ? normalizedOrders
              : [...prev, ...normalizedOrders],
          );

          if (silent) {
            // The silent call used a bigger limit, so recompute pages at PAGE_SIZE
            const totalItems = result.data?.pagination?.totalItems;
            setTotalPages(
              typeof totalItems === 'number'
                ? Math.max(1, Math.ceil(totalItems / PAGE_SIZE))
                : result.data?.pagination?.totalPages ?? 1,
            );
          } else {
            setTotalPages(result.data?.pagination?.totalPages ?? 1);
            setPage(result.data?.pagination?.page ?? pageNum);
          }
        } else if (!silent) {
          setError(result.message);
        }
      } catch (err: any) {
        if (isStale()) return;
        if (!silent) {
          console.error('Error fetching approved orders:', err);
          setError(err.message || 'Failed to load orders');
        }
      } finally {
        if (!isStale() && !silent) {
          setIsLoading(false);
          setRefreshing(false);
          setIsLoadingMore(false);
        }
      }
    },
    [customerID, selectedUnit],
  );

  // Runs when the screen is focused AND whenever the unit changes.
  // While focused, also re-checks quietly every POLL_INTERVAL_MS so orders that
  // get closed on the server disappear from this list without leaving the screen.
  useFocusEffect(
    useCallback(() => {
      setIsLoading(true);
      fetchOrders(1, true);

      const intervalId = setInterval(() => {
        if (!busyRef.current) {
          fetchOrders(1, false, true);
        }
      }, POLL_INTERVAL_MS);

      return () => clearInterval(intervalId);
    }, [fetchOrders]),
  );

  const handleSelectUnit = (unit: string | null) => {
    if (unit === selectedUnit) return;
    // Clear the list so old unit's orders are never shown under the new unit
    setOrders([]);
    setPage(1);
    setTotalPages(1);
    setSelectedUnit(unit);
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders(1, true);
  };

  const loadMoreOrders = () => {
    if (!isLoadingMore && page < totalPages) {
      fetchOrders(page + 1);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    try {
      const datePart = dateString.split('T')[0].split(' ')[0];
      const parts = datePart.split('-');
      if (parts.length !== 3) return dateString;
      const monthNames = [
        'January',
        'February',
        'March',
        'April',
        'May',
        'June',
        'July',
        'August',
        'September',
        'October',
        'November',
        'December',
      ];
      const monthIndex = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      if (monthIndex < 0 || monthIndex > 11 || isNaN(day)) return dateString;
      return `${monthNames[monthIndex]} ${day}, ${parts[0]}`;
    } catch {
      return dateString;
    }
  };

  const handleViewDetails = (order: ApprovedOrder) => {
    navigation.navigate('OrderDetailsScreen' as any, {
      order,
      unitName: order.unitName,
      isApproved: true,
      showDispatchInfo: true,
    });
  };

  const renderOrderCard = ({ item }: { item: ApprovedOrder }) => {
    const qty = getQtySummary(item);

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <Text style={styles.orderNo}>Order No: {item.orderNo}</Text>
            <Text style={styles.totalItems}>Items: {item.totalItems}</Text>
          </View>
          <View style={styles.headerBadges}>
            {!!item.unitName && (
              <View style={styles.unitBadge}>
                <MaterialIcons name="warehouse" size={12} color="#0284c7" />
                <Text style={styles.unitBadgeText}>{item.unitName}</Text>
              </View>
            )}
            {qty.isPartial && (
              <View style={styles.partialBadge}>
                <Text style={styles.partialBadgeText}>Partial Dispatch</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.dateContainer}>
          <View style={styles.dateBox}>
            <Text style={styles.dateLabel}>Order Date</Text>
            <Text style={styles.dateValue}>{formatDate(item.orderDate)}</Text>
          </View>
          <View style={styles.dateDivider} />
          <View style={styles.dateBox}>
            <Text style={styles.dateLabel}>Delivery Date</Text>
            <Text style={styles.dateValue}>
              {formatDate(item.deliveryDate)}
            </Text>
          </View>
        </View>

        <View style={styles.bottomRow}>
          <Text style={styles.transporterValue} numberOfLines={1}>
            {item.transporterName || 'No transporter'}
          </Text>
          <TouchableOpacity
            style={styles.viewDetails}
            onPress={() => handleViewDetails(item)}
          >
            <Text style={styles.viewDetailsText}>View Details</Text>
            <MaterialIcons name="chevron-right" size={16} color="#0284c7" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderFooter = () => {
    if (!isLoadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#0284C7" />
        <Text style={styles.loadingMoreText}>Loading more orders...</Text>
      </View>
    );
  };

  const renderUnitFilter = () => (
    <View style={styles.filterBar}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterContent}
      >
        {UNITS.map(unit => {
          const isActive = unit.value === selectedUnit;
          return (
            <TouchableOpacity
              key={unit.label}
              style={[styles.chip, isActive && styles.chipActive]}
              onPress={() => handleSelectUnit(unit.value)}
              activeOpacity={0.7}
            >
              {isActive && (
                <MaterialIcons
                  name="check"
                  size={14}
                  color="#ffffff"
                  style={styles.chipIcon}
                />
              )}
              <Text
                style={[styles.chipText, isActive && styles.chipTextActive]}
              >
                {unit.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );

  const renderContent = () => {
    // Show the loader on every (re)fetch triggered by focus / unit change / retry,
    // so stale orders are never shown while fresh data is loading.
    // Pull-to-refresh and load-more have their own indicators.
    if (isLoading) {
      return (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#0284C7" />
        </View>
      );
    }

    if (error && orders.length === 0) {
      return (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              setIsLoading(true);
              fetchOrders(1, true);
            }}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    const visibleOrders = orders.filter(order => order.totalItems > 0);

    return (
      <FlatList
        data={visibleOrders}
        keyExtractor={item => `approved-order-${item.orderId}`}
        renderItem={renderOrderCard}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        onEndReached={loadMoreOrders}
        onEndReachedThreshold={0.3}
        ListFooterComponent={renderFooter}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          visibleOrders.length > 0 ? (
            <Text style={styles.resultsText}>
              Showing {visibleOrders.length} order
              {visibleOrders.length === 1 ? '' : 's'}
              {selectedUnit ? ` in ${selectedUnit}` : ' in all units'}
            </Text>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialIcons name="history" size={64} color="#d1d5db" />
            <Text style={styles.emptyText}>
              No approved orders found
              {selectedUnit ? `\nfor unit ${selectedUnit}` : ''}
            </Text>
            {selectedUnit && (
              <TouchableOpacity
                style={styles.clearFilterButton}
                onPress={() => handleSelectUnit(null)}
              >
                <Text style={styles.clearFilterText}>Show all units</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />
    );
  };

  return (
    <LayoutWrapper showHeader={true} showTabBar={false} route={route}>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#f3f4f6" />
        {renderUnitFilter()}
        {renderContent()}
      </SafeAreaView>
    </LayoutWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  // Unit filter chips
  filterBar: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  filterContent: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: '#F48221',
    borderColor: '#F48221',
  },
  chipIcon: {
    marginRight: 4,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#4B5563',
  },
  chipTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
  resultsText: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 12,
  },
  list: {
    padding: 16,
    paddingBottom: 50,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    marginBottom: 16,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cardHeaderLeft: {
    flex: 1,
    marginRight: 8,
  },
  headerBadges: {
    alignItems: 'flex-end',
  },
  unitBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  unitBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0284c7',
    marginLeft: 4,
  },
  partialBadge: {
    marginTop: 6,
    backgroundColor: '#fef3c7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  partialBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#b45309',
  },
  orderNo: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F48221',
  },
  totalItems: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  dateContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 8,
  },
  dateBox: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 2,
  },
  dateValue: {
    fontSize: 15,
    color: '#111827',
    fontWeight: '500',
  },
  dateDivider: {
    width: 1,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 16,
  },
  qtyContainer: {
    flexDirection: 'row',
    marginBottom: 12,
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 8,
  },
  qtyBox: {
    flex: 1,
    alignItems: 'center',
  },
  qtyLabel: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 2,
  },
  qtyValue: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '600',
  },
  qtyDispatched: {
    color: '#16a34a',
  },
  qtyPending: {
    color: '#dc2626',
  },
  qtyDivider: {
    width: 1,
    backgroundColor: '#E5E7EB',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  transporterValue: {
    fontSize: 14,
    color: '#4B5563',
    flex: 1,
  },
  viewDetails: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewDetailsText: {
    fontSize: 14,
    color: '#0284c7',
    fontWeight: '500',
    marginRight: 4,
  },
  footerLoader: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    paddingBottom: 34,
    marginBottom: 17,
  },
  loadingMoreText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#6B7280',
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
    padding: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 16,
    textAlign: 'center',
  },
  clearFilterButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F48221',
  },
  clearFilterText: {
    color: '#F48221',
    fontWeight: '600',
    fontSize: 14,
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#0284C7',
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: '500',
    fontSize: 16,
  },
});

export default PartialPendingScreen;
