import type { RefCallback } from 'react';

import type { StatementFile } from './model';

/** Dropping a file is a web gesture (S7 v2 drop zone); on iOS and Android only the picker exists. */
export function useFileDrop(
  _enabled: boolean,
  _onFile: (file: StatementFile) => void,
  _onFiles?: (files: StatementFile[]) => void,
): { attach: RefCallback<unknown>; hovering: boolean } {
  return { attach: () => undefined, hovering: false };
}

/** The web keeps a stray dropped file from replacing the app; native has no drops. */
export function usePageDropGuard(_active: boolean): void {}
