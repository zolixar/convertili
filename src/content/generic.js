import { detectSite } from '../shared/sites.js';
import { startContent } from './runtime.js';

// This bundle runs only after an explicit user choice: "Convert this page",
// or "Always convert" for a site. Access granted to every site in Chrome's own
// settings also covers the built-in shops, which content.js already handles.
if (!detectSite(window.location.hostname) && !window.__convertiliGenericStarted) {
  window.__convertiliGenericStarted = true;
  void startContent('generic');
}
