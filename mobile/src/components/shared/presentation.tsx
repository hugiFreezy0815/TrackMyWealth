import { useState, type ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';

import type { DecimalString } from '@/api/decimal';
import { Radii, Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { formatDate } from '@/format/date';
import { useRowLayout } from '@/hooks/use-row-layout';
import { useTheme } from '@/hooks/use-theme';

import { Amount, amountTexts } from './amount';
import { choiceKeyProps } from './choice-key';
import { Icon, type IconName } from './icon';
import {
  isValueKnown,
  type ValueStatus,
  ValueStatusBadge,
  ValueStatusExplanation,
  valueStatusTexts,
} from './value-status';

const EXPLAIN_VALUE_STATUS = 'explainValueStatus';

export function SectionCard({
  title,
  children,
  description,
  overline = false,
  padding = Spacing.three,
  testID,
}: {
  /** Leave out when the heading sits above the card (M03) or the card has its own header row. */
  title?: string;
  /** Small capitals above a main value (M25r, W16) instead of a heading line. */
  overline?: boolean;
  description?: string;
  /** Inner space; 0 when full-width rows bring their own. */
  padding?: number;
  testID?: string;
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View
      testID={testID}
      style={{
        padding,
        borderWidth: 1,
        borderColor: theme.borderDefault,
        borderRadius: Radii.card,
        backgroundColor: theme.bgSurface,
        gap: Spacing.compact,
      }}
    >
      {title ? (
        <Text
          accessibilityRole="header"
          style={
            overline
              ? { ...TypeScale.overline, color: theme.textSecondary, textTransform: 'uppercase' }
              : { ...TypeScale.headingSmall, color: theme.textPrimary }
          }
        >
          {title}
        </Text>
      ) : null}
      {description ? (
        <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>{description}</Text>
      ) : null}
      {children}
    </View>
  );
}

export type ChangeDirection = 'up' | 'down' | 'flat';

/** Direction of a displayed signed figure ("+1.2%", "−CHF 3.00", "0.0%"). */
export function directionOf(display: string): ChangeDirection {
  return display.startsWith('−') ? 'down' : display.startsWith('+') ? 'up' : 'flat';
}

/** A performance figure after the amount, e.g. "Return +0.7%", that decides the chip's tone. */
export type ChangeFigure = { text: string; label: string; direction: ChangeDirection };

export function ChangeChip({
  amount,
  currency,
  figure,
  uncertain = false,
}: {
  amount: DecimalString;
  currency: string;
  /** #607: shown after "·"; colour and arrow then follow it instead of the amount. */
  figure?: ChangeFigure | null;
  /** The server flags the amount as possibly distorted: neutral colours unless a figure is shown. */
  uncertain?: boolean;
}) {
  const theme = useTheme();
  const intl = useIntl();
  // Direction follows the displayed (rounded) amount, so "-0.001" is a neutral "CHF 0.00". With
  // "Hide amounts" the chip is neutral too: a red or green chip would reveal the sign.
  const hidden = useAmountsHidden();
  const { display } = amountTexts(intl, {
    value: amount,
    currency,
    signRole: 'change',
    masked: hidden,
  });
  const shownFigure = figure && !hidden ? figure : null;
  const direction = shownFigure ? shownFigure.direction : directionOf(display);
  const tone = shownFigure ? direction : uncertain || hidden ? 'flat' : direction;
  const color =
    tone === 'down' ? theme.statusLoss : tone === 'up' ? theme.statusGain : theme.textSecondary;
  const backgroundColor =
    tone === 'down'
      ? theme.statusLossSubtle
      : tone === 'up'
        ? theme.statusGainSubtle
        : theme.bgSubtle;
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        // A chip hugs its content instead of stretching across the card, but never grows wider
        // than its row (#669): at 320 px or 200 % text "· Return x %" wraps inside the pill.
        alignSelf: 'flex-start',
        maxWidth: '100%',
        flexShrink: 1,
        gap: Spacing.one,
        paddingHorizontal: Spacing.two,
        paddingVertical: Spacing.half,
        borderRadius: Radii.pill,
        backgroundColor,
      }}
    >
      {/* The arrow repeats the sign it follows; screen readers read the figures instead. */}
      <Icon
        name={
          direction === 'down'
            ? 'arrow-down-right'
            : direction === 'up'
              ? 'arrow-up-right'
              : 'arrow-right'
        }
        size={14}
        color={color}
      />
      <Amount
        value={amount}
        currency={currency}
        signRole="change"
        style={{ ...TypeScale.labelSmall, color }}
      />
      {shownFigure ? (
        // The separator and the figure are one flex item, so a wrapping chip moves "· Return x %"
        // to the next line together instead of leaving "·" at the end of the first line (#669).
        <View
          style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.one, flexShrink: 1 }}
        >
          <Text
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{ ...TypeScale.labelSmall, color }}
          >
            ·
          </Text>
          <Text
            accessibilityLabel={shownFigure.label}
            style={{ ...TypeScale.labelSmall, color, flexShrink: 1 }}
          >
            {shownFigure.text}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/**
 * Overview spec: the logo from `logoUrl`; when there is none (or it fails to load), the house
 * icon for the personal-assets default portfolio, else the initials of `name`.
 */
export function InstitutionLogo({
  name,
  logoUrl,
  personalAssetsDefault = false,
  size = 44,
}: {
  name: string;
  logoUrl?: string | null;
  personalAssetsDefault?: boolean;
  size?: number;
}) {
  const theme = useTheme();
  const intl = useIntl();
  const [failed, setFailed] = useState(false);
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
  const showHouse = personalAssetsDefault || !initials;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={name.trim() || intl.formatMessage({ id: 'ui.personalAssets' })}
      style={{
        height: size,
        width: size,
        flexShrink: 0,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.bgSubtle,
        borderRadius: Radii.control,
        borderWidth: 1,
        borderColor: theme.borderDefault,
      }}
    >
      {showHouse ? (
        <Icon name="home" size={size / 2} color={theme.textSecondary} />
      ) : (
        <Text
          // The box has a fixed size, so its initials do not grow with the text size.
          allowFontScaling={false}
          style={{
            fontSize: Math.min(TypeScale.labelMedium.fontSize, size * 0.4),
            lineHeight: Math.min(TypeScale.labelMedium.lineHeight, size * 0.6),
            fontWeight: '600',
            color: theme.textPrimary,
          }}
        >
          {initials}
        </Text>
      )}
      {/* Remote logos may be blocked or become unavailable: the fallback stays underneath. */}
      {logoUrl?.startsWith('https://') && !failed ? (
        <Image
          source={{ uri: logoUrl }}
          accessible={false}
          onError={() => setFailed(true)}
          contentFit="contain"
          style={{ position: 'absolute', width: size * 0.8, height: size * 0.8 }}
        />
      ) : null}
    </View>
  );
}

export type SummaryRowProps = {
  title: string;
  subtitle?: string;
  amount: DecimalString | null;
  currency: string;
  status?: ValueStatus;
  valueSourceDate?: string | null;
  masked?: boolean;
  onPress?: () => void;
};
export function AccountRow({
  title,
  subtitle,
  amount,
  currency,
  status,
  valueSourceDate,
  masked,
  onPress,
}: SummaryRowProps) {
  const theme = useTheme();
  const intl = useIntl();
  // Spec README §3: an UNKNOWN (or unrecognized) status shows the amount as "–", never a number.
  const valueKnown = isValueKnown(status);
  const hidden = useAmountsHidden();
  const [explaining, setExplaining] = useState(false);
  const contents = (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.compact,
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <View style={{ flexGrow: 1, flexShrink: 1 }}>
        <Text style={{ ...TypeScale.labelMedium, fontWeight: '600', color: theme.textPrimary }}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>{subtitle}</Text>
        ) : null}
        <ValueStatusBadge
          status={status}
          valueSourceDate={valueSourceDate}
          interactive={!onPress}
        />
      </View>
      <Amount
        value={amount}
        currency={currency}
        masked={masked}
        valueKnown={valueKnown}
        style={TypeScale.numberLarge}
      />
    </View>
  );
  if (!onPress) return <View style={{ paddingVertical: Spacing.compact }}>{contents}</View>;
  // A pressable row is one screen-reader element, so its label carries everything it shows.
  // Its badge is not a nested button, so the status explanation is an accessibility action.
  const statusTexts = valueStatusTexts(status, valueSourceDate, intl);
  const label = [
    title,
    subtitle,
    amountTexts(intl, { value: amount, currency, masked: masked || hidden, valueKnown }).label,
    statusTexts?.label,
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityActions={
          statusTexts
            ? [
                { name: 'activate' },
                {
                  name: EXPLAIN_VALUE_STATUS,
                  label: intl.formatMessage({ id: 'valueStatus.explain' }),
                },
              ]
            : undefined
        }
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === EXPLAIN_VALUE_STATUS) setExplaining(true);
          else if (event.nativeEvent.actionName === 'activate') onPress();
        }}
        onPress={onPress}
        style={{ paddingVertical: Spacing.compact, minHeight: 44 }}
      >
        {contents}
      </Pressable>
      <ValueStatusExplanation
        status={status}
        valueSourceDate={valueSourceDate}
        visible={explaining}
        onClose={() => setExplaining(false)}
      />
    </>
  );
}

export function TransactionRow({
  date,
  ...props
}: SummaryRowProps & {
  /** Booking date, ISO `YYYY-MM-DD`. */
  date: string;
}) {
  const intl = useIntl();
  return <AccountRow {...props} subtitle={props.subtitle ?? formatDate(date, intl.locale)} />;
}

export function PortfolioTabs({
  tabs,
  selected,
  onSelect,
}: {
  tabs: { id: string; label: string }[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}
    >
      {tabs.map((tab) => (
        <Pressable
          key={tab.id}
          accessibilityRole="tab"
          accessibilityLabel={tab.label}
          aria-selected={selected === tab.id}
          onPress={() => onSelect(tab.id)}
          style={{
            minHeight: 44,
            justifyContent: 'center',
            borderRadius: Radii.pill,
            paddingHorizontal: Spacing.three,
            backgroundColor: selected === tab.id ? theme.bgInverse : theme.bgSurface,
            borderWidth: 1,
            borderColor: theme.borderInteractive,
          }}
        >
          <Text
            style={{
              ...TypeScale.labelMedium,
              color: selected === tab.id ? theme.bgSurface : theme.textPrimary,
            }}
          >
            {tab.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export type ChipOption = {
  value: string;
  label: string;
  accessibilityLabel?: string;
  /** Follows the label, e.g. the sort direction. */
  icon?: IconName;
};
export function ChipGroup({
  options,
  selected,
  onSelect,
  multi = false,
  label,
  disabled = false,
  describedBy,
}: {
  options: ChipOption[];
  selected: string[];
  onSelect: (value: string) => void;
  multi?: boolean;
  /** Accessible name of the group. */
  label?: string;
  disabled?: boolean;
  /**
   * A visible note that applies to the whole choice (e.g. "can't be changed later"): `id` is the
   * note's `nativeID`, referenced by the group on web; native screen readers hear `text` as each
   * chip's hint, since a group view that is not itself accessible is never announced.
   */
  describedBy?: { id: string; text: string };
}) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole={multi ? undefined : 'radiogroup'}
      accessibilityLabel={label}
      aria-describedby={describedBy?.id}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}
    >
      {options.map((option) => {
        const active = selected.includes(option.value);
        return (
          <Pressable
            key={option.value}
            accessibilityRole={multi ? 'checkbox' : 'radio'}
            aria-checked={active}
            aria-disabled={disabled}
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            accessibilityHint={describedBy?.text}
            disabled={disabled}
            onPress={() => onSelect(option.value)}
            {...choiceKeyProps(() => onSelect(option.value), disabled)}
            style={{
              minHeight: TouchTarget,
              minWidth: TouchTarget,
              flexDirection: 'row',
              alignItems: 'center',
              gap: Spacing.one,
              opacity: disabled ? 0.5 : 1,
              borderRadius: Radii.pill,
              paddingHorizontal: Spacing.compact,
              paddingVertical: Spacing.one,
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: active ? theme.bgInverse : theme.borderInteractive,
              backgroundColor: active ? theme.bgInverse : theme.bgSurface,
            }}
          >
            <Text
              style={{
                ...TypeScale.labelMedium,
                color: active ? theme.bgSurface : theme.textSecondary,
                flexShrink: 1,
              }}
            >
              {option.label}
            </Text>
            {option.icon ? (
              <Icon
                name={option.icon}
                size={16}
                color={active ? theme.bgSurface : theme.textSecondary}
              />
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}
export const FilterChips = ChipGroup;

/**
 * A count with its label. With a `tone` (M34, W17), the count leads on the status colour's tint and
 * the tiles share a row.
 */
export function CountTile({
  label,
  count,
  tone,
}: {
  label: string;
  count: number | string;
  tone?: 'gain' | 'info' | 'loss';
}) {
  const theme = useTheme();
  if (tone) {
    const background = {
      gain: theme.statusGainSubtle,
      info: theme.statusInfoSubtle,
      loss: theme.statusLossSubtle,
    }[tone];
    return (
      <View
        style={{
          padding: Spacing.three,
          backgroundColor: background,
          borderRadius: Radii.card,
          gap: Spacing.one,
        }}
      >
        <Text style={{ ...TypeScale.headingLarge, color: theme.textPrimary }}>{count}</Text>
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{label}</Text>
      </View>
    );
  }
  return (
    <View
      style={{
        padding: Spacing.three,
        backgroundColor: theme.bgSubtle,
        borderRadius: Radii.card,
        minWidth: 110,
        gap: Spacing.one,
      }}
    >
      <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>{label}</Text>
      <Text style={{ ...TypeScale.headingLarge, color: theme.textPrimary }}>{count}</Text>
    </View>
  );
}

export function KeyValueList({
  items,
}: {
  items: { key: string; label: string; value: ReactNode }[];
}) {
  const theme = useTheme();
  // Large text breaks labels in a word: the value moves below.
  const { stacked } = useRowLayout();
  return (
    <View style={{ gap: Spacing.compact }}>
      {items.map((item) => (
        <View
          key={item.key}
          style={{
            flexDirection: stacked ? 'column' : 'row',
            columnGap: Spacing.three,
            justifyContent: 'space-between',
          }}
        >
          <Text
            style={{
              ...TypeScale.bodyMedium,
              color: theme.textSecondary,
              maxWidth: stacked ? '100%' : '45%',
            }}
          >
            {item.label}
          </Text>
          <View style={stacked ? undefined : { flex: 1, alignItems: 'flex-end' }}>
            {typeof item.value === 'string' || typeof item.value === 'number' ? (
              <Text
                style={{
                  ...TypeScale.labelMedium,
                  color: theme.textPrimary,
                  textAlign: stacked ? 'left' : 'right',
                }}
              >
                {item.value}
              </Text>
            ) : (
              item.value
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

export function Stepper({
  steps,
  current,
  onSelect,
}: {
  steps: string[];
  current: number;
  onSelect?: (step: number) => void;
}) {
  const theme = useTheme();
  const intl = useIntl();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
      {steps.map((step, index) => {
        const disabled = !onSelect || index > current;
        return (
          <Pressable
            key={index}
            accessibilityRole="button"
            aria-disabled={disabled}
            disabled={disabled}
            // Native has no aria-current and the web forbids aria-selected on a button: the label
            // names the current step.
            accessibilityLabel={
              index +
              1 +
              '. ' +
              step +
              (current === index ? ', ' + intl.formatMessage({ id: 'ui.currentStep' }) : '')
            }
            accessibilityHint={disabled ? undefined : intl.formatMessage({ id: 'ui.select' })}
            onPress={() => onSelect?.(index)}
            style={{
              minHeight: 44,
              flexDirection: 'row',
              alignItems: 'center',
              gap: Spacing.two,
              paddingHorizontal: Spacing.compact,
              backgroundColor: current === index ? theme.brandSubtle : theme.bgSurface,
              borderRadius: Radii.control,
              borderWidth: 1,
              borderColor: theme.borderDefault,
            }}
          >
            <Text style={{ ...TypeScale.labelMedium, fontWeight: '600', color: theme.textPrimary }}>
              {index + 1}
            </Text>
            <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>{step}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
