# Documentation site

Run `node docs/build.mjs` from the repository root, then `python3 -m http.server 8080 --directory docs/dist` to preview. No runtime dependencies are needed. The site generates static HTML for all pages and reads the real component templates from `lib-cli/templates.js`. The previews are illustrative, local-only, and do not authenticate users or send credentials.

Deploy the repository root to Vercel using the committed `vercel.json`. The build produces `docs/dist`; it does not modify the npm package. Set `DOCS_ORIGIN` to the canonical production origin if the default Vercel system environment variable is unavailable.

Test interactive behavior locally with `npm install --no-save --package-lock=false playwright`, `npx playwright install chromium`, and `node docs/smoke.mjs`. CI runs these checks automatically.
