import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { observeNavTone } from '../src/welcome/nav-tone.js';

test('the floating bar is dark glass only while its middle lies over a dark surface', () => {
  const { window } = new JSDOM('<header id="nav"></header><section class="band"></section>', { pretendToBeVisual: true });
  const { document } = window;
  const nav = document.getElementById('nav');
  const band = document.querySelector('.band');
  let top = 500;
  nav.getBoundingClientRect = () => ({ top: 16, height: 54 });
  band.getBoundingClientRect = () => ({ top, bottom: top + 400 });
  window.requestAnimationFrame = (callback) => { callback(0); return 0; };

  observeNavTone(document, nav);
  const dark = (position) => {
    top = position;
    window.dispatchEvent(new window.Event('scroll'));
    return nav.classList.contains('convertili-ui--dark');
  };
  assert.deepEqual([500, 44, 43, -300, -400].map(dark), [false, false, true, true, false]);
});
