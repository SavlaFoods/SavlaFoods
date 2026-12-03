//OtpVerificationScreen.tsx
import {
  RouteProp,
  useNavigation,
  useFocusEffect,
} from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Alert,
  Dimensions,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  ActivityIndicator,
  PixelRatio,
  KeyboardEvent,
  BackHandler,
} from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { RootStackParamList, MainStackParamList } from '../type/type';
import axios from 'axios';
import { API_ENDPOINTS, DEFAULT_HEADERS } from '../config/api.config';
import { useCustomer } from '../contexts/DisplayNameContext';
import { setSecureItem } from '../utils/secureStorage';
import { useAuthorization } from '../contexts/AuthorizationContext';
import { parseRARString } from '../type/authorization';
import { useDisplayName } from '../contexts/DisplayNameContext';
import { recordActivity } from '../utils/sessionTimeout';

// Get screen dimensions
const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');

// Base dimension for scaling (iPhone 8/SE size as reference)
const baseWidth = 375;
const baseHeight = 667;

// Scale factor based on screen width
const widthScale = SCREEN_WIDTH / baseWidth;
const heightScale = SCREEN_HEIGHT / baseHeight;

// Responsive scaling functions
const scale = (size: number) => Math.round(size * widthScale);
const verticalScale = (size: number) => Math.round(size * heightScale);

// For padding, margins, etc. - less aggressive scaling
const moderateScale = (size: number, factor = 0.5) =>
  Math.round(size + (scale(size) - size) * factor);

// For fonts with pixel density adjustment
const normalize = (size: number) => {
  const newSize = scale(size);
  if (Platform.OS === 'ios') {
    return Math.round(PixelRatio.roundToNearestPixel(newSize));
  } else {
    // Android handles fonts differently
    return Math.round(PixelRatio.roundToNearestPixel(newSize)) - 2;
  }
};

type LoginType = 'customer' | 'internal';

type OtpVerificationScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'HomeScreen'
>;
type OtpVerificationScreenRouteProp = RouteProp<
  RootStackParamList,
  'OtpVerificationScreen'
>;

const OtpVerificationScreen: React.FC<{
  route: OtpVerificationScreenRouteProp;
}> = ({ route }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [dimensions, setDimensions] = useState({
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  });
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const usernameInputRef = useRef<TextInput>(null);
  const passwordInputRef = useRef<TextInput>(null);
  const navigation = useNavigation<OtpVerificationScreenNavigationProp>();
  const { setCustomerID } = useCustomer();
  const { setUserAuthorization, clearAuthorization } = useAuthorization();
  const { setDisplayName } = useDisplayName();

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        Alert.alert(
          'Exit App',
          'Do you want to exit the app?',
          [
            { text: 'Cancel', style: 'cancel', onPress: () => {} },
            {
              text: 'Exit',
              style: 'destructive',
              onPress: () => BackHandler.exitApp(),
            },
          ],
          { cancelable: true },
        );
        return true; // Prevent default back action
      };

      // Add back button handler
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress,
      );

      return () => subscription.remove();
    }, []),
  );

  // Handle screen rotation or dimension changes
  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setDimensions({
        width: window.width,
        height: window.height,
      });
    });
    return () => subscription.remove();
  }, []);

  // Add keyboard listeners
  useEffect(() => {
    const keyboardWillShowListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e: KeyboardEvent) => {
        setKeyboardHeight(e.endCoordinates.height);
      },
    );
    const keyboardWillHideListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      },
    );

    return () => {
      keyboardWillShowListener.remove();
      keyboardWillHideListener.remove();
    };
  }, []);

  // Scroll to focused input when keyboard shows
  const handleFocus = (inputRef: React.RefObject<TextInput>) => {
    setTimeout(() => {
      if (scrollViewRef.current && inputRef.current) {
        inputRef.current.measureLayout(
          // @ts-ignore - known type issue but works at runtime
          scrollViewRef.current,
          (_left: number, top: number) => {
            // Always scroll a bit for password field to make it more visible
            if (inputRef === passwordInputRef) {
              // Add a fixed small scroll for the password field
              scrollViewRef.current?.scrollTo({
                y: top - 320, // This will move it up slightly
                animated: true,
              });
            } else {
              // For other inputs (username), only scroll if actually hidden
              const availableHeight = SCREEN_HEIGHT - keyboardHeight;
              const scrollAmount = Math.max(0, top + 60 - availableHeight);
              if (scrollAmount > 0) {
                scrollViewRef.current?.scrollTo({
                  y: scrollAmount,
                  animated: true,
                });
              }
            }
          },
          () => {},
        );
      }
    }, 100);
  };

  // Customer login success: same behaviour as before
  const handleCustomerSuccess = async (output: any) => {
    const { token, CustomerID, DisplayName, CustomerGroupID, RAR } = output;

    if (!token) {
      Alert.alert('Error', 'Authentication failed. No token received.');
      return;
    }

    // Update context
    setCustomerID(CustomerID.toString());

    // Store Token and RAR in Keychain
    await Promise.all([
      setSecureItem('userToken', token),
      setSecureItem('customerID', CustomerID.toString()),
      setSecureItem('Disp_name', DisplayName),
      setSecureItem('FK_CUST_GROUP_ID', CustomerGroupID.toString()),
      setSecureItem('RAR', RAR || ''),
      setSecureItem('loginType', 'customer'),
    ]);

    await recordActivity();

    // Update display name in context
    setDisplayName(DisplayName);

    // Parse and set authorization in context
    const rarValues = parseRARString(RAR || '');
    if (rarValues.length > 0) {
      await setUserAuthorization(rarValues);
    } else {
      // Clear any existing authorization
      await clearAuthorization();
    }

    // Set Authorization Header
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

    // Navigate to Home
    navigation.reset({
      index: 0,
      routes: [
        {
          name: 'Main',
          params: {
            screen: 'HomeScreen',
            params: {
              initialLogin: true,
              customerID: CustomerID.toString(),
            },
          },
        },
      ],
    });
  };

  // Internal login success: clear any customer data first so nothing carries over
  const handleInternalSuccess = async (output: any) => {
    const token = output.token ?? output.Token;
    const DisplayName =
      output.DisplayName ?? output.displayName ?? output.UserName ?? '';

    if (!token) {
      Alert.alert('Error', 'Authentication failed. No token received.');
      return;
    }

    await Promise.all([
      setSecureItem('customerID', ''),
      setSecureItem('FK_CUST_GROUP_ID', ''),
      setSecureItem('RAR', ''),
    ]);
    await clearAuthorization();

    await Promise.all([
      setSecureItem('userToken', token),
      setSecureItem('Disp_name', DisplayName || ''),
      setSecureItem('loginType', 'internal'),
    ]);

    await recordActivity();
    setDisplayName(DisplayName || '');

    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

    navigation.reset({
      index: 0,
      routes: [{ name: 'InternalDashboardScreen' as any }],
    });
  };

  const loginWithUsernameAndPassword = async () => {
    if (!username || !password) {
      Alert.alert('Please enter both username and password');
      return;
    }

    // Check network connectivity first
    try {
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        Alert.alert(
          'No Internet Connection',
          'Please check your network connection and try again.',
        );
        return;
      }

      setIsLoading(true);

      // Single login API: only username and password are sent.
      // The backend works out the user type and returns it in the response.
      const response = await axios({
        method: 'post',
        url: API_ENDPOINTS.LOGIN, // http://{{local}}/mainLogin/login
        data: {
          sf_userName: username,
          sf_userPwd: password,
        },
        headers: DEFAULT_HEADERS,
      });

      const output = response.data?.output;

      if (!output) {
        Alert.alert('Error', 'Invalid response from server');
        return;
      }

      if (__DEV__) {
        console.log('LOGIN status:', response.status);
        console.log('LOGIN top-level keys:', Object.keys(response.data || {}));
        console.log('LOGIN output keys:', Object.keys(output || {}));
        console.log(
          'LOGIN loginType:',
          output?.loginType,
          response.data?.loginType,
        );
      }

      // loginType may be inside output or at the top level of the response
      let returnedType = String(
        output.loginType ?? response.data?.loginType ?? '',
      ).toLowerCase();

      // Safety net if the backend omits loginType: customers always have a CustomerID
      if (returnedType !== 'internal' && returnedType !== 'customer') {
        returnedType =
          output.CustomerID !== undefined && output.CustomerID !== null
            ? 'customer'
            : 'internal';
      }

      if (returnedType === 'internal') {
        await handleInternalSuccess(output);
      } else {
        await handleCustomerSuccess(output);
      }
    } catch (error: any) {
      const status = error?.response?.status;

      // Only real request failures count as "no internet".
      // Code errors (e.g. a missing field) must not be reported as network problems.
      if (
        (error?.isAxiosError && !error?.response) ||
        error?.code === 'ECONNABORTED' ||
        error?.message?.includes('Network Error') ||
        error?.message?.includes('timeout')
      ) {
        Alert.alert(
          'No Internet Connection',
          'Please check your network connection and try again.',
        );
      } else if (status === 400 || status === 401 || status === 403) {
        // Adjust to whatever your API returns for bad credentials
        Alert.alert('Invalid username or password. Please try again.');
      } else {
        Alert.alert(
          'Server Error',
          'Something went wrong. Please try again later.',
        );
      }

      if (__DEV__) {
        console.log('Login failed:', status, error?.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Fixed Background Image */}
      <View style={styles.fixedBackground}>
        <Image
          source={require('../assets/wish/bgimg.png')}
          style={styles.backgroundImage}
          resizeMode="cover"
        />
      </View>

      {/* Scrollable Content */}
      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 20 : 0}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollViewContent,
            {
              paddingBottom:
                keyboardHeight > 0 ? keyboardHeight / 2 : moderateScale(50),
            },
          ]}
          bounces={true}
          keyboardShouldPersistTaps="always"
          showsVerticalScrollIndicator={true}
          keyboardDismissMode="none"
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.contentWrapper}>
              <View style={styles.header}>
                <Image
                  source={require('../assets/SavlaLogo.jpg')}
                  style={styles.logo}
                  resizeMode="contain"
                />
                <Text style={styles.title}>LOGIN</Text>
                <Text style={styles.subtitle}>
                  Login in with your credentials
                </Text>
              </View>

              <View style={styles.formContainer}>
                <View style={styles.inputContainer}>
                  <MaterialIcons
                    name="person"
                    size={scale(24)}
                    style={styles.icon}
                  />
                  <TextInput
                    ref={usernameInputRef}
                    style={styles.input}
                    placeholder="Username"
                    value={username}
                    onChangeText={setUsername}
                    placeholderTextColor="#999"
                    autoCapitalize="none"
                    editable={!isLoading}
                    onFocus={() => handleFocus(usernameInputRef)}
                  />
                </View>

                <View style={styles.inputContainer}>
                  <MaterialIcons
                    name="lock"
                    size={scale(24)}
                    style={styles.icon}
                  />
                  <TextInput
                    ref={passwordInputRef}
                    style={styles.input}
                    placeholder="Password"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    placeholderTextColor="#999"
                    autoCapitalize="none"
                    editable={!isLoading}
                    onFocus={() => handleFocus(passwordInputRef)}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeIcon}
                  >
                    <MaterialIcons
                      name={showPassword ? 'visibility-off' : 'visibility'}
                      size={scale(24)}
                      style={{ color: '#999' }}
                    />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[styles.button, isLoading && styles.buttonLoading]}
                  onPress={() => {
                    Keyboard.dismiss();
                    loginWithUsernameAndPassword();
                  }}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.buttonText}>Login</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  fixedBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  backgroundImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    position: 'absolute',
  },
  content: {
    flex: 1,
    zIndex: 1,
  },
  scrollView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollViewContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: verticalScale(50),
  },
  contentWrapper: {
    width: '100%',
    alignItems: 'center',
    paddingTop: moderateScale(10),
    marginTop: verticalScale(10),
  },
  header: {
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: moderateScale(20),
    marginTop: verticalScale(20),
  },
  logo: {
    width: scale(100),
    height: scale(100),
    marginTop: verticalScale(20),
    alignSelf: 'center',
  },
  title: {
    fontSize: normalize(26),
    fontWeight: 'bold',
    color: '#473c3c',
    marginTop: verticalScale(20),
    textAlign: 'center',
  },
  subtitle: {
    fontSize: normalize(18),
    color: '#6b6464',
    marginTop: verticalScale(8),
    textAlign: 'center',
  },
  formContainer: {
    width: '90%',
    padding: moderateScale(20),
    alignItems: 'center',
    marginTop: verticalScale(20),
  },
  inputContainer: {
    width: '100%',
    height: verticalScale(45),
    borderRadius: moderateScale(30),
    backgroundColor: '#fff',
    marginBottom: verticalScale(15),
    paddingHorizontal: moderateScale(20),
    shadowColor: '#fb932c',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 3,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: normalize(16),
    color: '#333',
    marginLeft: moderateScale(5),
  },
  icon: {
    marginRight: moderateScale(5),
    color: '#999',
  },
  eyeIcon: {
    padding: moderateScale(5),
  },
  button: {
    width: '100%',
    height: verticalScale(45),
    backgroundColor: '#F48221',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: moderateScale(30),
    marginTop: verticalScale(25),
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 3.84,
    elevation: 4,
  },
  buttonLoading: {
    backgroundColor: '#ffa559',
  },
  buttonText: {
    color: '#fff',
    fontSize: normalize(18),
    fontWeight: '600',
  },
});

export default OtpVerificationScreen;
