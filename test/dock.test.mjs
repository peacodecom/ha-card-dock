import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';

const browser = new Window({ url: 'http://localhost/' });
for (const key of ['window', 'document', 'HTMLElement', 'customElements', 'getComputedStyle', 'ResizeObserver']) {
  globalThis[key] = key === 'window' ? browser : key === 'getComputedStyle'
    ? browser.getComputedStyle.bind(browser) : browser[key];
}
const { normalizeConfig, recordActivity, navigationTarget, isNavigationActive } = await import('../src/ha-card-dock.js');
const config = (extra = {}) => ({ cards: [
  { id: 'a', entity: 'light.a', pir_sensor: 'binary_sensor.a', card: { type: 'tile', entity: 'light.a' } },
  { id: 'b', pir_sensor: 'binary_sensor.b', card: { type: 'custom:example-card' } },
], ...extra });
const state = (value, seconds) => ({ state: value, last_changed: `2026-12-01T10:00:${String(seconds).padStart(2, '0')}Z` });
const hass = (states) => ({ states });
async function dock(extra = {}) {
  window.loadCardHelpers = async () => ({ createCardElement(card) {
    const element = document.createElement('div');
    element.cardConfig = card;
    return element;
  } });
  const element = document.createElement('ha-card-dock');
  element.setConfig(config(extra));
  document.body.append(element);
  await new Promise((resolve) => setTimeout(resolve, 0));
  return element;
}
afterEach(() => {
  document.body.replaceChildren();
  window.history.replaceState({}, '', '/');
  window.innerWidth = 1024;
});

test('normalizes defaults and supports arbitrary card types and more than 13 entries', () => {
  const input = config();
  const result = normalizeConfig(input);
  assert.equal(result.cards[0].width, 220);
  assert.equal(result.auto_order, false);
  assert.equal(result.alignment, 'center');
  assert.equal(result.scale, 1);
  assert.equal(result.background_opacity, 1);
  assert.equal(result.background_mode, 'floating');
  assert.equal(result.background_height, 140);
  assert.equal(result.bottom_mobile, 8);
  assert.equal(result.safe_area_bottom, true);
  assert.equal(result.highlight_current, true);
  assert.equal(result.active_indicator, 'border');
  assert.equal(result.cards[0].border_radius, 'auto');
  assert.notEqual(result.cards[0].card, input.cards[0].card);
  assert.equal(normalizeConfig({ cards: Array.from({ length: 20 }, () => ({ card: { type: 'tile' } })) }).cards.length, 20);
});
test('rejects invalid configs', () => {
  for (const input of [null, {}, { cards: [] }, config({ gap: -1 }), config({ card_width: 0 }),
    config({ auto_order: 'true' }), config({ cards: [{ card: {} }] }),
    ...['start', 'middle', '', 0, true].map((alignment) => config({ alignment })),
    ...[0, -1, NaN, Infinity, '75%'].map((scale) => config({ scale })),
    ...[-1, 1.1, NaN, '0.5'].map((background_opacity) => config({ background_opacity })),
    config({ background: '' }), config({ background: 123 }), config({ border_radius: -1 }),
    config({ active_indicator: 'glow' }),
    ...['gradient', '', false, 1].map((background_mode) => config({ background_mode })),
    ...[-1, NaN, '140px'].map((background_height) => config({ background_height })),
    config({ bottom_mobile: -1 }), config({ safe_area_bottom: 'false' }), config({ highlight_current: 'true' }),
    config({ cards: [{ card: { type: 'button' }, navigation_path: '' }] }),
    config({ cards: [{ card: { type: 'button' }, border_radius: 'invalid' }] }),
    config({ cards: [{ id: 'x', card: { type: 'tile' } }, { id: 'x', card: { type: 'tile' } }] })]) {
    assert.throws(() => normalizeConfig(input));
  }
});
test('accepts fractional scaling, transparent backgrounds and per-entry radius overrides', () => {
  const value = normalizeConfig(config({ scale: 0.75, background: 'transparent', background_opacity: 0,
    border_radius: 32, cards: [
      { card: { type: 'button' } },
      { card: { type: 'button' }, border_radius: 12 },
      { card: { type: 'button' }, border_radius: 'auto' },
    ] }));
  assert.equal(value.scale, 0.75);
  assert.equal(value.background, 'transparent');
  assert.equal(value.background_opacity, 0);
  assert.deepEqual(value.cards.map((entry) => entry.border_radius), [32, 12, 'auto']);
});
test('hides scrollbars without disabling native horizontal scrolling', async () => {
  const element = await dock();
  const css = element._portal.shadowRoot.querySelector('style').textContent;
  assert.match(css, /overflow-x: auto/);
  assert.match(css, /scrollbar-width: none/);
  assert.match(css, /::-webkit-scrollbar\s*\{\s*display: none/);
});
test('centers entries by default and supports changing left/center/right alignment', async () => {
  const element = await dock({ scale: 0.75 });
  assert.equal(element._track.style.getPropertyValue('--dock-alignment'), 'center');
  for (const [alignment, expected] of Object.entries({ left: 'flex-start', center: 'center', right: 'flex-end' })) {
    element.setConfig(config({ alignment, scale: 0.75 }));
    assert.equal(element._track.style.getPropertyValue('--dock-alignment'), expected);
  }
  element.setConfig(config());
  assert.equal(element._track.style.getPropertyValue('--dock-alignment'), 'center');
});
test('alignment uses an explicit full-row width so lazy cards cannot hide leading entries', async () => {
  const element = await dock();
  const css = element._portal.shadowRoot.querySelector('style').textContent;
  const track = css.match(/\.track\s*\{([^}]+)\}/)[1];
  assert.match(track, /width: var\(--dock-track-width\)/);
  assert.doesNotMatch(track, /max-content/);
  assert.match(track, /min-width: 100%/);
  assert.match(track, /box-sizing: border-box/);
  assert.match(track, /justify-content: var\(--dock-alignment, center\)/);
  assert.equal(element._track.style.getPropertyValue('--dock-track-width'), '458px');
});
test('13 mobile entries reserve the full scroll width before child cards render at every scale', async () => {
  for (const scale of [0.5, 0.75, 1]) {
    const element = document.createElement('ha-card-dock');
    element.setConfig({ scale, card_width: 150, gap: 10, cards: Array.from({ length: 13 }, (_, index) => ({
      id: String(index), card: { type: 'custom:decluttering-card' },
    })) });
    assert.equal(element._track.children.length, 13);
    assert.equal(element._track.style.getPropertyValue('--dock-track-width'), '2078px');
    assert.equal(element._entries.every((entry) => entry.card === undefined), true);
    assert.equal(element._entries[0].wrapper.style.getPropertyValue('--entry-width'), '150px');
    element.setConfig({ cards: [{ width: 100, card: { type: 'button' } }, { width: 250, card: { type: 'tile' } }], gap: 5 });
    assert.equal(element._track.style.getPropertyValue('--dock-track-width'), '363px');
  }
});
test('scales the entire surface and isolates background opacity from child cards', async () => {
  const element = await dock({ scale: 0.75, background: 'rgba(10, 20, 30, 0.5)', background_opacity: 0 });
  assert.equal(element._anchor.style.getPropertyValue('--dock-scale'), '0.75');
  assert.equal(element._panel.style.getPropertyValue('--dock-background-opacity'), '0');
  assert.equal(element._panel.style.getPropertyValue('--dock-background'), 'rgba(10, 20, 30, 0.5)');
  assert.equal(element._panel.style.opacity, '');
  assert.equal(element._entries[0].card.style.opacity, '');
  const css = element._portal.shadowRoot.querySelector('style').textContent;
  assert.match(css, /width: calc\(100% \/ var\(--dock-scale, 1\)\)/);
  assert.match(css, /transform: scale\(var\(--dock-scale, 1\)\)/);
  element.setConfig(config());
  assert.equal(element._panel.style.getPropertyValue('--dock-background'), '');
  assert.equal(element._anchor.style.getPropertyValue('--dock-scale'), '1');
});
test('floating background stays the default and switching modes resets both surfaces', async () => {
  const element = await dock();
  assert.equal(element._backdrop.hidden, true);
  assert.equal(element._panel.classList.contains('edge-to-edge'), false);
  const background = 'linear-gradient(to top, rgba(20, 30, 40, 0.9), transparent)';
  element.setConfig(config({ background_mode: 'edge-to-edge', background_height: 180,
    background, background_opacity: 0.6 }));
  assert.equal(element._backdrop.hidden, false);
  assert.equal(element._panel.classList.contains('edge-to-edge'), true);
  assert.equal(element._backdrop.style.getPropertyValue('--dock-background-height'), '180px');
  for (const surface of [element._panel, element._backdrop]) {
    assert.equal(surface.style.getPropertyValue('--dock-background'), background);
    assert.equal(surface.style.getPropertyValue('--dock-background-opacity'), '0.6');
  }
  element.setConfig(config());
  assert.equal(element._backdrop.hidden, true);
  assert.equal(element._panel.classList.contains('edge-to-edge'), false);
  assert.equal(element._backdrop.style.getPropertyValue('--dock-background'), '');
});
test('edge-to-edge backing is outside scaling and covers margins without moving cards', async () => {
  const element = await dock({ background_mode: 'edge-to-edge', scale: 0.75,
    left_offset: 260, margin: 24, bottom: 18, safe_area_bottom: true });
  element._panel.getBoundingClientRect = () => ({ height: 48 });
  element._measure();
  assert.equal(element._backdrop.parentNode, element._anchor.parentNode);
  assert.equal(element._panel.contains(element._backdrop), false);
  assert.equal(element._backdrop.style.getPropertyValue('--dock-left'), '260px');
  assert.equal(element._backdrop.style.getPropertyValue('--dock-visible-height'), '48px');
  assert.equal(element._backdrop.style.getPropertyValue('--dock-bottom'), '18px');
  assert.equal(element._backdrop.style.getPropertyValue('--dock-safe-bottom'), 'env(safe-area-inset-bottom, 0px)');
  assert.equal(element._anchor.style.getPropertyValue('--dock-margin'), '24px');
  assert.equal(element._anchor.style.getPropertyValue('--dock-scale'), '0.75');
  const css = element._portal.shadowRoot.querySelector('style').textContent;
  const backing = css.match(/\.edge-background\s*\{([^}]+)\}/)[1];
  assert.match(backing, /position: fixed/);
  assert.match(backing, /right: 0/);
  assert.match(backing, /bottom: 0/);
  assert.match(backing, /linear-gradient\(to top/);
  assert.match(backing, /pointer-events: none/);
  assert.doesNotMatch(backing, /transform:|--dock-margin/);
  assert.match(css, /\.dock\.edge-to-edge::before\s*\{\s*display: none/);
});
test('edge background opacity does not fade cards and previews keep the background inline', async () => {
  const element = await dock({ background_mode: 'edge-to-edge', background_opacity: 0 });
  const background = element._backdrop;
  assert.equal(background.style.getPropertyValue('--dock-background-opacity'), '0');
  assert.equal(element._entries[0].card.style.opacity, '');
  element.preview = true;
  assert.equal(background.classList.contains('inline'), true);
  assert.equal(background.hidden, false);
  assert.equal(element._portal.parentNode, element.shadowRoot);
  element.preview = false;
  assert.equal(background.classList.contains('inline'), false);
  element.remove();
  assert.equal(background.isConnected, false);
  assert.equal(document.querySelector('ha-card-dock-surface'), null);
});
test('detects the actual rounded card surface through nested shadow wrappers', async () => {
  const element = await dock();
  const entry = element._entries[0];
  const bounds = { width: 220, height: 64, top: 0, left: 0 };
  entry.wrapper.getBoundingClientRect = () => bounds;
  entry.card.getBoundingClientRect = () => bounds;
  entry.card.style.borderRadius = '12px';
  entry.card.attachShadow({ mode: 'open' });
  const button = document.createElement('div');
  button.style.borderRadius = '32px';
  button.getBoundingClientRect = () => bounds;
  // A small round icon must not determine the whole entry's radius.
  const icon = document.createElement('div');
  icon.style.borderRadius = '50%';
  icon.getBoundingClientRect = () => ({ ...bounds, width: 40, height: 40 });
  entry.card.shadowRoot.append(button, icon);
  entry.wrapper.classList.add('active');
  element._measure();
  assert.equal(entry.wrapper.style.getPropertyValue('--entry-detected-radius'),
    '32px 32px 32px 32px / 32px 32px 32px 32px');
  assert.equal(entry.wrapper.style.overflow, '');
});
test('allows explicit radius overrides without inspecting child-card internals', async () => {
  const element = await dock({ border_radius: 30 });
  assert.equal(element._entries[0].wrapper.style.getPropertyValue('--entry-radius'), '30px');
});
test('reserves the already-scaled visual height, including in inline previews', async () => {
  const element = await dock({ scale: 0.75 });
  const view = document.createElement('hui-sections-view');
  view.attachShadow({ mode: 'open' });
  document.body.append(view);
  view.shadowRoot.append(element);
  element._panel.getBoundingClientRect = () => ({ height: 48 });
  element._measure();
  assert.equal(element._anchor.style.height, '48px');
  assert.equal(element._spacer.style.height, 'calc(72px + env(safe-area-inset-bottom, 0px))');
  element.preview = true;
  assert.equal(element._anchor.classList.contains('inline'), true);
  assert.equal(element._anchor.style.height, '48px');
  assert.equal(element._spacer, undefined);
});
test('PIR on and off states promote rooms by last_changed', () => {
  const on = state('on', 10);
  const onTime = Date.parse(on.last_changed);
  const off = state('off', 20);
  const offTime = Date.parse(off.last_changed);
  assert.equal(recordActivity(on, undefined, 0), onTime);
  assert.equal(recordActivity(off, on, onTime), offTime);
  assert.equal(recordActivity(state('off', 50), undefined, 0), Date.parse(state('off', 50).last_changed));
  assert.equal(recordActivity(state('unavailable', 55), off, 0), 0);
  assert.equal(recordActivity(off, off, offTime), offTime);
  assert.equal(recordActivity({ state: 'on', last_changed: 'invalid' }, undefined, 0), 0);
});
test('mobile bottom follows its own setting and optional safe area without changing desktop spacing', async () => {
  const element = await dock({ bottom: 8, bottom_mobile: 4, safe_area_bottom: false, scale: 0.75 });
  const view = document.createElement('hui-sections-view');
  view.attachShadow({ mode: 'open' });
  document.body.append(view);
  view.shadowRoot.append(element);
  element._panel.getBoundingClientRect = () => ({ height: 48 });
  window.innerWidth = 390;
  window.dispatchEvent(new browser.Event('resize'));
  assert.equal(element._anchor.style.getPropertyValue('--dock-bottom'), '4px');
  assert.equal(element._anchor.style.getPropertyValue('--dock-safe-bottom'), '0px');
  assert.equal(element._spacer.style.height, 'calc(68px + 0px)');
  window.innerWidth = 1024;
  window.dispatchEvent(new browser.Event('resize'));
  assert.equal(element._anchor.style.getPropertyValue('--dock-bottom'), '8px');
  assert.equal(element._spacer.style.height, 'calc(72px + 0px)');
  element.setConfig(config({ bottom: 12 }));
  window.innerWidth = 390;
  element._measure();
  assert.equal(element._anchor.style.getPropertyValue('--dock-bottom'), '12px');
  assert.equal(element._anchor.style.getPropertyValue('--dock-safe-bottom'), 'env(safe-area-inset-bottom, 0px)');
});
test('navigation targets use explicit wrapper configuration or normal card tap actions', () => {
  assert.equal(navigationTarget({ card: { tap_action: { action: 'navigate', navigation_path: '#room' } } }), '#room');
  assert.equal(navigationTarget({ card: { button_action: { tap_action: { action: 'navigate', navigation_path: '#bubble' } } } }), '#bubble');
  assert.equal(navigationTarget({ navigation_path: '#wrapper', card: { type: 'custom:decluttering-card' } }), '#wrapper');
  assert.equal(navigationTarget({ card: { tap_action: { action: 'toggle' } } }), undefined);
});
test('navigation matching handles popup hashes, exact routes, queries and foreign origins', () => {
  const href = 'https://home.example/dashboard-home/0?kiosk#living-room';
  assert.equal(isNavigationActive('#living-room', href), true);
  assert.equal(isNavigationActive('#kitchen', href), false);
  assert.equal(isNavigationActive('#living-room', 'https://home.example/dashboard-home/0'), false);
  assert.equal(isNavigationActive('/dashboard-home/0', href), true);
  assert.equal(isNavigationActive('/dashboard-home/0/', href), true);
  assert.equal(isNavigationActive('/dashboard-home', href), false);
  assert.equal(isNavigationActive('/dashboard-home/0?kiosk', href), true);
  assert.equal(isNavigationActive('/dashboard-home/0?other', href), false);
  assert.equal(isNavigationActive('/dashboard-other/0#living-room', href), false);
  assert.equal(isNavigationActive('https://other.example/dashboard-home/0#living-room', href), false);
  assert.equal(isNavigationActive(undefined, href), false);
  assert.equal(isNavigationActive('#', href), false);
});
test('popup selection updates on navigation and back/close while preserving light state and actions', async () => {
  window.history.replaceState({}, '', '/dashboard-home/0#living-room');
  const childConfig = { type: 'button', tap_action: { action: 'navigate', navigation_path: '#living-room' } };
  const element = await dock({ cards: [
    { id: 'living-room', entity: 'light.a', card: childConfig },
    { id: 'kitchen', navigation_path: '#kitchen', card: { type: 'custom:decluttering-card' } },
  ] });
  element.hass = hass({ 'light.a': state('on', 1) });
  const [living, kitchen] = element._entries;
  assert.equal(living.wrapper.classList.contains('current'), true);
  assert.equal(living.wrapper.classList.contains('active'), true);
  assert.equal(living.wrapper.getAttribute('aria-current'), 'location');
  assert.deepEqual(living.card.cardConfig, childConfig);
  window.history.replaceState({}, '', '/dashboard-home/0#kitchen');
  window.dispatchEvent(new browser.Event('location-changed'));
  assert.equal(living.wrapper.classList.contains('current'), false);
  assert.equal(living.wrapper.classList.contains('active'), true);
  assert.equal(kitchen.wrapper.classList.contains('current'), true);
  window.history.replaceState({}, '', '/dashboard-home/0');
  window.dispatchEvent(new browser.Event('hashchange'));
  assert.equal(kitchen.wrapper.classList.contains('current'), false);
  assert.equal(kitchen.wrapper.hasAttribute('aria-current'), false);
  window.history.replaceState({}, '', '/dashboard-home/0#living-room');
  window.dispatchEvent(new browser.Event('popstate'));
  assert.equal(living.wrapper.classList.contains('current'), true);
});
test('light status is always bottom-only, independently of the top navigation marker', async () => {
  window.history.replaceState({}, '', '/#room');
  const element = await dock({ cards: [{ entity: 'light.a', navigation_path: '#room', card: { type: 'button' } }] });
  element.hass = hass({ 'light.a': state('on', 1) });
  const entry = element._entries[0];
  assert.equal(entry.wrapper.classList.contains('active'), true);
  assert.equal(entry.wrapper.classList.contains('current'), true);
  const css = element._portal.shadowRoot.querySelector('style').textContent;
  const lightStyle = css.match(/\.entry\.active::before\s*\{([^}]+)\}/)[1];
  assert.match(lightStyle, /border-bottom: var\(--ha-card-dock-status-width, 4px\) solid var\(--ha-card-dock-active-color/);
  assert.doesNotMatch(lightStyle, /(?:^|[;\n])\s*(?:border|border-top|border-left|border-right|box-shadow|background):/);
  assert.doesNotMatch(css, /\.entry\.active\.current/);
  assert.match(lightStyle, /pointer-events: none/);
  assert.match(lightStyle, /border-radius: inherit/);
  window.history.replaceState({}, '', '/');
  window.dispatchEvent(new browser.Event('location-changed'));
  assert.equal(entry.wrapper.classList.contains('active'), true);
  assert.equal(entry.wrapper.classList.contains('current'), false);
  element.hass = hass({ 'light.a': state('off', 2) });
  assert.equal(entry.wrapper.classList.contains('active'), false);
});
test('current highlighting can be disabled and navigation listeners are removed on disconnect', async () => {
  window.history.replaceState({}, '', '/#room');
  const entry = { navigation_path: '#room', card: { type: 'button' } };
  const element = await dock({ highlight_current: false, cards: [entry] });
  assert.equal(element._entries[0].wrapper.classList.contains('current'), false);
  element.setConfig(config({ cards: [entry] }));
  assert.equal(element._entries[0].wrapper.classList.contains('current'), true);
  const css = element._portal.shadowRoot.querySelector('style').textContent;
  assert.match(css, /\.entry\.current::after\s*\{[^}]*pointer-events: none/);
  const currentStyle = css.match(/\.entry\.current::after\s*\{([^}]+)\}/)[1];
  assert.match(currentStyle, /border-top: var\(--ha-card-dock-status-width, 4px\) solid var\(--ha-card-dock-current-color/);
  assert.doesNotMatch(currentStyle, /(?:^|[;\n])\s*(?:border|background):/);
  let events = 0;
  element._syncNavigation = () => { events += 1; };
  element.remove();
  for (const name of ['hashchange', 'popstate', 'location-changed']) window.dispatchEvent(new browser.Event(name));
  assert.equal(events, 0);
});
test('creates children once, passes hass and independently marks active lights', async () => {
  const element = await dock();
  const first = element._entries[0].card;
  const value = hass({ 'light.a': state('on', 1) });
  element.hass = value;
  element.hass = value;
  assert.equal(element._entries[0].card, first);
  assert.equal(first.hass, value);
  assert.equal(first.cardConfig.type, 'tile');
  assert.equal(element._entries[1].card.cardConfig.type, 'custom:example-card');
  assert.equal(element._entries[0].wrapper.classList.contains('active'), true);
  element.hass = hass({ 'light.a': state('unavailable', 2) });
  assert.equal(element._entries[0].wrapper.classList.contains('active'), false);
});
test('icon active indicator exposes gold to child cards instead of drawing a border', async () => {
  const element = await dock({ active_indicator: 'icon' });
  element.hass = hass({ 'light.a': state('on', 1) });
  const entry = element._entries[0].wrapper;
  const css = element._portal.shadowRoot.querySelector('style').textContent;
  assert.equal(entry.classList.contains('icon-indicator'), true);
  assert.equal(entry.classList.contains('active'), true);
  assert.match(css, /\.entry\.icon-indicator\.active\s*\{[^}]*--ha-card-dock-active-icon-color: var\(--ha-card-dock-active-color/);
  assert.match(css, /--ha-card-dock-active-icon-opacity: 0\.72/);
  assert.match(css, /--ha-card-dock-active-icon-filter: drop-shadow\(0 0 6px var\(--ha-card-dock-active-icon-color\)\)/);
  assert.match(css, /\.entry\.icon-indicator\.active::before\s*\{\s*display: none/);
});
test('sorts by latest PIR state change without replacing child cards', async () => {
  const element = await dock({ auto_order: true, sort_delay: 0 });
  const children = element._entries.map((entry) => entry.card);
  element.hass = hass({ 'binary_sensor.a': state('on', 10), 'binary_sensor.b': state('on', 20) });
  await new Promise((resolve) => setTimeout(resolve, 70));
  assert.equal(element._entries[1].wrapper.style.order, '0');
  assert.equal(element._entries[0].wrapper.style.order, '1');
  assert.deepEqual(element._entries.map((entry) => entry.card), children);
  element.hass = hass({ 'binary_sensor.a': state('off', 50), 'binary_sensor.b': state('off', 40) });
  await new Promise((resolve) => setTimeout(resolve, 70));
  assert.equal(element._entries[0].wrapper.style.order, '0');
  assert.equal(element._entries[1].wrapper.style.order, '1');
});
test('defers sorting during pointer interaction and resumes afterwards', async () => {
  const element = await dock({ auto_order: true, sort_delay: 0, interaction_pause: 0 });
  element._pointers.add(1);
  element.hass = hass({ 'binary_sensor.b': state('on', 20) });
  await new Promise((resolve) => setTimeout(resolve, 70));
  assert.equal(element._entries[1].wrapper.style.order, '');
  element._pointers.clear();
  await new Promise((resolve) => setTimeout(resolve, 70));
  assert.equal(element._entries[1].wrapper.style.order, '0');
});
test('mounts a viewport-level surface and cleans up on disconnect/reconnect', async () => {
  const element = await dock();
  const child = element._entries[0].card;
  assert.equal(element._portal.parentNode, document.body);
  element.remove();
  assert.equal(document.querySelector('ha-card-dock-surface'), null);
  assert.equal(element._sortTimer, undefined);
  document.body.append(element);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(element._entries[0].card, child);
  assert.equal(element._portal.parentNode, document.body);
});
test('editor/preview mounts inline instead of covering the screen', async () => {
  const element = await dock();
  element.editMode = true;
  assert.equal(element._portal.parentNode, element.shadowRoot);
  assert.equal(element._panel.classList.contains('inline'), true);
  element.editMode = false;
  assert.equal(element._portal.parentNode, document.body);
});
test('native card visibility hides the fixed slot but keeps the dock connected and editable', async () => {
  const element = document.createElement('ha-card-dock');
  element.setConfig(config());
  const events = [];
  element.addEventListener('card-visibility-changed', (event) => {
    events.push({ value: event.detail.value, bubbles: event.bubbles, composed: event.composed });
  });
  document.body.append(element);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(element.connectedWhileHidden, true);
  assert.equal(element.hidden, true);
  assert.equal(element.getCardSize(), 0);
  assert.equal(element.isConnected, true);
  assert.equal(element._portal.parentNode, document.body);
  element.setConfig(config());
  assert.equal(events.length, 1, 'reconfiguration must not loop visibility events');
  element.editMode = true;
  assert.equal(element.hidden, false);
  assert.equal(element.getCardSize(), 1);
  assert.equal(element._portal.parentNode, element.shadowRoot);
  element.editMode = false;
  assert.equal(element.hidden, true);
  element.preview = true;
  assert.equal(element.hidden, false);
  assert.deepEqual(events.map((event) => event.value), [false, true, false, true]);
  assert.equal(events.every((event) => event.bubbles && event.composed), true);
});
test('slot visibility does not remove or restyle native section containers or neighboring cards', async () => {
  const section = document.createElement('div');
  section.className = 'section-container has-background';
  section.style.background = 'rgb(40, 50, 60)';
  const neighbor = document.createElement('div');
  neighbor.textContent = 'Existing dashboard content';
  const card = document.createElement('hui-card');
  const element = document.createElement('ha-card-dock');
  element.setConfig(config());
  // Emulate the native hui-card visibility contract rather than changing
  // parent styles from the dock itself.
  card.addEventListener('card-visibility-changed', (event) => {
    card.hidden = element.hidden;
    if (card.hidden && !element.connectedWhileHidden) element.remove();
    event.stopPropagation();
  });
  card.append(element);
  section.append(neighbor, card);
  document.body.append(section);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(card.hidden, true);
  assert.equal(element.isConnected, true);
  assert.equal(element._portal.parentNode, document.body);
  const value = hass({ 'light.a': state('on', 1) });
  element.hass = value;
  assert.equal(element._entries[0].card.hass, value);
  assert.equal(section.className, 'section-container has-background');
  assert.equal(section.style.background, 'rgb(40, 50, 60)');
  assert.equal(section.hidden, false);
  assert.equal(neighbor.textContent, 'Existing dashboard content');
  element.preview = true;
  assert.equal(card.hidden, false);
  assert.equal(element._portal.parentNode, element.shadowRoot);
  element.remove();
  assert.equal(document.querySelector('ha-card-dock-surface'), null);
  assert.equal(neighbor.isConnected, true);
});
test('content spacer belongs to the view layout wrapper and is removed in preview', async () => {
  const view = document.createElement('hui-sections-view');
  view.attachShadow({ mode: 'open' });
  const wrapper = document.createElement('div');
  wrapper.className = 'wrapper';
  const content = document.createElement('div');
  content.className = 'section-container has-background';
  const element = document.createElement('ha-card-dock');
  element.setConfig(config());
  content.append(element);
  wrapper.append(content);
  view.shadowRoot.append(wrapper);
  document.body.append(view);
  await new Promise((resolve) => setTimeout(resolve, 0));
  const spacer = element._spacer;
  assert.equal(spacer.parentNode, wrapper);
  assert.equal(content.contains(spacer), false);
  assert.equal(spacer.getAttribute('aria-hidden'), 'true');
  element.preview = true;
  assert.equal(spacer.isConnected, false);
  assert.equal(element._spacer, undefined);
  element.preview = false;
  assert.equal(element._spacer.parentNode, wrapper);
  element.remove();
  assert.equal(wrapper.children.length, 1);
});
test('keeps native HA events inside the app boundary and cleans up view spacer', async () => {
  const app = document.createElement('home-assistant');
  app.attachShadow({ mode: 'open' });
  const view = document.createElement('hui-sections-view');
  view.attachShadow({ mode: 'open' });
  app.shadowRoot.append(view);
  document.body.append(app);
  const element = await dock();
  view.shadowRoot.append(element);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(element._portal.parentNode, app.shadowRoot);
  const spacer = element._spacer;
  assert.equal(spacer.parentNode, view.shadowRoot);
  let detail;
  app.addEventListener('hass-more-info', (event) => { detail = event.detail; });
  element._entries[0].card.dispatchEvent(new browser.CustomEvent('hass-more-info', {
    bubbles: true, composed: true, detail: { entityId: 'light.a' },
  }));
  assert.deepEqual(detail, { entityId: 'light.a' });
  element.remove();
  assert.equal(spacer.isConnected, false);
  assert.equal(app.shadowRoot.querySelector('ha-card-dock-surface'), null);
});
test('stale async helper results do not overwrite a newer configuration', async () => {
  let resolve;
  window.loadCardHelpers = () => new Promise((done) => { resolve = done; });
  const element = document.createElement('ha-card-dock');
  element.setConfig(config());
  document.body.append(element);
  const oldResolve = resolve;
  element.setConfig(config({ cards: [{ card: { type: 'markdown', content: 'new' } }] }));
  oldResolve({ createCardElement() { throw new Error('stale result used'); } });
  await Promise.resolve();
  assert.equal(element._entries[0].wrapper.children.length, 0);
  resolve({ createCardElement() { return document.createElement('div'); } });
  await Promise.resolve();
  assert.equal(element._entries[0].wrapper.children.length, 1);
});
test('helper errors are displayed as text, never interpreted as HTML', async () => {
  window.loadCardHelpers = async () => { throw new Error('<img src=x onerror=alert(1)>'); };
  const element = document.createElement('ha-card-dock');
  element.setConfig(config());
  document.body.append(element);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.match(element._track.textContent, /<img/);
  assert.equal(element._track.querySelector('img'), null);
});
