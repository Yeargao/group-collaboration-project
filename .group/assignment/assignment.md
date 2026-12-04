# Group Assignment — SMD layout
Build a smart initial layout for hierarchical state machine diagrams, prioritizing edge crossings. Support node movement/reordering, edge route editing, new nodes and edges, dotted regions, right-click collapse/expand to a normal circle, unchanged external node positions, and exact saved-layout restoration without re-running layout. Rendering of detailed UML symbols and labels is outside scope.
Use the existing groupctl/AGENTS collaboration protocol. Proposed division (confirm among actual members): layout/benchmark; editor/routing; hierarchy/persistence/integration. No dispatcher changes.

The primary editor is at the repository root. Source interface and feature coverage are in docs/interfaces.md and docs/porting.md; the alternate editor remains in smd/. Use actual destination membership, not source P01/P02/P03 aliases unless registered and agreed.
