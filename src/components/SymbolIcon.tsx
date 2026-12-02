import { SymbolView, type SymbolViewProps } from 'expo-symbols';

export type AppSymbol =
  | 'add'
  | 'settings'
  | 'share'
  | 'edit'
  | 'delete'
  | 'back'
  | 'save'
  | 'car'
  | 'person'
  | 'receipt'
  | 'business'
  | 'warning'
  | 'empty'
  | 'calendar'
  | 'clock';

const NAMES: Record<AppSymbol, NonNullable<SymbolViewProps['name']>> = {
  add: { ios: 'plus', android: 'add', web: 'add' },
  settings: { ios: 'gearshape', android: 'settings', web: 'settings' },
  share: { ios: 'square.and.arrow.up', android: 'share', web: 'share' },
  edit: { ios: 'pencil', android: 'edit', web: 'edit' },
  delete: { ios: 'trash', android: 'delete', web: 'delete' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  save: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  car: { ios: 'car.fill', android: 'directions_car', web: 'directions_car' },
  person: { ios: 'person.fill', android: 'person', web: 'person' },
  receipt: { ios: 'doc.text.fill', android: 'receipt_long', web: 'receipt_long' },
  business: { ios: 'building.2.fill', android: 'storefront', web: 'storefront' },
  warning: { ios: 'exclamationmark.triangle.fill', android: 'warning', web: 'warning' },
  empty: { ios: 'tray', android: 'inbox', web: 'inbox' },
  calendar: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
};

type SymbolIconProps = {
  name: AppSymbol;
  size?: number;
  color?: string;
};

export function SymbolIcon({ name, size = 20, color }: SymbolIconProps) {
  return <SymbolView name={NAMES[name]} size={size} tintColor={color} weight="medium" />;
}
