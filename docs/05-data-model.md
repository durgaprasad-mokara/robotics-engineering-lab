# Data model

The full schema is in `supabase/migrations/0001_core.sql`. It runs on Postgres in the tests. It has not been applied to a Supabase project.

## Tables

```
manufacturers 1-n components 1-n component_revisions
                       |-- sources
                       |-- component_specs  (verified needs a source)
                       |-- component_pins
auth.users 1-1 profiles
     |-- projects 1-n code_versions
     |          1-n project_tasks  (confirmed_done_at)
     |-- lesson_progress  (confirmed_done_at, best_quiz)
     |-- conversations 1-n messages
```

## Rules enforced by the database

| Rule | How |
|---|---|
| A rating cannot be “verified” without a document | Check constraint `verified_needs_source` |
| Users see only their own work | Row level security on every user table |
| Only editors change the library | `is_editor()` policy |
| Users cannot promote themselves | No update right on `is_editor` |
| Tasks are not complete until the user confirms | `confirmed_done_at` is empty until then |

## Component record

In code this is `PartDef` in `src/engine/types.ts`.

| Field | Purpose |
|---|---|
| `trust`, `trustNote`, `sources` | How far ratings were checked, and against what |
| `pins[]` | Kind, role, GPIO, supply range, `vMax`, `vHigh`, boot and ADC flags |
| `mA` | Typical and peak current, minimum supply |
| `source`, `regulator` | Makes a part a supply or a converter |
| `internal` | Pins joined inside the part |
| `dims`, `body` | Size and shape for 3D |
| Text fields | Definition, working, uses, limits, safety, faults, exercise |

## Adding a component

1. Read the supply range, absolute maximum, logic levels and current in the maker’s datasheet.
2. Add the record in `parts.ts` with its source.
3. Set `trust: 'datasheet'` only if every rating has a source. A test enforces this.
4. Add behaviour in `world.ts` and code in `codegen.ts` if the part should run.
5. Compile the generated sketch with arduino-cli.
