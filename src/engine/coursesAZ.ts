import { buildDomainTopicContent, DOMAIN_PROFILES } from './coursesAZ_builder';
import { SAMPLE_TOPICS_5, type SampleTopicSpec, type TopicContent20, type Tr } from './coursesAZ_samples';
import type { Lang } from './lessons';

export type LearningLevel = 'Beginner' | 'Basic' | 'Intermediate' | 'Advanced' | 'Professional';

export interface AzTopic {
  id: string;
  number: number;
  title: Tr;
  level: LearningLevel;
  estimatedMinutes: number;
  status: 'complete' | 'outline';
  diagram: SampleTopicSpec['diagram'] | 'converter' | 'microcontroller' | 'sensor' | 'protocol' | 'iot' | 'motor' | 'plc' | 'testing';
  content: Record<Lang, TopicContent20>;
  partIds?: string[];
  projectId?: string;
  prerequisite?: string;
  nextTopicId?: string;
}

export interface AzModule {
  id: string;
  title: Tr;
  topics: AzTopic[];
}

export interface AzCourse {
  id: string;
  number: number;
  title: Tr;
  modules: AzModule[];
}

type TopicSeed = [string, Tr, string[]?, string?];

function buildCourse(
  id: string,
  number: number,
  title: Tr,
  moduleSpecs: Array<{ id: string; title: Tr; topics: TopicSeed[] }>,
): AzCourse {
  let n = 1;
  const allSeeds: AzTopic[] = [];
  const modules: AzModule[] = moduleSpecs.map((ms) => {
    const topics: AzTopic[] = ms.topics.map(([tid, tTitle, partIds, projectId]) => {
      const sample = SAMPLE_TOPICS_5[tid];
      const profile = DOMAIN_PROFILES[number] ?? DOMAIN_PROFILES[1]!;
      const level: LearningLevel = number <= 2 ? 'Beginner' : number <= 4 ? 'Basic' : number <= 7 ? 'Intermediate' : number <= 10 ? 'Advanced' : 'Professional';
      const item: AzTopic = {
        id: tid,
        number: n++,
        title: tTitle,
        level,
        estimatedMinutes: sample ? 25 : 20,
        status: 'complete',
        diagram: sample?.diagram ?? profile.diagram,
        content: sample?.content ?? buildDomainTopicContent(number, tTitle, partIds),
        partIds: sample?.partIds ?? partIds,
        projectId: sample?.projectId ?? projectId,
      };
      allSeeds.push(item);
      return item;
    });
    return { id: ms.id, title: ms.title, topics };
  });

  for (let i = 0; i < allSeeds.length; i++) {
    if (i > 0) allSeeds[i]!.prerequisite = allSeeds[i - 1]!.title.en;
    if (i < allSeeds.length - 1) allSeeds[i]!.nextTopicId = allSeeds[i + 1]!.id;
  }

  return { id, number, title, modules };
}

const t = (en: string, te = en, hi = en): Tr => ({ en, te, hi });

export const AZ_COURSES: AzCourse[] = [
  buildCourse('az-c1', 1, { en: 'Electrical Engineering Fundamentals', te: 'ఎలక్ట్రికల్ ఇంజనీరింగ్ ప్రాథమికాలు', hi: 'इलेक्ट्रिकल इंजीनियरिंग के मूल सिद्धांत' }, [
    {
      id: 'az-c1-m1', title: { en: 'Core Electrical Quantities & Laws', te: 'ప్రాథమిక విద్యుత్ రాశులు & నియమాలు', hi: 'मूल विद्युत राशियाँ और नियम' },
      topics: [
        ['c1-intro', t('Introduction to Electrical Engineering', 'ఎలక్ట్రికల్ ఇంజనీరింగ్ పరిచయం', 'इलेक्ट्रिकल इंजीनियरिंग परिचय')],
        ['c1-electricity', t('What is Electricity?', 'ఎలక్ట్రిసిటీ అంటే ఏమిటి?', 'इलेक्ट्रिसिटी क्या है?')],
        ['c1-voltage', t('What is Voltage?', 'వోల్టేజ్ అంటే ఏమిటి?', 'वोल्टेज क्या है?')],
        ['c1-current', t('What is Current?', 'కరెంట్ అంటే ఏమిటి?', 'करंट क्या है?')],
        ['c1-resistance', t('What is Resistance?', 'రెసిస్టెన్స్ అంటే ఏమిటి?', 'रेज़िस्टेंस क्या है?')],
        ['c1-power', t('What is Power?', 'పవర్ అంటే ఏమిటి?', 'पावर क्या है?')],
        ['c1-energy', t('What is Electrical Energy?', 'ఎలక్ట్రికల్ ఎనర్జీ అంటే ఏమిటి?', 'विद्युत ऊर्जा क्या है?')],
        ['c1-ohm', t("Ohm's Law", 'ఓమ్ నియమం', 'ओम का नियम'), ['resistor', 'led-red'], 'blink'],
      ],
    },
    {
      id: 'az-c1-m2', title: { en: 'AC/DC, Circuits & Power Systems', te: 'AC/DC, సర్క్యూట్లు & పవర్ సిస్టమ్స్', hi: 'AC/DC, सर्किट और पावर सिस्टम' },
      topics: [
        ['c1-ac-dc', t('AC and DC', 'AC మరియు DC', 'AC और DC')],
        ['c1-freq', t('Frequency', 'ఫ్రీక్వెన్సీ', 'आवृत्ति (Frequency)')],
        ['c1-pn', t('Phase and Neutral', 'ఫేజ్ మరియు న్యూట్రల్', 'फेज़ और न्यूट्रल')],
        ['c1-1p3p', t('Single-phase and Three-phase Supply', 'సింగిల్-ఫేజ్ మరియు త్రీ-ఫేజ్ సప్లై', 'सिंगल-फेज़ और थ्री-फेज़ सप्लाई')],
        ['c1-series', t('Series Circuits', 'సిరీస్ సర్క్యూట్లు', 'सीरीज़ सर्किट')],
        ['c1-parallel', t('Parallel Circuits', 'పారలల్ సర్క్యూట్లు', 'पैरेलल सर्किट')],
        ['c1-kcl', t("Kirchhoff's Current Law (KCL)", 'కిర్చాఫ్ కరెంట్ నియమం (KCL)', 'किरचॉफ का करंट नियम (KCL)')],
        ['c1-kvl', t("Kirchhoff's Voltage Law (KVL)", 'కిర్చాఫ్ వోల్టేజ్ నియమం (KVL)', 'किरचॉफ का वोल्टेज नियम (KVL)')],
        ['c1-pcalc', t('Electrical Power Calculations', 'ఎలక్ట్రికల్ పవర్ గణనలు', 'विद्युत शक्ति गणना')],
        ['c1-pf', t('Power Factor', 'పవర్ ఫ్యాక్టర్', 'पावर फैक्टर')],
      ],
    },
    {
      id: 'az-c1-m3', title: { en: 'Earthing, Safety & Measurements', te: 'ఎర్తింగ్, భద్రత & కొలతలు', hi: 'अर्थिंग, सुरक्षा और मापन' },
      topics: [
        ['c1-earth', t('Earthing and Grounding', 'ఎర్తింగ్ మరియు గ్రౌండింగ్', 'अर्थिंग और ग्राउंडिंग')],
        ['c1-prot', t('Electrical Protection', 'ఎలక్ట్రికల్ ప్రొటెక్షన్', 'विद्युत सुरक्षा उपकरण')],
        ['c1-safe', t('Electrical Safety', 'ఎలక్ట్రికల్ భద్రత', 'विद्युत सुरक्षा')],
        ['c1-dmm', t('Multimeter', 'మల్టీమీటర్', 'मल्टीमीटर')],
        ['c1-clamp', t('Clamp Meter', 'క్లాంప్ మీటర్', 'क्लैम्प मीटर')],
        ['c1-meas', t('Electrical Measurements', 'ఎలక్ట్రికల్ కొలతలు', 'विद्युत मापन')],
        ['c1-tshoot', t('Electrical Troubleshooting', 'ఎలక్ట్రికల్ ట్రబుల్‌షూటింగ్', 'विद्युत समस्या निवारण')],
      ],
    },
  ]),

  buildCourse('az-c2', 2, { en: 'Electronics Engineering', te: 'ఎలక్ట్రానిక్స్ ఇంజనీరింగ్', hi: 'इलेक्ट्रॉनिक्स इंजीनियरिंग' }, [
    {
      id: 'az-c2-m1', title: t('Components & Semiconductors', 'భాగాలు & సెమీకండక్టర్లు', 'कंपोनेंट्स और सेमीकंडक्टर'),
      topics: [
        ['c2-1', t('Introduction to Electronics')], ['c2-2', t('Active and Passive Components')],
        ['c2-3', t('Resistors'), ['resistor']], ['c2-4', t('Capacitors')], ['c2-5', t('Inductors')],
        ['c2-6', t('Diodes')], ['c2-7', t('Zener Diodes')], ['c2-8', t('LEDs'), ['led-red']],
        ['c2-9', t('Transistors')], ['c2-10', t('MOSFETs')], ['c2-11', t('Relays'), ['relay-1ch']],
      ],
    },
    {
      id: 'az-c2-m2', title: t('Power Supplies, PCB & Testing', 'పవర్ సప్లైలు, PCB & టెస్టింగ్', 'पावर सप्लाई, PCB और टेस्टिंग'),
      topics: [
        ['c2-12', t('Rectifiers')], ['c2-13', t('Voltage Regulators')], ['c2-14', t('Buck Converters'), ['lm2596']],
        ['c2-15', t('Boost Converters')], ['c2-16', t('LM2596'), ['lm2596']], ['c2-17', t('Power Supply Circuits'), ['psu-5v']],
        ['c2-18', t('PCB Fundamentals')], ['c2-19', t('Soldering')], ['c2-20', t('Electronic Circuit Testing')], ['c2-21', t('Electronics Troubleshooting')],
      ],
    },
  ]),

  buildCourse('az-c3', 3, { en: 'Embedded Systems and Microcontrollers', te: 'ఎంబెడెడ్ సిస్టమ్స్ & మైక్రోకంట్రోలర్లు', hi: 'एम्बेडेड सिस्टम और माइक्रोकंट्रोलर' }, [
    {
      id: 'az-c3-m1', title: t('Microcontrollers & I/O', 'మైక్రోకంట్రోలర్లు & I/O', 'माइक्रोकंट्रोलर और I/O'),
      topics: [
        ['c3-1', t('Embedded Systems Fundamentals')], ['c3-2', t('Microprocessors vs Microcontrollers')],
        ['c3-3', t('Arduino')], ['c3-4', t('ESP32'), ['esp32-devkit-v1'], 'blink'], ['c3-5', t('Raspberry Pi')],
        ['c3-6', t('GPIO')], ['c3-7', t('Digital Inputs and Outputs'), ['button']], ['c3-8', t('Analog Inputs'), ['pot-10k']],
        ['c3-9', t('ADC and DAC')], ['c3-10', t('PWM'), ['sg90'], 'servo'],
      ],
    },
    {
      id: 'az-c3-m2', title: t('Buses, Interrupts & Firmware', 'బస్సులు, ఇంటరప్ట్స్ & ఫర్మ్‌వేర్', 'बसें, इंटरप्ट और फर्मवेयर'),
      topics: [
        ['c3-11', t('UART')], ['c3-12', t('SPI'), ['rfm95w']], ['c3-13', t('I2C'), ['bme280', 'ssd1306'], 'climate'],
        ['c3-14', t('Interrupts')], ['c3-15', t('Timers')], ['c3-16', t('Embedded C')], ['c3-17', t('Embedded C++')],
        ['c3-18', t('Firmware')], ['c3-19', t('Microcontroller Programming')], ['c3-20', t('Hardware and Firmware Debugging')],
      ],
    },
  ]),

  buildCourse('az-c4', 4, { en: 'Sensors and Instrumentation', te: 'సెన్సార్లు & ఇన్స్ట్రుమెంటేషన్', hi: 'सेंसर और इंस्ट्रूमेंटेशन' }, [
    {
      id: 'az-c4-m1', title: t('Environmental & Level Sensors', 'పర్యావరణ & లెవల్ సెన్సార్లు', 'पर्यावरण और लेवल सेंसर'),
      topics: [
        ['c4-1', t('Introduction to Sensors')], ['c4-2', t('Temperature Sensors'), ['bme280']], ['c4-3', t('Humidity Sensors'), ['bme280']],
        ['c4-4', t('Pressure Sensors'), ['bme280']], ['c4-5', t('Ultrasonic Sensors'), ['hc-sr04'], 'tank'],
        ['c4-6', t('Water-Level Sensors'), ['hc-sr04'], 'tank'], ['c4-7', t('Flow Sensors')], ['c4-8', t('Proximity Sensors')],
        ['c4-9', t('Inductive Sensors')], ['c4-10', t('Capacitive Sensors')],
      ],
    },
    {
      id: 'az-c4-m2', title: t('Radar, Strain, 4–20mA & Calibration', 'రాడార్, స్ట్రెయిన్, 4–20mA & కాలిబ్రేషన్', 'रडार, स्ट्रेन, 4–20mA और कैलिब्रेशन'),
      topics: [
        ['c4-11', t('Radar Sensors'), ['hlk-ld2410c'], 'radar'], ['c4-12', t('Vibration Sensors'), ['mpu6050'], 'vibration'],
        ['c4-13', t('Strain Gauges'), ['hx711']], ['c4-14', t('Load Cells'), ['load-cell'], 'strain'],
        ['c4-15', t('Accelerometers'), ['mpu6050']], ['c4-16', t('4–20 mA Sensors')], ['c4-17', t('Signal Conditioning')],
        ['c4-18', t('Sensor Calibration')], ['c4-19', t('Instrumentation Testing')], ['c4-20', t('Industrial Sensor Applications')],
      ],
    },
  ]),

  buildCourse('az-c5', 5, { en: 'Industrial Communication and Protocols', te: 'ఇండస్ట్రియల్ కమ్యూనికేషన్ & ప్రోటోకాల్స్', hi: 'इंडस्ट्रियल कम्युनिकेशन और प्रोटोकॉल' }, [
    {
      id: 'az-c5-m1', title: t('Serial, RS485 & Framing', 'సీరియల్, RS485 & ఫ్రేమింగ్', 'सीरियल, RS485 और फ्रेमिंग'),
      topics: [
        ['c5-1', t('Communication Fundamentals')], ['c5-2', t('Serial Communication')], ['c5-3', t('UART and TTL')],
        ['c5-4', t('RS232')], ['c5-5', t('RS485'), ['max3485'], 'modbus'], ['c5-6', t('Half-Duplex and Full-Duplex')],
        ['c5-7', t('Baud Rate')], ['c5-8', t('Data Bits')], ['c5-9', t('Parity')], ['c5-10', t('Stop Bits')],
      ],
    },
    {
      id: 'az-c5-m2', title: t('Modbus, CAN, Ethernet & MQTT', 'Modbus, CAN, ఈథర్నెట్ & MQTT', 'Modbus, CAN, ईथरनेट और MQTT'),
      topics: [
        ['c5-11', t('Slave ID')], ['c5-12', t('CRC')], ['c5-13', t('Modbus RTU'), ['modbus-meter'], 'modbus'],
        ['c5-14', t('Modbus TCP')], ['c5-15', t('CAN Bus')], ['c5-16', t('Ethernet')], ['c5-17', t('TCP/IP')],
        ['c5-18', t('MQTT')], ['c5-19', t('Communication Gateways')], ['c5-20', t('Protocol Troubleshooting')],
      ],
    },
  ]),

  buildCourse('az-c6', 6, { en: 'Internet of Things and Industrial IoT', te: 'IoT & ఇండస్ట్రియల్ IoT', hi: 'IoT और इंडस्ट्रियल IoT' }, [
    {
      id: 'az-c6-m1', title: t('IoT Devices, Gateways & LoRaWAN', 'IoT పరికరాలు, గేట్‌వేలు & LoRaWAN', 'IoT डिवाइस, गेटवे और LoRaWAN'),
      topics: [
        ['c6-1', t('IoT Fundamentals')], ['c6-2', t('IoT Architecture')], ['c6-3', t('IoT Devices')], ['c6-4', t('IoT Gateways')],
        ['c6-5', t('ESP32 IoT Applications'), ['esp32-devkit-v1']], ['c6-6', t('Raspberry Pi IoT Applications')],
        ['c6-7', t('LoRa'), ['rfm95w'], 'lora'], ['c6-8', t('LoRaWAN'), ['antenna-865']], ['c6-9', t('LoRaWAN Gateways')], ['c6-10', t('ChirpStack')],
      ],
    },
    {
      id: 'az-c6-m2', title: t('Cloud, Dashboards & IIoT Security', 'క్లౌడ్, డ్యాష్‌బోర్డులు & IIoT భద్రత', 'क्लाउड, डैशबोर्ड और IIoT सुरक्षा'),
      topics: [
        ['c6-11', t('MQTT Broker')], ['c6-12', t('Cloud Computing')], ['c6-13', t('AWS IoT Architecture')],
        ['c6-14', t('Device Management')], ['c6-15', t('Real-Time Monitoring')], ['c6-16', t('Data Logging')],
        ['c6-17', t('IoT Dashboards')], ['c6-18', t('Remote Monitoring')], ['c6-19', t('Industrial IoT Security')], ['c6-20', t('Predictive Maintenance')],
      ],
    },
  ]),

  buildCourse('az-c7', 7, { en: 'Electrical Machines and Motor Control', te: 'ఎలక్ట్రికల్ మెషీన్లు & మోటార్ కంట్రోల్', hi: 'इलेक्ट्रिकल मशीन और मोटर कंट्रोल' }, [
    {
      id: 'az-c7-m1', title: t('Machines & Switchgear', 'మెషీన్లు & స్విచ్‌గేర్', 'मशीन और स्विचगियर'),
      topics: [
        ['c7-1', t('Electrical Machines Fundamentals')], ['c7-2', t('AC Motors')], ['c7-3', t('DC Motors')],
        ['c7-4', t('Three-Phase Induction Motors')], ['c7-5', t('Motor Ratings')], ['c7-6', t('RPM and Torque')],
        ['c7-7', t('Contactors')], ['c7-8', t('Auxiliary Contacts')], ['c7-9', t('Overload Relays')],
        ['c7-10', t('MCB and MCCB')], ['c7-11', t('RCCB and RCBO')],
      ],
    },
    {
      id: 'az-c7-m2', title: t('Starters, VFD & Testing', 'స్టార్టర్లు, VFD & టెస్టింగ్', 'स्टार्टर, VFD और टेस्टिंग'),
      topics: [
        ['c7-12', t('DOL Starter')], ['c7-13', t('Star-Delta Starter')], ['c7-14', t('Forward-Reverse Starter')],
        ['c7-15', t('Motor Protection')], ['c7-16', t('VFD')], ['c7-17', t('Motor Wiring')],
        ['c7-18', t('Motor Testing')], ['c7-19', t('Motor Troubleshooting')],
      ],
    },
  ]),

  buildCourse('az-c8', 8, { en: 'PLC, HMI and SCADA', te: 'PLC, HMI & SCADA', hi: 'PLC, HMI और SCADA' }, [
    {
      id: 'az-c8-m1', title: t('PLC Hardware, Ladder Logic & SCADA', 'PLC హార్డ్‌వేర్, ల్యాడర్ లాజిక్ & SCADA', 'PLC हार्डवेयर, लैडर लॉजिक और SCADA'),
      topics: [
        ['c8-1', t('Industrial Automation')], ['c8-2', t('PLC Fundamentals')], ['c8-3', t('PLC Architecture')],
        ['c8-4', t('PLC Inputs and Outputs')], ['c8-5', t('Digital and Analog Modules')], ['c8-6', t('Ladder Logic')],
        ['c8-7', t('Timers and Counters')], ['c8-8', t('PLC Programming')], ['c8-9', t('Sensors and Actuators')],
        ['c8-10', t('HMI Fundamentals')], ['c8-11', t('SCADA Architecture')], ['c8-12', t('PLC Communication')],
        ['c8-13', t('Industrial Automation Projects')], ['c8-14', t('PLC Troubleshooting')],
      ],
    },
  ]),

  buildCourse('az-c9', 9, { en: 'Robotics and Control Systems', te: 'రోబోటిక్స్ & కంట్రోల్ సిస్టమ్స్', hi: 'रोबोटिक्स और कंट्रोल सिस्टम' }, [
    {
      id: 'az-c9-m1', title: t('Actuators, Kinematics & PID Control', 'యాక్చుయేటర్లు, కైనమాటిక్స్ & PID కంట్రోల్', 'एक्चुएटर, काइनेमैटिक्स और PID कंट्रोल'),
      topics: [
        ['c9-1', t('Robotics Fundamentals')], ['c9-2', t('Robot Architecture')], ['c9-3', t('Robot Sensors')],
        ['c9-4', t('Servo Motors'), ['sg90'], 'servo'], ['c9-5', t('Stepper Motors')], ['c9-6', t('DC Motor Drivers')],
        ['c9-7', t('Actuators')], ['c9-8', t('Robot Movement')], ['c9-9', t('Kinematics')], ['c9-10', t('Feedback Systems')],
        ['c9-11', t('Control Systems')], ['c9-12', t('PID Control')], ['c9-13', t('Embedded Robotics')],
        ['c9-14', t('Industrial Robotics')], ['c9-15', t('Robot Programming')],
      ],
    },
  ]),

  buildCourse('az-c10', 10, { en: 'Power Electronics and Renewable Energy', te: 'పవర్ ఎలక్ట్రానిక్స్ & రెన్యూవబుల్ ఎనర్జీ', hi: 'पावर इलेक्ट्रॉनिक्स और नवीकरणीय ऊर्जा' }, [
    {
      id: 'az-c10-m1', title: t('Converters, Batteries & Solar PV', 'కన్వర్టర్లు, బ్యాటరీలు & సోలార్ PV', 'कनवर्टर, बैटरी और सोलर PV'),
      topics: [
        ['c10-1', t('Power Electronics Fundamentals')], ['c10-2', t('Rectifiers')], ['c10-3', t('Inverters')],
        ['c10-4', t('DC-DC Converters'), ['lm2596']], ['c10-5', t('Buck Converters'), ['lm2596']], ['c10-6', t('Boost Converters')],
        ['c10-7', t('Battery Systems')], ['c10-8', t('Lithium-Ion Batteries'), ['liion-18650']], ['c10-9', t('Battery Management Systems')],
        ['c10-10', t('Solar Panels')], ['c10-11', t('Solar Charge Controllers')], ['c10-12', t('Solar Inverters')],
        ['c10-13', t('Renewable Energy Monitoring'), ['ina219']], ['c10-14', t('Energy Storage Systems')],
      ],
    },
  ]),

  buildCourse('az-c11', 11, { en: 'Electrical Quality Control and Testing', te: 'ఎలక్ట్రికల్ క్వాలిటీ కంట్రోల్ & టెస్టింగ్', hi: 'इलेक्ट्रिकल क्वालिटी कंट्रोल और टेस्टिंग' }, [
    {
      id: 'az-c11-m1', title: t('Inspection, Testing & RCA', 'తనిఖీ, టెస్టింగ్ & RCA', 'निरीक्षण, टेस्टिंग और RCA'),
      topics: [
        ['c11-1', t('Quality Control Fundamentals')], ['c11-2', t('Electrical Inspection')], ['c11-3', t('Continuity Testing')],
        ['c11-4', t('Insulation Resistance Testing')], ['c11-5', t('Earth Resistance Testing')], ['c11-6', t('Voltage Testing')],
        ['c11-7', t('Current Testing')], ['c11-8', t('Functional Testing')], ['c11-9', t('Calibration')],
        ['c11-10', t('Test Equipment')], ['c11-11', t('Defect Identification')], ['c11-12', t('Root Cause Analysis')],
        ['c11-13', t('Test Reports')], ['c11-14', t('Quality Documentation')], ['c11-15', t('Industrial Testing Procedures')],
      ],
    },
  ]),

  buildCourse('az-c12', 12, { en: 'Practical Industrial Engineering Projects', te: 'ప్రాక్టికల్ ఇండస్ట్రియల్ ఇంజనీరింగ్ ప్రాజెక్టులు', hi: 'प्रैक्टिकल इंडस्ट्रियल इंजीनियरिंग प्रोजेक्ट्स' }, [
    {
      id: 'az-c12-m1', title: t('End-to-End Industrial Projects', 'సంపూర్ణ ఇండస్ట్రియల్ ప్రాజెక్టులు', 'संपूर्ण इंडस्ट्रियल प्रोजेक्ट्स'),
      topics: [
        ['c12-1', t('ESP32 Automatic Water Pump'), ['esp32-devkit-v1', 'hc-sr04', 'relay-1ch'], 'tank'],
        ['c12-2', t('Smart Energy Meter Monitoring'), ['ina219', 'modbus-meter'], 'modbus'],
        ['c12-3', t('RS485 Modbus Monitoring'), ['max3485', 'modbus-meter'], 'modbus'],
        ['c12-4', t('Industrial Motor Vibration Monitoring'), ['mpu6050'], 'vibration'],
        ['c12-5', t('LoRaWAN Sensor Monitoring'), ['rfm95w', 'antenna-865'], 'lora'],
        ['c12-6', t('Temperature and Humidity Monitoring'), ['bme280', 'ssd1306'], 'climate'],
        ['c12-7', t('PLC-Based Motor Control')],
        ['c12-8', t('Solar Monitoring System'), ['liion-18650', 'ina219']],
        ['c12-9', t('Industrial Gateway Integration')],
        ['c12-10', t('IoT Predictive Maintenance'), ['hlk-ld2410c', 'mpu6050'], 'radar'],
      ],
    },
  ]),
];

export function azCompletionStats() {
  const courses = AZ_COURSES.length;
  let totalTopics = 0;
  let completeTopics = 0;
  for (const c of AZ_COURSES) {
    for (const m of c.modules) {
      for (const tp of m.topics) {
        totalTopics++;
        if (tp.status === 'complete') completeTopics++;
      }
    }
  }
  return { courses, totalTopics, completeTopics, outlineTopics: totalTopics - completeTopics };
}

export function buildAzTrainerPrompt(course: AzCourse, mod: AzModule, topic: AzTopic, lang: Lang): string {
  const langName = lang === 'te' ? 'Telugu (తెలుగు)' : lang === 'hi' ? 'Hindi (हिन्दी)' : 'English';
  return `You are an AI Engineering Trainer. Always respond entirely in the user's currently selected language: English, Telugu, or Hindi. Do not default to Telugu. Do not mix languages unless the user explicitly requests it. Maintain technical accuracy and preserve standard technical terms such as ESP32, GPIO, voltage, current, resistor, buck converter, and LM2596 where appropriate.

CURRENTLY SELECTED LANGUAGE: ${langName}

CURRENT STUDY CONTEXT:
Course ${course.number}: ${course.title[lang]}
Module: ${mod.title[lang]}
Topic ${topic.number}: ${topic.title[lang]}
${topic.content[lang] ? `Key Formulas: ${topic.content[lang].formulas}\nSafety Note: ${topic.content[lang].safety}` : ''}

TEACHING RULES:
1. Respond ENTIRELY in ${langName}.
2. Explain from beginner to advanced industrial level with real-world examples, calculations, wiring, and safety rules.
3. Ask one check-in question at the end.`;
}
