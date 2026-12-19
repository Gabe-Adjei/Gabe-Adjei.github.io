// Music: Heavy On My Heart (SoundCloud) first, then Tell Him (YouTube), on repeat while you scroll.
// The current song's player sits in the "On rotation" section; a floating button and the
// "Open with sound" button on the intro control it from anywhere on the page.
// Nothing from SoundCloud or YouTube loads until the page has settled or someone asks for music.
(() => {
  const box = document.getElementById("rotation");
  const stage = document.getElementById("rot-stage");
  const btn = document.getElementById("rot-load");
  if (!box || !stage || !btn) return;
  const packBtn = document.getElementById("pack-sound");
  if (/Android/i.test(navigator.userAgent)) document.documentElement.classList.add("is-android");   // SoundCloud draws its strip differently there

  // playlist: [{src: "soundcloud", url, title} | {src: "youtube", id, title}]; the first always plays first
  let tracks = [];
  try { tracks = JSON.parse(btn.dataset.tracks || "[]").filter((t) => t && (t.url || t.id)); } catch (e) {}
  if (!tracks.length) { box.hidden = true; return; }

  let i = 0, want = false, playing = false, asked = 0, tapTimer = 0, dead = false, started = false;
  // Sound is on by default. Browsers only allow sound after the visitor's first tap, click or key press,
  // so "armed" means: start on that first touch. Turning it off is remembered for the next visit.
  let armed = true;
  try { armed = localStorage.getItem("music") !== "off"; } catch (e) {}
  // iPhone/iPad: if Safari still blocks the start, a hint points at SoundCloud's own ▶ (that always works).
  const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let unlocked = !IOS;
  // Safari (iPhone and Mac) is the browser that blocks starting SoundCloud from the page, so it gets the ▶ on the intro
  const SAFARI = IOS || (/Safari/.test(navigator.userAgent) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Android/.test(navigator.userAgent));
  const savePref = (on) => { armed = on; try { localStorage.setItem("music", on ? "on" : "off"); } catch (e) {} };
  const players = {};                       // one player per source, created when first needed
  const cur = () => players[tracks[i].src];

  // iPhone: during the intro, put the real SoundCloud strip on the intro screen (moved with CSS only, so it
  // keeps playing), since a tap on its own ▶ is the one start an iPhone always allows
  const pack = document.getElementById("pack");
  const introStrip = (show) => { if (SAFARI) document.documentElement.classList.toggle("sc-intro", show && !started && !dead && stage.classList.contains("needs-tap")); };
  if (SAFARI && pack) {
    const sync = () => introStrip(document.documentElement.classList.contains("pack-lock") && !pack.classList.contains("done"));
    new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    new MutationObserver(sync).observe(pack, { attributes: true, attributeFilter: ["class", "hidden"] });
    new MutationObserver(sync).observe(stage, { attributes: true, attributeFilter: ["class"] });   // a blocked start shows the hint
  }

  // project stories open over the page (story.js): the SoundCloud strip floats with them, in the floating player's spot
  document.addEventListener("story:open", () => { if (cur() && !dead) { start(); document.documentElement.classList.add("sc-float"); } });
  document.addEventListener("story:close", () => document.documentElement.classList.remove("sc-float"));

  // ---- floating control, bottom-left above the resume button
  const mini = document.createElement("div");
  mini.className = "music-mini";
  mini.innerHTML = `<button class="mm-main" type="button"><span class="mm-disc" aria-hidden="true"></span><span class="mm-text"><span class="mm-state mono"></span><span class="mm-title"></span></span></button>` +
    `<button class="mm-next" type="button" aria-label="Next song"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M5 5l9 7-9 7zM17 5v14" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button>`;
  const mainBtn = mini.querySelector(".mm-main"), nextBtn = mini.querySelector(".mm-next");
  document.body.appendChild(mini);

  const render = () => {
    if (dead) return;
    const tap = want && !playing && cur() && cur().ready;     // asked to play but the browser held it back
    const label = playing ? "Now playing" : !unlocked && stage.classList.contains("needs-tap") ? "Tap ▶ on the player" : tap ? "Tap to play" : "Play music";
    mini.querySelector(".mm-state").textContent = label;
    mini.querySelector(".mm-title").textContent = tracks[i].title;
    mainBtn.setAttribute("aria-label", `${playing ? "Pause" : "Play"} music: ${tracks[i].title}`);
    nextBtn.hidden = tracks.length < 2;
    mini.classList.toggle("is-playing", playing);
    box.classList.toggle("is-playing", playing);
    btn.innerHTML = playing ? "❚❚&nbsp; Pause" : "&#9835; Press play";
    if (packBtn) { const on = want || armed; packBtn.setAttribute("aria-pressed", String(on)); packBtn.textContent = on ? "Sound on ♪" : "Sound off"; packBtn.setAttribute("aria-label", on ? "Sound is on. Turn it off" : "Sound is off. Turn it on"); }
  };

  const fail = () => {                      // nothing can play: hide the music quietly
    dead = true; want = playing = false;
    mini.remove(); packBtn?.remove(); box.hidden = true;
  };

  const scripts = {};
  const loadScript = (src, ready) => scripts[src] ||= new Promise((res, rej) => {
    if (ready()) return res();
    const s = document.createElement("script"); s.src = src; s.onerror = rej;
    if (src.includes("youtube")) { const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { prev && prev(); res(); }; }
    else s.onload = res;
    document.head.appendChild(s);
  });

  // each source gets its own slot in the stage; only the current song's slot is shown
  const slot = (src) => {
    let el = stage.querySelector(`.rot-slot[data-src="${src}"]`);
    if (!el) { el = document.createElement("div"); el.className = "rot-slot"; el.dataset.src = src; stage.appendChild(el); }
    return el;
  };
  const showSlot = () => stage.querySelectorAll(".rot-slot").forEach((el) => { el.hidden = el.dataset.src !== tracks[i].src; });

  // ---- events every player reports back
  const on = {
    ready(p) {
      if (p !== cur()) return;
      if (want) { asked = Date.now(); p.play(); }
      else if (SAFARI && p.src === "soundcloud" && !p.primed) prime(p);
      render();
      // then get the other songs' players ready in the background, so skipping starts instantly
      setTimeout(() => tracks.forEach((t) => { if (!players[t.src] && !dead) { players[t.src] = t.src === "youtube" ? makeYT(t) : makeSC(t); showSlot(); } }), 1500);
    },
    play(p) {
      if (p !== cur()) return p.pause();
      if (p.priming) return;                          // the silent Safari warm-up, not a real start
      playing = true; want = true;
      // iPhone reports "playing" for an instant even when it's about to block it: only count it once it keeps going
      // Safari reports "playing" for an instant even when it's about to block it: only count it once it keeps going
      setTimeout(() => { if (playing && p === cur()) p.moving((ok) => {
        if (!playing || p !== cur()) return;
        if (ok) { started = true; unlocked = true; stage.classList.remove("needs-tap"); introStrip(false); render(); }
        else { playing = false; reset(p); if (!unlocked) stage.classList.add("needs-tap"); render(); }   // said "playing" but isn't: next tap tries again
      }); }, 1500);
      render(); setTimeout(() => { if (playing) p.retried = false; }, 2000); },
    pause(p) {
      if (p.priming) { p.priming = false; return; }   // Safari stopped the warm-up, as expected: ready for a one-click start
      if (p !== cur() || p.resetting) return;
      playing = false;
      const blocked = Date.now() - asked <= 1500;     // a pause right after asking = the browser (Safari) stopped it
      if (!unlocked) { if (want) stage.classList.add("needs-tap"); render(); return; }   // iPhone blocked it: point at SoundCloud's ▶ (the next tap anywhere tries again)
      if (blocked && want && !p.retried) {            // Safari lets the second attempt through: retry once by itself
        p.retried = true; asked = Date.now();
        setTimeout(() => { if (want && p === cur()) p.play(); }, 250);
      } else if (!blocked && !document.hidden) want = false;
      render();
    },
    end(p) { if (p === cur()) next(); },
    error(p) {                              // song removed or blocked: drop it and carry on with the rest
      const k = tracks.indexOf(p.track);
      if (k < 0) return;
      tracks.splice(k, 1);
      if (!tracks.length) return fail();
      if (k < i || i >= tracks.length) i = Math.max(0, i - 1) % tracks.length;
      playing = false; start(); render();
    },
  };

  // ---- SoundCloud
  const scParams = { auto_play: false, color: "#ff3b1f", hide_related: true, show_comments: false, show_user: true, show_reposts: false, show_teaser: false, visual: false, show_artwork: false };   // slim one-line player, no cover art
  const makeSC = (t) => {
    const p = { src: "soundcloud", track: t, ready: false };
    const frame = document.createElement("iframe");
    frame.src = `https://w.soundcloud.com/player/?${new URLSearchParams({ ...scParams, url: t.url })}`;
    frame.title = "Music player"; frame.allow = "autoplay; encrypted-media";
    slot("soundcloud").replaceChildren(frame);
    if (SAFARI) slot("soundcloud").insertAdjacentHTML("beforeend", '<span class="sc-hint" aria-hidden="true">Tap ▶ for music</span><span class="sc-ring" aria-hidden="true"></span>');
    const giveUp = setTimeout(() => { if (!p.ready) on.error(p); }, 20000);
    loadScript("https://w.soundcloud.com/player/api.js", () => window.SC && SC.Widget).then(() => {
      const w = (p.w = SC.Widget(frame)), E = SC.Widget.Events;
      w.bind(E.READY, () => w.getCurrentSound((s) => {
        clearTimeout(giveUp);
        if (!s) return on.error(p);
        if (!p.ready) { p.ready = true; w.setVolume(55); on.ready(p); }
      }));
      w.bind(E.PLAY, () => on.play(p));
      w.bind(E.PAUSE, () => on.pause(p));
      w.bind(E.FINISH, () => on.end(p));
      w.bind(E.ERROR, () => on.error(p));
    }).catch(() => on.error(p));
    p.play = () => p.w && p.w.play();
    p.pause = () => p.w && p.w.pause();
    p.moving = (cb) => { if (!p.w) return cb(false); p.w.getPosition((a) => setTimeout(() => p.w.getPosition((b) => cb(b > a + 100)), 600)); };
    p.load = (t2) => { p.track = t2; p.ready = false; p.w.load(t2.url, { ...scParams, auto_play: want, callback: () => { p.ready = true; p.w.setVolume(55); on.ready(p); } }); };
    return p;
  };

  // ---- YouTube (the iframe carries referrer + origin, which YouTube checks)
  const makeYT = (t) => {
    const p = { src: "youtube", track: t, ready: false };
    const frame = document.createElement("iframe");
    const q = new URLSearchParams({ enablejsapi: 1, playsinline: 1, rel: 0, origin: location.origin, widget_referrer: location.href });
    frame.src = `https://www.youtube.com/embed/${t.id}?${q}`;
    frame.title = "Music player"; frame.allow = "autoplay; encrypted-media; picture-in-picture";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    slot("youtube").replaceChildren(frame);
    const giveUp = setTimeout(() => { if (!p.ready) on.error(p); }, 20000);
    loadScript("https://www.youtube.com/iframe_api", () => window.YT && YT.Player).then(() => {
      p.y = new YT.Player(frame, { events: {
        onReady: () => { clearTimeout(giveUp); p.ready = true; p.y.setVolume(60); on.ready(p); },
        onStateChange: (e) => {
          if (e.data === YT.PlayerState.PLAYING) on.play(p);
          else if (e.data === YT.PlayerState.PAUSED) on.pause(p);
          else if (e.data === YT.PlayerState.ENDED) on.end(p);
        },
        onError: (e) => { if ([2, 5, 100, 101, 150, 152, 153].includes(e.data)) on.error(p); },
      } });
    }).catch(() => on.error(p));
    p.play = () => p.y && p.y.playVideo && p.y.playVideo();
    p.moving = (cb) => cb(!!(p.y && p.y.getPlayerState && p.y.getPlayerState() === 1));
    p.pause = () => p.y && p.y.pauseVideo && p.y.pauseVideo();
    p.load = (t2) => { p.track = t2; want ? p.y.loadVideoById(t2.id) : p.y.cueVideoById(t2.id); };
    return p;
  };

  // After a blocked start, SoundCloud thinks it's playing (its ▶ turns into ❚❚ and play() does nothing).
  // A pause puts it back, which is what turning sound off and on again used to do by hand.
  const reset = (p) => { p.resetting = true; p.pause(); clearTimeout(p.rt); p.rt = setTimeout(() => { p.resetting = false; }, 600); };

  // Safari: the first play() after a page loads only gets SoundCloud ready (Safari stops it straight away);
  // the next one plays. So on Safari we make that first attempt ourselves, silently, as soon as the player
  // is ready, and the visitor's first click is the one that plays. (Chrome doesn't need this and doesn't get it.)
  const prime = (p) => {
    p.primed = true; p.priming = true; p.play();
    setTimeout(() => {
      if (!p.priming) return;                         // Safari stopped it: done
      p.priming = false;
      p.moving((ok) => {                              // really playing (Safari set to allow sound)? then keep it; otherwise reset
        if (ok && armed && !want) { want = true; on.play(p); } else if (!want) reset(p);
      });
    }, 2000);
  };

  // make sure the current song is loaded in its player, and playing if wanted
  const start = () => {
    if (dead) return;
    const t = tracks[i];
    stage.classList.add("is-on");          // the big record stays as the visual and spins; the player sits under it
    let p = players[t.src];
    if (!p) p = players[t.src] = t.src === "youtube" ? makeYT(t) : makeSC(t);
    else if (p.track !== t && p.ready) p.load(t);
    else if (p.ready && want) { asked = Date.now(); if (!playing) reset(p); p.play(); }
    showSlot();
  };

  // iPhone, before the first tap on SoundCloud's ▶: bring the record player into view and point at the ▶
  const guide = () => {
    start();
    stage.classList.add("needs-tap");
    const pack = document.getElementById("pack");
    const packOpen = pack && !pack.hidden && !pack.classList.contains("done");
    if (!packOpen) {
      const r = stage.getBoundingClientRect();
      scrollTo({ top: scrollY + r.top - Math.max(80, (innerHeight - r.height) / 2), behavior: "smooth" });
    }
    render();
  };

  const play = () => {
    if (dead) return;
    if (cur()) cur().priming = false;
    want = true; asked = Date.now(); start();
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => {                  // blocked: put SoundCloud's ▶ back so the next tap (on it or anywhere) works
      const p = cur();
      if (want && !playing && p && p.ready) { reset(p); if (!unlocked) stage.classList.add("needs-tap"); }
      render();
    }, 2500);
    render();
  };
  const pause = () => { want = false; const p = cur(); if (p && p.ready) p.pause(); render(); };
  const userPlay = () => { savePref(true); play(); };
  const userPause = () => { savePref(false); pause(); };
  const toggle = () => (want && (playing || !(cur() && cur().ready)) ? userPause() : userPlay());
  function next() {
    if (tracks.length < 2) {                // one song: start it again (a short pause lets the player settle after it ends)
      const p = cur(); if (!p || !p.ready) return;
      want = true; asked = Date.now() + 600;
      setTimeout(() => { p.src === "youtube" ? p.y.seekTo(0) : p.w.seekTo(0); p.play(); }, 300);
      return;
    }
    const old = cur();
    i = (i + 1) % tracks.length;
    if (old && old.ready) old.pause();
    playing = false; want = true; asked = Date.now();
    start(); render();
  }

  const press = () => { const hinted = !unlocked && stage.classList.contains("needs-tap") && !playing; toggle(); if (hinted && want) guide(); };
  mainBtn.addEventListener("click", press);
  nextBtn.addEventListener("click", next);
  btn.addEventListener("click", press);
  packBtn?.addEventListener("click", (e) => { e.stopPropagation(); (want || armed) ? userPause() : userPlay(); });

  // Sound on by default: the visitor's first tap / click / key press anywhere starts the music
  const kick = (e) => {
    if (!armed || dead || started || playing) return;   // until the music has played once, each tap tries again
    if (Date.now() - asked < 1000) return;              // iPhone sends "touchend" then "click" for one tap: a second try would cancel the first
    if (e.target && e.target.closest && e.target.closest("#pack-sound, .music-mini, #rot-load")) return;   // those buttons decide for themselves
    play();
  };
  // Safari on iPhone only accepts a "click" for sound (like the buttons use); everywhere else, including Chrome on iPhone, stays as it was
  const IOS_SAFARI = IOS && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent);
  (IOS_SAFARI ? ["click", "keydown"] : ["touchend", "click", "keydown"]).forEach((ev) => addEventListener(ev, kick, { capture: true, passive: true }));
  render();

  // Load the first song's player quietly once the page has settled, so the first click can start
  // the sound straight away (Safari blocks sound if the player is still loading when you click).
  const warm = () => { if (!cur()) start(); };
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1));
  addEventListener("load", () => setTimeout(() => idle(warm), 200), { once: true });
  if (SAFARI) { warm(); introStrip(document.documentElement.classList.contains("pack-lock")); }
  addEventListener("pointerdown", warm, { once: true, capture: true });   // a finger or mouse going down gets it loading before the click lands
  [packBtn, btn, mainBtn].forEach((el) => el?.addEventListener("pointerenter", warm, { once: true }));
})();
