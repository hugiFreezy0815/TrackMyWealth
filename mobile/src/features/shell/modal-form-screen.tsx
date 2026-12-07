import { useIsFocused } from 'expo-router';
import { useContext, type ReactNode } from 'react';
import { Platform, View } from 'react-native';
import { useIntl } from 'react-intl';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/use-theme';

import { leaveScreen } from './leave';
import { OfflineBanner } from './offline-banner';
import { ShellScreen } from './screen';
import { ScreenHeader } from './screen-header';
import { ToastHost } from './toast';
import { useAppRouter } from '@/features/shell/tab-routes';

export function ModalFormScreen({ title, children }: { title: string; children: ReactNode }) {
  const router = useAppRouter();
  const intl = useIntl();
  const theme = useTheme();
  const focused = useIsFocused();
  const insets = useContext(SafeAreaInsetsContext);

  if (Platform.OS === 'web') return <ShellScreen title={title}>{children}</ShellScreen>;

  // An iOS page sheet covers the shell, so its banner, toast and safe area don't reach in here.
  const sheet = Platform.OS === 'ios';
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {sheet ? <OfflineBanner /> : null}
      <View style={{ flex: 1 }}>
        <ShellScreen bottomInset={sheet ? (insets?.bottom ?? 0) : 0}>
          <ScreenHeader
            title={title}
            back={{
              icon: 'x',
              label: intl.formatMessage({ id: 'ui.close' }),
              onPress: () => leaveScreen(router),
            }}
          />
          {children}
        </ShellScreen>
        {sheet && focused ? <ToastHost bottomInset={insets?.bottom ?? 0} /> : null}
      </View>
    </View>
  );
}
