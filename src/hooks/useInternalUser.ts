import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { getSecureItem } from '../utils/secureStorage';
import { clearAllSession } from '../services/internalAuth';

// Shared by every internal screen that shows <InternalHeader />:
// loads the logged-in user's first name and provides the logout handler.
export const useInternalUser = () => {
  const navigation = useNavigation();
  const [displayName, setDisplayName] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const name = await getSecureItem('Disp_name');
        if (name) setDisplayName(name);
      } catch {
        // ignore
      }
    })();
  }, []);

  const firstName = displayName.trim().split(/\s+/)[0] || '';

  const handleLogout = () => {
    Alert.alert('Logout', 'Do you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await clearAllSession();
          navigation.reset({
            index: 0,
            routes: [{ name: 'OtpVerificationScreen' as never }],
          });
        },
      },
    ]);
  };

  return { firstName, handleLogout };
};
