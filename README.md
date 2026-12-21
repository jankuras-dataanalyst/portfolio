# Jan Kuraś – Data Analyst portfolio

Source of my portfolio website. Plain HTML, CSS and JavaScript, no build step.

- `index.html` – home page
- `resume.html` – my resume as a web page ("Save as PDF" prints a clean light version)
- `privacy.html` – privacy, cookies, terms of use and data licences (DRAFT – must be reviewed by a lawyer)
- `sitemap.xml` – list of pages for search engines
- `404.html` – page shown for a wrong address (links start with `/portfolio/`)
- `assets/img/favicon.svg`, `apple-touch-icon.png` – tab icon; `og-image.png` – picture shown when the link is shared
- `projects/` – one page per project
- `assets/js/projects.js` – the list of projects shown on the home page (add a new project there)
- `assets/js/nbp-live.js`, `assets/js/gus-live.js` – live numbers and charts that read data published by my
  [NBP pipeline](https://github.com/jankuras-dataanalyst/nbp-fx-pipeline) and [GUS pipeline](https://github.com/jankuras-dataanalyst/poland-economy-gus)
- `assets/js/powerbi-embed.js` – Power BI reports load only after the visitor clicks
- `assets/fonts/`, `assets/vendor/` – the Inter font and Chart.js 4.4.4, served from this site

## Security and privacy

- No cookies, no analytics, no forms, no third-party requests until the visitor clicks to load a Power BI report.
- Every page has a Content Security Policy: scripts only from this site, data only from raw.githubusercontent.com,
  frames only from app.powerbi.com.
- Downloaded data is always inserted as text (`textContent`), never as HTML.

To preview locally, run `python -m http.server` in this folder and open http://localhost:8000.
