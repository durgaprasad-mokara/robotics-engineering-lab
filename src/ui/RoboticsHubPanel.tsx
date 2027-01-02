'use client';
import { useMemo, useState } from 'react';
import { loadBookmarkedVideos, saveBookmarkedVideos } from '@/engine/academyTracks';
import {
  HUB_ROBOTICS_PROJECTS,
  ROBOTICS_HUB_SECTIONS,
  ROBOTICS_HUB_VIDEOS,
  ROBOTICS_VIDEO_SECTIONS,
  type HubRoboticsProject,
  type RoboticsHubSectionId,
  type RoboticsHubVideo,
} from '@/engine/roboticsHub';
import { getAcademyEmbedUrl } from '@/engine/videoAcademy';
import { useApp } from '@/state/store';
import Assistant from './Assistant';

type VideoFilter =
  | 'ALL'
  | 'Beginner'
  | 'Intermediate'
  | 'Advanced'
  | 'Professional'
  | 'Hardware'
  | 'Programming'
  | 'Projects'
  | 'ROS 2'
  | 'Industrial'
  | 'AI';

const VIDEO_DONE_KEY = 'ev_robotics_video_done_v1';
const PROJ_DONE_KEY = 'ev_robotics_proj_done_v1';

export function RoboticsLearningHubPanel({ onOpenVideos }: { onOpenVideos: () => void }) {
  const S = useApp.getState();
  const [secId, setSecId] = useState<RoboticsHubSectionId>('overview');
  const [projIdx, setProjIdx] = useState(0);
  const [showAi, setShowAi] = useState(false);
  const [projDone, setProjDone] = useState<Record<string, boolean>>(() => {
    if (typeof localStorage === 'undefined') return {};
    try { return JSON.parse(localStorage.getItem(PROJ_DONE_KEY) || '{}'); } catch { return {}; }
  });

  const activeSec = ROBOTICS_HUB_SECTIONS.find((s) => s.id === secId) ?? ROBOTICS_HUB_SECTIONS[0]!;
  const activeProj: HubRoboticsProject = HUB_ROBOTICS_PROJECTS[projIdx] ?? HUB_ROBOTICS_PROJECTS[0]!;

  const toggleProjDone = (id: string) => {
    const next = { ...projDone, [id]: !projDone[id] };
    setProjDone(next);
    if (typeof localStorage !== 'undefined') {
      try { localStorage.setItem(PROJ_DONE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    }
  };

  return (
    <div>
      <section className="rob-card" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <span className="wb-cat-pill">Robotics Learning Hub · 15 Sections</span>
            <h2 style={{ margin: '4px 0 2px' }}>{activeSec.number}. {activeSec.title}</h2>
            <p className="dim" style={{ margin: 0, fontSize: 13 }}>{activeSec.summary}</p>
          </div>
          <div className="qs">
            <button className="pri" onClick={onOpenVideos}>Open Robotics Learning Videos →</button>
            <button onClick={() => setShowAi(!showAi)}>{showAi ? 'Hide AI Robotics Tutor' : 'Ask AI Robotics Tutor'}</button>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
          {ROBOTICS_HUB_SECTIONS.map((s) => (
            <button
              key={s.id}
              className={s.id === secId ? 'pri' : ''}
              style={{ fontSize: 12, padding: '5px 10px' }}
              onClick={() => {
                if (s.id === 'videos') onOpenVideos();
                else setSecId(s.id);
              }}
            >
              {s.number}. {s.title}
            </button>
          ))}
        </div>
      </section>

      {showAi && (
        <section className="askbox" style={{ marginBottom: 16 }}>
          <Assistant
            systemOverride={`You are the Robotics & IoT Lab AI Robotics Tutor. Help the student with "${activeSec.title}" (${activeSec.levelLabel}). Only cite verified courses (NPTEL 107106090, 112105249, 112108298, 112101099, MechaMind Labs ROS 2 lXV-BoIzPHw, playlist PL8MgID9MCju0GMQDTWzYmfiU3wY_Zdjl5) and never invent URLs.`}
          />
        </section>
      )}

      {secId === 'projects' ? (
        <div className="rob-split">
          <aside className="rob-sidebar">
            <div className="pad">
              <b>15 Practical Robotics Projects</b>
              <p className="dim" style={{ fontSize: 12, margin: '4px 0 0' }}>
                Completed: {Object.values(projDone).filter(Boolean).length} / {HUB_ROBOTICS_PROJECTS.length}
              </p>
            </div>
            <ol className="lst">
              {HUB_ROBOTICS_PROJECTS.map((p, idx) => (
                <li key={p.id}>
                  <button aria-current={idx === projIdx} onClick={() => setProjIdx(idx)}>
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
                <span className="wb-cat-pill">Project {activeProj.number} · {activeProj.level}</span>
                <h2 style={{ margin: '4px 0' }}>{activeProj.title}</h2>
                <p className="dim">{activeProj.objective}</p>
              </div>
              <div className="qs">
                <button className={projDone[activeProj.id] ? 'ok' : 'pri'} onClick={() => toggleProjDone(activeProj.id)}>
                  {projDone[activeProj.id] ? '✓ Project Completed' : 'Mark Project Complete'}
                </button>
                <a className="btn" href={activeProj.videoUrl} target="_blank" rel="noopener noreferrer">
                  Tutorial Resource ↗
                </a>
              </div>
            </header>

            <section className="rob-card">
              <h3>Technical Explanation &amp; GPIO Pin Configuration</h3>
              <p>{activeProj.explanation}</p>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {activeProj.pinConfig.map((pin) => <span key={pin} className="dv-tag">{pin}</span>)}
              </div>
            </section>

            <section className="rob-card">
              <h3>Bill of Materials (BOM)</h3>
              <table>
                <thead><tr><th>Component</th><th>Model / Spec</th><th>Qty</th><th>Role</th></tr></thead>
                <tbody>
                  {activeProj.components.map((c) => (
                    <tr key={c.name}><td>{c.name}</td><td>{c.model}</td><td>{c.qty}</td><td>{c.note}</td></tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="rob-card">
              <h3>Wiring Table</h3>
              <table>
                <thead><tr><th>From</th><th>To</th><th>Signal</th></tr></thead>
                <tbody>
                  {activeProj.wiringTable.map((w, i) => (
                    <tr key={i}><td>{w.from}</td><td>{w.to}</td><td>{w.signal}</td></tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="rob-card">
              <h3>Source Code &amp; Explanation</h3>
              <pre style={{ padding: 12, borderRadius: 8, background: '#070d18', overflowX: 'auto' }}><code>{activeProj.code}</code></pre>
              <p className="dim">{activeProj.codeExplanation}</p>
            </section>

            <section className="rob-card">
              <h3>Testing, Troubleshooting &amp; Safety</h3>
              <ul>{activeProj.testingSteps.map((s) => <li key={s}>{s}</li>)}</ul>
              <p><b>Expected Output:</b> {activeProj.expectedResult}</p>
              <p><b>Troubleshooting:</b> {activeProj.troubleshooting.join(' | ')}</p>
              <p className="safe"><b>Safety:</b> {activeProj.safety}</p>
              <p><b>Further Improvements:</b> {activeProj.improvements.join(' · ')}</p>
            </section>
          </article>
        </div>
      ) : (
        <div className="dv-lab-grid">
          <div className="dv-lab-card">
            <h3>Curriculum Topics ({activeSec.levelLabel})</h3>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
              {activeSec.topics.map((tp) => <span key={tp} className="dv-tag">{tp}</span>)}
            </div>
          </div>

          <div className="dv-lab-card">
            <h3>Recommended University &amp; Video Courses</h3>
            {activeSec.recommendedCourseUrls?.length ? (
              <ul style={{ paddingLeft: 18, margin: '8px 0' }}>
                {activeSec.recommendedCourseUrls.map((rc) => (
                  <li key={rc.url} style={{ marginBottom: 8 }}>
                    <a href={rc.url} target="_blank" rel="noopener noreferrer"><b>{rc.label} ↗</b></a>
                    <div className="dim" style={{ fontSize: 12 }}>{rc.note}</div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dim" style={{ fontSize: 13 }}>
                Explore verified video playlists, discovery links, and interactive 3D simulations in <b>Robotics Learning Videos</b> or <b>3D Bench</b>.
              </p>
            )}
            <div className="dv-lab-foot">
              <button className="pri" onClick={onOpenVideos}>Watch Curated Videos →</button>
              <button onClick={() => S.go('courses')}>Open A–Z Courses</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function RoboticsLearningVideosPanel() {
  const [filter, setFilter] = useState<VideoFilter>('ALL');
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState<string>('rh-feat-amr-mastery');
  const [bookmarks, setBookmarks] = useState<Record<string, boolean>>(() => loadBookmarkedVideos());
  const [completed, setCompleted] = useState<Record<string, boolean>>(() => {
    if (typeof localStorage === 'undefined') return {};
    try { return JSON.parse(localStorage.getItem(VIDEO_DONE_KEY) || '{}'); } catch { return {}; }
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ROBOTICS_HUB_VIDEOS.filter((v) => {
      if (filter === 'Beginner' || filter === 'Intermediate' || filter === 'Advanced' || filter === 'Professional') {
        if (v.difficulty_level !== filter) return false;
      } else if (filter === 'Hardware' && v.section !== 'electronics') return false;
      else if (filter === 'Programming' && v.section !== 'programming') return false;
      else if (filter === 'Projects' && v.section !== 'projects') return false;
      else if (filter === 'ROS 2' && v.section !== 'ros2') return false;
      else if (filter === 'Industrial' && v.section !== 'industrial') return false;
      else if (filter === 'AI' && v.section !== 'ai-future') return false;

      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.channel_name.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q)
      );
    });
  }, [filter, query]);

  const active: RoboticsHubVideo = ROBOTICS_HUB_VIDEOS.find((v) => v.video_id === activeId) ?? filtered[0] ?? ROBOTICS_HUB_VIDEOS[0]!;
  const embedUrl = getAcademyEmbedUrl(active);

  const toggleBookmark = (id: string) => {
    const next = { ...bookmarks };
    if (next[id]) delete next[id];
    else next[id] = true;
    setBookmarks(next);
    saveBookmarkedVideos(next);
  };

  const toggleDone = (id: string) => {
    const next = { ...completed, [id]: !completed[id] };
    setCompleted(next);
    if (typeof localStorage !== 'undefined') {
      try { localStorage.setItem(VIDEO_DONE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    }
  };

  const filters: VideoFilter[] = ['ALL', 'Beginner', 'Intermediate', 'Advanced', 'Professional', 'Hardware', 'Programming', 'Projects', 'ROS 2', 'Industrial', 'AI'];

  return (
    <div>
      <section className="rob-card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <span className="wb-cat-pill">{active.video_type}</span>{' '}
            <span className="dv-tag">{active.difficulty_level}</span>{' '}
            <span className={`dv-tag ${active.verification_status === 'verified' ? 'open' : ''}`}>
              {active.verification_status === 'discovery' ? 'YouTube Search Resource' : 'Verified'}
            </span>
            <h2 style={{ margin: '6px 0 2px' }}>{active.title}</h2>
            <p className="dim" style={{ margin: 0, fontSize: 13 }}>
              {active.channel_name} · {active.category} · {active.duration} · Last verified {active.last_verified_at}
            </p>
          </div>
          <div className="qs">
            <button className={completed[active.video_id] ? 'ok' : 'pri'} onClick={() => toggleDone(active.video_id)}>
              {completed[active.video_id] ? '✓ Watched' : 'Mark Watched'}
            </button>
            <button onClick={() => toggleBookmark(active.video_id)}>
              {bookmarks[active.video_id] ? 'Bookmarked ★' : 'Bookmark ☆'}
            </button>
            <a className="btn" href={active.youtube_url} target="_blank" rel="noopener noreferrer">Open Source ↗</a>
          </div>
        </div>

        <div style={{ marginTop: 12 }}>
          {embedUrl ? (
            <div style={{ position: 'relative', width: '100%', maxHeight: 460, aspectRatio: '16 / 9', borderRadius: 10, overflow: 'hidden', background: '#050912' }}>
              <iframe
                src={embedUrl}
                title={active.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                style={{ width: '100%', height: '100%', border: 0 }}
              />
            </div>
          ) : (
            <div className="note">
              <b>{active.verification_status === 'discovery' ? 'YouTube Search Resource:' : 'Official Course / Channel:'}</b>{' '}
              {active.description}{' '}
              <a href={active.youtube_url} target="_blank" rel="noopener noreferrer">Open {active.channel_name} ↗</a>
            </div>
          )}
        </div>
      </section>

      <section className="rob-card" style={{ marginBottom: 16 }}>
        <input
          type="search"
          placeholder="Search robotics videos, NPTEL, ROS 2, MechaMind Labs..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ width: '100%', marginBottom: 10 }}
        />
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {filters.map((f) => (
            <button key={f} className={filter === f ? 'pri' : ''} style={{ fontSize: 12 }} onClick={() => setFilter(f)}>
              {f}
            </button>
          ))}
        </div>
      </section>

      {ROBOTICS_VIDEO_SECTIONS.map((sec) => {
        const items = filtered.filter((v) => v.section === sec.id);
        if (!items.length) return null;
        return (
          <section key={sec.id} style={{ marginBottom: 20 }}>
            <h2>{sec.title}</h2>
            <div className="dv-lab-grid">
              {items.map((v) => (
                <div key={v.video_id} className="dv-lab-card">
                  {v.thumbnail_url && (
                    <img
                      src={v.thumbnail_url}
                      alt={v.title}
                      loading="lazy"
                      style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 6, marginBottom: 8 }}
                    />
                  )}
                  <div className="dv-lab-top">
                    <span className="dv-tag">{v.video_type}</span>
                    <span className={`dv-tag ${v.verification_status === 'verified' ? 'open' : ''}`}>
                      {v.verification_status === 'discovery' ? 'Search Resource' : 'Verified'}
                    </span>
                  </div>
                  <h3 style={{ margin: '6px 0 4px', fontSize: 15 }}>{v.title}</h3>
                  <p className="dim" style={{ fontSize: 12, margin: '0 0 8px' }}>
                    {v.channel_name} · {v.difficulty_level} · {v.duration}
                  </p>
                  <p style={{ fontSize: 13, margin: '0 0 10px' }}>{v.description}</p>
                  <div className="dv-lab-foot">
                    <button className={v.video_id === active.video_id ? 'pri' : ''} onClick={() => setActiveId(v.video_id)}>
                      {getAcademyEmbedUrl(v) ? '▶ Watch Video' : 'Open Details'}
                    </button>
                    <button onClick={() => toggleBookmark(v.video_id)}>
                      {bookmarks[v.video_id] ? '★' : '☆'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
