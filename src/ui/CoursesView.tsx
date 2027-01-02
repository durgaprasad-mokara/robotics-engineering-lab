'use client';
import { useMemo, useState } from 'react';
import {
  ALL_ACADEMY_COURSES,
  classifyTopicType,
  loadBookmarkedVideos,
  loadVerifiedVideos,
  parseYouTubeId,
  RECOMMENDED_ENGINEERING_CHANNELS,
  saveBookmarkedVideos,
  saveVerifiedVideos,
  type LessonContentType,
  type YouTubeVideoResource,
} from '@/engine/academyTracks';
import { getAcademyEmbedUrl, loadAcademyVideoDatabase } from '@/engine/videoAcademy';
import { buildAzTrainerPrompt, type AzTopic, type LearningLevel } from '@/engine/coursesAZ';
import { PART_NAMES_I18N, tr } from '@/engine/i18n';
import { LANGS } from '@/engine/lessons';
import { PART } from '@/engine/parts';
import { download } from '@/platform/download';
import { useDeltaV } from '@/state/deltavStore';
import { useApp } from '@/state/store';
import Assistant from './Assistant';
import { Tabs } from './bits';
import TopicDiagram from './TopicDiagrams';

export default function CoursesView() {
  const { lang, progress } = useApp();
  const S = useApp.getState();
  const t = tr(lang);

  const coursesDone = progress.coursesDone ?? {};
  const coursesQuiz = progress.coursesQuiz ?? {};
  const allTopics = useMemo(
    () => ALL_ACADEMY_COURSES.flatMap((c) => c.modules.flatMap((m) => m.topics)),
    [],
  );
  const initialTopicId =
    progress.lastCourseTopic && allTopics.some((x) => x.id === progress.lastCourseTopic)
      ? progress.lastCourseTopic
      : 'c1-voltage';

  const [selectedTopicId, setSelectedTopicId] = useState(initialTopicId);
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<'All' | LearningLevel>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | LessonContentType>('All');
  const [mcqAns, setMcqAns] = useState<Record<number, number>>({});
  const [showTrainer, setShowTrainer] = useState(true);
  const setDvPage = useDeltaV((s) => s.setPage);

  const [savedTopics, setSavedTopics] = useState<Record<string, boolean>>(() => {
    if (typeof localStorage === 'undefined') return {};
    try {
      return JSON.parse(localStorage.getItem('ev_saved_topics') || '{}');
    } catch {
      return {};
    }
  });
  const toggleSavedTopic = (id: string) => {
    const next = { ...savedTopics };
    if (next[id]) delete next[id];
    else next[id] = true;
    setSavedTopics(next);
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('ev_saved_topics', JSON.stringify(next));
      } catch {
        /* ignore */
      }
    }
  };

  const [notes, setNotes] = useState<Record<string, string>>(() => {
    if (typeof localStorage === 'undefined') return {};
    try {
      return JSON.parse(localStorage.getItem('ev_topic_notes') || '{}');
    } catch {
      return {};
    }
  });

  // Verified YouTube Video Registry (never fabricated; user/instructor can attach verified URLs/IDs)
  const [videos, setVideos] = useState<YouTubeVideoResource[]>(() => loadVerifiedVideos());
  const [videoBookmarks, setVideoBookmarks] = useState<Record<string, boolean>>(() => loadBookmarkedVideos());
  const [showAddVideo, setShowAddVideo] = useState(false);
  const [vidUrl, setVidUrl] = useState('');
  const [vidTitle, setVidTitle] = useState('');
  const [vidChannel, setVidChannel] = useState<string>(RECOMMENDED_ENGINEERING_CHANNELS[0]);
  const [vidDuration, setVidDuration] = useState('');
  const [vidCaptions, setVidCaptions] = useState(true);
  const [vidError, setVidError] = useState<string | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);

  let curCourse = ALL_ACADEMY_COURSES[0]!;
  let curMod = curCourse.modules[0]!;
  let curTopic = curMod.topics[0]!;
  for (const c of ALL_ACADEMY_COURSES) {
    for (const m of c.modules) {
      for (const tp of m.topics) {
        if (tp.id === selectedTopicId) {
          curCourse = c;
          curMod = m;
          curTopic = tp;
        }
      }
    }
  }

  const curIdx = allTopics.findIndex((x) => x.id === curTopic.id);
  const prevTopic: AzTopic | undefined = curIdx > 0 ? allTopics[curIdx - 1] : undefined;
  const nextTopic: AzTopic | undefined = curIdx >= 0 && curIdx < allTopics.length - 1 ? allTopics[curIdx + 1] : undefined;

  const pickTopic = (id: string) => {
    setSelectedTopicId(id);
    setMcqAns({});
    setActiveVideoId(null);
    S.setLastCourseTopic(id);
  };

  const saveNote = (text: string) => {
    const next = { ...notes, [curTopic.id]: text };
    setNotes(next);
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('ev_topic_notes', JSON.stringify(next));
      } catch {
        /* ignore */
      }
    }
  };

  const matchesTopic = (tp: AzTopic): boolean => {
    if (levelFilter !== 'All' && tp.level !== levelFilter) return false;
    if (typeFilter !== 'All' && classifyTopicType(tp) !== typeFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      tp.title[lang].toLowerCase().includes(q) ||
      tp.title.en.toLowerCase().includes(q) ||
      tp.content.en.definition.toLowerCase().includes(q) ||
      (tp.partIds ?? []).some((p) => p.toLowerCase().includes(q)) ||
      (tp.projectId ?? '').toLowerCase().includes(q)
    );
  };

  const totalTopics = allTopics.length;
  const doneCount = allTopics.filter((x) => coursesDone[x.id]).length;
  const trainerPrompt = buildAzTrainerPrompt(curCourse, curMod, curTopic, lang);
  const partLabel = (pid: string) => PART_NAMES_I18N[lang][pid] ?? PART[pid]?.name ?? pid;
  const sample = curTopic.content[lang];

  const topicVideos = videos.filter((v) => v.topicId === curTopic.id);
  const selectedVideo = topicVideos.find((v) => v.id === activeVideoId) ?? topicVideos[0] ?? null;
  const courseSeedVideos = useMemo(
    () => loadAcademyVideoDatabase().filter((v) => v.course_id === curCourse.id),
    [curCourse.id],
  );

  const handleAddVideo = () => {
    const ytId = parseYouTubeId(vidUrl);
    if (!ytId) {
      setVidError('Enter a valid YouTube URL or 11-character video ID.');
      return;
    }
    if (!vidTitle.trim()) {
      setVidError('Enter the verified video title.');
      return;
    }
    if (topicVideos.some((v) => v.youtubeId === ytId)) {
      setVidError('This YouTube video is already attached to this lesson.');
      return;
    }
    const entry: YouTubeVideoResource = {
      id: `${curTopic.id}-${ytId}`,
      youtubeId: ytId,
      title: vidTitle.trim(),
      url: `https://www.youtube.com/watch?v=${ytId}`,
      channel: vidChannel.trim() || 'Engineering Educator',
      language: lang,
      duration: vidDuration.trim() || 'Verified',
      level: curTopic.level,
      topicId: curTopic.id,
      verifiedDate: new Date().toISOString().slice(0, 10),
      captionsAvailable: vidCaptions,
      status: 'verified',
    };
    const next = [...videos, entry];
    setVideos(next);
    saveVerifiedVideos(next);
    setActiveVideoId(entry.id);
    setVidUrl('');
    setVidTitle('');
    setVidDuration('');
    setVidError(null);
    setShowAddVideo(false);
  };

  const toggleVideoStatus = (id: string, status: 'verified' | 'unavailable') => {
    const next = videos.map((v) => (v.id === id ? { ...v, status } : v));
    setVideos(next);
    saveVerifiedVideos(next);
  };

  const removeVideo = (id: string) => {
    const next = videos.filter((v) => v.id !== id);
    setVideos(next);
    saveVerifiedVideos(next);
  };

  const toggleVideoBookmark = (id: string) => {
    const next = { ...videoBookmarks };
    if (next[id]) delete next[id];
    else next[id] = true;
    setVideoBookmarks(next);
    saveBookmarkedVideos(next);
  };

  const downloadNotes = () => {
    const body = `# ${curTopic.title[lang]}\n\n## Definition\n${sample.definition}\n\n## Working Principle\n${sample.workingPrinciple}\n\n## Formulas\n${sample.formulas}\n\n## Summary\n${sample.summary}\n`;
    download(`${curTopic.id}-notes.md`, body);
  };

  return (
    <div className="split" lang={lang}>
      <aside>
        <div className="pad">
          <b>Engineering Academy · {doneCount} / {totalTopics}</b>
          <div className="bar2"><b style={{ width: `${(doneCount / totalTopics) * 100}%` }} /></div>
          <p className="dim" style={{ fontSize: 12 }}>
            Learn. Watch. Experiment. Build. Master.
          </p>
          <input
            type="search"
            aria-label="Search courses, topics, components, sensors, protocols"
            placeholder="Search topic, ESP32, RS485, sensor..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '100%', marginTop: 6, marginBottom: 6 }}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <select aria-label="Filter by level" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value as 'All' | LearningLevel)}>
              <option value="All">All Levels</option>
              {(['Beginner', 'Basic', 'Intermediate', 'Advanced', 'Professional'] as LearningLevel[]).map((lv) => (
                <option key={lv} value={lv}>{lv}</option>
              ))}
            </select>
            <select aria-label="Filter by content type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as 'All' | LessonContentType)}>
              <option value="All">All Types</option>
              <option value="Theory">Theory</option>
              <option value="Practical">Practical</option>
              <option value="Project">Project</option>
            </select>
          </div>
        </div>

        {ALL_ACADEMY_COURSES.map((c) => {
          const cTopics = c.modules.flatMap((m) => m.topics).filter(matchesTopic);
          if (!cTopics.length) return null;
          const cDone = cTopics.filter((x) => coursesDone[x.id]).length;
          return (
            <details key={c.id} open={c.id === curCourse.id || searchQuery.trim().length > 0}>
              <summary className="pad" style={{ cursor: 'pointer', fontSize: 13, fontWeight: 700, color: '#93c5fd' }}>
                {c.number}. {c.title[lang]} <small className="dim">({cDone}/{cTopics.length})</small>
              </summary>
              {c.modules.map((m) => {
                const mTopics = m.topics.filter(matchesTopic);
                if (!mTopics.length) return null;
                return (
                  <div key={m.id}>
                    <div style={{ padding: '2px 14px', fontSize: 11, color: 'var(--dim)' }}>{m.title[lang]}</div>
                    <ol className="lst">
                      {mTopics.map((tp) => (
                        <li key={tp.id}>
                          <button aria-current={tp.id === curTopic.id} onClick={() => pickTopic(tp.id)}>
                            <i className={coursesDone[tp.id] ? 'dn' : ''}>{coursesDone[tp.id] ? '✓' : tp.number}</i>
                            <span>
                              {tp.title[lang]} {savedTopics[tp.id] ? '🔖' : ''}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ol>
                  </div>
                );
              })}
            </details>
          );
        })}
      </aside>

      <article className="les">
        <header className="ph">
          <div>
            <p className="dim" style={{ margin: '0 0 4px', fontSize: 12 }}>
              Robotics &amp; IoT Lab › Engineering Academy › {curCourse.number}. {curCourse.title[lang]} › {curMod.title[lang]} ·{' '}
              <span className="dv-tag">{curTopic.level}</span> · <span className="dv-tag">{classifyTopicType(curTopic)}</span> · ~{curTopic.estimatedMinutes} min
            </p>
            <h1>{curTopic.number}. {curTopic.title[lang]}</h1>
          </div>
          <Tabs
            label="Language"
            items={LANGS.map((l) => [l.id, l.name])}
            value={lang}
            on={(l) => S.set({ lang: l })}
          />
        </header>

        <div className="qs" style={{ marginBottom: 14 }}>
          <button className="pri" onClick={() => setShowTrainer(!showTrainer)}>
            {showTrainer ? t.courseHideTrainer : t.courseStartTrainer}
          </button>
          <button onClick={() => toggleSavedTopic(curTopic.id)}>
            {savedTopics[curTopic.id] ? 'Saved 🔖' : 'Save Lesson'}
          </button>
          <button onClick={downloadNotes}>Download Lesson Notes (.md)</button>
          <button onClick={() => setShowAddVideo(!showAddVideo)}>
            {showAddVideo ? 'Close Video Form' : '+ Attach Verified YouTube Video'}
          </button>
          {curTopic.projectId && (
            <button onClick={() => S.load(curTopic.projectId!)}>{t.courseOpenBench}</button>
          )}
          {curTopic.partIds?.map((pid) => (
            <button key={pid} onClick={() => S.go('components', pid)}>
              {t.coursePinout3D}: {partLabel(pid)}
            </button>
          ))}
        </div>

        {showAddVideo && (
          <section className="dv-lab-card" style={{ marginBottom: 16 }}>
            <b>Attach Verified YouTube Engineering Lesson</b>
            <p className="dim" style={{ fontSize: 12, margin: '4px 0 8px' }}>
              Recommended verified sources: {RECOMMENDED_ENGINEERING_CHANNELS.join(', ')}. Never add unverified or fabricated links.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
              <input placeholder="YouTube URL or 11-char ID" value={vidUrl} onChange={(e) => setVidUrl(e.target.value)} />
              <input placeholder="Verified Video Title" value={vidTitle} onChange={(e) => setVidTitle(e.target.value)} />
              <input list="yt-channels" placeholder="Channel / Publisher" value={vidChannel} onChange={(e) => setVidChannel(e.target.value)} />
              <datalist id="yt-channels">
                {RECOMMENDED_ENGINEERING_CHANNELS.map((ch) => <option key={ch} value={ch} />)}
              </datalist>
              <input placeholder="Duration (e.g. 14:20)" value={vidDuration} onChange={(e) => setVidDuration(e.target.value)} />
            </div>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 8, fontSize: 12 }}>
              <input type="checkbox" checked={vidCaptions} onChange={(e) => setVidCaptions(e.target.checked)} />
              Captions available
            </label>
            {vidError && <p style={{ color: '#f87171', fontSize: 12, marginTop: 6 }}>{vidError}</p>}
            <div style={{ marginTop: 8 }}>
              <button className="pri" onClick={handleAddVideo}>Verify &amp; Attach Video</button>
            </div>
          </section>
        )}

        <section className="dv-lab-card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0 }}>Video Lessons (YouTube)</h2>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className="dim" style={{ fontSize: 12 }}>
                {topicVideos.length} lesson video(s) · {courseSeedVideos.length} course resource(s)
              </span>
              <button onClick={() => S.go('videoacademy')}>Open Video Academy →</button>
            </div>
          </div>
          {selectedVideo ? (
            <div style={{ marginTop: 10 }}>
              {selectedVideo.status === 'verified' ? (
                <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', borderRadius: 8, overflow: 'hidden', background: '#050912' }}>
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${selectedVideo.youtubeId}?rel=0`}
                    title={selectedVideo.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                    style={{ width: '100%', height: '100%', border: 0 }}
                  />
                </div>
              ) : (
                <div className="note">
                  <b>Video Unavailable:</b> This video was marked unavailable or removed. Please verify the original YouTube link or attach an updated lesson.
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 8, fontSize: 12 }}>
                <span>
                  <b>{selectedVideo.title}</b> · {selectedVideo.channel} · {selectedVideo.duration} · Verified {selectedVideo.verifiedDate}
                  {selectedVideo.captionsAvailable ? ' · CC' : ''}
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <a href={selectedVideo.url} target="_blank" rel="noopener noreferrer">Open on YouTube ↗</a>
                  <button onClick={() => toggleVideoBookmark(selectedVideo.id)}>
                    {videoBookmarks[selectedVideo.id] ? 'Bookmarked ★' : 'Bookmark ☆'}
                  </button>
                  <button onClick={() => toggleVideoStatus(selectedVideo.id, selectedVideo.status === 'verified' ? 'unavailable' : 'verified')}>
                    {selectedVideo.status === 'verified' ? 'Mark Unavailable' : 'Mark Verified'}
                  </button>
                  <button onClick={() => removeVideo(selectedVideo.id)}>Remove</button>
                </div>
              </div>
              {topicVideos.length > 1 && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                  {topicVideos.map((v) => (
                    <button key={v.id} className={v.id === selectedVideo.id ? 'pri' : ''} onClick={() => setActiveVideoId(v.id)}>
                      {v.title} ({v.duration})
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{ marginTop: 8 }}>
              <p className="dim" style={{ margin: '0 0 8px', fontSize: 13 }}>
                No lesson-specific YouTube video attached yet. Curated course resources for <b>{curCourse.title[lang]}</b>:
              </p>
              {courseSeedVideos.length > 0 ? (
                <div style={{ display: 'grid', gap: 8 }}>
                  {courseSeedVideos.slice(0, 3).map((cv) => {
                    const em = getAcademyEmbedUrl(cv);
                    return (
                      <div key={cv.video_id} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--ln)', background: '#0b1322' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                          <span>
                            <b>{cv.title}</b> <small className="dim">({cv.channel_name} · {cv.verification_status === 'discovery' ? 'Discovery Search' : cv.source_type})</small>
                          </span>
                          <a href={cv.youtube_url} target="_blank" rel="noopener noreferrer">Open ↗</a>
                        </div>
                        {em && (
                          <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', borderRadius: 6, overflow: 'hidden', marginTop: 8 }}>
                            <iframe
                              src={em}
                              title={cv.title}
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                              allowFullScreen
                              style={{ width: '100%', height: '100%', border: 0 }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="dim" style={{ margin: 0, fontSize: 13 }}>
                  Click <b>+ Attach Verified YouTube Video</b> above or open <b>Video Academy</b> to browse curated playlists.
                </p>
              )}
            </div>
          )}
        </section>

        {showTrainer && (
          <div className="askbox" style={{ marginBottom: 16 }}>
            <Assistant
              systemOverride={trainerPrompt}
              topic={{
                id: curTopic.id,
                courseTitle: curCourse.title[lang],
                moduleTitle: curMod.title[lang],
                title: curTopic.title[lang],
                content: curTopic.content[lang],
              }}
            />
          </div>
        )}

        {sample ? (
          <>
            <section><h2>1. Topic Introduction</h2><p>{sample.intro}</p></section>
            <section><h2>2. Definition</h2><p>{sample.definition}</p></section>
            <section><h2>3. Why Do We Use It?</h2><p>{sample.whyUse}</p></section>
            <section><h2>4. Working Principle</h2><p style={{ whiteSpace: 'pre-line' }}>{sample.workingPrinciple}</p></section>
            <section><h2>5. Types &amp; Classifications</h2><p style={{ whiteSpace: 'pre-line' }}>{sample.types}</p></section>
            <section><h2>6. Units, Ratings &amp; Specifications</h2><p style={{ whiteSpace: 'pre-line' }}>{sample.unitsSpecs}</p></section>

            <section>
              <h2>7. Technical Diagram</h2>
              <TopicDiagram kind={curTopic.diagram} caption={sample.diagramCaption} />
            </section>

            <section>
              <h2>8. Real-Time Examples</h2>
              <ul>{sample.examples3.map((ex) => <li key={ex}>{ex}</li>)}</ul>
            </section>

            <section><h2>9. Real Industrial Case Study</h2><p>{sample.caseStudy}</p></section>
            <section><h2>10. Practical Demonstration</h2><p style={{ whiteSpace: 'pre-line' }}>{sample.practicalDemo}</p></section>
            <section><h2>11. Calculations &amp; Formulas</h2><p style={{ whiteSpace: 'pre-line' }}>{sample.formulas}</p></section>

            <section>
              <h2>12. Comparison</h2>
              <table>
                <thead><tr>{sample.comparisonHeaders.map((h) => <th key={h}>{h}</th>)}</tr></thead>
                <tbody>
                  {sample.comparisonRows.map((r) => (
                    <tr key={r.feature}><td><b>{r.feature}</b></td><td>{r.a}</td><td>{r.b}</td></tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section><h2>13. Advantages &amp; Limitations</h2><p>{sample.prosCons}</p></section>
            <section><h2>14. Safety Precautions</h2><p className="safe">{sample.safety}</p></section>
            <section><h2>15. Troubleshooting</h2><p>{sample.troubleshooting}</p></section>

            <section>
              <h2>16. Interview Preparation (5 Q&amp;A)</h2>
              {sample.interview.map((qa, idx) => (
                <div key={idx} style={{ marginBottom: 8 }}>
                  <b>Q{idx + 1}: {qa.q}</b>
                  <p style={{ margin: '2px 0 0' }}>{qa.a}</p>
                </div>
              ))}
            </section>

            <section>
              <h2>17. Knowledge Assessment (5 Questions)</h2>
              {sample.mcqs.map((q, i) => (
                <fieldset key={q.q}>
                  <legend>{i + 1}. {q.q}</legend>
                  {q.options.map((opt, oi) => (
                    <label
                      key={opt}
                      className={mcqAns[i] === undefined ? '' : oi === q.correct ? 'yes' : mcqAns[i] === oi ? 'no' : ''}
                    >
                      <input
                        type="radio"
                        name={`az-${curTopic.id}-${i}`}
                        checked={mcqAns[i] === oi}
                        onChange={() => {
                          const next = { ...mcqAns, [i]: oi };
                          setMcqAns(next);
                          if (Object.keys(next).length === sample.mcqs.length) {
                            const score = Math.round((sample.mcqs.filter((m, j) => next[j] === m.correct).length / sample.mcqs.length) * 100);
                            S.recordMultilingualQuiz(curTopic.id, score);
                          }
                        }}
                      />
                      {opt}
                    </label>
                  ))}
                  {mcqAns[i] !== undefined && <p className="dim">{q.why}</p>}
                </fieldset>
              ))}
              {coursesQuiz[curTopic.id] !== undefined && (
                <p className="dim">
                  Best Score: {coursesQuiz[curTopic.id]}% ·{' '}
                  <button className="lnk" onClick={() => setMcqAns({})}>Retry Quiz</button>
                </p>
              )}
            </section>

            <section><h2>18. Practical Assignment</h2><p>{sample.assignment}</p></section>
            <section><h2>19. Topic Summary</h2><p>{sample.summary}</p></section>
            <section><h2>20. Next Topic</h2><p>{sample.nextTopicNote}</p></section>
          </>
        ) : null}

        <section style={{ marginTop: 16 }}>
          <h2>Personal Study Notes</h2>
          <textarea
            value={notes[curTopic.id] ?? ''}
            onChange={(e) => saveNote(e.target.value)}
            placeholder="Write your notes for this topic (saved locally)..."
            style={{ width: '100%', minHeight: 80, padding: 8, borderRadius: 6, border: '1px solid var(--ln)', background: '#0b1322', color: '#e2e8f0' }}
          />
        </section>

        <footer className="fin">
          {prevTopic && (
            <button onClick={() => pickTopic(prevTopic.id)}>← Previous: {prevTopic.title[lang]}</button>
          )}
          <button className={coursesDone[curTopic.id] ? '' : 'pri'} onClick={() => S.toggleMultilingualTopic(curTopic.id)}>
            {coursesDone[curTopic.id] ? t.courseMarkNotDone : t.courseConfirmDay}
          </button>
          {nextTopic && (
            <button onClick={() => pickTopic(nextTopic.id)}>Next: {nextTopic.title[lang]} →</button>
          )}
        </footer>
      </article>
    </div>
  );
}
