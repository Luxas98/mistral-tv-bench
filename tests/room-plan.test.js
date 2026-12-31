import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const svg = html.match(/<svg class="room-plan-svg"[\s\S]*?<\/svg>/)?.[0];

test('the room plan has an accessible SVG and scroll region', () => {
  assert.ok(svg);
  assert.match(svg, /role="img"/);
  assert.match(svg, /aria-labelledby="room-plan-svg-title room-plan-svg-desc"/);
  assert.match(html, /id="room-plan-svg-title"/);
  assert.match(html, /id="room-plan-svg-desc"/);
  assert.match(html, /class="room-plan-scroll" tabindex="0" role="region"/);
});

test('the room plan uses the measured dimensions and entrance orientation', () => {
  for (const label of [
    'Room plan · 5.0 × 2.5 m',
    '5.0 m',
    '2.5 m',
    'near south-west corner',
    'west wall immediately left of the door when entering'
  ]) {
    assert.ok(html.includes(label), `Missing label: ${label}`);
  }
  assert.doesNotMatch(html, /Room plan · 6\.0 × 2\.5 m/);
  assert.match(svg, /<rect x="155" y="80" width="450" height="225"/);
  assert.match(svg, /M155 305H200M281 305H605/);
  assert.match(svg, />N<\/text>/);
});

test('the wardrobe and work zones use the same scale as the room', () => {
  assert.match(svg, /<rect x="155" y="197" width="45" height="108"/);
  assert.match(svg, /<rect x="245" y="80" width="135" height="58.5"/);
  assert.match(svg, /<rect x="290" y="150" width="234" height="135"/);
  for (const label of ['Wardrobe', '150 × 65 cm', 'clear 260 × 150 cm']) {
    assert.ok(svg.includes(label), `Missing label: ${label}`);
  }
  assert.ok(html.includes('50 cm-deep wardrobe') || html.includes('fifty centimetre deep wardrobe'));
});

test('the plan keeps flexible office, bicycle, and assembly areas visible', () => {
  for (const label of [
    'Open flexible',
    'Mobile desk / cart',
    'Bike repair',
    'TV-bench assembly',
    'move mobile furniture'
  ]) {
    assert.ok(svg.includes(label), `Missing label: ${label}`);
  }
  assert.match(svg, /stroke-dasharray="8 5"/);
});

test('small screens can scroll the room plan horizontally', () => {
  assert.match(css, /\.room-plan-scroll\s*\{[^}]*overflow-x: auto;/s);
  assert.match(css, /@media \(max-width: 680px\)[\s\S]*\.room-plan-svg\s*\{\s*min-width: 640px;/);
});
