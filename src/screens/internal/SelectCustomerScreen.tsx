// import React, { useCallback, useEffect, useMemo, useState } from 'react';
// import {
//   View,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   FlatList,
//   StyleSheet,
//   ActivityIndicator,
//   StatusBar,
// } from 'react-native';
// import { useNavigation } from '@react-navigation/native';
// import { NativeStackNavigationProp } from '@react-navigation/native-stack';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { RootStackParamList } from '../../type/type';
// import { API_ENDPOINTS } from '../../config/api.config'; // <- add ALL_CUSTOMERS here
// import { getSecureItem, setSecureItem } from '../../utils/secureStorage';

// import { useAuthorization } from '../../contexts/AuthorizationContext';
// import { RAR_MODULES } from '../../type/authorization';

// import { useCustomer, useDisplayName } from '../../contexts/DisplayNameContext';

// type ApiCustomer = {
//   FK_CUSTOMER_ID: number | string;
//   DISP_NAME: string;
//   CUSTOMER_NAME?: string;
// };

// const COLORS = {
//   primary: '#F48221',
//   primarySoft: '#FDEBDA',
//   surface: '#FFFFFF',
//   bg: '#FFF8F1',
//   ink: '#473c3c',
//   subtle: '#6b6464',
//   faint: '#999999',
//   border: '#EFE3D7',
//   danger: '#c0392b',
// };

// const SelectCustomerScreen: React.FC = () => {
//   const { setCustomerID } = useCustomer();
//   const { setDisplayName } = useDisplayName();
//   const { setUserAuthorization } = useAuthorization();
//   type Nav = NativeStackNavigationProp<RootStackParamList>;

//   const navigation = useNavigation<Nav>();

//   const [customers, setCustomers] = useState<ApiCustomer[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);
//   const [searchQuery, setSearchQuery] = useState('');
//   const [unitName, setUnitName] = useState('');

//   // RAR ids granted to internal users when they open a customer.
//   // Default = every module defined in type/authorization.ts.
//   // To restrict, replace with an explicit list, e.g. [1, 2, 3].
//   const getInternalRarValues = (): number[] => {
//     const mods: any = RAR_MODULES;
//     const list = Array.isArray(mods) ? mods : Object.values(mods ?? {});
//     const ids = list
//       .map((m: any) => Number(m?.id))
//       .filter((n: number) => Number.isFinite(n) && n > 0);
//     return ids.length > 0 ? ids : [1];
//   };

//   const loadCustomers = useCallback(async () => {
//     setLoading(true);
//     setError(null);
//     try {
//       const token = await getSecureItem('userToken');
//       const res = await fetch((API_ENDPOINTS as any).ALL_CUSTOMERS, {
//         method: 'GET',
//         headers: {
//           'Content-Type': 'application/json',
//           Accept: 'application/json',
//           ...(token ? { Authorization: `Bearer ${token}` } : {}),
//         },
//       });
//       const text = await res.text();

//       let json: any;
//       try {
//         json = JSON.parse(text);
//       } catch {
//         throw new Error(
//           res.status === 401 || res.status === 403
//             ? 'Not authorized. Please log in again.'
//             : `Server returned an unexpected response (status ${res.status}).`,
//         );
//       }
//       if (!res.ok)
//         throw new Error(json?.message || 'Failed to load customers.');

//       // Accepts any of the common response shapes
//       const list: ApiCustomer[] = Array.isArray(json)
//         ? json
//         : json?.data ?? json?.output ?? json?.customers ?? [];
//       setCustomers(list);
//     } catch (e: any) {
//       console.error('[SelectCustomerScreen] load error:', e);
//       setError(e?.message || 'Failed to load customers.');
//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   useEffect(() => {
//     loadCustomers();
//     getSecureItem('selectedUnitName').then(n => setUnitName(n || ''));
//   }, [loadCustomers]);

//   const filtered = useMemo(() => {
//     const q = searchQuery.trim().toLowerCase();
//     if (!q) return customers;
//     return customers.filter(
//       c =>
//         (c.DISP_NAME || '').toLowerCase().includes(q) ||
//         (c.CUSTOMER_NAME || '').toLowerCase().includes(q),
//     );
//   }, [customers, searchQuery]);

//   // Selected customer -> saved as the active customer -> straight to Home.
//   const handleSelect = async (customer: ApiCustomer) => {
//     const id = String(customer.FK_CUSTOMER_ID);
//     const groupId =
//       (customer as any).FK_CUST_GROUP_ID ?? (customer as any).CUSTOMER_GROUP_ID;

//     try {
//       await Promise.all([
//         setSecureItem('customerID', id),
//         setSecureItem('openedFromDashboard', '1'),
//         groupId != null
//           ? setSecureItem('FK_CUST_GROUP_ID', String(groupId))
//           : Promise.resolve(),
//       ]);

//       setCustomerID(id);
//       setDisplayName(customer.DISP_NAME); // header/drawer now show the customer
//       await setUserAuthorization(getInternalRarValues());

//       (navigation as any).replace('Main', {
//         screen: 'HomeScreen',
//         params: {
//           initialLogin: true,
//           customerID: id,
//           switchedAccount: true, // makes Home reload for this customer
//           newCustomerId: id,
//           fromDashboard: true,
//         },
//       });
//     } catch (e) {
//       console.error('[SelectCustomerScreen] select error:', e);
//       setError('Could not select this customer. Please try again.');
//     }
//   };

//   const renderBody = () => {
//     if (loading) {
//       return (
//         <View style={styles.centerFill}>
//           <ActivityIndicator size="large" color={COLORS.primary} />
//           <Text style={styles.loadingText}>Loading customers...</Text>
//         </View>
//       );
//     }
//     if (error) {
//       return (
//         <View style={styles.centerFill}>
//           <Text style={styles.errorText}>{error}</Text>
//           <TouchableOpacity onPress={loadCustomers}>
//             <Text style={styles.retryText}>Tap to retry</Text>
//           </TouchableOpacity>
//         </View>
//       );
//     }
//     return (
//       <FlatList
//         data={filtered}
//         keyExtractor={item => String(item.FK_CUSTOMER_ID)}
//         initialNumToRender={20}
//         maxToRenderPerBatch={30}
//         windowSize={10}
//         keyboardShouldPersistTaps="handled"
//         ListEmptyComponent={
//           <View style={styles.centerFill}>
//             <Text style={styles.emptyText}>No customers found</Text>
//           </View>
//         }
//         renderItem={({ item }) => (
//           <TouchableOpacity
//             style={styles.customerRow}
//             activeOpacity={0.7}
//             onPress={() => handleSelect(item)}
//           >
//             <Text style={styles.customerRowName} numberOfLines={1}>
//               {item.CUSTOMER_NAME}
//             </Text>
//           </TouchableOpacity>
//         )}
//       />
//     );
//   };

//   return (
//     <SafeAreaView style={styles.safeArea}>
//       <StatusBar barStyle="dark-content" backgroundColor={COLORS.surface} />

//       <View style={styles.topBar}>
//         <TouchableOpacity
//           style={styles.backButton}
//           onPress={() => navigation.goBack()}
//           hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
//         >
//           <Text style={styles.backIcon}>‹</Text>
//         </TouchableOpacity>
//         <Text style={styles.topBarTitle} numberOfLines={1}>
//           Select Customer
//         </Text>
//         <View style={styles.backButton} />
//       </View>

//       {!!unitName && (
//         <View style={styles.unitChip}>
//           <Text style={styles.unitChipText}>Unit: {unitName}</Text>
//         </View>
//       )}

//       <TextInput
//         style={styles.searchInput}
//         placeholder="Search by customer name"
//         placeholderTextColor={COLORS.faint}
//         value={searchQuery}
//         onChangeText={setSearchQuery}
//         autoCorrect={false}
//       />

//       <View style={styles.body}>{renderBody()}</View>
//     </SafeAreaView>
//   );
// };

// const styles = StyleSheet.create({
//   safeArea: { flex: 1, backgroundColor: COLORS.surface },
//   topBar: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     paddingHorizontal: 4,
//     paddingVertical: 8,
//     minHeight: 50,
//   },
//   backButton: {
//     width: 44,
//     height: 44,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   backIcon: { fontSize: 30, color: COLORS.ink },
//   topBarTitle: {
//     flex: 1,
//     fontSize: 17,
//     fontWeight: '700',
//     color: COLORS.ink,
//     textAlign: 'center',
//   },
//   unitChip: {
//     alignSelf: 'flex-start',
//     marginLeft: 16,
//     marginBottom: 8,
//     backgroundColor: COLORS.primarySoft,
//     paddingHorizontal: 10,
//     paddingVertical: 5,
//     borderRadius: 6,
//   },
//   unitChipText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
//   searchInput: {
//     marginHorizontal: 16,
//     marginBottom: 8,
//     paddingHorizontal: 14,
//     height: 46,
//     borderWidth: 1,
//     borderColor: COLORS.border,
//     borderRadius: 12,
//     fontSize: 14,
//     color: COLORS.ink,
//     backgroundColor: COLORS.bg,
//   },
//   body: { flex: 1, backgroundColor: COLORS.surface },
//   customerRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     paddingHorizontal: 16,
//     paddingVertical: 15,
//     borderBottomWidth: 1,
//     borderBottomColor: '#f5f0ea',
//   },
//   customerRowName: {
//     fontSize: 14.5,
//     color: COLORS.ink,
//     flex: 1,
//     marginRight: 8,
//     fontWeight: '500',
//   },
//   customerRowMeta: { fontSize: 11, color: COLORS.faint, fontWeight: '600' },
//   centerFill: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     paddingTop: 60,
//     paddingHorizontal: 24,
//   },
//   loadingText: { marginTop: 10, fontSize: 13, color: COLORS.subtle },
//   emptyText: { fontSize: 13, color: COLORS.faint },
//   errorText: {
//     color: COLORS.danger,
//     fontSize: 13,
//     fontWeight: '600',
//     textAlign: 'center',
//   },
//   retryText: {
//     color: COLORS.primary,
//     fontSize: 13,
//     fontWeight: '600',
//     marginTop: 10,
//   },
// });

// export default SelectCustomerScreen;

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  StatusBar,
  Keyboard,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RootStackParamList } from '../../type/type';
import { API_ENDPOINTS } from '../../config/api.config'; // <- add ALL_CUSTOMERS and ALL_LOT_REPORT here
import { getSecureItem, setSecureItem } from '../../utils/secureStorage';

import { useAuthorization } from '../../contexts/AuthorizationContext';
import { RAR_MODULES } from '../../type/authorization';

import { useCustomer, useDisplayName } from '../../contexts/DisplayNameContext';
import { setPendingLotSearch } from '../../utils/pendingLotSearch';

type ApiCustomer = {
  FK_CUSTOMER_ID: number | string;
  DISP_NAME: string;
  CUSTOMER_NAME?: string;
};

type LotRow = {
  CUSTOMER_ID: number | string;
  CUSTOMER_NAME?: string;
  ITEM_NAME?: string;
  ITEM_MARKS?: string;
  VAKAL_NO?: string;
  UNIT_NAME?: string;
  BALANCE_QTY?: number;
  LOT_NO?: number | string;
  EXTRA_ITEMS?: number;
};

type Tab = 'customer' | 'lot';

const COLORS = {
  primary: '#F48221',
  primarySoft: '#FDEBDA',
  surface: '#FFFFFF',
  bg: '#FFF8F1',
  ink: '#473c3c',
  subtle: '#6b6464',
  faint: '#999999',
  border: '#EFE3D7',
  danger: '#c0392b',
};

const SelectCustomerScreen: React.FC = () => {
  const { setCustomerID } = useCustomer();
  const { setDisplayName } = useDisplayName();
  const { setUserAuthorization } = useAuthorization();
  type Nav = NativeStackNavigationProp<RootStackParamList>;

  const navigation = useNavigation<Nav>();

  const [tab, setTab] = useState<Tab>('customer');

  // ---- customer tab state ----
  const [customers, setCustomers] = useState<ApiCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [unitName, setUnitName] = useState('');

  // ---- lot tab state ----
  const [lotQuery, setLotQuery] = useState('');
  const [lotLoading, setLotLoading] = useState(false);
  const [lotError, setLotError] = useState<string | null>(null);
  const [lotMatches, setLotMatches] = useState<LotRow[] | null>(null); // null = not searched yet
  const [lotSearched, setLotSearched] = useState('');
  const lotReqId = useRef(0);

  const getInternalRarValues = (): number[] => {
    const mods: any = RAR_MODULES;
    const list = Array.isArray(mods) ? mods : Object.values(mods ?? {});
    const ids = list
      .map((m: any) => Number(m?.id))
      .filter((n: number) => Number.isFinite(n) && n > 0);
    return ids.length > 0 ? ids : [1];
  };

  const authHeaders = async () => {
    const token = await getSecureItem('userToken');
    return {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const parseJson = (text: string, status: number) => {
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(
        status === 401 || status === 403
          ? 'Not authorized. Please log in again.'
          : `Server returned an unexpected response (status ${status}).`,
      );
    }
  };

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch((API_ENDPOINTS as any).ALL_CUSTOMERS, {
        method: 'GET',
        headers: await authHeaders(),
      });
      const json = parseJson(await res.text(), res.status);
      if (!res.ok)
        throw new Error(json?.message || 'Failed to load customers.');

      const list: ApiCustomer[] = Array.isArray(json)
        ? json
        : json?.data ?? json?.output ?? json?.customers ?? [];
      setCustomers(list);
    } catch (e: any) {
      console.error('[SelectCustomerScreen] load error:', e);
      setError(e?.message || 'Failed to load customers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
    getSecureItem('selectedUnitName').then(n => setUnitName(n || ''));
  }, [loadCustomers]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      c =>
        (c.DISP_NAME || '').toLowerCase().includes(q) ||
        (c.CUSTOMER_NAME || '').toLowerCase().includes(q),
    );
  }, [customers, searchQuery]);

  // Core: save active customer and go Home. If lotNo is given, Home
  // opens with that lot already typed into its search bar.
  const openCustomer = async (
    customerId: string,
    displayName: string,
    groupId?: string | number | null,
    lotNo?: string,
  ) => {
    try {
      await Promise.all([
        setSecureItem('customerID', customerId),
        setSecureItem('openedFromDashboard', '1'),
        groupId != null
          ? setSecureItem('FK_CUST_GROUP_ID', String(groupId))
          : Promise.resolve(),
      ]);

      setCustomerID(customerId);
      setDisplayName(displayName);
      await setUserAuthorization(getInternalRarValues());

      if (lotNo) setPendingLotSearch(lotNo); // HomeScreen picks this up on focus

      (navigation as any).navigate('Main', {
        screen: 'HomeScreen',
        params: {
          initialLogin: true,
          customerID: customerId,
          switchedAccount: true,
          newCustomerId: customerId,
          fromDashboard: true,
          ...(lotNo ? { searchLotNo: lotNo, searchNonce: Date.now() } : {}),
        },
      });
    } catch (e) {
      console.error('[SelectCustomerScreen] select error:', e);
      const msg = 'Could not select this customer. Please try again.';
      tab === 'lot' ? setLotError(msg) : setError(msg);
    }
  };

  const handleSelect = (customer: ApiCustomer) =>
    openCustomer(
      String(customer.FK_CUSTOMER_ID),
      customer.DISP_NAME,
      (customer as any).FK_CUST_GROUP_ID ?? (customer as any).CUSTOMER_GROUP_ID,
    );

  // Lot result -> customer. Prefer DISP_NAME from the loaded customer list
  // so the header/drawer look the same as when picked from the Customer tab.
  const handleSelectLotCustomer = (row: LotRow, lotNo: string) => {
    const id = String(row.CUSTOMER_ID);
    const match = customers.find(c => String(c.FK_CUSTOMER_ID) === id);
    openCustomer(
      id,
      match?.DISP_NAME || row.CUSTOMER_NAME || id,
      (match as any)?.FK_CUST_GROUP_ID ?? (match as any)?.CUSTOMER_GROUP_ID,
      lotNo,
    );
  };

  const searchLot = async () => {
    const lot = lotQuery.trim();
    if (!lot) return;
    Keyboard.dismiss();

    const myReq = ++lotReqId.current;
    setLotLoading(true);
    setLotError(null);
    setLotMatches(null);
    setLotSearched(lot);

    try {
      const base = (API_ENDPOINTS as any).ALL_LOT_REPORT; // e.g. `${BASE_URL}/supervisor/getAllLotReport`
      const res = await fetch(`${base}/${encodeURIComponent(lot)}`, {
        method: 'GET',
        headers: await authHeaders(),
      });
      const json = parseJson(await res.text(), res.status);
      if (myReq !== lotReqId.current) return; // a newer search started

      if (res.status === 404 || json?.success === false) {
        setLotMatches([]);
        return;
      }
      if (!res.ok) throw new Error(json?.message || 'Failed to search lot.');

      // Response shapes handled:
      //  A) { lots: [ { lotNo, items: [ {CUSTOMER_ID, ...}, ... ] } ] }  (multi-customer)
      //  B) { lotDetails: { CUSTOMER_ID, ... } }                         (single)
      let rows: LotRow[] = [];
      if (Array.isArray(json?.lots)) {
        rows = json.lots.flatMap((l: any) =>
          Array.isArray(l?.items) ? l.items : [],
        );
      } else if (json?.lotDetails) {
        rows = Array.isArray(json.lotDetails)
          ? json.lotDetails
          : [json.lotDetails];
      }
      rows = rows.filter((r: any) => r?.CUSTOMER_ID != null);

      // one entry per customer; keep the first item and count the rest
      const byCustomer = new Map<string, LotRow>();
      rows.forEach(r => {
        const k = String(r.CUSTOMER_ID);
        const existing = byCustomer.get(k);
        if (existing) {
          existing.EXTRA_ITEMS = (existing.EXTRA_ITEMS || 0) + 1;
        } else {
          byCustomer.set(k, { ...r, EXTRA_ITEMS: 0 });
        }
      });
      const unique = Array.from(byCustomer.values());

      if (unique.length === 1) {
        // single owner: skip the picker and go straight to Home
        setLotMatches(unique);
        await handleSelectLotCustomer(unique[0], lot);
        return;
      }
      setLotMatches(unique);
    } catch (e: any) {
      if (myReq !== lotReqId.current) return;
      console.error('[SelectCustomerScreen] lot search error:', e);
      setLotError(e?.message || 'Failed to search lot.');
    } finally {
      if (myReq === lotReqId.current) setLotLoading(false);
    }
  };

  const renderCustomerBody = () => {
    if (loading) {
      return (
        <View style={styles.centerFill}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading customers...</Text>
        </View>
      );
    }
    if (error) {
      return (
        <View style={styles.centerFill}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={loadCustomers}>
            <Text style={styles.retryText}>Tap to retry</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return (
      <FlatList
        data={filtered}
        keyExtractor={item => String(item.FK_CUSTOMER_ID)}
        initialNumToRender={20}
        maxToRenderPerBatch={30}
        windowSize={10}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={styles.centerFill}>
            <Text style={styles.emptyText}>No customers found</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.customerRow}
            activeOpacity={0.7}
            onPress={() => handleSelect(item)}
          >
            <Text style={styles.customerRowName} numberOfLines={1}>
              {item.CUSTOMER_NAME}
            </Text>
          </TouchableOpacity>
        )}
      />
    );
  };

  const renderLotBody = () => {
    if (lotLoading) {
      return (
        <View style={styles.centerFill}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Searching lot {lotSearched}...</Text>
        </View>
      );
    }
    if (lotError) {
      return (
        <View style={styles.centerFill}>
          <Text style={styles.errorText}>{lotError}</Text>
          <TouchableOpacity onPress={searchLot}>
            <Text style={styles.retryText}>Tap to retry</Text>
          </TouchableOpacity>
        </View>
      );
    }
    if (lotMatches === null) {
      return (
        <View style={styles.centerFill}>
          <Text style={styles.emptyText}>
            Enter a lot number to find which customer holds it
          </Text>
        </View>
      );
    }
    if (lotMatches.length === 0) {
      return (
        <View style={styles.centerFill}>
          <Text style={styles.emptyText}>
            No customer found for lot {lotSearched}
          </Text>
        </View>
      );
    }
    return (
      <FlatList
        data={lotMatches}
        keyExtractor={item => String(item.CUSTOMER_ID)}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <Text style={styles.lotHint}>
            Lot {lotSearched} is held by {lotMatches.length} customers. Select
            one:
          </Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.lotRow}
            activeOpacity={0.7}
            onPress={() => handleSelectLotCustomer(item, lotSearched)}
          >
            <Text style={styles.customerRowName} numberOfLines={1}>
              {item.CUSTOMER_NAME || `Customer ${item.CUSTOMER_ID}`}
            </Text>
            <Text style={styles.lotRowMeta} numberOfLines={1}>
              {[item.ITEM_NAME, item.UNIT_NAME].filter(Boolean).join(' • ')}
              {item.EXTRA_ITEMS ? `  (+${item.EXTRA_ITEMS} more)` : ''}
            </Text>
            <Text style={styles.lotRowMeta} numberOfLines={1}>
              {[
                item.ITEM_MARKS && `Marks: ${item.ITEM_MARKS}`,
                item.VAKAL_NO && `Vakal: ${item.VAKAL_NO}`,
                item.BALANCE_QTY != null && `Bal: ${item.BALANCE_QTY}`,
              ]
                .filter(Boolean)
                .join('  ')}
            </Text>
          </TouchableOpacity>
        )}
      />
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
          {tab === 'customer' ? 'Select Customer' : 'Find by Lot'}
        </Text>
        <View style={styles.backButton} />
      </View>

      {!!unitName && (
        <View style={styles.unitChip}>
          <Text style={styles.unitChipText}>Unit: {unitName}</Text>
        </View>
      )}

      {/* Tabs */}
      <View style={styles.tabs}>
        {(['customer', 'lot'] as Tab[]).map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, tab === t && styles.tabActive]}
            onPress={() => setTab(t)}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'customer' ? 'Customer' : 'Lot'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'customer' ? (
        <TextInput
          style={styles.searchInput}
          placeholder="Search by customer name"
          placeholderTextColor={COLORS.faint}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCorrect={false}
        />
      ) : (
        <View style={styles.lotInputRow}>
          <TextInput
            style={[styles.searchInput, styles.lotInput]}
            placeholder="Enter lot no"
            placeholderTextColor={COLORS.faint}
            value={lotQuery}
            onChangeText={t => {
              setLotQuery(t.replace(/[^0-9]/g, ''));
            }}
            keyboardType="number-pad"
            returnKeyType="search"
            onSubmitEditing={searchLot}
            autoFocus
            autoCorrect={false}
          />
          <TouchableOpacity
            style={[
              styles.lotSearchBtn,
              !lotQuery.trim() && styles.lotSearchBtnDisabled,
            ]}
            onPress={searchLot}
            disabled={!lotQuery.trim() || lotLoading}
          >
            <Text style={styles.lotSearchBtnText}>Search</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.body}>
        {tab === 'customer' ? renderCustomerBody() : renderLotBody()}
      </View>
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
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: { fontSize: 30, color: COLORS.ink },
  topBarTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.ink,
    textAlign: 'center',
  },
  unitChip: {
    alignSelf: 'flex-start',
    marginLeft: 16,
    marginBottom: 8,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  unitChipText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 10,
  },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: 14, fontWeight: '600', color: COLORS.subtle },
  tabTextActive: { color: '#FFFFFF' },
  searchInput: {
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 14,
    height: 46,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    fontSize: 14,
    color: COLORS.ink,
    backgroundColor: COLORS.bg,
  },
  lotInputRow: { flexDirection: 'row', alignItems: 'center' },
  lotInput: { flex: 1, marginRight: 8 },
  lotSearchBtn: {
    height: 46,
    paddingHorizontal: 18,
    marginRight: 16,
    marginBottom: 8,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lotSearchBtnDisabled: { opacity: 0.5 },
  lotSearchBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  body: { flex: 1, backgroundColor: COLORS.surface },
  customerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f0ea',
  },
  customerRowName: {
    fontSize: 14.5,
    color: COLORS.ink,
    fontWeight: '500',
  },
  lotRow: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f0ea',
  },
  lotRowMeta: { fontSize: 12, color: COLORS.subtle, marginTop: 3 },
  lotHint: {
    fontSize: 13,
    color: COLORS.subtle,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: COLORS.bg,
  },
  centerFill: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 24,
  },
  loadingText: { marginTop: 10, fontSize: 13, color: COLORS.subtle },
  emptyText: { fontSize: 13, color: COLORS.faint, textAlign: 'center' },
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  retryText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 10,
  },
});

export default SelectCustomerScreen;
