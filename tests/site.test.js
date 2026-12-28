import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

test('every element referenced by the app exists in the page', () => {
  const ids = [...app.matchAll(/byId\('([^']+)'\)/g)].map((match) => match[1]);
  assert.ok(ids.length > 0);
  for (const id of ids) {
    assert.match(html, new RegExp(`id=["']${id}["']`), `Missing #${id}`);
  }
});

test('the page keeps only the kerf visualisation and direction controls', () => {
  assert.match(html, /Kerf-cut wood mesh/);
  assert.doesNotMatch(html, /data-variant=/);
  for (const label of ['Dual wire mesh', 'Single wire mesh', 'Hand-drilled wood']) {
    assert.doesNotMatch(html, new RegExp(label));
  }
  for (const direction of ['left', 'right']) {
    assert.match(html, new RegExp(`data-direction=["']${direction}["']`));
  }
});

test('the page only references existing local assets', () => {
  const sources = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)]
    .map((match) => match[1])
    .filter((source) => !source.startsWith('#'));
  assert.ok(sources.length > 0);
  for (const source of sources) {
    assert.ok(!/^https?:/.test(source), `Unexpected external asset: ${source}`);
    assert.ok(existsSync(new URL(`../${source}`, import.meta.url)), `Missing asset: ${source}`);
  }
});
