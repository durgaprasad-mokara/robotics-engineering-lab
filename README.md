# ROBOTICS & IoT LAB (EngineeringVerse AI)

An integrated Robotics, Industrial IoT, Embedded Systems, Electronics, and Automation engineering platform built with Next.js, React, TypeScript, Three.js (`@react-three/fiber`), and Vitest.

Read `docs/01-status-and-scope.md` for architecture notes.

## Core Modules

- **Overview & 10-Slide HD Engineering Showcase** (`src/ui/OverviewView.tsx`, `src/ui/LabHeroCarousel.tsx`) — Central directory of all platform sections with a responsive 16:9 Full HD carousel covering *Robotics + IoT*, *Robotics*, and *Industrial IoT*.
- **3D Bench & Embedded Firmware Simulator** — Wire ESP32/sensors in 3D, validate connections, generate Arduino `.ino` firmware, and run it against the virtual circuit solver.
- **Interactive 3D Engineering Lab & Electronic Components Library** (`src/ui/Interactive3DLabView.tsx`, `src/ui/ElectronicLibraryPanel.tsx`, `src/engine/lab3d/`) — Component catalog, equipment advisor, and interactive 3D industrial water-tank telemetry simulation.
- **Modbus Engineering Studio** (`src/ui/ModbusStudioView.tsx`, `src/ui/modbus/`, `src/engine/modbus/`) —
  - **ModScan32-Inspired Industrial Scanner** (`ModScan32Panel.tsx`): FC 01–06 / 0F / 10, read-only default with explicit write confirmation, poll counters, diagnostics, and CRC-16/MODBUS validation.
  - **Real USB-to-RS485 & Modbus TCP**: Web Serial API support, optional local Windows bridge (`scripts/modbus-agent.mjs`), and `/api/modbus/tcp`.
  - **ElMeasure LG+ 5310 Energy Meter** (`Lg5310Panel.tsx`, `src/engine/modbus/lg5310.ts`): Official 40101–40217 register map with FLOAT32 / Unsigned Long decoding and ABCD/BADC/CDAB/DCBA endianness verification.
  - **Learning Curriculum**: Beginner, Intermediate, and Advanced Modbus topics.
- **Binary-Hexadecimal-Decimal-Base64 Converter & Checksum Analyzer** (`src/ui/DataConverterView.tsx`, `src/engine/converter/`) — Real-time UTF-8 Text, Binary, Hexadecimal, Base64, Decimal, CRC32, MD5, SHA-1, RIPEMD-128, GOST, and Modbus RTU CRC-16 packet inspector.
- **Industrial Hex Analyzer & Endian Converter** (`src/ui/HexAnalyzerView.tsx`, `src/engine/hexAnalyzer/`) — IEEE 754 FLOAT32, INT32/UINT32, INT16/UINT16, ASCII/UTF-8, binary bit-level inspection, and ABCD/DCBA/BADC/CDAB byte/word ordering.
- **Platform Workspace** (`src/ui/PlatformWorkspaceView.tsx`, `src/engine/platform/`) — Unified learning roadmaps, tasks, attendance, timetable, notifications, feedback, and analytics (`supabase/migrations/0005_modbus_studio.sql`, `0006_unified_platform.sql`).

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
