import { useState, type ComponentProps } from 'react';

import { useSecurity } from '@/api/queries/resources';
import { ErrorBanner, LoadingSkeleton } from '@/components/shared';
import { usePositionHoldings } from '@/features/position-detail/use-position-holdings';

import { AddTransactionForm } from './add-transaction-form';

type Props = Pick<ComponentProps<typeof AddTransactionForm>, 'onSaved' | 'onCancel' | 'onDraft'> & {
  securityId: string;
};

/**
 * The form opened from a position (S12): the security is filled in, and the depot too if only one
 * holds it. Otherwise the member picks among the depots that do.
 */
export function PositionEntry({ securityId, ...props }: Props) {
  const security = useSecurity(securityId);
  const { holdings, error, retry } = usePositionHoldings(securityId);
  // Read once: a later refresh that fails must not take the form and its entries away.
  const [start, setStart] = useState<Pick<
    ComponentProps<typeof AddTransactionForm>,
    'initialAccountId' | 'security' | 'depotIds'
  > | null>(null);
  if (!start && security.data && holdings) {
    const depotIds = holdings.map(({ account }) => account.accountId);
    setStart({
      initialAccountId: depotIds.length === 1 ? depotIds[0] : null,
      security: {
        id: security.data.id,
        name: security.data.displayName,
        held: depotIds.length > 0,
      },
      // Sold completely: any depot can buy it again.
      depotIds: depotIds.length ? depotIds : null,
    });
  }
  if (start) return <AddTransactionForm {...props} {...start} />;
  const failure = security.error ?? error;
  return failure ? (
    <ErrorBanner
      error={failure}
      onRetry={() => {
        if (security.isError) void security.refetch();
        retry();
      }}
    />
  ) : (
    <LoadingSkeleton count={4} />
  );
}
