# Source provenance and feature coverage
Original teacher-facing destination: Yeargao/group-collaboration-project. Source: [Yeargao/smd-layout-team integration proposal](https://github.com/Yeargao/smd-layout-team/tree/1bc44df6d758e1443a546c3d6e21188983667c7d), newer than its main branch (69f5b0b31aa72e0003cc6cba156ccb894e45de49). Imported the executable application, fixtures, tests and original technical reports, without replacing destination group metadata, identities, existing events or history. Original source reports describe source-specific tests and proposed roles; they are not proof of real teamwork at the destination. The source repository itself is unchanged.

| Feature | Primary implementation |
|---|---|
| Smart layout, cycles, dummy vertices, candidate search | src/layout.js |
| Nested region creation and growth | src/editor.js, src/hierarchy.js |
| Node dragging, click-to-connect | src/editor.js |
| Insert/delete/drag/reset edge waypoints | src/editor.js |
| Orthogonal/parallel/reverse/self-loop routing | src/routing.js |
| Dotted regions, collapse/expand preserving coordinates | src/hierarchy.js, src/editor.js |
| JSON import validation, file/local save and restore | src/storage.js, src/editor.js |
| Fit view | src/editor.js |
| 15 layout benchmark cases and source unit tests | tests/layout-benchmark.mjs, tests/*.test.js |
| Source Chromium E2E | tools/browser_test.py |
| Destination's earlier editor and regressions | smd/, tests/smd.test.mjs, tests/browser_e2e.py |

The primary and alternative layout metrics use different definitions (straight-line proxy vs routed segments); do not compare their aggregate values as if identical. Both suites must pass on the same destination commit. The source AGENTS/GEMINI instructions assume a different CLI contract, so the destination instructions remain authoritative and GEMINI.md mirrors them.
