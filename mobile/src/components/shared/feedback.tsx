import { useCallback, useContext, useRef, type ComponentRef, type ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { ApiError } from '@/api/client';
import { problemReaction, type ClientReaction, type ProblemReaction } from '@/api/problems';
import { Radii, Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { formatDate, formatDateTime } from '@/format/date';
import { useKeyboardOverlap } from '@/hooks/use-keyboard-overlap';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useTheme } from '@/hooks/use-theme';

import { Banner } from './banner';
import { ActionButton } from './button';
import { EscapeDepth } from './escape-depth';
import { useEscapeKey } from './escape-key';
import { useSheetDrag } from './sheet-drag';

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const theme = useTheme();
  const intl = useIntl();
  return (
    <View style={{ padding: Spacing.four, gap: Spacing.two, alignItems: 'center' }}>
      <Text
        accessibilityRole="header"
        style={{ ...TypeScale.headingMedium, color: theme.textPrimary, textAlign: 'center' }}
      >
        {title ?? intl.formatMessage({ id: 'ui.empty' })}
      </Text>
      {description ? (
        <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary, textAlign: 'center' }}>
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? <ActionButton label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

/** Use the code's message when known, or its HTTP-status reaction for a newer code. */
export function problemMessageKey(problem: Pick<ProblemReaction, 'code' | 'reaction'>): string {
  return problem.code ? `problem.${problem.code}` : `problem.reaction.${problem.reaction}`;
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const NO_RETRY_REACTIONS: readonly ClientReaction[] = [
  'REAUTHENTICATE',
  'SHOW',
  'FIX_INPUT',
  // #576: the root layout already shows the update screen; the same request fails until then.
  'UPDATE_APP',
];

export function ErrorBanner({
  error,
  message,
  onRetry,
}: {
  error?: unknown;
  message?: string;
  onRetry?: () => void;
}) {
  const theme = useTheme();
  const intl = useIntl();
  const reaction = error instanceof ApiError ? problemReaction(error) : null;
  // Use catalogue copy instead of exposing the server's raw title or detail.
  const text =
    message ?? intl.formatMessage({ id: reaction ? problemMessageKey(reaction) : 'error.generic' });
  // Retrying cannot help when the member must sign in again, change the input, or the same
  // request is bound to fail again.
  const showRetry =
    onRetry != null && (!reaction || !NO_RETRY_REACTIONS.includes(reaction.reaction));
  return (
    <Banner tone="error" accessibilityRole="alert">
      <Text style={{ ...TypeScale.bodyMedium, color: theme.textPrimary }}>{text}</Text>
      {reaction?.correlationId ? (
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
          {reaction.correlationId}
        </Text>
      ) : null}
      {showRetry ? (
        <View style={{ alignSelf: 'flex-start' }}>
          <ActionButton
            variant="secondary"
            onPress={onRetry}
            label={intl.formatMessage({ id: 'error.retry' })}
          />
        </View>
      ) : null}
    </Banner>
  );
}
export function OfflineBanner({
  lastUpdated,
}: {
  /** ISO date or date-time of the last successful load. */
  lastUpdated?: string;
}) {
  const theme = useTheme();
  const intl = useIntl();
  return (
    <Banner tone="warning" accessibilityRole="alert">
      <Text style={{ ...TypeScale.labelMedium, fontWeight: '600', color: theme.textPrimary }}>
        {intl.formatMessage({ id: 'ui.offline' })}
      </Text>
      <Text style={{ ...TypeScale.bodyMedium, color: theme.textPrimary }}>
        {intl.formatMessage({ id: 'error.offline' })}
      </Text>
      {lastUpdated ? (
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
          {intl.formatMessage(
            { id: 'ui.lastUpdated' },
            {
              date: DATE_ONLY.test(lastUpdated)
                ? formatDate(lastUpdated, intl.locale)
                : formatDateTime(lastUpdated, intl.locale),
            },
          )}
        </Text>
      ) : null}
    </Banner>
  );
}
export function LoadingSkeleton({
  width = '100%',
  height = 16,
  count = 3,
}: {
  width?: DimensionValue;
  height?: number;
  count?: number;
}) {
  const theme = useTheme();
  const intl = useIntl();
  return (
    <View
      // A label needs a role on the web (axe aria-prohibited-attr): this is a busy progress bar.
      accessibilityRole="progressbar"
      accessibilityLabel={intl.formatMessage({ id: 'ui.loading' })}
      aria-busy
      style={{ gap: Spacing.compact }}
    >
      {Array.from({ length: Math.max(0, Math.min(20, count)) }, (_, index) => (
        <View
          key={index}
          style={{
            width,
            height,
            backgroundColor: theme.bgSubtle,
            borderRadius: Radii.control,
          }}
        />
      ))}
    </View>
  );
}

/**
 * Web: whether the browser treats the element's current focus as keyboard focus. A pointer press
 * on a non-text element never matches `:focus-visible`; the modal's Tab wrap does.
 */
function keyboardFocus(target: unknown): boolean {
  try {
    return (target as Element).matches(':focus-visible');
  } catch {
    // Browsers without :focus-visible keep the previous behaviour.
    return true;
  }
}

type DialogProps = {
  title: string;
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  /** The close button's text; "Close" by default. */
  closeLabel?: string;
  /** Prevent dismissing a modal while a form submission is in flight. */
  closeDisabled?: boolean;
  /** After the close animation, once the modal (and its web focus trap) is gone. */
  onDismiss?: () => void;
  focusOnOpen?: () => void;
  contentStyle?: StyleProp<ViewStyle>;
  /** For content that may be taller than the screen, also at large text: keeps Close reachable. */
  scrollable?: boolean;
  /** For content with text fields: the dialog leaves the space the keyboard covers (native). */
  keyboardAware?: boolean;
};

export function Dialog({
  title,
  visible,
  onClose,
  children,
  closeLabel,
  closeDisabled = false,
  onDismiss,
  focusOnOpen,
  contentStyle,
  scrollable = false,
  keyboardAware = false,
  placement = 'center',
}: DialogProps & { placement?: 'center' | 'bottom' }) {
  const theme = useTheme();
  const intl = useIntl();
  const bottom = placement === 'bottom';
  const nativeSheet = bottom && Platform.OS !== 'web';
  // A modal covers the whole screen, so the shell's safe area does not apply inside it.
  const insets = useContext(SafeAreaInsetsContext);
  const reducedMotion = useReducedMotion();
  const requestClose = useCallback(() => {
    if (!closeDisabled) onClose();
  }, [closeDisabled, onClose]);
  const { offset, ...grabberHandlers } = useSheetDrag(
    nativeSheet && visible && !closeDisabled,
    reducedMotion,
    requestClose,
  );
  const overlay = useRef<ComponentRef<typeof View>>(null);
  const keyboard = useKeyboardOverlap(overlay, null, { enabled: visible && keyboardAware });
  const Surface = nativeSheet ? Animated.View : View;
  const escapeDepth = useEscapeKey(visible, requestClose);
  const contentLayout = { padding: Spacing.four, gap: Spacing.three };
  const content = (
    <>
      <Text
        accessibilityRole="header"
        style={{ ...TypeScale.headingMedium, color: theme.textPrimary }}
      >
        {title}
      </Text>
      <EscapeDepth.Provider value={escapeDepth}>{children}</EscapeDepth.Provider>
      <Pressable
        accessibilityRole="button"
        disabled={closeDisabled}
        aria-disabled={closeDisabled}
        onPress={requestClose}
        style={{
          minHeight: TouchTarget,
          justifyContent: 'center',
          opacity: closeDisabled ? 0.5 : 1,
        }}
      >
        <Text style={{ ...TypeScale.labelMedium, color: theme.brandLink }}>
          {closeLabel ?? intl.formatMessage({ id: 'ui.close' })}
        </Text>
      </Pressable>
    </>
  );
  return (
    <Modal
      testID="shared-dialog-modal"
      accessibilityLabel={Platform.OS === 'web' ? title : undefined}
      transparent
      visible={visible}
      animationType={reducedMotion ? 'none' : bottom ? 'slide' : 'fade'}
      // Native: Android's back button. Web: only react-native-web's own Escape, which useEscapeKey
      // handles for the dialog on top, so it is left out there.
      onRequestClose={Platform.OS === 'web' ? undefined : requestClose}
      onDismiss={onDismiss}
      onShow={focusOnOpen}
    >
      <View
        ref={overlay}
        testID="shared-dialog-overlay"
        style={{
          flex: 1,
          justifyContent: bottom ? 'flex-end' : 'center',
          backgroundColor: theme.bgOverlay,
          padding: bottom ? 0 : Spacing.four,
          paddingTop: bottom ? 0 : Math.max(Spacing.four, insets?.top ?? 0),
          paddingBottom: keyboard + (bottom ? 0 : Math.max(Spacing.four, insets?.bottom ?? 0)),
        }}
      >
        <Surface
          accessibilityViewIsModal
          style={[
            {
              backgroundColor: theme.bgSurface,
              borderRadius: bottom ? 0 : Radii.card,
              borderTopLeftRadius: Radii.card,
              borderTopRightRadius: Radii.card,
            },
            scrollable ? { maxHeight: '100%' } : contentLayout,
            contentStyle,
            nativeSheet && {
              paddingBottom: Math.max(insets?.bottom ?? 0, Spacing.four),
              transform: [{ translateY: offset }],
            },
          ]}
        >
          {nativeSheet ? (
            <View
              {...grabberHandlers}
              accessible={false}
              style={{ minHeight: TouchTarget, alignItems: 'center', justifyContent: 'center' }}
            >
              <View
                style={{
                  width: 32,
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: theme.borderDefault,
                }}
              />
            </View>
          ) : null}
          {scrollable ? (
            <ScrollView
              testID="shared-dialog-scroll"
              tabIndex={-1}
              onFocus={(event) => {
                // The web modal attempts to focus each ancestor while wrapping Tab.
                // Send that focus to the initial control so the trap can find the right boundary.
                // A pointer press inside the dialog focuses this container too; leave that focus
                // alone so a tap does not jump to the initial control (and open a phone keyboard).
                if (event.target === event.currentTarget && keyboardFocus(event.currentTarget)) {
                  focusOnOpen?.();
                }
              }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={contentLayout}
            >
              {content}
            </ScrollView>
          ) : (
            content
          )}
        </Surface>
      </View>
    </Modal>
  );
}
/** A modal sheet anchored to the bottom edge; #487 owns route-level presentation. */
export function BottomSheet(props: DialogProps) {
  return <Dialog {...props} placement="bottom" />;
}

export function ConflictDialog({
  visible,
  onReview,
  onDiscard,
  onClose,
  onDismiss,
}: {
  visible: boolean;
  onReview: () => void;
  onDiscard: () => void;
  onClose: () => void;
  onDismiss?: () => void;
}) {
  const theme = useTheme();
  const intl = useIntl();
  return (
    <Dialog
      visible={visible}
      onClose={onClose}
      onDismiss={onDismiss}
      title={intl.formatMessage({ id: 'conflict.title' })}
    >
      <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>
        {intl.formatMessage({ id: 'conflict.detail' })}
      </Text>
      <ActionButton label={intl.formatMessage({ id: 'conflict.review' })} onPress={onReview} />
      <ActionButton
        variant="secondary"
        label={intl.formatMessage({ id: 'conflict.discard' })}
        onPress={onDiscard}
      />
    </Dialog>
  );
}
export function RefreshingIndicator({ active }: { active: boolean }) {
  const theme = useTheme();
  return active ? <ActivityIndicator color={theme.brandPrimary} /> : null;
}
