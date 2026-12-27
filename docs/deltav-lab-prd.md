# DeltaV Lab — Product Requirements & Architecture (PRD)

**Module:** DeltaV Lab – Virtual Electrical Engineering Lab (within EngineeringVerse AI)  
**Tagline:** *"The electrical lab you can open at home."*

## 1. Overview & Goals
DeltaV Lab is a browser-based interactive electrical engineering and industrial automation laboratory integrated into EngineeringVerse AI. Learners identify components, build DIN-rail control panels, wire terminals using Indian colour conventions, run deterministic control-logic and continuity simulations, take virtual multimeter measurements, inject faults, complete 210 missions, and pass 45 level quizzes.

## 2. Standards & Indian Wiring Conventions
- **IEC 81346:** Reference designation systems (`Q` switching, `F` protection, `K` contactors/relays, `S` pushbuttons/switches, `H` lamps, `M` motors, `X` terminals, `G` supplies).
- **IEC 60617:** Graphical symbols for electrical diagrams.
- **IEC 60898:** MCBs for overcurrent protection.
- **IEC 61008:** RCCBs without integral overcurrent protection.
- **Indian Colour Code:**
  - `R Phase`: Red (`#ef4444`)
  - `Y Phase`: Yellow (`#eab308`)
  - `B Phase`: Blue (`#3b82f6`)
  - `Neutral`: Black (`#1e293b` / `#64748b` outline)
  - `Earth`: Green/Yellow (`#22c55e` / `#eab308` stripe)
  - `Control`: Orange (`#f97316`)

## 3. Curriculum Totals (Exact)
| Lab | Name | Levels | Missions | Quizzes |
|---|---|---:|---:|---:|
| 1 | Motor Control Lab | 5 | 25 | 5 |
| 2 | Switchgear & Protection Lab | 5 | 20 | 5 |
| 3 | Electrical Machines Lab | 5 | 26 | 5 |
| 4 | Wiring & Distribution Lab | 5 | 25 | 5 |
| 5 | Measurements Lab | 5 | 26 | 5 |
| 6 | VFD Lab | 6 | 25 | 6 |
| 7 | PLC & Industrial Automation Lab | 14 | 63 | 14 |
| **Total** | **7 Laboratories** | **45** | **210** | **45** |

## 4. Simulation Model Distinction
1. **Electrical Continuity & Node Potential:** Graph-based union-find / BFS across wires and closed switching paths to determine L1/L2/L3/N/PE potentials, open circuits, and direct phase-to-phase or phase-to-neutral short circuits.
2. **Deterministic Control Logic:** Explicit state-machine evaluation of MCB, E-Stop, Stop NC, Start NO, Contactor K1/K2 coils, NO/NC auxiliary contacts (self-holding & interlocks), thermal overload relay (95–96 NC / 97–98 NO), and timer delay.
3. **Visual Animation:** SVG/Canvas rendering of energized wire glow, contactor pull-in, indicator lamps, and 3-phase motor shaft rotation (simplified 1448 RPM educational model, not a full electromagnetic FEA/SPICE motor model).

## 5. Database & Auth Architecture
- Guest progress is stored in `localStorage` (`deltav_lab_v1`) and migrated on Google OAuth sign-in.
- Supabase PostgreSQL schema (`supabase/migrations/0002_deltav_lab.sql`) defines all 17 relational domain/user tables with Row Level Security.
