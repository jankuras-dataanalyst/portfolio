# Jan Kuraś – Data Analyst portfolio

Source of my portfolio website: https://jankuras-dataanalyst.github.io/portfolio/

Plain HTML, CSS and JavaScript, no build step. GitHub Pages publishes the `main` branch as it is (`.nojekyll` switches its own theme off).

## Pages

- `index.html` – home page
- `projects/` – one page per project
- `resume.html` – my resume as a web page ("Save as PDF" prints a clean version)
- `privacy.html` – privacy, cookies, terms of use and data licences
- `404.html` – page shown for a wrong address (its links start with `/portfolio/`)
- `sitemap.xml` – list of pages for search engines

## Design and scripts

- `assets/css/site.css` – the whole design: fonts, home page, subpages and print in one file
- `assets/js/home.js`, `assets/js/charts.js` – the home-page charts (plain SVG, no library)
- `assets/js/data.js` – a snapshot of real data for these charts; `assets/js/live-data.js` replaces it with the
  newest files from my pipelines when the page opens
- `assets/js/nbp-live.js`, `assets/js/gus-live.js` – live numbers and charts that read data published by my
  [NBP pipeline](https://github.com/jankuras-dataanalyst/nbp-fx-pipeline) and [GUS pipeline](https://github.com/jankuras-dataanalyst/poland-economy-gus)
- `assets/js/powerbi-embed.js` – Power BI reports load only after the visitor clicks
- `assets/js/resume.js` – the "Save as PDF" button
- `assets/img/` – my portrait, chart pictures, tab icons and `og-image.png`, the picture shown when the link is shared
- `assets/fonts/` – Literata (SIL Open Font License, see `OFL.txt`); `assets/vendor/` – Chart.js 4.4.4 (MIT)

To add a project: create its page in `projects/`, copy one `<article class="project">` in `index.html`,
add its small chart to `PROJECT_CHARTS` in `charts.js` and its address to `sitemap.xml`.

## Security and privacy

- No cookies, no analytics, no forms. The pages load data files only from GitHub; Microsoft (Power BI) is contacted
  only after the visitor clicks.
- Every page has a Content Security Policy: scripts and styles only from this site (no inline styles), data only from
  raw.githubusercontent.com, frames only from app.powerbi.com.
- Downloaded data is always inserted as text (`textContent`), never as HTML.

To preview locally, run `python -m http.server` in this folder and open http://localhost:8000.
