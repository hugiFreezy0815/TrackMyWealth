import { useState } from 'react';
import { Platform, Pressable, Text } from 'react-native';

import { BottomSheet } from '@/components/shared';
import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { useText } from './statement-text';

/**
 * The global Import entry (S7 v2, #702): the web header's "Import" button (W01r), and on a phone
 * the "+" menu (M03r). The menu holds only "Import statement" until "Add account" ships from here
 * (PO 2026-12-02).
 */
export function GlobalImportAction({ onImport }: { onImport: () => void }) {
  const t = useText();
  const theme = useTheme();
  const [menu, setMenu] = useState(false);

  if (Platform.OS === 'web') {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onImport}
        style={{
          minHeight: 44,
          justifyContent: 'center',
          paddingHorizontal: Spacing.compact,
          borderRadius: Radii.control,
          borderWidth: 1,
          borderColor: theme.borderStrong,
          backgroundColor: theme.bgSurface,
        }}
      >
        <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>
          {t('import.entry')}
        </Text>
      </Pressable>
    );
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('import.entry.menu')}
        onPress={() => setMenu(true)}
        style={{
          width: 44,
          height: 44,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: Radii.pill,
          borderWidth: 1,
          borderColor: theme.borderDefault,
          backgroundColor: theme.bgSurface,
        }}
      >
        <Text
          importantForAccessibility="no"
          style={{ ...TypeScale.headingMedium, color: theme.textPrimary }}
        >
          +
        </Text>
      </Pressable>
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
