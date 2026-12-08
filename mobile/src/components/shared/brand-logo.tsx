import { Image } from 'expo-image';
import { useIntl } from 'react-intl';
import { Text, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

/**
 * The logo `75:188`: the app icon and the wordmark, with "My" in the accent colour. `light` follows
 * the colour mode (canvas and surface); `dark` is for backgrounds that are always dark, such as the
 * sign-in brand panel (W10), and keeps the wordmark white.
 */
export function BrandLogo({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const theme = useTheme();
  const name = useIntl().formatMessage({ id: 'app.name' });
  const accent = 'My';
  const [first, last] = name.split(accent);
  const text = tone === 'dark' ? '#FFFFFF' : theme.textPrimary;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Image
        source={require('@/assets/images/app-icon.png')}
        accessibilityLabel={name}
        style={{ width: 36, height: 36, borderRadius: 8 }}
      />
      <Text
        aria-hidden
        style={{ fontSize: 19, fontWeight: '800', letterSpacing: -0.38, color: text }}
      >
        {first}
        {last !== undefined ? (
          <Text style={{ color: tone === 'dark' ? theme.brandMint : theme.chart1 }}>{accent}</Text>
        ) : null}
        {last}
      </Text>
    </View>
  );
}
