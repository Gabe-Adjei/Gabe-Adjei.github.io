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

  const open = async (url, push) => {
    const t = ++token;
    let html;
    try { const r = await fetch(url.pathname); if (!r.ok) throw 0; html = await r.text(); }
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
    if (layer.hidden) { layer.hidden = false; layer.offsetWidth; }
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
    token++; current = null;
    root.classList.remove("story-open");
    scrollTo(0, homeY);                                // back to the same spot on the home page
    document.title = homeTitle;
    document.dispatchEvent(new CustomEvent("story:close"));
    setTimeout(() => { if (!current) { layer.hidden = true; layer.replaceChildren(); } }, 300);
    opener?.focus?.({ preventScroll: true });
    if (fromHistory) requestAnimationFrame(() => scrollTo(0, homeY));   // the browser's own scroll restore can land elsewhere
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
      e.preventDefault(); open(u, true); return;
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
