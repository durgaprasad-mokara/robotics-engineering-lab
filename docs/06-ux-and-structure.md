# Interface and folder structure

## Bench, desktop

```
+----------------------------------------------------------------------+
| Logo   Bench Components Circuits Calculators Academy ...  Project Save|
+-----------+------------------------------------------+---------------+
| Search    | Run Stop Reset  status   Undo Redo  View | Code | Part | |
| Parts by  |                                          | Assistant     |
| category  |              3D bench                    |               |
|           |                                          | Editor or     |
|           +---------------- drag to resize ----------+ part details  |
|           | Checks 2 | Serial | Surroundings | Wires| or chat       |
|           | findings, output, sliders or wire list   |               |
+-----------+------------------------------------------+---------------+
```

## Bench, phone

```
| Logo                 Save |
| Bench Components Circuits > |
| Run Stop Reset  status    |
|        3D bench           |
| Checks Serial Code ... >  |
|   selected panel          |
```

## Component page and lesson

```
| List  | Name, maker     [Add] |     | Days | Day 4: title        |
|       | 3D model with pins    |     |  1 v | goals               |
|       | Trust statement       |     |  2 v | English Telugu Hindi|
|       | About Pinout Ratings  |     |  3   | text, practical     |
|       | Use and faults, Ask   |     |  4   | quiz, I have finished|
```

## Interaction rules

- Click a pin, then another pin, to join them. The Wires tab does the same with two lists.
- A dangerous connection is allowed but flagged at once, and power stays off. Learners see why it is wrong.
- Editing code stops wiring changes from overwriting it. Regenerating keeps the old version.
- Unavailable features say why, or are not shown.

## Folders

```
app/                  Next.js pages and the assistant route
src/engine/           parts, nets, validate, codegen, sketch, world, circuit, calc, lessons, templates
src/state/store.ts    application state
src/platform/         storage, ai, voice, download, claude (host services)
src/ui/               React components and app.css
supabase/migrations/  database schema
tests/                engine, schema and browser tests
docs/                 these documents, also shown in the app
scripts/              page and document builds
```
