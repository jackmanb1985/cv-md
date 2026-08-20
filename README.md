# Braden Jackman — CV

Static GitHub Pages resume. `cv.md` is the source of truth; the page fetches and renders it with PatternFly.

## Local preview

```bash
python3 -m http.server 8080
```

Open http://localhost:8080

## GitHub Pages

1. Push this repo to GitHub.
2. Settings → Pages → Source: **Deploy from a branch**.
3. Branch: `main` (or `master`), folder: `/ (root)`.

## Print / PDF

Use **Print / Save PDF** in the toolbar, or the browser print dialog. Layout is tuned for A4.

## Edit content

Edit `cv.md` only. Keep section headings (`## Summary`, `## Hard Skills`, `## Experience`, etc.) so the renderer can structure the page.
