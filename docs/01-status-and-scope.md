# Status and MVP scope

**The bench works end to end: wire, check, generate firmware, run it. The full 25-module platform is not built.** This version covers the core loop of phases 1, 3, 4, 7, 8 and 9, plus parts of 5, 6, 10 and 14.

## What works now

| Area | Working | How it was checked |
|---|---|---|
| 3D bench | Place, move, rotate, duplicate, align, delete, undo, redo, wire pin by pin | Browser test |
| Wiring checker | About 40 kinds of finding: shorts, reverse polarity, over-voltage, logic levels, shared ground, current budget, I²C, RS-485, boot pins | 36 automated tests |
| Firmware generator | Arduino C++ for 9 starter projects, using only wired pins | All 9 compiled with arduino-cli and the ESP32 core |
| Sketch runner | Runs edited code against the virtual wiring | 58 automated tests |
| Circuit solver | R, L, C, sources, diode, NPN, MOSFET; DC and transient | Compared with ngspice on 8 circuits |
| Library | 26 parts with pinout, ratings, faults and an exercise | Data tests |
| Academy | 30-day plan; days 1 to 5 written in English, Telugu and Hindi | Data tests, browser test |
| Projects | Save, reopen, versions, exported document with parts list | Browser test |
| Assistant | Answers from the bench in three languages; voice in and out | Not yet tested with a live model or microphone |
| Database | Schema with row level security | 5 tests on Postgres; not connected to the app |

## What is not built

- **Real boards:** no flashing. The local version has a USB serial monitor, but it has not been tried on a board.
- **True ESP32 emulation:** the runner follows the logic of a sketch. It has no Wi-Fi, interrupts, tasks or exact timing.
- **Accounts and cloud:** no sign-in or Supabase connection.
- **Manufacturer data:** no photographs or CAD models. Models are drawn by code and labelled illustrative.
- **Later modules:** PCB, PLC and SCADA, gateways, robotics, solar bench, bridge monitoring model, manufacturer directory.
- **Editing:** grouping, breakpoints and formatting.

## Components that still need checking

Ratings for the load cell, potentiometer, button, OLED, LED, relay, servo, resistor, antenna and supplies are typical values. The app marks each one “Ratings not checked”. The energy meter is an invented teaching model.

## MVP definition

The MVP is finished when a learner can open a project, understand it, change it, break it safely, fix it, run it, export it, and then **flash the same firmware to a real ESP32 DevKit V1 and see the same serial output**. Only the last step is missing. It needs your board.
