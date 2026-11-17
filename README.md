# Gabe Adjei — Portfolio

A basketball-trading-card portfolio with a sneaker-drop feel. Plain HTML, CSS and JavaScript, no build step.

## Run it locally
Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```
then visit http://localhost:8000

## Structure
- `index.html`: the page markup and content
- `css/styles.css`: all styles
- `js/main.js`: pack intro, card flips, nav highlight, photo deck
- `favicon.svg`: browser-tab icon
- `images/`: card photos, signatures, relic swatch
- `images/life/`: Off the court photo deck (`name.jpg` full size, `name-s.jpg` thumbnail)

## Still to add
- `images/rookie.jpg`, `images/card-2.jpg`, `images/card-4.jpg`: card photos (portrait, about 5:7). The cards show without a photo until these exist.
- `resume.pdf`: the Resume link in the contact section points here.

## Publish on GitHub Pages
Push this folder to a repo, then in the repo go to Settings > Pages, set Source to "Deploy from a branch", pick `main` and `/ (root)`.

## Ideas to build next
- "On rotation" music section with Spotify embeds (works once hosted on your own domain or GitHub Pages)
- Custom domain
