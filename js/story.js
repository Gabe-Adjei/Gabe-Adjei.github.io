// Project stories open as a layer over the home page instead of a new page load, so the music keeps playing.
// The address bar shows ?p=<project>; opening that address (a refresh or a shared link) goes to the full page.
(() => {
  const root = document.documentElement;
  const isStory = (u) => u.origin === location.origin && /\/projects\/[\w-]+\.html$/.test(u.pathname);
  const isHome = (u) => u.origin === location.origin && /\/(index\.html)?$/.test(u.pathname);
  const homePath = location.pathname;

  // a shared ?p= link: go to the real page
  const p0 = new URLSearchParams(location.search).get("p");
  if (p0 && /^[\w-]+$/.test(p0)) { location.replace(`projects/${p0}.html`); return; }
  if (!window.fetch || !window.DOMParser) return;

  const layer = document.createElement("div");
  layer.className = "story-layer";
  layer.setAttribute("role", "dialog"); layer.setAttribute("aria-modal", "true");
  layer.hidden = true;
  document.body.appendChild(layer);

  const homeTitle = document.title;
  let current = null, opener = null, token = 0, homeY = 0;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  // stories load ahead of time (and their first pictures), so opening one never waits on the network
  const cache = new Map();
  const get = (path) => {
    if (!cache.has(path)) cache.set(path, fetch(path).then((r) => { if (!r.ok) throw 0; return r.text(); })
      .then((html) => {
        new DOMParser().parseFromString(html, "text/html").querySelectorAll("main img").forEach((im, i) => {
          if (i < 2) { const v = im.getAttribute("src"); if (v) new Image().src = new URL(v, location.origin + path).href; }
        });
        return html;
      })
      .catch((e) => { cache.delete(path); throw e; }));
    return cache.get(path);
  };
  const prefetchAll = () => document.querySelectorAll(".drop a.story-link").forEach((a) => {
    const u = new URL(a.href, location.href); if (isStory(u)) get(u.pathname).catch(() => {});
  });
  (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(prefetchAll);
  document.addEventListener("pointerover", (e) => {
    const a = e.target.closest?.(".drop a.story-link, .drop"); const l = a && (a.matches("a") ? a : a.querySelector("a.story-link"));
    if (l) { const u = new URL(l.href, location.href); if (isStory(u)) get(u.pathname).catch(() => {}); }
  }, { passive: true });

  // the card a story grows out of (and shrinks back into)
  const cardFor = (path) => {
    const slug = (path.match(/([\w-]+)\.html$/) || [])[1];
    const a = slug && [...document.querySelectorAll(".drop a.story-link")].find((l) => l.getAttribute("href").endsWith(`${slug}.html`));
    return a ? a.closest(".drop") : null;
  };
  const onScreen = (r) => r.width > 40 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  const insetOf = (r) => `inset(${Math.max(0, r.top)}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${Math.max(0, r.left)}px round 14px)`;
  const EASE = "cubic-bezier(.45,.05,.25,1)";
  const clearInline = () => { layer.style.transition = layer.style.clipPath = layer.style.opacity = layer.style.transform = ""; };

  const open = async (url, push, from) => {
    const t = ++token;
    let html;
    try { html = await get(url.pathname); }
    catch (e) { location.href = url.href; return; }          // couldn't load it here: just go to the page
    if (t !== token) return;
    const doc = new DOMParser().parseFromString(html, "text/html");
    // links and pictures in the story are written relative to its own address: make them absolute
    doc.querySelectorAll("[href], [src]").forEach((el) => ["href", "src"].forEach((a) => {
      const v = el.getAttribute(a);
      if (v && !/^(https?:|mailto:|tel:|data:)/.test(v)) el.setAttribute(a, new URL(v, url).href);
    }));
    doc.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));   // the home page uses the same ids
    layer.replaceChildren(...["header", "main", "footer"].map((s) => doc.querySelector(s)).filter(Boolean));
    layer.setAttribute("aria-label", doc.title);
    document.title = doc.title;
    current = url.pathname;
    if (push) history.pushState({ story: url.pathname, depth: ((history.state && history.state.depth) || 0) + 1 }, "", `${homePath}?p=${url.pathname.match(/([\w-]+)\.html$/)[1]}`);
    if (layer.hidden || !root.classList.contains("story-open")) { opener = document.activeElement; homeY = scrollY; }
    const fresh = layer.hidden || !root.classList.contains("story-open");
    const r = from && from.getBoundingClientRect();
    if (fresh && r && onScreen(r) && !calm.matches) {
      // grow out of the card: start clipped to the card's box, then open up to the full screen
      layer.style.transition = "none"; layer.style.clipPath = insetOf(r); layer.style.opacity = "1"; layer.style.transform = "none";
      layer.hidden = false; root.classList.add("story-open"); layer.offsetWidth;
      layer.style.transition = `clip-path .75s ${EASE}`;
      layer.style.clipPath = "inset(0px 0px 0px 0px round 0px)";
      [...layer.children].forEach((c) => c.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 520, delay: 140, easing: "ease-out", fill: "backwards" }));
      setTimeout(() => { if (current === url.pathname) clearInline(); }, 820);
    } else {
      if (layer.hidden) { layer.hidden = false; layer.offsetWidth; }
      if (!fresh && !calm.matches) [...layer.children].forEach((c) => c.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" }));
    }
    root.classList.add("story-open");
    layer.scrollTop = 0;
    syncTheme();
    window.checkLive?.(layer);
    document.dispatchEvent(new CustomEvent("story:open"));
    layer.querySelector("h1")?.setAttribute("tabindex", "-1");
    layer.querySelector("h1")?.focus({ preventScroll: true });
  };

  const close = (fromHistory) => {
    if (!current) return;
    const was = current;
    token++; current = null;
    scrollTo({ top: homeY, behavior: "instant" });    // back to the same spot on the home page
    const card = cardFor(was), r = card && card.getBoundingClientRect();
    let wait = 300;
    if (r && onScreen(r) && !calm.matches) {
      // shrink back into the card it came from
      layer.style.transition = "none"; layer.style.clipPath = "inset(0px 0px 0px 0px round 0px)"; layer.style.opacity = "1"; layer.style.transform = "none";
      root.classList.remove("story-open"); layer.offsetWidth;
      layer.style.transition = `clip-path .6s ${EASE}, opacity .2s ease .45s`;
      layer.style.clipPath = insetOf(r); layer.style.opacity = "0";
      [...layer.children].forEach((c) => c.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: "ease-in", fill: "forwards" }));
      wait = 700;
    } else root.classList.remove("story-open");
    document.title = homeTitle;
    document.dispatchEvent(new CustomEvent("story:close"));
    setTimeout(() => { if (!current) { layer.hidden = true; layer.replaceChildren(); clearInline(); } }, wait);
    opener?.focus?.({ preventScroll: true });
    if (fromHistory) requestAnimationFrame(() => scrollTo({ top: homeY, behavior: "instant" }));   // the browser's own scroll restore can land elsewhere
    if (!fromHistory) history.go(-((history.state && history.state.depth) || 1));   // back past every story opened
  };

  // the layer's light/dark switch drives the home page's one
  const homeToggle = () => [...document.querySelectorAll(".theme-toggle")].find((b) => !layer.contains(b));
  const syncTheme = () => {
    const h = homeToggle(), b = layer.querySelector(".theme-toggle");
    if (!h || !b) return;
    b.setAttribute("aria-label", h.getAttribute("aria-label") || "");
    const hl = h.querySelector(".theme-label"), bl = b.querySelector(".theme-label");
    if (hl && bl) bl.textContent = hl.textContent;
  };

  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const inLayer = layer.contains(e.target);
    if (inLayer && e.target.closest(".theme-toggle")) { homeToggle()?.click(); syncTheme(); return; }
    const a = e.target.closest("a[href]");
    if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download") || a.hasAttribute("data-resume")) return;
    const u = new URL(a.href, location.href);
    if (isStory(u)) {
      if (inLayer && u.pathname === current) { e.preventDefault(); layer.scrollTo({ top: 0, behavior: "smooth" }); return; }   // "Back to top"
      e.preventDefault(); open(u, true, inLayer ? null : (a.closest(".drop") || null)); return;
    }
    if (inLayer && isHome(u)) {                       // "← All projects" / the logo
      e.preventDefault(); close(false);
      if (!u.hash) setTimeout(() => scrollTo({ top: 0 }), 0);
    }
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && current && !document.querySelector("dialog[open]")) close(false); });
  addEventListener("popstate", (e) => {
    const s = e.state && e.state.story;
    if (s) open(new URL(s, location.href), false); else close(true);
  });
})();
