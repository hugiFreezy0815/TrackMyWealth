import { createContext } from 'react';

/**
 * How many dialogs enclose this point of the tree. A dialog provides its own depth to its content,
 * so Escape goes to the innermost open one even when an inner dialog registers first (#755).
 */
export const EscapeDepth = createContext(0);
