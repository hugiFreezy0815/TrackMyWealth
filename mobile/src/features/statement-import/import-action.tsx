import { useState } from 'react';
import { Platform, Pressable, Text, useWindowDimensions } from 'react-native';

import { ActionButton, BottomSheet, IconButton } from '@/components/shared';
import { TypeScale } from '@/constants/theme';
import { layoutFor } from '@/features/shell/navigation';
import { useTheme } from '@/hooks/use-theme';

import { useText } from './statement-text';

/**
 * The global Import entry (S7 v2, #702): the desktop web header's "Import" button (W01), and
 * elsewhere the "+" menu (M03). The Portfolio View also offers "Add account" here (W02, PO
 * 2026-12-03): the account belongs to the portfolio on screen.
 */
export function GlobalImportAction({
  onImport,
  onAddAccount,
}: {
  onImport: () => void;
  onAddAccount?: () => void;
}) {
  const t = useText();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [menu, setMenu] = useState(false);

  if (Platform.OS === 'web' && layoutFor(width) === 'desktop') {
    return (
      <>
        <ActionButton
          variant="secondary"
          icon="upload"
          label={t('import.entry')}
          onPress={onImport}
        />
        {onAddAccount ? (
          <ActionButton icon="plus" label={t('portfolio.addAccount')} onPress={onAddAccount} />
        ) : null}
      </>
    );
  }

  const entry = (label: string, action: () => void) => (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        setMenu(false);
        action();
      }}
      style={{ minHeight: 48, justifyContent: 'center' }}
    >
      <Text style={{ ...TypeScale.bodyLarge, color: theme.textPrimary }}>{label}</Text>
    </Pressable>
  );

  return (
    <>
      <IconButton icon="plus" label={t('import.entry.menu')} onPress={() => setMenu(true)} />
      <BottomSheet title={t('import.entry.menu')} visible={menu} onClose={() => setMenu(false)}>
        {entry(t('import.entry.statement'), onImport)}
        {onAddAccount ? entry(t('portfolio.addAccount'), onAddAccount) : null}
      </BottomSheet>
    </>
  );
}
