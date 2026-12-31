// Home page behaviour (index.html only). Each part below is self-contained.
//   Footer year · Copy email · Card flips · Card tilt · Pack intro · Menu highlight (scroll spy)
//   Photo deck · Sideways sliders · Touch-screen wording · Off the court tabs (Photos | Music)
// Shared by every page: js/page.js. Music: js/music.js. Project stories over the home page: js/story.js.

document.getElementById("year").textContent = new Date().getFullYear();

// Copy email
(() => {
  const btn = document.getElementById("copy-email");
  const email = document.getElementById("email");
  btn.addEventListener("click", () => {
    const done = () => { btn.textContent = "Copied"; setTimeout(() => (btn.textContent = "Copy email"), 1600); };
    const fallback = () => {
      const r = document.createRange(); r.selectNodeContents(email);
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      btn.textContent = "Selected, press ⌘C";
      setTimeout(() => (btn.textContent = "Copy email"), 2200);
    };
    try { navigator.clipboard.writeText(email.textContent.trim()).then(done, fallback); } catch (e) { fallback(); }
  });
})();

// Flip cards
document.querySelectorAll(".flip").forEach((card) => {
  card.addEventListener("click", () => {
    const on = card.classList.toggle("is-flipped");
    card.setAttribute("aria-pressed", String(on));
  });
});

// Card tilt (hero card and career cards, .tilt): gentle tilt and shine that follow the pointer
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.querySelectorAll(".tilt").forEach((card) => {
    const inner = card.querySelector(".flip-inner");
    card.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const back = card.classList.contains("is-flipped") ? -1 : 1;   // keep the tilt pointing the right way on the back
      inner.style.setProperty("--rx", ((0.5 - y) * 8 * back).toFixed(2) + "deg");
      inner.style.setProperty("--ry", ((x - 0.5) * 10).toFixed(2) + "deg");
      card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
    });
    card.addEventListener("pointerleave", () => {
      inner.style.removeProperty("--rx"); inner.style.removeProperty("--ry"); card.style.removeProperty("--mx");
    });
  });
}

// Pack intro: name -> hover turns into the pack -> tear -> six cards fan out, each one jumps to a section.
(() => {
  const screen = document.getElementById("pack");
  const root = document.documentElement;
  const btn = document.getElementById("pack-btn");
  const picks = [...document.querySelectorAll(".pick")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Seen in this tab, or back within 3 hours of the last visit (checked early in <head>): no intro.
  // The clock restarts on every visit and when the tab is left, so it counts from when they were last here.
  const seen = root.classList.contains("pack-seen");
  if (seen) { screen.classList.add("done"); screen.hidden = true; } else { root.classList.add("pack-lock"); }
  const stamp = () => { try { if (screen.classList.contains("done")) localStorage.setItem("pack-seen-at", String(Date.now())); } catch (e) {} };
  stamp(); addEventListener("pagehide", stamp);
  document.addEventListener("visibilitychange", () => { if (document.hidden) stamp(); });

  const layout = () => {
    const vw = Math.min(window.innerWidth, 1200), n = picks.length;
    const cw = Math.max(104, Math.min(176, vw * .15));
    const step = Math.min(cw * .8, (vw - 32 - cw) / (n - 1));
    picks.forEach((el, i) => {
      const t = i - (n - 1) / 2;
      el.style.setProperty("--x", (t * step).toFixed(1) + "px");
      el.style.setProperty("--y", (t * t * 5).toFixed(1) + "px");
      el.style.setProperty("--r", (t * 6).toFixed(1) + "deg");
    });
  };
  layout(); addEventListener("resize", layout);

  // Basketball rolls across the screen; the name is revealed as it passes
  const ball = document.getElementById("ball"), nameEl = screen.querySelector(".pack-name");
  let rollAnims = [];
  const playRoll = () => {
    rollAnims.forEach((a) => { a.onfinish = a.oncancel = null; a.cancel(); }); rollAnims = [];
    if (reduce || !ball.animate) return;
    screen.classList.add("rolling");
    const sr = screen.getBoundingClientRect(), nr = nameEl.getBoundingClientRect(), d = ball.offsetWidth;
    const W = sr.width, total = W + 2 * d, dur = Math.max(1800, Math.min(3000, total * 1.7));
    ball.style.top = (nr.top - sr.top + nr.height / 2 - d / 2) + "px";
    const turns = total / (Math.PI * d) * 360;
    const t = (x) => Math.max(0, Math.min(1, (x - sr.left + d * 0.5) / total)) * dur;
    const t0 = t(nr.left), t1 = t(nr.right);
    rollAnims.push(ball.animate(
      [{ transform: `translateX(${-d}px) rotate(0deg)` }, { transform: `translateX(${W + d}px) rotate(${turns}deg)` }],
      { duration: dur, easing: "linear" }));
    rollAnims.push(nameEl.animate(
      [{ clipPath: "inset(-12% 106% -12% -6%)" }, { clipPath: "inset(-12% -6% -12% -6%)" }],
      { duration: Math.max(200, t1 - t0), delay: t0, easing: "linear", fill: "backwards" }));
    rollAnims[0].onfinish = () => screen.classList.remove("rolling");
    rollAnims[0].oncancel = () => screen.classList.remove("rolling");
  };
  if (!seen) requestAnimationFrame(playRoll);

  const finish = (target) => {
    root.classList.remove("pack-lock");
    if (target && target !== "#top") document.querySelector(target)?.scrollIntoView({ block: "start" });
    else window.scrollTo(0, 0);
    screen.classList.add("done");
    try { sessionStorage.setItem("pack-opened", "1"); } catch (e) {}
    stamp();
    setTimeout(() => { if (screen.classList.contains("done")) screen.hidden = true; }, 550);
  };

  if (matchMedia("(hover: none)").matches) {
    document.getElementById("hint-rest").textContent = "Tap my name";
    document.getElementById("hint-armed").textContent = "Swipe to tear open";
  }
  const arm = () => screen.classList.add("armed");
  const disarm = () => { if (!screen.classList.contains("opening")) screen.classList.remove("armed"); };
  btn.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") arm(); });
  btn.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") disarm(); });
  btn.addEventListener("focus", () => { if (btn.matches(":focus-visible")) arm(); });
  btn.addEventListener("blur", disarm);
  const track = (name, data) => { try { window.umami && umami.track(name, data); } catch (e) {} };   // visitor stats (Umami)
  const open = (byKeyboard, how) => {
    if (screen.classList.contains("opening")) return;
    track("Pack opened", { how: how || (byKeyboard ? "keyboard" : "click or tap") });
    screen.classList.add("armed", "opening");
    screen.classList.remove("tearing");   // the top carries on from where the finger left it
    setTimeout(() => {
      screen.classList.add("fanned");
      if (byKeyboard) picks[0].focus({ preventScroll: true });
      else if (document.activeElement === btn) btn.blur();
    }, reduce ? 0 : 900);
  };
  // Click or tap: the first one wraps the name in the pack, the next one tears it open.
  // Move focus to the first card only for keyboard users (Enter/Space gives a click with detail 0);
  // on a click or tap, Safari would otherwise show that card lifted with a focus ring.
  let swiped = false;   // a finished swipe can still fire a click afterwards: ignore that one
  btn.addEventListener("click", (e) => {
    if (swiped) { swiped = false; return; }
    if (!screen.classList.contains("armed")) { arm(); return; }
    open(e.detail === 0);
  });

  // Touch: slide a finger sideways across the pack to tear it open (works before or after the first tap).
  // The top follows the finger; past halfway it rips off, otherwise it snaps back.
  let drag = null;
  btn.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" || screen.classList.contains("opening")) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, w: btn.offsetWidth, tear: 0, on: false };
  });
  btn.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy)) return;   // not a sideways swipe (yet)
      drag.on = true;
      try { btn.setPointerCapture(e.pointerId); } catch (err) {}
      arm(); screen.classList.add("tearing");
    }
    drag.tear = Math.min(1, Math.abs(dx) / (drag.w * 0.7));
    screen.style.setProperty("--tear", drag.tear.toFixed(3));
    screen.style.setProperty("--dir", dx < 0 ? "-1" : "1");
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { on, tear } = drag; drag = null;
    if (!on) return;   // just a tap: the click handler takes it
    swiped = true; setTimeout(() => { swiped = false; }, 400);
    if (e.type === "pointerup" && tear >= 0.5) open(false, "swipe");
    else { screen.classList.remove("tearing"); screen.style.removeProperty("--tear"); }
  };
  btn.addEventListener("pointerup", endDrag);
  btn.addEventListener("pointercancel", endDrag);
  picks.forEach((el) => el.addEventListener("click", () => { track("Pack card picked", { section: el.dataset.target }); finish(el.dataset.target); }));
  document.getElementById("pack-skip").addEventListener("click", () => { track("Pack skipped"); finish("#top"); });

  // Clicking the name in the top left brings the pack back
  document.querySelector(".logo").addEventListener("click", (e) => {
    e.preventDefault();
    screen.classList.remove("opening", "armed", "fanned", "tearing");
    root.classList.remove("pack-seen");
    screen.hidden = false;
    void screen.offsetWidth;
    screen.classList.remove("done");
    root.classList.add("pack-lock");
    playRoll();
  });
})();

// Scroll spy: highlight the nav link for the section in view
(() => {
  const links = [...document.querySelectorAll('#nav a[href^="#"]')];   // in-page sections only, not the resume link
  const targets = links.map((a) => a.getAttribute("href") === "#top" ? document.querySelector(".hero") : document.querySelector(a.getAttribute("href")));
  let current = -1, ticking = false;
  const update = () => {
    ticking = false;
    const line = window.innerHeight * 0.35;
    let idx = 0;
    targets.forEach((el, i) => { if (el && el.getBoundingClientRect().top <= line) idx = i; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) idx = links.length - 1;
    if (idx === current) return;
    current = idx;
    links.forEach((a, i) => { if (i === idx) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    const nav = document.getElementById("nav");
    if (nav.scrollWidth > nav.clientWidth) {
      const a = links[idx];
      nav.scrollTo({ left: a.offsetLeft - nav.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2, behavior: "smooth" });
    }
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  update();
})();

// Photo deck: flick the top print to send it to the back of the pile
(() => {
  const deck = document.getElementById("deck");
  const all = [...deck.querySelectorAll(".dcard")];
  const chips = [...document.querySelectorAll(".fchip")];
  const nEl = document.getElementById("deck-n"), totalEl = document.getElementById("deck-total");
  const placeEl = document.getElementById("deck-place"), noteEl = document.getElementById("deck-note");
  const lb = document.getElementById("lb"), lbImg = document.getElementById("lb-img"), lbCap = document.getElementById("lb-cap");
  let list = all.slice(), order = all.slice(), busy = false;

  // Loading: only the top 5 prints show, so a photo's small file loads when it gets within 6 of the top
  // (photos further down the pile wait in data-src), and the top two switch to the sharp full-size file
  // once the deck is near the screen, not while the visitor is still at the top of the page.
  let near = !("IntersectionObserver" in window);
  if (!near) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { near = true; io.disconnect(); render(); } }, { rootMargin: "600px 0px" });
    io.observe(deck);
  }
  const load = (c, p) => {
    const im = c.querySelector("img");
    if (p < 6 && im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; }
    if (p < 2 && near && im.dataset.full) { im.src = im.dataset.full; delete im.dataset.full; }
  };

  const render = () => {
    order.forEach((c, p) => {
      c.style.setProperty("--p", p);
      c.style.opacity = p > 4 ? 0 : 1;
      c.style.pointerEvents = p === 0 ? "auto" : "none";
      load(c, p);
    });
    const top = order[0]; if (!top) return;
    nEl.textContent = String(list.indexOf(top) + 1).padStart(2, "0");
    totalEl.textContent = "/ " + list.length;
    placeEl.textContent = top.dataset.place || ""; noteEl.textContent = top.dataset.note || "";
    // a photo can go without a caption; its space stays, so the arrows do not jump while flipping through
    placeEl.style.visibility = placeEl.textContent ? "" : "hidden"; noteEl.style.visibility = noteEl.textContent ? "" : "hidden";
    if (!placeEl.textContent) placeEl.textContent = "\u00a0"; if (!noteEl.textContent) noteEl.textContent = "\u00a0";
    if (!lb.hidden) showLb();
  };
  const next = (dir = 1) => {
    if (busy || order.length < 2) return;
    busy = true; const c = order[0];
    c.classList.add(dir > 0 ? "fly-r" : "fly-l");
    setTimeout(() => { order.push(order.shift()); c.classList.remove("fly-r", "fly-l"); render(); busy = false; }, 280);
  };
  const prev = () => {
    if (busy || order.length < 2) return;
    const c = order[order.length - 1];
    c.style.transition = "none"; c.style.setProperty("--p", 0); c.style.opacity = 1; c.classList.add("fly-l");
    void c.offsetWidth; c.style.transition = "";
    order.unshift(order.pop()); c.classList.remove("fly-l"); render();
  };
  document.getElementById("deck-next").addEventListener("click", () => next(1));
  document.getElementById("deck-prev").addEventListener("click", prev);
  deck.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); next(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
  });

  // Drag / swipe / tap the top print: it follows the finger or mouse in any direction,
  // and a throw sends it off that way to the back of the pile
  let drag = null;
  deck.addEventListener("pointerdown", (e) => {
    const c = e.target.closest(".dcard");
    if (!c || c !== order[0] || busy) return;
    drag = { c, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; c.setPointerCapture(e.pointerId);
  });
  deck.addEventListener("pointermove", (e) => {
    if (!drag) return;
    drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y;
    if (Math.hypot(drag.dx, drag.dy) > 4) {
      drag.c.classList.add("drag");
      drag.c.style.transform = `translate(-50%, -50%) translate(${drag.dx}px, ${drag.dy}px) rotate(${drag.dx / 18}deg)`;
    }
  });
  const throwCard = (c, dx, dy) => {                // carry on in the direction it was thrown, then go to the back
    busy = true;
    const d = Math.hypot(dx, dy) || 1, far = Math.max(innerWidth, innerHeight) * 0.9;
    c.style.transition = "transform .3s cubic-bezier(.3, .6, .4, 1), opacity .3s ease";
    c.style.transform = `translate(-50%, -50%) translate(${dx / d * far}px, ${dy / d * far}px) rotate(${dx / 8}deg)`;
    c.style.opacity = 0;
    setTimeout(() => {
      c.style.transition = "none"; c.style.transform = "";
      order.push(order.shift()); render();
      void c.offsetWidth; c.style.transition = ""; busy = false;
    }, 300);
  };
  const end = () => {
    if (!drag) return;
    const { c, dx, dy } = drag; drag = null;
    c.classList.remove("drag");
    const d = Math.hypot(dx, dy);
    if (d > 70 && order.length > 1) throwCard(c, dx, dy);
    else { c.style.transform = ""; if (d < 6) document.getElementById("deck-expand").click(); }   // a tap opens the photo full size
  };
  deck.addEventListener("pointerup", end);
  deck.addEventListener("pointercancel", () => { if (drag) { drag.c.classList.remove("drag"); drag.c.style.transform = ""; drag = null; } });

  // Filters
  chips.forEach((ch) => ch.addEventListener("click", () => {
    chips.forEach((x) => x.setAttribute("aria-pressed", String(x === ch)));
    const f = ch.dataset.filter;
    all.forEach((c) => { c.hidden = f !== "all" && !c.dataset.tags.split(" ").includes(f); });
    list = all.filter((c) => !c.hidden); order = list.slice(); render();
  }));

  // Expanded view
  const showLb = () => {
    const top = order[0], im = top.querySelector("img");
    lbImg.src = im.dataset.full || im.src; lbImg.alt = im.alt;
    lbCap.textContent = [top.dataset.place, top.dataset.note].filter(Boolean).join(" · ") + (top.dataset.place || top.dataset.note ? "  ·  " : "") + (list.indexOf(top) + 1) + " / " + list.length;
  };
  const closeLb = () => { lb.hidden = true; lbImg.removeAttribute("src"); document.getElementById("deck-expand").focus(); };
  document.getElementById("deck-expand").addEventListener("click", () => { lb.hidden = false; showLb(); document.getElementById("lb-x").focus(); });
  document.getElementById("lb-x").addEventListener("click", closeLb);
  document.getElementById("lb-prev").addEventListener("click", prev);
  document.getElementById("lb-next").addEventListener("click", () => next(1));
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
  addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLb(); else if (e.key === "ArrowLeft") prev(); else if (e.key === "ArrowRight") next(1);
  });
  render();
})();

// Sideways sliders (projects, and career cards on phones): the arrows move one card,
// and the counter shows which cards are in view
document.querySelectorAll("[data-slider]").forEach((track) => {
  const ctrl = track.closest("section")?.querySelector(".slide-ctrl");
  const items = [...track.children];
  if (!ctrl || items.length < 2) return;
  const nEl = ctrl.querySelector(".slide-n");
  const prevBtn = ctrl.querySelector('[data-slide="-1"]'), nextBtn = ctrl.querySelector('[data-slide="1"]');
  const pad = (n) => String(n).padStart(2, "0");
  const step = () => items[1].offsetLeft - items[0].offsetLeft || track.clientWidth;
  const update = () => {
    const s = step(), shown = Math.max(1, Math.floor((track.clientWidth + 8) / s));
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    const first = atEnd ? items.length - shown : Math.round(track.scrollLeft / s);   // at the end, count back from the last card
    const last = Math.min(items.length, first + shown);
    nEl.textContent = (shown > 1 ? `${pad(first + 1)}–${pad(last)}` : pad(first + 1)) + " / " + pad(items.length);
    prevBtn.disabled = track.scrollLeft < 4;
    nextBtn.disabled = atEnd;
  };
  const go = (d) => track.scrollBy({ left: d * step(), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  [prevBtn, nextBtn].forEach((b) => b.addEventListener("click", () => go(Number(b.dataset.slide))));
  track.addEventListener("keydown", (e) => {
    if (e.target !== track) return;
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
  });
  let raf = 0;
  track.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
  addEventListener("resize", update);
  update();
});

// photo deck tip: touch screens swipe and tap, computers drag and click
if (matchMedia("(hover: none)").matches) {
  for (const [id, text] of [["deck-tip", "Swipe for the next photo, tap to expand."], ["flip-tip", "Tap card to flip"], ["career-tip", "Tap any card for the back."]]) {
    const t = document.getElementById(id); if (t) t.textContent = text;
  }
}

// Off the court tabs: Photos | Music. Hidden panels move off-screen (not display:none) so the music player keeps playing.
(() => {
  const tabs = [...document.querySelectorAll('.life-tabs [role="tab"]')];
  if (!tabs.length) return;
  const bar = document.querySelector(".life-tabs");
  const show = (tab, focus) => {
    const y0 = bar.getBoundingClientRect().top;          // keep the tabs where they are on screen when the panel height changes
    tabs.forEach(t => {
      const on = t === tab, panel = document.getElementById(t.getAttribute("aria-controls"));
      t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
      panel.classList.toggle("tab-off", !on);
      if (panel.id === "tp-photos") panel.inert = !on;
    });
    if (focus) tab.focus({ preventScroll: true });
    const dy = bar.getBoundingClientRect().top - y0;
    if (Math.abs(dy) > 1) scrollBy({ top: dy, behavior: "instant" });
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => show(t));
    t.addEventListener("keydown", e => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (d) { e.preventDefault(); show(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });
  show(tabs[0]);
  // iPhone: when the player asks for a tap on SoundCloud's play button, open the Music tab so it can be seen
  const stage = document.getElementById("rot-stage"), music = document.getElementById("tab-music");
  if (stage && music) new MutationObserver(() => { if (stage.classList.contains("needs-tap")) show(music); })
    .observe(stage, { attributes: true, attributeFilter: ["class"] });
})();
