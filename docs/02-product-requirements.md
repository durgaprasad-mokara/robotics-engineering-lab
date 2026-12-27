# Product requirements

## Problem

Learners and junior engineers damage parts, or lose days, because wiring mistakes appear only after power is on. Simulators run code well, but few explain electrical danger, and technical teaching in Telugu and Hindi is scarce.

## Users

| User | Needs | First success |
|---|---|---|
| Engineering student | Learn by doing, in their language | Finish day 1 and light an LED |
| IoT developer | Check wiring and get firmware quickly | A Modbus node that compiles |
| Trainer | Safe practicals without hardware | A class runs one project |

## Principles

1. Never let a dangerous connection pass silently.
2. Never show a rating as checked without its source.
3. Never call a simulation real hardware.
4. The user, not the system, marks work complete.

## Requirements

| ID | Requirement | Priority | State |
|---|---|---|---|
| R1 | Wire parts pin by pin in 3D, and by list for keyboard and phone | Must | Done |
| R2 | Refuse to power a bench with a dangerous finding | Must | Done |
| R3 | Generate firmware from actual wiring | Must | Done |
| R4 | Edit and run firmware with serial output | Must | Done |
| R5 | Give every component a full page with sources | Must | Done for 26 parts; photographs missing |
| R6 | Tutor in English, Telugu and Hindi, with interruptible speech | Must | Built; needs live testing |
| R7 | Save and reopen work | Must | Done per browser or artifact account |
| R8 | Flash and monitor a real ESP32 | Must | Next |
| R9 | Accounts and sync | Should | Schema ready |
| R10 | Compile firmware in the app | Should | Planned |
| R11 | Emulate compiled firmware | Should | Buy or integrate, see research |
| R12 | 30 full lessons in three languages | Should | 5 of 30 |
| R13 | PCB, PLC, gateway, robotics and solar labs | Later | Not started |

## Quality targets

- Checker result within 100 ms of an edit on a 30-part bench.
- First view of the bench within 5 seconds on a mid-range laptop.
- Voice reply starts within 1.5 seconds of the end of speech. This is a target, not a measurement.
- Works at 360 px width. Everything except 3D works from the keyboard.

## How to measure success

- Share of new users who run a sketch in their first session.
- Dangerous wiring caught and then fixed.
- Days completed in the academy.
- Boards flashed that match the simulated output.
