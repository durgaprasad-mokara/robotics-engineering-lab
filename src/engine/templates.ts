import { defaultProps } from './parts';
import type { Bench, Inst, Wire } from './types';

export interface Template {
  id: string; name: string; problem: string; requirements: string[]; test: string; calibrate: string; deploy: string;
  bench: Bench;
}

type P = [id: string, partId: string, x: number, z: number, rot?: number, props?: Record<string, number>];
/** Wires are written as "esp.3V3 bme.VCC". */
const mk = (parts: P[], wires: string[]): Bench => ({
  parts: parts.map(([uid, partId, x, z, rot = 0, props = {}]): Inst => ({ uid, partId, x, z, rot, props: { ...defaultProps(partId), ...props } })),
  wires: wires.map((w, i): Wire => {
    const [a, b] = w.split(' ').map((s) => { const k = s.indexOf('.'); return { uid: s.slice(0, k), pin: s.slice(k + 1) }; });
    return { id: `w${i}`, a: a!, b: b! };
  }),
});
const E = 'esp32-devkit-v1';

export const TEMPLATES: Template[] = [
  {
    id: 'blink', name: 'Blink an LED', problem: 'Prove the board, cable and toolchain work before anything else.',
    requirements: ['LED current under 20 mA', 'Blink once per second'], test: 'The LED turns on and off once per second and the serial monitor prints each change.', calibrate: 'None needed.', deploy: 'Upload over USB.',
    bench: mk([['esp', E, 0, 0], ['r1', 'resistor', 40, -14, 0, { ohms: 220 }], ['led', 'led-red', 58, -14]], ['esp.D23 r1.1', 'r1.2 led.A', 'led.K esp.GND']),
  },
  {
    id: 'climate', name: 'Climate monitor with display', problem: 'Show temperature, humidity and pressure on a local display.',
    requirements: ['Refresh every 2 seconds', 'All parts on one I²C bus at 3.3 V'], test: 'Breathe on the sensor: humidity should rise within a few seconds.', calibrate: 'Compare with a trusted thermometer after 20 minutes and note the offset.', deploy: 'Mount the sensor away from the ESP32, which warms the air near it.',
    bench: mk([['esp', E, 0, 0], ['bme', 'bme280', 48, -16], ['oled', 'ssd1306', 52, 20]], ['esp.3V3 bme.VCC', 'esp.GND bme.GND', 'esp.D21 bme.SDA', 'esp.D22 bme.SCL', 'esp.3V3 oled.VCC', 'esp.GND oled.GND', 'esp.D21 oled.SDA', 'esp.D22 oled.SCL']),
  },
  {
    id: 'tank', name: 'Tank level with pump relay', problem: 'Measure water level without contact and start a pump when it is low.',
    requirements: ['ECHO reduced from 5 V to 3.3 V', 'Relay switches with hysteresis'], test: 'Move the distance slider past the limit and check the relay changes once, not repeatedly.', calibrate: 'Measure the empty distance and the full distance, then map them to 0 and 100 %.', deploy: 'Use a waterproof sensor in a real tank. Have an electrician wire any mains pump.',
    bench: mk([['psu', 'psu-5v', -54, 6], ['esp', E, 0, 0, 0, { usb: 0 }], ['us', 'hc-sr04', 58, -30], ['r1', 'resistor', 40, -4, 0, { ohms: 1000 }], ['r2', 'resistor', 40, 6, 0, { ohms: 2000 }], ['rel', 'relay-1ch', 66, 34]],
      ['psu.+ esp.VIN', 'psu.- esp.GND2', 'psu.+ us.VCC', 'psu.- us.GND', 'esp.D26 us.TRIG', 'us.ECHO r1.1', 'r1.2 esp.D27', 'r1.2 r2.1', 'r2.2 psu.-', 'psu.+ rel.VCC', 'psu.- rel.GND', 'esp.D25 rel.IN']),
  },
  {
    id: 'radar', name: 'Radar presence detection', problem: 'Detect a person who is sitting still, which PIR sensors miss.',
    requirements: ['5 V supply able to give over 200 mA to the radar', 'LED shows presence'], test: 'Sit still for one minute. The output should stay on.', calibrate: 'Lower gate sensitivity until an empty room reads clear.', deploy: 'Avoid pointing it at fans or curtains.',
    bench: mk([['psu', 'psu-5v', -54, 6], ['esp', E, 0, 0, 0, { usb: 0 }], ['rad', 'hlk-ld2410c', 52, 22], ['r1', 'resistor', 40, -20, 0, { ohms: 330 }], ['led', 'led-red', 58, -20]],
      ['psu.+ esp.VIN', 'psu.- esp.GND2', 'psu.+ rad.VCC', 'psu.- rad.GND', 'rad.OUT esp.D27', 'rad.TX esp.RX2', 'rad.RX esp.TX2', 'esp.D23 r1.1', 'r1.2 led.A', 'led.K esp.GND']),
  },
  {
    id: 'modbus', name: 'RS-485 Modbus energy meter', problem: 'Read voltage, current and power from a DIN-rail meter over RS-485.',
    requirements: ['Modbus RTU at 9600 baud, slave 1', 'CRC checked on every reply'], test: 'Change the simulated voltage and check the printed value follows. Then remove the B wire and check the timeout message.', calibrate: 'Compare with a clamp meter at two different loads.', deploy: 'Use shielded twisted pair, 120 Ω at each end, and an electrician for the mains side.',
    bench: mk([['psu', 'psu-24v', -98, 8], ['buck', 'lm2596', -50, 8, 0, { vout: 5 }], ['esp', E, 0, 0, 0, { usb: 0 }], ['tr', 'max3485', 58, 4], ['rt', 'resistor', 84, -28, 0, { ohms: 120 }], ['met', 'modbus-meter', 112, 6]],
      ['psu.+ buck.IN+', 'psu.- buck.IN-', 'buck.OUT+ esp.VIN', 'buck.OUT- esp.GND2', 'esp.3V3 tr.VCC', 'esp.GND tr.GND', 'tr.RO esp.RX2', 'tr.DI esp.TX2', 'tr.DE esp.D4', 'tr.RE tr.DE', 'tr.A met.A', 'tr.B met.B', 'rt.1 tr.A', 'rt.2 tr.B']),
  },
  {
    id: 'strain', name: 'Load cell and strain monitor', problem: 'Measure force from a full-bridge strain gauge sensor.',
    requirements: ['24-bit bridge amplifier', 'Tare at start-up'], test: 'Set the load to 0 and then 1 kg and check the reading.', calibrate: 'Tare with nothing on it, add a known mass, then set scale = raw reading ÷ mass.', deploy: 'A learning rig only. Real structural monitoring needs a qualified engineer and certified equipment.',
    bench: mk([['esp', E, 0, 0], ['hx', 'hx711', 56, 6], ['lc', 'load-cell', 74, -40]], ['esp.3V3 hx.VCC', 'esp.GND hx.GND', 'hx.DT esp.D16X', 'hx.SCK esp.D4', 'hx.E+ lc.E+', 'hx.E- lc.E-', 'hx.A- lc.A-', 'hx.A+ lc.A+'].map((w) => w.replace('D16X', 'RX2'))),
  },
  {
    id: 'vibration', name: 'Motor vibration trend', problem: 'Watch a small motor for a change in vibration.',
    requirements: ['Acceleration on three axes', 'Alarm LED above a threshold'], test: 'Raise the tilt slider and check the reading changes.', calibrate: 'Record a healthy baseline for a day, then set the alarm at about twice its level.', deploy: 'Fix the sensor rigidly. This shows trends; it is not a bearing diagnosis.',
    bench: mk([['esp', E, 0, 0], ['mpu', 'mpu6050', 50, 16], ['r1', 'resistor', 40, -20, 0, { ohms: 330 }], ['led', 'led-red', 58, -20]], ['esp.3V3 mpu.VCC', 'esp.GND mpu.GND', 'esp.D21 mpu.SDA', 'esp.D22 mpu.SCL', 'esp.D25 r1.1', 'r1.2 led.A', 'led.K esp.GND']),
  },
  {
    id: 'lora', name: 'LoRa remote sensor', problem: 'Send temperature from a place with no Wi-Fi.',
    requirements: ['865 MHz radio with antenna fitted', 'Short messages to limit airtime'], test: 'The serial monitor lists each packet. A second node is needed to test reception.', calibrate: 'None needed.', deploy: 'Check India’s current 865 – 868 MHz rules on power and duty cycle with WPC. This is plain LoRa, not LoRaWAN.',
    bench: mk([['esp', E, 0, 0], ['rf', 'rfm95w', 54, 4], ['ant', 'antenna-865', 62, -30], ['dht', 'dht22', -52, 6]],
      ['esp.3V3 rf.VCC', 'esp.GND rf.GND', 'esp.D18 rf.SCK', 'esp.D19 rf.MISO', 'esp.D23 rf.MOSI', 'esp.D5 rf.NSS', 'esp.D27 rf.RST', 'esp.D26 rf.DIO0', 'rf.ANT ant.RF', 'esp.3V3 dht.VCC', 'esp.GND2 dht.GND', 'dht.DATA esp.D32']),
  },
  {
    id: 'servo', name: 'Servo control from a knob', problem: 'Move a joint to match a control knob, the first step in robotics.',
    requirements: ['Servo on its own 5 V supply', 'Grounds joined'], test: 'Turn the knob slider and watch the horn follow.', calibrate: 'Find the pulse widths for exactly 0° and 180° on your servo.', deploy: 'Add end stops in software so the servo never stalls.',
    bench: mk([['psu', 'psu-5v', -54, 6], ['esp', E, 0, 0, 0, { usb: 0 }], ['srv', 'sg90', 56, 18], ['pot', 'pot-10k', 50, -22]], ['psu.+ esp.VIN', 'psu.- esp.GND2', 'psu.+ srv.VCC', 'psu.- srv.GND', 'esp.D13 srv.SIG', 'esp.3V3 pot.2', 'esp.GND pot.1', 'pot.W esp.D34']),
  },
];
export const EMPTY: Bench = { parts: [], wires: [] };
