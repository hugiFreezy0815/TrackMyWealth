import { Stack, useRouter } from 'expo-router';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { useState } from 'react';
import { Button, Text } from 'react-native';

import { inTabs } from '@/features/shell/route-test-utils';
import { tabPath } from '@/features/shell/tab-routes';
import { withIntl } from '@/i18n/test-utils';

import { NativeImportBackGuard } from './native-import-back-guard';

jest.mock('@/global.css', () => ({}));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => {}),
}));

function Overview() {
  const router = useRouter();
  return <Button title="Open import" onPress={() => router.push('/imports/new')} />;
}

function Import() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [exitRequested, setExitRequested] = useState(false);
  return (
    <>
      <NativeImportBackGuard
        blocked
        busy={false}
        confirming={confirming}
        exitRequested={exitRequested}
        onConfirmNeeded={() => setConfirming(true)}
        onExit={() => router.replace(tabPath('/overview', null))}
      />
      <Button title="Back" onPress={() => router.back()} />
      {confirming && (
        <>
          <Text>Discard this import?</Text>
          <Button title="Keep import" onPress={() => setConfirming(false)} />
          <Button title="Discard" onPress={() => setExitRequested(true)} />
        </>
      )}
    </>
  );
}

it('keeps a review open when back is cancelled and resumes back after discard', async () => {
  const view = await renderRouter(
    inTabs({
      _layout: () => withIntl(<Stack screenOptions={{ headerShown: false }} />),
      overview: Overview,
      'imports/new': Import,
    }),
    // A plain /overview would open in the first tab; the app qualifies it (+native-intent).
    { initialUrl: tabPath('/overview', null) },
  );

  await fireEvent.press(screen.getByRole('button', { name: 'Open import' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
  expect(screen.getByText('Discard this import?')).toBeTruthy();
  expect(view.getPathname()).toBe('/imports/new');

  await fireEvent.press(screen.getByRole('button', { name: 'Keep import' }));
  expect(screen.queryByText('Discard this import?')).toBeNull();
  expect(view.getPathname()).toBe('/imports/new');

  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Discard' }));
  expect(view.getPathname()).toBe('/overview');
});

function MappingStep() {
  const router = useRouter();
  const [step, setStep] = useState<'mapping' | 'files'>('mapping');
  return (
    <>
      <NativeImportBackGuard
        blocked={false}
        busy={false}
        confirming={false}
        exitRequested={false}
        onConfirmNeeded={() => {}}
        onExit={() => router.replace(tabPath('/overview', null))}
        onBack={step === 'mapping' ? () => setStep('files') : undefined}
      />
      <Text>{step === 'mapping' ? 'Map the columns' : 'Files'}</Text>
      <Button title="Back" onPress={() => router.back()} />
    </>
  );
}

it('sends back to the step inside the import first, then leaves (M33 on a phone, #853)', async () => {
  const view = await renderRouter(
    inTabs({
      _layout: () => withIntl(<Stack screenOptions={{ headerShown: false }} />),
      overview: Overview,
      'imports/new': MappingStep,
    }),
    { initialUrl: tabPath('/overview', null) },
  );

  await fireEvent.press(screen.getByRole('button', { name: 'Open import' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
  expect(screen.getByText('Files')).toBeTruthy();
  expect(view.getPathname()).toBe('/imports/new');

  // Nothing unfinished and no step left: back leaves the import.
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
  expect(view.getPathname()).toBe('/overview');
});
