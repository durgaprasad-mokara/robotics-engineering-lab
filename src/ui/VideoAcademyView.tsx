'use client';
import { useCallback, useMemo, useState } from 'react';
import {
  ELECTRONICS_ACADEMY_LEVELS,
  ELECTRONICS_PRACTICAL_PROJECTS,
  ROBOTICS_ACADEMY_LEVELS,
  ROBOTICS_PRACTICAL_PROJECTS,
} from '@/engine/academyCurricula';
import { ROBOTICS_HUB_VIDEOS } from '@/engine/roboticsHub';
import {
  TELUGU_DISCOVERY_RESOURCES,
  TELUGU_ELECTRONICS_VIDEOS,
  TELUGU_ROBOTICS_VIDEOS,
} from '@/engine/teluguAcademyVideos';
import {
  applyWatchProgress,
  getAcademyEmbedUrl,
  getNextPlayableVideo,
  getPrevPlayableVideo,
  loadAcademyVideoDatabase,
  loadAllCategoryProgress,
  partitionAcademyVideos,
  saveAllCategoryProgress,
  type AcademyVideoCategory,
  type AcademyVideoRecord,
} from '@/engine/videoAcademy';
import { useApp } from '@/state/store';
import YouTubeAcademyPlayer from './YouTubeAcademyPlayer';

const TOPIC_DONE_KEY = 'ev_academy_topic_done_v1';
const TOPIC_NOTES_KEY = 'ev_academy_topic_notes_v1';
const PROJ_DONE_KEY = 'ev_academy_proj_done_v1';

export default function VideoAcademyView() {
  const { lang } = useApp();
  const S = useApp.getState();

  const [category, setCategory] = useState<AcademyVideoCategory>('electronics');
  const [teluguOnly, setTeluguOnly] = useState(true);
  const [autoNext, setAutoNext] = useState(true);
  const [autoPlayNow, setAutoPlayNow] = useState(false);
  const [courseFinished, setCourseFinished] = useState(false);
  const [progressMap, setProgressMap] = useState(loadAllCategoryProgress);

  const [levelByCat, setLevelByCat] = useState<Record<AcademyVideoCategory, number>>({
    electronics: 1,
    robotics: 1,
  });
  const [topicIdxByCat, setTopicIdxByCat] = useState<Record<AcademyVideoCategory, number>>({
    electronics: 0,
    robotics: 0,
  });
  const [projIdxByCat, setProjIdxByCat] = useState<Record<AcademyVideoCategory, number>>({
    electronics: 0,
    robotics: 0,
  });

  const [topicDone, setTopicDone] = useState<Record<string, boolean>>(() => {
    if (typeof localStorage === 'undefined') return {};
    try { return JSON.parse(localStorage.getItem(TOPIC_DONE_KEY) || '{}'); } catch { return {}; }
  });
  const [topicNotes, setTopicNotes] = useState<Record<string, string>>(() => {
    if (typeof localStorage === 'undefined') return {};
    try { return JSON.parse(localStorage.getItem(TOPIC_NOTES_KEY) || '{}'); } catch { return {}; }
  });
  const [projDone, setProjDone] = useState<Record<string, boolean>>(() => {
    if (typeof localStorage === 'undefined') return {};
    try { return JSON.parse(localStorage.getItem(PROJ_DONE_KEY) || '{}'); } catch { return {}; }
  });

  const allDb = useMemo(() => loadAcademyVideoDatabase(), []);
  const { electronics: enElec, robotics: enRob } = useMemo(
    () => partitionAcademyVideos(allDb, ROBOTICS_HUB_VIDEOS),
    [allDb],
  );

  // Strict Telugu vs All Verified Libraries (never mixing Electronics & Robotics)
  const electronicsAll = useMemo(
    () => (teluguOnly ? TELUGU_ELECTRONICS_VIDEOS : [...TELUGU_ELECTRONICS_VIDEOS, ...enElec]),
    [teluguOnly, enElec],
  );
  const roboticsAll = useMemo(
    () => (teluguOnly ? TELUGU_ROBOTICS_VIDEOS : [...TELUGU_ROBOTICS_VIDEOS, ...enRob]),
    [teluguOnly, enRob],
  );

  const categoryList: AcademyVideoRecord[] = category === 'electronics' ? electronicsAll : roboticsAll;
  const catProgress = progressMap[category];
  const playableList = useMemo(() => categoryList.filter((v) => !!getAcademyEmbedUrl(v)), [categoryList]);
  const referenceList = useMemo(() => categoryList.filter((v) => !getAcademyEmbedUrl(v)), [categoryList]);

  const defaultVideo =
    playableList.find((v) => v.video_id === catProgress.lastVideoId) ??
    playableList[0];

  const [selectedByCat, setSelectedByCat] = useState<Record<AcademyVideoCategory, string>>(() => ({
    electronics: progressMap.electronics.lastVideoId ?? '',
    robotics: progressMap.robotics.lastVideoId ?? '',
  }));

  const activeId = selectedByCat[category] || defaultVideo?.video_id;
  const activeVideo = playableList.find((v) => v.video_id === activeId) ?? defaultVideo;

  const prevVideo = activeVideo ? getPrevPlayableVideo(playableList, activeVideo.video_id) : null;
  const nextVideo = activeVideo ? getNextPlayableVideo(playableList, activeVideo.video_id) : null;

  const selectVideo = useCallback(
    (videoId: string, shouldAutoPlay = true) => {
      setCourseFinished(false);
      setAutoPlayNow(shouldAutoPlay);
      setSelectedByCat((s) => ({ ...s, [category]: videoId }));
      setProgressMap((prev) => {
        const updated = {
          ...prev,
          [category]: { ...prev[category], lastVideoId: videoId },
        };
        saveAllCategoryProgress(updated);
        return updated;
      });
    },
    [category],
  );

  const handleCategorySwitch = (nextCat: AcademyVideoCategory) => {
    setCategory(nextCat);
    setCourseFinished(false);
    setAutoPlayNow(false);
  };

  const handleProgress = useCallback(
    (pct: number) => {
      if (!activeVideo) return;
      setProgressMap((prev) => {
        const nextCatProg = applyWatchProgress(prev[category], activeVideo.video_id, pct);
        const updated = { ...prev, [category]: nextCatProg };
        saveAllCategoryProgress(updated);
        return updated;
      });
    },
    [activeVideo, category],
  );

  const handleEnded = useCallback(() => {
    if (!activeVideo) return;
    handleProgress(100);
    if (!autoNext) return;
    const nxt = getNextPlayableVideo(playableList, activeVideo.video_id);
    if (nxt) {
      selectVideo(nxt.video_id, true);
    } else {
      setCourseFinished(true);
    }
  }, [activeVideo, autoNext, handleProgress, playableList, selectVideo]);

  const toggleBookmark = (videoId: string) => {
    setProgressMap((prev) => {
      const bm = { ...prev[category].bookmarkedIds };
      if (bm[videoId]) delete bm[videoId];
      else bm[videoId] = true;
      const updated = {
        ...prev,
        [category]: { ...prev[category], bookmarkedIds: bm },
      };
      saveAllCategoryProgress(updated);
      return updated;
    });
  };

  const toggleTopicDone = (key: string) => {
    const next = { ...topicDone, [key]: !topicDone[key] };
    setTopicDone(next);
    if (typeof localStorage !== 'undefined') {
      try { localStorage.setItem(TOPIC_DONE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    }
  };

  const saveTopicNote = (key: string, text: string) => {
    const next = { ...topicNotes, [key]: text };
    setTopicNotes(next);
    if (typeof localStorage !== 'undefined') {
      try { localStorage.setItem(TOPIC_NOTES_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    }
  };

  const toggleProjDone = (id: string) => {
    const next = { ...projDone, [id]: !projDone[id] };
    setProjDone(next);
    if (typeof localStorage !== 'undefined') {
      try { localStorage.setItem(PROJ_DONE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    }
  };

  const elecPlayable = electronicsAll.filter((v) => !!getAcademyEmbedUrl(v));
  const robPlayable = roboticsAll.filter((v) => !!getAcademyEmbedUrl(v));
  const elecDoneCount = elecPlayable.filter((v) => progressMap.electronics.completedIds[v.video_id]).length;
  const robDoneCount = robPlayable.filter((v) => progressMap.robotics.completedIds[v.video_id]).length;

  const activePct = activeVideo ? (catProgress.watchedPct[activeVideo.video_id] ?? 0) : 0;
  const isCompleted = activeVideo ? !!catProgress.completedIds[activeVideo.video_id] : false;

  const levels = category === 'electronics' ? ELECTRONICS_ACADEMY_LEVELS : ROBOTICS_ACADEMY_LEVELS;
  const activeLevelNum = levelByCat[category];
  const activeLevel = levels.find((l) => l.levelNumber === activeLevelNum) ?? levels[0]!;
  const activeTopicIdx = topicIdxByCat[category];
  const activeTopicTitle = activeLevel.topics[activeTopicIdx] ?? activeLevel.topics[0]!;
  const activeTopicKey = `${activeLevel.id}:${activeTopicIdx}`;

  // Videos for the active level: match by module_id for Telugu videos, or linkedVideoIds when All Languages
  const levelVideos = useMemo(() => {
    const byMod = categoryList.filter((v) => v.module_id === activeLevel.id);
    if (teluguOnly) return byMod;
    const byLink = activeLevel.linkedVideoIds
      .map((id) => categoryList.find((v) => v.video_id === id))
      .filter((v): v is AcademyVideoRecord => !!v);
    const seen = new Set(byMod.map((v) => v.video_id));
    return [...byMod, ...byLink.filter((v) => !seen.has(v.video_id))];
  }, [categoryList, activeLevel, teluguOnly]);

  const activeElecProj = ELECTRONICS_PRACTICAL_PROJECTS[projIdxByCat.electronics] ?? ELECTRONICS_PRACTICAL_PROJECTS[0]!;
  const activeRobProj = ROBOTICS_PRACTICAL_PROJECTS[projIdxByCat.robotics] ?? ROBOTICS_PRACTICAL_PROJECTS[0]!;
  const teluguDiscovery = TELUGU_DISCOVERY_RESOURCES.filter((d) => d.academy === category);

  return (
    <div className="page" lang={lang}>
      <header className="ph">
        <div>
          <h1>Learning Academy {teluguOnly ? '— తెలుగు (Spoken Telugu)' : '— All Verified Languages'}</h1>
          <p className="dim">
            {teluguOnly
              ? 'Verified spoken-Telugu Electronics & Robotics video lessons with 16-level curricula and built-in continuous YouTube playback.'
              : 'Combined view including verified Telugu, English NPTEL, and ROS 2 video lessons.'}
          </p>
        </div>
        <div className="qs">
          <button
            className={teluguOnly ? 'pri' : ''}
            onClick={() => {
              setTeluguOnly(!teluguOnly);
              setCourseFinished(false);
            }}
          >
            {teluguOnly ? '✓ Spoken Telugu Only (తెలుగు)' : 'Show Spoken Telugu Only'}
          </button>
          <button onClick={() => S.go('courses')}>A–Z Text Courses →</button>
        </div>
      </header>

      {/* Two Main Categories — Strictly Separate */}
      <section className="dv-lab-grid" style={{ marginBottom: 18 }}>
        <div
          className="dv-lab-card"
          style={{ borderColor: category === 'electronics' ? 'var(--ac)' : undefined, cursor: 'pointer' }}
          onClick={() => handleCategorySwitch('electronics')}
        >
          <div className="dv-lab-top">
            <h2 style={{ margin: 0, fontSize: 18 }}>⚡ Electronics Videos</h2>
            <span className={`dv-tag ${category === 'electronics' ? 'open' : ''}`}>
              16 Levels · {elecDoneCount}/{elecPlayable.length} Verified
            </span>
          </div>
          <p className="dim" style={{ fontSize: 13, margin: '8px 0 10px' }}>
            {teluguOnly
              ? `${TELUGU_ELECTRONICS_VIDEOS.length} verified spoken-Telugu lessons across Fundamentals, Components, Semiconductors, Analog, Digital, Arduino & 22 Practical Projects.`
              : 'Complete 16-Level Electronics Academy & 22 Practical Projects.'}
          </p>
          <div className="dv-lab-foot">
            <button className={category === 'electronics' ? 'pri' : ''}>
              {category === 'electronics' ? 'Viewing Electronics Videos' : 'Open Electronics Videos'}
            </button>
          </div>
        </div>

        <div
          className="dv-lab-card"
          style={{ borderColor: category === 'robotics' ? 'var(--ac)' : undefined, cursor: 'pointer' }}
          onClick={() => handleCategorySwitch('robotics')}
        >
          <div className="dv-lab-top">
            <h2 style={{ margin: 0, fontSize: 18 }}>🤖 Robotics Videos</h2>
            <span className={`dv-tag ${category === 'robotics' ? 'open' : ''}`}>
              16 Levels · {robDoneCount}/{robPlayable.length} Verified
            </span>
          </div>
          <p className="dim" style={{ fontSize: 13, margin: '8px 0 10px' }}>
            {teluguOnly
              ? `${TELUGU_ROBOTICS_VIDEOS.length} verified spoken-Telugu Robotics builds (Obstacle Avoiding, ESP32 Mecanum ESP-NOW, Rope Climbing IoT Robot) + 16-level roadmap.`
              : 'Complete 16-Level Robotics Academy & 20 Practical Projects.'}
          </p>
          <div className="dv-lab-foot">
            <button className={category === 'robotics' ? 'pri' : ''}>
              {category === 'robotics' ? 'Viewing Robotics Videos' : 'Open Robotics Videos'}
            </button>
          </div>
        </div>
      </section>

      {/* Active Category Player + Playable Queue */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 16,
          alignItems: 'start',
          marginBottom: 20,
        }}
      >
        <section className="dv-lab-card">
          {courseFinished && (
            <div className="note" style={{ marginBottom: 12, borderColor: '#22c55e' }}>
              <b>Course Completed!</b> You have finished all videos in{' '}
              <b>{category === 'electronics' ? 'Electronics Videos' : 'Robotics Videos'}</b>.{' '}
              {playableList[0] && (
                <button className="lnk" onClick={() => selectVideo(playableList[0]!.video_id, true)}>
                  Replay from Video 01
                </button>
              )}
            </div>
          )}

          {activeVideo && (
            <>
              <YouTubeAcademyPlayer
                key={`${category}:${activeVideo.video_id}`}
                youtubeVideoId={activeVideo.youtube_video_id}
                playlistId={activeVideo.playlist_id}
                title={activeVideo.title}
                autoPlay={autoPlayNow}
                onProgress={handleProgress}
                onEnded={handleEnded}
              />

              <div style={{ marginTop: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span className="dv-tag open">
                    {activeVideo.language === 'te' ? 'తెలుగు (Telugu)' : 'English'} · {activeVideo.category}
                  </span>
                  <span className="dim" style={{ fontSize: 12 }}>
                    {isCompleted ? '✓ Completed (≥90%)' : `Watched: ${activePct}%`} · {activeVideo.channel_name}
                  </span>
                </div>
                <h2 style={{ margin: '8px 0 4px', fontSize: 19 }}>{activeVideo.title}</h2>
                <p className="dim" style={{ margin: '0 0 10px', fontSize: 13 }}>{activeVideo.description}</p>
                <div className="bar2" style={{ marginBottom: 12 }}>
                  <b style={{ width: `${activePct}%` }} />
                </div>

                <div className="qs" style={{ justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button disabled={!prevVideo} onClick={() => prevVideo && selectVideo(prevVideo.video_id, true)}>
                      ← Previous
                    </button>
                    <button className="pri" disabled={!nextVideo} onClick={() => nextVideo && selectVideo(nextVideo.video_id, true)}>
                      Next →
                    </button>
                    <button onClick={() => selectVideo(activeVideo.video_id, true)}>↻ Replay</button>
                    <button onClick={() => toggleBookmark(activeVideo.video_id)}>
                      {catProgress.bookmarkedIds[activeVideo.video_id] ? 'Bookmarked ★' : 'Bookmark ☆'}
                    </button>
                  </div>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                    <input type="checkbox" checked={autoNext} onChange={(e) => setAutoNext(e.target.checked)} />
                    Auto-play next video
                  </label>
                </div>
              </div>
            </>
          )}
        </section>

        <section className="dv-lab-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h2 style={{ margin: 0, fontSize: 16 }}>
              {category === 'electronics' ? 'Electronics Videos' : 'Robotics Videos'} ({playableList.length})
            </h2>
            <span className="dim" style={{ fontSize: 12 }}>
              {teluguOnly ? 'Spoken Telugu Queue' : 'Continuous Playlist'}
            </span>
          </div>

          <div style={{ display: 'grid', gap: 10, maxHeight: 620, overflowY: 'auto', paddingRight: 4 }}>
            {playableList.map((v, idx) => {
              const isActive = activeVideo?.video_id === v.video_id;
              const done = !!catProgress.completedIds[v.video_id];
              const pct = catProgress.watchedPct[v.video_id] ?? 0;
              return (
                <div
                  key={v.video_id}
                  style={{
                    padding: 10,
                    borderRadius: 8,
                    border: `1px solid ${isActive ? 'var(--ac)' : 'var(--ln)'}`,
                    background: isActive ? 'rgba(59,130,246,0.10)' : '#0b1322',
                  }}
                >
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    {v.thumbnail_url && (
                      <img
                        src={v.thumbnail_url}
                        alt={v.title}
                        loading="lazy"
                        style={{ width: 96, aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 6, flexShrink: 0 }}
                      />
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, fontSize: 11 }}>
                        <span className="dim">{String(idx + 1).padStart(2, '0')} · {v.channel_name}</span>
                        <span style={{ color: done ? '#4ade80' : isActive ? '#60a5fa' : 'var(--dim)', fontWeight: 600 }}>
                          {done ? '✓ Completed' : isActive ? '▶ Playing' : pct > 0 ? `${pct}%` : 'Pending'}
                        </span>
                      </div>
                      <b style={{ display: 'block', fontSize: 13, margin: '3px 0' }}>{v.title}</b>
                      <p className="dim" style={{ fontSize: 12, margin: '0 0 6px' }}>{v.description}</p>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <button
                          className={isActive ? 'pri' : ''}
                          style={{ fontSize: 12, padding: '4px 10px' }}
                          onClick={() => selectVideo(v.video_id, true)}
                        >
                          ▶ Play
                        </button>
                        <button style={{ fontSize: 12, padding: '4px 8px' }} onClick={() => toggleBookmark(v.video_id)}>
                          {catProgress.bookmarkedIds[v.video_id] ? '★' : '☆'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* 16-Level Curriculum Explorer & Practical Projects */}
      <section className="dv-lab-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>
              {category === 'electronics' ? 'Electronics Academy' : 'Robotics Academy'} — 16-Level Curriculum
            </h2>
            <p className="dim" style={{ margin: '2px 0 0', fontSize: 12 }}>
              Level {activeLevel.levelNumber}: {activeLevel.title} · {activeLevel.topics.length} Topics ·{' '}
              {levelVideos.length} Verified {teluguOnly ? 'Telugu ' : ''}Video(s)
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
          {levels.map((lv) => {
            const lvVideos = categoryList.filter((v) => v.module_id === lv.id);
            return (
              <button
                key={lv.id}
                className={lv.levelNumber === activeLevelNum ? 'pri' : ''}
                style={{ fontSize: 12, padding: '5px 10px' }}
                onClick={() => {
                  setLevelByCat((s) => ({ ...s, [category]: lv.levelNumber }));
                  setTopicIdxByCat((s) => ({ ...s, [category]: 0 }));
                }}
              >
                L{lv.levelNumber}: {lv.title} ({lvVideos.length})
              </button>
            );
          })}
        </div>

        {activeLevel.note && <div className="note" style={{ marginBottom: 12 }}>{activeLevel.note}</div>}

        {activeLevel.isProjectLibrary ? (
          category === 'electronics' ? (
            <div className="rob-split">
              <aside className="rob-sidebar">
                <div className="pad"><b>22 Electronics Projects</b></div>
                <ol className="lst">
                  {ELECTRONICS_PRACTICAL_PROJECTS.map((p, idx) => (
                    <li key={p.id}>
                      <button aria-current={idx === projIdxByCat.electronics} onClick={() => setProjIdxByCat((s) => ({ ...s, electronics: idx }))}>
                        <i className={projDone[p.id] ? 'dn' : ''}>{projDone[p.id] ? '✓' : p.number}</i>
                        <span>{p.title}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </aside>
              <article className="rob-lesson">
                <header className="ph">
                  <div>
                    <span className="wb-cat-pill">Project {activeElecProj.number} · {activeElecProj.difficulty}</span>
                    <h3 style={{ margin: '4px 0' }}>{activeElecProj.title}</h3>
                    <p className="dim">{activeElecProj.overview}</p>
                  </div>
                  <button className={projDone[activeElecProj.id] ? 'ok' : 'pri'} onClick={() => toggleProjDone(activeElecProj.id)}>
                    {projDone[activeElecProj.id] ? '✓ Project Completed' : 'Mark Project Complete'}
                  </button>
                </header>
                <div className="rob-card">
                  <b>Pin Configuration:</b>{' '}
                  {activeElecProj.pinConfig.map((p) => <span key={p} className="dv-tag" style={{ marginRight: 6 }}>{p}</span>)}
                  <table style={{ marginTop: 10 }}>
                    <thead><tr><th>Component</th><th>Model</th><th>Qty</th><th>Datasheet Note</th></tr></thead>
                    <tbody>
                      {activeElecProj.components.map((c) => (
                        <tr key={c.name}><td>{c.name}</td><td>{c.model}</td><td>{c.qty}</td><td>{c.datasheetNote}</td></tr>
                      ))}
                    </tbody>
                  </table>
                  <pre style={{ marginTop: 10, padding: 10, borderRadius: 6, background: '#070d18', overflowX: 'auto' }}><code>{activeElecProj.code}</code></pre>
                  <p className="dim" style={{ fontSize: 13 }}>{activeElecProj.codeExplanation}</p>
                  <p><b>Expected Results:</b> {activeElecProj.expectedResults}</p>
                  <p className="safe"><b>Safety:</b> {activeElecProj.safety}</p>
                </div>
              </article>
            </div>
          ) : (
            <div className="rob-split">
              <aside className="rob-sidebar">
                <div className="pad"><b>20 Robotics Projects</b></div>
                <ol className="lst">
                  {ROBOTICS_PRACTICAL_PROJECTS.map((p, idx) => (
                    <li key={p.id}>
                      <button aria-current={idx === projIdxByCat.robotics} onClick={() => setProjIdxByCat((s) => ({ ...s, robotics: idx }))}>
                        <i className={projDone[p.id] ? 'dn' : ''}>{projDone[p.id] ? '✓' : p.number}</i>
                        <span>{p.title}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </aside>
              <article className="rob-lesson">
                <header className="ph">
                  <div>
                    <span className="wb-cat-pill">Project {activeRobProj.number} · {activeRobProj.level}</span>
                    <h3 style={{ margin: '4px 0' }}>{activeRobProj.title}</h3>
                    <p className="dim">{activeRobProj.objective}</p>
                  </div>
                  <button className={projDone[activeRobProj.id] ? 'ok' : 'pri'} onClick={() => toggleProjDone(activeRobProj.id)}>
                    {projDone[activeRobProj.id] ? '✓ Project Completed' : 'Mark Project Complete'}
                  </button>
                </header>
                <div className="rob-card">
                  <b>GPIO / Pin Mapping:</b>{' '}
                  {activeRobProj.pinConfig.map((p) => <span key={p} className="dv-tag" style={{ marginRight: 6 }}>{p}</span>)}
                  <table style={{ marginTop: 10 }}>
                    <thead><tr><th>Component</th><th>Model</th><th>Qty</th><th>Role</th></tr></thead>
                    <tbody>
                      {activeRobProj.components.map((c) => (
                        <tr key={c.name}><td>{c.name}</td><td>{c.model}</td><td>{c.qty}</td><td>{c.note}</td></tr>
                      ))}
                    </tbody>
                  </table>
                  <pre style={{ marginTop: 10, padding: 10, borderRadius: 6, background: '#070d18', overflowX: 'auto' }}><code>{activeRobProj.code}</code></pre>
                  <p className="dim" style={{ fontSize: 13 }}>{activeRobProj.codeExplanation}</p>
                  <p><b>Expected Output:</b> {activeRobProj.expectedResult}</p>
                  <p className="safe"><b>Safety:</b> {activeRobProj.safety}</p>
                </div>
              </article>
            </div>
          )
        ) : (
          <div className="rob-split">
            <aside className="rob-sidebar">
              <div className="pad"><b>Level {activeLevel.levelNumber} Topics</b></div>
              <ol className="lst">
                {activeLevel.topics.map((tp, idx) => {
                  const k = `${activeLevel.id}:${idx}`;
                  return (
                    <li key={k}>
                      <button aria-current={idx === activeTopicIdx} onClick={() => setTopicIdxByCat((s) => ({ ...s, [category]: idx }))}>
                        <i className={topicDone[k] ? 'dn' : ''}>{topicDone[k] ? '✓' : idx + 1}</i>
                        <span>{tp}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </aside>

            <article className="rob-lesson">
              <header className="ph">
                <div>
                  <span className="wb-cat-pill">Level {activeLevel.levelNumber} · {activeLevel.title}</span>
                  <h3 style={{ margin: '4px 0' }}>{activeTopicIdx + 1}. {activeTopicTitle}</h3>
                </div>
                <button className={topicDone[activeTopicKey] ? 'ok' : 'pri'} onClick={() => toggleTopicDone(activeTopicKey)}>
                  {topicDone[activeTopicKey] ? '✓ Lesson Completed' : 'Mark Lesson Complete'}
                </button>
              </header>

              <div className="rob-card">
                <b>Verified {teluguOnly ? 'Spoken Telugu ' : ''}Videos for Level {activeLevel.levelNumber}</b>
                {levelVideos.length > 0 ? (
                  <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                    {levelVideos.map((lv) => {
                      const canEmbed = !!getAcademyEmbedUrl(lv);
                      return (
                        <div key={lv.video_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: 8, borderRadius: 6, background: '#070d18', border: '1px solid var(--ln)' }}>
                          <span>
                            <b>{lv.title}</b> <small className="dim">({lv.channel_name})</small>
                          </span>
                          {canEmbed ? (
                            <button className="pri" onClick={() => selectVideo(lv.video_id, true)}>▶ Play in Academy Player</button>
                          ) : (
                            <a className="btn" href={lv.youtube_url} target="_blank" rel="noopener noreferrer">Open Resource ↗</a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="dim" style={{ margin: '8px 0 0', fontSize: 13 }}>
                    <span className="dv-tag">Telugu Video Pending</span> — No verified spoken-Telugu video is attached to this level yet. English/Hindi videos are excluded in Spoken Telugu mode.
                  </p>
                )}
              </div>

              <div className="rob-card">
                <b>Lesson Study Notes</b>
                <textarea
                  value={topicNotes[activeTopicKey] ?? ''}
                  onChange={(e) => saveTopicNote(activeTopicKey, e.target.value)}
                  placeholder={`Write your study notes for ${activeTopicTitle}...`}
                  style={{ width: '100%', minHeight: 80, marginTop: 8, padding: 8, borderRadius: 6, border: '1px solid var(--ln)', background: '#0b1322', color: '#e2e8f0' }}
                />
              </div>
            </article>
          </div>
        )}
      </section>

      {/* Telugu Channels & Discovery Search Queries */}
      <section style={{ marginBottom: 18 }}>
        <h2 style={{ fontSize: 16, marginBottom: 10 }}>
          {category === 'electronics' ? 'Electronics' : 'Robotics'} — Telugu Channels &amp; Discovery Searches
        </h2>
        <div className="dv-lab-grid">
          {teluguDiscovery.map((r) => (
            <div key={r.id} className="dv-lab-card">
              <div className="dv-lab-top">
                <span className="dv-tag">{r.kind}</span>
                <span className="dv-tag">Telugu</span>
              </div>
              <h3 style={{ margin: '8px 0 8px', fontSize: 14 }}>{r.title}</h3>
              <div className="dv-lab-foot">
                <a className="btn" href={r.url} target="_blank" rel="noopener noreferrer">Open ↗</a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {!teluguOnly && referenceList.length > 0 && (
        <section>
          <h2 style={{ fontSize: 16, marginBottom: 10 }}>
            Additional Reference Channels &amp; University Portals
          </h2>
          <div className="dv-lab-grid">
            {referenceList.map((r) => (
              <div key={r.video_id} className="dv-lab-card">
                <div className="dv-lab-top">
                  <span className="dv-tag">{r.source_type}</span>
                  <span className={`dv-tag ${r.verification_status === 'verified' ? 'open' : ''}`}>
                    {r.verification_status === 'discovery' ? 'YouTube Search' : 'Official Portal'}
                  </span>
                </div>
                <h3 style={{ margin: '8px 0 4px', fontSize: 14 }}>{r.title}</h3>
                <p className="dim" style={{ fontSize: 12, margin: '0 0 10px' }}>{r.description}</p>
                <div className="dv-lab-foot">
                  <a className="btn" href={r.youtube_url} target="_blank" rel="noopener noreferrer">
                    Open {r.channel_name} ↗
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
