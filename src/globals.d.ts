// Ambient declarations for the type checker (npm run typecheck).

interface Window {
  /** Set once the built-in content script has started in this page. */
  __convertiliContentStarted?: boolean;
  /** Set once the on-demand generic bundle has started in this page. */
  __convertiliGenericStarted?: boolean;
}

// eslint-disable-next-line no-var
declare var __convertiliShowSelection: ((result: unknown) => void) | undefined;
