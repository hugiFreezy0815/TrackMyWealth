import { type ComponentRef, useContext, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type ViewStyle,
} from 'react-native';
import { useIntl, type IntlShape } from 'react-intl';
import { SafeAreaInsetsContext, SafeAreaView } from 'react-native-safe-area-context';

import { getApiBaseUrl, NetworkError } from '@/api/client';
import { InvalidServerUrlError, saveServerUrl } from '@/api/server-url';
import { ActionButton, Banner, BrandLogo, Icon, IconButton, TextField } from '@/components/shared';
import { useDisabledReason } from '@/components/shared/disabled-reason';
import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { layoutFor } from '@/features/shell/navigation';
import { androidKeyboardPadding, useKeyboardOverlap } from '@/hooks/use-keyboard-overlap';
import { useTheme } from '@/hooks/use-theme';

import { CODE_LENGTH, CodeBoxes } from './code-boxes';
import { cancelMfa, signIn, verifyMfa } from './session';

const SERVER_PLACEHOLDER = 'https://wealth.example.com';

/**
 * M22 sign-in and M23 two-factor check. The desktop web puts them in the W10 layout: a brand panel
 * on the left, the form on the right (PO 2026-12-04; the panel has no figures, PO 2026-12-07).
 */
export function AuthScreen({ mfaRequired }: { mfaRequired: boolean }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && layoutFor(width) === 'desktop';
  const form = mfaRequired ? <MfaForm /> : <SignInForm showLogo={!desktop} />;
  const frame = useRef<ComponentRef<typeof View>>(null);
  const keyboardPadding = androidKeyboardPadding(
    useKeyboardOverlap(frame),
    useContext(SafeAreaInsetsContext)?.bottom ?? 0,
  );
  const android = Platform.OS === 'android';
  return (
    <SafeAreaView role="main" style={{ flex: 1, backgroundColor: theme.bgCanvas }}>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        {desktop ? <BrandPanel /> : null}
        {/* Android draws edge-to-edge (RN 0.88, target SDK 35+), so the window no longer resizes for
            the keyboard. iOS: the frame takes the keyboard's height as padding. Android: its
            keyboard coordinates leave out the system bars, which left "Sign in" under the keyboard
            at 200 % text, so the overlap is measured in the window and added below the form. */}
        <KeyboardAvoidingView
          style={{ flex: 1, backgroundColor: desktop ? theme.bgSurface : theme.bgCanvas }}
          behavior="padding"
          enabled={!android}
        >
          <View ref={frame} style={{ flex: 1 }}>
            <ScrollView
              // A new step starts at the top instead of keeping the previous step's scroll offset.
              key={mfaRequired ? 'mfa' : 'sign-in'}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                flexGrow: 1,
                justifyContent: desktop ? 'center' : 'flex-start',
                padding: Spacing.three,
                paddingTop: desktop ? Spacing.three : Spacing.four,
                paddingBottom: Spacing.three + keyboardPadding,
              }}
              testID="auth-scroll"
            >
              <View style={{ width: '100%', maxWidth: desktop ? 374 : 480, alignSelf: 'center' }}>
                {form}
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}

/** W10 left half: logo, headline and the three trust points on the brand gradient. No figures. */
function BrandPanel() {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });
  const gradient = {
    backgroundImage: 'linear-gradient(135deg, #0B1C3F 0%, #0A3D7A 45%, #00A896 100%)',
  } as unknown as ViewStyle;
  const point = (icon: 'lock' | 'shield' | 'globe', label: string) => (
    <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
      <Icon name={icon} size={16} color="#FFFFFF" />
      <Text style={{ ...TypeScale.labelMedium, color: '#FFFFFF' }}>{label}</Text>
    </View>
  );
  return (
    <View
      style={[
        {
          flex: 1,
          maxWidth: 800,
          backgroundColor: '#0A3D7A',
          paddingHorizontal: 64,
          paddingVertical: Spacing.six,
          justifyContent: 'space-between',
        },
        gradient,
      ]}
    >
      <BrandLogo tone="dark" />
      <View style={{ gap: Spacing.four, maxWidth: 560 }}>
        <Text
          accessibilityRole="header"
          aria-level={2}
          style={{ fontSize: 36, lineHeight: 44, fontWeight: '700', color: '#FFFFFF' }}
        >
          {t('auth.brand.headline')}
        </Text>
        <Text style={{ ...TypeScale.bodyLarge, color: '#FFFFFF', opacity: 0.85 }}>
          {t('auth.brand.subline')}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four }}>
          {point('lock', t('auth.brand.readOnly'))}
          {point('shield', t('auth.brand.noDataSold'))}
          {point('globe', t('auth.brand.selfHost'))}
        </View>
      </View>
      <View />
    </View>
  );
}

function SignInForm({ showLogo }: { showLogo: boolean }) {
  const intl = useIntl();
  const theme = useTheme();
  const emailInput = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const submitting = useRef(false);
  const [server, setServer] = useState(getApiBaseUrl);
  // "Connect to a server" is open without a saved server, and after Change.
  const [editingServer, setEditingServer] = useState(() => getApiBaseUrl() === '');
  const [serverDraft, setServerDraft] = useState(getApiBaseUrl);
  const [serverError, setServerError] = useState<string | undefined>(undefined);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Saves the address typed in "Connect to a server"; throws what `saveServerUrl` throws. */
  async function applyServer(): Promise<string> {
    const saved = await saveServerUrl(editingServer ? serverDraft : server);
    setServer(saved);
    setServerDraft(saved);
    setEditingServer(false);
    setServerError(undefined);
    return saved;
  }

  async function chooseServer(): Promise<boolean> {
    try {
      await applyServer();
      setError(null);
      return true;
    } catch (failure) {
      setServerError(errorMessage(failure, intl));
      return false;
    }
  }

  async function submit() {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError(null);
    try {
      // FR-CLI-007: the server is chosen before any credential is sent to it. An address still open
      // in "Connect to a server" is the one the member means; one it cannot use is explained at
      // the field, as with "Use this server".
      if (editingServer) {
        try {
          await applyServer();
        } catch (failure) {
          setServerError(errorMessage(failure, intl));
          return;
        }
      } else {
        await applyServer();
      }
      await signIn(email.trim(), password);
      // Sent and accepted: not kept in memory through the MFA step.
      setPassword('');
    } catch (failure) {
      setError(errorMessage(failure, intl));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  const label = intl.formatMessage({ id: 'auth.signIn' });
  return (
    <View style={{ gap: Spacing.three }}>
      {showLogo ? (
        <View style={{ paddingTop: Spacing.four, paddingBottom: Spacing.two }}>
          <BrandLogo />
        </View>
      ) : null}
      {/* Level 1: on web an explicit heading role would otherwise default to level 2. */}
      <Text
        accessibilityRole="header"
        aria-level={1}
        style={{ ...TypeScale.headingLarge, color: theme.textPrimary }}
      >
        {label}
      </Text>
      <ServerChoice
        server={server}
        editing={editingServer}
        draft={serverDraft}
        error={serverError}
        disabled={busy}
        onDraft={(value) => {
          setServerDraft(value);
          setServerError(undefined);
        }}
        onChange={() => {
          setServerDraft(server);
          setEditingServer(true);
        }}
        onUse={() => void chooseServer()}
        onNext={() =>
          void chooseServer().then((saved) => {
            if (saved) emailInput.current?.focus();
          })
        }
      />
      <TextField
        label={intl.formatMessage({ id: 'auth.email' })}
        ref={emailInput}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="username"
        keyboardType="email-address"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordInput.current?.focus()}
        value={email}
        onChangeText={setEmail}
      />
      <TextField
        label={intl.formatMessage({ id: 'auth.password' })}
        ref={passwordInput}
        secureTextEntry
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
        // Valid HTML on web; maps to the same native autofill hint as "password".
        autoComplete="current-password"
        textContentType="password"
        value={password}
        onChangeText={setPassword}
      />
      {error ? <ErrorNotice text={error} /> : null}
      <SubmitButton label={label} busy={busy} onPress={() => void submit()} />
    </View>
  );
}

/** M22 "Server" row with Change; Change opens "Connect to a server" in place (FR-CLI-007). */
function ServerChoice({
  server,
  editing,
  draft,
  error,
  disabled,
  onDraft,
  onChange,
  onUse,
  onNext,
}: {
  server: string;
  editing: boolean;
  draft: string;
  error?: string;
  disabled: boolean;
  onDraft: (value: string) => void;
  onChange: () => void;
  onUse: () => void;
  /** Return in the address field: use it, then go on to Email. */
  onNext: () => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const t = (id: string) => intl.formatMessage({ id });
  const card = {
    backgroundColor: theme.bgSurface,
    borderColor: theme.borderDefault,
    borderWidth: 1,
    // M22: the server row and its sheet are 12 px rounded.
    borderRadius: 12,
  } as const;

  if (editing) {
    return (
      <View style={[card, { padding: Spacing.three, gap: Spacing.compact }]}>
        <Text style={{ ...TypeScale.headingSmall, color: theme.textPrimary }}>
          {t('auth.server.connectTitle')}
        </Text>
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
          {t('auth.server.connectHelp')}
        </Text>
        <TextField
          label={t('auth.server.address')}
          placeholder={SERVER_PLACEHOLDER}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={onNext}
          value={draft}
          onChangeText={onDraft}
          error={error}
          editable={!disabled}
        />
        <ActionButton
          variant="secondary"
          label={t('auth.server.use')}
          disabled={disabled}
          onPress={onUse}
        />
      </View>
    );
  }

  return (
    <View
      style={[
        card,
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 14,
          paddingVertical: Spacing.compact,
        },
      ]}
    >
      <Icon name="globe" size={18} color={theme.textPrimary} />
      <View style={{ flex: 1, minWidth: 0, gap: Spacing.half }}>
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{t('auth.server')}</Text>
        <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }} numberOfLines={2}>
          {hostOf(server) ?? t('auth.server.notSet')}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('auth.server.change')}, ${t('auth.server')}`}
        aria-disabled={disabled}
        disabled={disabled}
        onPress={onChange}
        style={{ minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' }}
      >
        <Text style={{ ...TypeScale.labelSmall, color: theme.brandLink }}>
          {t('auth.server.change')}
        </Text>
      </Pressable>
    </View>
  );
}

/** The host of a server address, e.g. "wealth.example.com"; the address itself if it has none. */
export function hostOf(server: string): string | null {
  if (!server) return null;
  const match = /^[a-z][a-z0-9+.-]*:\/\/([^/?#]+)/i.exec(server);
  return match ? match[1] : server;
}

function MfaForm() {
  const intl = useIntl();
  const theme = useTheme();
  const t = (id: string) => intl.formatMessage({ id });
  const submitting = useRef(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const complete = code.length === CODE_LENGTH;

  async function submit() {
    // A partial code always fails and spends one of the server's limited attempts.
    if (submitting.current || !complete) return;
    submitting.current = true;
    setBusy(true);
    setError(null);
    try {
      await verifyMfa(code);
    } catch (failure) {
      setError(errorMessage(failure, intl));
    } finally {
      submitting.current = false;
      setCode('');
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: Spacing.three }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.one }}>
        <IconButton
          icon="chevron-left"
          label={t('auth.mfa.back')}
          disabled={busy}
          onPress={cancelMfa}
        />
        <Text style={{ ...TypeScale.headingSmall, color: theme.textPrimary }}>
          {t('auth.mfa.header')}
        </Text>
      </View>
      <View style={{ gap: Spacing.compact }}>
        <Text
          accessibilityRole="header"
          aria-level={1}
          style={{ ...TypeScale.headingLarge, color: theme.textPrimary }}
        >
          {t('auth.mfa.title')}
        </Text>
        <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>
          {t('auth.mfa.help')}
        </Text>
      </View>
      <CodeBoxes
        label={t('auth.authenticatorCode')}
        value={code}
        onChange={setCode}
        onSubmit={() => void submit()}
        disabled={busy}
      />
      {error ? <ErrorNotice text={error} /> : null}
      <SubmitButton
        label={t('auth.verifyCode')}
        busy={busy}
        disabledReason={complete ? undefined : t('auth.mfa.incomplete')}
        onPress={() => void submit()}
      />
    </View>
  );
}

/** M22: a failed sign-in as a banner with its icon. */
function ErrorNotice({ text }: { text: string }) {
  const theme = useTheme();
  return (
    <Banner tone="warning">
      <Text accessibilityRole="alert" style={{ ...TypeScale.caption, color: theme.textPrimary }}>
        {text}
      </Text>
    </Banner>
  );
}

function SubmitButton({
  label,
  busy,
  onPress,
  disabledReason,
}: {
  label: string;
  busy: boolean;
  onPress: () => void;
  /** Why the button cannot be used yet; given to screen readers. */
  disabledReason?: string;
}) {
  const theme = useTheme();
  const reason = useDisabledReason(busy ? undefined : disabledReason);
  const off = busy || disabledReason != null;
  return (
    <Pressable
      accessibilityRole="button"
      // The spinner replaces the text while busy; the button keeps its name for screen readers.
      accessibilityLabel={label}
      aria-busy={busy}
      aria-disabled={off}
      disabled={off}
      onPress={onPress}
      {...reason.props}
      style={{
        minHeight: 44,
        borderRadius: Radii.control,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: Spacing.three,
        backgroundColor: theme.brandPrimary,
        opacity: off ? 0.6 : 1,
      }}
    >
      {busy ? (
        <ActivityIndicator color={theme.textOnBrand} />
      ) : (
        <Text style={{ ...TypeScale.labelMedium, color: theme.textOnBrand }}>{label}</Text>
      )}
      {reason.note}
    </Pressable>
  );
}

function errorMessage(failure: unknown, intl: IntlShape): string {
  if (failure instanceof InvalidServerUrlError) {
    return intl.formatMessage({
      id:
        failure.reason === 'insecure'
          ? 'auth.error.serverUrlInsecure'
          : 'auth.error.serverUrlFormat',
    });
  }
  // Not the credentials' fault: saying so would send the user hunting for a typo.
  if (failure instanceof NetworkError) return intl.formatMessage({ id: 'auth.error.network' });
  // One message for every other refusal: it never tells which of email, password or code was wrong.
  return intl.formatMessage({ id: 'auth.error.signIn' });
}
