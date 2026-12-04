import { useId, useState } from 'react';
import { Platform, Pressable, Text, useWindowDimensions } from 'react-native';

import { ActionButton, BottomSheet, IconButton } from '@/components/shared';
import { TypeScale } from '@/constants/theme';
import { layoutFor } from '@/features/shell/navigation';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';

import { useText } from './statement-text';

/**
 * The global Import entry (S7 v2, #702): the desktop web header's "Import" button (W01), and
 * elsewhere the "+" menu (M03). The Portfolio View also offers "Add account" here (W02, PO
 * 2026-12-03): the account belongs to the portfolio on screen. An import needs the server, so its
 * entry is disabled offline (#774).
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
  const reasonId = useId();
  const offlineReason = useOnline() ? undefined : t('account.offlineImportDisabled');

  if (Platform.OS === 'web' && layoutFor(width) === 'desktop') {
    return (
      <>
        <ActionButton
          variant="secondary"
          icon="upload"
          label={t('import.entry')}
          disabled={offlineReason != null}
          accessibilityHint={offlineReason}
          describedBy={offlineReason && reasonId}
          onPress={onImport}
        />
        {offlineReason ? (
          <Text nativeID={reasonId} style={{ display: 'none' }}>
            {offlineReason}
          </Text>
        ) : null}
        {onAddAccount ? (
          <ActionButton icon="plus" label={t('portfolio.addAccount')} onPress={onAddAccount} />
        ) : null}
      </>
    );
  }

  const entry = (label: string, action: () => void, disabledReason?: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={disabledReason}
      aria-describedby={disabledReason && reasonId}
      aria-disabled={disabledReason != null}
      disabled={disabledReason != null}
      onPress={() => {
        setMenu(false);
        action();
      }}
      style={{ minHeight: 48, justifyContent: 'center', opacity: disabledReason ? 0.5 : 1 }}
    >
      <Text style={{ ...TypeScale.bodyLarge, color: theme.textPrimary }}>{label}</Text>
    </Pressable>
  );

  return (
    <>
      <IconButton icon="plus" label={t('import.entry.menu')} onPress={() => setMenu(true)} />
      <BottomSheet title={t('import.entry.menu')} visible={menu} onClose={() => setMenu(false)}>
        {entry(t('import.entry.statement'), onImport, offlineReason)}
        {offlineReason ? (
          <Text nativeID={reasonId} style={{ ...TypeScale.caption, color: theme.textSecondary }}>
            {offlineReason}
          </Text>
        ) : null}
        {onAddAccount ? entry(t('portfolio.addAccount'), onAddAccount) : null}
      </BottomSheet>
    </>
  );
}
