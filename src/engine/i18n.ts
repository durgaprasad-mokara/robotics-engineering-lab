import type { Lang } from './lessons';

export interface UiStrings {
  nav: Record<'overview' | 'bench' | 'components' | 'circuits' | 'calculators' | 'academy' | 'course' | 'courses' | 'learning' | 'deltav' | 'links' | 'projects' | 'blueprint' | 'settings' | 'robotics', string>;
  save: string;
  saveChanges: string;
  agent: string;
  readAloud: string;
  send: string;
  stop: string;
  speak: string;
  listening: string;
  thinking: string;
  workingOnBench: string;
  assistantIntro: string;
  useThisCode: string;
  codeInEditorToast: string;
  paused: string;
  speaking: string;
  pause: string;
  resume: string;
  stoppedMarker: string;
  askPlaceholder: string;
  agentPlaceholder: string;
  errNoAnswer: string;
  errMicUnavailable: string;
  localAgentActiveNote: string;
  courseTitle: string;
  courseSchedule: string;
  courseTopics: string;
  coursePractical: string;
  courseAssignment: string;
  courseConfirmDay: string;
  courseStartTrainer: string;
  courseHideTrainer: string;
  courseOpenBench: string;
  coursePinout3D: string;
  courseGoToDay: string;
  courseCompleted: string;
  courseMarkNotDone: string;
  courseSafetyRules: string;
  courseHideSafety: string;
  courseComponents: string;
  courseDeliverables: string;
  dvTagline: string;
  dvHome: string;
  dvMissions: string;
  dvFreeLab: string;
  dvIotProjects: string;
  dvGuides: string;
  dvInstall: string;
  dvWelcome: string;
  dvOpenFreeLab: string;
  dvMissionsCompleted: string;
  dvQuizzesPassed: string;
  dvPointsEarned: string;
}

export const PART_NAMES_I18N: Record<Lang, Record<string, string>> = {
  en: {},
  te: {
    'esp32-devkit-v1': 'ESP32 DevKit V1 బోర్డు',
    'lm2596': 'LM2596 buck converter',
    'psu-5v': '5 V 3 A పవర్ సప్లై',
    'liion-18650': 'Li-ion 18650 బ్యాటరీ సెల్',
    'resistor': 'రెసిస్టర్',
    'led-red': 'ఎరుపు LED',
  },
  hi: {
    'esp32-devkit-v1': 'ESP32 DevKit V1 बोर्ड',
    'lm2596': 'LM2596 buck converter',
    'psu-5v': '5 V 3 A पावर सप्लाई',
    'liion-18650': 'Li-ion 18650 बैटरी सेल',
    'resistor': 'रेज़िस्टर',
    'led-red': 'लाल LED',
  },
};

export const UI_STRINGS: Record<Lang, UiStrings> = {
  en: {
    nav: {
      overview: 'Overview', bench: 'Bench', components: 'Components', circuits: 'Circuits', calculators: 'Calculators',
      academy: 'Academy', course: '30-Day Course', courses: 'Courses', learning: 'Learning', deltav: 'GridLab', links: 'Links', projects: 'Projects', blueprint: 'Blueprint', settings: 'Settings', robotics: 'Robotics Engineering',
    },
    save: 'Save',
    saveChanges: 'Save changes',
    agent: 'Agent',
    readAloud: 'Read aloud',
    send: 'Send',
    stop: 'Stop',
    speak: 'Speak',
    listening: 'Listening…',
    thinking: 'Thinking…',
    workingOnBench: 'Working on bench…',
    assistantIntro: 'Ask the AI Engineering Trainer to explain concepts, build circuits, wire GPIO pins, check your bench, or write & run firmware.',
    useThisCode: 'Use this code',
    codeInEditorToast: 'The code is in the editor. Run it to test it.',
    paused: 'Paused',
    speaking: 'Speaking',
    pause: 'Pause',
    resume: 'Resume',
    stoppedMarker: '_(stopped)_',
    askPlaceholder: 'Ask a question',
    agentPlaceholder: 'Ask or tell the AI Engineering Trainer what to build',
    errNoAnswer: 'The answer did not arrive. Try again.',
    errMicUnavailable: 'The microphone is not available here. Type your question instead.',
    localAgentActiveNote: 'Local AI Engineering Trainer active (add ANTHROPIC_API_KEY in .env.local for cloud LLM responses).',
    courseTitle: '30-Day Complete Industrial Engineering Course',
    courseSchedule: 'Daily 3-Hour Schedule (180 min)',
    courseTopics: 'Topics',
    coursePractical: 'Practical Laboratory',
    courseAssignment: 'Assignment',
    courseConfirmDay: 'Confirm Day Completed',
    courseStartTrainer: 'Start AI Engineering Trainer',
    courseHideTrainer: 'Hide AI Engineering Trainer',
    courseOpenBench: 'Open practical on 3D Bench',
    coursePinout3D: '3D & Pinout',
    courseGoToDay: 'Go to Day',
    courseCompleted: 'Completed',
    courseMarkNotDone: 'Mark as not done',
    courseSafetyRules: 'Safety rules (9)',
    courseHideSafety: 'Hide safety rules',
    courseComponents: 'Components',
    courseDeliverables: 'Deliverables',
    dvTagline: 'The electrical lab you can open at home.',
    dvHome: 'Home', dvMissions: 'Missions', dvFreeLab: 'Free Lab', dvIotProjects: 'IoT Projects', dvGuides: 'Guides', dvInstall: 'Install App',
    dvWelcome: 'Welcome back', dvOpenFreeLab: 'Open Free Lab', dvMissionsCompleted: 'Missions Completed', dvQuizzesPassed: 'Quizzes Passed', dvPointsEarned: 'Points Earned',
  },
  te: {
    nav: {
      overview: 'అవలోకనం', bench: 'బెంచ్', components: 'భాగాలు', circuits: 'సర్క్యూట్లు', calculators: 'కాలిక్యులేటర్లు',
      academy: 'అకాడమీ', course: '30-రోజుల కోర్సు', courses: 'కోర్సులు', learning: 'అభ్యాసం', deltav: 'GridLab', links: 'లింకులు', projects: 'ప్రాజెక్టులు', blueprint: 'బ్లూప్రింట్', settings: 'సెట్టింగులు', robotics: 'రోబోటిక్స్ ఇంజనీరింగ్',
    },
    save: 'సేవ్',
    saveChanges: 'మార్పులు సేవ్ చేయి',
    agent: 'ఏజెంట్',
    readAloud: 'చదివి వినిపించు',
    send: 'పంపు',
    stop: 'ఆపు',
    speak: 'మాట్లాడు',
    listening: 'వింటోంది…',
    thinking: 'ఆలోచిస్తోంది…',
    workingOnBench: 'బెంచ్‌పై పనిచేస్తోంది…',
    assistantIntro: 'సర్క్యూట్లు నిర్మించడానికి, GPIO పిన్లు వైరింగ్ చేయడానికి, బెంచ్ చెక్ చేయడానికి లేదా ఫర్మ్‌వేర్ రన్ చేయడానికి AI ఇంజనీరింగ్ ట్రైనర్‌ను అడగండి.',
    useThisCode: 'ఈ కోడ్ వాడు',
    codeInEditorToast: 'కోడ్ ఎడిటర్‌లో ఉంచబడింది. పరీక్షించడానికి రన్ చేయండి.',
    paused: 'ఆపబడింది',
    speaking: 'మాట్లాడుతోంది',
    pause: 'పాజ్',
    resume: 'కొనసాగించు',
    stoppedMarker: '_(ఆపబడింది)_',
    askPlaceholder: 'ప్రశ్న అడగండి',
    agentPlaceholder: 'ప్రశ్న అడగండి లేదా ఏం నిర్మించాలో చెప్పండి',
    errNoAnswer: 'సమాధానం రాలేదు. మళ్లీ ప్రయత్నించండి.',
    errMicUnavailable: 'ఇక్కడ మైక్రోఫోన్ అందుబాటులో లేదు. మీ ప్రశ్నను టైప్ చేయండి.',
    localAgentActiveNote: 'లోకల్ AI ఇంజనీరింగ్ ట్రైనర్ సిద్ధంగా ఉంది (క్లౌడ్ LLM కోసం .env.local లో ANTHROPIC_API_KEY జతచేయండి).',
    courseTitle: '30-రోజుల పూర్తి ఇండస్ట్రియల్ ఇంజనీరింగ్ కోర్సు',
    courseSchedule: 'రోజువారీ 3-గంటల షెడ్యూల్ (180 నిమిషాలు)',
    courseTopics: 'అంశాలు',
    coursePractical: 'ప్రాక్టికల్ ల్యాబ్',
    courseAssignment: 'అసైన్‌మెంట్',
    courseConfirmDay: 'ఈ రోజు పూర్తయిందని నిర్ధారించు',
    courseStartTrainer: 'AI ఇంజనీరింగ్ ట్రైనర్ ప్రారంభించు',
    courseHideTrainer: 'AI ఇంజనీరింగ్ ట్రైనర్ దాచు',
    courseOpenBench: '3D బెంచ్‌పై ప్రాక్టికల్ తెరువు',
    coursePinout3D: '3D & పిన్అవుట్',
    courseGoToDay: 'తదుపరి రోజుకు వెళ్ళు',
    courseCompleted: 'పూర్తయింది',
    courseMarkNotDone: 'పూర్తి కాలేదని గుర్తించు',
    courseSafetyRules: 'భద్రతా నియమాలు (9)',
    courseHideSafety: 'భద్రతా నియమాలు దాచు',
    courseComponents: 'భాగాలు',
    courseDeliverables: 'డెలివరబుల్స్',
    dvTagline: 'ఇంట్లోనే ఓపెన్ చేయగల ఎలక్ట్రికల్ ల్యాబ్.',
    dvHome: 'హోమ్', dvMissions: 'మిషన్లు', dvFreeLab: 'ఫ్రీ ల్యాబ్', dvIotProjects: 'IoT ప్రాజెక్టులు', dvGuides: 'గైడ్లు', dvInstall: 'యాప్ ఇన్‌స్టాల్',
    dvWelcome: 'తిరిగి స్వాగతం', dvOpenFreeLab: 'ఫ్రీ ల్యాబ్ తెరువు', dvMissionsCompleted: 'పూర్తయిన మిషన్లు', dvQuizzesPassed: 'పాస్ అయిన క్విజ్‌లు', dvPointsEarned: 'సంపాదించిన పాయింట్లు',
  },
  hi: {
    nav: {
      overview: 'ओवरव्यू', bench: 'बेंच', components: 'कंपोनेंट्स', circuits: 'सर्किट', calculators: 'कैलकुलेटर',
      academy: 'अकादमी', course: '30-दिन कोर्स', courses: 'कोर्स', learning: 'लर्निंग', deltav: 'GridLab', links: 'लिंक्स', projects: 'प्रोजेक्ट्स', blueprint: 'ब्लूप्रिंट', settings: 'सेटिंग्स', robotics: 'रोबोटिक्स इंजीनियरिंग',
    },
    save: 'सेव',
    saveChanges: 'बदलाव सेव करें',
    agent: 'एजेंट',
    readAloud: 'पढ़कर सुनाएं',
    send: 'भेजें',
    stop: 'रोकें',
    speak: 'बोलें',
    listening: 'सुन रहा है…',
    thinking: 'सोच रहा है…',
    workingOnBench: 'बेंच पर काम हो रहा है…',
    assistantIntro: 'सर्किट बनाने, GPIO पिन वायर करने, बेंच जांचने या फर्मवेयर चलाने के लिए AI इंजीनियरिंग ट्रेनर से पूछें।',
    useThisCode: 'यह कोड उपयोग करें',
    codeInEditorToast: 'कोड एडिटर में डाल दिया गया है। परीक्षण के लिए चलाएं।',
    paused: 'रुका हुआ',
    speaking: 'बोल रहा है',
    pause: 'पॉज़',
    resume: 'फिर शुरू करें',
    stoppedMarker: '_(रोका गया)_',
    askPlaceholder: 'सवाल पूछें',
    agentPlaceholder: 'सवाल पूछें या ट्रेनर को बताएं कि क्या बनाना है',
    errNoAnswer: 'उत्तर नहीं मिला। कृपया फिर प्रयास करें।',
    errMicUnavailable: 'यहाँ माइक्रोफ़ोन उपलब्ध नहीं है। कृपया अपना सवाल टाइप करें।',
    localAgentActiveNote: 'लोकल AI इंजीनियरिंग ट्रेनर सक्रिय है (क्लाउड LLM के लिए .env.local में ANTHROPIC_API_KEY जोड़ें)।',
    courseTitle: '30-दिन का पूर्ण इंडस्ट्रियल इंजीनियरिंग कोर्स',
    courseSchedule: 'दैनिक 3-घंटे का शेड्यूल (180 मिनट)',
    courseTopics: 'विषय',
    coursePractical: 'प्रैक्टिकल लैब',
    courseAssignment: 'असाइनमेंट',
    courseConfirmDay: 'दिन पूरा होने की पुष्टि करें',
    courseStartTrainer: 'AI इंजीनियरिंग ट्रेनर शुरू करें',
    courseHideTrainer: 'AI इंजीनियरिंग ट्रेनर छुपाएं',
    courseOpenBench: '3D बेंच पर प्रैक्टिकल खोलें',
    coursePinout3D: '3D और पिनआउट',
    courseGoToDay: 'अगले दिन पर जाएं',
    courseCompleted: 'पूर्ण',
    courseMarkNotDone: 'अपूर्ण के रूप में चिह्नित करें',
    courseSafetyRules: 'सुरक्षा नियम (9)',
    courseHideSafety: 'सुरक्षा नियम छुपाएं',
    courseComponents: 'कंपोनेंट्स',
    courseDeliverables: 'डिलिवरेबल्स',
    dvTagline: 'इलेक्ट्रिकल लैब जिसे आप घर पर खोल सकते हैं।',
    dvHome: 'होम', dvMissions: 'मिशन', dvFreeLab: 'फ्री लैब', dvIotProjects: 'IoT प्रोजेक्ट्स', dvGuides: 'गाइड्स', dvInstall: 'ऐप इंस्टॉल',
    dvWelcome: 'वापसी पर स्वागत है', dvOpenFreeLab: 'फ्री लैब खोलें', dvMissionsCompleted: 'पूर्ण मिशन', dvQuizzesPassed: 'पास क्विज़', dvPointsEarned: 'अर्जित अंक',
  },
};

export function tr(lang: Lang): UiStrings {
  return UI_STRINGS[lang] ?? UI_STRINGS.en;
}
