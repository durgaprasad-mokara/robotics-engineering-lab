# Research, comparison and feasibility

Researched 23 December 2026.

## Main conclusion

**Do not build an ESP32 emulator.** Three products already do this, and two appeared on Espressif’s developer blog in 2026. Compete on what they do not lead with: electrical safety checks, teaching, Telugu and Hindi, and industrial projects.

## What each product offers

| Product | Strength | Gap we can fill |
|---|---|---|
| [DeltaV Lab](https://lab.deltav.in/) (your reference) | Seven free electrical labs: motor control, switchgear, machines, wiring, measurement, VFD and PLC. Fault finding with a multimeter | Its site today shows electrical labs, not an ESP32 course |
| [Wokwi](https://docs.wokwi.com/guides/esp32) | Simulates most of the ESP32 family with virtual Wi-Fi. Free community plan; hobby plan listed at €7 a month | Not mainly a wiring safety tool |
| [Velxio](https://developer.espressif.com/blog/2026/07/velxio-browser-based-esp32-simulation/) | Real compile, QEMU emulation, ngspice for analog. Can be self-hosted. Core is AGPLv3 | AGPL terms affect how you can combine it with your own product |
| [Cirkit Designer](https://developer.espressif.com/blog/2026/10/cirkit-esp32-s3-browser-simulation/) | ESP32 and ESP32-S3 firmware runs inside the browser | No licence or embedding interface is stated |
| [Tinkercad Circuits](https://en.wikipedia.org/wiki/Tinkercad) | Easiest start for Arduino Uno and micro:bit | [No ESP32](https://macmyths.com/how-to-add-esp32-in-tinkercad/) |
| [Proteus VSM](https://www.labcenter.com/simulation) | Mixed SPICE and microcontroller simulation with debugging | Desktop first |

## Other tools

These notes come from general knowledge and were not checked in this round.

| Tool | Role | Use here |
|---|---|---|
| Simulink, LabVIEW | Control and measurement for professionals | Do not compete |
| KiCad, EasyEDA | Schematic and PCB | Export to KiCad later |
| Fusion | Mechanical CAD | Import GLB files made from STEP |
| Fritzing | Breadboard drawings | The wiring view covers this |
| Node-RED, Arduino Cloud, AWS IoT | Data flows and device cloud | Connect by MQTT later |

## Feature comparison

Yes, no and part describe each tool’s main purpose, as described on the pages above. “?” means not confirmed.

| | EngineeringVerse now | Wokwi | Velxio | Tinkercad | DeltaV |
|---|---|---|---|---|---|
| ESP32 | Logic only | Yes | Yes | No | ? |
| Runs compiled firmware | No | Yes | Yes | Yes | No |
| Refuses unsafe power and logic levels | Yes | ? | ? | ? | ? |
| 3D bench | Yes | No | ? | No | ? |
| Generates code from wiring | Yes | ? | AI, paid | No | No |
| Telugu and Hindi lessons | 5 days | ? | ? | ? | ? |
| RS-485 and Modbus | Yes | ? | ? | No | Part |

## Feasibility

| Request | Verdict | Reason |
|---|---|---|
| 3D bench and wiring checks | Proven | Running in this build |
| Flash from the browser | Feasible | [esptool-js](https://www.npmjs.com/package/esptool-js) works in Chrome and Edge 89 or later. Not in Firefox or Safari |
| Compile in the app | Feasible | arduino-cli works, but needs a sandboxed server and several GB of tools |
| Emulate firmware | Integrate, do not build | See above |
| Telugu and Hindi voice | Feasible | [Sarvam](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/realtime-streaming.md) offers streaming recognition with partial results. It states under 250 ms; measure this yourself |
| Thousands of verified parts | Slow | Someone must check each part. At 30 minutes a part, 1,000 parts take about 500 hours |
| Product photographs | Needs permission | Use maker press images with permission, or photograph your own parts |
| Railway bridge strain model | Teaching only | It must never be presented as structural analysis |

## Findings that change the design

1. **India’s 865 MHz rules changed in 2021.** The [2021 rules](https://www.thc.nic.in/Central%20Governmental%20Rules/use%20of%20low%20power%20Equipment%20in%20the%20frequency%20band%20865%20to%20868%20MHz%20for%20Short%20Range%20Devices%20Exemption%20from%20Licence%20Rules,2021.pdf) replace the 2005 rules and set limits by device class, for example 25 mW ERP with a 1 % duty cycle. Many guides still quote 1 W and 4 W ERP from the [older order](https://dot.gov.in/sites/default/files/Clarification%20ETA%20865-867%20MHz.pdf). Confirm your class with WPC before selling a product.
2. **ESP32-WROOM-32 is “not recommended for new designs”**, says [Espressif’s datasheet](https://documentation.espressif.com/esp32-wroom-32_datasheet_en.html). It is fine for learning. Use a current module in products.
3. **MPU-6050 is end of life.** [TDK](https://invensense.tdk.com/?p=559) suggests ICM-42670-P.
4. **The common MAX485 module is a poor match for ESP32.** It needs 5 V and its output can exceed the GPIO limit. The projects use MAX3485.
