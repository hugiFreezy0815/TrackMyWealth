import { StyleSheet, Text, View } from 'react-native';
import { useIntl } from 'react-intl';

import { Banner } from '@/components/shared';
import { TypeScale } from '@/constants/theme';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';

/** M24: shown above every signed-in screen while the device is offline. */
export function OfflineBanner() {
  const online = useOnline();
  const intl = useIntl();
  const theme = useTheme();
  if (online) return null;
  return (
    <View style={styles.frame}>
      <Banner tone="warning" accessible accessibilityRole="alert">
        <Text style={{ ...TypeScale.bodyMedium, color: theme.textPrimary }}>
          {intl.formatMessage({ id: 'error.offline' })}
        </Text>
      </Banner>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { paddingHorizontal: 16, paddingTop: 8 },
});
