import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform } from 'react-native';
import { useIntl } from 'react-intl';

import { ShellScreen } from './screen';
import { ScreenHeader } from './screen-header';

export function ModalFormScreen({ title, children }: { title: string; children: ReactNode }) {
  const router = useRouter();
  const intl = useIntl();

  if (Platform.OS === 'web') return <ShellScreen title={title}>{children}</ShellScreen>;

  return (
    <ShellScreen>
      <ScreenHeader
        title={title}
        back={{
          icon: 'x',
          label: intl.formatMessage({ id: 'ui.close' }),
          onPress: () => {
            if (router.canGoBack()) router.back();
            else router.replace('/overview');
          },
        }}
      />
      {children}
    </ShellScreen>
  );
}
