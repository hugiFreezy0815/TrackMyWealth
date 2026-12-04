import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import {
  Amount,
  Badge,
  Figure,
  Icon,
  InstitutionLogo,
  SectionCard,
  amountTexts,
} from '@/components/shared';
import type { ValueStatus } from '@/components/shared';
import { Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { isNegativeAmount } from '@/features/overview/overview-model';
import { msg } from '@/features/overview/overview-text';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { DataNotice } from '@/features/value-history/data-notice';
import { HistoryChange, HistoryChip, HistoryRange } from '@/features/value-history/history-panel';
import type { ValueHistory } from '@/features/value-history/value-chart';
import { MainAmount } from '@/components/shared/main-amount';
import { formatShortDate } from '@/format/date';
import { useTheme } from '@/hooks/use-theme';
import { countryName } from '@/i18n/iso';

import { typeMessageKey, type PortfolioListItem, type PortfolioView } from './model';

/**
 * The header fields, from the view or, until it arrives (or when it fails), from the S1 list item,
 * so name, logo and total never flash empty (spec S2, "Requests").
 */
export type HeaderData = {
  name: string;
  type: string;
  logoUrl: string | null;
  personalAssetsDefault: boolean;
  institutionName: string | null;
  country: string | null;
  currency: string;
  workspaceCurrency: string;
  total: string | null;
  totalInWorkspaceCurrency: string | null;
  valueStatus: ValueStatus;
  complete: boolean;
  asOf: string | null;
};

export function headerData(
  view: PortfolioView | undefined,
  item: PortfolioListItem | undefined,
  unknownName: string,
): HeaderData {
  return {
    name: view?.name ?? item?.name ?? unknownName,
    type: view?.portfolioType ?? item?.portfolioType ?? '',
    logoUrl: view?.logoUrl ?? item?.logoUrl ?? null,
    personalAssetsDefault: view?.personalAssetsDefault ?? item?.personalAssetsDefault ?? false,
    institutionName: view?.institutionName ?? item?.institutionName ?? null,
    country: item?.country ?? null,
    currency: view?.portfolioCurrency ?? item?.portfolioCurrency ?? '',
    workspaceCurrency: view?.workspaceCurrency ?? item?.workspaceCurrency ?? '',
    total: view?.total ?? item?.total ?? null,
    totalInWorkspaceCurrency:
      view?.totalInWorkspaceCurrency ?? item?.totalInWorkspaceCurrency ?? null,
    valueStatus: view?.valueStatus ?? item?.valueStatus ?? 'UNKNOWN',
    complete: view?.complete ?? item?.complete ?? false,
    asOf: view?.asOf ?? item?.asOf ?? null,
  };
}

/** Space a 14 px icon's touch area adds on each side of the line it stands in. */
const INFO_SIZE = 14;
const INFO_OVERHANG = (INFO_SIZE - TouchTarget) / 2;

/**
 * Header #7/#8 (M05): the total in the workspace currency, then the server's rate with its
 * valuation date, marked when carried forward or stale.
 */
function ConvertedTotal({
  data,
  view,
  known,
  onExplain,
}: {
  data: HeaderData;
  view: PortfolioView | undefined;
  known: boolean;
  onExplain: () => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  if (data.currency === data.workspaceCurrency || data.totalInWorkspaceCurrency == null) {
    return null;
  }
  const caption = { ...TypeScale.caption, color: theme.textTertiary };
  const marker = view?.conversionRateStale
    ? 'portfolio.fx.stale'
    : view?.conversionRateCarriedForward
      ? 'portfolio.fx.carried'
      : null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6 }}>
      <Amount
        approx
        value={data.totalInWorkspaceCurrency}
        currency={data.workspaceCurrency}
        valueKnown={known}
        style={{ ...TypeScale.labelMedium, color: theme.textSecondary }}
      />
      {view?.conversionRate && view.conversionRateDate ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={msg(intl, 'portfolio.fx.details')}
            onPress={onExplain}
            style={{
              width: TouchTarget,
              height: TouchTarget,
              margin: INFO_OVERHANG,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="info" size={INFO_SIZE} color={theme.textTertiary} />
          </Pressable>
          <View
            testID="portfolio-fx-rate"
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one, flexShrink: 1 }}
          >
            <Text style={caption}>
              {msg(intl, 'portfolio.fx.rateFrom', { from: data.currency })}
            </Text>
            <Figure value={view.conversionRate} kind="rate" style={caption} />
            <Text style={caption}>
              {msg(intl, 'portfolio.fx.rateTo', {
                to: data.workspaceCurrency,
                date: formatShortDate(view.conversionRateDate, view.asOf, intl.locale),
              })}
            </Text>
            {marker ? (
              <Text
                style={{
                  ...caption,
                  color: view.conversionRateStale ? theme.statusWarning : theme.textTertiary,
                }}
              >
                {msg(intl, marker)}
              </Text>
            ) : null}
          </View>
        </>
      ) : null}
    </View>
  );
}

/** M05 and, on a desktop, W02: the portfolio, its total and how that developed, in one card. */
export function PortfolioHeader({
  data,
  view,
  history,
  desktop,
  onExplain,
  children,
}: {
  data: HeaderData;
  view: PortfolioView | undefined;
  /** The displayed value history. */
  history?: ValueHistory;
  desktop: boolean;
  onExplain: () => void;
  children?: ReactNode;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const hidden = useAmountsHidden();
  const known = data.valueStatus !== 'UNKNOWN';
  const typeKey = typeMessageKey(data.type);
  // Include the visible text for voice control and keep the spoken amount for screen readers.
  const total = amountTexts(intl, {
    value: data.total,
    currency: data.currency,
    masked: hidden,
    valueKnown: known,
  });
  const Total = desktop ? Amount : MainAmount;
  const figure = (
    <Pressable
      accessibilityRole="button"
      testID="portfolio-total-action"
      accessibilityLabel={msg(intl, 'portfolio.totalExplain', {
        displayAmount: total.display,
        name: data.name,
        amount: total.label,
      })}
      onPress={onExplain}
      style={{ minHeight: 48, justifyContent: 'center' }}
    >
      <Total
        value={data.total}
        currency={data.currency}
        testID="portfolio-total"
        valueKnown={known}
        style={{
          ...(desktop ? TypeScale.displayLarge : null),
          // FR-NAV-15: never clamped; loss colour only while the sign is visible anyway.
          color: !hidden && isNegativeAmount(data.total) ? theme.statusLoss : theme.textPrimary,
        }}
      />
    </Pressable>
  );
  const converted = <ConvertedTotal data={data} view={view} known={known} onExplain={onExplain} />;
  const row = {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: Spacing.three,
  } as const;
  return (
    <SectionCard padding={desktop ? Spacing.four : 20}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.compact }}>
        <InstitutionLogo
          name={data.name}
          logoUrl={data.logoUrl}
          personalAssetsDefault={data.personalAssetsDefault}
          size={40}
        />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            accessibilityRole="header"
            style={{ ...TypeScale.headingSmall, color: theme.textPrimary }}
          >
            {data.name}
          </Text>
          <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
            {data.institutionName
              ? msg(intl, data.country ? 'portfolio.subtitle' : 'portfolio.subtitleNoCountry', {
                  institution: data.institutionName,
                  country: data.country ? countryName(data.country, intl.locale) : '',
                  currency: data.currency,
                })
              : msg(intl, 'portfolio.currencyOnly', { currency: data.currency })}
          </Text>
        </View>
        {typeKey ? (
          <View style={{ alignSelf: 'center', maxWidth: '35%' }}>
            <Badge label={msg(intl, typeKey)} />
          </View>
        ) : null}
      </View>
      {desktop ? (
        <>
          <View style={row}>
            {figure}
            <View style={{ flexShrink: 1 }}>
              <HistoryChip data={history} hidden={hidden} />
            </View>
          </View>
          <View style={row}>
            <HistoryRange data={history} hidden={hidden} />
            {converted}
          </View>
        </>
      ) : (
        <>
          {figure}
          {converted}
          <HistoryChange data={history} hidden={hidden} />
        </>
      )}
      <DataNotice
        status={data.valueStatus}
        complete={data.complete}
        history={history}
        hidden={hidden}
        onExplain={onExplain}
      />
      {children}
    </SectionCard>
  );
}
