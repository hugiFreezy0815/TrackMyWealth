import { Text, View } from 'react-native';

import { SectionCard } from '@/components/shared';
import { Radii, Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { useShellIdentity } from './shell-identity';

const AVATAR_SIZE = 40;

/** "Anna Meier" → "AM". Without a name, or with "anna.meier", the same from the login's parts. */
export function userInitials(displayName: string | null | undefined, email: string): string {
  const source = displayName?.trim() || email.split('@', 1)[0];
  return source
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0].toUpperCase())
    .join('');
}

/**
 * Who is signed in (#760): initials, name and e-mail at the foot of the sidebar (`15:96`) and in
 * the card at the top of More (M13). An administrator has no name. Shows nothing until the server
 * has sent the e-mail; a server older than the app never does.
 */
export function SignedInUser({ placement }: { placement: 'sidebar' | 'card' }) {
  const identity = useShellIdentity();
  const theme = useTheme();
  if (!identity?.email) return null;

  const { displayName, email } = identity;
  const nameStyle = placement === 'card' ? TypeScale.headingSmall : TypeScale.labelMedium;
  const user = (
    <View
      testID="signed-in-user"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.compact,
        minHeight: TouchTarget,
      }}
    >
      <View
        // Decorative: the name and e-mail are beside it.
        aria-hidden
        style={{
          width: AVATAR_SIZE,
          height: AVATAR_SIZE,
          flexShrink: 0,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: Radii.pill,
          backgroundColor: theme.chart5,
        }}
      >
        <Text
          // The circle has a fixed size, so its initials do not grow with the text size.
          allowFontScaling={false}
          style={{ ...TypeScale.labelMedium, color: theme.brandNavy }}
        >
          {userInitials(displayName, email)}
        </Text>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        {displayName ? (
          <Text numberOfLines={1} style={{ ...nameStyle, color: theme.textPrimary }}>
            {displayName}
          </Text>
        ) : null}
        <Text numberOfLines={1} style={{ ...TypeScale.caption, color: theme.textSecondary }}>
          {email}
        </Text>
      </View>
    </View>
  );
  if (placement === 'card') return <SectionCard>{user}</SectionCard>;
  return <View style={{ paddingHorizontal: Spacing.two, paddingTop: Spacing.two }}>{user}</View>;
}
