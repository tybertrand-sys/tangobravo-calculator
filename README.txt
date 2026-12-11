TangoBravo Calculator 2.0 — Preview

This branch is for testing and review. Do not merge or deploy it to
production until the owner approves. The original calculator stays on main.

Run locally: python3 -m http.server 8000
Then open http://localhost:8000/. Opening index.html directly also works,
but offline installation and caching require localhost or HTTPS.

Automated smoke tests (Node.js 18+): node tests/preview-smoke.cjs

Preview checks: try narrow and wide layouts, keyboard focus, both modes,
input changes after a result, and Clear calculator. For offline cache testing,
load it online, allow the service worker to activate, then go offline and
reload. Use a separate origin or path from production if hosting a preview.

The calculator is a unit conversion tool. This preview does not validate
medication use, dosing decisions, injection instructions, or product labels.
