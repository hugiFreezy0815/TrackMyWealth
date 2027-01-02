import { useState } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, Text } from 'react-native';

import { Dialog, Icon } from '@/components/shared';
import { Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { msg } from '@/features/overview/overview-text';
import { useTheme } from '@/hooks/use-theme';

import { ACCOUNT_SORTS, type AccountSort } from './model';

/** M26 "Value ⌄": opens a dialog with the orders, as on Investments and the account (#753). */
export function AccountSortControl({
  sort,
  onSort,
}: {
  sort: AccountSort;
  onSort: (sort: AccountSort) => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const label = (key: AccountSort) => msg(intl, 'section.sort.' + key);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={msg(intl, 'section.sortCurrent', { order: label(sort) })}
        onPress={() => setOpen(true)}
        style={{
          minHeight: TouchTarget,
          flexDirection: 'row',
          alignItems: 'center',
          gap: Spacing.one,
        }}
      >
        <Text style={{ ...TypeScale.labelSmall, color: theme.brandLink }}>{label(sort)}</Text>
        <Icon name="chevron-down" size={16} color={theme.brandLink} />
      </Pressable>
      <Dialog visible={open} title={msg(intl, 'section.sort')} onClose={() => setOpen(false)}>
        {ACCOUNT_SORTS.map((option) => (
          <Pressable
            key={option}
            accessibilityRole="radio"
            aria-checked={option === sort}
            onPress={() => {
              onSort(option);
              setOpen(false);
            }}
            style={{
              minHeight: TouchTarget,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: Spacing.two,
            }}
          >
            <Text style={{ ...TypeScale.bodyMedium, color: theme.textPrimary, flexShrink: 1 }}>
              {label(option)}
            </Text>
            {option === sort ? <Icon name="check" color={theme.brandLink} /> : null}
          </Pressable>
        ))}
      </Dialog>
    </>
  );
}
