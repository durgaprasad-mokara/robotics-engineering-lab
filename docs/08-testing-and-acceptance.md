# Testing and acceptance

**This build is not 10/10.** Your criteria say not to claim that until every line has been tested, and several lines need hardware, a microphone or an account.

## Automated tests

| Command | Covers |
|---|---|
| `npm test` | Checker, generator, runner, solver against ngspice, calculators, lessons, database rules |
| `python3 tests/e2e.py` | Real browser: pin clicks, dragging, danger block, saving, phone width |
| `arduino-cli compile` | Generated sketches build for the ESP32. Run by hand |

## Your acceptance list

| Requirement | State |
|---|---|
| **A** Component search works | Pass |
| Images load | **Not built:** 3D models only |
| Pinouts are correct | Compared with published pinouts; confirm on your own board |
| Specifications are sourced | Pass for 10 parts; the ESP32 board and buck converter are partly sourced; the rest are marked |
| AI explanations are relevant | **Not tested** |
| **B** Telugu, Hindi and English voice | **Not tested:** needs a microphone |
| Interrupt, stop and resume | Built, **not tested** with audio |
| Context persists | Within a visit; not saved between visits |
| **C** Models load, rotate, zoom, place, connect, save | Pass |
| **D** Pin and voltage validation, invalid wiring flagged | Pass |
| Wiring diagram matches the assembly | Pass: both use the same data |
| **E** Code editing and error display | Pass |
| Compilation | **Not in the app.** Generated code compiled outside it |
| Simulation for supported devices | Pass |
| Real flashing verified | **Not built** |
| **F** Lessons, quizzes, progress | Pass for days 1 to 5 |
| Tasks tracked | **Not built** beyond lesson completion |
| **G** Projects created, restored, exported | Pass |
| **H** Code is isolated | Pass: interpreted, no page access |
| API keys protected | Pass: server only |
| User access controlled | Database rules pass; sign-in **not built** |
| Hardware needs permission | Browser prompt; **not tested** on a device |

## Manual checks for you

1. Compare the DevKit V1 pin labels in the app with the print on your board.
2. Flash the LED project with Arduino IDE. The serial output should match the app.
3. Build the tank project divider. Measure the midpoint before you connect the ESP32: it must be 3.3 V or less.
4. Ask the assistant one question in each language, then press Speak while it is talking.
5. Read the Telugu text for days 1 to 5 and mark anything unnatural.

## Rule for every new feature

It needs a test that fails without it, a line in `CHANGELOG.md`, and no control that does nothing.
