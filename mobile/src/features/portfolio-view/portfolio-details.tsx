import { useIntl } from 'react-intl';
import { Platform, Text, View } from 'react-native';

import { labelFor } from '@/api/enum-label';
import { ActionButton, Icon, KeyValueList, SectionCard } from '@/components/shared';
import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { InfoText, msg } from '@/features/overview/overview-text';
import { formatInstantDate } from '@/format/date';
import { useTheme } from '@/hooks/use-theme';
import { countryName } from '@/i18n/iso';

import type { HeaderData } from './portfolio-header';
import { typeMessageKey, type PortfolioView } from './model';

const IMPORT_FORMATS = {
  CSV: 'importFormat.CSV',
  PDF: 'importFormat.PDF',
  CAMT: 'importFormat.CAMT',
  SPREADSHEET: 'importFormat.SPREADSHEET',
} as const;

/**
 * W02 right column, top: "Portfolio details". "Mixed (suggested)" while the server's suggestion
 * was not overridden. "Edit" is not a sprint-7 screen and stays hidden.
 */
export function PortfolioDetails({ data, view }: { data: HeaderData; view: PortfolioView }) {
  const intl = useIntl();
  const typeKey = typeMessageKey(data.type);
  const type = typeKey
    ? view.portfolioTypeOverridden
      ? msg(intl, typeKey)
      : msg(intl, 'portfolio.type.suggested', { type: msg(intl, typeKey) })
    : null;
  const items = [
    { key: 'name', label: msg(intl, 'portfolio.details.name'), value: data.name },
    ...(type ? [{ key: 'type', label: msg(intl, 'portfolio.details.type'), value: type }] : []),
    ...(data.institutionName
      ? [
          {
            key: 'institution',
            label: msg(intl, 'portfolio.details.institution'),
            value: data.country
              ? data.institutionName + ' · ' + countryName(data.country, intl.locale)
              : data.institutionName,
          },
        ]
      : []),
    { key: 'currency', label: msg(intl, 'portfolio.details.currency'), value: data.currency },
    {
      key: 'accounts',
      label: msg(intl, 'portfolio.details.accounts'),
      // A count of the rows the server sent, not a financial figure.
      value: String(view.sections.reduce((count, section) => count + section.accounts.length, 0)),
    },
  ];
  return (
    <SectionCard title={msg(intl, 'portfolio.details.title')} padding={Spacing.four}>
      <KeyValueList items={items} />
      {type && !view.portfolioTypeOverridden ? (
        <InfoText small>{msg(intl, 'portfolio.type.suggestedHint')}</InfoText>
      ) : null}
    </SectionCard>
  );
}

/**
 * Footer "Data source" (#482): the newest committed import and the Import entry point (M05). The
 * desktop web (W02) has that in the header instead; a wide layout titles the card. The Personal assets default
 * portfolio has no import footer (spec S2, states).
 */
export function DataSourceCard({
  view,
  online,
  desktop,
  onImport,
}: {
  view: PortfolioView;
  online: boolean;
  desktop: boolean;
  onImport: () => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const source = view.lastImport;
  return (
    <SectionCard
      testID="portfolio-source"
      title={desktop ? msg(intl, 'portfolio.source.title') : undefined}
      padding={desktop ? Spacing.four : undefined}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View
          style={{
            padding: Spacing.two,
            borderRadius: Radii.control,
            backgroundColor: source ? theme.statusGainSubtle : theme.bgSubtle,
          }}
        >
          <Icon
            name={source ? 'check' : 'upload'}
            size={18}
            color={source ? theme.statusGain : theme.textSecondary}
          />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>
            {source
              ? msg(intl, 'portfolio.source.format', {
                  format: msg(
                    intl,
                    labelFor(IMPORT_FORMATS, source.fileFormat, 'importFormat.OTHER'),
                  ),
                })
              : msg(intl, 'portfolio.source.none')}
          </Text>
          {source ? (
            <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
              {msg(intl, 'portfolio.source.lastImport', {
                date: formatInstantDate(source.committedAt, intl.locale),
                count: source.transactionCount,
              })}
            </Text>
          ) : null}
        </View>
      </View>
      {desktop && Platform.OS === 'web' ? null : (
        <ActionButton
          variant="secondary"
          icon="upload"
          label={msg(intl, 'portfolio.import')}
          onPress={onImport}
          disabledReason={online ? undefined : msg(intl, 'account.offlineImportDisabled')}
        />
      )}
    </SectionCard>
  );
}
