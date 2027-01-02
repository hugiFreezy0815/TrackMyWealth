import { useIntl } from 'react-intl';
import { Text, View } from 'react-native';

import { ActionButton, Icon, SectionCard, amountTexts } from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { checkBody, checkTitle } from '@/features/data-checks/check-text';
import { checkKey, fixFor, type CheckFix, type DataCheck } from '@/features/data-checks/model';
import { InfoText, msg } from '@/features/overview/overview-text';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { formatDate } from '@/format/date';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';

/** More would push the rail past the accounts; S15 has them all. */
const SHOWN = 3;

/** W15 rail: the section's open data checks, each with its fix. */
export function SectionChecksCard({
  checks,
  onFix,
  onShowAll,
}: {
  checks: readonly DataCheck[];
  onFix: (fix: CheckFix) => void;
  onShowAll: () => void;
}) {
  const intl = useIntl();
  return (
    <SectionCard title={msg(intl, 'checks.title')} overline padding={20}>
      {checks.slice(0, SHOWN).map((check) => (
        <CheckItem key={checkKey(check)} check={check} onFix={onFix} />
      ))}
      {checks.length > SHOWN ? (
        <ActionButton variant="text" label={msg(intl, 'checks.showAll')} onPress={onShowAll} />
      ) : null}
    </SectionCard>
  );
}

function CheckItem({ check, onFix }: { check: DataCheck; onFix: (fix: CheckFix) => void }) {
  const intl = useIntl();
  const theme = useTheme();
  const online = useOnline();
  const hidden = useAmountsHidden();
  const warning = check.severity === 'AFFECTS_TOTAL';
  const fix = fixFor(check);
  // W15 has one short line; the list (S15) says which side holds more.
  const body =
    check.kind === 'BALANCE_DIFFERS' && check.differenceAmount && check.currency && check.asOf
      ? msg(intl, 'section.checks.statement', {
          amount: amountTexts(intl, {
            value: check.differenceAmount.replace(/^-/, ''),
            currency: check.currency,
            masked: hidden,
          }).display,
          date: formatDate(check.asOf, intl.locale),
        })
      : checkBody(intl, check, hidden);
  return (
    <View style={{ flexDirection: 'row', gap: Spacing.two }}>
      <Icon
        name={warning ? 'alert' : 'info'}
        size={20}
        color={warning ? theme.statusWarning : theme.statusInfo}
      />
      <View style={{ flex: 1, minWidth: 0, gap: Spacing.one }}>
        <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>
          {checkTitle(intl, check)}
        </Text>
        {body ? <InfoText small>{body}</InfoText> : null}
        {fix ? (
          <View style={{ alignItems: 'flex-start' }}>
            <ActionButton
              label={msg(intl, 'checks.fix.' + fix.type)}
              accessibilityHint={checkTitle(intl, check)}
              variant={warning ? 'primary' : 'secondary'}
              disabledReason={
                fix.type === 'import' && !online
                  ? msg(intl, 'account.offlineImportDisabled')
                  : undefined
              }
              onPress={() => onFix(fix)}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}
