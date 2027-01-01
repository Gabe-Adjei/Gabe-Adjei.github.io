// Shared by every page (home and projects/*.html):
//   Footer year · Back-to-top link · Light/dark switch · Live-demo checks · Demo-server wake-up · Resume viewer · Corner buttons tuck away
//   · Scrolling top menu edge fades

// Footer year: any .js-year shows the current year, so the © line never goes stale.
document.querySelectorAll(".js-year").forEach(el => { el.textContent = new Date().getFullYear(); });

// Back to top: the footer link scrolls up smoothly and keeps the address clean.
document.querySelectorAll(".totop-link").forEach(a => a.addEventListener("click", e => {
  e.preventDefault();
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({top: 0, behavior: still ? "auto" : "smooth"});
  history.replaceState(null, "", location.pathname + location.search);
}));

// Light / dark switch. First visit follows the device; a tap is remembered.
(() => {
  const btn = document.querySelector(".theme-toggle");
  if (!btn) return;
  const root = document.documentElement;
  const media = matchMedia("(prefers-color-scheme: dark)");
  const current = () => root.dataset.theme || (media.matches ? "dark" : "light");
  const paint = () => {
    const light = current() === "light";
    root.classList.toggle("is-light", light);
    btn.setAttribute("aria-label", light ? "Switch to dark mode" : "Switch to light mode");
    btn.querySelector(".theme-label").textContent = light ? "Dark" : "Light";
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute("content", light ? "#eeede8" : "#0f0f0e"));
  };
  btn.addEventListener("click", () => {
    const next = current() === "light" ? "dark" : "light";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
    paint();
  });
  media.addEventListener("change", paint);
  paint();
})();

// Live demos: check each one is actually up. If it isn't, swap the link for "Demo offline"
// so nobody lands on a broken page. A link stays as it is while the check runs.
(window.checkLive = (root = document) => {
  const links = [...root.querySelectorAll("[data-live]")];
  const badges = [...root.querySelectorAll("[data-live-status]")];
  const urls = [...new Set([...links.map(a => a.dataset.live), ...badges.map(b => b.dataset.liveStatus)])];
  if (!urls.length || !window.fetch) return;
  const check = async url => {
    const key = "live:" + url;
    try { const seen = sessionStorage.getItem(key); if (seen) return seen === "up"; } catch (e) {}
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    let up = false;
    try { up = (await fetch(url, { cache: "no-store", signal: ctrl.signal })).ok; } catch (e) { up = false; }
    clearTimeout(timer);
    try { sessionStorage.setItem(key, up ? "up" : "down"); } catch (e) {}
    return up;
  };
  urls.forEach(async url => {
    if (await check(url)) return;
    links.filter(a => a.dataset.live === url).forEach(a => {
      const off = document.createElement("span");
      off.className = "demo-off";
      off.textContent = "Demo offline";
      off.title = "The live demo is down right now";
      a.replaceWith(off);
    });
    badges.filter(b => b.dataset.liveStatus === url).forEach(b => { b.textContent = "Offline"; b.classList.remove("new"); b.classList.add("is-off"); });
  });
});
window.checkLive();

// Wake sleeping demo servers: a [data-wake] URL (e.g. TicketSafe's API on Render's free plan, which naps
// after 15 idle minutes) gets one quiet request when the page loads, so it's awake by the time someone
// clicks "Try it". Once per tab; the answer is ignored.
document.querySelectorAll("[data-wake]").forEach(el => {
  const url = el.dataset.wake, key = "woke:" + url;
  try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch (e) {}
  if (window.fetch) fetch(url, { mode: "no-cors", cache: "no-store" }).catch(() => {});
});

// Resume: the floating button (and any [data-resume] link) opens the resume on the page, with a download button
(() => {
  const base = document.currentScript ? document.currentScript.src : location.href;
  const pdf = new URL("../resume.pdf", base).href, img = new URL("../images/resume.png", base).href;
  const dl = 'download="Gabriel-Adjei-Resume.pdf"';
  const icon = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // floating button, always there: opens the viewer
  const fab = document.createElement("a");
  fab.className = "resume-fab"; fab.href = pdf; fab.dataset.resume = ""; fab.dataset.umamiEvent = "Resume"; fab.dataset.umamiEventFrom = "corner button"; fab.setAttribute("aria-label", "View resume");
  fab.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>Resume';
  document.body.appendChild(fab);

  const d = document.createElement("dialog");
  d.className = "resume-view"; d.setAttribute("aria-label", "Resume");
  d.innerHTML = `<div class="rv-bar">
      <span class="mono">Resume</span>
      <a class="rv-btn primary" href="${pdf}" ${dl} data-umami-event="Resume download" data-umami-event-from="viewer">${icon}Download PDF</a>
      <a class="rv-btn" href="${pdf}" target="_blank" rel="noopener">Open ↗</a>
      <button class="rv-close" type="button" aria-label="Close">✕</button>
    </div>
    <div class="rv-page"><img alt="Gabriel Adjei's resume" width="1530" height="1980" loading="lazy" src="${img}"></div>`;
  document.body.appendChild(d);
  const close = () => d.close();
  d.querySelector(".rv-close").addEventListener("click", close);
  d.addEventListener("click", e => { if (e.target === d) close(); });      // click outside the page
  d.addEventListener("close", () => document.documentElement.classList.remove("rv-open"));

  document.addEventListener("click", e => {
    const a = e.target.closest("[data-resume]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || typeof d.showModal !== "function") return;   // new-tab clicks still open the PDF
    e.preventDefault();
    document.documentElement.classList.add("rv-open");
    d.showModal(); d.querySelector(".rv-page").scrollTop = 0;
  });
})();

// Corner buttons (phones/tablets): hide while scrolling down or while the hero's own buttons are on screen; scrolling up brings them back
(() => {
  const root = document.documentElement, mq = matchMedia("(max-width: 1099px)");
  let lastY = scrollY, down = false, heroOn = false;
  const set = () => root.classList.toggle("fab-away", mq.matches && (down || heroOn));
  addEventListener("scroll", () => {
    const y = scrollY, dy = y - lastY;
    if (Math.abs(dy) < 8) return;                     // ignore tiny jitters
    down = dy > 0 && y > 40; lastY = y; set();
  }, { passive: true });
  const acts = document.querySelector(".hero .actions");
  if (acts && "IntersectionObserver" in window) new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; set(); }).observe(acts);
  mq.addEventListener?.("change", set);
})();

// Scrolling top menu (phones/tablets): mark which edges have more items so they can fade
(() => {
  const nav = document.getElementById("nav");
  if (!nav) return;
  const set = () => {
    const more = nav.scrollWidth > nav.clientWidth + 2;
    nav.classList.toggle("fade-l", more && nav.scrollLeft > 2);
    nav.classList.toggle("fade-r", more && nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 2);
  };
  nav.addEventListener("scroll", set, { passive: true });
  addEventListener("resize", set);
  set();
})();
