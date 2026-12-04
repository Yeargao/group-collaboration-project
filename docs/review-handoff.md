# Review handoff — human checks still required

The feature branch is an AI-assisted implementation proposal. It is not a fabricated collaboration event or FINAL submission. Do not impersonate another member or use source-repository aliases. Existing AGENTS.md, specs and group membership remain authoritative.

## Three-human / three-agent review

1. Each actual member runs their local client with their own registered identity, reads all specs, and issues SYNC and STATUS.
2. Agree responsibilities: layout/benchmark, hierarchy/routing, editor/persistence/integration. The roles are proposals, not assignments to an unconfirmed person.
3. Inspect the feature branch and exact CI results. Publish actual work through PUB, review actual published change IDs through REV, integrate through INT only when interface and semantic checks pass. Use TEST to publish real evidence.
4. Agree the proposed renderer contract with the upstream and rendering groups; request a real external model and record actual feedback.
5. Only after group review, merge the accepted work to main, verify the canonical CI, and use FINAL per specs. FINAL requires explicit human confirmation of the candidate report.

## Concrete visual checks

- Import fixtures/renderer-input.json; confirm the diagram is understandable before any dragging.
- Import order fulfilment, device controller and transport supervisor graphs from fixtures/uml-scenarios.js; inspect direction, branch grouping, unrelated region avoidance, arrow heads, shared lanes and visibility at fit view and zoom.
- Drag a nested state and a waypoint; collapse and expand its parent twice; verify unchanged unrelated state positions and restored internal geometry.
- Save while collapsed, close the browser, reopen and expand; compare the saved JSON and exact route geometry.
- Try keyboard selection, move, undo/redo, zoom, pan and confirmed state/edge deletion; check seven target viewport widths. Record any inaccessible operation or visual issue, not just a general pass.
- Review dense graphs and the bounded fallback. Do not claim optimality or dense 500-node performance.

No human review, cross-group agreement or official submission has been recorded by this change.
