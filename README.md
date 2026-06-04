# Daniel's Website

A small static personal website — plain HTML, CSS, and JavaScript. No build step required.

## Pages
- `index.html` — Home
- `about.html` — About
- `office-hours.html` — Office Hours
- `resources.html` — Resources
- `contact.html` — Contact

## Shared assets
- `styles.css` — all styling
- `site.js` — shared behavior

## Running locally
Just open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server
```

Then visit http://localhost:8000

## Publishing with GitHub Pages
1. Push these files to a GitHub repository.
2. In the repo, go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to "Deploy from a branch", pick your branch (e.g. `main`) and the `/ (root)` folder.
4. Save. Your site will be live at `https://<username>.github.io/<repo>/` in a minute or two.

Fonts load from Google Fonts over the network, so an internet connection is needed for them to display correctly.
