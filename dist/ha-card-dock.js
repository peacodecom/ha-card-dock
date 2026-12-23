/*! HA Card Dock v0.2.0 | Published by peacode (https://peacode.com)
MIT License

Copyright (c) 2026 Norman Bauer

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
(() => {
  // src/ha-card-dock.js
  var VERSION = true ? "0.2.0" : "development";
  var TRACK_PADDING = 4;
  var CSS = `
  :host { display: block; position: relative; }
  :host([hidden]) { display: none !important; }
  .edge-background {
    position: fixed;
    left: var(--dock-left, 0px);
    right: 0;
    bottom: 0;
    height: max(var(--dock-background-height, 140px), calc(var(--dock-visible-height, 0px) + var(--dock-bottom, 0px) + var(--dock-safe-bottom, 0px)));
    z-index: 3;
    pointer-events: none;
    border: none;
    border-radius: 0;
    box-shadow: none;
    background: var(--dock-background, var(--ha-card-dock-background, linear-gradient(to top, rgba(0, 0, 0, 0.9) 0%, rgba(0, 0, 0, 0.5) 55%, rgba(0, 0, 0, 0) 100%)));
    opacity: var(--dock-background-opacity, 1);
  }
  .edge-background[hidden] { display: none; }
  .edge-background.inline { position: absolute; left: 0; height: 100%; z-index: 0; }
  .dock-anchor {
    position: fixed;
    left: calc(var(--dock-left, 0px) + max(var(--dock-margin), env(safe-area-inset-left, 0px)));
    right: max(var(--dock-margin), env(safe-area-inset-right, 0px));
    bottom: calc(var(--dock-bottom) + var(--dock-safe-bottom, env(safe-area-inset-bottom, 0px)));
    z-index: 4;
  }
  .dock-anchor.inline { position: relative; inset: auto; width: 100%; z-index: 1; }
  .dock {
    position: absolute;
    left: 0;
    bottom: 0;
    width: calc(100% / var(--dock-scale, 1));
    transform: scale(var(--dock-scale, 1));
    transform-origin: bottom left;
    isolation: isolate;
    box-sizing: border-box;
    padding: 6px;
    border: 1px solid transparent;
    border-radius: 24px;
    color: var(--primary-text-color, #fff);
    font-family: var(--paper-font-body1_-_font-family, sans-serif);
  }
  .dock::before {
    content: '';
    position: absolute;
    inset: -1px;
    z-index: -1;
    pointer-events: none;
    box-sizing: border-box;
    border-radius: inherit;
    border: 1px solid var(--divider-color, #ffffff20);
    background: var(--dock-background, var(--ha-card-dock-background, var(--card-background-color, #1c2230)));
    box-shadow: 0 8px 32px #0005;
    opacity: var(--dock-background-opacity, 1);
  }
  .dock.edge-to-edge::before { display: none; }
  .viewport {
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
    -ms-overflow-style: none;
    border-radius: 18px;
  }
  .viewport::-webkit-scrollbar { display: none; width: 0; height: 0; }
  .viewport:focus-visible { outline: 2px solid var(--primary-color, #60a5fa); }
  .track {
    display: flex;
    flex-flow: row nowrap;
    align-items: center;
    justify-content: var(--dock-alignment, center);
    width: var(--dock-track-width);
    min-width: 100%;
    box-sizing: border-box;
    gap: var(--dock-gap);
    padding: ${TRACK_PADDING}px;
  }
  .entry {
    flex: 0 0 var(--entry-width);
    width: var(--entry-width);
    min-width: 0;
    position: relative;
    border-radius: var(--entry-radius, var(--ha-card-dock-entry-radius, var(--entry-detected-radius, var(--ha-card-border-radius, 18px))));
  }
  .entry.active::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;
    box-sizing: border-box;
    border-radius: inherit;
    border-bottom: var(--ha-card-dock-status-width, 4px) solid var(--ha-card-dock-active-color, #f5bf42);
  }
  .entry.icon-indicator.active {
    --ha-card-dock-active-icon-color: var(--ha-card-dock-active-color, #f5bf42);
    --ha-card-dock-active-icon-opacity: 0.72;
    --ha-card-dock-active-icon-filter: drop-shadow(0 0 6px var(--ha-card-dock-active-icon-color));
  }
  .entry.icon-indicator.active::before { display: none; }
  .entry.current::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 3;
    pointer-events: none;
    box-sizing: border-box;
    border-radius: inherit;
    border-top: var(--ha-card-dock-status-width, 4px) solid var(--ha-card-dock-current-color, var(--primary-color, #60a5fa));
  }
  .entry > * { display: block; }
  .error { padding: 16px; color: var(--error-color, #ff8585); white-space: normal; }
`;
  function nonnegative(value, fallback, key) {
    const result = value ?? fallback;
    if (typeof result !== "number" || !Number.isFinite(result) || result < 0) {
      throw new Error(`HA Card Dock: ${key} muss eine nichtnegative Zahl sein.`);
    }
    return result;
  }
  function width(value, fallback = 220) {
    const result = value ?? fallback;
    if (typeof result !== "number" || !Number.isFinite(result) || result < 48) {
      throw new Error("HA Card Dock: width muss mindestens 48 Pixel betragen.");
    }
    return result;
  }
  function radius(value, fallback = "auto") {
    const result = value ?? fallback;
    if (result === "auto") return result;
    return nonnegative(result, void 0, "border_radius");
  }
  function normalizeConfig(config) {
    if (!config || !Array.isArray(config.cards) || !config.cards.length) {
      throw new Error("HA Card Dock: cards muss mindestens einen Eintrag enthalten.");
    }
    for (const key of ["auto_order", "reserve_space", "safe_area_bottom", "highlight_current"]) {
      if (config[key] !== void 0 && typeof config[key] !== "boolean") {
        throw new Error(`HA Card Dock: ${key} muss true oder false sein.`);
      }
    }
    const activeIndicator = config.active_indicator ?? "border";
    if (!["border", "icon"].includes(activeIndicator)) {
      throw new Error("HA Card Dock: active_indicator muss border oder icon sein.");
    }
    const alignment = config.alignment ?? "center";
    if (!["left", "center", "right"].includes(alignment)) {
      throw new Error("HA Card Dock: alignment muss left, center oder right sein.");
    }
    const backgroundMode = config.background_mode ?? "floating";
    if (!["floating", "edge-to-edge"].includes(backgroundMode)) {
      throw new Error("HA Card Dock: background_mode must be floating or edge-to-edge.");
    }
    const scale = config.scale ?? 1;
    if (typeof scale !== "number" || !Number.isFinite(scale) || scale <= 0) {
      throw new Error("HA Card Dock: scale muss eine positive Zahl sein (z. B. 0.75).");
    }
    const backgroundOpacity = nonnegative(config.background_opacity, 1, "background_opacity");
    if (backgroundOpacity > 1) throw new Error("HA Card Dock: background_opacity darf h\xF6chstens 1 sein.");
    if (config.background !== void 0 && (typeof config.background !== "string" || !config.background.trim())) {
      throw new Error("HA Card Dock: background muss eine CSS-Hintergrundfarbe oder ein CSS-Hintergrund sein.");
    }
    const itemWidth = width(config.card_width);
    const borderRadius = radius(config.border_radius);
    const ids = /* @__PURE__ */ new Set();
    const cards = config.cards.map((entry, index) => {
      if (!entry?.card?.type || typeof entry.card.type !== "string") {
        throw new Error(`HA Card Dock: cards[${index}].card.type fehlt.`);
      }
      const id = entry.id ?? String(index);
      if (typeof id !== "string" || !id || ids.has(id)) {
        throw new Error("HA Card Dock: Eintrags-IDs m\xFCssen eindeutige, nichtleere Strings sein.");
      }
      ids.add(id);
      for (const key of ["pir_sensor", "entity"]) {
        if (entry[key] !== void 0 && (typeof entry[key] !== "string" || !entry[key].includes("."))) {
          throw new Error(`HA Card Dock: ${key} ben\xF6tigt eine Entity-ID.`);
        }
      }
      if (entry.navigation_path !== void 0 && (typeof entry.navigation_path !== "string" || !entry.navigation_path.trim())) {
        throw new Error("HA Card Dock: navigation_path ben\xF6tigt ein nichtleeres Navigationsziel.");
      }
      return {
        ...entry,
        id,
        width: width(entry.width, itemWidth),
        border_radius: radius(entry.border_radius, borderRadius),
        card: structuredClone(entry.card)
      };
    });
    return {
      ...config,
      cards,
      auto_order: config.auto_order ?? false,
      reserve_space: config.reserve_space ?? true,
      safe_area_bottom: config.safe_area_bottom ?? true,
      highlight_current: config.highlight_current ?? true,
      active_indicator: activeIndicator,
      alignment,
      background_mode: backgroundMode,
      background_height: nonnegative(config.background_height, 140, "background_height"),
      scale,
      background_opacity: backgroundOpacity,
      border_radius: borderRadius,
      gap: nonnegative(config.gap, 10, "gap"),
      margin: nonnegative(config.margin, 12, "margin"),
      bottom: nonnegative(config.bottom, 8, "bottom"),
      bottom_mobile: nonnegative(config.bottom_mobile, config.bottom ?? 8, "bottom_mobile"),
      left_offset: nonnegative(config.left_offset, 0, "left_offset"),
      sort_delay: nonnegative(config.sort_delay, 800, "sort_delay"),
      interaction_pause: nonnegative(config.interaction_pause, 3e3, "interaction_pause")
    };
  }
  function navigationTarget(entry) {
    if (entry.navigation_path !== void 0) return entry.navigation_path;
    const action = entry.card.button_action?.tap_action ?? entry.card.tap_action;
    return action?.action === "navigate" ? action.navigation_path : void 0;
  }
  function isNavigationActive(target, href) {
    if (typeof target !== "string" || !target.trim() || target === "#") return false;
    try {
      const current = new URL(href);
      const destination = new URL(target, current);
      const pathname = (url) => url.pathname.replace(/\/+$/, "") || "/";
      return destination.origin === current.origin && pathname(destination) === pathname(current) && (!destination.search || destination.search === current.search) && (!destination.hash || destination.hash === current.hash);
    } catch {
      return false;
    }
  }
  function recordActivity(state, previous, lastActivity) {
    if (!["on", "off"].includes(state?.state)) return lastActivity;
    if (previous?.last_changed === state.last_changed) return lastActivity;
    const timestamp = Date.parse(state.last_changed);
    return Number.isFinite(timestamp) ? Math.max(lastActivity, timestamp) : lastActivity;
  }
  var HaCardDock = class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this._generation = 0;
      this._entries = [];
      this._pointers = /* @__PURE__ */ new Set();
      this._pauseUntil = 0;
      this._editMode = false;
      this._portal = document.createElement("ha-card-dock-surface");
      const root = this._portal.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = CSS;
      this._backdrop = document.createElement("div");
      this._backdrop.className = "edge-background";
      this._backdrop.hidden = true;
      this._backdrop.setAttribute("aria-hidden", "true");
      this._anchor = document.createElement("div");
      this._anchor.className = "dock-anchor";
      this._panel = document.createElement("div");
      this._panel.className = "dock";
      this._viewport = document.createElement("div");
      this._viewport.className = "viewport";
      this._viewport.tabIndex = 0;
      this._viewport.setAttribute("role", "region");
      this._viewport.setAttribute("aria-label", "Card Dock \u2013 horizontal verschiebbar");
      this._track = document.createElement("div");
      this._track.className = "track";
      this._viewport.append(this._track);
      this._panel.append(this._viewport);
      this._anchor.append(this._panel);
      root.append(style, this._backdrop, this._anchor);
      this._viewport.addEventListener("pointerdown", (event) => {
        this._pointers.add(event.pointerId);
        this._pause();
      }, { passive: true });
      this._release = (event) => {
        if (this._pointers.delete(event.pointerId)) this._pause();
      };
      this._viewport.addEventListener("scroll", () => this._pause(), { passive: true });
      this._viewport.addEventListener("focusin", () => this._pause());
      this._viewport.addEventListener("focusout", () => this._pause());
      this._viewport.addEventListener("keydown", (event) => {
        this._pause();
        if (event.target !== this._viewport) return;
        const delta = { ArrowLeft: -180, ArrowRight: 180, Home: -this._track.scrollWidth, End: this._track.scrollWidth }[event.key];
        if (delta === void 0) return;
        this._viewport.scrollBy({ left: delta, behavior: "auto" });
        event.preventDefault();
      });
      this._resize = () => this._measure();
      this._locationChanged = () => this._syncNavigation();
    }
    setConfig(config) {
      this._config = normalizeConfig(config);
      this._generation += 1;
      clearTimeout(this._sortTimer);
      this._sortTimer = void 0;
      for (const entry of this._entries) this._observer?.unobserve(entry.wrapper);
      this._entries = this._config.cards.map((entry, index) => ({
        config: entry,
        index,
        activity: 0,
        previous: void 0
      }));
      this._track.replaceChildren();
      for (const entry of this._entries) {
        entry.wrapper = document.createElement("div");
        entry.wrapper.className = "entry";
        entry.wrapper.classList.toggle("icon-indicator", this._config.active_indicator === "icon");
        entry.wrapper.dataset.id = entry.config.id;
        entry.wrapper.style.setProperty("--entry-width", `${entry.config.width}px`);
        if (entry.config.border_radius !== "auto") {
          entry.wrapper.style.setProperty("--entry-radius", `${entry.config.border_radius}px`);
        }
        this._track.append(entry.wrapper);
      }
      for (const [key, value] of Object.entries({
        "--dock-gap": this._config.gap,
        "--dock-margin": this._config.margin,
        "--dock-bottom": this._config.bottom,
        "--dock-left": this._config.left_offset
      })) this._anchor.style.setProperty(key, `${value}px`);
      this._anchor.style.setProperty("--dock-scale", String(this._config.scale));
      this._backdrop.style.setProperty("--dock-left", `${this._config.left_offset}px`);
      this._backdrop.style.setProperty("--dock-background-height", `${this._config.background_height}px`);
      this._backdrop.hidden = this._config.background_mode !== "edge-to-edge";
      this._panel.classList.toggle("edge-to-edge", !this._backdrop.hidden);
      const trackWidth = this._entries.reduce((sum, entry) => sum + entry.config.width, 0) + Math.max(0, this._entries.length - 1) * this._config.gap + TRACK_PADDING * 2;
      this._track.style.setProperty("--dock-track-width", `${trackWidth}px`);
      this._track.style.setProperty("--dock-alignment", {
        left: "flex-start",
        center: "center",
        right: "flex-end"
      }[this._config.alignment]);
      for (const surface of [this._panel, this._backdrop]) {
        surface.style.setProperty("--dock-background-opacity", String(this._config.background_opacity));
        if (this._config.background !== void 0) {
          surface.style.setProperty("--dock-background", this._config.background);
        } else {
          surface.style.removeProperty("--dock-background");
        }
      }
      if (this._observer) for (const entry of this._entries) this._observer.observe(entry.wrapper);
      if (this.isConnected) {
        this._mount();
        void this._createCards();
      }
      if (this._hass) this.hass = this._hass;
    }
    set hass(hass) {
      this._hass = hass;
      let changed = false;
      for (const entry of this._entries) {
        if (entry.card) entry.card.hass = hass;
        entry.wrapper.classList.toggle("active", hass.states[entry.config.entity]?.state === "on");
        const state = hass.states[entry.config.pir_sensor];
        const next = recordActivity(state, entry.previous, entry.activity);
        changed ||= next !== entry.activity;
        entry.activity = next;
        entry.previous = state;
      }
      if (changed) this._scheduleSort();
      const theme = JSON.stringify([hass.themes?.darkMode, hass.themes?.theme]);
      if (this.isConnected && (this._themes !== hass.themes || this._theme !== theme)) this._syncTheme();
      this._themes = hass.themes;
      this._theme = theme;
      if (this.isConnected && this._appearanceFrame === void 0) {
        this._appearanceFrame = window.requestAnimationFrame(() => {
          this._appearanceFrame = void 0;
          this._measure();
        });
      }
    }
    get hass() {
      return this._hass;
    }
    // Let HA collapse only the in-flow card slot without disconnecting the
    // component that owns the fixed surface outside that slot.
    get connectedWhileHidden() {
      return true;
    }
    set editMode(value) {
      this._editMode = Boolean(value);
      if (this.isConnected) this._mount();
    }
    set preview(value) {
      this._preview = Boolean(value);
      if (this.isConnected) this._mount();
    }
    getCardSize() {
      return this._inline ? 1 : 0;
    }
    getGridOptions() {
      return { columns: "full", rows: 1 };
    }
    connectedCallback() {
      window.addEventListener("pointerup", this._release);
      window.addEventListener("pointercancel", this._release);
      window.addEventListener("resize", this._resize);
      for (const name of ["hashchange", "popstate", "location-changed"]) {
        window.addEventListener(name, this._locationChanged);
      }
      if (typeof ResizeObserver !== "undefined") {
        this._observer = new ResizeObserver(this._resize);
        this._observer.observe(this._panel);
        for (const entry of this._entries) this._observer.observe(entry.wrapper);
      }
      this._mount();
      void this._createCards();
      this._scheduleSort();
    }
    disconnectedCallback() {
      this._generation += 1;
      window.removeEventListener("pointerup", this._release);
      window.removeEventListener("pointercancel", this._release);
      window.removeEventListener("resize", this._resize);
      for (const name of ["hashchange", "popstate", "location-changed"]) {
        window.removeEventListener(name, this._locationChanged);
      }
      this._observer?.disconnect();
      window.cancelAnimationFrame(this._appearanceFrame);
      this._appearanceFrame = void 0;
      clearTimeout(this._sortTimer);
      this._sortTimer = void 0;
      this._pointers.clear();
      this._portal.remove();
      this._spacer?.remove();
      this._spacer = void 0;
    }
    _ancestors() {
      const result = [];
      let node = this;
      while (node) {
        result.push(node);
        node = node.parentElement || node.getRootNode()?.host;
      }
      return result;
    }
    _mount() {
      if (!this._config) return;
      const ancestors = this._ancestors();
      const inline = this._editMode || this._preview || ancestors.some((node) => ["HUI-CARD-PREVIEW", "HUI-DIALOG-EDIT-CARD"].includes(node.tagName) || node.editMode === true);
      this._inline = inline;
      this._panel.classList.toggle("inline", inline);
      this._backdrop.classList.toggle("inline", inline);
      this._anchor.classList.toggle("inline", inline);
      const app = ancestors.find((node) => node.tagName === "HOME-ASSISTANT");
      const destination = inline ? this.shadowRoot : app?.shadowRoot || document.body;
      if (this._portal.parentNode !== destination) destination.append(this._portal);
      this._spacer?.remove();
      this._spacer = void 0;
      if (!inline && this._config.reserve_space) {
        const view = ancestors.find((node) => ["HUI-SECTIONS-VIEW", "HUI-MASONRY-VIEW", "HUI-PANEL-VIEW"].includes(node.tagName));
        const target = view?.shadowRoot?.querySelector("div.wrapper") || view?.shadowRoot;
        if (target) {
          this._spacer = document.createElement("div");
          this._spacer.setAttribute("aria-hidden", "true");
          this._spacer.style.cssText = "display:block;grid-column:1/-1;flex:0 0 100%;pointer-events:none;";
          target.append(this._spacer);
        }
      }
      this._syncTheme();
      this._syncNavigation();
      this._measure();
      const hidden = !inline;
      if (this.hidden !== hidden) {
        this.hidden = hidden;
        this.dispatchEvent(new window.CustomEvent("card-visibility-changed", {
          bubbles: true,
          composed: true,
          detail: { value: inline }
        }));
      }
    }
    _syncNavigation() {
      if (!this._config) return;
      for (const entry of this._entries) {
        const current = this._config.highlight_current && isNavigationActive(navigationTarget(entry.config), window.location.href);
        entry.wrapper.classList.toggle("current", current);
        if (current) entry.wrapper.setAttribute("aria-current", "location");
        else entry.wrapper.removeAttribute("aria-current");
      }
      this._measure();
    }
    _syncTheme() {
      const styles = getComputedStyle(this);
      for (const key of this._themeKeys || []) this._portal.style.removeProperty(key);
      this._themeKeys = [];
      for (let i = 0; i < styles.length; i += 1) {
        const key = styles[i];
        if (key.startsWith("--")) {
          this._portal.style.setProperty(key, styles.getPropertyValue(key));
          this._themeKeys.push(key);
        }
      }
    }
    _measure() {
      if (!this.isConnected || !this._config) return;
      const visualHeight = Math.ceil(this._panel.getBoundingClientRect().height);
      const bottom = window.innerWidth <= 767 ? this._config.bottom_mobile : this._config.bottom;
      const safeBottom = this._config.safe_area_bottom ? "env(safe-area-inset-bottom, 0px)" : "0px";
      this._anchor.style.setProperty("--dock-bottom", `${bottom}px`);
      this._anchor.style.setProperty("--dock-safe-bottom", safeBottom);
      this._anchor.style.height = `${visualHeight}px`;
      this._backdrop.style.setProperty("--dock-visible-height", `${visualHeight}px`);
      this._backdrop.style.setProperty("--dock-bottom", `${bottom}px`);
      this._backdrop.style.setProperty("--dock-safe-bottom", safeBottom);
      if (this._spacer) {
        const height = visualHeight + bottom + 16;
        this._spacer.style.height = `calc(${height}px + ${safeBottom})`;
      }
      for (const entry of this._entries) {
        if (entry.config.border_radius === "auto" && (entry.wrapper.classList.contains("active") || entry.wrapper.classList.contains("current"))) this._detectRadius(entry);
      }
    }
    _detectRadius(entry) {
      const bounds = entry.wrapper.getBoundingClientRect();
      if (!bounds.width || !bounds.height || !entry.card) return;
      const pending = [entry.card];
      const tolerance = 3 * this._config.scale;
      let best;
      let bestScore = -1;
      let visited = 0;
      while (pending.length && visited < 300) {
        const node = pending.shift();
        visited += 1;
        pending.push(...node.children, ...node.shadowRoot?.children || []);
        const rect = node.getBoundingClientRect();
        if (["width", "height", "left", "top"].some((key) => Math.abs(rect[key] - bounds[key]) > tolerance)) continue;
        const style = getComputedStyle(node);
        const corners = [
          style.borderTopLeftRadius,
          style.borderTopRightRadius,
          style.borderBottomRightRadius,
          style.borderBottomLeftRadius
        ];
        const score = corners.reduce((sum, corner) => sum + (Number.parseFloat(corner) || 0), 0);
        if (score > bestScore && corners.every(Boolean)) {
          best = corners;
          bestScore = score;
        }
      }
      if (best) {
        const axes = best.map((corner) => corner.trim().split(/\s+/));
        const horizontal = axes.map(([x]) => x).join(" ");
        const vertical = axes.map(([x, y]) => y || x).join(" ");
        entry.wrapper.style.setProperty("--entry-detected-radius", `${horizontal} / ${vertical}`);
      } else {
        entry.wrapper.style.removeProperty("--entry-detected-radius");
      }
    }
    async _createCards() {
      if (!this._config || !this.isConnected) return;
      const generation = this._generation;
      try {
        if (typeof window.loadCardHelpers !== "function") throw new Error("Home Assistant Card-Helfer sind nicht verf\xFCgbar.");
        const helpers = await window.loadCardHelpers();
        if (generation !== this._generation || !this.isConnected) return;
        for (const entry of this._entries) {
          if (entry.card) continue;
          try {
            entry.card = helpers.createCardElement(entry.config.card);
            if (this._hass) entry.card.hass = this._hass;
            entry.wrapper.replaceChildren(entry.card);
          } catch (error) {
            this._showError(entry.wrapper, error);
          }
        }
        this._measure();
      } catch (error) {
        if (generation !== this._generation || !this.isConnected) return;
        for (const entry of this._entries) this._showError(entry.wrapper, error);
      }
    }
    _showError(wrapper, error) {
      const message = document.createElement("div");
      message.className = "error";
      message.textContent = `HA Card Dock: ${error.message || error}`;
      wrapper.replaceChildren(message);
    }
    _pause() {
      this._pauseUntil = Date.now() + (this._config?.interaction_pause ?? 3e3);
      this._scheduleSort();
    }
    _scheduleSort() {
      if (!this.isConnected || !this._config?.auto_order || this._sortTimer !== void 0) return;
      this._sortTimer = setTimeout(() => {
        this._sortTimer = void 0;
        if (this._pointers.size || Date.now() < this._pauseUntil || this._portal.shadowRoot.activeElement && this._portal.shadowRoot.activeElement !== this._viewport) {
          this._scheduleSort();
          return;
        }
        const sorted = [...this._entries].sort((a, b) => b.activity - a.activity || a.index - b.index);
        sorted.forEach((entry, index) => {
          entry.wrapper.style.order = String(index);
        });
      }, Math.max(50, this._config.sort_delay, this._pauseUntil - Date.now()));
    }
  };
  if (!customElements.get("ha-card-dock")) customElements.define("ha-card-dock", HaCardDock);
  window.customCards = window.customCards || [];
  if (!window.customCards.some((card) => card.type === "ha-card-dock")) {
    window.customCards.push({
      type: "ha-card-dock",
      name: "HA Card Dock",
      preview: false,
      description: `Horizontales Dock f\xFCr beliebige Cards (${VERSION})`
    });
  }
})();
