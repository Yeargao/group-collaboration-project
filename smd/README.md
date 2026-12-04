# State machine layout editor
From repository root: python -m http.server 8000 then open http://localhost:8000/smd/. No server API or dependencies required.
Use example or import graph JSON. Drag nodes and transition paths, use selection controls for keyboard movement, right-click regions or use Collapse / expand. Save locally or export a JSON file. Auto-layout is explicit and destructive to the current geometry only after confirmation. Source model format and API: see ARCHITECTURE.md.
Run node --test tests/smd.test.mjs and node benchmarks/layout.mjs. Browser E2E and human quality assessment are separate acceptance gates; see BLOCKERS.md.
