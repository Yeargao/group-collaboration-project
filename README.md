# Group Collaboration Software — educational starter implementation

This is a **partial implementation / starter project**, not a verified full submission of the v0.1 specification. The authoritative eight specification files are in `specs/`. Python 3.10+ and Git are required; a GitHub remote named `origin` is required for publishing.

## Current SMD assignment
The new SMD editor is in `smd/`. Run `python -m http.server 8000` from the repository root and open http://localhost:8000/smd/. See REQUIREMENTS.md and ARCHITECTURE.md for acceptance and graph API. The previous example parser branches are not the SMD assignment.
Run `node --test tests/smd.test.mjs`, `node benchmarks/layout.mjs`, and `python -m unittest discover -s tests -v`. Browser E2E requires Playwright (see CI).
 
## Quick start (PowerShell)

```powershell
python -m groupctl --help
python -m groupctl init --group G-12
python -m groupctl member P17 Alice
python -m groupctl identity P17
# commit/push the .group metadata and configure GitHub origin
# create a personal branch: git switch -c people/P17/parser
python -m groupctl status
python -m groupctl sync
```

For a finished coherent change, inspect and commit it first, then:

```powershell
python -m groupctl pub --summary "Implement parser" --test "python -m unittest discover -s tests"
python -m groupctl inspect C-xxxxxxxx
python -m groupctl integrate C-xxxxxxxx
```

To publish an event, create a JSON payload with the event-type-specific fields from `specs/03_event_format_contract.md`, then:

```powershell
python -m groupctl record review review_payload.json --push
```

## Important limitations

- `groupctl` provides mechanical primitives; the AI agent must do actual code review, test execution, conflict resolution, and semantic verification.
- `sync` fetches remote event trees and tracks newly observed IDs locally; AI semantic review and verification are still required.
- `pub` requires a previously committed clean worktree and does not itself run tests or scan secrets. The agent must perform those steps.
- `integrate` merges but does not automatically run tests, create integration records, or push the integrated branch.
- `record` checks required fields and common value types; full schema validation and real collaboration acceptance remain pending.
- `FINAL` is documented in `AGENTS.md` but not yet automated by the CLI.
- Fetched remote branch events are discovered without merging unrelated feature code.

Do not claim the teacher's 15-step demonstration is complete until it has been exercised with three clones and GitHub, including a real conflict and finalization.
