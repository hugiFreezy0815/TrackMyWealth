import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';

import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { useRowLayout } from '@/hooks/use-row-layout';
import { useTheme } from '@/hooks/use-theme';

import { useDisabledReason } from './disabled-reason';
import { Icon, type IconName } from './icon';
import { linkKeyProps } from './link-key';

/** M13: an overline title above one card of rows, with a line between the rows. */
export function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  const rows = Children.toArray(children).filter(isValidElement);
  return (
    <View style={{ gap: Spacing.compact }}>
      <Text
        accessibilityRole="header"
        style={{ ...TypeScale.overline, textTransform: 'uppercase', color: theme.textTertiary }}
      >
        {title}
      </Text>
      <View
        style={{
          backgroundColor: theme.bgSurface,
          borderColor: theme.borderDefault,
          borderWidth: 1,
          borderRadius: Radii.card,
          paddingVertical: Spacing.one,
          overflow: 'hidden',
        }}
      >
        {rows.map((row, index) => (
          <Fragment key={row.key ?? index}>
            {index > 0 ? (
              <View style={{ height: 1, backgroundColor: theme.borderDefault }} />
            ) : null}
            {row}
          </Fragment>
        ))}
      </View>
    </View>
  );
}

type RowBase = { icon: IconName; label: string; testID?: string };

/**
 * One M13 row: the icon in a tile, the label, then a value and a chevron (it opens something) or a
 * switch (it changes a setting on this device).
 */
export function SettingsRow(
  props: RowBase &
    (
      | {
          value?: string;
          onPress: () => void;
          role?: 'button' | 'link';
          /** Why the row is off now, e.g. offline: shown under the label and given to screen readers. */
          disabledReason?: string;
        }
      | { switchValue: boolean; onSwitch: (value: boolean) => void; detail?: string }
    ),
) {
  const theme = useTheme();
  const { icon, label, testID } = props;
  const tile = (
    <View style={{ backgroundColor: theme.bgSubtle, borderRadius: Radii.control, padding: 7 }}>
      <Icon name={icon} size={18} color={theme.textPrimary} />
    </View>
  );
  const row = {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.compact,
    minHeight: 56,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.compact,
  } as const;

  if ('switchValue' in props) {
    return (
      <View style={row} testID={testID}>
        {tile}
        <View style={{ flex: 1, minWidth: 0, gap: Spacing.half }}>
          <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>{label}</Text>
          {props.detail ? (
            <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{props.detail}</Text>
          ) : null}
        </View>
        {/* The native switch and the web checkbox already expose the switch role. */}
        <Switch
          accessibilityLabel={label}
          accessibilityHint={props.detail}
          value={props.switchValue}
          onValueChange={props.onSwitch}
        />
      </View>
    );
  }

  return <PressableRow {...props} tile={tile} row={row} />;
}

function PressableRow({
  label,
  testID,
  value,
  onPress,
  role = 'button',
  disabledReason,
  tile,
  row,
}: RowBase & {
  value?: string;
  onPress: () => void;
  role?: 'button' | 'link';
  disabledReason?: string;
  tile: ReactNode;
  row: object;
}) {
  const theme = useTheme();
  const reason = useDisabledReason(disabledReason);
  const { stacked } = useRowLayout();
  const valueText = (
    <Text
      numberOfLines={stacked ? undefined : 1}
      style={{ ...TypeScale.bodyMedium, color: theme.textSecondary, flexShrink: 1 }}
    >
      {value}
    </Text>
  );
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={value ? `${label}, ${value}` : label}
      onPress={onPress}
      testID={testID}
      {...reason.props}
      style={({ pressed }) => [
        row,
        pressed ? { backgroundColor: theme.bgSubtle } : null,
        disabledReason ? { opacity: 0.5 } : null,
      ]}
      {...(role === 'link' && !disabledReason ? linkKeyProps(onPress) : {})}
    >
      {tile}
      <View style={{ flex: 1, minWidth: 0, gap: Spacing.half }}>
        <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>{label}</Text>
        {/* Large text: the value goes under the label, so neither breaks inside a word. */}
        {value && stacked ? valueText : null}
        {disabledReason ? (
          <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{disabledReason}</Text>
        ) : null}
      </View>
      {value && !stacked ? valueText : null}
      <Icon name="chevron-right" size={16} color={theme.textSecondary} />
      {reason.note}
    </Pressable>
  );
}
