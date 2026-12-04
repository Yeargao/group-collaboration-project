# Full-graph quality review

The canonical editor now uses a bounded two-stage selector: retain the previous primary placement, compare rotated and alternative-engine placements, and score actual routes with the same metric. For small graphs try ID, reverse and longest-first edge order. Preserve the winning routing order and cache exact visible geometry by document signature. Old JSON v1 remains accepted; cache is optional. For more than 60 vertices or 100 edges, skip full routed search; above 150 vertices or 500 edges use baseline placement. This is an explicit latency/quality trade-off, not a global optimum. No Graphify index exists in the inspected tree.

Metrics: missing routes, node overlaps and obstructions, strict crossings, deduplicated interior contacts, unintended region incursions, shared length, total length and bends. Contacts at bends are distinct from proper crossings. Region incursions are measured but the router does not yet enforce region boundaries. Comparing both engines uses common primary routing and geometry evaluation, not their incompatible original proxy scores.

Acceptance: automated tests and real human visual review are distinct. Actual group member reviews, interface agreement with other groups and FINAL remain human-controlled; do not fabricate protocol events.
