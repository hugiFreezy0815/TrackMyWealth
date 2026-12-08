import { Pressable, StyleSheet } from 'react-native';
import { useIntl } from 'react-intl';
import { linkKeyProps } from '@/components/shared/link-key';
import { ThemedText } from '@/components/themed-text';
import { ShellScreen } from '@/features/shell/screen';
import { useAppRouter } from '@/features/shell/tab-routes';

export default function MoreRoute() {
  const intl = useIntl();
  const router = useAppRouter();
  return (
    <ShellScreen title={intl.formatMessage({ id: 'nav.more' })} privacyToggle={false}>
      <Pressable
        accessibilityRole="link"
        style={styles.item}
        onPress={() => router.push('/settings')}
        {...linkKeyProps(() => router.push('/settings'))}
      >
        <ThemedText>{intl.formatMessage({ id: 'nav.settings' })}</ThemedText>
      </Pressable>
    </ShellScreen>
  );
}
const styles = StyleSheet.create({ item: { minHeight: 48, paddingVertical: 12 } });
