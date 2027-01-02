import type { ReactNode } from 'react';
import type { IntlShape } from 'react-intl';
import { Text } from 'react-native';

import { TypeScale } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type MessageValues = Record<string, string | number>;

export function msg(intl: IntlShape, id: string, values?: MessageValues): string {
  return intl.formatMessage({ id }, values);
}

/** Secondary copy on the overview cards; `warning` uses the warning ink. */
export function InfoText({
  children,
  warning = false,
  small = false,
}: {
  children: ReactNode;
  warning?: boolean;
  small?: boolean;
}) {
  const theme = useTheme();
  return (
    <Text
      style={{
        ...(small ? TypeScale.caption : TypeScale.bodyMedium),
        color: warning ? theme.statusWarning : theme.textSecondary,
        flexShrink: 1,
      }}
    >
      {children}
    </Text>
  );
}

/** A heading above its card (M03 "Portfolios", "October cash flow"). */
export function SectionHeading({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={{ ...TypeScale.headingSmall, color: theme.textPrimary }}
    >
      {children}
    </Text>
  );
}

const GREETINGS = {
  morning: 'overview.greeting.morning',
  afternoon: 'overview.greeting.afternoon',
  evening: 'overview.greeting.evening',
} as const;

const NAMED_GREETINGS = {
  morning: 'overview.greeting.morning.named',
  afternoon: 'overview.greeting.afternoon.named',
  evening: 'overview.greeting.evening.named',
} as const;

/**
 * "Good evening, Anna" above the Overview title, also on its portfolio tabs (M03, M05). Without a
 * name when the server sends none (#760).
 */
export function greeting(intl: IntlShape, name?: string | null): string {
  const hour = new Date().getHours();
  const time = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
  return name ? msg(intl, NAMED_GREETINGS[time], { name }) : msg(intl, GREETINGS[time]);
}
