(function () {
  "use strict";

  var DEMO_NOTE = "This checkout is a local demo. Stripe is not connected, and no payment is taken.";
  var LOCAL_ONLY = "Ordering and signup are only available in the local demo for now.";
  var FALLBACK_PRICES = "Prices shown are the proposed suggested retail.";
  var NOT_CONFIRMED = "The order status could not be confirmed, so this page is not treating the return link as a completed checkout.";

  var FALLBACK = {
    currency: "eur",
    flavours: [
      { id: "clear-skies", name: "Clear Skies", profile: "sparkling citrus", description: "Sparkling citrus. Bright, the optimistic default." },
      { id: "low-static", name: "Low Static", profile: "sparkling cucumber and mint", description: "Sparkling cucumber and mint. The quiet one." },
      { id: "pleasant-forecast", name: "Pleasant Forecast", profile: "sparkling stone fruit", description: "Sparkling stone fruit. Soft, a little sweet, announced as good news." }
    ],
    packs: [
      { id: "single", priceCents: 280, priceFormatted: "€2.80" },
      { id: "four-pack", priceCents: 1000, priceFormatted: "€10.00" },
      { id: "twelve-pack", priceCents: 2700, priceFormatted: "€27.00" }
    ]
  };

  var payments = { mode: "", stripeConnected: null };
var markHealthReady = function () {};
var healthReady = new Promise(function (resolve) { markHealthReady = resolve; });

  function cfg() {
    return window.HALCYON_API || {};
  }

  function baseUrl() {
    var raw = cfg().baseUrl;
    if (typeof raw !== "string") return "";
    return raw.trim().replace(/\/+$/, "");
  }

  function apiPath(key, fallback) {
    var value = cfg()[key];
    if (typeof value !== "string" || !value.trim()) return fallback;
    var path = value.trim();
    return path.charAt(0) === "/" ? path : "/" + path;
  }

  function endpoint(key, fallback) {
    var base = baseUrl();
    if (!base) return "";
    return base + apiPath(key, fallback);
  }

  function isLocalHost(hostname) {
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1" || hostname === "[::1]";
  }

  function isLocalBase() {
    try {
      return isLocalHost(new URL(baseUrl()).hostname);
    } catch (error) {
      return false;
    }
  }

  function localApiBlocked() {
    var base = baseUrl();
    if (!base || location.protocol !== "https:") return false;
    try {
      var url = new URL(base);
      return url.protocol === "http:" && isLocalHost(url.hostname);
    } catch (error) {
      return false;
    }
  }

  function unreachableCopy() {
    if (location.protocol === "https:" || localApiBlocked() || isLocalBase()) return LOCAL_ONLY;
    return "The request failed. Nothing was changed.";
  }

  function withTimeout(ms) {
    if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
      return AbortSignal.timeout(ms);
    }
    var controller = new AbortController();
    setTimeout(function () { controller.abort(); }, ms);
    return controller.signal;
  }

  function request(url, options) {
    var opts = {
      method: (options && options.method) || "GET",
      headers: { Accept: "application/json" },
      signal: withTimeout(8000)
    };
    if (options && options.body) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = options.body;
    }
    return fetch(url, opts).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        return { ok: res.ok, status: res.status, data: data, network: false };
      });
    }).catch(function () {
      return { ok: false, status: 0, data: null, network: true };
    });
  }

  function clip(value, max) {
    if (typeof value !== "string" || !value) return "";
    return value.length > max ? value.slice(0, max) : value;
  }

  function errorMessage(data, fallback) {
    var message = data && data.error && typeof data.error.message === "string" ? data.error.message : "";
    return clip(message, 400) || fallback;
  }

  function formatMoney(cents, currency) {
    var amount = (Number(cents) / 100).toFixed(2);
    if (!currency || String(currency).toLowerCase() === "eur") return "€" + amount;
    return amount + " " + currency;
  }

  function packPrice(pack, currency) {
    if (!pack) return "";
    if (typeof pack.priceFormatted === "string" && pack.priceFormatted) return pack.priceFormatted;
    if (typeof pack.priceCents === "number") return formatMoney(pack.priceCents, currency);
    return "";
  }

  function sentence(value) {
    var text = typeof value === "string" ? value.trim() : "";
    if (!text) return "";
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function blurbFrom(flavour) {
    var description = typeof flavour.description === "string" ? flavour.description.trim() : "";
    var profile = typeof flavour.profile === "string" ? flavour.profile.trim() : "";
    if (profile && description.toLowerCase().indexOf(profile.toLowerCase()) === 0) {
      return description.slice(profile.length).replace(/^[.\s]+/, "");
    }
    var split = description.indexOf(". ");
    if (split !== -1) return description.slice(split + 2);
    return description;
  }

  function setNote(el, message) {
    if (!el) return;
    if (!message) {
      el.textContent = "";
      el.hidden = true;
      return;
    }
    el.textContent = message;
    el.hidden = false;
  }

  function clearChildren(el) {
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  function safeHttpUrl(value) {
    if (typeof value !== "string" || !value) return "";
    try {
      var url = new URL(value);
      if (url.protocol === "https:" || url.protocol === "http:") return url.href;
    } catch (error) {
      return "";
    }
    return "";
  }

  function returnUrl(flag) {
    var url = new URL(location.href);
    url.search = "";
    url.hash = "";
    return url.origin + url.pathname + "?checkout=" + flag + "&order_id={ORDER_ID}";
  }

  function fillSelect(select, flavours) {
    var current = select.value;
    clearChildren(select);
    flavours.forEach(function (flavour) {
      var option = document.createElement("option");
      option.value = flavour.id;
      option.textContent = flavour.name;
      select.appendChild(option);
    });
    if (current) select.value = current;
  }

  function renderMix(form, flavours) {
    var rows = form.querySelector("[data-mix-rows]");
    if (!rows) return;
    clearChildren(rows);
    flavours.forEach(function (flavour) {
      var label = document.createElement("label");
      var name = document.createElement("span");
      name.textContent = flavour.name;
      var input = document.createElement("input");
      input.type = "number";
      input.min = "0";
      input.max = "12";
      input.step = "1";
      input.value = "0";
      input.inputMode = "numeric";
      input.autocomplete = "off";
      input.setAttribute("data-cans", flavour.id);
      label.appendChild(name);
      label.appendChild(input);
      rows.appendChild(label);
    });
    updateMixTotal(form);
  }

  function applyFlavours(flavours) {
    if (!Array.isArray(flavours) || !flavours.length) return;
    flavours.forEach(function (flavour) {
      if (!flavour || typeof flavour.id !== "string" || !/^[a-z0-9-]+$/.test(flavour.id)) return;
      var row = document.querySelector('[data-flavour="' + flavour.id + '"]');
      if (!row) return;
      var name = row.querySelector("[data-name]");
      var profile = row.querySelector("[data-profile]");
      var blurb = row.querySelector("[data-blurb]");
      if (name && flavour.name) name.textContent = flavour.name;
      if (profile && flavour.profile) profile.textContent = sentence(flavour.profile);
      if (blurb) {
        var text = blurbFrom(flavour);
        if (text) blurb.textContent = text;
      }
    });
    document.querySelectorAll('select[name="flavourId"]').forEach(function (select) {
      fillSelect(select, flavours);
    });
    var twelve = document.querySelector('[data-pack-form="twelve-pack"]');
    if (twelve) renderMix(twelve, flavours);
  }

  function applyCatalogue(data) {
    if (!data || !Array.isArray(data.packs)) return false;
    var byId = {};
    data.packs.forEach(function (pack) {
      if (pack && typeof pack.id === "string") byId[pack.id] = pack;
    });
    ["single", "four-pack", "twelve-pack"].forEach(function (id) {
      var formatted = packPrice(byId[id], data.currency);
      var el = document.querySelector('[data-price="' + id + '"]');
      if (el && formatted) el.textContent = formatted;
    });
    var single = packPrice(byId.single, data.currency);
    var four = packPrice(byId["four-pack"], data.currency);
    var twelve = packPrice(byId["twelve-pack"], data.currency);
    var hero = document.getElementById("hero-price");
    if (hero && single) hero.textContent = "From " + single + " suggested retail";
    var faq = document.getElementById("faq-prices");
    if (faq && single && four && twelve) {
      faq.textContent = "Suggested retail. A single 330 ml can is " + single + ". A 4-pack is " + four + ". A 12-pack is " + twelve + ".";
    }
    if (Array.isArray(data.flavours)) applyFlavours(data.flavours);
    return Boolean(single && four && twelve);
  }

  function demoFromHealth() {
    return payments.mode === "local-test" || payments.stripeConnected !== true;
  }

  function noPaymentTaken(order) {
    if (order && order.mode === "local-test") return true;
    if (order && order.stripeConnected === false) return true;
    if (payments.mode === "local-test") return true;
    if (payments.stripeConnected === false) return true;
    return false;
  }

  function bindFaq() {
    document.querySelectorAll(".faq button").forEach(function (button) {
      button.addEventListener("click", function () {
        var open = button.getAttribute("aria-expanded") === "true";
        var panel = document.getElementById(button.getAttribute("aria-controls"));
        button.setAttribute("aria-expanded", open ? "false" : "true");
        if (panel) panel.hidden = open;
        var icon = button.querySelector("[data-icon]");
        if (icon) icon.textContent = open ? "+" : "\u2013";
      });
    });
  }

  function syncMode(form) {
    var mix = form.querySelector('input[value="mix"]');
    var mixed = Boolean(mix && mix.checked);
    var singleFields = form.querySelector("[data-single-fields]");
    var mixFields = form.querySelector("[data-mix-fields]");
    if (singleFields) singleFields.hidden = mixed;
    if (mixFields) mixFields.hidden = !mixed;
  }

  function wholeNumber(value) {
    var text = String(value == null ? "" : value).trim();
    if (!/^\d+(\.0+)?$/.test(text)) return NaN;
    return Number(text);
  }

  function mixState(form) {
    var entries = [];
    var total = 0;
    form.querySelectorAll("[data-cans]").forEach(function (input) {
      var cans = wholeNumber(input.value);
      if (!Number.isInteger(cans) || cans <= 0) return;
      total += cans;
      entries.push({ flavourId: input.getAttribute("data-cans"), cans: cans });
    });
    return { entries: entries, total: total };
  }

  function updateMixTotal(form) {
    var el = form.querySelector("[data-mix-total]");
    if (!el) return;
    var state = mixState(form);
    if (state.total === 12 && state.entries.length >= 2) {
      el.textContent = "12 of 12 cans.";
      return;
    }
    if (state.total === 12) {
      el.textContent = "12 of 12 cans. A mix needs at least two flavours. One flavour is the other choice.";
      return;
    }
    el.textContent = state.total + " of 12 cans.";
  }

  function itemFromForm(form) {
    var packId = form.getAttribute("data-pack-form");
    if (packId === "twelve-pack") {
      var mixInput = form.querySelector('input[value="mix"]');
      if (mixInput && mixInput.checked) {
        var state = mixState(form);
        if (state.entries.length < 2 || state.total !== 12) {
          return { error: "A mix needs at least two flavours, and the cans must add up to 12. Nothing was ordered." };
        }
        var over = state.entries.some(function (entry) { return entry.cans > 12; });
        if (over) return { error: "Each flavour in a mix is 1 to 12 cans. Nothing was ordered." };
        return { item: { packId: packId, mix: state.entries } };
      }
    }
    var select = form.querySelector('[name="flavourId"]');
    var flavourId = select ? select.value : "";
    if (!flavourId) return { error: "Choose a flavour. Nothing was ordered." };
    return { item: { packId: packId, flavourId: flavourId } };
  }

  function setStatus(form, message) {
    var status = form.querySelector(".form-status");
    if (status) status.textContent = message || "";
  }

  function bindPackForm(form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      submitPack(form);
    });
    form.addEventListener("change", function (event) {
      if (event.target && event.target.name === "mode") syncMode(form);
    });
    form.addEventListener("input", function (event) {
      if (event.target && event.target.hasAttribute("data-cans")) updateMixTotal(form);
    });
    form.addEventListener("wheel", function (event) {
      if (event.target && event.target.hasAttribute("data-cans") && document.activeElement === event.target) {
        event.target.blur();
      }
    }, { passive: true });
    if (form.getAttribute("data-pack-form") === "twelve-pack") {
      syncMode(form);
      updateMixTotal(form);
    }
  }

  function submitPack(form) {
    var button = form.querySelector("button[type='submit']");
    setStatus(form, "");
    if (!baseUrl()) {
      var packs = document.getElementById("where-to-buy");
      if (packs) packs.scrollIntoView({ behavior: prefersReduced() ? "auto" : "smooth", block: "start" });
      setStatus(form, "Ordering is not connected on this page. Nothing was ordered.");
      return;
    }
    if (localApiBlocked()) {
      setStatus(form, LOCAL_ONLY + " Nothing was ordered.");
      return;
    }
    var built = itemFromForm(form);
    if (built.error) {
      setStatus(form, built.error);
      return;
    }
    var payload = {
      items: [built.item],
      successUrl: returnUrl("success"),
      cancelUrl: returnUrl("cancelled")
    };
    if (button) button.disabled = true;
    form.setAttribute("aria-busy", "true");
    var redirected = false;
    request(endpoint("checkoutPath", "/api/checkout"), {
      method: "POST",
      body: JSON.stringify(payload)
    }).then(function (res) {
      if (res.network) {
        setStatus(form, unreachableCopy() + " Nothing was ordered.");
        return;
      }
      if (!res.ok || !res.data) {
        setStatus(form, errorMessage(res.data, "The order could not be placed. Nothing was ordered."));
        return;
      }
      var destination = safeHttpUrl(res.data.checkoutUrl);
      if (!destination) {
        setStatus(form, "Checkout did not return a page to open. Nothing was ordered.");
        return;
      }
      if (res.data.mode) payments.mode = res.data.mode;
      redirected = true;
      window.location.assign(destination);
    }).finally(function () {
      if (redirected) return;
      form.removeAttribute("aria-busy");
      if (button) button.disabled = false;
    });
  }

  function bindNewsletter() {
    var form = document.getElementById("newsletter");
    if (!form) return;
    var input = form.querySelector('input[type="email"]');
    var status = document.getElementById("newsletter-status");
    var button = form.querySelector("button[type='submit']");
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var email = input ? input.value.trim() : "";
      if (status) status.textContent = "";
      if (!email) {
        if (status) status.textContent = "Enter an email address. Nothing was added to the list.";
        return;
      }
      if (!baseUrl()) {
        if (status) status.textContent = "Signup is not connected on this page. Nothing was added to the list.";
        return;
      }
      if (localApiBlocked()) {
        if (status) status.textContent = LOCAL_ONLY + " Nothing was added to the list.";
        return;
      }
      if (button) button.disabled = true;
      request(endpoint("newsletterPath", "/api/newsletter"), {
        method: "POST",
        body: JSON.stringify({ email: email })
      }).then(function (res) {
        if (!status) return;
        if (res.network) {
          status.textContent = unreachableCopy() + " Nothing was added to the list.";
          return;
        }
        if (res.ok && res.data && res.data.ok === true) {
          status.textContent = clip(res.data.message, 400) || "You are on the list.";
          return;
        }
        status.textContent = errorMessage(res.data, "Signup did not go through. Nothing was added to the list.");
      }).finally(function () {
        if (button) button.disabled = false;
      });
    });
  }

  function prefersReduced() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function statusCopy(order) {
    var status = typeof order.status === "string" ? order.status : "";
    var known = { pending: true, paid: true, cancelled: true, expired: true };
    if (!known[status]) {
      return "The recorded status is not one this page confirms, so the return link is not treated as a completed checkout.";
    }
    var line;
    if (status === "paid" && !noPaymentTaken(order) && order.mode === "stripe-test") {
      line = "The checkout status is paid. Stripe test mode. No live charge was made.";
    } else if (status === "paid" && !noPaymentTaken(order)) {
      line = "The checkout status is paid.";
    } else if (status === "paid") {
      line = "The demo recorded this checkout as paid.";
    } else if (status === "pending") {
      line = "The order is still pending. The return link alone is not treated as confirmation.";
    } else if (status === "cancelled") {
      line = "The checkout was cancelled.";
    } else {
      line = "The checkout expired.";
    }
    if (noPaymentTaken(order)) line += " This is a local demo checkout. No payment was taken.";
    else if (status !== "paid") line += " No payment was taken.";
    if (typeof order.amountCents === "number") {
      line += " Recorded total " + formatMoney(order.amountCents, order.currency) + ".";
    }
    if (typeof order.orderId === "string" && order.orderId) {
      line += " Reference " + order.orderId + ".";
    }
    return line;
  }

  function renderItems(order) {
    var list = document.getElementById("checkout-return-items");
    if (!list) return;
    clearChildren(list);
    if (!order || !Array.isArray(order.items)) return;
    order.items.forEach(function (item) {
      if (!item || typeof item !== "object") return;
      var li = document.createElement("li");
      var label = typeof item.description === "string" && item.description
        ? item.description
        : (item.packName || item.packId || "Pack");
      if (typeof item.quantity === "number" && item.quantity > 1) label += " x " + item.quantity;
      li.textContent = label;
      list.appendChild(li);
    });
  }

  function fetchOrder(orderId) {
    return request(baseUrl() + apiPath("checkoutPath", "/api/checkout") + "/" + encodeURIComponent(orderId));
  }

  function showReturn(message) {
    var panel = document.getElementById("checkout-return");
    var text = document.getElementById("checkout-return-text");
    if (!panel || !text) return;
    panel.hidden = false;
    text.textContent = message;
    if (document.activeElement !== panel) panel.focus();
  }

  function readReturn() {
    var params = new URLSearchParams(location.search);
    var flag = params.get("checkout");
    if (flag !== "success" && flag !== "cancelled") return;
    var orderId = params.get("order_id") || "";
    showReturn("Checking the order status.");
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,80}$/.test(orderId)) {
      showReturn("No confirmed order id came back. " + NOT_CONFIRMED);
      return;
    }
    healthReady.then(function () {
      if (!baseUrl() || localApiBlocked()) {
        showReturn(NOT_CONFIRMED);
        return null;
      }
      return fetchOrder(orderId);
    }).then(function (first) {
      if (!first) return null;
      var result = first;
      var pending = result.ok && result.data && result.data.status === "pending";
      var next = pending ? wait(1000).then(function () { return fetchOrder(orderId); }) : Promise.resolve(result);
      return next.then(function (second) {
        result = second;
        pending = result.ok && result.data && result.data.status === "pending";
        return pending ? wait(2000).then(function () { return fetchOrder(orderId); }) : result;
      });
    }).then(function (result) {
      if (!result || result.network || !result.ok || !result.data || typeof result.data.status !== "string") {
        showReturn(NOT_CONFIRMED);
        return;
      }
      renderItems(result.data);
      showReturn(statusCopy(result.data));
    }).catch(function () {
      showReturn(NOT_CONFIRMED);
    });
  }

  function initCommerce() {
    var note = document.getElementById("commerce-note");
    document.querySelectorAll("[data-pack-form]").forEach(bindPackForm);
    bindNewsletter();
    if (!baseUrl()) {
      setNote(note, "Ordering is not connected on this page. " + FALLBACK_PRICES);
      markHealthReady();
      return;
    }
    if (localApiBlocked()) {
      setNote(note, FALLBACK_PRICES + " " + LOCAL_ONLY);
      markHealthReady();
      return;
    }
    Promise.all([
      request(endpoint("healthPath", "/api/health")),
      request(endpoint("cataloguePath", "/api/catalogue"))
    ]).then(function (results) {
      var health = results[0];
      var catalogue = results[1];
      var healthOk = health && health.ok && health.data && health.data.payments;
      if (healthOk) payments = health.data.payments;
      var catalogueOk = catalogue && catalogue.ok && applyCatalogue(catalogue.data);
      var offline = (!health || health.network) && (!catalogue || catalogue.network);
      if (offline || localApiBlocked()) {
        setNote(note, FALLBACK_PRICES + " " + LOCAL_ONLY);
        return;
      }
      if (!catalogueOk) {
        var extra = healthOk && demoFromHealth() ? " " + DEMO_NOTE : "";
        setNote(note, "The catalogue could not be reached. " + FALLBACK_PRICES + extra);
        return;
      }
      if (!healthOk || demoFromHealth()) {
        setNote(note, DEMO_NOTE);
        return;
      }
      if (payments.mode === "stripe-test") {
        setNote(note, "Checkout uses Stripe test mode. No live payment is taken.");
        return;
      }
      setNote(note, "");
    }).finally(markHealthReady);
  }

  bindFaq();
  if (document.getElementById("where-to-buy")) {
    initCommerce();
    readReturn();
  } else {
    markHealthReady();
  }
})();
