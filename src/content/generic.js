import { startContent } from './runtime.js';

// This bundle is injected by the popup after an explicit user gesture, so it
// never loads automatically on arbitrary sites.
if (!window.__convertiliGenericStarted) {
  window.__convertiliGenericStarted = true;
  void startContent('generic');
}
