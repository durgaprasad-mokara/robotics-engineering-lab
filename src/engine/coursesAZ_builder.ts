import type { ComparisonRow, DiagramKind, TopicContent20, Tr } from './coursesAZ_samples';
import type { Lang } from './lessons';

export interface DomainProfile {
  diagram: DiagramKind | 'converter' | 'microcontroller' | 'sensor' | 'protocol' | 'iot' | 'motor' | 'plc' | 'testing';
  domainName: Tr;
  formula: string;
  units: Tr;
  comparisonHeaders: Record<Lang, [string, string, string]>;
  comparisonRows: Record<Lang, ComparisonRow[]>;
  safety: Tr;
  caseStudy: Tr;
}

export const DOMAIN_PROFILES: Record<number, DomainProfile> = {
  1: {
    diagram: 'electricity',
    domainName: { en: 'Electrical Engineering', te: 'ఎలక్ట్రికల్ ఇంజనీరింగ్', hi: 'इलेक्ट्रिकल इंजीनियरिंग' },
    formula: 'V = I × R | P = V × I × cosφ | E = P × t',
    units: { en: 'Volt (V), Ampere (A), Ohm (Ω), Watt (W), kWh, Hz', te: 'Volt (V), Ampere (A), Ohm (Ω), Watt (W), kWh, Hz', hi: 'Volt (V), Ampere (A), Ohm (Ω), Watt (W), kWh, Hz' },
    comparisonHeaders: { en: ['Aspect', 'Single-Phase', 'Three-Phase'], te: ['అంశం', 'సింగిల్-ఫేజ్', 'త్రీ-ఫేజ్'], hi: ['पहलू', 'सिंगल-फेज़', 'थ्री-फेज़'] },
    comparisonRows: {
      en: [{ feature: 'Voltage (India)', a: '230 V L-N', b: '415 V L-L / 230 V L-N' }, { feature: 'Use', a: 'Homes & light loads', b: 'Industrial motors & heavy loads' }],
      te: [{ feature: 'వోల్టేజ్', a: '230 V L-N', b: '415 V L-L' }, { feature: 'ఉపయోగం', a: 'గృహ అవసరాలు', b: 'పారిశ్రామిక మోటార్లు' }],
      hi: [{ feature: 'वोल्टेज', a: '230 V L-N', b: '415 V L-L' }, { feature: 'उपयोग', a: 'घरेलू लोड', b: 'औद्योगिक मोटर' }],
    },
    safety: { en: 'Start with <=24 V DC isolated supplies. Never touch live 230 V/415 V conductors.', te: '<=24 V DC తోనే అభ్యసించండి. లైవ్ 230 V/415 V వైర్లను తాకవద్దు.', hi: '<=24 V DC पर ही अभ्यास करें। लाइव 230 V/415 V तार न छुएं।' },
    caseStudy: { en: 'Illustrative Case: Balancing 3-phase currents and tightening neutral lugs eliminated panel overheating.', te: 'ఉదాహరణ: 3-ఫేజ్ లోడ్లను సమతుల్యం చేయడం మరియు న్యూట్రల్ టైట్ చేయడం వల్ల ప్యానెల్ వేడెక్కడం ఆగింది.', hi: 'उदाहरण: 3-फेज़ लोड संतुलित करने और न्यूट्रल कसने से पैनल का अधिक गर्म होना बंद हुआ।' },
  },
  2: {
    diagram: 'converter',
    domainName: { en: 'Electronics Engineering', te: 'ఎలక్ట్రానిక్స్ ఇంజనీరింగ్', hi: 'इलेक्ट्रॉनिक्स इंजीनियरिंग' },
    formula: 'D = V_out / V_in (Buck) | τ = R × C | V_out = V_in × R2 / (R1 + R2)',
    units: { en: 'Ohm (Ω), Farad (F), Henry (H), Watt (W), Volt (V)', te: 'Ohm (Ω), Farad (F), Henry (H), Watt (W), Volt (V)', hi: 'Ohm (Ω), Farad (F), Henry (H), Watt (W), Volt (V)' },
    comparisonHeaders: { en: ['Feature', 'Linear Regulator (7805)', 'Buck Converter (LM2596)'], te: ['లక్షణం', 'Linear (7805)', 'Buck (LM2596)'], hi: ['विशेषता', 'Linear (7805)', 'Buck (LM2596)'] },
    comparisonRows: {
      en: [{ feature: 'Efficiency (12V→5V)', a: '~41% (high heat)', b: '~85–90% (low heat)' }, { feature: 'Principle', a: 'Drops excess voltage as heat', b: 'High-frequency PWM + inductor' }],
      te: [{ feature: 'సామర్థ్యం (12V→5V)', a: '~41% (వేడి ఎక్కువ)', b: '~85–90% (తక్కువ వేడి)' }, { feature: 'సూత్రం', a: 'అదనపు వోల్టేజ్ వేడిగా పోతుంది', b: 'PWM స్విచింగ్ + ఇండక్టర్' }],
      hi: [{ feature: 'दक्षता (12V→5V)', a: '~41% (अधिक गर्मी)', b: '~85–90% (कम गर्मी)' }, { feature: 'सिद्धांत', a: 'अतिरिक्त वोल्टेज ऊष्मा में बदलता है', b: 'PWM स्विचिंग + इंडक्टर' }],
    },
    safety: { en: 'Verify electrolytic capacitor polarity and add flyback diodes across inductive relay coils.', te: 'కెపాసిటర్ పొలారిటీ చూడండి మరియు రిలే కాయిల్స్‌కు ఫ్లైబ్యాక్ డయోడ్ వేయండి.', hi: 'कैपेसिटर की ध्रुवता जांचें और रिले कॉइल पर फ्लाईबैक डायोड लगाएं।' },
    caseStudy: { en: 'Illustrative Case: Replacing a hot 7805 with an LM2596 buck converter stabilized a 12 V-powered ESP32 node.', te: 'ఉదాహరణ: వేడెక్కుతున్న 7805 స్థానంలో LM2596 పెట్టడంతో 12 V ESP32 నోడ్ స్థిరపడింది.', hi: 'उदाहरण: गर्म होते 7805 की जगह LM2596 लगाने से 12 V ESP32 नोड स्थिर हो गया।' },
  },
  3: {
    diagram: 'microcontroller',
    domainName: { en: 'Embedded Systems & Microcontrollers', te: 'ఎంబెడెడ్ సిస్టమ్స్', hi: 'एम्बेडेड सिस्टम' },
    formula: 'V_adc = (Raw / 4095) × 3.3 V | Duty% = (Ton / T) × 100',
    units: { en: 'MHz, GPIO (3.3 V), 12-bit ADC, Baud (115200)', te: 'MHz, GPIO (3.3 V), 12-bit ADC, Baud (115200)', hi: 'MHz, GPIO (3.3 V), 12-bit ADC, Baud (115200)' },
    comparisonHeaders: { en: ['Feature', 'Arduino Uno', 'ESP32 DevKit'], te: ['అంశం', 'Arduino Uno', 'ESP32 DevKit'], hi: ['विशेषता', 'Arduino Uno', 'ESP32 DevKit'] },
    comparisonRows: {
      en: [{ feature: 'Logic Voltage', a: '5 V', b: '3.3 V (max ~3.6 V)' }, { feature: 'Wireless', a: 'None built-in', b: 'Wi-Fi + Bluetooth built-in' }],
      te: [{ feature: 'లాజిక్ వోల్టేజ్', a: '5 V', b: '3.3 V' }, { feature: 'వైర్‌లెస్', a: 'లేదు', b: 'Wi-Fi + Bluetooth ఉన్నాయి' }],
      hi: [{ feature: 'लॉजिक वोल्टेज', a: '5 V', b: '3.3 V' }, { feature: 'वायरलेस', a: 'बिल्ट-इन नहीं', b: 'Wi-Fi + Bluetooth बिल्ट-इन' }],
    },
    safety: { en: 'Never feed 5 V directly into 3.3 V ESP32 GPIOs; use a voltage divider or level shifter.', te: '3.3 V ESP32 GPIO కి నేరుగా 5 V ఇవ్వవద్దు; వోల్టేజ్ డివైడర్ వాడండి.', hi: '3.3 V ESP32 GPIO में सीधे 5 V न दें; वोल्टेज डिवाइडर का उपयोग करें।' },
    caseStudy: { en: 'Illustrative Case: Moving a sensor from input-only GPIO34 to output GPIO26 fixed an unlit status LED.', te: 'ఉదాహరణ: ఇన్‌పుట్-మాత్రమే అయిన GPIO34 నుండి GPIO26 కి మార్చడంతో LED వెలిగింది.', hi: 'उदाहरण: केवल-इनपुट GPIO34 से GPIO26 पर वायर बदलने से LED सही चलने लगी।' },
  },
  4: {
    diagram: 'sensor',
    domainName: { en: 'Sensors & Instrumentation', te: 'సెన్సార్లు & ఇన్స్ట్రుమెంటేషన్', hi: 'सेंसर और इंस्ट्रूमेंटेशन' },
    formula: 'Dist(cm) = Echo_us / 58 | I_4_20 = 4 + 16 × (X - Min)/(Max - Min)',
    units: { en: '°C, %RH, kPa/bar, cm, mm/s, mV/V, 4–20 mA', te: '°C, %RH, kPa/bar, cm, mm/s, mV/V, 4–20 mA', hi: '°C, %RH, kPa/bar, cm, mm/s, mV/V, 4–20 mA' },
    comparisonHeaders: { en: ['Signal', '0–10 V Voltage', '4–20 mA Current Loop'], te: ['సిగ్నల్', '0–10 V వోల్టేజ్', '4–20 mA కరెంట్ లూప్'], hi: ['सिग्नल', '0–10 V वोल्टेज', '4–20 mA करंट लूप'] },
    comparisonRows: {
      en: [{ feature: 'Long cable drop', a: 'Attenuates over distance', b: 'Immune to voltage drop' }, { feature: 'Wire-break detect', a: 'Reads 0 V (ambiguous)', b: '< 4 mA clearly flags open wire' }],
      te: [{ feature: 'పొడవైన కేబుల్', a: 'వోల్టేజ్ తగ్గుతుంది', b: 'కరెంట్ మారదు' }, { feature: 'వైర్ తెగితే', a: '0 V (గుర్తించడం కష్టం)', b: '< 4 mA తో సులభంగా తెలుస్తుంది' }],
      hi: [{ feature: 'लंबी केबल', a: 'वोल्टेज गिरता है', b: 'वोल्टेज ड्रॉप से अप्रभावित' }, { feature: 'तार टूटना', a: '0 V (अस्पष्ट)', b: '< 4 mA से तुरंत पता चलता है' }],
    },
    safety: { en: 'Check sensor excitation voltage (3.3 V, 5 V, or 24 V) and never treat a sensor timeout as a valid zero reading.', te: 'సెన్సార్ వోల్టేజ్ చెక్ చేయండి; టైమ్‌అవుట్‌ను సున్నా రీడింగ్‌గా తీసుకోవద్దు.', hi: 'सेंसर वोल्टेज जांचें; टाइमआउट को कभी शून्य रीडिंग न मानें।' },
    caseStudy: { en: 'Illustrative Case: Switching an ultrasonic tank sensor timeout to trigger a safe fault prevented pump dry-running.', te: 'ఉదాహరణ: సెన్సార్ టైమ్‌అవుట్ వద్ద పంప్ ఆపే ఫాల్ట్ పెట్టడంతో మోటార్ రక్షించబడింది.', hi: 'उदाहरण: सेंसर टाइमआउट पर पंप बंद करने से ड्राई-रन क्षति टली।' },
  },
  5: {
    diagram: 'protocol',
    domainName: { en: 'Industrial Communication & Protocols', te: 'ఇండస్ట్రియల్ కమ్యూనికేషన్', hi: 'इंडस्ट्रियल कम्युनिकेशन' },
    formula: 'Frame = [SlaveID][FC][Addr][Qty][CRC16] | 9600 8N1 ≈ 960 bytes/s',
    units: { en: 'bps (baud), 8N1, Ω (120 Ω), ms timeout, CRC-16', te: 'bps (baud), 8N1, Ω (120 Ω), ms timeout, CRC-16', hi: 'bps (baud), 8N1, Ω (120 Ω), ms timeout, CRC-16' },
    comparisonHeaders: { en: ['Feature', 'RS232', 'RS485'], te: ['అంశం', 'RS232', 'RS485'], hi: ['विशेषता', 'RS232', 'RS485'] },
    comparisonRows: {
      en: [{ feature: 'Signaling', a: 'Single-ended', b: 'Differential (A and B)' }, { feature: 'Distance / Nodes', a: '~15 m / 1-to-1', b: 'Up to 1200 m / 32+ nodes' }],
      te: [{ feature: 'సిగ్నలింగ్', a: 'సింగిల్-ఎండెడ్', b: 'డిఫరెన్షియల్ (A మరియు B)' }, { feature: 'దూరం / నోడ్స్', a: '~15 m / 1-to-1', b: '1200 m వరకు / 32+ నోడ్స్' }],
      hi: [{ feature: 'सिग्नलिंग', a: 'सिंगल-एंडेड', b: 'डिफरेंशियल (A और B)' }, { feature: 'दूरी / नोड्स', a: '~15 m / 1-to-1', b: '1200 m तक / 32+ नोड्स' }],
    },
    safety: { en: 'Keep RS485 twisted-pair cables separated from high-voltage 415 V motor power cables.', te: 'RS485 కేబుళ్లను 415 V పవర్ కేబుళ్లకు దూరంగా ఉంచండి.', hi: 'RS485 केबलों को 415 V मोटर पावर केबल से अलग रखें।' },
    caseStudy: { en: 'Illustrative Case: Swapping reversed A/B leads and matching 9600 8N1 restored Modbus RTU energy meter polling.', te: 'ఉదాహరణ: తారుమారైన A/B వైర్లు సరిచేసి 9600 8N1 సెట్ చేయడంతో Modbus రీడింగ్స్ వచ్చాయి.', hi: 'उदाहरण: उल्टे A/B तार ठीक करने और 9600 8N1 सेट करने से Modbus संचार शुरू हुआ।' },
  },
  6: {
    diagram: 'iot',
    domainName: { en: 'IoT & Industrial IoT', te: 'IoT & ఇండస్ట్రియల్ IoT', hi: 'IoT और इंडस्ट्रियल IoT' },
    formula: 'Link Budget (dB) = P_tx + G_tx + G_rx - FSPL | FSPL = 32.45 + 20log(f_MHz) + 20log(d_km)',
    units: { en: 'dBm, dBi, MHz (IN865), SF7–SF12, QoS 0/1/2', te: 'dBm, dBi, MHz (IN865), SF7–SF12, QoS 0/1/2', hi: 'dBm, dBi, MHz (IN865), SF7–SF12, QoS 0/1/2' },
    comparisonHeaders: { en: ['Protocol', 'Wi-Fi / MQTT', 'LoRaWAN (IN865)'], te: ['ప్రోటోకాల్', 'Wi-Fi / MQTT', 'LoRaWAN (IN865)'], hi: ['प्रोटोकॉल', 'Wi-Fi / MQTT', 'LoRaWAN (IN865)'] },
    comparisonRows: {
      en: [{ feature: 'Range', a: '30–100 m', b: '2–10+ km line-of-sight' }, { feature: 'Power', a: 'High (mA)', b: 'Ultra-low (battery years)' }],
      te: [{ feature: 'రేంజ్', a: '30–100 m', b: '2–10+ km' }, { feature: 'పవర్', a: 'ఎక్కువ', b: 'చాలా తక్కువ' }],
      hi: [{ feature: 'रेंज', a: '30–100 m', b: '2–10+ km' }, { feature: 'पावर', a: 'अधिक', b: 'अति कम' }],
    },
    safety: { en: 'Never expose unauthenticated MQTT brokers or pump-control endpoints to the public internet; enforce TLS.', te: 'పాస్‌వర్డ్ లేని MQTT బ్రోకర్లను పబ్లిక్ ఇంటర్నెట్‌లో ఉంచవద్దు; TLS వాడండి.', hi: 'बिना प्रमाणीकरण वाले MQTT ब्रोकर पब्लिक न छोड़ें; TLS लागू करें।' },
    caseStudy: { en: 'Illustrative Case: Migrating a remote farm pump node from Wi-Fi to IN865 LoRaWAN achieved 3.5 km telemetry.', te: 'ఉదాహరణ: పొలం పంప్ నోడ్‌ను Wi-Fi నుండి IN865 LoRaWAN కు మార్చడంతో 3.5 km రేంజ్ వచ్చింది.', hi: 'उदाहरण: रिमोट पंप नोड को Wi-Fi से IN865 LoRaWAN पर लाने से 3.5 km रेंज मिली।' },
  },
  7: {
    diagram: 'motor',
    domainName: { en: 'Electrical Machines & Motor Control', te: 'ఎలక్ట్రికల్ మెషీన్లు & మోటార్ కంట్రోల్', hi: 'इलेक्ट्रिकल मशीन और मोटर कंट्रोल' },
    formula: 'N_s = 120 × f / P | Slip s = (N_s - N_r) / N_s | T = 9550 × P_kW / N_rpm',
    units: { en: 'kW, RPM, N·m, A, 415 V AC, 50 Hz', te: 'kW, RPM, N·m, A, 415 V AC, 50 Hz', hi: 'kW, RPM, N·m, A, 415 V AC, 50 Hz' },
    comparisonHeaders: { en: ['Starter', 'DOL Starter', 'Star-Delta Starter'], te: ['స్టార్టర్', 'DOL స్టార్టర్', 'స్టార్-డెల్టా స్టార్టర్'], hi: ['स्टार्टर', 'DOL स्टार्टर', 'स्टार-डेल्टा स्टार्टर'] },
    comparisonRows: {
      en: [{ feature: 'Starting Current', a: '6–8× Full-Load Current', b: 'Reduced to 1/3 of DOL' }, { feature: 'Typical Motor Size', a: 'Up to ~5 kW', b: 'Above 5–7.5 kW' }],
      te: [{ feature: 'స్టార్టింగ్ కరెంట్', a: '6–8 రెట్లు', b: 'DOL లో 1/3 వంతు' }, { feature: 'మోటార్ సైజు', a: '~5 kW వరకు', b: '5–7.5 kW పైన' }],
      hi: [{ feature: 'स्टार्टिंग करंट', a: '6–8 गुना', b: 'DOL का 1/3' }, { feature: 'मोटर क्षमता', a: '~5 kW तक', b: '5–7.5 kW से ऊपर' }],
    },
    safety: { en: 'Simulate 415 V 3-phase motor circuits in DeltaV Lab only; physical panels require LOTO and licensed electricians.', te: '415 V 3-ఫేజ్ మోటార్లను DeltaV ల్యాబ్‌లో మాత్రమే సిమ్యులేట్ చేయండి.', hi: '415 V 3-फेज़ मोटर केवल DeltaV लैब में सिमुलेट करें।' },
    caseStudy: { en: 'Illustrative Case: Wiring K1 (13–14) across Start fixed a DOL starter that dropped out upon button release.', te: 'ఉదాహరణ: K1 (13–14) ను Start కు పారలల్‌గా కలపడంతో సెల్ఫ్-హోల్డింగ్ సమస్య తీరింది.', hi: 'उदाहरण: K1 (13–14) को Start के पैरेलल जोड़ने से सेल्फ-होल्डिंग ठीक हो गई।' },
  },
  8: {
    diagram: 'plc',
    domainName: { en: 'PLC, HMI & SCADA', te: 'PLC, HMI & SCADA', hi: 'PLC, HMI और SCADA' },
    formula: 'Scale: Y = Ymin + (X - Xmin) × (Ymax - Ymin)/(Xmax - Xmin)',
    units: { en: 'ms scan time, 24 V DC DI/DO, 0–27648 counts', te: 'ms scan time, 24 V DC DI/DO, 0–27648 counts', hi: 'ms scan time, 24 V DC DI/DO, 0–27648 counts' },
    comparisonHeaders: { en: ['System', 'PLC', 'SCADA / HMI'], te: ['వ్యవస్థ', 'PLC', 'SCADA / HMI'], hi: ['प्रणाली', 'PLC', 'SCADA / HMI'] },
    comparisonRows: {
      en: [{ feature: 'Role', a: 'Real-time deterministic control', b: 'Visualization, alarms & logging' }, { feature: 'Safety E-Stop', a: 'Hardwired outside PLC', b: 'Display status only' }],
      te: [{ feature: 'పాత్ర', a: 'రియల్-టైమ్ కంట్రోల్', b: 'డ్యాష్‌బోర్డ్ & అలారాలు' }, { feature: 'E-Stop', a: 'హార్డ్‌వైర్డ్ సేఫ్టీ', b: 'స్టేటస్ చూపుతుంది' }],
      hi: [{ feature: 'भूमिका', a: 'रियल-टाइम नियंत्रण', b: 'विज़ुअलाइज़ेशन और अलार्म' }, { feature: 'E-Stop', a: 'हार्डवायर्ड सुरक्षा', b: 'केवल स्थिति दिखाता है' }],
    },
    safety: { en: 'Always hardwire Emergency Stop (NC) in series with contactor power, never rely on PLC software alone.', te: 'ఎమర్జెన్సీ స్టాప్ (NC) ని ఎల్లప్పుడూ PLC బయట హార్డ్‌వైర్ చేయండి.', hi: 'इमरजेंसी स्टॉप (NC) को हमेशा PLC के बाहर हार्डवायर करें।' },
    caseStudy: { en: 'Illustrative Case: Adding a 50 ms TON debounce timer in ladder logic eliminated false bottle-counter triggers.', te: 'ఉదాహరణ: ల్యాడర్ లాజిక్‌లో 50 ms TON టైమర్ పెట్టడంతో తప్పుడు కౌంటింగ్ ఆగింది.', hi: 'उदाहरण: लैडर लॉजिक में 50 ms TON टाइमर लगाने से गलत काउंटिंग बंद हुई।' },
  },
  9: {
    diagram: 'motor',
    domainName: { en: 'Robotics & Control Systems', te: 'రోబోటిక్స్ & కంట్రోల్ సిస్టమ్స్', hi: 'रोबोटिक्स और कंट्रोल सिस्टम' },
    formula: 'u(t) = Kp·e(t) + Ki·∫e(t)dt + Kd·de/dt | Servo: 50 Hz (1–2 ms pulse)',
    units: { en: 'deg, rad/s, pulses/rev, Hz, N·m', te: 'deg, rad/s, pulses/rev, Hz, N·m', hi: 'deg, rad/s, pulses/rev, Hz, N·m' },
    comparisonHeaders: { en: ['Actuator', 'Servo Motor', 'Stepper Motor'], te: ['యాక్చుయేటర్', 'సర్వో మోటార్', 'స్టెప్పర్ మోటార్'], hi: ['एक्चुएटर', 'सर्वो मोटर', 'स्टेपर मोटर'] },
    comparisonRows: {
      en: [{ feature: 'Feedback', a: 'Closed-loop encoder', b: 'Open-loop steps (usually)' }, { feature: 'High speed torque', a: 'Maintains high torque', b: 'Torque drops at high RPM' }],
      te: [{ feature: 'ఫీడ్‌బ్యాక్', a: 'ఎన్‌కోడర్ క్లోజ్‌డ్-లూప్', b: 'ఓపెన్-లూప్ స్టెప్స్' }, { feature: 'అధిక వేగం', a: 'ఎక్కువ టార్క్ ఉంటుంది', b: 'వేగంతో టార్క్ తగ్గుతుంది' }],
      hi: [{ feature: 'फीडबैक', a: 'एन्कोडर क्लोज्ड-लूप', b: 'ओपन-लूप स्टेप्स' }, { feature: 'उच्च गति', a: 'उच्च टॉर्क बना रहता है', b: 'गति बढ़ने पर टॉर्क घटता है' }],
    },
    safety: { en: 'Power servo/stepper drivers from an external supply, never from the ESP32 3V3 pin.', te: 'సర్వో/స్టెప్పర్ మోటార్లకు ESP32 3V3 నుండి కాకుండా ప్రత్యేక పవర్ సప్లై ఇవ్వండి.', hi: 'सर्वो/स्टेपर को ESP32 3V3 पिन से नहीं, अलग पावर सप्लाई से चलाएं।' },
    caseStudy: { en: 'Illustrative Case: Tuning PID derivative gain (Kd) damped oscillation on a robotic arm joint.', te: 'ఉదాహరణ: PID లో Kd ట్యూన్ చేయడంతో రోబోటిక్ ఆర్మ్ కంపనం తగ్గింది.', hi: 'उदाहरण: PID में Kd ट्यून करने से रोबोटिक आर्म का कंपन रुक गया।' },
  },
  10: {
    diagram: 'converter',
    domainName: { en: 'Power Electronics & Renewable Energy', te: 'పవర్ ఎలక్ట్రానిక్స్ & రెన్యూవబుల్ ఎనర్జీ', hi: 'पावर इलेक्ट्रॉनिक्स और नवीकरणीय ऊर्जा' },
    formula: 'P_mp = V_mp × I_mp | E_bat(Wh) = V_nom × Ah | Panel_W = Wh_day / (Sun_h × Eff)',
    units: { en: 'Wp, Voc, Isc, Ah, Wh, % efficiency', te: 'Wp, Voc, Isc, Ah, Wh, % efficiency', hi: 'Wp, Voc, Isc, Ah, Wh, % efficiency' },
    comparisonHeaders: { en: ['Controller', 'PWM Charge Controller', 'MPPT Charge Controller'], te: ['కంట్రోలర్', 'PWM కంట్రోలర్', 'MPPT కంట్రోలర్'], hi: ['कंट्रोलर', 'PWM कंट्रोलर', 'MPPT कंट्रोलर'] },
    comparisonRows: {
      en: [{ feature: 'Power Harvest', a: 'Pulls panel down to battery V', b: 'Tracks Vmp (+15–30% energy)' }, { feature: 'Cost', a: 'Lower (small systems)', b: 'Higher (medium/large PV)' }],
      te: [{ feature: 'శక్తి ఉత్పత్తి', a: 'బ్యాటరీ V కి లాగుతుంది', b: 'Vmp ట్రాక్ చేస్తుంది (+15–30%)' }, { feature: 'ధర', a: 'తక్కువ', b: 'ఎక్కువ' }],
      hi: [{ feature: 'ऊर्जा उत्पादन', a: 'बैटरी V पर सीमित', b: 'Vmp ट्रैक करता है (+15–30%)' }, { feature: 'लागत', a: 'कम', b: 'अधिक' }],
    },
    safety: { en: 'Always use a BMS with Lithium-ion 18650 packs; never short-circuit or overcharge cells above 4.2 V.', te: 'Li-ion 18650 బ్యాటరీలకు ఎల్లప్పుడూ BMS వాడండి; 4.2 V దాటి ఛార్జ్ చేయవద్దు.', hi: 'Li-ion 18650 बैटरी के साथ हमेशा BMS लगाएं; 4.2 V से अधिक चार्ज न करें।' },
    caseStudy: { en: 'Illustrative Case: Upgrading a remote weather station to MPPT + Li-ion BMS added 2 extra days of autonomy.', te: 'ఉదాహరణ: MPPT + BMS పెట్టడంతో వెదర్ స్టేషన్ బ్యాకప్ 2 రోజులు పెరిగింది.', hi: 'उदाहरण: MPPT + BMS लगाने से रिमोट स्टेशन का बैकअप 2 दिन बढ़ गया।' },
  },
  11: {
    diagram: 'testing',
    domainName: { en: 'Electrical Quality Control & Testing', te: 'ఎలక్ట్రికల్ క్వాలిటీ కంట్రోల్ & టెస్టింగ్', hi: 'इलेक्ट्रिकल क्वालिटी कंट्रोल और टेस्टिंग' },
    formula: 'IR_min = 1 MΩ/kV + 1 MΩ | %Error = ((Measured - True) / True) × 100',
    units: { en: 'Ω, MΩ (500 V DC Megger), V, A, % tolerance', te: 'Ω, MΩ (500 V DC Megger), V, A, % tolerance', hi: 'Ω, MΩ (500 V DC Megger), V, A, % tolerance' },
    comparisonHeaders: { en: ['Test', 'Continuity Test', 'Insulation Resistance (Megger)'], te: ['పరీక్ష', 'కంటిన్యూటీ టెస్ట్', 'ఇన్సులేషన్ (మెగ్గర్)'], hi: ['परीक्षण', 'कंटिन्यूटी टेस्ट', 'इंसुलेशन (मेगर)'] },
    comparisonRows: {
      en: [{ feature: 'Test Voltage', a: 'Low (<5 V DC)', b: 'High (250–1000 V DC)' }, { feature: 'Pass Target', a: 'Near 0 Ω (<1 Ω)', b: 'High (>1–100 MΩ)' }],
      te: [{ feature: 'టెస్ట్ వోల్టేజ్', a: 'తక్కువ (<5 V DC)', b: 'అధికం (250–1000 V DC)' }, { feature: 'పాస్ లక్ష్యం', a: 'సున్నాకు దగ్గర (<1 Ω)', b: 'ఎక్కువ (>1–100 MΩ)' }],
      hi: [{ feature: 'टेस्ट वोल्टेज', a: 'कम (<5 V DC)', b: 'उच्च (250–1000 V DC)' }, { feature: 'पास मान', a: 'लगभग 0 Ω (<1 Ω)', b: 'उच्च (>1–100 MΩ)' }],
    },
    safety: { en: 'Disconnect sensitive electronics (ESP32, VFDs, PLCs) before applying 500 V DC Megger insulation tests.', te: '500 V మెగ్గర్ టెస్ట్ ముందు ESP32, VFD, PLC లను డిస్కనెక్ట్ చేయండి.', hi: '500 V मेगर टेस्ट से पहले ESP32, VFD और PLC को डिस्कनेक्ट करें।' },
    caseStudy: { en: 'Illustrative Case: A pre-dispatch Megger test caught a 0.2 MΩ moisture fault inside a motor terminal box.', te: 'ఉదాహరణ: ప్రీ-డిస్పాచ్ మెగ్గర్ టెస్ట్ మోటార్ బాక్స్‌లో తేమ ఫాల్ట్‌ను పట్టుకుంది.', hi: 'उदाहरण: प्री-डिस्पैच मेगर टेस्ट ने मोटर टर्मिनल बॉक्स में नमी का दोष पकड़ा।' },
  },
  12: {
    diagram: 'iot',
    domainName: { en: 'Practical Industrial Projects', te: 'ప్రాక్టికల్ ఇండస్ట్రియల్ ప్రాజెక్టులు', hi: 'प्रैक्टिकल इंडस्ट्रियल प्रोजेक्ट्स' },
    formula: 'System Uptime + Fail-Safe Fault Handling + Verified Calibration',
    units: { en: 'V, A, W, °C, cm, dBm, ms', te: 'V, A, W, °C, cm, dBm, ms', hi: 'V, A, W, °C, cm, dBm, ms' },
    comparisonHeaders: { en: ['Mode', 'Virtual Simulation', 'Physical Deployment'], te: ['మోడ్', 'వర్చువల్ సిమ్యులేషన్', 'ఫిజికల్ డిప్లాయ్‌మెంట్'], hi: ['मोड', 'वर्चुअल सिमुलेशन', 'भौतिक परिनियोजन'] },
    comparisonRows: {
      en: [{ feature: 'Purpose', a: 'Safe logic & wiring learning', b: 'Real-world operation' }, { feature: 'Certification', a: 'Educational model only', b: 'Requires datasheet & compliance checks' }],
      te: [{ feature: 'ఉద్దేశ్యం', a: 'సురక్షిత అభ్యాసం', b: 'నిజమైన ఆపరేషన్' }, { feature: 'ధృవీకరణ', a: 'ఎడ్యుకేషనల్ మోడల్ మాత్రమే', b: 'నిజమైన నిబంధనలు పాటించాలి' }],
      hi: [{ feature: 'उद्देश्य', a: 'सुरक्षित अभ्यास', b: 'वास्तविक संचालन' }, { feature: 'प्रमाणन', a: 'केवल शैक्षिक मॉडल', b: 'डेटाशीट व नियमों का पालन जरूरी' }],
    },
    safety: { en: 'Always separate 12 V/24 V control experiments from 230 V/415 V mains; use qualified supervision for industrial commissioning.', te: '12 V/24 V ప్రయోగాలను 230 V/415 V మెయిన్స్ నుండి వేరుగా ఉంచండి.', hi: '12 V/24 V प्रयोगों को 230 V/415 V मेन्स से अलग रखें।' },
    caseStudy: { en: 'Illustrative Case: Combining hysteresis, sensor timeout fault-off, and a hardware high-high float prevented tank overflow.', te: 'ఉదాహరణ: హిస్టెరిసిస్, సెన్సార్ ఫాల్ట్-ఆఫ్ మరియు ఫ్లోట్ స్విచ్ ట్యాంక్ ఓవర్‌ఫ్లోను ఆపాయి.', hi: 'उदाहरण: हिस्टेरेसिस, सेंसर फॉल्ट-ऑफ और फ्लोट स्विच ने टैंक ओवरफ्लो रोका।' },
  },
};

export function buildDomainTopicContent(courseNum: number, title: Tr, partIds?: string[]): Record<Lang, TopicContent20> {
  const p = DOMAIN_PROFILES[courseNum] ?? DOMAIN_PROFILES[1]!;

  const make = (l: Lang): TopicContent20 => {
    const t = title[l];
    const d = p.domainName[l];
    if (l === 'en') {
      return {
        intro: `${t} is an essential topic in ${d}. Understanding it enables engineers to design reliable systems, interpret datasheets, and troubleshoot real industrial equipment.`,
        definition: `${t}: A core engineering principle, device, or method in ${d} governing how energy, signals, or control actions are safely managed.`,
        whyUse: `Mastering ${t} prevents common field failures such as overloads, signal distortion, improper protection, and unsafe wiring.`,
        workingPrinciple: `1. Supply or input signal enters the stage.\n2. The ${t} mechanism processes or switches energy/data within rated limits.\n3. Output drives the load or controller with feedback and protection.`,
        types: `Classified by voltage/current rating, operating speed, mounting (DIN-rail, PCB, field), and relevant IEC/IS standards.`,
        unitsSpecs: `Key units: ${p.units.en}. Always verify exact ratings in the manufacturer datasheet.`,
        diagramCaption: `Technical block/circuit illustration for ${t} in ${d}.`,
        examples3: [
          `Household: Applying ${t} principles in domestic distribution, adapters, or appliances.`,
          `Industrial: Deploying ${t} inside factory control panels, motors, or PLC racks.`,
          `IoT / Embedded: Integrating ${t} with ESP32, sensors, and telemetry dashboards.`,
        ],
        caseStudy: p.caseStudy.en,
        practicalDemo: `1. Ensure power is OFF.\n2. Inspect ${partIds?.join(', ') || t} terminals.\n3. Wire on the 3D Bench or DeltaV Lab.\n4. Run simulation and verify measurements.`,
        formulas: p.formula,
        comparisonHeaders: p.comparisonHeaders.en,
        comparisonRows: p.comparisonRows.en,
        prosCons: `Advantages: Predictable performance and easier diagnostics. Limitations: Must stay within thermal, voltage, and EMC limits.`,
        safety: p.safety.en,
        troubleshooting: `1. Check supply voltage. 2. Inspect continuity with power OFF. 3. Verify polarity/pinout. 4. Check protection or fault indicators.`,
        interview: [
          { q: `What is ${t}?`, a: `It is a key concept/component in ${d} used for reliable energy, signal, or control management.` },
          { q: `Where is ${t} used in industry?`, a: `Widely used in industrial panels, automation lines, power distribution, and IIoT monitoring.` },
          { q: `What is the first troubleshooting step for ${t}?`, a: `Verify supply availability, common ground, and protection status before swapping parts.` },
          { q: `Which safety rule applies when testing ${t}?`, a: p.safety.en },
          { q: `Why check the datasheet before using ${t}?`, a: `To confirm exact voltage, current, pinout, and environmental limits.` },
        ],
        mcqs: [
          { q: `Which engineering domain primarily covers ${t}?`, options: ['Civil surveying', d, 'Textile dyeing', 'Geology'], correct: 1, why: `${t} is a core topic in ${d}.` },
          { q: `What should you always verify before energizing ${t}?`, options: ['Wire colour only', 'Datasheet ratings, polarity, and protection', 'Ambient humidity only', 'Nothing'], correct: 1, why: 'Checking ratings and protection prevents damage and hazards.' },
          { q: `Which tool verifies voltage safely on a live low-voltage panel?`, options: ['Hammer', 'Multimeter in V mode (parallel)', 'Continuity mode while live', 'File'], correct: 1, why: 'Voltage is measured in parallel with a multimeter in ACV/DCV mode.' },
          { q: `When ${t} fails to respond, what is the first check?`, options: ['Replace everything', 'Check supply voltage, fuses/MCB, and connections', 'Increase voltage', 'Remove ground'], correct: 1, why: 'Power and continuity checks isolate most faults quickly.' },
          { q: `Why do we separate virtual simulation from physical hardware commissioning?`, options: ['No difference', 'Simulations are educational models and do not certify real safety compliance', 'Simulations run slower', 'Hardware needs no datasheet'], correct: 1, why: 'Real installations require certified components, standards, and qualified engineers.' },
        ],
        assignment: `Build or simulate a circuit for ${t}, record key measurements, and summarize one industrial use case.`,
        summary: `${t} is foundational to ${d}; combine datasheet verification, colour-coded wiring, and systematic testing.`,
        nextTopicNote: `Continue to the next topic in ${d} to build on this foundation.`,
      };
    }
    if (l === 'te') {
      return {
        intro: `${d} లో ${t} ఒక ముఖ్యమైన అంశం. దీనిని అర్థం చేసుకోవడం వల్ల సురక్షితమైన డిజైన్ మరియు ట్రబుల్‌షూటింగ్ చేయవచ్చు.`,
        definition: `${t}: ${d} లో విద్యుత్ శక్తి, సిగ్నల్స్ లేదా కంట్రోల్‌ను సురక్షితంగా నిర్వహించే ప్రామాణిక సూత్రం లేదా పరికరం.`,
        whyUse: `${t} పై అవగాహన ఉంటే ఓవర్‌లోడ్, సిగ్నల్ నాయిస్ మరియు వైరింగ్ లోపాలను నివారించవచ్చు.`,
        workingPrinciple: `1. ఇన్‌పుట్ సప్లై లేదా సిగ్నల్ ప్రవేశిస్తుంది.\n2. ${t} రేటింగ్స్ ప్రకారం శక్తి/డేటాను ప్రాసెస్ చేస్తుంది.\n3. అవుట్‌పుట్ లోడ్‌ను సురక్షితంగా నడుపుతుంది.`,
        types: `వోల్టేజ్/కరెంట్ రేటింగ్, మౌంటింగ్ (DIN-రైల్, PCB) మరియు IEC ప్రమాణాల ఆధారంగా వర్గీకరిస్తారు.`,
        unitsSpecs: `ముఖ్య యూనిట్లు: ${p.units.te}. ఎల్లప్పుడూ తయారీదారు డేటాషీట్ పరిశీలించండి.`,
        diagramCaption: `${d} లో ${t} యొక్క టెక్నికల్ బ్లాక్/సర్క్యూట్ చిత్రం.`,
        examples3: [
          `గృహ: ఇంట్లో విద్యుత్ ప్యానెల్ మరియు ఉపకరణాలలో ${t} వినియోగం.`,
          `పారిశ్రామిక: ఫ్యాక్టరీ కంట్రోల్ ప్యానెళ్లు మరియు PLC వ్యవస్థలలో ${t}.`,
          `IoT / ఎంబెడెడ్: ESP32 మరియు సెన్సార్లతో ${t} అనుసంధానం.`,
        ],
        caseStudy: p.caseStudy.te,
        practicalDemo: `1. పవర్ OFF లో ఉంచండి.\n2. ${partIds?.join(', ') || t} టెర్మినల్స్ చూడండి.\n3. 3D బెంచ్ లేదా DeltaV ల్యాబ్‌లో వైరింగ్ చేసి పరీక్షించండి.`,
        formulas: p.formula,
        comparisonHeaders: p.comparisonHeaders.te,
        comparisonRows: p.comparisonRows.te,
        prosCons: `ప్రయోజనాలు: నమ్మకమైన పనితీరు మరియు సులభ డయాగ్నోస్టిక్స్. పరిమితులు: థర్మల్ మరియు వోల్టేజ్ పరిమితులు పాటించాలి.`,
        safety: p.safety.te,
        troubleshooting: `1. సప్లై వోల్టేజ్ చూడండి. 2. పవర్ OFF చేసి కంటిన్యూటీ చెక్ చేయండి. 3. పిన్అవుట్ మరియు ఫాల్ట్ ఇండికేటర్లు చూడండి.`,
        interview: [
          { q: `${t} అంటే ఏమిటి?`, a: `${d} లో శక్తి/సిగ్నల్ నియంత్రణకు వాడే ముఖ్యమైన విధానం.` },
          { q: `పరిశ్రమలలో ${t} ఎక్కడ వాడతారు?`, a: `ఇండస్ట్రియల్ ప్యానెళ్లు, ఆటోమేషన్ మరియు IIoT లో వాడతారు.` },
          { q: `మొదటి ట్రబుల్‌షూటింగ్ దశ ఏమిటి?`, a: `సప్లై వోల్టేజ్, గ్రౌండ్ మరియు ప్రొటెక్షన్ చెక్ చేయడం.` },
          { q: `పరీక్షించేటప్పుడు భద్రతా నియమం ఏమిటి?`, a: p.safety.te },
          { q: `డేటాషీట్ ఎందుకు చూడాలి?`, a: `ఖచ్చితమైన వోల్టేజ్, కరెంట్ మరియు పిన్ పరిమితుల కోసం.` },
        ],
        mcqs: [
          { q: `${t} ఏ ఇంజనీరింగ్ విభాగంలో భాగం?`, options: ['సివిల్ సర్వేయింగ్', d, 'టెక్స్‌టైల్', 'జియాలజీ'], correct: 1, why: `${t} అనేది ${d} లో ముఖ్యమైన అంశం.` },
          { q: `పవర్ ఆన్ చేసే ముందు ఏమి చెక్ చేయాలి?`, options: ['వైర్ రంగు మాత్రమే', 'డేటాషీట్ రేటింగ్స్, పొలారిటీ, ప్రొటెక్షన్', 'తేమ మాత్రమే', 'ఏమీ వద్దు'], correct: 1, why: 'రేటింగ్స్ మరియు ప్రొటెక్షన్ చెక్ చేయడం వల్ల నష్టం జరగదు.' },
          { q: `లైవ్ లో-వోల్టేజ్ ప్యానెల్‌లో వోల్టేజ్ ఎలా కొలవాలి?`, options: ['సుత్తితో', 'మల్టీమీటర్ V మోడ్ (పారలల్)', 'లైవ్ కంటిన్యూటీ', 'ఫైల్'], correct: 1, why: 'వోల్టేజ్ ఎల్లప్పుడూ పారలల్‌లో కొలుస్తారు.' },
          { q: `${t} పనిచేయకపోతే మొదటి తనిఖీ ఏమిటి?`, options: ['అన్నీ మార్చడం', 'సప్లై వోల్టేజ్, ఫ్యూజ్/MCB, కనెక్షన్లు చెక్ చేయడం', 'వోల్టేజ్ పెంచడం', 'గ్రౌండ్ తీయడం'], correct: 1, why: 'పవర్ మరియు కంటిన్యూటీ చెక్‌తో చాలా లోపాలు దొరుకుతాయి.' },
          { q: `వర్చువల్ సిమ్యులేషన్ మరియు నిజమైన హార్డ్‌వేర్ ఎందుకు వేరు?`, options: ['తేడా లేదు', 'సిమ్యులేషన్ అభ్యాసం కోసమే, నిజమైన సేఫ్టీ సర్టిఫికేషన్ కాదు', 'సిమ్యులేషన్ నెమ్మది', 'హార్డ్‌వేర్‌కు డేటాషీట్ అక్కర్లేదు'], correct: 1, why: 'నిజమైన ఇన్‌స్టాలేషన్లకు ధృవీకరించిన భాగాలు మరియు నిపుణులు అవసరం.' },
        ],
        assignment: `${t} కోసం సర్క్యూట్ నిర్మించి లేదా సిమ్యులేట్ చేసి కొలతలు నమోదు చేయండి.`,
        summary: `${t} అనేది ${d} కు పునాది; డేటాషీట్, రంగు కోడ్ వైరింగ్ మరియు సురక్షిత టెస్టింగ్ పాటించండి.`,
        nextTopicNote: `ఈ విభాగంలోని తదుపరి అంశానికి వెళ్ళండి.`,
      };
    }
    return {
      intro: `${d} में ${t} एक महत्वपूर्ण विषय है। इसे समझने से सुरक्षित डिज़ाइन और समस्या निवारण आसान होता है।`,
      definition: `${t}: ${d} में ऊर्जा, सिग्नल या नियंत्रण को सुरक्षित रूप से संभालने वाला मुख्य सिद्धांत या उपकरण।`,
      whyUse: `${t} की सही समझ से ओवरलोड, सिग्नल नॉइज़ और वायरिंग दोषों से बचा जा सकता है।`,
      workingPrinciple: `1. इनपुट सप्लाई या सिग्नल प्रवेश करता है।\n2. ${t} निर्धारित सीमाओं में ऊर्जा/डेटा को प्रोसेस करता है।\n3. आउटपुट सुरक्षित रूप से लोड चलाता है।`,
      types: `वोल्टेज/करंट रेटिंग, माउंटिंग (DIN-रेल, PCB) और IEC मानकों के आधार पर वर्गीकृत।`,
      unitsSpecs: `मुख्य इकाइयाँ: ${p.units.hi}। हमेशा निर्माता डेटाशीट की पुष्टि करें।`,
      diagramCaption: `${d} में ${t} का तकनीकी ब्लॉक/सर्किट आरेख।`,
      examples3: [
        `घरेलू: घरेलू पैनल और उपकरणों में ${t} का उपयोग।`,
        `औद्योगिक: फैक्ट्री कंट्रोल पैनल और PLC सिस्टम में ${t}।`,
        `IoT / एम्बेडेड: ESP32 और सेंसर के साथ ${t} का एकीकरण।`,
      ],
      caseStudy: p.caseStudy.hi,
      practicalDemo: `1. पावर OFF सुनिश्चित करें।\n2. ${partIds?.join(', ') || t} के टर्मिनल जांचें।\n3. 3D बेंच या DeltaV लैब में वायरिंग कर सिमुलेशन चलाएं।`,
      formulas: p.formula,
      comparisonHeaders: p.comparisonHeaders.hi,
      comparisonRows: p.comparisonRows.hi,
      prosCons: `लाभ: विश्वसनीय प्रदर्शन और आसान डायग्नोस्टिक्स। सीमाएं: थर्मल और वोल्टेज सीमाओं का पालन जरूरी है।`,
      safety: p.safety.hi,
      troubleshooting: `1. सप्लाई वोल्टेज जांचें। 2. पावर OFF करके कंटिन्यूटी जांचें। 3. पिनआउट और फॉल्ट इंडिकेटर देखें।`,
      interview: [
        { q: `${t} क्या है?`, a: `${d} में ऊर्जा या सिग्नल प्रबंधन का एक प्रमुख सिद्धांत/उपकरण।` },
        { q: `उद्योग में ${t} का उपयोग कहाँ होता है?`, a: `कंट्रोल पैनल, ऑटोमेशन और IIoT मॉनिटरिंग में।` },
        { q: `पहली ट्रबलशूटिंग जांच क्या है?`, a: `सप्लाई वोल्टेज, कॉमन ग्राउंड और सुरक्षा स्थिति जांचना।` },
        { q: `परीक्षण के समय सुरक्षा नियम क्या है?`, a: p.safety.hi },
        { q: `डेटाशीट क्यों देखें?`, a: `सही वोल्टेज, करंट और पिन सीमाओं की पुष्टि के लिए।` },
      ],
      mcqs: [
        { q: `${t} किस इंजीनियरिंग क्षेत्र का हिस्सा है?`, options: ['सिविल सर्वे', d, 'टेक्सटाइल', 'भूविज्ञान'], correct: 1, why: `${t}, ${d} का मुख्य विषय है।` },
        { q: `पावर चालू करने से पहले क्या जांचें?`, options: ['केवल तार का रंग', 'डेटाशीट रेटिंग, ध्रुवता और सुरक्षा', 'केवल नमी', 'कुछ नहीं'], correct: 1, why: 'रेटिंग और सुरक्षा जांच से नुकसान टलता है।' },
        { q: `लाइव लो-वोल्टेज पैनल पर वोल्टेज कैसे मापें?`, options: ['हथौड़े से', 'मल्टीमीटर V मोड (पैरेलल)', 'लाइव कंटिन्यूटी', 'फाइल'], correct: 1, why: 'वोल्टेज हमेशा पैरेलल में मापा जाता है।' },
        { q: `${t} काम न करे तो पहली जांच क्या होगी?`, options: ['सब बदल दें', 'सप्लाई वोल्टेज, फ्यूज़/MCB और कनेक्शन जांचें', 'वोल्टेज बढ़ाएं', 'ग्राउंड हटाएं'], correct: 1, why: 'पावर और कंटिन्यूटी जांच से अधिकांश दोष मिल जाते हैं।' },
        { q: `वर्चुअल सिमुलेशन और वास्तविक हार्डवेयर अलग क्यों हैं?`, options: ['कोई अंतर नहीं', 'सिमुलेशन केवल सीखने के लिए है, सुरक्षा प्रमाणन नहीं', 'सिमुलेशन धीमा है', 'हार्डवेयर को डेटाशीट नहीं चाहिए'], correct: 1, why: 'वास्तविक सिस्टम के लिए प्रमाणित उपकरण और योग्य इंजीनियर जरूरी हैं।' },
      ],
      assignment: `${t} के लिए सर्किट बनाएं या सिमुलेट करें और मुख्य माप दर्ज करें।`,
      summary: `${t}, ${d} का आधार है; डेटाशीट, रंग-कोड वायरिंग और सुरक्षित टेस्टिंग का पालन करें।`,
      nextTopicNote: `अगले विषय पर आगे बढ़ें।`,
    };
  };

  return { en: make('en'), te: make('te'), hi: make('hi') };
}
