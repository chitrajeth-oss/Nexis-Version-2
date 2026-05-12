# Work tracking (Workspace OS)

## Hierarchy

`Project` → `Epic` → `Feature` → `Story` → `Task`

- **Project / Epic / Feature:** short labels (nouns or noun phrases).
- **Story / Task:** short, testable statements (outcome-oriented).

## Files

| File | Role |
|------|------|
| `tracker.md` | Living log: decisions, status narrative, what changed. |
| `project-report.csv` | Tabular rollup for spreadsheets / diffs. |
| `project-report.html` | Same data, readable report with counts and progress bars. |

**Rule:** When you change scope or status, update **tracker.md**, **project-report.csv**, and the **`#report-rows` JSON** inside **project-report.html** in the same pass so counts stay aligned.

## Progress reporting policy

- **Brief** updates: any normal reply may mention current focus (one line).
- **Full** progress report: **start of day**, **end of day**, or when the user types **`show progress`** / **`show progress report`**.

## Quick commands

- **`progress now`** — snapshot: active Task, checklist, blockers.
- **`show progress report`** — full rollup + HTML/CSV paths.
- **`show roadmap`** — Project → Epic → Feature only.
- **`daily close`** — outcomes, carryovers, risks; refresh reports.
- **`re-scope`** — trim backlog and redefine done; update tracker.

## Kind values (CSV)

`Project` | `Epic` | `Feature` | `Story` | `Task`

`Progress` is **0–100** (integer). `Status` examples: `Not started`, `In progress`, `Done`, `Blocked`.
