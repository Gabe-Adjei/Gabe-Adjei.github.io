# Gabe Adjei — Portfolio

A basketball-trading-card portfolio with a sneaker-drop feel. Plain HTML, CSS and JavaScript: no build step, no
dependencies. Live at https://gabe-adjei.github.io (GitHub Pages serves the `main` branch as-is).

## Run it locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly mostly works too, but the project stories and
the music player need the local server.

## Where things live

| File | What it is |
|---|---|
| `index.html` | The home page: pack intro, header, hero, About, Projects, Career, Off the court, Contact. Each part starts with a `<!-- ==== … ==== -->` label. |
| `projects/*.html` | One story page per project. They all share the same layout. |
| `404.html` | The "misprint" card GitHub Pages shows for any address that doesn't exist. Its links start with `/` because it can appear at any address. |
| `css/styles.css` | Every style for every page, in numbered sections. The contents list is at the top of the file. |
| `js/page.js` | Used on every page: light/dark switch, back-to-top link, live-demo checks, resume viewer, corner buttons. |
| `js/main.js` | Home page only: pack intro, card flips and tilt, menu highlight, photo deck, sliders, Photos/Music tabs. |
| `js/music.js` | The music player (SoundCloud), the floating music pill and Safari's "Tap ▶" hint. |
| `js/story.js` | Opens a project story over the home page, so the music keeps playing. |
| `images/` | Card photos, project screenshots (`proj-*.jpg`), signatures, link-preview picture (`og.png`). |
| `images/life/` | Off the court photos: `name.jpg` full size, `name-s.jpg` small version shown in the deck. |
| `resume.pdf` | The resume behind every Resume button. |

### Stylesheet sections (`css/styles.css`)

01 Design tokens, reset and base type · 02 Shared building blocks · 03 Header, menu and light/dark switch ·
04 Hero · 05 Trading cards · 06 Pack intro · 07 About · 08 Projects · 09 Career and stats ·
10 Off the court: photos, music player and verse · 11 Contact, footer and resume viewer · 12 Corner buttons ·
13 Project story pages · 14 Page not found (404)

Search for `05 ·` (etc.) to jump to a section. Each section includes its phone and tablet sizes.
Inside a section, later rules refine earlier ones, so **add a new rule at the end of the section it belongs to**.
Colours and fonts are variables at the top (section 01), with dark mode right below. Change them there, not in
individual components.

## Common updates

**Change a colour or font.** Edit the variables in `:root` at the top of `css/styles.css`, for both the light
values and the dark-mode values under them.

**Add or edit a project.**
1. In `index.html`, copy one `<article class="drop">` in the Projects section and change its text, picture and
   links. Newest goes first.
2. Copy a page in `projects/` (for example `nba.html`) to `projects/<name>.html` and rewrite its story.
3. Put the screenshot in `images/proj-<name>.jpg`.
4. JPMorgan Chase projects stay description-only: no demos or code links.

**Mark a live demo.** Give the link `data-live="<url>"` and the status badge `data-live-status="<url>"`.
If the demo is down when someone visits, the link turns into "Demo offline" by itself (`js/page.js`).
If its server sleeps when idle (TicketSafe's API on Render's free plan), also add `data-wake="<server url>"`:
the page sends it one quiet request on load so it's awake by the time someone clicks. On top of that,
`.github/workflows/keep-ticketsafe-awake.yml` pings TicketSafe every 10 minutes (GitHub pauses it after
60 days with no commits; turn it back on under the repo's Actions tab).

**Add a photo to Off the court.** Save `images/life/<name>.jpg` (full size) and a small `<name>-s.jpg` (about
800px wide), then copy one `<figure class="dcard">` in `index.html` and change `data-place`, `data-note`, `alt`
and the two file names. `data-tags` picks which filter chips it shows under. Copying any photo's line works: photos
further down the pile use `data-src` instead of `src` so they only download when they get near the top.

**Change the song.** Edit `data-tracks` on the `#rot-load` button in `index.html` (Off the court > Music).
It's a list, so several songs play in order: `{"src":"soundcloud","url":"…","title":"…"}` or
`{"src":"youtube","id":"…","title":"…"}`.

**Card photos and signatures.** Career card photos go in `images/card-<n>.jpg` (portrait, about 5:7); signatures
are transparent PNGs in `images/signature-*.png`. Still missing: `images/rookie.jpg`, `card-2.jpg`, `card-4.jpg`
(the cards show without a photo until they exist).

**Update the resume.** Replace `resume.pdf` and `images/resume.png` (the preview picture).

**After changing anything in `css/` or `js/`:** bump the version tag (`?v=…`) on the `<link>` and `<script>`
lines of `index.html` and every `projects/*.html` page, so returning visitors get the new files instead of an old
cached copy. Use the same value everywhere (the date works: `?v=20261224a`).

## Behaviour worth knowing

- **Pack intro.** It plays on a first visit and is skipped for 3 hours after someone was last on the site (set in
  the `<head>` of `index.html`). Clicking the name in the top left brings it back.
- **Music.** Browsers only allow sound after a tap or click, so the first tap (opening the pack) starts it.
  Safari only lets SoundCloud start from SoundCloud's own ▶, so Safari shows the SoundCloud strip with a hint.
- **Light/dark.** It follows the device until someone taps the switch, then remembers their choice.
- **Visitor stats.** Umami (cloud.umami.is) counts page views, project stories opened and button clicks, with no
  cookies. Its script tag is in the `<head>` of every page and only counts on gabe-adjei.github.io, so local testing
  doesn't add to the numbers. To count a new button, give it `data-umami-event="Name"` (add details with
  `data-umami-event-project="…"` or similar). Counted now: Resume (menu, hero, contact, corner button), Resume
  download, Demo and Code (per project), LinkedIn, GitHub profile, Copy email, Pack opened, Pack card picked, Pack skipped.

## Publish

Commit and push to `main`. GitHub Pages updates the live site within a minute or two.
