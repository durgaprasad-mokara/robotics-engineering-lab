# System architecture

## Overview

```
Browser
  UI (React)            Bench, Components, Circuits, Academy, Projects
  State (Zustand)       one store, undo history, draft autosave
  Engine (pure TypeScript, no UI)
    parts > nets > validate > codegen > sketch runner
                     circuit solver ^        ^ world (virtual devices)
  Platform adapters     storage, AI, voice, downloads
        |
Next.js server          /api/assistant  (holds the Claude key)
        |
Later                   Supabase | compile service | speech gateway | device agent
```

**The engine has no UI imports.** It can be tested alone, reused on a server, or moved into your existing My Engineering Lab repository.

## Decisions

| Decision | Reason |
|---|---|
| One shared checker and solver | The checker uses the real circuit solver for pin voltages and LED current, not a list of special cases |
| Danger blocks Run | A rule in code, not a dialog that users dismiss |
| Interpreter instead of eval | A sketch cannot reach the page, the network or stored data |
| Plain CSS instead of Tailwind and shadcn/ui | One stylesheet of about 15 kB. Add shadcn when forms and dialogs multiply |
| No Framer Motion or Lucide | Nothing needs them yet |
| Fewer services at first | Python, MQTT, AWS and Docker have no job until compile and device features exist |

## Wiring checker

1. Join pins into nets from wires and in-part links.
2. Find sources. Work through regulators until nothing changes.
3. Check each part’s supply: range, polarity, return path, dropout and heat.
4. Add up average and peak current from loads back to sources.
5. Check signal roles: outputs on outputs, I²C, RS-485, bridge, boot pins, ADC.
6. Solve the circuit with every output high. Compare each pin with its limit.

The assumptions are listed in the app under Checks.

## Firmware and simulation

- **Generator:** reads GPIO numbers from the nets. A device that is not fully wired is left out, with a note.
- **Runner:** parses a subset of Arduino C++ with correct integer widths, then runs on virtual time. Sensors answer only if they are wired and powered.
- **Solver:** modified nodal analysis with Newton-Raphson. Trapezoidal integration after two backward Euler steps.

**Next step for real firmware:** a compile service builds a binary with arduino-cli. The same binary is flashed with esptool-js or sent to an emulator behind one `Simulator` interface.

## AI and voice

```
Microphone > speech recognition > text
  > bench facts (parts, pins, wires, findings, code) + question > Claude > text stream
  > speech synthesis, sentence by sentence > speaker
Pressing Speak: stop audio, cancel the answer, then listen
```

- Claude receives and returns text. Recognition and speech are separate services.
- **Interruption today:** press Speak. The audio stops at once and the conversation keeps its context.
- **Hands-free interruption later:** needs echo cancellation, voice activity detection and a streaming service such as Sarvam through a server that holds its key.
- **Grounding:** the assistant gets the stored facts for parts on the bench, with their trust level. With thousands of parts, search the database first and pass only the matches.

## 3D

- Three.js with React Three Fiber. Frames are drawn only when something changes.
- Pin positions come from the same data as the checker, so the picture and the netlist cannot disagree.
- **Manufacturer CAD later:** STEP to GLB offline, reduce the mesh, record source and licence, and set `model_kind` to `manufacturer_cad`. Until then the label stays “illustrative”.

## Real hardware

| Step | Method |
|---|---|
| Find and open the port | Web Serial. The browser asks the user every time |
| Identify the chip | esptool-js reads the chip type. Refuse if it is not an ESP32 |
| Flash | esptool-js with progress and verification |
| Monitor | Built; untested on a board |
| Other browsers, or offline | A small local agent on 127.0.0.1 with a pairing code, arduino-cli and esptool |

Real and simulated output are in separate tabs and never mixed.

## Security

- The Claude key stays on the server. The route checks origin, size and rate. **Add sign-in and a shared rate limit before you publish the server.**
- AI and document text is sanitised before display.
- A content security policy limits scripts to the app and the editor’s CDN.
- Compile service: one container for each job, no network, read-only toolchain, limits on CPU, memory and time.
- Imported GLB files: check type and size, and parse them in a worker.
