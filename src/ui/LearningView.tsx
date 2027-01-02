'use client';
import { useEffect, useState } from 'react';
import { ALL_ACADEMY_COURSES, loadBookmarkedVideos, loadVerifiedVideos, type YouTubeVideoResource } from '@/engine/academyTracks';
import { type LearningLevel } from '@/engine/coursesAZ';
import { tr } from '@/engine/i18n';
import type { Lang } from '@/engine/lessons';
import { useApp } from '@/state/store';

const LV_TEXT: Record<Lang, {
  tagline: string;
  resume: string;
  topicsCompleted: string;
  quizzesAttempted: string;
  avg: string;
  skillLevel: string;
  savedLessons: string;
  savedNotes: string;
  courseProgress: string;
  certReady: string;
  topics: string;
  cont: string;
  start: string;
  levels: Record<LearningLevel, string>;
}> = {
  en: {
    tagline: 'Learn. Understand. Experiment. Build. Innovate.',
    resume: 'Resume',
    topicsCompleted: 'Topics Completed',
    quizzesAttempted: 'Quizzes Attempted',
    avg: 'avg',
    skillLevel: 'Current Skill Level',
    savedLessons: 'Saved Lessons',
    savedNotes: 'Saved Study Notes',
    courseProgress: 'Course Progress & Certificates',
    certReady: 'Certificate Ready ✓',
    topics: 'topics',
    cont: 'Continue',
    start: 'Start',
    levels: { Beginner: 'Beginner', Basic: 'Basic', Intermediate: 'Intermediate', Advanced: 'Advanced', Professional: 'Professional' },
  },
  te: {
    tagline: 'నేర్చుకోండి. అర్థం చేసుకోండి. ప్రయోగించండి. నిర్మించండి.',
    resume: 'కొనసాగించు',
    topicsCompleted: 'పూర్తయిన అంశాలు',
    quizzesAttempted: 'రాసిన క్విజ్‌లు',
    avg: 'సగటు',
    skillLevel: 'ప్రస్తుత నైపుణ్య స్థాయి',
    savedLessons: 'సేవ్ చేసిన పాఠాలు',
    savedNotes: 'సేవ్ చేసిన నోట్స్',
    courseProgress: 'కోర్సు పురోగతి & సర్టిఫికేట్లు',
    certReady: 'సర్టిఫికేట్ సిద్ధం ✓',
    topics: 'అంశాలు',
    cont: 'కొనసాగించు',
    start: 'ప్రారంభించు',
    levels: { Beginner: 'ప్రారంభం (Beginner)', Basic: 'ప్రాథమిక (Basic)', Intermediate: 'మధ్యస్థ (Intermediate)', Advanced: 'అధునాతన (Advanced)', Professional: 'ప్రొఫెషనల్ (Professional)' },
  },
  hi: {
    tagline: 'सीखें। समझें। प्रयोग करें। बनाएं। नवाचार करें।',
    resume: 'जारी रखें',
    topicsCompleted: 'पूर्ण विषय',
    quizzesAttempted: 'हल किए गए क्विज़',
    avg: 'औसत',
    skillLevel: 'वर्तमान कौशल स्तर',
    savedLessons: 'सहेजे गए पाठ',
    savedNotes: 'सहेजे गए अध्ययन नोट्स',
    courseProgress: 'कोर्स प्रगति और प्रमाणपत्र',
    certReady: 'प्रमाणपत्र तैयार ✓',
    topics: 'विषय',
    cont: 'जारी रखें',
    start: 'शुरू करें',
    levels: { Beginner: 'प्रारंभिक (Beginner)', Basic: 'बुनियादी (Basic)', Intermediate: 'मध्यम (Intermediate)', Advanced: 'उन्नत (Advanced)', Professional: 'प्रोफेशनल (Professional)' },
  },
};

export default function LearningView() {
  const { lang, progress } = useApp();
  const S = useApp.getState();
  const t = tr(lang);
  const L = LV_TEXT[lang];

  const [savedTopics, setSavedTopics] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [bookmarkedVideos, setBookmarkedVideos] = useState<YouTubeVideoResource[]>([]);

  useEffect(() => {
    try {
      setSavedTopics(JSON.parse(localStorage.getItem('ev_saved_topics') || '{}'));
      setNotes(JSON.parse(localStorage.getItem('ev_topic_notes') || '{}'));
      const bm = loadBookmarkedVideos();
      setBookmarkedVideos(loadVerifiedVideos().filter((v) => bm[v.id]));
    } catch { /* ignore */ }
  }, []);

  const coursesDone = progress.coursesDone ?? {};
  const coursesQuiz = progress.coursesQuiz ?? {};
  const allTopics = ALL_ACADEMY_COURSES.flatMap((c) => c.modules.flatMap((m) => m.topics));
  const completedCount = allTopics.filter((tp) => coursesDone[tp.id]).length;
  const quizScores = Object.values(coursesQuiz);
  const avgQuiz = quizScores.length ? Math.round(quizScores.reduce((s, n) => s + n, 0) / quizScores.length) : 0;

  const skillLevel: LearningLevel =
    completedCount >= 150 ? 'Professional'
      : completedCount >= 90 ? 'Advanced'
        : completedCount >= 40 ? 'Intermediate'
          : completedCount >= 10 ? 'Basic'
            : 'Beginner';

  const resumeTopic = allTopics.find((tp) => tp.id === progress.lastCourseTopic) ?? allTopics[0]!;
  const savedList = allTopics.filter((tp) => savedTopics[tp.id]);
  const notedList = allTopics.filter((tp) => (notes[tp.id] ?? '').trim().length > 0);

  const openTopicInCourses = (topicId: string) => {
    S.setLastCourseTopic(topicId);
    S.go('courses');
  };

  return (
    <div className="page" lang={lang}>
      <header className="ph">
        <div>
          <h1>{t.nav.learning} — Engineering Lab</h1>
          <p className="dim">{L.tagline}</p>
        </div>
        <button className="pri" onClick={() => openTopicInCourses(resumeTopic.id)}>
          {L.resume}: {resumeTopic.title[lang]} →
        </button>
      </header>

      <section className="dv-stats-bar" style={{ marginBottom: 20 }}>
        <div className="dv-stat">
          <b>{completedCount} / {allTopics.length}</b>
          <span>{L.topicsCompleted}</span>
        </div>
        <div className="dv-stat">
          <b>{quizScores.length}</b>
          <span>{L.quizzesAttempted} ({avgQuiz}% {L.avg})</span>
        </div>
        <div className="dv-stat">
          <b>{L.levels[skillLevel]}</b>
          <span>{L.skillLevel}</span>
        </div>
        <div className="dv-stat">
          <b>{savedList.length}</b>
          <span>{L.savedLessons}</span>
        </div>
      </section>

      {savedList.length > 0 && (
        <section style={{ marginBottom: 24 }}>
          <h2>{L.savedLessons} (🔖)</h2>
          <div className="dv-hero-actions">
            {savedList.map((tp) => (
              <button key={tp.id} onClick={() => openTopicInCourses(tp.id)}>
                {tp.number}. {tp.title[lang]}
              </button>
            ))}
          </div>
        </section>
      )}

      {notedList.length > 0 && (
        <section style={{ marginBottom: 24 }}>
          <h2>{L.savedNotes}</h2>
          <div className="dv-lab-grid">
            {notedList.map((tp) => (
              <div key={tp.id} className="dv-lab-card">
                <b>{tp.number}. {tp.title[lang]}</b>
                <p className="dim" style={{ fontSize: 13 }}>{notes[tp.id]}</p>
                <button onClick={() => openTopicInCourses(tp.id)}>{L.cont} →</button>
              </div>
            ))}
          </div>
        </section>
      )}

      {bookmarkedVideos.length > 0 && (
        <section style={{ marginBottom: 24 }}>
          <h2>Bookmarked YouTube Lessons</h2>
          <div className="dv-lab-grid">
            {bookmarkedVideos.map((v) => (
              <div key={v.id} className="dv-lab-card">
                <b>{v.title}</b>
                <p className="dim" style={{ fontSize: 12 }}>{v.channel} · {v.duration}</p>
                <button onClick={() => openTopicInCourses(v.topicId)}>{L.cont} →</button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2>{L.courseProgress}</h2>
        <div className="dv-lab-grid">
          {ALL_ACADEMY_COURSES.map((c) => {
            const cTopics = c.modules.flatMap((m) => m.topics);
            const cDone = cTopics.filter((tp) => coursesDone[tp.id]).length;
            const pct = Math.round((cDone / cTopics.length) * 100);
            const certReady = pct === 100;
            const nextTp = cTopics.find((tp) => !coursesDone[tp.id]) ?? cTopics[0]!;
            return (
              <div key={c.id} className="dv-lab-card">
                <div className="dv-lab-top">
                  <h3>{c.number}. {c.title[lang]}</h3>
                  <span className={`dv-tag ${certReady ? 'open' : ''}`}>
                    {certReady ? L.certReady : `${pct}%`}
                  </span>
                </div>
                <div className="bar2"><b style={{ width: `${pct}%` }} /></div>
                <div className="dv-lab-foot">
                  <span>{cDone} / {cTopics.length} {L.topics}</span>
                  <button className="pri" onClick={() => openTopicInCourses(nextTp.id)}>
                    {cDone > 0 ? L.cont : L.start}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
