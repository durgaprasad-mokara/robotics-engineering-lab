export type Lang = 'en' | 'te' | 'hi';
export const LANGS: { id: Lang; name: string; bcp: string }[] = [{ id: 'en', name: 'English', bcp: 'en-IN' }, { id: 'te', name: 'తెలుగు', bcp: 'te-IN' }, { id: 'hi', name: 'हिन्दी', bcp: 'hi-IN' }];

export interface Quiz { q: string; a: string[]; ok: number; why: string }
export interface Lesson {
  day: number; title: string; goals: string[]; practical: string; assess: string;
  /** Loads this project on the bench. */
  project?: string;
  parts?: string[];
  text?: Record<Lang, string[]>;
  quiz?: Quiz[];
}

/**
 * 30 days at 3 hours a day. Days 1 to 5 are written out in three languages with a quiz.
 * Later days have goals, practical work and an assessment; the AI tutor teaches the theory.
 * Telugu and Hindi text was written by AI and still needs review by a fluent engineer.
 */
export const LESSONS: Lesson[] = [
  {
    day: 1, title: 'Voltage, current and resistance', goals: ['Explain voltage, current and resistance', 'Use Ohm’s law', 'Choose an LED resistor'], project: 'blink', parts: ['resistor', 'led-red'],
    practical: 'Load the LED project. Change the resistor from 220 Ω to 1 kΩ and to 100 Ω and note the LED current each time.', assess: 'Calculate the resistor for 5 mA from 3.3 V with a 1.8 V LED, then prove it in the circuit solver.',
    text: {
      en: ['Voltage is the electrical push between two points, measured in volts. Current is the flow of charge, measured in amperes. Resistance opposes that flow, measured in ohms.', 'Ohm’s law connects them: V = I × R. With 3.3 V across 330 Ω, the current is 3.3 ÷ 330 = 0.01 A, or 10 mA.', 'An LED keeps a nearly fixed voltage of about 2 V. The resistor takes the rest, so it decides the current. Without a resistor, the current rises until something is damaged.', 'Power is P = V × I. It becomes heat, so every resistor has a power rating.'],
      te: ['వోల్టేజ్ అంటే రెండు బిందువుల మధ్య ఉండే విద్యుత్ ఒత్తిడి. దీన్ని వోల్ట్‌లలో కొలుస్తాం. కరెంట్ అంటే విద్యుత్ ప్రవాహం, దీన్ని ఆంపియర్లలో కొలుస్తాం. రెసిస్టెన్స్ ఆ ప్రవాహాన్ని అడ్డుకుంటుంది, దీన్ని ఓమ్‌లలో కొలుస్తాం.', 'ఓమ్ నియమం ఈ మూడింటినీ కలుపుతుంది: V = I × R. 330 Ω రెసిస్టర్‌పై 3.3 V ఉంటే కరెంట్ 3.3 ÷ 330 = 0.01 A, అంటే 10 mA.', 'LED పై వోల్టేజ్ దాదాపు 2 V దగ్గర స్థిరంగా ఉంటుంది. మిగిలిన వోల్టేజ్ రెసిస్టర్‌పై పడుతుంది, కాబట్టి కరెంట్ ఎంత ఉండాలో రెసిస్టరే నిర్ణయిస్తుంది. రెసిస్టర్ లేకపోతే కరెంట్ ఎక్కువై LED గానీ GPIO గానీ పాడవుతుంది.', 'పవర్ P = V × I. ఇది వేడిగా మారుతుంది, అందుకే ప్రతి రెసిస్టర్‌కు పవర్ రేటింగ్ ఉంటుంది.'],
      hi: ['वोल्टेज दो बिंदुओं के बीच का विद्युत दबाव है, जिसे वोल्ट में मापते हैं। करंट आवेश का प्रवाह है, जिसे ऐम्पियर में मापते हैं। रेज़िस्टेंस इस प्रवाह को रोकता है और ओम में मापा जाता है।', 'ओम का नियम इन तीनों को जोड़ता है: V = I × R। 330 Ω पर 3.3 V हो तो करंट 3.3 ÷ 330 = 0.01 A, यानी 10 mA होगा।', 'LED पर वोल्टेज लगभग 2 V पर स्थिर रहता है। बाकी वोल्टेज रेज़िस्टर पर आता है, इसलिए करंट रेज़िस्टर तय करता है। रेज़िस्टर न हो तो करंट बढ़ता जाता है और LED या GPIO खराब हो सकता है।', 'पावर P = V × I है। यह गर्मी में बदलती है, इसलिए हर रेज़िस्टर की एक पावर रेटिंग होती है।'],
    },
    quiz: [
      { q: 'A 1 kΩ resistor has 5 V across it. What is the current?', a: ['5 mA', '50 mA', '0.5 mA', '5 A'], ok: 0, why: '5 V ÷ 1000 Ω = 0.005 A, which is 5 mA.' },
      { q: 'Why does an LED need a series resistor?', a: ['To make it brighter', 'To limit the current', 'To change its colour', 'To store energy'], ok: 1, why: 'The LED voltage hardly changes, so only the resistor limits the current.' },
      { q: 'You double the resistance at the same voltage. What happens to the current?', a: ['It doubles', 'It stays the same', 'It halves', 'It becomes zero'], ok: 2, why: 'I = V ÷ R, so twice the resistance gives half the current.' },
    ],
  },
  {
    day: 2, title: 'Dividers, power and safe voltage levels', goals: ['Design a voltage divider', 'Explain why 5 V damages a 3.3 V pin', 'Calculate resistor power'], project: 'tank', parts: ['resistor', 'hc-sr04'],
    practical: 'Load the tank level project. Delete the wire from the 2 kΩ resistor to ground and read what the checker says. Then put it back.', assess: 'Design a divider that turns 12 V into less than 3.3 V for an ADC pin and draws under 1 mA.',
    text: {
      en: ['Two resistors in series share the voltage in proportion to their values. The output is Vout = Vin × R2 ÷ (R1 + R2).', 'An ESP32 input accepts up to about 3.6 V. The HC-SR04 echo pin gives 5 V. With R1 = 1 kΩ and R2 = 2 kΩ, the output is 5 × 2 ÷ 3 = 3.33 V, which is safe.', 'A divider suits signals, not power. When a load draws current from the middle point, the voltage drops. Use a regulator to power a device.'],
      te: ['సిరీస్‌లో ఉన్న రెండు రెసిస్టర్లు వాటి విలువల నిష్పత్తిలో వోల్టేజ్‌ను పంచుకుంటాయి. అవుట్‌పుట్: Vout = Vin × R2 ÷ (R1 + R2).', 'ESP32 ఇన్‌పుట్ పిన్ సుమారు 3.6 V వరకే తట్టుకుంటుంది. HC-SR04 ECHO పిన్ 5 V ఇస్తుంది. R1 = 1 kΩ, R2 = 2 kΩ పెడితే అవుట్‌పుట్ 5 × 2 ÷ 3 = 3.33 V. ఇది సురక్షితం.', 'డివైడర్ సిగ్నల్స్ కోసం మాత్రమే, పవర్ కోసం కాదు. మధ్య బిందువు నుంచి లోడ్ కరెంట్ తీసుకుంటే వోల్టేజ్ పడిపోతుంది. పరికరానికి పవర్ ఇవ్వడానికి రెగ్యులేటర్ వాడండి.'],
      hi: ['सीरीज़ में लगे दो रेज़िस्टर अपने मान के अनुपात में वोल्टेज बाँटते हैं। आउटपुट: Vout = Vin × R2 ÷ (R1 + R2)।', 'ESP32 का इनपुट लगभग 3.6 V तक ही सह सकता है। HC-SR04 का ECHO पिन 5 V देता है। R1 = 1 kΩ और R2 = 2 kΩ रखने पर आउटपुट 5 × 2 ÷ 3 = 3.33 V होता है, जो सुरक्षित है।', 'डिवाइडर सिग्नल के लिए है, पावर के लिए नहीं। बीच के बिंदु से लोड करंट ले तो वोल्टेज गिर जाता है। किसी डिवाइस को पावर देने के लिए रेगुलेटर लगाएँ।'],
    },
    quiz: [
      { q: 'Vin = 5 V, R1 = 1 kΩ, R2 = 2 kΩ. What is Vout?', a: ['1.67 V', '2.5 V', '3.33 V', '5 V'], ok: 2, why: '5 × 2000 ÷ 3000 = 3.33 V.' },
      { q: 'Can you power a relay module from a divider?', a: ['Yes, always', 'No, the voltage drops under load', 'Only at night', 'Only with 1 % resistors'], ok: 1, why: 'The load current flows through R1 and pulls the voltage down.' },
      { q: 'What is the danger of 5 V on an ESP32 GPIO?', a: ['The code runs faster', 'Nothing', 'The input can be damaged', 'The LED changes colour'], ok: 2, why: 'The pin limit is about 3.6 V. Above that, current flows through protection structures and can damage the chip.' },
    ],
  },
  {
    day: 3, title: 'The ESP32 board and its pins', goals: ['Name the power pins', 'Avoid strapping and input-only pins', 'Upload a first sketch'], project: 'blink', parts: ['esp32-devkit-v1'],
    practical: 'Move the LED wire from D23 to D34 and read the finding. Then move it to D26, generate code again and run it.', assess: 'List four GPIOs you would choose first for outputs and say why.',
    text: {
      en: ['The DevKit V1 has 30 pins. VIN takes 5 V, 3V3 gives 3.3 V and GND is the common reference. All signals are 3.3 V.', 'GPIO34, 35, 36 and 39 are input only. They cannot drive an LED and have no internal pull-up.', 'GPIO0, 2, 5, 12 and 15 are read at reset to choose the boot mode. If GPIO12 is high at reset, the board may not boot.', 'Good first choices for outputs are GPIO25, 26, 27, 32 and 33. For I²C, GPIO21 (SDA) and 22 (SCL) are the usual pins.'],
      te: ['DevKit V1 బోర్డులో 30 పిన్‌లు ఉంటాయి. VIN కు 5 V ఇవ్వాలి, 3V3 పిన్ 3.3 V ఇస్తుంది, GND అందరికీ కామన్ రిఫరెన్స్. అన్ని సిగ్నల్స్ 3.3 V స్థాయిలో ఉంటాయి.', 'GPIO34, 35, 36, 39 ఇన్‌పుట్‌కు మాత్రమే. ఇవి LED ని నడపలేవు, వీటికి ఇంటర్నల్ పుల్-అప్ కూడా లేదు.', 'GPIO0, 2, 5, 12, 15 పిన్‌లను రీసెట్ సమయంలో చిప్ చదివి ఎలా బూట్ అవ్వాలో నిర్ణయిస్తుంది. రీసెట్ సమయంలో GPIO12 హైగా ఉంటే బోర్డు బూట్ కాకపోవచ్చు.', 'అవుట్‌పుట్ కోసం మొదట GPIO25, 26, 27, 32, 33 ఎంచుకోండి. I²C కోసం సాధారణంగా GPIO21 (SDA), GPIO22 (SCL) వాడతారు.'],
      hi: ['DevKit V1 में 30 पिन होते हैं। VIN पर 5 V देते हैं, 3V3 पिन 3.3 V देता है और GND सबका साझा संदर्भ है। सभी सिग्नल 3.3 V के हैं।', 'GPIO34, 35, 36 और 39 केवल इनपुट हैं। ये LED नहीं चला सकते और इनमें अंदरूनी पुल-अप नहीं है।', 'रीसेट के समय चिप GPIO0, 2, 5, 12 और 15 को पढ़कर बूट मोड चुनती है। रीसेट पर GPIO12 हाई हो तो बोर्ड शायद बूट न हो।', 'आउटपुट के लिए पहले GPIO25, 26, 27, 32 और 33 चुनें। I²C के लिए आम तौर पर GPIO21 (SDA) और GPIO22 (SCL) लेते हैं।'],
    },
    quiz: [
      { q: 'Which GPIO cannot drive an LED?', a: ['GPIO26', 'GPIO34', 'GPIO23', 'GPIO27'], ok: 1, why: 'GPIO34, 35, 36 and 39 have no output driver.' },
      { q: 'Which pin can stop the board from booting if it is high at reset?', a: ['GPIO12', 'GPIO25', 'GPIO21', 'GPIO33'], ok: 0, why: 'GPIO12 selects the flash voltage at reset.' },
      { q: 'What voltage do ESP32 signals use?', a: ['5 V', '12 V', '3.3 V', '1.5 V'], ok: 2, why: 'The chip runs from 3.3 V, so its logic high is 3.3 V.' },
    ],
  },
  {
    day: 4, title: 'I²C sensors and displays', goals: ['Explain SDA and SCL', 'Put several devices on one bus', 'Fix an address conflict'], project: 'climate', parts: ['bme280', 'ssd1306'],
    practical: 'Load the climate project and run it. Swap SDA and SCL on the sensor, run again and compare the serial output.', assess: 'Add an INA219 to the same bus and generate new firmware.',
    text: {
      en: ['I²C uses two wires. SDA carries data and SCL carries the clock. Every device connects to the same two wires.', 'Each device has an address. The BME280 uses 0x76 or 0x77 and most OLED displays use 0x3C. Two devices with the same address cannot share a bus.', 'The lines need pull-up resistors, because devices only pull them low. Most modules already include them.'],
      te: ['I²C రెండు వైర్లు వాడుతుంది. SDA డేటాను, SCL క్లాక్‌ను తీసుకెళ్తాయి. అన్ని పరికరాలూ ఇవే రెండు వైర్లకు కనెక్ట్ అవుతాయి.', 'ప్రతి పరికరానికి ఒక అడ్రస్ ఉంటుంది. BME280 కి 0x76 లేదా 0x77, చాలా OLED లకు 0x3C ఉంటుంది. ఒకే అడ్రస్ ఉన్న రెండు పరికరాలు ఒకే బస్‌పై పనిచేయవు.', 'పరికరాలు లైన్‌ను లో వైపు మాత్రమే లాగగలవు, కాబట్టి పుల్-అప్ రెసిస్టర్లు అవసరం. చాలా మాడ్యూల్స్‌లో ఇవి ముందే ఉంటాయి.'],
      hi: ['I²C में दो तार होते हैं। SDA डेटा ले जाता है और SCL क्लॉक। सभी डिवाइस इन्हीं दो तारों से जुड़ते हैं।', 'हर डिवाइस का एक पता होता है। BME280 का पता 0x76 या 0x77 और ज़्यादातर OLED का 0x3C होता है। एक ही पते वाले दो डिवाइस एक बस पर नहीं चल सकते।', 'डिवाइस लाइन को केवल लो कर सकते हैं, इसलिए पुल-अप रेज़िस्टर चाहिए। अधिकतर मॉड्यूल में ये पहले से लगे होते हैं।'],
    },
    quiz: [
      { q: 'How many signal wires does I²C use?', a: ['1', '2', '3', '4'], ok: 1, why: 'SDA and SCL. Power and ground are separate.' },
      { q: 'Two sensors both use 0x76. What do you do?', a: ['Nothing', 'Change one sensor’s address or use a second bus', 'Use longer wires', 'Swap SDA and SCL'], ok: 1, why: 'Both would answer at once. A jumper on many boards selects the other address.' },
      { q: 'What do pull-up resistors do on I²C?', a: ['Hold the lines high when nobody pulls them low', 'Power the sensor', 'Increase the address range', 'Measure current'], ok: 0, why: 'I²C outputs are open-drain, so something else must pull the line high.' },
    ],
  },
  {
    day: 5, title: 'UART, RS-485 and Modbus', goals: ['Cross TX and RX', 'Explain why RS-485 uses two wires', 'Read a Modbus reply'], project: 'modbus', parts: ['max3485', 'modbus-meter'],
    practical: 'Load the RS-485 meter project and run it. Remove the B wire and note the error number. Then swap A and B.', assess: 'Write the 8 bytes of a request that reads one register at address 1 from slave 1.',
    text: {
      en: ['UART sends bits one after another on TX and receives them on RX. Connect TX of one device to RX of the other, and use the same baud rate on both.', 'RS-485 sends the signal as a difference between wires A and B. Noise hits both wires equally, so the receiver subtracts it. That is why it works over long factory cables.', 'Modbus RTU is a language on top of RS-485. The master sends slave number, function, start address, count and a CRC. The slave answers with data and its own CRC.', 'If there is no reply, check in this order: A and B, slave number, baud rate, then register address.'],
      te: ['UART లో బిట్లు ఒకదాని తర్వాత ఒకటి TX పై వెళ్తాయి, RX పై వస్తాయి. ఒక పరికరం TX ను మరో పరికరం RX కు కలపాలి. రెండింటిలో ఒకే బాడ్ రేట్ ఉండాలి.', 'RS-485 లో సిగ్నల్ A, B వైర్ల మధ్య తేడాగా వెళ్తుంది. నాయిస్ రెండు వైర్లపై సమానంగా పడుతుంది కాబట్టి రిసీవర్ దాన్ని తీసివేస్తుంది. అందుకే ఫ్యాక్టరీలలో పొడవైన కేబుళ్లపై కూడా ఇది పనిచేస్తుంది.', 'Modbus RTU అనేది RS-485 పై వాడే భాష. మాస్టర్ స్లేవ్ నంబర్, ఫంక్షన్, మొదటి అడ్రస్, కౌంట్, CRC పంపుతుంది. స్లేవ్ డేటాతో పాటు తన CRC ను తిరిగి పంపుతుంది.', 'జవాబు రాకపోతే ఈ క్రమంలో చూడండి: A, B వైర్లు, స్లేవ్ నంబర్, బాడ్ రేట్, తర్వాత రిజిస్టర్ అడ్రస్.'],
      hi: ['UART में बिट एक के बाद एक TX पर जाते हैं और RX पर आते हैं। एक डिवाइस का TX दूसरे के RX से जोड़ें और दोनों में एक ही बॉड रेट रखें।', 'RS-485 सिग्नल को A और B तारों के अंतर के रूप में भेजता है। शोर दोनों तारों पर बराबर पड़ता है, इसलिए रिसीवर उसे घटा देता है। इसी कारण यह फ़ैक्टरी की लंबी केबल पर भी चलता है।', 'Modbus RTU, RS-485 पर चलने वाली भाषा है। मास्टर स्लेव नंबर, फ़ंक्शन, शुरुआती पता, गिनती और CRC भेजता है। स्लेव डेटा और अपना CRC लौटाता है।', 'जवाब न आए तो इस क्रम में जाँचें: A और B, स्लेव नंबर, बॉड रेट, फिर रजिस्टर का पता।'],
    },
    quiz: [
      { q: 'Where does the sensor’s TX go?', a: ['To the controller’s TX', 'To the controller’s RX', 'To ground', 'To 5 V'], ok: 1, why: 'One side sends and the other receives, so the wires cross.' },
      { q: 'Why is RS-485 good for long cables?', a: ['It uses higher current', 'It is wireless', 'Noise common to both wires cancels', 'It needs no ground'], ok: 2, why: 'The receiver looks only at the difference between A and B.' },
      { q: 'What does the CRC tell you?', a: ['The slave’s address', 'Whether bytes were corrupted', 'The baud rate', 'The cable length'], ok: 1, why: 'Both sides compute it from the same bytes. A mismatch means an error on the line.' },
    ],
  },
  ...([
    ['AC, DC, frequency and RMS', ['Describe a sine wave', 'Relate peak and RMS'], 'Run the rectifier preset in the circuit solver and compare peak and average output.', 'Explain why 230 V mains has a peak near 325 V.'],
    ['Capacitors and RC timing', ['Use τ = R × C', 'Size a decoupling capacitor'], 'Run the RC preset. Measure the time to reach 63 %.', 'Design a 1-second delay.'],
    ['Diodes and rectifiers', ['Explain forward drop', 'Compare half- and full-wave'], 'Change the smoothing capacitor in the rectifier preset and record the ripple.', 'Choose a capacitor for under 0.5 V ripple.'],
    ['Transistor and MOSFET switches', ['Switch a load from a GPIO', 'Choose a base resistor'], 'Run both switch presets and find when the transistor leaves saturation.', 'Drive a 200 mA load from 3.3 V.'],
    ['Buck converters and power budgets', ['Compare linear and switching regulators', 'Add up a current budget'], 'Load the RS-485 project and connect 24 V straight to VIN. Read the finding.', 'Make a power budget for a node with radar and a relay.', 'modbus', ['lm2596']],
    ['Digital inputs, pull-ups and debouncing', ['Use INPUT_PULLUP', 'Remove contact bounce'], 'Add a push button to the LED project and generate firmware.', 'Make the button toggle the LED once per press.', 'blink', ['button']],
    ['Analog inputs and ADC limits', ['Read a potentiometer', 'Explain ADC1 and ADC2'], 'Load the servo project. Move the wiper wire to an ADC2 pin and read the warning.', 'Convert counts to volts with two decimals.', 'servo', ['pot-10k']],
    ['PWM and servo motors', ['Explain duty cycle', 'Control an angle'], 'Edit the servo sketch so the knob covers only 45° to 135°.', 'Sweep slowly without delay().', 'servo', ['sg90']],
    ['Ultrasonic level measurement', ['Convert time to distance', 'Handle missing echoes'], 'Run the tank project with distances of 1, 50 and 500 cm.', 'Print the level as a percentage.', 'tank', ['hc-sr04']],
    ['Radar presence sensing', ['Explain FMCW', 'Parse a UART frame'], 'Run the radar project and print the raw bytes.', 'Add a 30-second off delay.', 'radar', ['hlk-ld2410c']],
    ['Vibration basics', ['Remove gravity from a reading', 'Set an alarm from a baseline'], 'Run the vibration project and raise the tilt slider past 45°.', 'Alarm only after three high readings in a row.', 'vibration', ['mpu6050']],
    ['Strain gauges and the Wheatstone bridge', ['Compare quarter, half and full bridges'], 'Use the bridge calculator for 500 µε in all three types.', 'Work out the bridge output for your own load.', 'strain', ['hx711']],
    ['Load cell calibration', ['Tare and scale', 'Estimate error'], 'Run the strain project, send t to tare, then change the load.', 'Find a new scale factor from two known loads.', 'strain', ['load-cell']],
    ['Current and energy measurement', ['Use a shunt', 'Know when to use a CT'], 'Add an INA219 to the climate project.', 'Estimate battery life from the readings.', 'climate', ['ina219']],
    ['Relays and safe load switching', ['Isolate a load', 'Add hysteresis'], 'Run the tank project and move the distance slowly through both limits.', 'Add a maximum run time for the pump.', 'tank', ['relay-1ch']],
    ['Modbus register maps', ['Read a register table', 'Scale raw values'], 'Change the count in the Modbus sketch to 4 and explain the exception.', 'Read a real meter manual and list three registers.', 'modbus', ['modbus-meter']],
    ['RF fundamentals and dB', ['Add gains and losses in dB', 'Explain EIRP'], 'Use the link budget calculator for 1, 5 and 10 km.', 'Find the range where margin falls to 10 dB.', undefined, ['antenna-865']],
    ['Antennas for IN865', ['Relate length to wavelength', 'Compare antenna types'], 'Compare 2 dBi and 6 dBi antennas in the link budget.', 'Choose an antenna for a farm gateway and defend it.', undefined, ['antenna-865']],
    ['LoRa and airtime', ['Choose a spreading factor', 'Limit airtime'], 'Run the LoRa project, then compare SF7 and SF12 airtime.', 'Plan a message schedule for 20 nodes.', 'lora', ['rfm95w']],
    ['LoRaWAN, gateways and ChirpStack', ['Explain DevEUI, JoinEUI and AppKey', 'Draw node to application'], 'Draw the path from node to dashboard and name each protocol.', 'List what you must set on a new gateway.'],
    ['MQTT and cloud dashboards', ['Design topics', 'Explain QoS'], 'Write topic names and JSON for the climate project.', 'Explain what happens when Wi-Fi drops.'],
    ['Solar sizing and batteries', ['Size a panel and battery'], 'Use the solar calculator for a 5 Wh per day node.', 'Size a system for three cloudy days.', undefined, ['liion-18650']],
    ['PLC and SCADA concepts', ['Explain a scan cycle', 'Read a simple ladder rung'], 'Write the pump logic from the tank project as a ladder rung on paper.', 'Explain why a stop button is wired normally closed.'],
    ['PCB basics and documentation', ['Plan power and ground', 'Write a BOM'], 'Export the project document for your favourite project.', 'Review another person’s BOM and find one risk.'],
    ['Final project', ['Build, test and document one industrial project'], 'Start from any project, extend it, run it and export the document.', 'Present the project, its test results and two known limits.'],
  ] as [string, string[], string, string, string?, string[]?][]).map(([title, goals, practical, assess, project, parts], i): Lesson => ({ day: i + 6, title, goals, practical, assess, project, parts })),
];
