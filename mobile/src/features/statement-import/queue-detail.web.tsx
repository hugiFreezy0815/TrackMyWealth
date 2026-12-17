import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

export function QueueDetail({ children, outlet }: { children: ReactNode; outlet: unknown }) {
  return typeof HTMLElement !== 'undefined' && outlet instanceof HTMLElement
    ? createPortal(children, outlet)
    : children;
}
