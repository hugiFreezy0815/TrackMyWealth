import { addTransactionOrigin } from './links';

describe('addTransactionOrigin: where the web returns to', () => {
  it('returns to the account or the overview', () => {
    expect(addTransactionOrigin({ account: 'a' })).toEqual({
      pathname: '/accounts/[accountId]',
      params: { accountId: 'a' },
    });
    expect(addTransactionOrigin({})).toBe('/overview');
  });

  it('returns to the position as it was opened', () => {
    expect(addTransactionOrigin({ security: 's', depot: 'd', from: 'account' })).toEqual({
      pathname: '/investments/securities/[securityId]',
      params: { securityId: 's', account: 'd', from: 'account' },
    });
  });
});
