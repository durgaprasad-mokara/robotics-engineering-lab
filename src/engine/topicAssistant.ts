import { ALL_ACADEMY_COURSES } from './academyTracks';
import type { TopicContent20 } from './coursesAZ_samples';
import type { Lang } from './lessons';
import { PART } from './parts';
import { ALL_ROBOTICS_LESSONS } from './roboticsCurriculum';
import { EMBEDDED_LESSONS } from './embeddedStudio';

export interface TopicContext {
  id: string;
  courseTitle: string;
  moduleTitle: string;
  title: string;
  content?: TopicContent20;
}

/** Dynamically generates exactly 5 topic-specific questions in EN, TE, or HI. */
export function generateTopicQuestions(topic: TopicContext, lang: Lang): [string, string, string, string, string] {
  const t = topic.title.trim();
  const low = t.toLowerCase();

  // Tailored 5-question set for AC and DC as specified
  if (low === 'ac and dc' || low.includes('ac and dc') || low.includes('ac మరియు dc') || low.includes('ac और dc')) {
    if (lang === 'te') {
      return [
        'AC మరియు DC ఎలక్ట్రిసిటీ అంటే ఏమిటి?',
        'AC మరియు DC మధ్య తేడా ఏమిటి?',
        'ఆల్టర్నేటింగ్ కరెంట్ (AC) ఎలా పనిచేస్తుంది?',
        'AC యొక్క ఫ్రీక్వెన్సీ ఎంత?',
        'AC మరియు DC యొక్క ప్రాక్టికల్ ఉపయోగాలు ఏమిటి?',
      ];
    }
    if (lang === 'hi') {
      return [
        'AC और DC इलेक्ट्रिसिटी क्या है?',
        'AC और DC में क्या अंतर है?',
        'अल्टरनेटिंग करंट (AC) कैसे काम करता है?',
        'AC की आवृत्ति (Frequency) कितनी होती है?',
        'AC और DC के व्यावहारिक अनुप्रयोग क्या हैं?',
      ];
    }
    return [
      'What is AC and DC electricity?',
      'What is the difference between AC and DC?',
      'How does alternating current work?',
      'What is the frequency of AC?',
      'What are the practical applications of AC and DC?',
    ];
  }

  if (lang === 'te') {
    return [
      `${t} అంటే ఏమిటి?`,
      `${t} ఎలా పనిచేస్తుంది?`,
      `${t} యొక్క ముఖ్యమైన సూత్రాలు లేదా స్పెసిఫికేషన్లు ఏమిటి?`,
      `${t} యొక్క ప్రాక్టికల్ మరియు పారిశ్రామిక ఉదాహరణలు ఇవ్వండి.`,
      `${t} లో వచ్చే సాధారణ సమస్యలు మరియు భద్రతా జాగ్రత్తలు ఏమిటి?`,
    ];
  }
  if (lang === 'hi') {
    return [
      `${t} क्या है?`,
      `${t} कैसे काम करता है?`,
      `${t} के मुख्य सूत्र या विनिर्देश (specifications) क्या हैं?`,
      `${t} के व्यावहारिक और औद्योगिक उदाहरण दीजिए।`,
      `${t} में सामान्य समस्याएं और सुरक्षा सावधानियां क्या हैं?`,
    ];
  }
  return [
    `What is ${t}?`,
    `How does ${t} work?`,
    `What are the key formulas or specifications for ${t}?`,
    `Give real-world and industrial examples of ${t}.`,
    `What are common faults and safety precautions for ${t}?`,
  ];
}

/** Answers topic questions & follow-ups from the active topic's content in EN, TE, or HI. */
export function answerTopicLocally(
  query: string,
  topic: TopicContext,
  history: Array<{ role: string; content: string }>,
  lang: Lang,
): string | null {
  const c = topic.content;
  if (!c) return null;

  const q = query.toLowerCase();
  const isFollowUp =
    history.length > 0 &&
    (q.includes('its ') || q.includes('it ') || q.includes('simple') || q.includes('example') || q.includes('frequency') ||
      q.includes('explain more') || q.includes('సరళంగా') || q.includes('ఉదాహరణ') || q.includes('सरल') || q.includes('उदाहरण'));

  // Detect clearly unrelated engineering topics when not a follow-up
  const knownOthers = ['radar', 'modbus', 'lorawan', 'plc', 'scada', 'robotics', 'solar', 'buck converter', 'lm2596', 'esp32', 'rs485', 'voltage', 'resistance', 'ac and dc'];
  const activeLow = topic.title.toLowerCase();
  const mentionedOther = knownOthers.find((kw) => q.includes(kw) && !activeLow.includes(kw) && !c.definition.toLowerCase().includes(kw) && !c.examples3.join(' ').toLowerCase().includes(kw));

  if (mentionedOther && !isFollowUp) {
    return {
      en: `This question about **${mentionedOther.toUpperCase()}** is outside the currently selected **${topic.title}** section. Please open the relevant section to explore that topic.`,
      te: `**${mentionedOther.toUpperCase()}** గురించిన ఈ ప్రశ్న ప్రస్తుతం ఎంచుకున్న **${topic.title}** విభాగం పరిధిలో లేదు. దయచేసి ఆ అంశాన్ని అన్వేషించడానికి సంబంధిత విభాగాన్ని తెరవండి.`,
      hi: `**${mentionedOther.toUpperCase()}** के बारे में यह प्रश्न वर्तमान में चयनित **${topic.title}** अनुभाग से बाहर है। कृपया उस विषय को जानने के लिए संबंधित अनुभाग खोलें।`,
    }[lang];
  }

  if (q.includes('simple') || q.includes('సరళ') || q.includes('सरल')) {
    return `**${topic.title}**\n\n${c.intro}\n\n**Example:** ${c.examples3[0]}`;
  }
  if (q.includes('difference') || q.includes('compare') || q.includes('vs') || q.includes('తేడా') || q.includes('अंतर')) {
    const rows = c.comparisonRows.map((r) => `- **${r.feature}**: ${r.a} | ${r.b}`).join('\n');
    return `**${c.comparisonHeaders[1]} vs ${c.comparisonHeaders[2]}**\n\n${rows}`;
  }
  if (q.includes('frequency') || q.includes('formula') || q.includes('spec') || q.includes('ఫ్రీక్వెన్సీ') || q.includes('సూత్ర') || q.includes('आवृत्ति') || q.includes('सूत्र')) {
    return `**${topic.title}**\n\n${c.unitsSpecs}\n\n**Formulas:**\n${c.formulas}`;
  }
  if (q.includes('how') || q.includes('work') || q.includes('ఎలా') || q.includes('कैसे')) {
    return `**${topic.title}**\n\n${c.workingPrinciple}`;
  }
  if (q.includes('example') || q.includes('application') || q.includes('industrial') || q.includes('ఉదాహరణ') || q.includes('उदाहरण') || q.includes('अनुप्रयोग')) {
    return `**${topic.title}**\n\n${c.examples3.map((e) => `- ${e}`).join('\n')}\n\n**Case Study:** ${c.caseStudy}`;
  }
  if (q.includes('fault') || q.includes('troubleshoot') || q.includes('safety') || q.includes('సమస్య') || q.includes('భద్రత') || q.includes('समस्या') || q.includes('सुरक्षा')) {
    return `**${topic.title}**\n\n**Troubleshooting:** ${c.troubleshooting}\n\n**Safety:** ${c.safety}`;
  }

  return `**${topic.title}**\n\n${c.definition}\n\n${c.whyUse}`;
}


export type DashboardSectionId =
  | 'overview'
  | 'bench'
  | 'electrical'
  | 'electronics'
  | 'components'
  | 'embedded'
  | 'esp32'
  | 'sensors'
  | 'iot'
  | 'comms'
  | 'robotics'
  | 'automotive'
  | 'water'
  | 'plc'
  | 'circuits'
  | 'calculators'
  | 'projects'
  | 'courses'
  | 'learning'
  | 'videoacademy'
  | 'links'
  | 'deltav'
  | 'blueprint'
  | 'settings'
  | 'modbus'
  | 'converter'
  | 'hexanalyzer'
  | 'workspace'
  | 'lab3d';

export interface DashboardSectionMeta {
  id: DashboardSectionId;
  label: Record<Lang, string>;
  view: 'overview' | 'bench' | 'components' | 'circuits' | 'calculators' | 'courses' | 'learning' | 'videoacademy' | 'deltav' | 'links' | 'projects' | 'blueprint' | 'settings' | 'robotics' | 'embedded' | 'modbus' | 'converter' | 'hexanalyzer' | 'workspace' | 'lab3d';
  courseId?: string;
  partId?: string;
  templateId?: string;
}

export const DASHBOARD_SECTIONS: DashboardSectionMeta[] = [
  { id: 'overview', label: { en: 'Overview', te: 'అవలోకనం', hi: 'ओवरव्यू' }, view: 'overview' },
  { id: 'workspace', label: { en: 'Execution Hub', te: 'ఎగ్జిక్యూషన్ హబ్', hi: 'एग्जीक्यूशन हब' }, view: 'workspace' },
  { id: 'bench', label: { en: '3D Bench', te: '3D బెంచ్', hi: '3D बेंच' }, view: 'bench' },
  { id: 'lab3d', label: { en: '3D Engineering Lab', te: '3D ఇంజనీరింగ్ ల్యాబ్', hi: '3D इंजीनियरिंग लैब' }, view: 'lab3d' },
  { id: 'electrical', label: { en: 'Electrical Engineering', te: 'ఎలక్ట్రికల్ ఇంజనీరింగ్', hi: 'इलेक्ट्रिकल इंजीनियरिंग' }, view: 'deltav', courseId: 'c01-electrical-fundamentals' },
  { id: 'electronics', label: { en: 'Electronics', te: 'ఎలక్ట్రానిక్స్', hi: 'इलेक्ट्रॉनिक्स' }, view: 'circuits', courseId: 'c02-electronics-engineering' },
  { id: 'components', label: { en: 'Components', te: 'భాగాలు', hi: 'कंपोनेंट्स' }, view: 'components', courseId: 'c02-electronics-engineering' },
  { id: 'embedded', label: { en: 'Embedded Studio', te: 'ఎంబెడెడ్ స్టూడియో', hi: 'एम्बेडेड स्टूडियो' }, view: 'embedded' },
  { id: 'modbus', label: { en: 'Modbus Studio', te: 'మోడ్‌బస్ స్టూడియో', hi: 'मोडबस स्टूडियो' }, view: 'modbus' },
  { id: 'converter', label: { en: 'Data Converter', te: 'డేటా కన్వర్టర్', hi: 'डेटा कनवर्टर' }, view: 'converter' },
  { id: 'hexanalyzer', label: { en: 'Hex Analyzer', te: 'హెక్స్ అనలైజర్', hi: 'हेक्स एनालाइजर' }, view: 'hexanalyzer' },
  { id: 'esp32', label: { en: 'ESP32', te: 'ESP32', hi: 'ESP32' }, view: 'bench', partId: 'esp32-devkit-v1', courseId: 'c03-embedded-systems' },
  { id: 'sensors', label: { en: 'Sensors', te: 'సెన్సార్లు', hi: 'सेंसर' }, view: 'components', partId: 'hc-sr04', courseId: 'c04-sensors-instrumentation' },
  { id: 'iot', label: { en: 'IoT & IIoT', te: 'IoT & IIoT', hi: 'IoT & IIoT' }, view: 'courses', courseId: 'c06-iot-iiot' },
  { id: 'comms', label: { en: 'Industrial Communication', te: 'ఇండస్ట్రియల్ కమ్యూనికేషన్', hi: 'इंडस्ट्रियल कम्युनिकेशन' }, view: 'courses', courseId: 'c05-industrial-comms' },
  { id: 'robotics', label: { en: 'Robotics Engineering', te: 'రోబోటిక్స్ ఇంజనీరింగ్', hi: 'रोबोटिक्स इंजीनियरिंग' }, view: 'robotics' },
  { id: 'automotive', label: { en: 'Automotive & EV', te: 'ఆటోమోటివ్ & EV', hi: 'ऑटोमोटिव और EV' }, view: 'courses', courseId: 'c10-power-renewable' },
  { id: 'water', label: { en: 'Water Metering', te: 'వాటర్ మీటరింగ్', hi: 'वाटर मीटरिंग' }, view: 'bench', templateId: 'tank', courseId: 'c12-practical-projects' },
  { id: 'plc', label: { en: 'PLC / HMI / SCADA', te: 'PLC / HMI / SCADA', hi: 'PLC / HMI / SCADA' }, view: 'courses', courseId: 'c08-plc-hmi-scada' },
  { id: 'circuits', label: { en: 'Circuits', te: 'సర్క్యూట్లు', hi: 'सर्किट' }, view: 'circuits', courseId: 'c01-electrical-fundamentals' },
  { id: 'calculators', label: { en: 'Calculators', te: 'కాలిక్యులేటర్లు', hi: 'कैलकुलेटर' }, view: 'calculators' },
  { id: 'projects', label: { en: 'Projects', te: 'ప్రాజెక్టులు', hi: 'प्रोजेक्ट्स' }, view: 'projects' },
  { id: 'courses', label: { en: 'Courses (14)', te: 'కోర్సులు (14)', hi: 'कोर्स (14)' }, view: 'courses' },
  { id: 'learning', label: { en: 'Learning', te: 'అభ్యాసం', hi: 'लर्निंग' }, view: 'learning' },
  { id: 'videoacademy', label: { en: 'Video Academy', te: 'వీడియో అకాడమీ', hi: 'वीडियो अकादमी' }, view: 'videoacademy' },
  { id: 'links', label: { en: 'Documentation', te: 'డాక్యుమెంటేషన్', hi: 'डॉक्यूमेंटेशन' }, view: 'links' },
  { id: 'settings', label: { en: 'Settings', te: 'సెట్టింగులు', hi: 'सेटिंग्स' }, view: 'settings' },
];

export function resolveSectionTopic(
  sectionId: DashboardSectionId,
  lang: Lang,
  partId?: string,
  lastCourseTopic?: string,
  lastRoboticsLesson?: string,
  lastEmbeddedLesson?: string,
): TopicContext {
  if (sectionId === 'lab3d') {
    return {
      id: 'sec:lab3d',
      courseTitle: 'Interactive 3D Engineering Lab',
      moduleTitle: '5-Tank Radar & LoRaWAN, Equipment Advisor, BOM & Cloud Telemetry',
      title: '3D Engineering Lab',
    };
  }
  if (sectionId === 'workspace') {
    return {
      id: 'sec:workspace',
      courseTitle: 'ROBOTICS & IoT LAB Execution Hub',
      moduleTitle: 'Tasks, Timetable, Attendance, QA, Reports & RBAC',
      title: 'Execution & Management Hub',
    };
  }
  if (sectionId === 'hexanalyzer') {
    return {
      id: 'sec:hexanalyzer',
      courseTitle: 'Industrial Hex Analyzer & Endian Converter',
      moduleTitle: 'IEEE-754 FLOAT32 / UINT32 / INT32 / INT16 / ABCD-DCBA-BADC-CDAB',
      title: 'Industrial Hex Analyzer',
    };
  }
  if (sectionId === 'converter') {
    return {
      id: 'sec:converter',
      courseTitle: 'Data Converter & Checksum Analyzer',
      moduleTitle: 'UTF-8 / Binary / Hex / Base64 / CRC32 / MD5 / SHA-1 / RIPEMD-128 / GOST',
      title: 'Data Converter & Checksum Analyzer',
    };
  }
  if (sectionId === 'modbus') {
    return {
      id: 'sec:modbus',
      courseTitle: 'Modbus Engineering Studio',
      moduleTitle: 'Industrial Modbus RTU / ASCII / TCP & RS485',
      title: 'Modbus Engineering Studio',
    };
  }
  if (sectionId === 'embedded') {
    const l = EMBEDDED_LESSONS.find((x) => x.id === lastEmbeddedLesson) ?? EMBEDDED_LESSONS[0]!;
    return {
      id: `emb:${l.id}`,
      courseTitle: 'Embedded Systems Studio',
      moduleTitle: l.level,
      title: l.title,
      content: {
        intro: l.beginnerExplanation,
        definition: l.definition,
        whyUse: l.engineeringExplanation,
        workingPrinciple: l.engineeringExplanation,
        types: l.level,
        unitsSpecs: 'ESP32 / Arduino / STM32 / Raspberry Pi',
        diagramCaption: l.title,
        examples3: [l.expectedOutput ?? l.summary, l.beginnerExplanation, l.summary],
        caseStudy: l.assignment,
        practicalDemo: l.assignment,
        formulas: l.code ?? '',
        comparisonHeaders: ['Aspect', l.title, 'Notes'],
        comparisonRows: [{ feature: 'Level', a: l.level, b: 'Embedded Studio' }],
        prosCons: l.summary,
        safety: 'Verify 3.3 V vs 5 V logic levels before connecting pins.',
        troubleshooting: l.troubleshooting.join(' | '),
        interview: [],
        mcqs: [],
        assignment: l.assignment,
        summary: l.summary,
        nextTopicNote: 'Continue in Embedded Systems Studio.',
      },
    };
  }
  if (sectionId === 'robotics') {
    const l = ALL_ROBOTICS_LESSONS.find((x) => x.id === lastRoboticsLesson) ?? ALL_ROBOTICS_LESSONS[0]!;
    return {
      id: `rob:${l.id}`,
      courseTitle: 'Robotics Engineering',
      moduleTitle: l.level,
      title: l.title,
      content: {
        intro: l.whatIsIt,
        definition: l.whatIsIt,
        whyUse: l.whyNeeded,
        workingPrinciple: l.workingPrinciple,
        types: l.types.join(', '),
        unitsSpecs: l.internalComponents.join(', '),
        diagramCaption: l.diagramCaption,
        examples3: [l.realWorldExamples[0] ?? l.summary, l.realWorldExamples[1] ?? l.howItWorks, l.industrialApplications[0] ?? l.summary],
        caseStudy: l.practicalExperiment,
        practicalDemo: l.practicalExperiment,
        formulas: l.formulas.join('\n'),
        comparisonHeaders: ['Aspect', l.title, 'Notes'],
        comparisonRows: [{ feature: 'Level', a: l.level, b: l.prerequisites.join(', ') }],
        prosCons: `Advantages: ${l.advantages.join('; ')}. Limits: ${l.limitations.join('; ')}.`,
        safety: l.safetyPrecautions.join(' '),
        troubleshooting: l.troubleshooting.join(' | '),
        interview: [],
        mcqs: [],
        assignment: l.assignment,
        summary: l.summary,
        nextTopicNote: 'Continue in Robotics Engineering.',
      },
    };
  }
  const allTopics = ALL_ACADEMY_COURSES.flatMap((c) =>
    c.modules.flatMap((m) => m.topics.map((tp) => ({ c, m, tp }))),
  );

  // If user is browsing Courses, use the exact active course topic
  if (sectionId === 'courses' && lastCourseTopic) {
    const found = allTopics.find((x) => x.tp.id === lastCourseTopic);
    if (found) {
      return {
        id: found.tp.id,
        courseTitle: found.c.title[lang],
        moduleTitle: found.m.title[lang],
        title: found.tp.title[lang],
        content: found.tp.content[lang],
      };
    }
  }

  // If user is inspecting a specific component on Components or ESP32/Bench
  if ((sectionId === 'components' || sectionId === 'sensors' || sectionId === 'esp32') && partId && PART[partId]) {
    const d = PART[partId]!;
    return {
      id: `part:${sectionId}:${d.id}`,
      courseTitle: d.category,
      moduleTitle: `${d.mfr} · ${d.mpn}`,
      title: d.name,
      content: {
        intro: d.definition,
        definition: d.definition,
        whyUse: d.uses.join('. '),
        workingPrinciple: d.working,
        types: d.category,
        unitsSpecs: d.specs.map((s) => `${s.k}: ${s.v}`).join('; '),
        diagramCaption: `${d.name} (${d.mpn})`,
        examples3: [d.uses[0] ?? d.summary, d.uses[1] ?? d.definition, d.uses[2] ?? d.working],
        caseStudy: d.exercise,
        practicalDemo: d.exercise,
        formulas: d.specs.slice(0, 3).map((s) => `${s.k} = ${s.v}`).join('\n'),
        comparisonHeaders: ['Feature', d.name, 'General'],
        comparisonRows: d.specs.slice(0, 3).map((s) => ({ feature: s.k, a: s.v, b: '—' })),
        prosCons: `Advantages: ${d.advantages.join('; ')}. Limits: ${d.limits.join('; ')}.`,
        safety: d.safety,
        troubleshooting: d.faults.map((f) => `${f.symptom}: ${f.check}`).join(' | '),
        interview: [],
        mcqs: [],
        assignment: d.exercise,
        summary: d.summary,
        nextTopicNote: `Explore ${d.category} on the 3D Bench.`,
      },
    };
  }

  const meta = DASHBOARD_SECTIONS.find((s) => s.id === sectionId) ?? DASHBOARD_SECTIONS[0]!;
  if (meta.courseId) {
    const course = ALL_ACADEMY_COURSES.find((c) => c.id === meta.courseId);
    const firstTopic = course?.modules[0]?.topics[0];
    if (course && firstTopic) {
      return {
        id: `sec:${sectionId}`,
        courseTitle: meta.label[lang],
        moduleTitle: course.modules[0]!.title[lang],
        title: meta.label[lang],
        content: firstTopic.content[lang],
      };
    }
  }

  return {
    id: `sec:${sectionId}`,
    courseTitle: 'Engineering Lab',
    moduleTitle: meta.label[lang],
    title: meta.label[lang],
  };
}
