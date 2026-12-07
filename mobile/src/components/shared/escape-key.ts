/**
 * Native: the hardware back button already reaches Modal's onRequestClose. Returns the depth a
 * dialog provides to its content through EscapeDepth, as on the web.
 */
export function useEscapeKey(_active: boolean, _onEscape: () => void): number {
  return 0;
}
