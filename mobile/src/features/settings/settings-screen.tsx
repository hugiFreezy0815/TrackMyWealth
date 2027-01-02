import type { Href } from 'expo-router';
import { useIntl } from 'react-intl';
import { Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';

import { APP_VERSION } from '@/api/app-version';
import { Icon, SectionCard, SettingsGroup, SettingsRow } from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { OverviewNameCard, OverviewNameRow } from '@/features/overview-name/settings-row';
import { setAmountsHidden, useAmountsHidden } from '@/features/privacy/amount-visibility';
import { layoutFor } from '@/features/shell/navigation';
import { ShellScreen } from '@/features/shell/screen';
import { SignedInUser } from '@/features/shell/signed-in-user';
import { useAppRouter } from '@/features/shell/tab-routes';
import { useSignOut } from '@/features/shell/use-sign-out';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';

/**
 * More (M13) and Settings (W09): the settings whose function exists (#756). On a phone, More shows
 * them directly; `/settings` shows the same. The desktop web lays them out as W09 cards.
 */
export function SettingsScreen({ titleKey }: { titleKey: 'nav.more' | 'nav.settings' }) {
  const intl = useIntl();
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && layoutFor(width) === 'desktop';
  return (
    <ShellScreen title={intl.formatMessage({ id: titleKey })} privacyToggle={false}>
      {desktop ? <DesktopSettings /> : <PhoneSettings />}
    </ShellScreen>
  );
}

function PhoneSettings() {
  const intl = useIntl();
  const router = useAppRouter();
  const online = useOnline();
  const t = (id: string) => intl.formatMessage({ id });
  return (
    <View style={{ gap: Spacing.three }}>
      <SignedInUser placement="card" />
      <SettingsGroup title={t('settings.group.data')}>
        <SettingsRow
          icon="upload"
          label={t('import.entry.statement')}
          role="link"
          disabledReason={online ? undefined : t('account.offlineImportDisabled')}
          onPress={() => router.push('/imports/new' as Href)}
        />
      </SettingsGroup>
      <SettingsGroup title={t('settings.group.preferences')}>
        <OverviewNameRow />
      </SettingsGroup>
      <SettingsGroup title={t('settings.group.privacy')}>
        <HideAmountsRow />
      </SettingsGroup>
      <SignOutAction />
      <VersionLine />
    </View>
  );
}

function DesktopSettings() {
  const intl = useIntl();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.four }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <OverviewNameCard />
      </View>
      <View style={{ width: 300, gap: Spacing.four }}>
        <SectionCard title={intl.formatMessage({ id: 'settings.group.privacy' })}>
          {/* The row brings its own side padding. */}
          <View style={{ marginHorizontal: -Spacing.three }}>
            <HideAmountsRow />
          </View>
        </SectionCard>
        <SignOutAction />
        <VersionLine />
      </View>
    </View>
  );
}

function HideAmountsRow() {
  const intl = useIntl();
  const hidden = useAmountsHidden();
  return (
    <SettingsRow
      icon="eye"
      label={intl.formatMessage({ id: 'privacy.hideAmounts' })}
      detail={intl.formatMessage({ id: 'privacy.hideAmounts.detail' })}
      switchValue={hidden}
      onSwitch={(value) => void setAmountsHidden(value)}
    />
  );
}

/** M13: "Sign out" as a red text action with its icon. */
function SignOutAction() {
  const intl = useIntl();
  const theme = useTheme();
  const signOut = useSignOut();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => void signOut()}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.two,
        minHeight: 44,
      }}
    >
      <Icon name="log-out" size={18} color={theme.statusLoss} />
      <Text style={{ ...TypeScale.labelMedium, color: theme.statusLoss }}>
        {intl.formatMessage({ id: 'auth.signOut' })}
      </Text>
    </Pressable>
  );
}

function VersionLine() {
  const intl = useIntl();
  const theme = useTheme();
  if (!APP_VERSION) return null;
  return (
    <Text style={{ ...TypeScale.caption, color: theme.textTertiary, textAlign: 'center' }}>
      {intl.formatMessage(
        { id: 'settings.version' },
        { app: intl.formatMessage({ id: 'app.name' }), version: APP_VERSION },
      )}
    </Text>
  );
}
