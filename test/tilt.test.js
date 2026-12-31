import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { tiltCards } from '../src/welcome/tilt.js';

function page(allowed) {
  const { window } = new JSDOM('<div class="tilt" id="card"><b>text</b></div><p>other</p>');
  const { document } = window;
  window.matchMedia = () => ({ matches: allowed });
  const card = document.getElementById('card');
  card.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100 });
  tiltCards(document);
  const move = (selector, clientX, clientY) => document.querySelector(selector)
    .dispatchEvent(new window.MouseEvent('pointermove', { bubbles: true, clientX, clientY }));
  return { card, move };
}

test('a card leans towards the pointer and settles when it leaves', () => {
  const { card, move } = page(true);
  move('b', 200, 0);
  assert.equal(card.classList.contains('is-tilted'), true);
  assert.equal(card.style.getPropertyValue('--_tilt-x'), '3.50deg');
  assert.equal(card.style.getPropertyValue('--_tilt-y'), '3.50deg');
  assert.equal(card.style.getPropertyValue('--_light-x'), '100.0%');
  move('p', 300, 300);
  assert.equal(card.classList.contains('is-tilted'), false);
});

test('a card stays still for touch and reduced motion', () => {
  const { card, move } = page(false);
  move('b', 200, 0);
  assert.equal(card.classList.contains('is-tilted'), false);
});
