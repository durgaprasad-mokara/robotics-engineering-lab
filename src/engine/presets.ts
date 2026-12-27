export interface Preset { id: string; name: string; about: string; netlist: string }
export const PRESETS: Preset[] = [
  { id: 'divider', name: 'Voltage divider (5 V to 3.3 V)', about: 'Makes an HC-SR04 echo safe for an ESP32. Lower R2 and watch the output fall.', netlist: `* 5 V echo signal reduced to 3.3 V\nV1 echo 0 5\nR1 echo gpio 1k\nR2 gpio 0 2k\n.op` },
  { id: 'led', name: 'LED with series resistor', about: 'A generic red LED model. Read the LED current, then change R1.', netlist: `* GPIO high, 220 ohm, red LED\nV1 gpio 0 3.3\nR1 gpio led 220\nD1 led 0 LED\n.op` },
  { id: 'rc', name: 'RC charging', about: 'Time constant = 10 kΩ × 10 µF = 0.1 s. The output reaches 63 % at 0.1 s.', netlist: `* RC step response\nV1 in 0 PULSE(0 3.3 0 1u 1u 0.5 1)\nR1 in out 10k\nC1 out 0 10u\n.tran 1m 1\n.plot in out` },
  { id: 'bridge', name: 'Wheatstone bridge, quarter', about: 'A 350 Ω bridge with one gauge stretched by 1000 µε. The output is about 2.5 mV from 5 V.', netlist: `* one active gauge: 350 ohm + 0.7 ohm\nV1 ex 0 5\nR1 ex a 350\nR2 a 0 350.7\nR3 ex b 350\nR4 b 0 350\n.op` },
  { id: 'rect', name: 'Half-wave rectifier with smoothing', about: 'A 12 V peak, 50 Hz supply. Increase C1 to reduce ripple.', netlist: `* 50 Hz half-wave rectifier\nV1 ac 0 SIN(0 12 50)\nD1 ac out\nC1 out 0 470u\nR1 out 0 220\n.tran 50u 80m\n.plot ac out` },
  { id: 'npn', name: 'NPN transistor switch', about: 'A 3.3 V GPIO switches a 5 V load. Raise RB until the collector voltage climbs.', netlist: `* low-side switch\nVCC vcc 0 5\nVG gpio 0 PULSE(0 3.3 1m 10u 10u 4m 10m)\nRB gpio b 1k\nRL vcc c 100\nQ1 c b 0 BF=200\n.tran 20u 12m\n.plot gpio c` },
  { id: 'nmos', name: 'Logic-level MOSFET switch', about: 'A MOSFET with a 1.5 V threshold driven from 3.3 V. The gate draws no steady current.', netlist: `* N-channel low-side switch\nVD vdd 0 12\nVG gpio 0 3.3\nRG gpio g 100\nRP g 0 10k\nRL vdd d 47\nM1 d g 0 VTO=1.5 KP=2\n.op` },
  { id: 'lc', name: 'RLC ringing', about: 'A step into a lightly damped LC filter overshoots. Raise R1 to damp it.', netlist: `* ringing near 1.6 kHz\nV1 in 0 PULSE(0 5 0.2m 1u 1u 10m 20m)\nR1 in a 10\nL1 a out 1m\nC1 out 0 10u\n.tran 2u 4m\n.plot in out` },
];
