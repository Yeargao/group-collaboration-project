# Proposed renderer handoff (v1)

This is a proposal for actual inter-group review, not a claim of agreed integration.

Upstream supplies a graph with stable state, region and transition IDs, explicit parentId (null at root), acyclic containment, and actual state endpoints. Example: fixtures/renderer-input.json. Load it through the editor or call the dependency-free ES module:

```js
import {createDocument, exportGeometry} from './src/integration.js';
const doc = createDocument(graph);
const display = exportGeometry(doc);
```

The exported object contains the full original graph plus visible nodes, regions and edges. Nodes report centers and dimensions; region bounds use top-left x/y and width/height; edge points include endpoints and bends. Each visible edge contains both original source/target and projected visibleSource/visibleTarget. Hidden nodes and original edges are not deleted. All geometry uses global SVG coordinates. The output is plain JSON and does not mutate the saved document.

The renderer should use the coordinates and paths without running its own placement. Detailed UML shapes, text, port requirements, variable node sizes and external parser conventions are outside the current circle prototype; negotiate an additive versioned contract before using them. The graph-only input generates placement once; importing a saved layout does not regenerate it.

Acceptance: the upstream group sends a real hierarchical model; the rendering group renders this output; compare endpoints and region membership; collapse/expand and reload; record exact commits and feedback in the group collaboration protocol.
