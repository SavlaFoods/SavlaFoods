import React, { useCallback, useState } from 'react';
import {
  Dimensions,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Alert,
  BackHandler,
} from 'react-native';
// Import Icons from react-native-vector-icons instead of Expo
import Icon from 'react-native-vector-icons/MaterialIcons';
import ProfileMenu from '../screens/ProfileMenu';
import {
  CommonActions,
  useFocusEffect,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { getSecureOrAsyncItem } from '../utils/migrationHelper';

import { useAuthorization } from '../contexts/AuthorizationContext';
import { getSecureItem, setSecureItem } from '../utils/secureStorage';

const { width } = Dimensions.get('window');

type HeaderProps = {
  displayName: string | null;
  cartItemCount: number;
  onAccountSwitch?: () => void;
  onCartPress?: () => void;
  appVersion?: string;
};

const Header: React.FC<HeaderProps> = ({
  displayName,
  cartItemCount,
  onAccountSwitch,
  onCartPress,
  appVersion = 'v-livetest',
}) => {
  const navigation = useNavigation<any>();
  const route = useRoute();
  const { hasModuleAccess } = useAuthorization();

  const isHomeRoute = route.name === 'HomeScreen' || route.name === 'Home';
  const [openedFromDashboard, setOpenedFromDashboard] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!isHomeRoute) {
        setOpenedFromDashboard(false);
        return;
      }
      let active = true;
      getSecureItem('openedFromDashboard').then(v => {
        if (active) setOpenedFromDashboard(v === '1');
      });
      return () => {
        active = false;
      };
    }, [isHomeRoute]),
  );

  const showDashboardBack = isHomeRoute && openedFromDashboard;
  const handleDashboardBack = async () => {
    await setSecureItem('openedFromDashboard', '0');
    let root: any = navigation;
    while (root.getParent?.()) root = root.getParent();

    if (root.canGoBack?.()) {
      // pops Main -> lands on the existing SelectCustomerScreen
      root.goBack();
    } else {
      // fallback (e.g. app restored straight into Home): rebuild the stack
      root.dispatch(
        CommonActions.reset({
          index: 1,
          routes: [
            { name: 'InternalDashboardScreen' },
            { name: 'SelectCustomerScreen' }, // <- must match your registered route name
          ],
        }),
      );
    }
  };

  const handleBackPress = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('BottomTabNavigator', { screen: 'Home' }); // ✅ fixed
    }
  };

  const handleLogoPress = () => {
    if (route.name === 'Orders' || route.name === 'OrdersHome') {
      navigation.navigate('BottomTabNavigator', { screen: 'Home' }); // ✅ fixed
    }
  };

  const handleCartPress = async () => {
    // if a parent screen passed its own handler, keep using it
    if (onCartPress) {
      onCartPress();
      return;
    }
    // already on the cart, do nothing
    if (route.name === 'PlaceOrderScreen') return;

    const customerID = await getSecureOrAsyncItem('customerID');
    navigation.navigate('PlaceOrderScreen', {
      selectedItems: [],
      shouldRefresh: true,
      customerID,
    });
  };

  // Determine if we should show back button
  const showBackButton =
    showDashboardBack ||
    (route.name !== 'HomeScreen' &&
      route.name !== 'Home' &&
      route.name !== 'Orders' &&
      route.name !== 'OrdersHome');

  // Only show clickable logo on Orders screens
  const isOnOrdersScreen =
    route.name === 'Orders' || route.name === 'OrdersHome';

  return (
    <View style={styles.header}>
      <View style={styles.leftSection}>
        {showBackButton ? (
          <>
            <TouchableOpacity
              onPress={
                showDashboardBack ? handleDashboardBack : handleBackPress
              }
              style={styles.backButton}
            >
              <Icon name="keyboard-arrow-left" size={25} color="#007BFA" />
            </TouchableOpacity>
            <View style={styles.logoContainer}>
              {isOnOrdersScreen ? (
                <TouchableOpacity onPress={handleLogoPress}>
                  <Image
                    source={require('../assets/SavlaLogo.jpg')}
                    style={styles.logo}
                  />
                </TouchableOpacity>
              ) : (
                <Image
                  source={require('../assets/SavlaLogo.jpg')}
                  style={styles.logo}
                />
              )}
              <Text style={styles.versionText}>{appVersion}</Text>
            </View>
          </>
        ) : (
          <View style={styles.logoContainer}>
            {isOnOrdersScreen ? (
              <TouchableOpacity onPress={handleLogoPress}>
                <Image
                  source={require('../assets/SavlaLogo.jpg')}
                  style={styles.logo}
                />
              </TouchableOpacity>
            ) : (
              <Image
                source={require('../assets/SavlaLogo.jpg')}
                style={styles.logo}
              />
            )}
            <Text style={styles.versionText}>{appVersion}</Text>
          </View>
        )}
      </View>

      <View style={styles.centerSection}>
        <Text style={styles.headerTitle}>{displayName || 'Loading...'}</Text>
      </View>

      <View style={styles.rightSection}>
        {hasModuleAccess(1) && (
          <TouchableOpacity onPress={handleCartPress} style={styles.iconButton}>
            <View style={styles.iconContainer}>
              <Icon
                name="shopping-cart"
                size={25}
                color="#63A1D8"
                style={{ fontFamily: 'MaterialIcons' }}
              />
              {cartItemCount > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{cartItemCount}</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        )}

        {/* <TouchableOpacity
          onPress={onAccountSwitch}
          style={styles.iconButton}
        >
          <Icon name="person" size={25} color="#007BFA" />
        </TouchableOpacity> */}

        <ProfileMenu
          displayName={displayName}
          onAccountSwitch={onAccountSwitch}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    height: 65,
    alignItems: 'center',
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    width: 95,
    marginLeft: 0,
  },
  backButton: {
    position: 'relative',
    left: 0,
    marginRight: 4,
    padding: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerSection: {
    flex: 1,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    width: 90,
    gap: 12,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginLeft: 0,
  },
  logo: {
    width: 45,
    height: 45,
    resizeMode: 'contain',
  },
  versionText: {
    fontSize: 10,
    color: '#007BFA',
    fontWeight: 'bold',
    marginLeft: 6,
    marginBottom: 0,
  },
  headerTitle: {
    fontSize: 16,
    // color: '#007BFA',
    color: '#63A1D8',
    // fontWeight: 'bold'
    fontWeight: '800',
    textAlign: 'center',
    maxWidth: width - 200,
  },
  iconButton: {
    padding: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    width: 25,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    right: -4,
    top: -4,
    backgroundColor: 'red',
    borderRadius: 25,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default Header;
