import { useState } from 'react';
import { Link } from 'expo-router';
import { useIntl } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import {
  ActionButton,
  Amount,
  BottomSheet,
  Figure,
  Icon,
  InstitutionLogo,
  KeyValueList,
  SectionCard,
  ValueStatusBadge,
  isValueKnown,
} from '@/components/shared';
import { Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { InfoText, msg } from '@/features/overview/overview-text';
import { shownGain } from '@/features/portfolio-view/position-gain';
import { CostBasisNote, GainLine, NoGainNote } from '@/features/portfolio-view/position-list';
import { useTabHref } from '@/features/shell/tab-routes';
import { formatDate } from '@/format/date';
import { useTheme } from '@/hooks/use-theme';

import type { Holding } from './use-position-holdings';

const INLINE = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  columnGap: Spacing.two,
} as const;

export function HoldingCard({
  holding,
  onAddCostBasis,
}: {
  holding: Holding;
  onAddCostBasis: () => void;
}) {
  const { account, position, currency, asOf } = holding;
  const intl = useIntl();
  const [explaining, setExplaining] = useState(false);
  const theme = useTheme();
  const date = asOf ? formatDate(asOf, intl.locale) : null;
  const gain = position.costBasis != null ? shownGain(position, currency) : null;
  const hasPrice = position.price != null && !!position.priceCurrency;
  const explain = msg(intl, 'positionDetail.explanation');
  const open = () => setExplaining(true);

  return (
    <SectionCard
      title={msg(intl, 'positionDetail.holding')}
      description={accountDisplayName(account)}
      overline
    >
      <View style={INLINE}>
        <Pressable
          accessibilityRole="button"
          accessibilityHint={explain}
          onPress={open}
          style={{ minHeight: TouchTarget, justifyContent: 'center', flexShrink: 1 }}
        >
          <Amount
            value={position.valueInAccountCurrency}
            currency={currency}
            valueKnown={isValueKnown(position.valueStatus)}
            style={TypeScale.displayMedium}
          />
        </Pressable>
        <ValueStatusBadge status={position.valueStatus} valueSourceDate={asOf} />
      </View>
      <View style={INLINE}>
        <Figure value={position.quantity} kind="quantity" style={TypeScale.caption} />
        <InfoText small>{msg(intl, 'positionDetail.units')}</InfoText>
        {hasPrice && position.priceCurrency ? (
          <>
            <InfoText small>{msg(intl, 'positionDetail.price')}</InfoText>
            <Amount
              value={position.price}
              currency={position.priceCurrency}
              style={TypeScale.caption}
            />
          </>
        ) : null}
        {date ? (
          <InfoText small>
            {msg(intl, hasPrice ? 'positionDetail.onDate' : 'positionDetail.asOf', { date })}
          </InfoText>
        ) : null}
      </View>
      {gain ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint={explain}
          onPress={open}
          style={[INLINE, { minHeight: TouchTarget, alignSelf: 'flex-start' }]}
        >
          <GainLine position={position} currency={currency} style={TypeScale.bodyMedium} />
          <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
            {msg(intl, 'positionDetail.gain')}
          </Text>
        </Pressable>
      ) : null}
      {position.costBasis == null ? (
        <View style={INLINE}>
          <InfoText>{msg(intl, 'positionDetail.noCostBasis')}</InfoText>
          <ActionButton
            variant="text"
            label={msg(intl, 'costBasis.title')}
            onPress={onAddCostBasis}
          />
        </View>
      ) : (
        <>
          <View style={INLINE}>
            <InfoText>{msg(intl, 'positionDetail.costBasis')}</InfoText>
            {position.costBasisCurrency ? (
              <Amount value={position.costBasis} currency={position.costBasisCurrency} />
            ) : null}
            {position.costBasisSource === 'ORDERS' ? (
              <InfoText small>{msg(intl, 'portfolio.position.fromOrders')}</InfoText>
            ) : (
              <CostBasisNote position={position} />
            )}
          </View>
          {!gain ? <NoGainNote position={position} currency={currency} /> : null}
        </>
      )}
      {explaining ? (
        <BottomSheet title={explain} visible onClose={() => setExplaining(false)} scrollable>
          <KeyValueList
            items={[
              {
                key: 'source',
                label: msg(intl, 'positionDetail.valuationSource'),
                value: msg(intl, 'positionDetail.statementSnapshot'),
              },
              ...(!hasPrice
                ? [
                    {
                      key: 'price',
                      label: msg(intl, 'positionDetail.unitPrice'),
                      value: msg(intl, 'positionDetail.priceNotReported'),
                    },
                  ]
                : []),
              ...(date
                ? [{ key: 'date', label: msg(intl, 'positionDetail.snapshotDate'), value: date }]
                : []),
              ...(position.costBasisSource
                ? [
                    {
                      key: 'basis',
                      label: msg(intl, 'positionDetail.costBasisSource'),
                      value: msg(intl, 'positionDetail.basis.' + position.costBasisSource),
                    },
                  ]
                : []),
              ...(position.priceCurrency && position.priceCurrency !== currency
                ? [
                    {
                      key: 'fx',
                      label: msg(intl, 'positionDetail.fx'),
                      value: msg(
                        intl,
                        position.valueInAccountCurrency != null
                          ? 'positionDetail.fxCurrencies'
                          : 'positionDetail.fxUnavailable',
                        {
                          from: position.priceCurrency,
                          to: currency,
                        },
                      ),
                    },
                  ]
                : []),
            ]}
          />
        </BottomSheet>
      ) : null}
    </SectionCard>
  );
}

export function HeldIn({ holdings, accountId }: { holdings: Holding[]; accountId?: string }) {
  const intl = useIntl();
  const tabLink = useTabHref();
  const theme = useTheme();
  const selected = holdings.find(({ account }) => account.accountId === accountId);
  const depotOnly = holdings.every(({ section }) => section === 'DEPOT');
  const ordered = selected
    ? [selected, ...holdings.filter((holding) => holding !== selected)]
    : holdings;
  return (
    <>
      <SectionCard title={msg(intl, 'positionDetail.holding')} overline>
        <Text style={{ ...TypeScale.headingMedium, color: theme.textPrimary }}>
          {msg(intl, depotOnly ? 'positionDetail.depotCount' : 'positionDetail.accountCount', {
            count: holdings.length,
          })}
        </Text>
      </SectionCard>
      <SectionCard title={msg(intl, 'positionDetail.heldIn')} overline>
        {ordered.map(({ account, section, position, currency, asOf }) => {
          const isSelected = selected?.account.accountId === account.accountId;
          const name = accountDisplayName(account);
          return (
            <Link
              key={account.accountId}
              href={tabLink({
                pathname: '/accounts/[accountId]',
                params: { accountId: account.accountId, tab: 'positions' },
              })}
              push
              asChild
            >
              <Pressable
                accessibilityRole="link"
                style={{
                  ...INLINE,
                  minHeight: TouchTarget,
                  padding: Spacing.two,
                  backgroundColor: isSelected ? theme.brandSubtle : undefined,
                }}
              >
                <View aria-hidden importantForAccessibility="no-hide-descendants">
                  <InstitutionLogo name={account.name} size={32} />
                </View>
                <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 100 }}>
                  <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>{name}</Text>
                  {isSelected ? (
                    <InfoText small>
                      {msg(
                        intl,
                        section === 'DEPOT'
                          ? 'positionDetail.selectedDepot'
                          : 'positionDetail.selectedAccount',
                      )}
                    </InfoText>
                  ) : null}
                  <View style={INLINE}>
                    <Figure value={position.quantity} kind="quantity" style={TypeScale.caption} />
                    <InfoText small>{msg(intl, 'positionDetail.units')}</InfoText>
                  </View>
                </View>
                <View>
                  <Amount
                    value={position.valueInAccountCurrency}
                    currency={currency}
                    valueKnown={isValueKnown(position.valueStatus)}
                  />
                  <ValueStatusBadge
                    status={position.valueStatus}
                    valueSourceDate={asOf}
                    interactive={false}
                  />
                </View>
                <Icon name="chevron-right" size={16} color={theme.textSecondary} />
              </Pressable>
            </Link>
          );
        })}
      </SectionCard>
    </>
  );
}

function accountDisplayName(account: Holding['account']) {
  return [account.name, account.maskedIdentifier].filter(Boolean).join(' · ');
}
