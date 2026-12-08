import { createContext, useContext } from 'react';

import type { Identity } from '@/features/auth/session';

/** The signed-in identity the app shell was given, for the navigation inside it (native tabs). */
export const ShellIdentityContext = createContext<Identity | null>(null);

export function useShellIdentity(): Identity | null {
  return useContext(ShellIdentityContext);
}
