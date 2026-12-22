import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { COLORS, LAYOUT } from '../../../type/Theme';

/* ---------- SAMPLE dropdown data: replace with your API responses ---------- */

const OPTIONS = {
  broker: ['SUDESH BR'],
  financialCharge: ['HDFC'],
  invoiceTo: ['CUSTOMER'],
  gatePass: ['SAMPLE GP 1', 'SAMPLE GP 2'],
  item: ['SAMPLE ITEM 1', 'SAMPLE ITEM 2'],
  scheme: ['SAMPLE SCHEME 1', 'SAMPLE SCHEME 2'],
  subLocation: ['SAMPLE LOCATION 1', 'SAMPLE LOCATION 2'],
};

/* ---------- types ---------- */

const emptyHeader = () => ({
  customer: '',
  broker: '',
  financialCharge: '',
  invoiceTo: '',
  gatePass: '',
  challanNo: '',
  date: new Date(),
  billMaking: 'YES' as 'YES' | 'NO',
  remark: '',
});

const emptyItem = () => ({
  item: '',
  itemMarks: '',
  vakalNo: '',
  batchNo: '',
  expiryDate: null as Date | null,
  quantity: '',
  scheme: '',
  subLocation: '',
  remark: '',
});

export type PreGrnHeader = ReturnType<typeof emptyHeader>;
export type PreGrnItem = ReturnType<typeof emptyItem> & { key: string };

const fmt = (d: Date) =>
  `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(
    2,
    '0',
  )}/${d.getFullYear()}`;

/* ---------- field components ---------- */

const Label = ({ text, required }: { text: string; required?: boolean }) => (
  <Text style={styles.label}>
    {text}
    {required && <Text style={styles.star}> *</Text>}
  </Text>
);

const Input = ({
  label,
  required,
  multiline,
  ...props
}: TextInputProps & { label: string; required?: boolean }) => (
  <>
    <Label text={label} required={required} />
    <TextInput
      style={[styles.input, multiline && styles.textArea]}
      multiline={multiline}
      {...props}
    />
  </>
);

const Select = ({
  label,
  required,
  value,
  options,
  onChange,
}: {
  label: string;
  required?: boolean;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const data = useMemo(
    () =>
      options.filter(o => o.toLowerCase().includes(query.trim().toLowerCase())),
    [options, query],
  );
  const close = () => {
    setOpen(false);
    setQuery('');
  };
  const pick = (v: string) => {
    onChange(v);
    close();
  };

  return (
    <>
      <Label text={label} required={required} />
      <Pressable style={styles.input} onPress={() => setOpen(true)}>
        <Text style={styles.inputText} numberOfLines={1}>
          {value || '--SELECT--'}
        </Text>
        <MaterialIcons name="arrow-drop-down" size={22} color={COLORS.muted} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={close}
      >
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} />
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{label}</Text>
            <TextInput
              style={[styles.input, styles.search]}
              value={query}
              onChangeText={setQuery}
              placeholder="Search"
              placeholderTextColor={COLORS.muted}
              autoCorrect={false}
            />
            <FlatList
              data={data}
              keyExtractor={(o, i) => `${i}-${o}`}
              keyboardShouldPersistTaps="handled"
              ListHeaderComponent={
                <Pressable style={styles.sheetRow} onPress={() => pick('')}>
                  <Text style={styles.sheetRowText}>--SELECT--</Text>
                </Pressable>
              }
              renderItem={({ item }) => (
                <Pressable style={styles.sheetRow} onPress={() => pick(item)}>
                  <Text
                    style={[
                      styles.sheetRowText,
                      item === value && styles.sheetRowActive,
                    ]}
                  >
                    {item}
                  </Text>
                </Pressable>
              )}
            />
          </View>
        </View>
      </Modal>
    </>
  );
};

const DateInput = ({
  label,
  required,
  value,
  onChange,
}: {
  label: string;
  required?: boolean;
  value: Date | null;
  onChange: (d: Date | null) => void;
}) => {
  const [show, setShow] = useState(false);
  const [draft, setDraft] = useState(new Date());

  return (
    <>
      <Label text={label} required={required} />
      <Pressable
        style={styles.input}
        onPress={() => {
          setDraft(value ?? new Date());
          setShow(true);
        }}
      >
        <Text style={styles.inputText}>
          {value ? fmt(value) : 'DD/MM/YYYY'}
        </Text>
        {!required && value && (
          <Pressable
            onPress={() => onChange(null)}
            hitSlop={10}
            style={styles.clearDate}
          >
            <MaterialIcons name="close" size={18} color={COLORS.muted} />
          </Pressable>
        )}
        <MaterialIcons name="calendar-today" size={18} color={COLORS.muted} />
      </Pressable>

      {show && Platform.OS === 'android' && (
        <DateTimePicker
          value={draft}
          mode="date"
          onChange={(event, d) => {
            setShow(false);
            if (event.type === 'set' && d) onChange(d);
          }}
        />
      )}

      {Platform.OS === 'ios' && (
        <Modal
          visible={show}
          transparent
          animationType="slide"
          onRequestClose={() => setShow(false)}
        >
          <View style={styles.dateOverlay}>
            <View style={styles.dateSheet}>
              <View style={styles.dateToolbar}>
                <Pressable onPress={() => setShow(false)} hitSlop={12}>
                  <Text style={styles.dateCancel}>Cancel</Text>
                </Pressable>
                <Pressable
                  hitSlop={12}
                  onPress={() => {
                    onChange(draft);
                    setShow(false);
                  }}
                >
                  <Text style={styles.dateDone}>Done</Text>
                </Pressable>
              </View>
              <DateTimePicker
                value={draft}
                mode="date"
                display="spinner"
                themeVariant="light"
                onChange={(_, d) => d && setDraft(d)}
              />
            </View>
          </View>
        </Modal>
      )}
    </>
  );
};

const Button = ({
  text,
  onPress,
  outline,
}: {
  text: string;
  onPress: () => void;
  outline?: boolean;
}) => (
  <Pressable
    style={[styles.btn, outline && styles.btnOutline]}
    onPress={onPress}
  >
    <Text style={[styles.btnText, outline && styles.btnOutlineText]}>
      {text}
    </Text>
  </Pressable>
);

/* ---------- screen ---------- */

type Props = {
  visible: boolean;
  customers: string[];
  onClose: () => void;
};

const FormBody = ({
  customers,
  onBack,
  header,
  setHeader,
  draft,
  setDraft,
  items,
  setItems,
}: {
  customers: string[];
  onBack: () => void;
  header: PreGrnHeader;
  setHeader: React.Dispatch<React.SetStateAction<PreGrnHeader>>;
  draft: ReturnType<typeof emptyItem>;
  setDraft: React.Dispatch<React.SetStateAction<ReturnType<typeof emptyItem>>>;
  items: PreGrnItem[];
  setItems: React.Dispatch<React.SetStateAction<PreGrnItem[]>>;
}) => {
  const setH = <K extends keyof PreGrnHeader>(k: K, v: PreGrnHeader[K]) =>
    setHeader(p => ({ ...p, [k]: v }));
  const setI = <K extends keyof typeof draft>(k: K, v: (typeof draft)[K]) =>
    setDraft(p => ({ ...p, [k]: v }));

  const addItem = () => {
    const missing = [
      !draft.item && 'Item',
      !(Number(draft.quantity) > 0) && 'Quantity (more than 0)',
      !draft.scheme && 'Scheme',
    ].filter(Boolean);
    if (missing.length) {
      Alert.alert('Required', `Please enter: ${missing.join(', ')}`);
      return;
    }
    setItems(p => [...p, { ...draft, key: `${Date.now()}` }]);
    setDraft(emptyItem());
  };

  const save = () => {
    const missing = [
      !header.customer && 'Customer',
      !header.invoiceTo && 'Invoice To',
      !header.gatePass && 'Gate Pass',
      items.length === 0 && 'At least one item',
    ].filter(Boolean);
    if (missing.length) {
      Alert.alert('Required', `Please enter: ${missing.join(', ')}`);
      return;
    }
    // TODO: POST { ...header, items } to your save API, then close the form
    console.log('Pre GRN payload', JSON.stringify({ ...header, items }));
    Alert.alert('Not saved yet', 'The save API is not connected.');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <Pressable onPress={onBack} hitSlop={12}>
          <MaterialIcons name="arrow-back" size={24} color={COLORS.text} />
        </Pressable>
        <Text style={styles.title}>Add Pre GRN</Text>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.note}>
            Fields marked with <Text style={styles.star}>*</Text> are mandatory.
          </Text>

          <View style={styles.card}>
            <Select
              label="Customer"
              required
              value={header.customer}
              options={customers}
              onChange={v => setH('customer', v)}
            />
            <Select
              label="Broker"
              value={header.broker}
              options={OPTIONS.broker}
              onChange={v => setH('broker', v)}
            />
            <Select
              label="Financial Charge"
              value={header.financialCharge}
              options={OPTIONS.financialCharge}
              onChange={v => setH('financialCharge', v)}
            />
            <Select
              label="Invoice To"
              required
              value={header.invoiceTo}
              options={OPTIONS.invoiceTo}
              onChange={v => setH('invoiceTo', v)}
            />
            <Select
              label="Gate Pass"
              required
              value={header.gatePass}
              options={OPTIONS.gatePass}
              onChange={v => setH('gatePass', v)}
            />
            <Input
              label="Challan No"
              value={header.challanNo}
              onChangeText={v => setH('challanNo', v)}
            />
            <DateInput
              label="Pre GRN Date"
              required
              value={header.date}
              onChange={d => d && setH('date', d)}
            />

            <Label text="Bill Making" required />
            <View style={styles.row}>
              {(['YES', 'NO'] as const).map(v => (
                <Pressable
                  key={v}
                  style={styles.radio}
                  onPress={() => setH('billMaking', v)}
                >
                  <MaterialIcons
                    name={
                      header.billMaking === v
                        ? 'radio-button-checked'
                        : 'radio-button-unchecked'
                    }
                    size={22}
                    color={COLORS.blue}
                  />
                  <Text style={styles.radioText}>{v}</Text>
                </Pressable>
              ))}
            </View>

            <Input
              label="Remark"
              multilinex
              value={header.remark}
              onChangeText={v => setH('remark', v)}
            />
          </View>

          <Text style={styles.section}>ITEM DETAILS</Text>
          <View style={styles.card}>
            <Select
              label="Item"
              required
              value={draft.item}
              options={OPTIONS.item}
              onChange={v => setI('item', v)}
            />
            <Input
              label="Item Marks"
              value={draft.itemMarks}
              onChangeText={v => setI('itemMarks', v)}
            />
            <View style={styles.row}>
              <View style={styles.flex}>
                <Input
                  label="Vakal No"
                  value={draft.vakalNo}
                  onChangeText={v => setI('vakalNo', v)}
                />
              </View>
              <View style={styles.gap} />
              <View style={styles.flex}>
                <Input
                  label="Batch No"
                  value={draft.batchNo}
                  onChangeText={v => setI('batchNo', v)}
                />
              </View>
            </View>
            <View style={styles.row}>
              <View style={styles.flex}>
                <DateInput
                  label="Expiry Date"
                  value={draft.expiryDate}
                  onChange={d => setI('expiryDate', d)}
                />
              </View>
              <View style={styles.gap} />
              <View style={styles.flex}>
                <Input
                  label="Quantity"
                  required
                  keyboardType="number-pad"
                  value={draft.quantity}
                  onChangeText={v => setI('quantity', v.replace(/[^0-9]/g, ''))}
                />
              </View>
            </View>
            <Select
              label="Scheme"
              required
              value={draft.scheme}
              options={OPTIONS.scheme}
              onChange={v => setI('scheme', v)}
            />
            <Select
              label="Sub-Location"
              value={draft.subLocation}
              options={OPTIONS.subLocation}
              onChange={v => setI('subLocation', v)}
            />
            <Input
              label="Remark"
              multiline
              value={draft.remark}
              onChangeText={v => setI('remark', v)}
            />
            <View style={styles.btnRow}>
              <Button text="Add" onPress={addItem} />
              <View style={styles.gap} />
              <Button
                text="Reset"
                outline
                onPress={() => setDraft(emptyItem())}
              />
            </View>
          </View>

          {items.map((it, i) => (
            <View key={it.key} style={[styles.card, styles.itemCard]}>
              <View style={styles.flex}>
                <Text style={styles.itemTitle}>
                  {i + 1}. {it.item}
                </Text>
                <Text style={styles.itemSub}>
                  Qty: {it.quantity} | {it.scheme}
                </Text>
                <Text style={styles.itemSub}>
                  Marks: {it.itemMarks || '-'} | Vakal: {it.vakalNo || '-'} |
                  Batch: {it.batchNo || '-'}
                </Text>
                <Text style={styles.itemSub}>
                  Expiry: {it.expiryDate ? fmt(it.expiryDate) : '-'} | Location:{' '}
                  {it.subLocation || '-'}
                </Text>
              </View>
              <Pressable
                hitSlop={10}
                accessibilityLabel="Remove item"
                onPress={() => setItems(p => p.filter(x => x.key !== it.key))}
              >
                <MaterialIcons name="delete" size={22} color={COLORS.muted} />
              </Pressable>
            </View>
          ))}

          <View style={styles.btnRow}>
            <Button text="Save Pre GRN" onPress={save} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const PreGRNFormScreen: React.FC<Props> = ({ visible, customers, onClose }) => {
  const [header, setHeader] = useState(emptyHeader);
  const [draft, setDraft] = useState(emptyItem);
  const [items, setItems] = useState<PreGrnItem[]>([]);

  const reset = () => {
    setHeader(emptyHeader());
    setDraft(emptyItem());
    setItems([]);
    onClose();
  };

  // used by both the back arrow and the Android back button
  const back = () =>
    Alert.alert('Discard Pre GRN?', 'Entered data will be lost.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: reset },
    ]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={back}>
      <SafeAreaProvider>
        <FormBody
          customers={customers}
          onBack={back}
          header={header}
          setHeader={setHeader}
          draft={draft}
          setDraft={setDraft}
          items={items}
          setItems={setItems}
        />
      </SafeAreaProvider>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginLeft: 14,
  },
  content: {
    width: '100%',
    maxWidth: LAYOUT.MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    padding: LAYOUT.H_PADDING,
    paddingBottom: 32,
  },
  note: { fontSize: 12, color: COLORS.muted, marginBottom: 10 },
  star: { color: '#d32f2f' },
  section: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.orange,
    marginBottom: 8,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: LAYOUT.RADIUS,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: LAYOUT.GAP,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 10,
    marginBottom: 6,
  },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.surface,
  },
  textArea: { height: 80, paddingTop: 10, textAlignVertical: 'top' },
  inputText: { flex: 1, fontSize: 14, color: COLORS.text },
  clearDate: { marginRight: 8 },
  row: { flexDirection: 'row' },
  gap: { width: 12 },
  radio: { flexDirection: 'row', alignItems: 'center', marginRight: 28 },
  radioText: { marginLeft: 6, fontSize: 14, color: COLORS.text },
  btnRow: { flexDirection: 'row', marginTop: 16 },
  btn: {
    flex: 1,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#1a5fb4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  btnOutline: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: '#1a5fb4',
  },
  btnOutlineText: { color: '#1a5fb4' },
  itemCard: { flexDirection: 'row', alignItems: 'center' },
  itemTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  itemSub: { fontSize: 12, color: COLORS.muted, marginTop: 3 },
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheet: {
    height: '70%',
    backgroundColor: COLORS.surface,
    borderRadius: LAYOUT.RADIUS,
    paddingVertical: 8,
  },
  sheetTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  search: { marginHorizontal: 12, marginBottom: 6 },
  sheetRow: { paddingHorizontal: 16, paddingVertical: 12 },
  sheetRowText: { fontSize: 14, color: COLORS.text },
  sheetRowActive: { fontWeight: '700', color: COLORS.orangeDark },
  dateOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  dateSheet: { backgroundColor: '#FFFFFF', paddingBottom: 24 },
  dateToolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
  },
  dateCancel: { fontSize: 16, color: COLORS.muted },
  dateDone: { fontSize: 16, fontWeight: '700', color: COLORS.blue },
});

export default PreGRNFormScreen;
