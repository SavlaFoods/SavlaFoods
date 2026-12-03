import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  PermissionsAndroid,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import ReactNativeBlobUtil from 'react-native-blob-util';
import Pdf from 'react-native-pdf';

type Props = {
  bill: string | null; // null = closed
  url: string;
  getHeaders: () => Promise<Record<string, string>>;
  onClose: () => void;
};

const InvoicePdfViewer: React.FC<Props> = ({
  bill,
  url,
  getHeaders,
  onClose,
}) => {
  const [path, setPath] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fileName = `${(bill ?? '').replace(/[^\w.-]/g, '_')}.pdf`;

  // Fetch the PDF into the cache when the viewer opens
  useEffect(() => {
    setPath(null);
    setError(null);
    if (!bill) return;
    let cancelled = false;
    (async () => {
      try {
        const target = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${fileName}`;
        const headers = { ...(await getHeaders()), Accept: 'application/pdf' };
        const res = await ReactNativeBlobUtil.config({ path: target }).fetch(
          'GET',
          url,
          headers,
        );
        const status = res.info().status;
        if (status !== 200) {
          await ReactNativeBlobUtil.fs.unlink(target).catch(() => {});
          if (!cancelled) {
            setError(
              status === 404
                ? 'Invoice PDF not available.'
                : status === 401
                ? 'Your session has expired. Please sign in again.'
                : `Server error (HTTP ${status}).`,
            );
          }
          return;
        }
        if (!cancelled) setPath(res.path());
      } catch (e: any) {
        console.warn('Invoice PDF fetch failed', url, e);
        if (!cancelled) setError('Please check your connection and try again.');
      }
    })();
    return () => {
      cancelled = true;
    };
    // getHeaders is a stable module-level function
  }, [bill, url, fileName, getHeaders]);

  const download = async () => {
    if (!path) return;
    setSaving(true);
    try {
      if (Platform.OS === 'ios') {
        // Share sheet: the user picks "Save to Files"
        await Share.share({ url: `file://${path}` });
      } else if (Number(Platform.Version) >= 29) {
        await ReactNativeBlobUtil.MediaCollection.copyToMediaStore(
          { name: fileName, parentFolder: '', mimeType: 'application/pdf' },
          'Download',
          path,
        );
        Alert.alert('Downloaded', `${fileName} saved to Downloads.`);
      } else {
        // Android 9 and older need storage permission
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          throw new Error('Storage permission denied');
        }
        await ReactNativeBlobUtil.fs.cp(
          path,
          `${ReactNativeBlobUtil.fs.dirs.DownloadDir}/${fileName}`,
        );
        Alert.alert('Downloaded', `${fileName} saved to Downloads.`);
      }
    } catch (e: any) {
      Alert.alert('Download failed', e?.message ?? String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={!!bill} animationType="slide" onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.safe}>
          <View style={styles.header}>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityLabel="Close"
            >
              <MaterialIcons name="close" size={24} color="#222" />
            </Pressable>
            <Text style={styles.title} numberOfLines={1}>
              {bill}
            </Text>
            <Pressable
              onPress={download}
              disabled={!path || saving}
              hitSlop={10}
              style={(!path || saving) && styles.off}
              accessibilityLabel="Download"
            >
              <MaterialIcons name="file-download" size={26} color="#1565C0" />
            </Pressable>
          </View>

          {error ? (
            <Text style={styles.error}>Could not open PDF: {error}</Text>
          ) : path ? (
            <Pdf
              source={{ uri: `file://${path}` }}
              style={styles.pdf}
              onError={(e: any) => setError(String(e?.message ?? e))}
            />
          ) : (
            <ActivityIndicator style={styles.loader} size="large" />
          )}
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ccc',
  },
  title: {
    flex: 1,
    marginHorizontal: 12,
    fontSize: 15,
    fontWeight: '700',
    color: '#222',
  },
  off: { opacity: 0.3 },
  pdf: { flex: 1, width: '100%', backgroundColor: '#eee' },
  loader: { flex: 1 },
  error: { color: '#C62828', padding: 20, textAlign: 'center' },
});

export default InvoicePdfViewer;
