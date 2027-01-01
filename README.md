# CortexJ-site

Product landing page for **CortexJ** — AI runtime orchestration and model portability platform for the JVM.

Live: https://okostiukevych.github.io/CortexJ-site/

## Local preview

From this directory, use the same build steps as Pages with MkDocs Material installed.

```sh
mkdocs build --strict
cp index.html styles.css favicon.svg og-image.png _site/
python3 -m http.server 8000 --bind 127.0.0.1 --directory _site
```

Visit [the local homepage](http://127.0.0.1:8000/). The search dialog reads
the generated MkDocs search index over HTTP. Use Cmd/Ctrl K or / to open it.

The landing page uses `index.html`, `styles.css` and the shared assets in
`site-docs/assets/`. The templates in `overrides/` render the Markdown
articles and the error page. DM Sans and Manrope are bundled with their
SIL Open Font License files. Technology marks on the landing page use
Simple Icons v13 and belong to their respective owners.
