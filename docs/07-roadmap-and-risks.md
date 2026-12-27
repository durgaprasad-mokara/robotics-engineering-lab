# Roadmap, complexity and risks

## Milestones

Effort is for one experienced full-stack developer, in working weeks. These are estimates, not promises.

| Order | Milestone | Finished when | Weeks | Complexity |
|---|---|---|---|---|
| 1 | Real board | One project flashed from the app matches the simulated output | 1 – 2 | Medium |
| 2 | Live voice test | Telugu, Hindi and English each pass 20 spoken questions | 1 – 2 | Medium |
| 3 | Accounts and sync | Work moves between two computers | 1 – 2 | Low |
| 4 | Compile service | Any sketch compiles in the app, in isolation | 2 – 3 | High |
| 5 | Lessons 6 to 30 | Written in three languages and reviewed by engineers | 4 – 6 | Medium, mostly writing |
| 6 | 100 checked parts | Every rating has a source | 3 – 4 | Low, slow |
| 7 | Firmware emulation | A compiled binary runs behind the simulator interface | 3 – 8 | High; depends on a licence |
| 8 | Industrial lab | Gateway and ChirpStack exercises; ladder logic for one pump | 5 – 8 | High |
| 9 | Solar, bridge and robotics labs | One working model each, with limits stated | 6 – 10 | High |
| 10 | PCB export | A bench opens in KiCad with correct nets | 2 – 3 | Medium |

That is roughly 7 to 12 months of work for one person after this build. Choose milestones 1 to 3 first.

## Your spec’s 15 phases

| Phase | State |
|---|---|
| 1 Research and PRD | Done |
| 2 Architecture and database | Designed and tested; not deployed |
| 3 Dashboard and navigation | Navigation done; daily task dashboard not built |
| 4 Component library | 26 parts; no photographs |
| 5 Multilingual agent | Built; needs live testing |
| 6 Voice | Press-to-interrupt built; hands-free not built |
| 7 3D laboratory | Working; no grouping or CAD import |
| 8 Wiring and assembly | Working |
| 9 Code editor | Working; no in-app compile, formatter or debugger |
| 10 Simulation | Circuit solver and logic runner; no emulator |
| 11 Physical ESP32 | Serial monitor only, untested |
| 12 – 13 Industrial, robotics, solar | Starter projects and calculators only |
| 14 Learning and project management | Academy works; task tracking not built |
| 15 Testing and deployment | Automated tests; not deployed |

## Risks

| Risk | Effect | Response |
|---|---|---|
| Scope: 25 modules at once | Nothing gets finished | One milestone at a time, each with an exit test |
| Wrong rating in the library | Someone damages a part | Trust labels, sources required, report button, review by a second person |
| Users trust the checker too much | Unsafe wiring | State assumptions; exclude mains; never use the word “certified” |
| AGPL code mixed in | You may have to publish your source | Get legal advice before using Velxio’s core |
| Telugu or Hindi errors | Learners are misled | Fluent engineers review each lesson |
| Speech is slow or wrong for technical words | Voice feels broken | Measure with real questions; keep typing equal |
| AI invents a pin or rating | Wrong wiring | Facts supplied from data; pin check on all code |
| Cost of AI and speech | Loss for each user | Limits for each account; cache common explanations |
| Two overlapping products | Double maintenance | Decide whether this replaces or joins My Engineering Lab |
| Radio rules | Illegal transmission | Point users to WPC; no claim of compliance |
