import { useIsFocused, type Href } from 'expo-router';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type MutableRefObject,
  type ReactNode,
  type RefObject,
} from 'react';
import { Modal, Platform, Text, View, useWindowDimensions } from 'react-native';
import { useIntl } from 'react-intl';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { ActionButton, Dialog, IconButton, moveAccessibilityFocus } from '@/components/shared';
import { EscapeDepth } from '@/components/shared/escape-depth';
import { useEscapeKey } from '@/components/shared/escape-key';
import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { DataChecksButton } from '@/features/data-checks/data-checks-button';
import { useKeyboardOverlap } from '@/hooks/use-keyboard-overlap';
import { useTheme } from '@/hooks/use-theme';

import { leaveScreen } from './leave';
import { layoutFor } from './navigation';
import { OfflineBanner } from './offline-banner';
import { ShellScreen } from './screen';
import { ScreenHeader } from './screen-header';
import { ToastHost } from './toast';
import type { DraftState } from './use-draft-guard';
import { useAppRouter } from '@/features/shell/tab-routes';

type CloseHandler = (() => void) | null;
type RootRef = RefObject<ComponentRef<typeof View> | null>;

/**
 * The native frame, which reaches the bottom of the screen. `useKeyboardOverlap` measures against
 * it: inside a sheet, window coordinates start at the sheet (#755).
 */
const RootContext = createContext<RootRef | null>(null);

export function useFormRoot(): RootRef | null {
  return useContext(RootContext);
}
type CloseControl = {
  handler: MutableRefObject<CloseHandler>;
  setDisabled: (disabled: boolean) => void;
  setUnfinished: (unfinished: boolean) => void;
};
const CloseContext = createContext<CloseControl | null>(null);
type HeaderOverride = { title: string; context?: string } | null;
const HeaderContext = createContext<((header: HeaderOverride) => void) | null>(null);

/**
 * Lets the form show another page heading while a step is open, e.g. M33 "Map the columns" with
 * the file above it. `null` keeps the form's own title.
 */
export function useFormHeader(header: HeaderOverride) {
  const setHeader = useContext(HeaderContext);
  const title = header?.title;
  const context = header?.context;
  useEffect(() => {
    if (!setHeader) return;
    setHeader(title === undefined ? null : { title, context });
    return () => setHeader(null);
  }, [setHeader, title, context]);
}

/** True only inside the W11 dialog, so a form embedded elsewhere keeps its page buttons. */
const FormDialogContext = createContext(false);

/**
 * Lets the form decide what the header × does, e.g. ask before discarding an open import (S7).
 * Without a handler, × leaves the screen. `disabled` greys × out, e.g. while a save runs.
 */
export function useFormClose(handler: CloseHandler, disabled = false, enabled = true) {
  const control = useContext(CloseContext);
  useEffect(() => {
    if (!control || !enabled) return;
    const ref = control.handler;
    ref.current = handler;
    return () => {
      if (ref.current === handler) ref.current = null;
    };
  }, [handler, control, enabled]);
  useEffect(() => {
    if (!control || !enabled) return;
    control.setDisabled(disabled);
    return () => control.setDisabled(false);
  }, [disabled, control, enabled]);
}

/**
 * The form holds work that only its own × asks about, so the header offers no other way out
 * meanwhile (the import's "Data checks" button, #689).
 */
export function useFormUnfinished(unfinished: boolean) {
  const control = useContext(CloseContext);
  useEffect(() => {
    if (!control || !unfinished) return;
    control.setUnfinished(true);
    return () => control.setUnfinished(false);
  }, [unfinished, control]);
}

/** W11: the add dialogs are 720 px wide on the desktop web. */
export const FORM_DIALOG_WIDTH = 720;

type Props = {
  title: string;
  children: ReactNode;
  /**
   * `add` (S5, S6): a pushed screen with ‹ on the phone web (M14, M17) and a dialog on the desktop
   * web (W11). `import` (S7): a page with × on the right (M32) and a plain page heading on the
   * desktop web (W17).
   */
  kind?: 'add' | 'import';
  /** The content scrolls itself and may keep a bar at the bottom (M14), so it gets the height. */
  fill?: boolean;
  /** Where × and ‹ lead on the web (native goes back): the page that opened the form. */
  leaveTo?: Href;
  /** From `useDraftGuard`: the desktop web dialog asks before it drops unsaved input. */
  draft?: DraftState;
  /** The widest the desktop web dialog gets. */
  dialogWidth?: number;
};

/**
 * The frame of the add and import forms. None of them has the eye control (PO 2026-12-05, #755):
 * the member's choice to hide amounts still applies inside them.
 */
export function ModalFormScreen(props: Props) {
  const handler = useRef<CloseHandler>(null);
  const [closeDisabled, setDisabled] = useState(false);
  const [header, setHeader] = useState<HeaderOverride>(null);
  const [unfinished, setUnfinished] = useState(false);
  const control = useMemo(() => ({ handler, setDisabled, setUnfinished }), []);
  const root = useRef<ComponentRef<typeof View>>(null);
  return (
    <CloseContext.Provider value={control}>
      <HeaderContext.Provider value={setHeader}>
        <RootContext.Provider value={root}>
          <Frame
            {...props}
            title={header?.title ?? props.title}
            context={header?.context}
            handler={handler}
            closeDisabled={closeDisabled}
            unfinished={unfinished}
            root={root}
          />
        </RootContext.Provider>
      </HeaderContext.Provider>
    </CloseContext.Provider>
  );
}

function Frame({
  title,
  context,
  children,
  kind = 'add',
  fill = false,
  leaveTo,
  draft = 'clean',
  dialogWidth = FORM_DIALOG_WIDTH,
  handler,
  closeDisabled,
  unfinished,
  root,
}: Props & {
  context?: string;
  handler: MutableRefObject<CloseHandler>;
  closeDisabled: boolean;
  unfinished: boolean;
  root: RootRef;
}) {
  const router = useAppRouter();
  const intl = useIntl();
  const theme = useTheme();
  const focused = useIsFocused();
  const insets = useContext(SafeAreaInsetsContext);
  const { width } = useWindowDimensions();
  // Chosen once: switching between the dialog and the page swaps the parent tree, which would
  // remount the form and drop what the member entered when the window is resized (#755).
  const [asDialog] = useState(
    () => Platform.OS === 'web' && layoutFor(width) === 'desktop' && kind === 'add',
  );
  const close = () => (handler.current ?? (() => leaveScreen(router, leaveTo)))();
  const closeButton = {
    label: intl.formatMessage({ id: 'ui.close' }),
    onPress: close,
    disabled: closeDisabled,
  };

  if (Platform.OS === 'web') {
    if (asDialog) {
      return (
        <FormDialog
          title={title}
          onClose={close}
          closeDisabled={closeDisabled}
          unsaved={draft === 'unsaved'}
          width={dialogWidth}
        >
          {children}
        </FormDialog>
      );
    }
    const header =
      kind === 'add' ? (
        <ScreenHeader
          title={title}
          privacyToggle={false}
          back={{
            label: intl.formatMessage({ id: 'ui.back' }),
            onPress: close,
            disabled: closeDisabled,
          }}
        />
      ) : (
        // W17 has no ×; the app keeps it on every width, the one way to discard an open import.
        <ScreenHeader
          title={title}
          context={context}
          privacyToggle={false}
          actions={
            <>
              {kind === 'import' && !unfinished ? (
                <DataChecksButton onPress={() => router.push('/checks')} />
              ) : null}
              <IconButton icon="x" {...closeButton} />
            </>
          }
        />
      );
    if (fill) return <FillFrame header={header}>{children}</FillFrame>;
    return (
      // W17/W17b: the files and the review side by side use the whole content area.
      <ShellScreen wide={kind === 'import'}>
        {header}
        {children}
      </ShellScreen>
    );
  }

  // An iOS page sheet covers the shell, so its banner, toast and safe area don't reach in here.
  const sheet = Platform.OS === 'ios';
  const header = (
    <ScreenHeader
      title={title}
      context={context}
      privacyToggle={false}
      back={{ icon: 'x', ...closeButton }}
    />
  );
  const bottomInset = sheet ? (insets?.bottom ?? 0) : 0;
  return (
    <View ref={root} style={{ flex: 1, backgroundColor: theme.background }}>
      {sheet ? <OfflineBanner /> : null}
      <View style={{ flex: 1 }}>
        {fill ? (
          <FillFrame header={header} bottomInset={bottomInset}>
            {children}
          </FillFrame>
        ) : (
          <KeyboardFrame enabled={kind === 'import'} focused={focused}>
            <ShellScreen
              bottomInset={bottomInset}
              keyboardAware={kind === 'import'}
              wide={kind === 'import'}
            >
              {header}
              {children}
            </ShellScreen>
          </KeyboardFrame>
        )}
        {sheet && focused ? <ToastHost bottomInset={insets?.bottom ?? 0} /> : null}
      </View>
    </View>
  );
}

/**
 * A native page with text fields: the import (S7, #804) and Reconcile (M15, #689). iOS: ShellScreen's
 * scroll view moves the focused field above the keyboard itself, so nothing is measured there.
 * Android draws edge-to-edge, so the window no longer shrinks: the frame leaves the keyboard's space,
 * as S6 does (#755), while the page is the one showing (a form pushed above it has its own frame).
 * Not for the add forms: a page form with its own keyboard frame would be padded twice (#808).
 */
export function KeyboardFrame({
  enabled,
  focused,
  children,
}: {
  enabled: boolean;
  focused: boolean;
  children: ReactNode;
}) {
  const frame = useRef<ComponentRef<typeof View>>(null);
  const android = enabled && Platform.OS === 'android';
  const keyboardOverlap = useKeyboardOverlap(frame, useFormRoot(), {
    enabled: android && focused,
  });
  return (
    <View
      ref={frame}
      testID="form-keyboard-frame"
      style={{ flex: 1, minHeight: 0, paddingBottom: android ? keyboardOverlap : 0 }}
    >
      {children}
    </View>
  );
}

/** The header, then content that takes the remaining height and scrolls itself. */
function FillFrame({
  header,
  children,
  bottomInset = 0,
}: {
  header: ReactNode;
  children: ReactNode;
  bottomInset?: number;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.background,
        paddingHorizontal: Spacing.three,
        paddingTop: Spacing.three,
        paddingBottom: bottomInset,
        gap: Spacing.three,
      }}
    >
      <View style={{ width: '100%', maxWidth: 960, alignSelf: 'center' }}>{header}</View>
      <View style={{ flex: 1, minHeight: 0, width: '100%', maxWidth: 960, alignSelf: 'center' }}>
        {children}
      </View>
    </View>
  );
}

/** W11: the form in a dialog over the page, closed by ×, Escape or its own Cancel. */
function FormDialog({
  title,
  onClose,
  closeDisabled,
  unsaved,
  width,
  children,
}: {
  title: string;
  onClose: () => void;
  closeDisabled: boolean;
  /** ×, Escape and the browser ask first, as native does (UX-05): one Escape is easily pressed. */
  unsaved: boolean;
  width: number;
  children: ReactNode;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const heading = useRef<ComponentRef<typeof View>>(null);
  const [asking, setAsking] = useState(false);
  const msg = (id: string) => intl.formatMessage({ id });
  // Escape and the browser's close request obey a greyed-out × too, as the shared Dialog does.
  const requestClose = () => {
    if (closeDisabled) return;
    if (unsaved) setAsking(true);
    else onClose();
  };
  const escapeDepth = useEscapeKey(true, requestClose);
  return (
    <Modal
      transparent
      visible
      animationType="none"
      accessibilityLabel={title}
      // No onRequestClose: on the web it only carries react-native-web's own Escape, which
      // useEscapeKey already handles for the dialog on top (a question or picker over this one).
      onShow={() => moveAccessibilityFocus(heading.current)}
    >
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: Spacing.four,
          backgroundColor: theme.bgOverlay,
        }}
      >
        <View
          accessibilityViewIsModal
          role="dialog"
          aria-modal
          aria-label={title}
          style={{
            width: '100%',
            maxWidth: width,
            maxHeight: '100%',
            backgroundColor: theme.bgSurface,
            borderRadius: Radii.card,
            paddingVertical: Spacing.four,
            gap: Spacing.three,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: Spacing.two,
              paddingHorizontal: Spacing.four,
            }}
          >
            {/* Focus lands on the heading when the dialog opens; a View, since only it takes tabIndex. */}
            <View
              ref={heading}
              tabIndex={-1}
              accessible
              accessibilityRole="header"
              style={{ flex: 1 }}
            >
              <Text style={{ ...TypeScale.headingMedium, color: theme.textPrimary }}>{title}</Text>
            </View>
            <IconButton
              icon="x"
              outlined={false}
              label={intl.formatMessage({ id: 'ui.close' })}
              onPress={requestClose}
              disabled={closeDisabled}
            />
          </View>
          <View style={{ flexShrink: 1, minHeight: 0, paddingHorizontal: Spacing.four }}>
            <EscapeDepth.Provider value={escapeDepth}>
              <FormDialogContext.Provider value>{children}</FormDialogContext.Provider>
              <Dialog
                title={msg('addFlow.discard.title')}
                visible={asking}
                onClose={() => setAsking(false)}
                closeLabel={msg('addFlow.discard.keep')}
              >
                <Text style={{ color: theme.textPrimary }}>{msg('addFlow.discard.body')}</Text>
                <ActionButton
                  variant="destructive"
                  label={msg('addFlow.discard.confirm')}
                  onPress={() => {
                    setAsking(false);
                    onClose();
                  }}
                />
              </Dialog>
            </EscapeDepth.Provider>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Whether the form shows inside the W11 dialog, where its own buttons sit side by side. */
export function useFormDialog(): boolean {
  return useContext(FormDialogContext);
}
