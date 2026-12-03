import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { COLORS, LAYOUT } from '../../type/Theme';

// TODO: point this to the same logo file your old header used
const LOGO = require('../../assets/SavlaLogo.jpg');

type Props = {
  name: string;
  onLogout: () => void;
};

// "SHAILENDRA" -> "Shailendra"
const toTitleCase = (s: string) =>
  s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : '';

// Blue header for the dashboard: logo + welcome + logout
const InternalHeader: React.FC<Props> = ({ name, onLogout }) => {
  return (
    <View style={styles.header}>
      <View style={styles.inner}>
        <Image source={LOGO} style={styles.logo} resizeMode="contain" />

        <View style={styles.text}>
          <Text style={styles.welcome}>Welcome back,</Text>
          <Text style={styles.name} numberOfLines={1}>
            {toTitleCase(name) || 'User'}
          </Text>
        </View>

        <Pressable
          onPress={onLogout}
          style={styles.logoutBtn}
          accessibilityRole="button"
          accessibilityLabel="Logout"
          hitSlop={8}
        >
          <MaterialIcons name="logout" size={20} color="#ffffff" />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.blue,
    paddingTop: 0,
    paddingBottom: 18, // extra space; the white content area overlaps with rounded corners
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: LAYOUT.MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: LAYOUT.H_PADDING,
  },
  logo: {
    width: 42,
    height: 42,
    borderRadius: 8,
  },
  text: {
    flex: 1,
    marginHorizontal: 12,
  },
  welcome: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
  },
  name: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 1,
  },
  logoutBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
});

export default InternalHeader;
