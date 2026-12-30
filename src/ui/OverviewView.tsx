'use client';
import { useMemo } from 'react';
import { AZ_COURSES } from '@/engine/coursesAZ';
import { EMBEDDED_LESSONS } from '@/engine/embeddedStudio';
import { MODBUS_CURRICULUM } from '@/engine/modbus/curriculum';
import { loadModbusProjects } from '@/engine/modbus/projects';
import { OVERVIEW_DIRECTORY_GROUPS } from '@/engine/overviewDirectory';
import { PARTS } from '@/engine/parts';
import {
  computeAttendanceDurationMs,
  createStarterPlatformState,
  getLocalDateString,
} from '@/engine/platform/engine';
import type { PlatformStateData } from '@/engine/platform/types';
import { PRESETS } from '@/engine/presets';
import { ALL_ROBOTICS_LESSONS } from '@/engine/roboticsCurriculum';
import { TEMPLATES } from '@/engine/templates';
import { DASHBOARD_SECTIONS, type DashboardSectionId } from '@/engine/topicAssistant';
import { useApp } from '@/state/store';
import LabHeroCarousel from './LabHeroCarousel';

function readPlatformData(): PlatformStateData {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem('ev_unified_platform_v1');
      if (raw) return JSON.parse(raw) as PlatformStateData;
    }
  } catch { /* fallback */ }
  return createStarterPlatformState();
}

export default function OverviewView() {
  const { project, bench, projects, progress, status, lang, check, chat } = useApp();
  const S = useApp.getState();

  const platform = useMemo(() => readPlatformData(), []);
  const modbusProjects = useMemo(() => loadModbusProjects().projects, []);

  const totalAzTopics = useMemo(
    () => AZ_COURSES.reduce((acc, c) => acc + c.modules.reduce((mAcc, m) => mAcc + m.topics.length, 0), 0),
    [],
  );
  const doneAzTopics = Object.values(progress.coursesDone ?? {}).filter(Boolean).length;
  const doneRobotics = Object.values(progress.roboticsDone ?? {}).filter(Boolean).length;
  const doneEmbedded = Object.values(progress.embeddedDone ?? {}).filter(Boolean).length;
  const doneModbus = Object.values(progress.modbusDone ?? {}).filter(Boolean).length;

  const totalLessonsAll = totalAzTopics + ALL_ROBOTICS_LESSONS.length + EMBEDDED_LESSONS.length + MODBUS_CURRICULUM.length;
  const completedLessonsAll = doneAzTopics + doneRobotics + doneEmbedded + doneModbus;
  const learningPct = totalLessonsAll > 0 ? Math.round((completedLessonsAll / totalLessonsAll) * 100) : 0;

  const totalProjects = projects.length + platform.projects.length + modbusProjects.length;
  const completedProjects = platform.projects.filter((p) => p.stage === 'completed').length;
  const activeProjects = totalProjects - completedProjects;

  const today = getLocalDateString(Date.now(), platform.timezone);
  const todayAtt = platform.attendance.find((a) => a.localDate === today);
  const attDur = todayAtt ? computeAttendanceDurationMs(todayAtt) : { activeWorkMs: 0, totalBreakMs: 0 };
  const completedTasks = platform.tasks.filter((t) => t.status === 'completed').length;
  const unreadNotifs = platform.notifications.filter((n) => !n.read).length;

  const getSectionStats = (id: DashboardSectionId): { info: string; badge: string; pct?: number } => {
    switch (id) {
      case 'workspace':
        return {
          info: `${completedTasks}/${platform.tasks.length} tasks · ${unreadNotifs} unread alerts · ${todayAtt ? `${(attDur.activeWorkMs / 3600_000).toFixed(1)}h today` : 'Not checked in'}`,
          badge: platform.tasks.length > 0 ? 'Active' : 'Empty',
          pct: platform.tasks.length > 0 ? Math.round((completedTasks / platform.tasks.length) * 100) : 0,
        };
      case 'projects':
        return { info: `${projects.length} saved · ${TEMPLATES.length} starter templates`, badge: `${totalProjects} Total` };
      case 'bench':
        return { info: `Active: ${project.name} (${bench.parts.length} parts, ${bench.wires.length} wires)`, badge: status === 'off' ? 'Ready' : status.toUpperCase() };
      case 'courses':
        return { info: `${doneAzTopics}/${totalAzTopics} topics across ${AZ_COURSES.length} courses`, badge: `${Math.round((doneAzTopics / totalAzTopics) * 100)}%`, pct: Math.round((doneAzTopics / totalAzTopics) * 100) };
      case 'learning':
        return { info: `${completedLessonsAll}/${totalLessonsAll} total lessons completed`, badge: `${learningPct}%`, pct: learningPct };
      case 'robotics':
        return { info: `${doneRobotics}/${ALL_ROBOTICS_LESSONS.length} robotics lessons completed`, badge: 'Available', pct: Math.round((doneRobotics / ALL_ROBOTICS_LESSONS.length) * 100) };
      case 'embedded':
        return { info: `${doneEmbedded}/${EMBEDDED_LESSONS.length} embedded lessons · Monaco IDE`, badge: 'Available', pct: Math.round((doneEmbedded / EMBEDDED_LESSONS.length) * 100) };
      case 'modbus':
        return { info: `${modbusProjects.length} projects · ${doneModbus}/${MODBUS_CURRICULUM.length} lessons · LG+ 5310`, badge: 'Available', pct: Math.round((doneModbus / MODBUS_CURRICULUM.length) * 100) };
      case 'converter':
        return { info: 'Text, Binary, Hex, Decimal, Base64, CRC32, MD5, SHA-1, RIPEMD-128, GOST', badge: 'Ready' };
      case 'hexanalyzer':
        return { info: 'FLOAT32, UINT32, INT32, INT16/UINT16 across ABCD/DCBA/BADC/CDAB', badge: 'Ready' };
      case 'circuits':
        return { info: `${PRESETS.length} verified SPICE circuit presets`, badge: 'Ready' };
      case 'components':
        return { info: `${PARTS.length} verified hardware & electronic parts`, badge: 'Catalog' };
      case 'links':
        return { info: `${platform.documents.length} indexed manual(s) & technical links`, badge: 'Available' };
      case 'settings':
        return { info: `Language: ${lang.toUpperCase()} · ${chat.length} AI chat msg(s) · ${check.findings.length} bench findings`, badge: 'Configured' };
      default:
        return { info: 'Integrated module in ROBOTICS & IoT LAB', badge: 'Available' };
    }
  };

  return (
    <div className="page wb-overview">
      <LabHeroCarousel />
      <header className="ph">
        <div>
          <h1>ROBOTICS &amp; IoT LAB — Platform Overview</h1>
          <p className="dim">
            Central directory of all {DASHBOARD_SECTIONS.length - 1} navigation sections · Active Bench: <b>{project.name}</b> · Language: <b>{lang.toUpperCase()}</b>
          </p>
        </div>
        <div className="qs">
          <button className="pri" onClick={() => S.goSection('workspace')}>Open Execution Hub</button>
          <button onClick={() => S.goSection('bench')}>Open 3D Bench</button>
        </div>
      </header>

      {/* Top Live Summary Bar */}
      <section className="dv-stats-bar" aria-label="Platform summary">
        <div className="dv-stat">
          <b>{totalProjects}</b>
          <span>Projects ({activeProjects} active · {completedProjects} completed)</span>
        </div>
        <div className="dv-stat">
          <b>{completedLessonsAll} / {totalLessonsAll}</b>
          <span>Learning Progress ({learningPct}%)</span>
        </div>
        <div className="dv-stat">
          <b>{completedTasks} / {platform.tasks.length}</b>
          <span>Execution Tasks Completed</span>
        </div>
        <div className="dv-stat">
          <b>{todayAtt ? `${(attDur.activeWorkMs / 3600_000).toFixed(1)}h` : 'Not Checked In'}</b>
          <span>Attendance ({today})</span>
        </div>
        <div className="dv-stat">
          <b>{unreadNotifs}</b>
          <span>Unread Notifications</span>
        </div>
      </section>

      {/* All Existing Navigation Sections Grouped by Category */}
      {OVERVIEW_DIRECTORY_GROUPS.map((group) => (
        <section key={group.id} className="wb-ov-block">
          <div style={{ marginBottom: 10 }}>
            <h2 style={{ margin: '0 0 4px' }}>{group.title}</h2>
            <small className="dim">{group.description}</small>
          </div>
          <div className="dv-lab-grid">
            {group.items.map((item) => {
              const meta = DASHBOARD_SECTIONS.find((s) => s.id === item.id);
              const title = meta ? meta.label[lang] : item.id;
              const stats = getSectionStats(item.id);
              return (
                <div
                  key={item.id}
                  className="dv-lab-card"
                  style={{ cursor: 'pointer' }}
                  onClick={() => S.goSection(item.id)}
                >
                  <div className="dv-lab-top">
                    <h3>{item.icon} {title}</h3>
                    <span className="mb-badge ok">{stats.badge}</span>
                  </div>
                  <p className="dim" style={{ fontSize: 13 }}>{item.description}</p>
                  <p style={{ fontSize: 12.5, fontWeight: 500 }}>{stats.info}</p>
                  {stats.pct !== undefined && (
                    <div className="bar2" style={{ marginBottom: 8 }}>
                      <b style={{ width: `${stats.pct}%` }} />
                    </div>
                  )}
                  <div className="dv-lab-foot">
                    <button
                      type="button"
                      className="pri"
                      onClick={(e) => {
                        e.stopPropagation();
                        S.goSection(item.id);
                      }}
                    >
                      View Details →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
