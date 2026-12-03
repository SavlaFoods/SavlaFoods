import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Dimensions,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Animated,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  InputAccessoryView,
} from 'react-native';
import {
  useNavigation,
  useRoute,
  RouteProp,
  useFocusEffect,
  CommonActions,
} from '@react-navigation/native';
import { NavigationProp } from '@react-navigation/native';
import { getSecureItem, setSecureItem } from '../utils/secureStorage';
import { getSecureOrAsyncItem } from '../utils/migrationHelper';
import apiClient from '../utils/apiClient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { MainStackParamList, RootStackParamList } from '../type/type';
import { API_ENDPOINTS, BASE_IMAGE_PATH } from '../config/api.config';
import {
  fetchImageMappings,
  formatImageName,
  getCategoryImage,
  getSubcategoryImage,
  ImageMapping,
} from '../utils/imageRegistry';
import Carousel from '../components/Carousel';
import { useCart } from '../contexts/CartContext';
import { useDisplayName } from '../contexts/DisplayNameContext';
import { LayoutWrapper } from '../components/AppLayout';
import QuantitySelectorModal from '../components/QuantitySelectorModal';
import { useNetwork } from '../contexts/NetworkContext';
import {
  useIsStockViewerOnly,
  useCanAddToCart,
} from '../contexts/AuthorizationContext';
import { consumePendingLotSearch } from '../utils/pendingLotSearch';

// interface HomeScreenParams {
//   initialLogin?: boolean;
//   customerID?: string;
//   switchedAccount?: boolean;
//   newCustomerId?: string;
// }

interface HomeScreenParams {
  initialLogin?: boolean;
  customerID?: string;
  switchedAccount?: boolean;
  newCustomerId?: string;
  fromDashboard?: boolean; // NEW
}
type CategoryItem = {
  imageUrl: any;
  customerID: string;
  CATID: string;
  CATCODE: string;
  CATDESC: string;
  categoryImage: string;
  subcategoryImage: string;
};

type SearchResultItem = {
  QUANTITY: number;
  LOT_NO: string;
  ITEM_MARKS: string;
  VAKAL_NO: string;
  BATCH_NO: string;
  AVAILABLE_QTY: number;
  Quantity: number;
  BOX_QUANTITY: number;
  EXPIRY_DATE?: string;
  REMARKS?: string;
  STATUS?: string;
  UNIT_NAME: string;
  ITEM_ID: string;
  ITEM_CODE: string;
  ITEM_NAME: string;
  DESCRIPTION: string;
  ITEM_CATEG_ID: string;
  ITEM_CATEG_CODE: string;
  ITEM_CATEG_NAME: string;
  ITEM_SUB_CATEGORY_ID: string;
  SUB_CATEGORY_CODE: string;
  SUB_CATEGORY_NAME: string;
  CATEGORY_IMAGE_NAME: string;
  SUBCATEGORY_IMAGE_NAME: string;
  imageUrl?: any;
  REQUESTED_QTY?: number; // ADD THIS
  ORDER_COUNT?: number; // ADD THIS
  ORDER_NOS?: string;
};

const { width } = Dimensions.get('window');

const HomeScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<MainStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'HomeScreen'>>();
  const [CustomerID, setCustomerID] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const { displayName, setDisplayName } = useDisplayName();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [filteredCategories, setFilteredCategories] = useState<CategoryItem[]>(
    [],
  );
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showAllCards, setShowAllCards] = useState(false);
  const [imageMappings, setImageMappings] = useState<{
    categories: ImageMapping[];
    subcategories: ImageMapping[];
  }>({ categories: [], subcategories: [] });
  const [fadeAnim] = useState(new Animated.Value(1));
  const [cartAnimations, setCartAnimations] = useState<{
    [key: string]: Animated.Value;
  }>({});
  const [isModalVisible, setModalVisible] = useState(false);
  const [selectedStockItem, setSelectedStockItem] = useState<{
    item_id: number;
    item_name: string;
    lot_no: string;
    available_qty: number;
    quantity: number;
    box_quantity: number;
    unit_name: string;
    vakal_no: string;
    customerID?: string | number;
    item_marks: string;
  } | null>(null);
  const { isConnected, addRetryCallback, removeRetryCallback } = useNetwork();
  const [wasDisconnected, setWasDisconnected] = useState(false);
  const isStockViewerOnly = useIsStockViewerOnly();
  const canAddToCart = useCanAddToCart();
  const [loadingCategories, setLoadingCategories] = useState(true);
  const { cartItems, clearCart } = useCart() || {};
  const cartItemCount = cartItems?.length || 0;
  const [refreshing, setRefreshing] = useState(false);

  const [isNumericKeyboard, setIsNumericKeyboard] = useState(false);
  const searchInputRef = useRef<TextInput>(null);

  const [searchKey, setSearchKey] = useState(0);
  const [autoFocusSearch, setAutoFocusSearch] = useState(false);

  const KB_BAR_HEIGHT = 48;
  const containerRef = useRef<View>(null);
  const [barTop, setBarTop] = useState<number | null>(null);

  type CategoriesState = 'ok' | 'empty' | 'offline' | 'error';
  const [categoriesState, setCategoriesState] = useState<CategoriesState>('ok');

  // Internal users arrive from the dashboard; customers never get this flag
  const fromDashboard = !!route.params?.fromDashboard;
  const [isInternalUser, setIsInternalUser] = useState(false);

  const [pendingLot, setPendingLot] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      getSecureItem('internalLoginName').then(v => setIsInternalUser(!!v));
    }, []),
  );
  const goToDashboard = useCallback(async () => {
    Keyboard.dismiss();
    await setSecureItem('openedFromDashboard', '0');
    let root: any = navigation;
    while (root.getParent?.()) root = root.getParent();
    root.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: 'InternalDashboardScreen' }],
      }),
    );
  }, [navigation]);

  useEffect(() => {
    const showEvt =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const show = Keyboard.addListener(showEvt, e => {
      containerRef.current?.measureInWindow((_x, y) => {
        setBarTop(e.endCoordinates.screenY - KB_BAR_HEIGHT - y);
      });
    });
    const hide = Keyboard.addListener(hideEvt, () => {
      if (!isTogglingKeyboard.current) setBarTop(null);
    });

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // useFocusEffect(
  //   useCallback(() => {
  //     if (!consumeSearchFocus()) return;

  //     // start with a clean search
  //     setSearchQuery('');
  //     setSearchResults([]);

  //     setIsNumericKeyboard(true); // open the number keypad for lot no entry
  //     setAutoFocusSearch(true);
  //     setSearchKey(k => k + 1); // remount TextInput so autoFocus fires
  //   }, []),
  // );

  // Lot coming from SelectCustomerScreen: show it in the search bar right away
  useFocusEffect(
    useCallback(() => {
      const lot = consumePendingLotSearch();
      if (!lot) return;
      setSearchQuery(lot); // lot appears in the search bar
      setSearchResults([]);
      setIsNumericKeyboard(true);
      setPendingLot(lot); // search runs once CustomerID is ready
    }, []),
  );

  const [showDashboardBack, setShowDashboardBack] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getSecureItem('openedFromDashboard').then(v => {
        if (active) setShowDashboardBack(v === '1' || fromDashboard);
      });
      return () => {
        active = false;
      };
    }, [fromDashboard]),
  );
  // backup in case autoFocus is swallowed during the screen transition
  useEffect(() => {
    if (searchKey === 0) return;
    const t = setTimeout(() => {
      if (!searchInputRef.current?.isFocused()) searchInputRef.current?.focus();
    }, 400);
    return () => clearTimeout(t);
  }, [searchKey]);

  const isTogglingKeyboard = useRef(false);

  const toggleKeyboardType = () => {
    isTogglingKeyboard.current = true;
    setIsNumericKeyboard(prev => !prev);
  };

  // runs after the new keyboardType has been rendered
  useEffect(() => {
    if (!isTogglingKeyboard.current) return;

    searchInputRef.current?.blur();
    const t = setTimeout(() => {
      searchInputRef.current?.focus();
      isTogglingKeyboard.current = false;
    }, 50);

    return () => clearTimeout(t);
  }, [isNumericKeyboard]);

  const handleClearSearch = () => {
    handleSearch(''); // clears query, search results and restores categories
    searchInputRef.current?.focus();
  };

  // Handle back button press to prevent navigation to login screen

  const onRefresh = async () => {
    if (!CustomerID) return;

    setRefreshing(true);
    await fetchCategories(CustomerID);
    setRefreshing(false);
  };

  const handleAccountSwitch = useCallback(() => {
    setCategories([]);
    setFilteredCategories([]);
    setSearchResults([]);
    fetchCustomerID();
  }, []);

  const fetchCustomerID = useCallback(async () => {
    try {
      const storedId = await getSecureOrAsyncItem('customerID');

      if (storedId) {
        setCustomerID(storedId);
        fetchCategories(storedId);
      } else {
        interface CustomerResponse {
          customerID: string;
          displayName?: string;
        }
        const response = await apiClient.get<CustomerResponse>(
          API_ENDPOINTS.GET_CUSTOMER_ID,
        );
        const newId = response.customerID;
        if (newId) {
          await setSecureItem('customerID', newId);
          setCustomerID(newId);
          fetchCategories(newId);
        }
      }
    } catch (error) {
      console.error('Error fetching CustomerID:', error);
      Alert.alert('Error', 'Failed to fetch customer ID');
    }
  }, []);

  // Remove fetchDisplayName function and its useEffect call
  // Display name is now handled by DisplayNameContext

  const fetchCategories = useCallback(async (customerId: string) => {
    setLoadingCategories(true);

    try {
      interface CategoryResponse {
        output: CategoryItem[];
      }

      const response = await apiClient.post<CategoryResponse>(
        API_ENDPOINTS.ITEM_CATEGORIES,
        { CustomerID: customerId },
        { timeout: 10000 },
      );

      if (response?.output && response.output.length > 0) {
        const uniqueCategories = response.output.reduce(
          (acc: CategoryItem[], current: CategoryItem) => {
            const exists = acc.find(item => item.CATID === current.CATID);

            if (!exists) {
              return [
                ...acc,
                {
                  ...current,
                  categoryImage: formatImageName(current.CATID, true),
                  imageUrl: getCategoryImage(current.CATID),
                },
              ];
            }

            return acc;
          },
          [],
        );

        const sortedCategories = [...uniqueCategories].sort((a, b) =>
          a.CATDESC.localeCompare(b.CATDESC),
        );

        setCategories(sortedCategories);
        setFilteredCategories(sortedCategories);
      } else {
        setCategories([]);
        setFilteredCategories([]);
      }
    } catch (error: any) {
      const status = error.response?.status;

      if (status === 404) {
        // keep the warning so a wrong URL doesn't get hidden
        console.warn('Categories 404:', error.config?.url);
        setCategoriesState('empty');
      } else if (!error.response) {
        setCategoriesState('offline'); // no response = network/timeout
      } else {
        console.error('Categories failed:', status, error.message);
        setCategoriesState('error');
      }

      setCategories([]);
      setFilteredCategories([]);
    } finally {
      setLoadingCategories(false);
    }
  }, []);

  const searchItems = useCallback(
    async (searchTerm: string) => {
      if (!CustomerID || !searchTerm.trim()) {
        setSearchResults([]);
        return;
      }

      setIsSearching(true);
      try {
        interface SearchResponse {
          success: boolean;
          data: SearchResultItem[];
        }

        const response = await apiClient.post<SearchResponse>(
          API_ENDPOINTS.SEARCH_ITEMS,
          {
            searchTerm: searchTerm,
            CustomerID: CustomerID,
            includeStockDetails: true,
          },
          { timeout: 10000 },
        );

        if (response?.success && response?.data) {
          const resultsWithImages = response.data.map((item: any) => ({
            ...item,
            Quantity:
              item.Quantity ??
              item.QUANTITY ??
              item.AVAILABLE_QTY ??
              item.available_qty ??
              0,
            BOX_QUANTITY:
              item.BOX_QUANTITY ?? item.box_quantity ?? item.Box_Quantity ?? 0,
            AVAILABLE_QTY:
              item.AVAILABLE_QTY ?? item.available_qty ?? item.Quantity ?? 0,
            REQUESTED_QTY:
              item.REQUESTED_QTY ??
              item.TOTAL_REQUESTED_QTY ??
              item.requested_qty ??
              0,
            ORDER_COUNT: item.ORDER_COUNT ?? item.order_count ?? 0,
            ORDER_NOS: item.ORDER_NOS ?? item.order_nos ?? null,
            imageUrl: getCategoryImage(item.ITEM_CATEG_ID),
          }));

          const animations: { [key: string]: Animated.Value } = {};
          resultsWithImages.forEach((item: { LOT_NO: any }) => {
            animations[item.LOT_NO || ''] = new Animated.Value(0);
          });
          setCartAnimations(animations);

          setSearchResults(resultsWithImages);
        } else {
          setSearchResults([]);
        }
      } catch (error) {
        console.error('Error searching items:', error);
        Alert.alert('Error', 'Failed to search items');
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    },
    [CustomerID],
  );

  useEffect(() => {
    if (!pendingLot || !CustomerID) return;
    searchItems(pendingLot);
    setPendingLot(null);
  }, [pendingLot, CustomerID, searchItems]);

  // must come AFTER `const searchItems = useCallback(...)`
  const lotHandledNonce = useRef<number | null>(null);

  // Lot search arriving from SelectCustomerScreen (must stay AFTER `searchItems`)
  useEffect(() => {
    const p: any = route.params; // read as any, so no change to type.ts is needed
    const lot = p?.searchLotNo;
    const nonce = p?.searchNonce;

    if (!lot || nonce == null || !CustomerID) return;
    if (lotHandledNonce.current === nonce) return; // run once per selection
    // only search once CustomerID is the customer that was picked
    if (p?.newCustomerId && String(p.newCustomerId) !== String(CustomerID))
      return;

    lotHandledNonce.current = nonce;
    setSearchQuery(String(lot));
    setIsNumericKeyboard(true);
    searchItems(String(lot));
  }, [route.params, CustomerID, searchItems]);

  const handleCartPress = useCallback(() => {
    // Close modal if open
    setModalVisible(false);
    setSelectedStockItem(null);

    if (CustomerID) {
      setTimeout(() => {
        navigation.navigate('PlaceOrderScreen', {
          selectedItems: [],
          shouldRefresh: true,
          customerID: CustomerID,
        });
      }, 200); // small delay prevents flicker
    }
  }, [CustomerID, navigation]);

  const handleAddToCart = (item: SearchResultItem) => {
    if (!item.LOT_NO) {
      Alert.alert('Error', 'Invalid Lot Number');
      return;
    }

    Animated.timing(cartAnimations[item.LOT_NO], {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    setSelectedStockItem({
      item_id: Number(item.ITEM_ID),
      item_name: item.ITEM_NAME,
      lot_no: item.LOT_NO,
      available_qty: item.AVAILABLE_QTY || 0,
      quantity: item.Quantity || 0,
      box_quantity: item.BOX_QUANTITY || 0,
      unit_name: item.UNIT_NAME || '',
      customerID: CustomerID || undefined,
      vakal_no: item.VAKAL_NO || '',
      item_marks: item.ITEM_MARKS || '',
    });

    setModalVisible(true);
  };

  const formatQuantity = (quantity: any) => {
    const num = Number(quantity);
    if (isNaN(num) || quantity === null || quantity === undefined) return 'N/A';
    return num.toLocaleString();
  };

  const getNetQuantity = (item: SearchResultItem) =>
    (Number(item.Quantity) || 0) - (Number(item.REQUESTED_QTY) || 0);

  const renderKeyboardBar = () => (
    <View style={styles.keyboardBar}>
      <TouchableOpacity
        style={styles.kbIconBtn}
        onPress={toggleKeyboardType}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Icon
          name={isNumericKeyboard ? 'keyboard' : 'dialpad'}
          size={26}
          color="#333333"
        />
      </TouchableOpacity>

      <TouchableOpacity
        onPress={Keyboard.dismiss}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Text style={styles.kbDoneText}>Done</Text>
      </TouchableOpacity>
    </View>
  );

  const renderCardItem = useCallback(
    ({ item }: { item: CategoryItem }) => {
      return (
        <TouchableOpacity
          style={styles.card}
          onPress={() =>
            navigation.navigate('SubCategory', {
              category: item.CATDESC,
              categoryId: item.CATID,
              customerID: CustomerID || item.customerID,
              subcategoryImage: item.subcategoryImage,
            })
          }
        >
          <View style={styles.imageContainer}>
            <Image
              source={item.imageUrl}
              style={styles.cardImage}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.cardText}>{item.CATDESC}</Text>
        </TouchableOpacity>
      );
    },
    [navigation, CustomerID],
  );

  const renderSearchItem = useCallback(
    ({ item, index }: { item: SearchResultItem; index: number }) => {
      return (
        <Animated.View
          style={[
            styles.stockCard,
            {
              opacity: fadeAnim,
              transform: [
                {
                  translateY: fadeAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [50, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.stockHeader}>
            <View style={styles.lotNoContainer}>
              <Text style={styles.lotNoLabel}>LOT NO:</Text>
              <TouchableOpacity
                style={styles.lotNoValueContainer}
                onPress={() => {
                  if (CustomerID) {
                    navigation.navigate('LotReportScreen' as any, {
                      lotNo: item.LOT_NO,
                      itemId: item.ITEM_ID,
                      customerID: CustomerID,
                    });
                  } else {
                    Alert.alert('Error', 'Customer ID not available');
                  }
                }}
              >
                <Text style={styles.lotNoValue}>{item.LOT_NO || 'N/A'}</Text>
              </TouchableOpacity>
            </View>
            {canAddToCart && (
              <Animated.View
                style={[
                  styles.addToCartContainer,
                  {
                    transform: [
                      {
                        scale:
                          cartAnimations[item.LOT_NO]?.interpolate({
                            inputRange: [0, 0.5, 1],
                            outputRange: [1, 1.2, 1],
                          }) || 1,
                      },
                    ],
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.addToCartButton}
                  onPress={() => handleAddToCart(item)}
                >
                  <Image
                    source={require('../assets/images/cart.png')}
                    style={{ width: 32, height: 32, alignSelf: 'center' }}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
              </Animated.View>
            )}
          </View>

          <View style={styles.itemNameContainer}>
            <Text style={styles.itemNameText} numberOfLines={2}>
              {item.ITEM_NAME}
            </Text>
            <Text style={styles.categoryText}>{item.ITEM_CATEG_NAME}</Text>
          </View>

          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Unit Name</Text>
                <Text style={styles.detailValue}>{item.UNIT_NAME || ''}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Vakal No:</Text>
                <Text style={styles.detailValue}>{item.VAKAL_NO || ''}</Text>
              </View>
            </View>
            <View style={styles.detailRow}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Item Marks</Text>
                <Text style={styles.detailValue}>{item.ITEM_MARKS || ''}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Balance Qty</Text>
                <Text style={styles.detailValue}>
                  {formatQuantity(item.Quantity)}
                </Text>
              </View>
            </View>
            <View style={styles.detailRow}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Ordered Qty</Text>
                <Text style={styles.detailValue}>
                  {formatQuantity(item.REQUESTED_QTY)}
                </Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Net Qty</Text>
                <Text style={styles.detailValue}>
                  {formatQuantity(getNetQuantity(item))}
                </Text>
              </View>
            </View>
            <View style={styles.detailRow}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Remarks</Text>
                <Text style={styles.detailValue}>{item.REMARKS || ''}</Text>
              </View>
              <View style={styles.detailItem} />
            </View>
          </View>
        </Animated.View>
      );
    },
    [navigation, CustomerID, fadeAnim, cartAnimations, canAddToCart],
  );

  const handleSearch = useCallback(
    (text: string) => {
      setSearchQuery(text);

      if (text.trim() === '') {
        setSearchResults([]);
        setFilteredCategories(categories);
      } else {
        searchItems(text);
      }
    },
    [categories, searchItems],
  );

  const EMPTY_MESSAGES = {
    empty: {
      icon: 'inventory-2',
      title: 'No categories available',
      subtitle:
        'There are no items available for your account at the moment. Please check back later.',
    },
    offline: {
      icon: 'wifi-off',
      title: 'No internet connection',
      subtitle: 'Please check your connection and pull down to try again.',
    },
    error: {
      icon: 'error-outline',
      title: 'Something went wrong',
      subtitle:
        "We couldn't load the categories right now. Please pull down to refresh and try again.",
    },
  } as const;

  const handleSearchSubmit = () => {
    if (searchQuery.trim()) {
      searchItems(searchQuery);
    }
  };

  useEffect(() => {
    const initializeData = async () => {
      try {
        let id: string | null = null;

        if (route.params?.switchedAccount && route.params?.newCustomerId) {
          id = route.params.newCustomerId;
        } else if (route.params?.initialLogin && route.params?.customerID) {
          id = route.params.customerID;
        } else {
          id = await getSecureOrAsyncItem('customerID');
        }

        if (id) {
          setCustomerID(id);
          fetchCategories(id);
        }
      } catch (error) {
        console.error('Error initializing data:', error);
        Alert.alert('Error', 'Failed to initialize data');
      }
    };

    initializeData();
  }, [
    route.params?.switchedAccount,
    route.params?.newCustomerId,
    fetchCustomerID,
    fetchCategories,
  ]);

  useEffect(() => {
    if (route.params?.switchedAccount && route.params?.newCustomerId) {
      setCustomerID(route.params.newCustomerId);
      fetchCategories(route.params.newCustomerId);
    }
  }, [route.params?.switchedAccount, route.params?.newCustomerId]);

  useEffect(() => {
    const loadImageMappings = async () => {
      const mappings = await fetchImageMappings();
      setImageMappings(mappings);
    };
    loadImageMappings();
  }, []);

  useEffect(() => {
    if (CustomerID) {
      const refreshData = () => {
        // console.log('Network restored, refreshing home screen data...');
        fetchCategories(CustomerID);
        if (searchQuery.trim()) {
          searchItems(searchQuery);
        }
      };

      addRetryCallback('homescreen-refresh', refreshData);
      return () => removeRetryCallback('homescreen-refresh');
    }
  }, [
    CustomerID,
    searchQuery,
    addRetryCallback,
    removeRetryCallback,
    fetchCategories,
    searchItems,
  ]);

  useEffect(() => {
    if (isConnected === false) {
      setWasDisconnected(true);
    } else if (isConnected === true && wasDisconnected) {
      setWasDisconnected(false);
    }
  }, [isConnected, wasDisconnected]);

  return (
    <>
      <LayoutWrapper showTabBar={false} route={route}>
        {/* ☝️ Keep showTabBar=false here since native tab bar handles it */}
        <View style={styles.container} ref={containerRef} collapsable={false}>
          {Platform.OS === 'ios' && (
            <InputAccessoryView nativeID="noAccessory">
              <View />
            </InputAccessoryView>
          )}
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
          >
            <View style={styles.searchContainer}>
              {/* TEMP TEST: always show */}

              <TouchableOpacity
                activeOpacity={0.9}
                style={styles.searchInputContainer}
                onPress={handleSearchSubmit}
              >
                <TextInput
                  ref={searchInputRef}
                  key={searchKey}
                  style={styles.searchInput}
                  autoFocus={autoFocusSearch}
                  placeholder="Search lot no, item marks, vakal no.."
                  placeholderTextColor={'#999'}
                  value={searchQuery}
                  onChangeText={handleSearch}
                  onSubmitEditing={handleSearchSubmit}
                  keyboardType={isNumericKeyboard ? 'number-pad' : 'default'}
                  keyboardAppearance="light"
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  textAlignVertical="center"
                  numberOfLines={1}
                />

                {isSearching ? (
                  <ActivityIndicator
                    size="small"
                    color="#F48221"
                    style={styles.searchIcon}
                  />
                ) : searchQuery.length > 0 ? (
                  <TouchableOpacity
                    style={styles.searchIcon}
                    onPress={handleClearSearch}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Icon name="close" size={22} color="#555" />
                  </TouchableOpacity>
                ) : (
                  <View style={styles.searchIcon} pointerEvents="none">
                    <Icon name="search" size={24} color="#555" />
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>

          {/* Content outside KeyboardAvoidingView */}
          {!searchQuery.trim() ? (
            <>
              <Carousel />
              <View style={styles.headingContainer}>
                <Text style={styles.headingText}>Categories</Text>
                <TouchableOpacity
                  onPress={() => setShowAllCards(!showAllCards)}
                ></TouchableOpacity>
              </View>
              <FlatList
                data={
                  showAllCards
                    ? filteredCategories
                    : filteredCategories.slice(0, 6)
                }
                renderItem={renderCardItem}
                numColumns={2}
                keyExtractor={item => item.CATID}
                contentContainerStyle={styles.cardContainer}
                scrollEnabled={true}
                refreshing={refreshing}
                onRefresh={onRefresh}
                ListEmptyComponent={
                  <View style={styles.emptyMessage}>
                    {loadingCategories ? (
                      <ActivityIndicator size="large" color="#F48221" />
                    ) : (
                      (() => {
                        const key =
                          isConnected === false
                            ? 'offline'
                            : categoriesState === 'ok'
                            ? 'error'
                            : categoriesState;
                        const msg =
                          EMPTY_MESSAGES[key as keyof typeof EMPTY_MESSAGES];
                        return (
                          <>
                            <Icon name={msg.icon} size={48} color="#999" />
                            <Text style={styles.emptyTitle}>{msg.title}</Text>
                            <Text style={styles.emptySubtitle}>
                              {msg.subtitle}
                            </Text>
                          </>
                        );
                      })()
                    )}
                  </View>
                }
              />
            </>
          ) : (
            <>
              <View style={styles.headingContainer}>
                <Text style={styles.headingText}>Search Results</Text>
                <Text style={styles.resultCountText}>
                  {searchResults.length} items found
                </Text>
              </View>
              <FlatList
                data={searchResults}
                renderItem={renderSearchItem}
                numColumns={1}
                keyExtractor={(item, index) =>
                  `${item.ITEM_ID}-${item.LOT_NO}-${index}`
                }
                style={{ flex: 1 }}
                contentContainerStyle={[
                  styles.cardContainer,
                  searchResults.length === 0 && styles.emptyContainer,
                ]}
                scrollEnabled={true}
                ListEmptyComponent={
                  <View style={styles.emptyMessage}>
                    {isSearching ? (
                      <ActivityIndicator size="large" color="#F48221" />
                    ) : (
                      <Text>No items found matching your search</Text>
                    )}
                  </View>
                }
              />
            </>
          )}

          {barTop !== null && (
            <View style={[styles.kbBarWrapper, { top: barTop }]}>
              {renderKeyboardBar()}
            </View>
          )}
        </View>
      </LayoutWrapper>

      {selectedStockItem && (
        <QuantitySelectorModal
          isVisible={isModalVisible}
          item={selectedStockItem}
          onClose={() => {
            setModalVisible(false);
            setSelectedStockItem(null);
          }}
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  searchInput: {
    flex: 1,
    height: 40,
    paddingLeft: 15,
    paddingRight: 50, // text never runs under the icon area
    paddingVertical: 0,
    textAlignVertical: 'center',
    fontSize: 14,
    // removed: width: '85%'
  },
  searchIcon: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 50,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff', // solid white hides the system caps indicator
    borderTopRightRadius: 20,
    borderBottomRightRadius: 20,
    zIndex: 2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageContainer: {
    width: '100%',
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    overflow: 'hidden',
  },
  cardContainer: {
    paddingHorizontal: 10,
    paddingBottom: 10,
    minHeight: 200,
  },
  card: {
    width: (width - 40) / 2,
    margin: 5,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    minHeight: 150,
  },
  cardImage: {
    width: '100%',
    height: 100,
    resizeMode: 'cover',
    borderRadius: 5,
  },
  cardText: {
    marginTop: 5,
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  headingContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginTop: 0,
  },
  headingText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  moreText: {
    fontSize: 16,
    color: '#F48221',
    fontWeight: 'bold',
  },
  emptyMessage: {
    alignItems: 'center',
    padding: 20,
  },
  resultCountText: {
    color: '#666',
    fontSize: 14,
  },
  stockCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    margin: 8,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  stockHeader: {
    flexDirection: 'row',
    padding: 10,
    marginBottom: 5,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  lotNoContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  lotNoLabel: {
    color: 'black',
    fontSize: 16,
    fontWeight: 'bold',
    marginRight: 4,
  },
  lotNoValueContainer: {
    backgroundColor: '#F48221',
    borderRadius: 4,
    padding: 6,
    minWidth: '30%',
  },
  lotNoValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  detailsContainer: {
    padding: 12,
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  detailItem: {
    flex: 1,
    marginHorizontal: 4,
  },
  detailLabel: {
    color: '#F48221',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  detailValue: {
    color: '#1F2937',
    fontSize: 14,
    fontWeight: '500',
  },
  addToCartContainer: {
    marginLeft: 8,
  },
  addToCartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 5,
    paddingVertical: 5,
    elevation: 3,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
  },
  highlightedCard: {
    borderWidth: 2,
    borderColor: '#F48221',
  },
  highlightedText: {
    fontWeight: 'bold',
  },
  itemNameContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  itemNameText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#007BFA',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 10,
  },

  emptySubtitle: {
    marginTop: 6,
    fontSize: 14,
    color: '#777',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  keyboardToggle: {
    position: 'absolute',
    right: 49,
    width: 36,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyboardBar: {
    height: 48,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 16,
    backgroundColor: '#F2F2F7',
    borderTopWidth: 1,
    borderTopColor: '#D1D1D6',
  },
  kbIconBtn: {
    marginRight: 24,
    padding: 4,
  },
  kbDoneText: {
    color: '#007AFF', // blue
    fontSize: 17,
    fontWeight: '600',
  },
  androidBarWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 48,
    zIndex: 999,
    elevation: 10,
  },
  kbBarWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 48,
    zIndex: 999,
    elevation: 10,
  },
  searchContainer: {
    flexDirection: 'row', // NEW
    alignItems: 'center', // NEW
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginBottom: 0,
    width: '100%',
  },
  searchInputContainer: {
    flex: 1, // was width: '100%'
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#777',
    paddingRight: 7,
  },
  backBtn: {
    // NEW
    marginRight: 10,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default HomeScreen;
