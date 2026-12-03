import { useState } from 'react';
import { Platform, Pressable, Text, useWindowDimensions } from 'react-native';

import { ActionButton, BottomSheet, IconButton } from '@/components/shared';
import { TypeScale } from '@/constants/theme';
import { layoutFor } from '@/features/shell/navigation';
import { useTheme } from '@/hooks/use-theme';

import { useText } from './statement-text';

/**
 * The global Import entry (S7 v2, #702): the desktop web header's "Import" button (W01), and
 * elsewhere the "+" menu (M03). The menu holds only "Import statement" until "Add account" ships from here
 * (PO 2026-12-02).
 */
export function GlobalImportAction({ onImport }: { onImport: () => void }) {
  const t = useText();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [menu, setMenu] = useState(false);

  if (Platform.OS === 'web' && layoutFor(width) === 'desktop') {
    return (
      <ActionButton
        variant="secondary"
        icon="upload"
        label={t('import.entry')}
        onPress={onImport}
      />
    );
  }

  return (
    <>
      <IconButton icon="plus" label={t('import.entry.menu')} onPress={() => setMenu(true)} />
      <BottomSheet title={t('import.entry.menu')} visible={menu} onClose={() => setMenu(false)}>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setMenu(false);
            onImport();
          }}
          style={{ minHeight: 48, justifyContent: 'center' }}
        >
          <Text style={{ ...TypeScale.bodyLarge, color: theme.textPrimary }}>
            {t('import.entry.statement')}
          </Text>
        </Pressable>
      </BottomSheet>
    </>
  );
}
