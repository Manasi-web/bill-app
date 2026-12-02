import { useState } from 'react';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { InvoiceFormScreen } from './src/screens/InvoiceFormScreen';
import { InvoiceListScreen } from './src/screens/InvoiceListScreen';
import { InvoicePreviewScreen } from './src/screens/InvoicePreviewScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { colors } from './src/theme';

type Screen =
  | { name: 'list' }
  | { name: 'create' }
  | { name: 'edit'; invoiceId: string }
  | { name: 'preview'; invoiceId: string }
  | { name: 'settings' };

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Root />
    </SafeAreaProvider>
  );
}

function Root() {
  const [screen, setScreen] = useState<Screen>({ name: 'list' });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }} edges={['top', 'bottom']}>
      {screen.name === 'list' ? (
        <InvoiceListScreen
          onCreate={() => setScreen({ name: 'create' })}
          onOpen={(invoiceId) => setScreen({ name: 'preview', invoiceId })}
          onSettings={() => setScreen({ name: 'settings' })}
        />
      ) : null}
      {screen.name === 'create' ? (
        <InvoiceFormScreen
          onCancel={() => setScreen({ name: 'list' })}
          onSaved={(invoiceId) => setScreen({ name: 'preview', invoiceId })}
        />
      ) : null}
      {screen.name === 'edit' ? (
        <InvoiceFormScreen
          invoiceId={screen.invoiceId}
          onCancel={() => setScreen({ name: 'preview', invoiceId: screen.invoiceId })}
          onSaved={(invoiceId) => setScreen({ name: 'preview', invoiceId })}
        />
      ) : null}
      {screen.name === 'preview' ? (
        <InvoicePreviewScreen
          invoiceId={screen.invoiceId}
          onBack={() => setScreen({ name: 'list' })}
          onEdit={() => setScreen({ name: 'edit', invoiceId: screen.invoiceId })}
          onDeleted={() => setScreen({ name: 'list' })}
        />
      ) : null}
      {screen.name === 'settings' ? <SettingsScreen onBack={() => setScreen({ name: 'list' })} /> : null}
    </SafeAreaView>
  );
}
