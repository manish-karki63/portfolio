# Manish Karki portfolio

A static portfolio with four interactive academic project case studies. The site can be served directly from the repository root without a build step or package installation.

## Project layout

| Path | Purpose |
| --- | --- |
| `index.html` | Portfolio homepage |
| `projects.html` | Academic projects, chart data tables, and sources |
| `transit.html` | Standalone transit work sample and accessible data table |
| `assets/css/site.css` | Design tokens, typography, layout utilities, and shared components |
| `assets/css/home.css`, `assets/css/projects.css`, `assets/css/transit.css` | Styles specific to each page |
| `assets/js/projects.js` | Academic project chart rendering and series controls |
| `assets/js/transit.js` | Case-study year selector, chart, and readout |
| `transit.csv`, `transit.py` | Downloadable dataset and reproducible analysis |
| `assets/documents/Manish-Karki-Resume.pdf` | Résumé download |

The charts read their values from the HTML data tables, which also work with JavaScript disabled. Keep the transit table and downloadable CSV in sync when updating the transit analysis. Use relative URLs so the site works at a domain root or under a repository path.

## Run and check locally

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000/`. Run the checks below from the repository root. The site checker requires Python 3.10 or newer. Node.js is needed only for the syntax check.

```sh
python scripts/check_site.py
node --check assets/js/projects.js
node --check assets/js/transit.js
python transit.py
```
