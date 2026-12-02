import type { ReactNode } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { colors, shared } from '../theme';
import { SymbolIcon, type AppSymbol } from './SymbolIcon';

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'phone-pad' | 'decimal-pad';
  multiline?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  maxLength?: number;
  digitsOnly?: boolean;
  editable?: boolean;
  hint?: string;
  error?: string;
};

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  multiline = false,
  autoCapitalize = 'sentences',
  maxLength,
  digitsOnly = false,
  editable = true,
  hint,
  error,
}: FieldProps) {
  return (
    <View style={{ marginBottom: 14, flex: 1 }}>
      <Text style={shared.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={(next) => {
          const cleaned = digitsOnly ? next.replace(/\D/g, '') : next;
          onChangeText(maxLength != null ? cleaned.slice(0, maxLength) : cleaned);
        }}
        placeholder={placeholder}
        placeholderTextColor="#8A9BB0"
        keyboardType={keyboardType}
        multiline={multiline}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        maxLength={maxLength}
        editable={editable}
        style={[
          shared.input,
          multiline ? { minHeight: 88, textAlignVertical: 'top' } : null,
          !editable ? { backgroundColor: colors.navySoft, color: colors.navy } : null,
          error ? { borderColor: colors.danger } : null,
        ]}
      />
      {error ? <Text style={{ color: colors.danger, marginTop: 4, fontSize: 12 }}>{error}</Text> : null}
      {!error && hint ? <Text style={{ color: colors.muted, marginTop: 4, fontSize: 12 }}>{hint}</Text> : null}
    </View>
  );
}

export function FieldRow({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', gap: 10 }}>{children}</View>;
}

type ChoiceOption<T extends string> = { value: T; label: string };

type ChoiceFieldProps<T extends string> = {
  label: string;
  value: T;
  options: ChoiceOption<T>[];
  onChange: (value: T) => void;
};

export function ChoiceField<T extends string>({ label, value, options, onChange }: ChoiceFieldProps<T>) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={shared.label}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              onPress={() => onChange(option.value)}
              style={{
                flex: 1,
                minHeight: 44,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: selected ? colors.orange : colors.line,
                backgroundColor: selected ? colors.orangeSoft : colors.white,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: selected ? colors.orangeDeep : colors.navy, fontWeight: '700' }}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: 'primary' | 'secondary' | 'danger';
  icon?: AppSymbol;
};

export function Button({ label, onPress, disabled = false, tone = 'primary', icon }: ButtonProps) {
  const isDanger = tone === 'danger';
  const isPrimary = tone === 'primary';

  const buttonStyle = isPrimary
    ? shared.primaryButton
    : [
        shared.secondaryButton,
        isDanger ? { backgroundColor: colors.dangerSoft, borderColor: '#F0C9C2' } : null,
      ];

  const textColor = isPrimary ? colors.white : isDanger ? colors.danger : colors.navy;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [buttonStyle, { opacity: disabled ? 0.55 : pressed ? 0.85 : 1 }]}
    >
      {icon ? <SymbolIcon name={icon} size={18} color={textColor} /> : null}
      <Text style={[isPrimary ? shared.primaryText : shared.secondaryText, { color: textColor }]}>
        {label}
      </Text>
    </Pressable>
  );
}

type IconButtonProps = {
  icon: AppSymbol;
  label: string;
  onPress: () => void;
  solid?: boolean;
  accessibilityLabel?: string;
};

export function IconButton({ icon, label, onPress, solid = false, accessibilityLabel }: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => [{ alignItems: 'center', gap: 6, opacity: pressed ? 0.8 : 1, minWidth: 72 }]}
    >
      <View style={solid ? shared.iconChipSolid : shared.iconChip}>
        <SymbolIcon name={icon} size={20} color={solid ? colors.white : colors.navy} />
      </View>
      <Text style={{ color: colors.navy, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

type HeaderButtonProps = {
  icon: AppSymbol;
  onPress: () => void;
  accessibilityLabel: string;
  solid?: boolean;
};

export function HeaderButton({ icon, onPress, accessibilityLabel, solid = false }: HeaderButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        solid ? shared.iconChipSolid : shared.iconChip,
        { opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <SymbolIcon name={icon} size={20} color={solid ? colors.white : colors.navy} />
    </Pressable>
  );
}
