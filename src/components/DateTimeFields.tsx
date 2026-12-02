import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Modal, Platform, Pressable, Text, View } from 'react-native';

import { formatBillDate, formatBillTime, parseBillDate, parseBillTime } from '../dates';
import { colors, shared } from '../theme';
import { SymbolIcon } from './SymbolIcon';

type DateFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  minimumDate?: Date;
  error?: string;
};

export function DateField({ label, value, onChange, minimumDate, error }: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const selected = parseBillDate(value) ?? new Date();

  function onPick(_event: DateTimePickerEvent, date?: Date) {
    if (Platform.OS === 'android') setOpen(false);
    if (date) onChange(formatBillDate(date));
  }

  return (
    <View style={{ marginBottom: 14, flex: 1 }}>
      <Text style={shared.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} calendar`}
        onPress={() => setOpen(true)}
        style={[
          shared.input,
          {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderColor: error ? colors.danger : colors.line,
          },
        ]}
      >
        <Text style={{ color: value ? colors.navy : '#8A9BB0', fontSize: 16 }}>
          {value || 'Select date'}
        </Text>
        <SymbolIcon name="calendar" size={16} color={colors.orange} />
      </Pressable>
      {error ? <Text style={{ color: colors.danger, marginTop: 4, fontSize: 12 }}>{error}</Text> : null}

      {open && Platform.OS === 'android' ? (
        <DateTimePicker
          value={selected}
          mode="date"
          display="calendar"
          minimumDate={minimumDate}
          onChange={onPick}
        />
      ) : null}

      {Platform.OS === 'ios' ? (
        <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
          <Pressable
            style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' }}
            onPress={() => setOpen(false)}
          >
            <Pressable
              onPress={(event) => event.stopPropagation()}
              style={{
                backgroundColor: colors.white,
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                paddingTop: 12,
                paddingBottom: 24,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 16 }}>
                <Pressable onPress={() => setOpen(false)} accessibilityRole="button">
                  <Text style={{ color: colors.orange, fontWeight: '700', fontSize: 16 }}>Done</Text>
                </Pressable>
              </View>
              <DateTimePicker
                value={selected}
                mode="date"
                display="spinner"
                minimumDate={minimumDate}
                onChange={onPick}
                themeVariant="light"
              />
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}

      {open && Platform.OS === 'web' ? (
        <DateTimePicker
          value={selected}
          mode="date"
          display="default"
          minimumDate={minimumDate}
          onChange={onPick}
        />
      ) : null}
    </View>
  );
}

type TimeFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

export function TimeField({ label, value, onChange }: TimeFieldProps) {
  const [open, setOpen] = useState(false);
  const parsed = parseBillTime(value);
  const selected = new Date();
  if (parsed) selected.setHours(parsed.hours, parsed.minutes, 0, 0);

  function onPick(_event: DateTimePickerEvent, date?: Date) {
    if (Platform.OS === 'android') setOpen(false);
    if (date) onChange(formatBillTime(date));
  }

  return (
    <View style={{ marginBottom: 14, flex: 1 }}>
      <Text style={shared.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} picker`}
        onPress={() => setOpen(true)}
        style={[shared.input, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
      >
        <Text style={{ color: value ? colors.navy : '#8A9BB0', fontSize: 16 }}>
          {value || 'Select time'}
        </Text>
        <SymbolIcon name="clock" size={16} color={colors.orange} />
      </Pressable>

      {open && Platform.OS === 'android' ? (
        <DateTimePicker value={selected} mode="time" display="default" is24Hour={false} onChange={onPick} />
      ) : null}

      {Platform.OS === 'ios' ? (
        <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
          <Pressable
            style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' }}
            onPress={() => setOpen(false)}
          >
            <Pressable
              onPress={(event) => event.stopPropagation()}
              style={{
                backgroundColor: colors.white,
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                paddingTop: 12,
                paddingBottom: 24,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 16 }}>
                <Pressable onPress={() => setOpen(false)} accessibilityRole="button">
                  <Text style={{ color: colors.orange, fontWeight: '700', fontSize: 16 }}>Done</Text>
                </Pressable>
              </View>
              <DateTimePicker
                value={selected}
                mode="time"
                display="spinner"
                onChange={onPick}
                themeVariant="light"
              />
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
    </View>
  );
}
