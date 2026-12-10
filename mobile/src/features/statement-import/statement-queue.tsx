import { useEffect, useRef, useState } from 'react';
import { Platform, Text, View, useWindowDimensions } from 'react-native';

import { ActionButton, Dialog, ErrorBanner, OfflineBanner } from '@/components/shared';
import { Radii, Spacing } from '@/constants/theme';
import { useFormClose } from '@/features/shell/modal-form-screen';
import { layoutFor } from '@/features/shell/navigation';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';

import { deletePickedCopy } from './device-files';
import { HowItWorks, PrivacyLine, StatementDropZone } from './file-card';
import { usePageDropGuard } from './file-drop';
import type { StatementFile } from './model';
import { NativeImportBackGuard } from './native-import-back-guard';
import { pickStatementFiles } from './pick-files';
import { StatementImportScreen } from './statement-screen';
import { useText } from './statement-text';

type Entry = { id: number; file: StatementFile; waiting: boolean; done: boolean };

export function StatementImportQueue({
  onExit,
  onShowAccount,
  onAddPortfolio,
}: {
  onExit: () => void;
  onShowAccount: (id: string) => void;
  onAddPortfolio: () => void;
}) {
  const t = useText();
  const theme = useTheme();
  const online = useOnline();
  const native = Platform.OS !== 'web';
  const desktop = layoutFor(useWindowDimensions().width) === 'desktop' && !native;
  const [entries, setEntries] = useState<Entry[]>([]);
  const [active, setActive] = useState<{ id: number; mapping: boolean } | null>(null);
  const [outlet, setOutlet] = useState<unknown>(null);
  const [writers, setWriters] = useState<number[]>([]);
  const [creating, setCreating] = useState<number | null>(null);
  const [picking, setPicking] = useState(false);
  const [pickError, setPickError] = useState<unknown>(null);
  const [confirming, setConfirming] = useState(false);
  const [exitAccount, setExitAccount] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const nextId = useRef(0);
  const mounted = useRef(true);
  const pickerOpen = useRef(false);
  // Once an item starts, useStatementImport owns its cache copy and its abort signal.
  const waitingCopies = useRef(new Map<number, string>());

  usePageDropGuard(true);
  useEffect(() => {
    mounted.current = true;
    const copies = waitingCopies.current;
    return () => {
      mounted.current = false;
      copies.forEach(deletePickedCopy);
      copies.clear();
    };
  }, []);

  function add(files: StatementFile[]) {
    const next = files.map((file): Entry => {
      const id = ++nextId.current;
      if (!file.webFile && file.uri) waitingCopies.current.set(id, file.uri);
      return { id, file, waiting: true, done: false };
    });
    setEntries((current) => [...current, ...next]);
    setPickError(null);
  }

  async function choose() {
    if (pickerOpen.current || !online) return;
    pickerOpen.current = true;
    setPicking(true);
    try {
      const files = await pickStatementFiles(true);
      if (mounted.current) add(files);
      else for (const file of files) if (!file.webFile && file.uri) deletePickedCopy(file.uri);
    } catch (error) {
      if (mounted.current) setPickError(error);
    } finally {
      pickerOpen.current = false;
      if (mounted.current) setPicking(false);
    }
  }

  function remove(id: number) {
    const uri = waitingCopies.current.get(id);
    if (uri) deletePickedCopy(uri);
    waitingCopies.current.delete(id);
    setEntries((current) => current.filter((entry) => entry.id !== id));
    setWriters((current) => current.filter((writer) => writer !== id));
    setCreating((current) => (current === id ? null : current));
    setActive((current) => (current?.id === id ? null : current));
  }

  const firstWaiting = online ? entries.find((entry) => entry.waiting)?.id : undefined;
  const next = writers.length === 0 && creating === null ? firstWaiting : undefined;
  const busy = picking || writers.length > 0 || next !== undefined;
  const hasUnfinished = entries.some((entry) => !entry.done);
  function exit() {
    if (exitAccount) onShowAccount(exitAccount);
    else onExit();
  }
  function askLeave(accountId: string | null = null) {
    if (busy) return;
    if (hasUnfinished) {
      setExitAccount(accountId);
      setConfirming(true);
    } else if (accountId) onShowAccount(accountId);
    else onExit();
  }
  useFormClose(() => askLeave(), busy);

  function leave() {
    if (native) setLeaving(true);
    else exit();
  }

  return (
    <View
      style={{
        gap: Spacing.three,
        width: '100%',
        maxWidth: desktop ? 1200 : 900,
        alignSelf: 'center',
      }}
    >
      {!online ? <OfflineBanner /> : null}
      <View
        style={{
          flexDirection: desktop ? 'row' : 'column',
          gap: Spacing.four,
          alignItems: 'flex-start',
        }}
      >
        <View
          style={{
            display: !native && !desktop && active ? 'none' : 'flex',
            width: desktop ? 400 : '100%',
            gap: Spacing.three,
          }}
        >
          <View
            style={{
              display: active && (!desktop || active.mapping) ? 'none' : 'flex',
              gap: Spacing.three,
            }}
          >
            <StatementDropZone
              enabled={online && !picking && writers.length === 0 && creating === null}
              onPick={() => void choose()}
              onFiles={add}
            />
            {pickError ? <ErrorBanner error={pickError} onRetry={() => void choose()} /> : null}
            {desktop ? null : <HowItWorks multiple />}
          </View>
          {entries.length ? (
            <View
              style={{
                borderWidth: active && !desktop ? 0 : 1,
                borderRadius: Radii.card,
                borderColor: theme.borderDefault,
                backgroundColor: active && !desktop ? 'transparent' : theme.bgSurface,
              }}
            >
              {entries.map(({ id, file, waiting }, index) => (
                <StatementImportScreen
                  key={id}
                  onExit={() => remove(id)}
                  onShowAccount={askLeave}
                  onAddPortfolio={onAddPortfolio}
                  queued={{
                    file,
                    waiting,
                    start: next === id,
                    otherFileBusy:
                      (creating !== null && creating !== id) ||
                      writers.some((writer) => writer !== id) ||
                      (firstWaiting !== undefined && firstWaiting !== id),
                    showDetails: active?.id === id,
                    hideCard: !desktop && active !== null,
                    separated: index !== 0,
                    outlet: native ? null : outlet,
                    openDetails: (mapping) => setActive({ id, mapping }),
                    closeDetails: () =>
                      setActive((current) => (current?.id === id ? null : current)),
                    onStart: () => waitingCopies.current.delete(id),
                    onSettled: () =>
                      setEntries((current) =>
                        current.map((entry) =>
                          entry.id === id
                            ? {
                                ...entry,
                                waiting: false,
                                file: { ...entry.file, uri: '', webFile: undefined },
                              }
                            : entry,
                        ),
                      ),
                    onDone: (done) =>
                      setEntries((current) =>
                        current.map((entry) =>
                          entry.id === id && entry.done !== done ? { ...entry, done } : entry,
                        ),
                      ),
                    onCreatePanel: (open) =>
                      setCreating((current) => (open ? id : current === id ? null : current)),
                    onBusy: (value) =>
                      setWriters((current) => {
                        if (value) return current.includes(id) ? current : [...current, id];
                        return current.includes(id)
                          ? current.filter((writer) => writer !== id)
                          : current;
                      }),
                  }}
                />
              ))}
            </View>
          ) : null}
          {active === null || desktop ? <PrivacyLine /> : null}
        </View>
        {!native ? (
          <View
            ref={setOutlet}
            style={{
              display: desktop || active ? 'flex' : 'none',
              flex: desktop ? 1 : undefined,
              width: desktop ? undefined : '100%',
              minWidth: 0,
            }}
          />
        ) : null}
      </View>
      {native ? (
        <NativeImportBackGuard
          blocked={hasUnfinished || busy}
          busy={busy}
          confirming={confirming}
          exitRequested={leaving}
          onConfirmNeeded={() => askLeave()}
          onExit={exit}
        />
      ) : null}
      <Dialog
        visible={confirming}
        title={t('statement.leave.title')}
        onClose={() => {
          setExitAccount(null);
          setConfirming(false);
        }}
      >
        <Text style={{ color: theme.textPrimary }}>{t('import.queue.leave')}</Text>
        <ActionButton label={t('statement.leave.confirm')} onPress={leave} />
      </Dialog>
    </View>
  );
}
