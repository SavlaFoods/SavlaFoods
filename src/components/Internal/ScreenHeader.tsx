import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { COLORS, LAYOUT } from '../../type/Theme';

type Props = {
  title: string;
  onBack?: () => void; // defaults to navigation.goBack()
};

// White header for inner screens: back button on the left, blue title
const ScreenHeader: React.FC<Props> = ({ title, onBack }) => {
  const navigation = useNavigation();

  return (
    <View style={styles.header}>
      <View style={styles.inner}>
        <Pressable
          onPress={onBack ?? (() => navigation.goBack())}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={8}
        >
          <MaterialIcons name="arrow-back" size={22} color={COLORS.text} />
        </Pressable>

        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.bg,
    paddingTop: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: LAYOUT.MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: LAYOUT.H_PADDING,
    paddingBottom: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceAlt,
  },
  title: {
    flex: 1,
    marginLeft: 12,
    color: COLORS.blue,
    fontSize: 18,
    fontWeight: '700',
  },
});

export default ScreenHeader;
