import { StyleSheet, Switch, View } from 'react-native';
import { useIntl } from 'react-intl';

import { ActionButton } from '@/components/shared';
import { ThemedText } from '@/components/themed-text';
import { OverviewNameSettings } from '@/features/overview-name/settings-row';
import { setAmountsHidden, useAmountsHidden } from '@/features/privacy/amount-visibility';
import { ShellScreen } from '@/features/shell/screen';
import { useSignOut } from '@/features/shell/use-sign-out';

export default function SettingsRoute() {
  const intl = useIntl();
  const hidden = useAmountsHidden();
  const signOut = useSignOut();
  return (
    <ShellScreen title={intl.formatMessage({ id: 'nav.settings' })} privacyToggle={false}>
      <OverviewNameSettings />
      <View style={styles.preference}>
        <View style={styles.label}>
          <ThemedText type="smallBold">
            {intl.formatMessage({ id: 'privacy.hideAmounts' })}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {intl.formatMessage({ id: 'privacy.hideAmounts.detail' })}
          </ThemedText>
        </View>
        {/* The native switch and web checkbox already expose the switch role. */}
        <Switch
          accessibilityLabel={intl.formatMessage({ id: 'privacy.hideAmounts' })}
          value={hidden}
          onValueChange={(value) => void setAmountsHidden(value)}
        />
      </View>
      <View style={styles.signOut}>
        <ActionButton
          variant="secondary"
          label={intl.formatMessage({ id: 'auth.signOut' })}
          onPress={() => void signOut()}
        />
      </View>
    </ShellScreen>
  );
}

const styles = StyleSheet.create({
  preference: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 56 },
  label: { flex: 1, gap: 4 },
  signOut: { alignSelf: 'flex-start' },
});
