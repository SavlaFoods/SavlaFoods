//App.tsx
import React, { JSX, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  GestureHandlerRootView,
  TouchableOpacity,
} from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { migrateAllSecureKeys } from './src/utils/migrationHelper';

// Screens
import SplashScreen from './src/screens/SplashScreen';
import OtpVerificationScreen from './src/screens/OtpVerificationScreen';
import HomeScreen from './src/screens/HomeScreen';
import PlaceOrderScreen from './src/screens/PlaceOrderScreen';
import SubCategory from './src/screens/SubCategory';
import ItemDetailScreen from './src/screens/ItemDetailScreen';
import ItemDetailsExpanded from './src/screens/ItemDetailsExpanded';
import LotReportScreen from './src/screens/LotReportScreen';
import QuantitySelectorModal from './src/components/QuantitySelectorModal';

// Contexts
import { DisplayNameProvider } from './src/contexts/DisplayNameContext';
import { CartProvider } from './src/contexts/CartContext';
import { NotificationProvider } from './src/contexts/NotificationContext';
import { CustomerProvider } from './src/contexts/DisplayNameContext';
import { NetworkProvider } from './src/contexts/NetworkContext';

// Components
import OfflineNotice from './src/components/OfflineNotice.tsx';

// Types
import { RootStackParamList, MainStackParamList } from './src/type/type';

import BottomTabNavigator from './src/components/BottomTabNavigator';
import AuthorizedBottomTabNavigator from './src/components/AuthorizedBottomTabNavigator';

import OrderConfirmationScreen from './src/screens/OrderConfirmationScreen';
import OrderHistoryScreen from './src/screens/OrderHistoryScreen';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import OrderDetailsScreen from './src/screens/OrderDetailsScreen';
import PendingOrdersScreen from './src/screens/PendingOrdersScreen';
import EditOrderScreen from './src/components/EditOrderScreen.tsx';
import GrnDetailsScreen from './src/screens/GRNDetailsScreen.tsx';
import OutwardDetailsScreen from './src/screens/OutwardDetailsScreen.tsx';
import OutstandingReportScreen from './src/screens/Invoice/OutstandingReportScreen.tsx';
import InvoiceDetailsScreen from './src/screens/Invoice/InvoiceDetailsScreen.tsx';
// import ZeroStockReportScreen from './src/screens/stocks/ZeroStockReportScreen.tsx';
import { useRef } from 'react';
import { View, Alert } from 'react-native';
import type { NavigationContainerRef } from '@react-navigation/native';
import { useSessionTimeoutWatcher } from './src/hooks/useSessionTimeoutWatcher';

import {
  AuthorizationProvider,
  useAuthorization,
} from './src/contexts/AuthorizationContext';
import AlertScreen from './src/screens/Alert/AlertScreen.tsx';
// import CompanySelectionScreen from './src/screens/internal/CompanySelectionScreen.tsx';
import InternalDashboardScreen from './src/screens/internal/InternalDashboardScreen.tsx';
import LotSearchResultsScreen from './src/screens/internal/Supervisor/LotSearchResultsScreen.tsx';
import LotHistoryScreen from './src/screens/internal/Supervisor/LotHistoryScreen.tsx';
import SelectCustomerScreen from './src/screens/internal/SelectCustomerScreen.tsx';
import InternalTabs from './src/components/Internal/InternalTabs.tsx';

import FieldCollectionScreen from './src/screens/internal/Field Collector/FieldCollectionScreen.tsx';
import PendingInvoicesByCustomerScreen from './src/screens/internal/Field Collector/PendingInvoicesByCustomerScreen.tsx';
import SupervisorScreen from './src/screens/internal/Supervisor/SupervisorScreen.tsx';
import PartialPendingScreen from './src/screens/PartialPendingScreen.tsx';
import PreGRNScreen from '././src/screens/internal/Supervisor/PreGRNScreen.tsx'; // adjust path

const RootStack = createNativeStackNavigator<RootStackParamList>();
const MainStack = createNativeStackNavigator<any>();

const MainStackNavigator: React.FC = () => {
  return (
    // <CustomerProvider>
    <MainStack.Navigator>
      <MainStack.Screen
        name="BottomTabNavigator"
        component={AuthorizedBottomTabNavigator}
        options={{ headerShown: false }}
      />

      <MainStack.Screen
        name="PlaceOrderScreen"
        component={PlaceOrderScreen as unknown as React.ComponentType<any>}
        options={({ navigation }) => ({
          headerShown: true,
          title: 'Place Your Order',
          headerTitleAlign: 'center',

          // Header container styling
          headerStyle: {
            backgroundColor: '#FFFFFF', // same as your custom header
          },

          // Title styling
          headerTitleStyle: {
            fontSize: 20,
            fontWeight: 'bold',
            color: '#0284c7', // same blue you were using
          },

          // Remove default shadow (optional if you want clean flat look)
          headerShadowVisible: false,

          // Custom back button
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={{ marginLeft: 2 }}
            >
              <MaterialIcons name="arrow-back" size={24} color="#0284c7" />
            </TouchableOpacity>
          ),

          animation: 'slide_from_right',
        })}
      />

      <MainStack.Screen
        name="OrderConfirmationScreen"
        component={OrderConfirmationScreen}
        options={({ navigation }) => ({
          headerShown: true,
          title: 'Order Confirmation',
          headerTitleAlign: 'center',

          headerStyle: {
            backgroundColor: '#FFFFFF',
          },

          headerTitleStyle: {
            fontSize: 20,
            fontWeight: 'bold',
            color: '#0284c7',
          },

          headerShadowVisible: false, // removes default heavy shadow

          headerLeft: () => (
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={{
                marginLeft: 2,
                padding: 8,
                borderRadius: 8,
                backgroundColor: '#F8F7FF',
              }}
            >
              <MaterialIcons name="arrow-back" size={24} color="#0284c7" />
            </TouchableOpacity>
          ),
        })}
      />

      <MainStack.Screen
        name="GrnDetailsScreen"
        component={GrnDetailsScreen as unknown as React.ComponentType<any>}
        options={{ headerShown: false }}
      />

      <MainStack.Screen
        name="OutwardDetailsScreen"
        component={OutwardDetailsScreen as unknown as React.ComponentType<any>}
        options={{ headerShown: false }}
      />

      {/* <MainStack.Screen
          name="ZeroStockReportScreen"
          component={ZeroStockReportScreen}
          options={{headerShown: false}}
        /> */}

      <MainStack.Screen
        name="SubCategory"
        component={SubCategory as unknown as React.ComponentType<any>}
        options={{ headerShown: false }}
        // options={({route}) => ({
        //   title: route.params.category,
        // })}
      />
      <MainStack.Screen
        name="ItemDetailScreen"
        component={ItemDetailScreen as unknown as React.ComponentType<any>}
        options={{ headerShown: false }}
        // options={({route}) => ({
        //   title: route.params.subcategoryName,
        // })}
      />

      <MainStack.Screen
        name="OutstandingReportScreen"
        component={
          OutstandingReportScreen as unknown as React.ComponentType<any>
        }
        options={{ headerShown: false }}
        // options={({route}) => ({
        //   title: route.params.subcategoryName,
        // })}
      />

      <MainStack.Screen
        name="InvoiceDetailsScreen"
        component={InvoiceDetailsScreen as unknown as React.ComponentType<any>}
        options={{ headerShown: false }}
        // options={({route}) => ({
        //   title: route.params.subcategoryName,
        // })}
      />

      <MainStack.Screen
        name="OrderDetailsScreen"
        component={OrderDetailsScreen as unknown as React.ComponentType<any>}
        options={{ headerShown: false }}
        // options={({route}) => ({
        //   title: route.params.subcategoryName,
        // })}
      />
      <MainStack.Screen
        name="ItemDetailsExpanded"
        component={ItemDetailsExpanded as unknown as React.ComponentType<any>}
        options={{ headerShown: false }}
      />
      <MainStack.Screen
        name="LotReportScreen"
        component={LotReportScreen as unknown as React.ComponentType<any>}
        options={{ headerShown: false }}
      />

      <MainStack.Screen
        name="AlertScreen"
        component={AlertScreen}
        options={{ title: 'Alerts', headerShown: true }}
      />

      <MainStack.Screen
        name="PendingOrdersScreen"
        component={PendingOrdersScreen as unknown as React.ComponentType<any>}
        options={{ headerShown: false }}
      />

      <MainStack.Screen
        name="PartialPendingScreen"
        component={PartialPendingScreen as unknown as React.ComponentType<any>}
        options={{ headerShown: false }}
      />

      <MainStack.Screen
        name="EditOrderScreen"
        component={EditOrderScreen as unknown as React.ComponentType<any>}
        options={({ navigation }) => ({
          headerShown: true,
          title: 'Order Confirmation',
          headerTitleAlign: 'center',

          headerStyle: {
            backgroundColor: '#FFFFFF',
          },

          headerTitleStyle: {
            fontSize: 20,
            fontWeight: 'bold',
            color: '#0284c7',
          },

          headerShadowVisible: false, // removes default heavy shadow

          headerLeft: () => (
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={{
                marginLeft: 2,
                padding: 8,
                borderRadius: 8,
                backgroundColor: '#F8F7FF',
              }}
            >
              <MaterialIcons name="arrow-back" size={24} color="#0284c7" />
            </TouchableOpacity>
          ),
        })}
      />

      <MainStack.Screen
        name="OrderHistoryScreen"
        component={OrderHistoryScreen as unknown as React.ComponentType<any>}
        options={{ headerShown: false }}
      />
      {/* <RootStack.Screen
          name="HomeScreen"
          component={MainStackNavigator}
          options={{ headerShown: false }}
        /> */}
      <MainStack.Screen
        name="QuantitySelectorModal"
        component={QuantitySelectorModal as unknown as React.ComponentType<any>}
        options={{
          presentation: 'modal',
          title: 'Select Quantity',
        }}
      />
    </MainStack.Navigator>
    // </CustomerProvider>
  );
};

const SessionTimeoutWrapper: React.FC<{
  navigationRef: React.RefObject<NavigationContainerRef<RootStackParamList> | null>; // add | null here too
  children: React.ReactNode;
}> = ({ navigationRef, children }) => {
  const { clearAuthorization } = useAuthorization();

  const handleTimeout = () => {
    clearAuthorization();
    navigationRef.current?.reset({
      index: 0,
      routes: [{ name: 'OtpVerificationScreen' }],
    });
    Alert.alert(
      'Session Expired',
      'You have been logged out due to inactivity.',
    );
  };

  const { pingActivity } = useSessionTimeoutWatcher(handleTimeout);

  return (
    <View style={{ flex: 1 }} onTouchStart={pingActivity}>
      {children}
    </View>
  );
};

function App(): JSX.Element {
  const navigationRef =
    useRef<NavigationContainerRef<RootStackParamList> | null>(null);
  // Run migration when app starts
  useEffect(() => {
    const migrateData = async () => {
      try {
        const results = await migrateAllSecureKeys();
        console.log('Migration results:', results);
      } catch (error) {
        console.error('Error during migration:', error);
      }
    };

    migrateData();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthorizationProvider>
          <SessionTimeoutWrapper navigationRef={navigationRef}>
            <DisplayNameProvider>
              <NotificationProvider>
                <CartProvider>
                  <CustomerProvider>
                    <NetworkProvider>
                      <NavigationContainer ref={navigationRef}>
                        <RootStack.Navigator
                          initialRouteName="SplashScreen"
                          screenOptions={{
                            headerShown: false,
                            gestureEnabled: false,
                            contentStyle: { flex: 1 },
                          }}
                        >
                          <RootStack.Screen
                            name="SplashScreen"
                            component={SplashScreen}
                          />
                          <RootStack.Screen
                            name="OtpVerificationScreen"
                            component={OtpVerificationScreen}
                            options={{
                              headerShown: false,
                              gestureEnabled: false,
                            }}
                          />
                          <RootStack.Screen
                            name="Main"
                            component={MainStackNavigator}
                          />
                          <RootStack.Screen
                            name="HomeScreen"
                            component={MainStackNavigator}
                            options={{ headerShown: false }}
                          />
                          <RootStack.Screen
                            name="InternalDashboardScreen"
                            component={InternalTabs}
                            options={{ headerShown: false }}
                          />
                          {/* <RootStack.Screen
                            name="CompanySelection"
                            component={CompanySelectionScreen}
                            options={{ headerShown: false }}
                          /> */}
                          <RootStack.Screen
                            name="FieldCollection"
                            component={FieldCollectionScreen}
                            options={{ headerShown: false }}
                          />

                          <RootStack.Screen
                            name="LotLocation"
                            component={LotSearchResultsScreen}
                            options={{ headerShown: false }}
                          />
                          <RootStack.Screen
                            name="LotHistoryScreen"
                            component={LotHistoryScreen}
                            options={{ headerShown: false }}
                          />
                          <RootStack.Screen
                            name="SelectCustomer"
                            component={SelectCustomerScreen}
                            options={{ headerShown: false }}
                          />

                          <RootStack.Screen
                            name="PendingInvoicesByCustomer"
                            component={PendingInvoicesByCustomerScreen}
                            options={{ headerShown: false }}
                          />
                          <RootStack.Screen
                            name="Supervisor"
                            component={SupervisorScreen}
                          />
                          <RootStack.Screen
                            name="PreGRNScreen"
                            component={PreGRNScreen}
                            options={{ headerShown: false }}
                          />
                        </RootStack.Navigator>
                      </NavigationContainer>
                      <OfflineNotice />
                    </NetworkProvider>
                  </CustomerProvider>
                </CartProvider>
              </NotificationProvider>
            </DisplayNameProvider>
          </SessionTimeoutWrapper>
        </AuthorizationProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default App;
