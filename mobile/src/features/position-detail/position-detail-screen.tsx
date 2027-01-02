import type { ReactNode } from 'react';
import { setStringAsync } from 'expo-clipboard';
import { useIntl } from 'react-intl';
import { Platform, Text, useWindowDimensions, View } from 'react-native';

import { useSecurity } from '@/api/queries/resources';
import type { components } from '@/api/schema';
import {
  ActionButton,
  EmptyState,
  ErrorBanner,
  IconButton,
  KeyValueList,
  LoadingSkeleton,
  SectionCard,
} from '@/components/shared';
import { Layout, Radii, Spacing, TypeScale } from '@/constants/theme';
import { isAccessFailure } from '@/features/account-detail/access';
import { InfoText, msg } from '@/features/overview/overview-text';
import { layoutFor } from '@/features/shell/navigation';
import { ShellScreen } from '@/features/shell/screen';
import { ScreenHeader } from '@/features/shell/screen-header';
import { showToast } from '@/features/shell/toast';
import { useTheme } from '@/hooks/use-theme';

import { HeldIn, HoldingCard } from './holdings';
import { usePositionHoldings } from './use-position-holdings';

type Security = components['schemas']['SecurityResponse'];

type Props = {
  securityId: string;
  accountId?: string;
  onBack: () => void;
  onInvestments: () => void;
  onImport: () => void;
  onAddTransaction: () => void;
};

const INSTRUMENT_TYPES = new Set([
  'EQUITY',
  'ETF',
  'FUND',
  'BOND',
  'CRYPTO',
  'DERIVATIVE',
  'OTHER',
]);
const ASSET_CLASSES = new Set([
  'EQUITY',
  'FIXED_INCOME',
  'CASH_EQUIVALENT',
  'REAL_ESTATE',
  'COMMODITY',
  'PRECIOUS_METAL',
  'CRYPTOCURRENCY',
  'ALTERNATIVES',
  'MULTI_ASSET',
  'DERIVATIVES',
  'OTHER',
]);
const MISSING_FIELDS = new Set([
  'instrumentType',
  'assetClass',
  'securityCountry',
  'issuerCountry',
  'gicsSubIndustry',
]);

async function copyIsin(isin: string) {
  try {
    const copied = await setStringAsync(isin);
    showToast(copied ? 'positionDetail.copied' : 'positionDetail.copyFailed');
  } catch {
    showToast('positionDetail.copyFailed');
  }
}

export function PositionDetailScreen({ securityId, ...props }: Props) {
  const intl = useIntl();
  const security = useSecurity(securityId);
  if (!security.data || isAccessFailure(security.error)) {
    return (
      <ShellScreen>
        <ScreenHeader
          title={msg(intl, 'positionDetail.title')}
          back={{ label: msg(intl, 'ui.back'), onPress: props.onBack }}
        />
        {security.isError ? (
          <ErrorBanner error={security.error} onRetry={() => void security.refetch()} />
        ) : (
          <LoadingSkeleton count={3} />
        )}
      </ShellScreen>
    );
  }
  return (
    <SecurityPage
      {...props}
      securityId={securityId}
      data={security.data}
      warning={
        security.isError ? (
          <ErrorBanner error={security.error} onRetry={() => void security.refetch()} />
        ) : null
      }
    />
  );
}

function SecurityPage({
  data,
  warning,
  securityId,
  accountId,
  onBack,
  onInvestments,
  onImport,
  onAddTransaction,
}: Props & { data: Security; warning: ReactNode }) {
  const intl = useIntl();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && layoutFor(width) === 'desktop';
  const { holdings, pending, error, stale, retry } = usePositionHoldings(securityId);
  const selected =
    holdings?.length !== 1
      ? holdings?.find(({ account }) => account.accountId === accountId)
      : undefined;
  const instrument =
    data.instrumentType && INSTRUMENT_TYPES.has(data.instrumentType)
      ? msg(intl, 'positionDetail.instrument.' + data.instrumentType)
      : data.instrumentType;
  const assetClass =
    data.assetClass && ASSET_CLASSES.has(data.assetClass)
      ? msg(intl, 'positionDetail.asset.' + data.assetClass)
      : data.assetClass;
  const metadata = [instrument, assetClass, data.isin].filter(Boolean).join(' · ');
  const context = [msg(intl, 'nav.investments'), selected?.account.name]
    .filter(Boolean)
    .join(' · ');

  const avatar = (
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: desktop ? 52 : 40,
        height: desktop ? 52 : 40,
        borderRadius: Radii.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.brandSubtle,
      }}
    >
      <Text allowFontScaling={false} style={{ ...TypeScale.headingMedium, color: theme.brandLink }}>
        {Array.from(data.displayName.trim())[0]?.toLocaleUpperCase(intl.locale)}
      </Text>
    </View>
  );
  const subtitle = metadata ? (
    <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
      <InfoText small>{metadata}</InfoText>
      {data.isin ? <CopyIsin isin={data.isin} /> : null}
    </View>
  ) : null;
  const details = <SecurityDetails data={data} assetClass={assetClass} />;
  const feedback = error ? (
    <ErrorBanner
      error={error}
      message={stale ? msg(intl, 'positionDetail.refreshFailed') : undefined}
      onRetry={retry}
    />
  ) : null;
  const holding = (
    <>
      {feedback}
      {holdings ? (
        holdings.length > 1 ? (
          <HeldIn holdings={holdings} accountId={accountId} />
        ) : holdings[0] ? (
          <HoldingCard holding={holdings[0]} />
        ) : (
          <EmptyState title={msg(intl, 'positionDetail.notHeld')} />
        )
      ) : pending && !error ? (
        <LoadingSkeleton count={3} />
      ) : null}
    </>
  );

  return (
    <ShellScreen wide={desktop}>
      <ScreenHeader
        title={data.displayName}
        context={desktop ? data.displayName : context}
        trail={
          desktop ? [{ label: msg(intl, 'nav.investments'), onPress: onInvestments }] : undefined
        }
        back={desktop ? undefined : { label: msg(intl, 'ui.back'), onPress: onBack }}
        actions={
          desktop ? (
            <>
              <ActionButton
                label={msg(intl, 'import.entry')}
                onPress={onImport}
                variant="secondary"
              />
              <ActionButton
                icon="plus"
                label={msg(intl, 'addTransaction.title')}
                onPress={onAddTransaction}
              />
            </>
          ) : (
            <IconButton
              icon="plus"
              label={msg(intl, 'addTransaction.title')}
              onPress={onAddTransaction}
            />
          )
        }
        leading={desktop ? avatar : undefined}
        subtitle={desktop ? subtitle : undefined}
      />
      {!desktop ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
          {avatar}
          {subtitle}
        </View>
      ) : null}
      {warning}
      {desktop ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three }}>
          <View style={{ flex: 1, minWidth: 0, gap: Spacing.three }}>{holding}</View>
          <View style={{ width: Layout.railWidth }}>{details}</View>
        </View>
      ) : (
        <>
          {holding}
          {details}
        </>
      )}
    </ShellScreen>
  );
}

function CopyIsin({ isin }: { isin: string }) {
  const intl = useIntl();
  return (
    <IconButton
      icon="copy"
      iconSize={16}
      outlined={false}
      label={msg(intl, 'positionDetail.copyIsin')}
      onPress={() => void copyIsin(isin)}
    />
  );
}

function SecurityDetails({ data, assetClass }: { data: Security; assetClass: string | null }) {
  const intl = useIntl();
  const labels = data.completeness.missingFields.map((field) =>
    msg(
      intl,
      MISSING_FIELDS.has(field) ? 'positionDetail.field.' + field : 'positionDetail.field.other',
    ),
  );
  const completeness = data.completeness.complete
    ? msg(intl, 'positionDetail.complete')
    : labels.length
      ? msg(intl, 'positionDetail.missing', { fields: [...new Set(labels)].join(', ') })
      : msg(intl, 'positionDetail.incomplete');
  const items = [
    ...(data.legalName && data.legalName !== data.displayName
      ? [{ key: 'legalName', label: msg(intl, 'positionDetail.legalName'), value: data.legalName }]
      : []),
    {
      key: 'currency',
      label: msg(intl, 'positionDetail.currency'),
      value: data.denominationCurrency,
    },
    ...(assetClass
      ? [{ key: 'assetClass', label: msg(intl, 'positionDetail.assetClass'), value: assetClass }]
      : []),
    ...(data.securityCountry
      ? [
          {
            key: 'country',
            label: msg(intl, 'positionDetail.country'),
            value: data.securityCountry,
          },
        ]
      : []),
    { key: 'data', label: msg(intl, 'positionDetail.data'), value: completeness },
  ];
  return (
    <SectionCard title={msg(intl, 'positionDetail.details')} overline>
      <KeyValueList items={items} />
    </SectionCard>
  );
}
