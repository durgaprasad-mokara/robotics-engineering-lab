# EngineeringVerse AI

A virtual electronics bench: wire an ESP32 and sensors in 3D, have the wiring checked, generate Arduino firmware from it, and run that firmware against the virtual circuit. It also has a component library, a circuit solver, calculators, a 30-day course in English, Telugu and Hindi, and an AI tutor.

Read `docs/01-status-and-scope.md` first. It says what works and what does not.

## Run it

You need Node.js 20 or later.

```bash
npm install
npm run dev        # http://localhost:3000
```

Everything except the assistant works without keys.

## Environment

Copy `.env.example` to `.env.local`.

| Variable | Needed | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | For the assistant | Read only by the server |
| `ANTHROPIC_MODEL` | No | Default `claude-sonnet-5-6` |

## Commands

| Command | Does |
|---|---|
| `npm run typecheck` | Strict TypeScript check |
| `npm test` | All unit, solver and database tests |
| `npm run build` | Production server build |
| `npm run docs` | Rebuild the in-app documents after you edit `docs/` |
| `npm run build:page` | Static version in `page/`, no server needed |
| `python3 tests/e2e.py` | Browser test of `page/` on port 8123. Needs Playwright |

## Put firmware on a real board

1. Press **Save .ino** in the Code panel.
2. In Arduino IDE, install the ESP32 boards package (core 3.x) and the libraries named at the top of the file.
3. Choose **DOIT ESP32 DEVKIT V1** and upload.
4. Compare the serial output with the app, at 115200 baud.

The app does not flash boards yet.

## Before you publish it

Add sign-in and a shared rate limit to `/api/assistant`. Without them, anyone who finds the address can spend your API credit.

## Known dependency notice

`npm audit` reports issues in the copy of DOMPurify inside `monaco-editor`, with no fixed release at the time of writing. The app sanitises its own text with a patched DOMPurify and gives the editor only your code. Update `monaco-editor` when a fix appears.

# robotics-engineering-lab
