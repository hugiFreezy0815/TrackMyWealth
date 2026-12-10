import { useEffect, useState } from 'react';
import { useIntl } from 'react-intl';
import { Text, View } from 'react-native';

import { ErrorBanner } from '@/components/shared';
import { TypeScale } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { importErrorMessageKey } from './model';
import { useText } from './statement-text';
import type { StatementImport } from './use-statement-import';

/** Whole seconds until `at` (epoch ms), ticking down; 0 once it has passed or with no time. */
export function useSecondsUntil(at: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (at === null) return;
    const tick = () => {
      setNow(Date.now());
      if (Date.now() >= at) clearInterval(timer);
    };
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [at]);
  return at === null ? 0 : Math.max(0, Math.ceil((at - now) / 1000));
}

/**
 * The write's failure, with its catalogue text. A busy parser (`RETRY_LATER`) offers Retry once
 * its Retry-After has passed and counts down until then.
 */
export function FlowError({
  flow,
  showUploadRetry = true,
}: {
  flow: StatementImport;
  showUploadRetry?: boolean;
}) {
  const intl = useIntl();
  const t = useText();
  const theme = useTheme();
  const wait = useSecondsUntil(flow.retryAt);
  if (!flow.error) return null;
  const retryable = flow.canRetryUpload;
  const key = importErrorMessageKey(flow.error, retryable);
  return (
    <View>
      <ErrorBanner
        error={flow.error}
        message={key ? intl.formatMessage({ id: key }) : undefined}
        onRetry={showUploadRetry && retryable && wait === 0 ? flow.retryUpload : undefined}
      />
      {retryable && wait > 0 ? (
        <Text
          accessibilityLiveRegion="polite"
          style={{ ...TypeScale.caption, color: theme.textSecondary }}
        >
          {t('statement.retryIn', { seconds: wait })}
        </Text>
      ) : null}
    </View>
  );
}
