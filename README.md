# UML / SysML State Machine Diagram Layout Editor

This original group collaboration repository also contains the SMD layout assignment. The primary editor is at the repository root; the independent earlier editor is retained at `smd/` for comparison.

## Run the assignment

Requires Python 3.10+, Node.js 20+, Git. No runtime npm dependencies.

```bash
python -m http.server 8000
```

Open http://localhost:8000/ for the primary editor, or http://localhost:8000/smd/ for the alternative editor.

Primary editor: automatic hierarchical layout, cycle handling, dummy vertices for long edges, barycenter/median sweeps and local transpose; parallel/reverse edge routing, obstacle avoidance, node drag, nested node/region creation, click source/target to create transitions, double-click an edge to add a waypoint, right-click a waypoint to delete it, reset selected route, dotted regions, right-click collapse/expand, fit view, JSON download/import and browser-local save. Reopening a saved document does not regenerate node placement.

## Verification

```bash
npm test
node tests/layout-benchmark.mjs
node --test tests/smd.test.mjs
node benchmarks/layout.mjs
python -m unittest discover -s tests -v
python -m pip install playwright==1.51.0
python -m playwright install chromium
python tools/browser_test.py
python tests/browser_e2e.py
```

[Actions](https://github.com/Yeargao/group-collaboration-project/actions) provides exact-commit test results. See [requirements](REQUIREMENTS.md), [architecture](ARCHITECTURE.md), [source provenance and feature matrix](docs/porting.md), [test evidence](TEST_EVIDENCE.md), and [limitations](BLOCKERS.md).

## Collaboration tool

The existing `groupctl`, `.group/`, and eight `specs/` documents remain here. Group ID and member records have not been replaced by those of the other repository. Follow [AGENTS.md](AGENTS.md) (also available as GEMINI.md) for SYNC/PUB/REV/INT/TEST/STATUS/FINAL. Dispatcher changes are out of scope.

```bash
python -m groupctl --help
python -m groupctl identity YOUR_REGISTERED_PERSON_ID
python -m groupctl sync
python -m groupctl status
```

Use personal branches and real participant identities. Do not claim group acceptance or finalization until actually performed. The collaboration client is a partial implementation; the AI agent performs review, actual test execution, conflict resolution, semantic checks and finalization steps as described in the specifications.

The primary editor uses bounded full-graph routed candidate scoring; see [quality review](docs/quality-review.md). Large graph placement uses a bounded fallback; exact visible routes are cached in saved JSON.

Additional primary editor controls: Undo/Redo, selection-based keyboard movement (focus canvas), confirmed state/edge deletion, zoom, pan, and region toggle. Import either a saved v1 document or `{version:1,graph:{nodes,regions,edges}}` (initial layout only for graph-only input). Run `node benchmarks/quality.mjs` for common actual-route comparisons and sparse 100/200/500-node placement. Scenario fixtures are authored representative state machines, not externally validated UML exports.

Renderer handoff: [proposed contract](docs/renderer-contract.md), [graph-only sample](fixtures/renderer-input.json), `src/integration.js` (createDocument/exportGeometry). Human review and collaboration steps: [review handoff](docs/review-handoff.md).

### Direct opening and startup recovery
Open `index.html` directly in a modern browser (including `file://`), or use the recommended HTTP server. The primary editor loads the checked-in classic bundle `dist/editor.bundle.js`; no npm installation is needed to use it. Keep the full repository together. The alternative `/smd/` editor still requires HTTP. For source changes run `npm run build`; CI checks bundle freshness with `npm run check:bundle`. The status line reports startup errors. A valid empty saved diagram is preserved; **Load sample** opens a sample without overwriting saved data until Save JSON. Corrupt saved data is not erased. Run `python tools/standalone_test.py` to verify direct opening.
