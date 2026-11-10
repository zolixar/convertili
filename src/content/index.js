import { detectSite } from '../shared/sites.js';
import { startContent } from './runtime.js';

const site = detectSite(window.location.hostname);

if (site && !window.__convertiliContentStarted) {
  window.__convertiliContentStarted = true;
  void startContent(site);
}
