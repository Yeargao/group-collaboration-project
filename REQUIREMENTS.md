# SMD requirements and acceptance
Source: professor's assignment in the shared chat; smart initial placement is specifically emphasized.
- Layout: compare deterministic candidate orders and orientations; count crossings, obstructions, overlaps, edge length and bends. Preserve logical edge directions even for cycles.
- Editor: move nodes, add nodes/edges, edit bend points, dotted hierarchical regions and right-click collapse/expand; unrelated nodes must retain coordinates.
- Persistence: save complete versioned graph and geometry, load without recomputation; preserve hidden geometry and original logical endpoints.
- Integration: JSON graph contract and pure layout API; no process algebra parser or UML symbol styling required.
- Validation: automated invariants, benchmark baseline comparison, browser interaction and real group collaboration. No claim of human validation until performed.

## Feature parity with the source integration proposal
Primary editor must retain nested region creation, click-to-connect, waypoint insertion/deletion/reset, fit view, strict validation, browser-local and downloadable save, parallel/reverse/self-loop routing, and all existing source tests. Alternative editor remains available and tested.

Follow-up: common full-route candidate evaluation, saved visible route cache, graph-only import, bounded large placement, undo/redo, confirmed state/edge deletion, viewport controls and primary responsive test coverage. Region deletion is not required and remains disabled. Human and cross-group acceptance are separate.

Renderer integration proposal: graph-only import and plain JSON geometry export with both logical and projected endpoints. External groups must confirm the contract with actual source models. Human visual and group acceptance remain separate.
