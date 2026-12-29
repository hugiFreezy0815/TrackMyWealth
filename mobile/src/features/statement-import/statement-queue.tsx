import { useEffect, useRef, useState } from 'react';
import { Platform, Text, View, useWindowDimensions } from 'react-native';

import { ActionButton, Dialog, ErrorBanner, OfflineBanner } from '@/components/shared';
import { Radii, Spacing } from '@/constants/theme';
import { useFormClose, useFormHeader, useFormUnfinished } from '@/features/shell/modal-form-screen';
import { layoutFor } from '@/features/shell/navigation';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';

import { discardStatement, fetchBatch, useImportCache } from './api';
import { deletePickedCopy } from './device-files';
import { HowItWorks, PrivacyLine, StatementDropZone } from './file-card';
import { usePageDropGuard } from './file-drop';
import {
  importErrorMessageKey,
  isKnownBatchStatus,
  isOpenBatch,
  type StatementFile,
} from './model';
import { NativeImportBackGuard } from './native-import-back-guard';
import { pickStatementFiles } from './pick-files';
import { StatementImportScreen } from './statement-screen';
import { useText } from './statement-text';

type Entry = {
  id: number;
  file: StatementFile;
  waiting: boolean;
  done: boolean;
  target: BatchTarget | null;
};
type BatchTarget = { accountId: string; batchId: string };
type DiscardFailure = { id: number; name: string; error?: unknown };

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
  const cache = useImportCache('');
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
  const [discarding, setDiscarding] = useState(false);
  const [discardFailures, setDiscardFailures] = useState<DiscardFailure[]>([]);
  const discardLock = useRef(false);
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
      return { id, file, waiting: true, done: false, target: null };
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
  const next = !confirming && writers.length === 0 && creating === null ? firstWaiting : undefined;
  const busy = discarding || picking || writers.length > 0 || next !== undefined;
  // Only an open batch or a file still waiting to be read is lost by leaving.
  const hasUnfinished = entries.some(
    (entry) => !entry.done && (entry.target !== null || entry.waiting),
  );
  const hasOpenTargets = entries.some((entry) => !entry.done && entry.target !== null);
  function exit() {
    if (exitAccount) onShowAccount(exitAccount);
    else onExit();
  }
  function askLeave(accountId: string | null = null) {
    if (busy) return;
    if (hasUnfinished) {
      setExitAccount(accountId);
      setDiscardFailures([]);
      setConfirming(true);
    } else if (accountId) onShowAccount(accountId);
    else onExit();
  }
  // M33: on a phone the mapping is its own page: its heading replaces the import's, and × goes
  // back to the files (#833 item 11).
  const phoneMapping = active?.mapping === true && !desktop;
  const mappedFile = phoneMapping ? entries.find((entry) => entry.id === active.id)?.file.name : '';
  // × and the system back (Android back, iOS swipe) wait while a test or a save runs.
  function backToFiles() {
    if (!busy) setActive(null);
  }
  useFormHeader(phoneMapping ? { title: t('import.mapping.title'), context: mappedFile } : null);
  useFormClose(phoneMapping ? backToFiles : () => askLeave(), busy);
  useFormUnfinished(busy || hasUnfinished);

  async function discardAndLeave() {
    if (discardLock.current || busy || (!online && hasOpenTargets)) return;
    discardLock.current = true;
    setDiscarding(true);
    setDiscardFailures([]);
    const failures: DiscardFailure[] = [];
    try {
      for (const entry of entries) {
        if (entry.done) continue;
        const target = entry.target;
        if (!target) continue;
        const { accountId, batchId } = target;
        try {
          const current = await fetchBatch(accountId, batchId);
          cache.store(current, accountId);
          if (!isKnownBatchStatus(current.status)) {
            failures.push({ id: entry.id, name: entry.file.name });
          } else if (isOpenBatch(current)) {
            const discarded = await discardStatement(accountId, current);
            cache.store(discarded, accountId);
            if (discarded.status !== 'DISCARDED') {
              failures.push({ id: entry.id, name: entry.file.name });
              continue;
            }
            remove(entry.id);
            await cache.discarded(accountId);
          } else if (current.status === 'DISCARDED') {
            remove(entry.id);
          }
        } catch (error) {
          failures.push({ id: entry.id, name: entry.file.name, error });
        }
      }
      if (failures.length) setDiscardFailures(failures);
      else if (native) setLeaving(true);
      else exit();
    } finally {
      discardLock.current = false;
      setDiscarding(false);
    }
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
              enabled={
                online && !confirming && !picking && writers.length === 0 && creating === null
              }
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
                      confirming ||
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
                    onBatch: (accountId, batchId) =>
                      setEntries((current) =>
                        current.map((entry) =>
                          entry.id === id
                            ? {
                                ...entry,
                                target: accountId && batchId ? { accountId, batchId } : null,
                              }
                            : entry,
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
          onBack={phoneMapping ? backToFiles : undefined}
        />
      ) : null}
      <Dialog
        visible={confirming}
        title={t('import.queue.discardTitle')}
        closeDisabled={discarding}
        onClose={() => {
          if (discardLock.current) return;
          setExitAccount(null);
          setConfirming(false);
        }}
      >
        <Text style={{ color: theme.textPrimary }}>{t('import.queue.leave')}</Text>
        {!online && hasOpenTargets ? <OfflineBanner /> : null}
        {discardFailures.map(({ id, name, error }) => {
          const message = error ? importErrorMessageKey(error) : 'statement.updateRequired';
          return (
            <View key={id} style={{ gap: Spacing.one }}>
              <Text style={{ color: theme.textPrimary }}>
                {t('import.queue.discardFailed', { file: name })}
              </Text>
              <ErrorBanner error={error} message={message ? t(message) : undefined} />
            </View>
          );
        })}
        <ActionButton
          variant="destructive"
          disabled={busy || (!online && hasOpenTargets)}
          label={t(discarding ? 'import.queue.discarding' : 'import.queue.discardAndLeave')}
          onPress={() => void discardAndLeave()}
        />
      </Dialog>
    </View>
  );
}
