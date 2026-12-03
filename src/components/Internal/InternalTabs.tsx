import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

// TODO: fix these import paths to match your project
import InternalDashboardScreen from '../../screens/internal/InternalDashboardScreen';
// import SelectCustomer from '../../screens/internal/SelectCustomerScreen';
// import LotLocation from '../../screens/internal/LotSearchResultsScreen';

const COLORS = {
  primary: '#1a5fb4',
  inactive: '#9aa5b5',
  bg: '#ffffff',
  border: '#e6e9ef',
};

export type InternalTabParamList = {
  DashboardTab: undefined;
  CustomerTab: undefined;
  SupervisorTab: undefined;
};

const Tab = createBottomTabNavigator<InternalTabParamList>();

const InternalTabs: React.FC = () => {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, Platform.OS === 'ios' ? 0 : 6);

  return (
    <Tab.Navigator
      initialRouteName="DashboardTab"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.inactive,
        tabBarLabelStyle: styles.label,
        tabBarStyle: [
          styles.bar,
          { height: 52 + bottom, paddingBottom: bottom },
        ],
        tabBarIcon: ({ color, size }) => {
          const icons: Record<string, string> = {
            DashboardTab: 'dashboard',
            CustomerTab: 'people',
            SupervisorTab: 'location-on',
          };
          return (
            <MaterialIcons
              name={icons[route.name]}
              size={size ?? 22}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen
        name="DashboardTab"
        component={InternalDashboardScreen}
        options={{ tabBarLabel: 'Dashboard' }}
      />
      {/* <Tab.Screen
        name="CustomerTab"
        component={SelectCustomer}
        options={{ tabBarLabel: 'Customer' }}
      />
      <Tab.Screen
        name="SupervisorTab"
        component={LotLocation}
        options={{ tabBarLabel: 'Supervisor' }}
      /> */}
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  bar: {
    backgroundColor: COLORS.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    paddingTop: 6,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
  },
});

export default InternalTabs;
