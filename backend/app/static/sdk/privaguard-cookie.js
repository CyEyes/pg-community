/*!
 * PrivaGuard Cookie Consent SDK v2
 * Embeddable cookie banner that records per-purpose consent via PrivaGuard
 * cookie-service. Implements:
 *   - Per-purpose toggles (Bộ Quy định Đ.17)
 *   - Reject as easy as Accept (EDPB 05/2020, CNIL)
 *   - Auto-blocking of <script type="text/plain" data-pg-category="...">
 *   - Google Consent Mode v2 signals
 *   - Right to withdraw — re-openable preferences
 *   - Records proof_hash on every action (Đ.18, Đ.19)
 *   - GPC support (Sec-GPC: 1) — auto-reject on first visit when honoured
 *   - A/B variant routing by visitor_id
 *   - Cross-subdomain share via cookie domain attribute
 *   - CSP-friendly nonce delivery
 *   - Programmatic setConsent for SPA flows
 *
 * Integration:
 *   <script async src=".../sdk/privaguard-cookie.js"
 *           data-pg-domain-key="UUID"
 *           data-pg-api="https://api.example.com"
 *           data-pg-nonce="optional-csp-nonce"
 *           data-pg-region="VN"></script>
 */
(function () {
  "use strict";
  if (window.PrivaguardCookie && window.PrivaguardCookie.__loaded) return;

  // ---- locate own script tag ----
  var selfScript = document.currentScript ||
    (function () {
      var s = document.getElementsByTagName("script");
      for (var i = s.length - 1; i >= 0; i--) {
        if ((s[i].src || "").indexOf("privaguard-cookie.js") !== -1) return s[i];
      }
      return null;
    })();
  if (!selfScript) { console.warn("[PrivaguardCookie] cannot locate own <script>"); return; }

  var DOMAIN_KEY = selfScript.getAttribute("data-pg-domain-key");
  var API_BASE = selfScript.getAttribute("data-pg-api") || "";
  var CSP_NONCE = selfScript.getAttribute("data-pg-nonce") || "";
  var REGION_OVERRIDE = selfScript.getAttribute("data-pg-region") || "";
  if (!API_BASE) {
    try { API_BASE = new URL(selfScript.src).origin; } catch (_) { API_BASE = ""; }
  }
  if (!DOMAIN_KEY) { console.warn("[PrivaguardCookie] missing data-pg-domain-key"); return; }

  var API = API_BASE + "/api/v1/cookies/public/" + DOMAIN_KEY;
  var COOKIE_VID = "pg_vid";
  var COOKIE_CHOICE = "pg_consent";

  // ---- utilities ----
  function setCookie(name, value, days, shareScope) {
    var d = new Date(Date.now() + (days || 365) * 24 * 60 * 60 * 1000);
    var cookie = name + "=" + encodeURIComponent(value) +
      "; expires=" + d.toUTCString() + "; path=/; SameSite=Lax";
    if (shareScope === "subdomains") {
      // attach domain attribute to share cookie across subdomains
      var host = location.hostname;
      // strip leading www.
      if (host.indexOf("www.") === 0) host = host.substring(4);
      cookie += "; domain=." + host;
    }
    document.cookie = cookie;
  }
  function getCookie(name) {
    var m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    return m ? decodeURIComponent(m[1]) : null;
  }
  function uuidv4() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, function (c) {
      return (c ^ ((crypto.getRandomValues(new Uint8Array(1))[0]) & 15) >> (c / 4)).toString(16);
    });
  }
  function fetchJSON(url, opts) {
    opts = opts || {};
    opts.headers = opts.headers || {};
    opts.headers["Content-Type"] = "application/json";
    return fetch(url, opts).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }
  function pickI18n(map, locale, fallback) {
    if (!map) return fallback || "";
    return map[locale] || map["en"] || map["vi"] || fallback || "";
  }

  // ---- Google Consent Mode v2 ----
  function gcmDefault() {
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
      functionality_storage: "denied",
      personalization_storage: "denied",
      security_storage: "granted",
      wait_for_update: 500
    });
  }
  function gcmUpdate(choices, categoriesByCode) {
    if (!window.gtag) return;
    var update = {};
    Object.keys(categoriesByCode).forEach(function (code) {
      var sig = categoriesByCode[code].gcm_signal;
      if (!sig) return;
      update[sig] = choices[code] ? "granted" : "denied";
    });
    if (Object.keys(update).length) window.gtag("consent", "update", update);
  }

  // ---- Auto-blocking ----
  function activateScripts(choices) {
    var blocked = document.querySelectorAll('script[type="text/plain"][data-pg-category]');
    blocked.forEach(function (el) {
      var cat = el.getAttribute("data-pg-category");
      if (!choices[cat]) return;
      var ns = document.createElement("script");
      Array.from(el.attributes).forEach(function (a) {
        if (a.name === "type" || a.name === "data-pg-category") return;
        ns.setAttribute(a.name, a.value);
      });
      ns.type = "text/javascript";
      if (el.src) ns.src = el.src; else ns.text = el.text;
      el.parentNode.insertBefore(ns, el);
      el.parentNode.removeChild(el);
    });
  }

  // ---- Banner DOM ----
  // Config is checked server-side too; re-check here so rows saved before
  // that check cannot inject CSS or a javascript: link into the host page.
  function safeColor(v, fallback) {
    return /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v || "") ? v : fallback;
  }
  function safeUrl(v) {
    return /^https?:\/\/[^\s]+$/i.test(v || "") ? v : null;
  }

  function injectStyles(banner) {
    var style = document.createElement("style");
    style.id = "pg-cookie-style";
    if (CSP_NONCE) style.setAttribute("nonce", CSP_NONCE);
    var bg = safeColor(banner.background_color, "#fff");
    var tx = safeColor(banner.text_color, "#0f172a");
    var pri = safeColor(banner.primary_color, "#1f6feb");
    style.textContent = [
      "#pg-cc-overlay{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:2147483646;display:flex;align-items:flex-end;justify-content:center}",
      "#pg-cc-overlay[data-layout='modal']{align-items:center}",
      "#pg-cc-overlay[data-layout='bar']{align-items:flex-end;background:transparent}",
      "#pg-cc{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;background:" + bg + ";color:" + tx + ";max-width:720px;width:calc(100% - 24px);margin:12px;border-radius:12px;box-shadow:0 14px 60px rgba(0,0,0,.18);padding:20px;font-size:14px;line-height:1.5;z-index:2147483647}",
      "#pg-cc h3{margin:0 0 8px 0;font-size:16px;font-weight:600;color:" + tx + "}",
      "#pg-cc .pg-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}",
      "#pg-cc button{cursor:pointer;border-radius:8px;padding:10px 14px;font-size:14px;border:1px solid #e2e8f0;background:#fff;color:" + tx + "}",
      "#pg-cc button.pg-primary{background:" + pri + ";color:#fff;border-color:" + pri + "}",
      "#pg-cc button.pg-secondary{background:#fff}",
      "#pg-cc .pg-grow{flex:1}",
      "#pg-cc-prefs{margin-top:14px;border-top:1px solid #e2e8f0;padding-top:14px;display:none}",
      "#pg-cc-prefs.open{display:block}",
      "#pg-cc-prefs label{display:flex;align-items:flex-start;gap:10px;padding:8px 0;border-bottom:1px solid #f1f5f9}",
      "#pg-cc-prefs label:last-child{border-bottom:0}",
      "#pg-cc-prefs .pg-cat-label{font-weight:600}",
      "#pg-cc-prefs .pg-cat-desc{font-weight:400;color:#475569;margin-top:4px;font-size:13px}",
      "#pg-cc-fab{position:fixed;bottom:14px;left:14px;width:36px;height:36px;border-radius:50%;background:" + pri + ";color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,.2);z-index:2147483645;cursor:pointer;font-size:18px;border:0;line-height:1}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function buildBanner(config, locale, currentChoices) {
    var b = config.banner || {};
    var overlay = document.createElement("div");
    overlay.id = "pg-cc-overlay";
    overlay.setAttribute("data-layout", b.layout || "modal");

    var card = document.createElement("div");
    card.id = "pg-cc";

    var title = document.createElement("h3");
    title.textContent = pickI18n(b.title_i18n, locale, "Cookie preferences");
    card.appendChild(title);

    var body = document.createElement("p");
    body.textContent = pickI18n(b.body_i18n, locale, "We use cookies to improve your experience.");
    var policyUrl = safeUrl(config.policy_url);
    if (policyUrl) {
      body.appendChild(document.createTextNode(" "));
      var a = document.createElement("a");
      a.href = policyUrl; a.target = "_blank"; a.rel = "noopener";
      a.style.color = safeColor(b.primary_color, "#1f6feb");
      a.textContent = (locale === "vi" ? "Chính sách quyền riêng tư" : "Privacy Policy");
      body.appendChild(a);
    }
    card.appendChild(body);

    // preferences pane
    var prefs = document.createElement("div");
    prefs.id = "pg-cc-prefs";
    config.categories.forEach(function (cat) {
      var label = document.createElement("label");
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.value = cat.code;
      cb.checked = !!currentChoices[cat.code];
      if (cat.is_required) { cb.checked = true; cb.disabled = true; }
      var div = document.createElement("div");
      div.style.flex = "1";
      var nm = document.createElement("div");
      nm.className = "pg-cat-label";
      nm.textContent = pickI18n(cat.label_i18n, locale, cat.code);
      var ds = document.createElement("div");
      ds.className = "pg-cat-desc";
      ds.textContent = pickI18n(cat.description_i18n, locale, "");
      div.appendChild(nm); div.appendChild(ds);
      label.appendChild(cb); label.appendChild(div);
      prefs.appendChild(label);
    });
    card.appendChild(prefs);

    var actions = document.createElement("div");
    actions.className = "pg-actions";

    var btnPrefs = document.createElement("button");
    btnPrefs.className = "pg-secondary pg-grow";
    btnPrefs.textContent = pickI18n(b.btn_prefs_i18n, locale, "Preferences");
    btnPrefs.onclick = function () { prefs.classList.toggle("open"); };
    if (b.show_prefs_btn !== false) actions.appendChild(btnPrefs);

    if (b.show_reject_all !== false) {
      var btnReject = document.createElement("button");
      btnReject.className = "pg-secondary";
      btnReject.textContent = pickI18n(b.btn_reject_i18n, locale, "Reject all");
      btnReject.onclick = function () { window.PrivaguardCookie.rejectAll(); };
      actions.appendChild(btnReject);
    }

    var btnAccept = document.createElement("button");
    btnAccept.className = "pg-primary";
    btnAccept.textContent = pickI18n(b.btn_accept_i18n, locale, "Accept all");
    btnAccept.onclick = function () { window.PrivaguardCookie.acceptAll(); };
    actions.appendChild(btnAccept);

    var btnSave = document.createElement("button");
    btnSave.className = "pg-primary";
    btnSave.style.display = "none";
    btnSave.textContent = pickI18n(b.btn_save_i18n, locale, "Save choices");
    btnSave.onclick = function () {
      var selected = {};
      prefs.querySelectorAll("input[type=checkbox]").forEach(function (cb) {
        selected[cb.value] = cb.checked;
      });
      window.PrivaguardCookie.save(selected, "custom");
    };
    // Show save button when prefs panel is open
    btnPrefs.addEventListener("click", function () {
      btnSave.style.display = prefs.classList.contains("open") ? "" : "none";
    });
    actions.appendChild(btnSave);

    card.appendChild(actions);
    overlay.appendChild(card);

    return overlay;
  }

  function buildFloatingButton(banner) {
    var fab = document.createElement("button");
    fab.id = "pg-cc-fab";
    fab.title = "Cookie preferences";
    fab.textContent = "🍪";
    fab.onclick = function () { window.PrivaguardCookie.show(); };
    return fab;
  }

  // ---- core controller ----
  var state = {
    config: null,
    locale: (navigator.language || "vi").split("-")[0],
    visitorId: getCookie(COOKIE_VID),
    bannerVariantId: null,
    choices: {},
    overlayEl: null,
    fabEl: null,
    listeners: [],
    readyListeners: [],
    gpcSignal: !!(navigator.globalPrivacyControl === true || navigator.doNotTrack === "1"),
    region: REGION_OVERRIDE || null
  };

  function categoriesByCode() {
    var byCode = {};
    if (state.config) state.config.categories.forEach(function (c) { byCode[c.code] = c; });
    return byCode;
  }

  function defaultChoicesFromConfig() {
    var ch = {};
    if (!state.config) return ch;
    state.config.categories.forEach(function (c) {
      ch[c.code] = c.is_required ? true : !!c.default_opt_in;
    });
    return ch;
  }

  function loadCachedChoice() {
    try {
      var raw = getCookie(COOKIE_CHOICE);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) { return null; }
  }

  function persistCachedChoice(choices, version) {
    var scope = (state.config && state.config.share_scope) || "host_only";
    var ttl = (state.config && state.config.consent_ttl_days) || 365;
    setCookie(COOKIE_CHOICE, JSON.stringify({
      choices: choices,
      banner_version: version,
      banner_variant_id: state.bannerVariantId || null,
      ts: Date.now(),
      ttl_days: ttl
    }), ttl, scope);
  }

  function isCachedExpired(cached) {
    if (!cached || !cached.ts || !cached.ttl_days) return false;
    var age = Date.now() - cached.ts;
    return age > cached.ttl_days * 86400000;
  }

  function fireListeners() {
    state.listeners.forEach(function (cb) { try { cb(state.choices); } catch (_) {} });
  }

  function applyChoices(choices) {
    state.choices = choices;
    persistCachedChoice(choices, state.config.banner_version);
    if (state.config.gcm_enabled) gcmUpdate(choices, categoriesByCode());
    activateScripts(choices);
    fireListeners();
  }

  function submit(choices, action) {
    if (!state.visitorId) state.visitorId = uuidv4();
    var scope = (state.config && state.config.share_scope) || "host_only";
    setCookie(COOKIE_VID, state.visitorId, 365, scope);
    var payload = {
      visitor_id: state.visitorId,
      choices: choices,
      action: action,
      locale: state.locale,
      platform: "web"
    };
    if (REGION_OVERRIDE) payload.country_code = REGION_OVERRIDE;
    var url = API + "/" + (action === "withdraw" ? "withdraw" : "consent");
    return fetchJSON(url, { method: "POST", body: JSON.stringify(payload) })
      .then(function (res) {
        if (res && res.visitor_id) {
          state.visitorId = res.visitor_id;
          setCookie(COOKIE_VID, state.visitorId, 365, scope);
        }
        if (res && res.banner_variant_id) state.bannerVariantId = res.banner_variant_id;
        applyChoices(choices);
        hideBanner();
        return res;
      });
  }

  function buildAcceptAll() {
    var ch = {};
    state.config.categories.forEach(function (c) { ch[c.code] = true; });
    return ch;
  }
  function buildRejectAll() {
    var ch = {};
    state.config.categories.forEach(function (c) { ch[c.code] = !!c.is_required; });
    return ch;
  }

  function showBanner() {
    if (!state.config) return;
    if (state.overlayEl) state.overlayEl.remove();
    state.overlayEl = buildBanner(state.config, state.locale, state.choices);
    document.body.appendChild(state.overlayEl);
  }
  function hideBanner() {
    if (state.overlayEl) { state.overlayEl.remove(); state.overlayEl = null; }
  }
  function ensureFab() {
    if (!state.config || !state.config.banner) return;
    if (state.config.banner.show_floating_button === false) return;
    if (state.fabEl) return;
    state.fabEl = buildFloatingButton(state.config.banner);
    document.body.appendChild(state.fabEl);
  }

  // ---- public API ----
  var publicAPI = {
    __loaded: true,
    version: "2.0.0",
    show: function () { showBanner(); },
    hide: function () { hideBanner(); },
    acceptAll: function () { return submit(buildAcceptAll(), "accept_all"); },
    rejectAll: function () { return submit(buildRejectAll(), "reject_all"); },
    save: function (choices, action) {
      state.config.categories.forEach(function (c) { if (c.is_required) choices[c.code] = true; });
      return submit(choices, action || "custom");
    },
    setConsent: function (choices) {
      // Programmatic API for SPA flows — same effect as save() but wraps a partial map
      if (!state.config) return Promise.reject(new Error("config not loaded"));
      var full = {};
      state.config.categories.forEach(function (c) {
        full[c.code] = c.is_required ? true : !!choices[c.code];
      });
      return submit(full, "update");
    },
    withdraw: function () { return submit(buildRejectAll(), "withdraw"); },
    getState: function () {
      return {
        choices: state.choices,
        visitor_id: state.visitorId,
        banner_version: state.config && state.config.banner_version,
        banner_variant_id: state.bannerVariantId,
        gpc_signal: state.gpcSignal,
        region: state.region,
        config_loaded: !!state.config
      };
    },
    isLoaded: function () { return !!state.config; },
    onReady: function (cb) {
      if (state.config) { try { cb(state.config); } catch(_){} }
      else state.readyListeners.push(cb);
    },
    onChange: function (cb) { state.listeners.push(cb); }
  };
  window.PrivaguardCookie = publicAPI;

  // ---- bootstrap ----
  function bootstrap() {
    if (DOMAIN_KEY === undefined) return;
    // Build config URL with optional visitor_id (for stable A/B variant selection)
    // and optional region override.
    var qs = [];
    if (state.visitorId) qs.push("visitor_id=" + encodeURIComponent(state.visitorId));
    if (state.region) qs.push("country=" + encodeURIComponent(state.region));
    var configUrl = API + "/config" + (qs.length ? "?" + qs.join("&") : "");
    fetchJSON(configUrl)
      .then(function (cfg) {
        state.config = cfg;
        state.locale = (navigator.language || cfg.default_locale || "vi").split("-")[0];
        state.bannerVariantId = cfg.banner_variant_id || null;
        if (cfg.gcm_enabled) gcmDefault();
        injectStyles(cfg.banner || {});

        // Notify onReady listeners
        state.readyListeners.forEach(function (cb) { try { cb(cfg); } catch(_){} });
        state.readyListeners = [];

        var cached = loadCachedChoice();
        var staleVariant = cached && cached.banner_version !== cfg.banner_version;
        var expired = isCachedExpired(cached);
        var needsPrompt = !cached || staleVariant || expired;

        // GPC: if domain respects GPC and visitor signals it, auto-record reject
        // on first visit (no banner shown) — already done server-side as well.
        if (needsPrompt && state.gpcSignal && cfg.respect_gpc) {
          var rejectCh = {};
          cfg.categories.forEach(function (c) { rejectCh[c.code] = !!c.is_required; });
          submit(rejectCh, "reject_all").catch(function () { /* ignore */ });
          state.choices = rejectCh;
          ensureFab();
          return;
        }

        // Region rule: opt_out_default → don't prompt, default to all-on with non-required true
        if (needsPrompt && cfg.region_default_action === "opt_out_default") {
          var optOutCh = {};
          cfg.categories.forEach(function (c) { optOutCh[c.code] = c.is_required ? true : true; });
          // Persist locally without recording on server (no user action yet)
          state.choices = optOutCh;
          persistCachedChoice(optOutCh, cfg.banner_version);
          if (cfg.gcm_enabled) gcmUpdate(optOutCh, categoriesByCode());
          activateScripts(optOutCh);
          ensureFab();
          return;
        }

        if (cached && !needsPrompt) {
          applyChoices(cached.choices);
        } else {
          state.choices = defaultChoicesFromConfig();
          showBanner();
        }
        ensureFab();
      })
      .catch(function (e) {
        console.warn("[PrivaguardCookie] config load failed:", e);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})();
