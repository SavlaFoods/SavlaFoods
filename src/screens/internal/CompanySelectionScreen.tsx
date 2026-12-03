// import React, { useState, useRef, useEffect, useCallback } from 'react';
// import {
//   View,
//   Text,
//   TouchableOpacity,
//   StyleSheet,
//   StatusBar,
//   ScrollView,
//   Animated,
//   ActivityIndicator,
//   Alert,
//   Modal,
//   FlatList,
//   Pressable,
//   Dimensions,
//   BackHandler,
// } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { useFocusEffect, useNavigation } from '@react-navigation/native';
// import { NativeStackNavigationProp } from '@react-navigation/native-stack';
// import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
// import axios from 'axios';
// import { RootStackParamList } from '../../type/type';
// import { API_ENDPOINTS, DEFAULT_HEADERS } from '../../config/api.config'; // add COMPANY_DETAILS here
// import { getSecureItem, setSecureItem } from '../../utils/secureStorage';
// import { clearAllSession } from '../../services/internalAuth';

// type Nav = NativeStackNavigationProp<RootStackParamList>;

// const { width, height } = Dimensions.get('window');

// const THEME = {
//   primary: '#F48221',
//   primaryLight: '#FDEBDA',
//   bg: '#FFF8F1',
//   card: '#ffffff',
//   border: '#EFE3D7',
//   text: '#473c3c',
//   subtext: '#6b6464',
//   muted: '#999999',
//   danger: '#c62828',
//   dangerBg: '#fdecea',
//   success: '#4caf50',
// };

// interface Unit {
//   UnitId: number | string;
//   UnitName: string;
// }
// interface Company {
//   CompanyId: number | string;
//   CompanyName: string;
//   Status?: string;
//   Units?: Unit[];
// }

// const CompanySelectionScreen = () => {
//   const navigation = useNavigation<Nav>();

//   const [companies, setCompanies] = useState<Company[]>([]);
//   const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
//   const [selectedUnit, setSelectedUnit] = useState<Unit | null>(null);
//   const [isLoading, setIsLoading] = useState(true);
//   const [isSubmitting, setIsSubmitting] = useState(false);
//   const [errorMessage, setErrorMessage] = useState('');
//   const [dropdownVisible, setDropdownVisible] = useState(false);
//   const [unitDropdownVisible, setUnitDropdownVisible] = useState(false);

//   const fadeAnim = useRef(new Animated.Value(0)).current;
//   const scaleAnim = useRef(new Animated.Value(0.96)).current;

//   // Back on this screen = exit app (login is not reachable by back)
//   useFocusEffect(
//     useCallback(() => {
//       const sub = BackHandler.addEventListener('hardwareBackPress', () => {
//         Alert.alert('Exit App', 'Do you want to exit the app?', [
//           { text: 'Cancel', style: 'cancel' },
//           {
//             text: 'Exit',
//             style: 'destructive',
//             onPress: () => BackHandler.exitApp(),
//           },
//         ]);
//         return true;
//       });
//       return () => sub.remove();
//     }, []),
//   );

//   useEffect(() => {
//     Animated.parallel([
//       Animated.timing(fadeAnim, {
//         toValue: 1,
//         duration: 600,
//         useNativeDriver: true,
//       }),
//       Animated.timing(scaleAnim, {
//         toValue: 1,
//         duration: 600,
//         useNativeDriver: true,
//       }),
//     ]).start();
//     fetchCompanies();
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, []);

//   const fetchCompanies = async () => {
//     setIsLoading(true);
//     setErrorMessage('');
//     try {
//       const token = await getSecureItem('userToken');
//       const res = await axios({
//         method: 'get',
//         url: API_ENDPOINTS.COMPANY_DETAILS,
//         headers: {
//           ...DEFAULT_HEADERS,
//           ...(token ? { Authorization: `Bearer ${token}` } : {}),
//         },
//       });

//       const list = (res.data?.output || []) as Company[];
//       setCompanies(list);

//       if (list.length === 1) {
//         setSelectedCompany(list[0]);
//         if (list[0].Units && list[0].Units.length === 1) {
//           setSelectedUnit(list[0].Units[0]);
//         }
//       }
//     } catch (e: any) {
//       console.error(
//         '[CompanySelectionScreen] fetchCompanies error:',
//         e?.message,
//       );
//       const status = e?.response?.status;
//       setErrorMessage(
//         status === 401 || status === 403
//           ? 'Not authorized. Please log in again.'
//           : e?.response?.data?.message ||
//               'Failed to load companies. Please try again.',
//       );
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const handleSelectCompany = (company: Company) => {
//     setSelectedCompany(company);
//     setSelectedUnit(null);
//     setDropdownVisible(false);
//     setErrorMessage('');
//   };

//   const handleSelectUnit = (unit: Unit) => {
//     setSelectedUnit(unit);
//     setUnitDropdownVisible(false);
//     setErrorMessage('');
//   };

//   const availableUnits: Unit[] = selectedCompany?.Units || [];

//   const handleContinue = async () => {
//     if (!selectedCompany) {
//       setErrorMessage('Please select a company to continue');
//       return;
//     }
//     if (availableUnits.length > 0 && !selectedUnit) {
//       setErrorMessage('Please select a unit to continue');
//       return;
//     }

//     setIsSubmitting(true);
//     setErrorMessage('');
//     try {
//       await Promise.all([
//         setSecureItem('selectedCompanyId', String(selectedCompany.CompanyId)),
//         setSecureItem('selectedCompanyName', selectedCompany.CompanyName),
//         setSecureItem(
//           'selectedUnitId',
//           selectedUnit ? String(selectedUnit.UnitId) : '',
//         ),
//         setSecureItem(
//           'selectedUnitName',
//           selectedUnit ? selectedUnit.UnitName : '',
//         ),
//       ]);
//       navigation.reset({
//         index: 0,
//         routes: [{ name: 'InternalDashboard' as any }],
//       });
//     } catch (e) {
//       console.error('[CompanySelectionScreen] store error:', e);
//       Alert.alert('Error', 'Could not save your selection. Please try again.');
//     } finally {
//       setIsSubmitting(false);
//     }
//   };

//   const handleBackToLogin = async () => {
//     await clearAllSession();
//     navigation.reset({
//       index: 0,
//       routes: [{ name: 'OtpVerificationScreen' as any }],
//     });
//   };

//   const canContinue =
//     !!selectedCompany && (availableUnits.length === 0 || !!selectedUnit);

//   const renderOptionList = <T extends {}>(
//     data: T[],
//     keyOf: (i: T) => string,
//     labelOf: (i: T) => string,
//     isSelected: (i: T) => boolean,
//     onPick: (i: T) => void,
//   ) => (
//     <FlatList
//       data={data}
//       keyExtractor={keyOf}
//       renderItem={({ item }) => {
//         const sel = isSelected(item);
//         return (
//           <TouchableOpacity
//             style={[styles.optionRow, sel && styles.optionRowSelected]}
//             onPress={() => onPick(item)}
//             activeOpacity={0.7}
//           >
//             <Text
//               style={[styles.optionText, sel && styles.optionTextSelected]}
//               numberOfLines={1}
//             >
//               {labelOf(item)}
//             </Text>
//             {sel && <Text style={styles.optionCheck}>✓</Text>}
//           </TouchableOpacity>
//         );
//       }}
//       ItemSeparatorComponent={() => <View style={styles.optionSeparator} />}
//       style={styles.optionList}
//       showsVerticalScrollIndicator={false}
//     />
//   );

//   const renderModal = (
//     visible: boolean,
//     title: string,
//     onClose: () => void,
//     children: React.ReactNode,
//   ) => (
//     <Modal
//       visible={visible}
//       transparent
//       animationType="fade"
//       onRequestClose={onClose}
//     >
//       <Pressable style={styles.modalOverlay} onPress={onClose}>
//         <Pressable
//           style={styles.modalDialog}
//           onPress={e => e.stopPropagation()}
//         >
//           <View style={styles.modalHeader}>
//             <Text style={styles.modalTitle}>{title}</Text>
//             <TouchableOpacity
//               onPress={onClose}
//               hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
//             >
//               <Text style={styles.modalClose}>✕</Text>
//             </TouchableOpacity>
//           </View>
//           {children}
//         </Pressable>
//       </Pressable>
//     </Modal>
//   );

//   return (
//     <SafeAreaView style={styles.safeArea}>
//       <StatusBar barStyle="dark-content" backgroundColor={THEME.bg} />

//       <ScrollView
//         contentContainerStyle={styles.scrollContent}
//         keyboardShouldPersistTaps="handled"
//         showsVerticalScrollIndicator={false}
//       >
//         <Animated.View
//           style={[
//             styles.centerWrap,
//             { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
//           ]}
//         >
//           <View style={styles.card}>
//             <View style={styles.iconCircle}>
//               <MaterialIcons name="business" size={32} color={THEME.primary} />
//             </View>

//             <Text style={styles.title}>Select Company</Text>
//             <Text style={styles.subtitle}>
//               Choose the company and unit you want to work with
//             </Text>

//             {errorMessage ? (
//               <View style={styles.errorBanner}>
//                 <Text style={styles.errorText}>{errorMessage}</Text>
//               </View>
//             ) : null}

//             {isLoading ? (
//               <View style={styles.loadingWrap}>
//                 <ActivityIndicator color={THEME.primary} size="large" />
//                 <Text style={styles.loadingText}>Loading companies...</Text>
//               </View>
//             ) : (
//               <>
//                 <TouchableOpacity
//                   style={styles.dropdownTrigger}
//                   onPress={() => setDropdownVisible(true)}
//                   activeOpacity={0.7}
//                   disabled={companies.length === 0}
//                 >
//                   <Text
//                     style={[
//                       styles.dropdownTriggerText,
//                       !selectedCompany && styles.dropdownPlaceholder,
//                     ]}
//                     numberOfLines={1}
//                   >
//                     {selectedCompany
//                       ? selectedCompany.CompanyName
//                       : 'Select a company'}
//                   </Text>
//                   <Text style={styles.dropdownChevron}>▾</Text>
//                 </TouchableOpacity>

//                 {companies.length === 0 && (
//                   <TouchableOpacity
//                     style={styles.retryRow}
//                     onPress={fetchCompanies}
//                   >
//                     <Text style={styles.retryText}>
//                       Retry loading companies
//                     </Text>
//                   </TouchableOpacity>
//                 )}

//                 {selectedCompany && availableUnits.length > 0 && (
//                   <TouchableOpacity
//                     style={[styles.dropdownTrigger, styles.unitDropdownTrigger]}
//                     onPress={() => setUnitDropdownVisible(true)}
//                     activeOpacity={0.7}
//                   >
//                     <Text
//                       style={[
//                         styles.dropdownTriggerText,
//                         !selectedUnit && styles.dropdownPlaceholder,
//                       ]}
//                       numberOfLines={1}
//                     >
//                       {selectedUnit ? selectedUnit.UnitName : 'Select a unit'}
//                     </Text>
//                     <Text style={styles.dropdownChevron}>▾</Text>
//                   </TouchableOpacity>
//                 )}

//                 {selectedCompany && !!selectedCompany.Status && (
//                   <View style={styles.statusRow}>
//                     <View
//                       style={[
//                         styles.statusDot,
//                         {
//                           backgroundColor:
//                             selectedCompany.Status === 'ACTIVE'
//                               ? THEME.success
//                               : THEME.danger,
//                         },
//                       ]}
//                     />
//                     <Text style={styles.statusRowText}>
//                       {selectedCompany.Status === 'ACTIVE'
//                         ? 'Active company'
//                         : selectedCompany.Status}
//                     </Text>
//                   </View>
//                 )}

//                 <TouchableOpacity
//                   style={[
//                     styles.continueButton,
//                     (isSubmitting || !canContinue) &&
//                       styles.continueButtonDisabled,
//                   ]}
//                   onPress={handleContinue}
//                   disabled={isSubmitting || !canContinue}
//                   activeOpacity={0.85}
//                 >
//                   {isSubmitting ? (
//                     <ActivityIndicator color="#fff" size="small" />
//                   ) : (
//                     <Text style={styles.continueButtonText}>Continue</Text>
//                   )}
//                 </TouchableOpacity>

//                 <TouchableOpacity
//                   style={styles.retryRow}
//                   onPress={handleBackToLogin}
//                 >
//                   <Text style={styles.retryText}>Log out</Text>
//                 </TouchableOpacity>
//               </>
//             )}
//           </View>
//         </Animated.View>
//       </ScrollView>

//       {renderModal(
//         dropdownVisible,
//         'Select Company',
//         () => setDropdownVisible(false),
//         renderOptionList(
//           companies,
//           i => String(i.CompanyId),
//           i => i.CompanyName,
//           i => selectedCompany?.CompanyId === i.CompanyId,
//           handleSelectCompany,
//         ),
//       )}

//       {renderModal(
//         unitDropdownVisible,
//         'Select Unit',
//         () => setUnitDropdownVisible(false),
//         renderOptionList(
//           availableUnits,
//           i => String(i.UnitId),
//           i => i.UnitName,
//           i => selectedUnit?.UnitId === i.UnitId,
//           handleSelectUnit,
//         ),
//       )}
//     </SafeAreaView>
//   );
// };

// const styles = StyleSheet.create({
//   safeArea: { flex: 1, backgroundColor: THEME.bg },
//   scrollContent: {
//     flexGrow: 1,
//     justifyContent: 'center',
//     paddingHorizontal: 24,
//     paddingVertical: 32,
//     minHeight: height - 40,
//   },
//   centerWrap: { alignItems: 'center', justifyContent: 'center' },
//   card: {
//     width: '100%',
//     maxWidth: 400,
//     backgroundColor: THEME.card,
//     borderRadius: 16,
//     borderWidth: 1,
//     borderColor: THEME.border,
//     paddingVertical: 32,
//     paddingHorizontal: 28,
//     alignItems: 'center',
//   },
//   iconCircle: {
//     width: 64,
//     height: 64,
//     borderRadius: 32,
//     backgroundColor: THEME.primaryLight,
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: 18,
//   },
//   title: {
//     fontSize: 20,
//     fontWeight: '700',
//     color: THEME.text,
//     textAlign: 'center',
//     marginBottom: 6,
//   },
//   subtitle: {
//     fontSize: 13,
//     color: THEME.subtext,
//     textAlign: 'center',
//     marginBottom: 24,
//     lineHeight: 18,
//   },
//   errorBanner: {
//     width: '100%',
//     backgroundColor: THEME.dangerBg,
//     borderRadius: 8,
//     paddingVertical: 10,
//     paddingHorizontal: 12,
//     marginBottom: 18,
//     borderLeftWidth: 3,
//     borderLeftColor: THEME.danger,
//   },
//   errorText: {
//     color: THEME.danger,
//     fontSize: 13,
//     fontWeight: '500',
//     textAlign: 'center',
//   },
//   loadingWrap: { paddingVertical: 24, alignItems: 'center' },
//   loadingText: {
//     marginTop: 10,
//     fontSize: 13,
//     color: THEME.subtext,
//     fontWeight: '500',
//   },
//   dropdownTrigger: {
//     width: '100%',
//     height: 52,
//     backgroundColor: THEME.bg,
//     borderRadius: 10,
//     paddingHorizontal: 16,
//     borderWidth: 1,
//     borderColor: THEME.border,
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//   },
//   unitDropdownTrigger: { marginTop: 12 },
//   dropdownTriggerText: {
//     fontSize: 14,
//     fontWeight: '600',
//     color: THEME.text,
//     flex: 1,
//     marginRight: 8,
//     textAlign: 'center',
//   },
//   dropdownPlaceholder: { color: THEME.muted, fontWeight: '400' },
//   dropdownChevron: {
//     fontSize: 14,
//     color: THEME.subtext,
//     position: 'absolute',
//     right: 16,
//   },
//   retryRow: { marginTop: 14, alignItems: 'center' },
//   retryText: { color: THEME.primary, fontWeight: '600', fontSize: 13 },
//   statusRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginTop: 16,
//   },
//   statusDot: { width: 7, height: 7, borderRadius: 4, marginRight: 6 },
//   statusRowText: { fontSize: 12, color: THEME.subtext, fontWeight: '600' },
//   continueButton: {
//     width: '100%',
//     height: 50,
//     backgroundColor: THEME.primary,
//     borderRadius: 30,
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginTop: 24,
//   },
//   continueButtonDisabled: { backgroundColor: '#ffa559', opacity: 0.7 },
//   continueButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
//   modalOverlay: {
//     flex: 1,
//     backgroundColor: 'rgba(0,0,0,0.4)',
//     justifyContent: 'center',
//     alignItems: 'center',
//     paddingHorizontal: 24,
//   },
//   modalDialog: {
//     width: Math.min(width - 48, 400),
//     maxHeight: '60%',
//     backgroundColor: THEME.card,
//     borderRadius: 12,
//     overflow: 'hidden',
//   },
//   modalHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     paddingHorizontal: 16,
//     paddingVertical: 14,
//     borderBottomWidth: 1,
//     borderBottomColor: THEME.border,
//   },
//   modalTitle: { fontSize: 15, fontWeight: '700', color: THEME.text },
//   modalClose: { fontSize: 16, color: THEME.subtext },
//   optionList: { paddingHorizontal: 8, paddingVertical: 4 },
//   optionRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     paddingVertical: 13,
//     paddingHorizontal: 12,
//     borderRadius: 8,
//   },
//   optionRowSelected: { backgroundColor: THEME.primaryLight },
//   optionText: {
//     fontSize: 14,
//     fontWeight: '500',
//     color: THEME.text,
//     flex: 1,
//     marginRight: 8,
//   },
//   optionTextSelected: { color: THEME.primary, fontWeight: '700' },
//   optionCheck: { fontSize: 15, color: THEME.primary, fontWeight: '700' },
//   optionSeparator: {
//     height: 1,
//     backgroundColor: '#f2f2f2',
//     marginHorizontal: 8,
//   },
// });

// export default CompanySelectionScreen;
