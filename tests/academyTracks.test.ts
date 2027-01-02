import { describe, expect, it } from 'vitest';
import {
  ALL_ACADEMY_COURSES,
  classifyTopicType,
  ESP32_MASTER_COURSE,
  FUTURE_ROBOTICS_COURSE,
  parseYouTubeId,
} from '../src/engine/academyTracks';
import {
  ELECTRONICS_ACADEMY_LEVELS,
  ELECTRONICS_PRACTICAL_PROJECTS,
  ROBOTICS_ACADEMY_LEVELS,
  ROBOTICS_PRACTICAL_PROJECTS,
} from '../src/engine/academyCurricula';
import { TELUGU_ELECTRONICS_VIDEOS, TELUGU_ROBOTICS_VIDEOS } from '../src/engine/teluguAcademyVideos';
import {
  applyWatchProgress,
  type CategoryVideoProgress,
  getAcademyEmbedUrl,
  getNextPlayableVideo,
  getPrevPlayableVideo,
  partitionAcademyVideos,
  SEED_ACADEMY_VIDEOS,
  VIDEO_COMPLETION_THRESHOLD_PCT,
} from '../src/engine/videoAcademy';
import {
  HUB_ROBOTICS_PROJECTS,
  ROBOTICS_HUB_SECTIONS,
  ROBOTICS_HUB_VIDEOS,
  ROBOTICS_VIDEO_SECTIONS,
} from '../src/engine/roboticsHub';

describe('Robotics & IoT Lab Engineering Academy Tracks', () => {
  it('extends the 12 core courses to 14 complete academy tracks without duplicating core courses', () => {
    expect(ALL_ACADEMY_COURSES).toHaveLength(14);
    expect(ESP32_MASTER_COURSE.modules[2]?.topics).toHaveLength(25);
    expect(FUTURE_ROBOTICS_COURSE.modules.flatMap((m) => m.topics)).toHaveLength(8);
  });

  it('classifies theory, practical, and project topics accurately', () => {
    const p17 = ESP32_MASTER_COURSE.modules[2]!.topics.find((t) => t.id === 'esp32-p17')!;
    expect(classifyTopicType(p17)).toBe('Project');
    const gpio = ESP32_MASTER_COURSE.modules[0]!.topics.find((t) => t.id === 'esp32-gpio')!;
    expect(classifyTopicType(gpio)).toBe('Practical');
  });

  it('parses valid YouTube URLs/IDs and rejects invalid strings', () => {
    expect(parseYouTubeId('dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeId('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeId('not-a-valid-video')).toBeNull();
    expect(parseYouTubeId('')).toBeNull();
  });

  it('stores all 22 curated seed video/playlist/channel/discovery records accurately', () => {
    expect(SEED_ACADEMY_VIDEOS).toHaveLength(22);
    const nptelVideo = SEED_ACADEMY_VIDEOS.find((v) => v.youtube_video_id === 'P_PP76flZfw')!;
    expect(getAcademyEmbedUrl(nptelVideo)).toBe('https://www.youtube-nocookie.com/embed/P_PP76flZfw?rel=0');

    const esp32Playlist = SEED_ACADEMY_VIDEOS.find((v) => v.playlist_id === 'PLKGiH5V9SS1hUz5Jh_35oTFM4wPZYA4sT')!;
    expect(getAcademyEmbedUrl(esp32Playlist)).toBe(
      'https://www.youtube-nocookie.com/embed/videoseries?list=PLKGiH5V9SS1hUz5Jh_35oTFM4wPZYA4sT',
    );

    const discovery = SEED_ACADEMY_VIDEOS.filter((v) => v.resource_kind === 'discovery_search');
    expect(discovery.every((d) => d.verification_status === 'discovery' && getAcademyEmbedUrl(d) === null)).toBe(true);
  });

  it('provides 15 Robotics Learning Hub sections, 15 practical robotics projects, and 10 video sections', () => {
    expect(ROBOTICS_HUB_SECTIONS).toHaveLength(15);
    expect(HUB_ROBOTICS_PROJECTS).toHaveLength(15);
    expect(ROBOTICS_VIDEO_SECTIONS).toHaveLength(10);

    const amr = ROBOTICS_HUB_VIDEOS.find((v) => v.youtube_video_id === 'lXV-BoIzPHw')!;
    expect(getAcademyEmbedUrl(amr)).toBe('https://www.youtube-nocookie.com/embed/lXV-BoIzPHw?rel=0');
  });

  it('partitions Electronics and Robotics video libraries separately and enforces 90% completion', () => {
    const { electronics, robotics } = partitionAcademyVideos(SEED_ACADEMY_VIDEOS, ROBOTICS_HUB_VIDEOS);
    expect(electronics.length).toBeGreaterThan(0);
    expect(robotics.length).toBeGreaterThan(0);

    const elecIds = new Set(electronics.map((v) => v.video_id));
    expect(robotics.some((v) => elecIds.has(v.video_id))).toBe(false);

    const playableElec = electronics.filter((v) => !!getAcademyEmbedUrl(v));
    expect(playableElec.length).toBeGreaterThan(1);
    const first = playableElec[0]!;
    const second = getNextPlayableVideo(playableElec, first.video_id);
    expect(second?.video_id).toBe(playableElec[1]!.video_id);
    expect(getPrevPlayableVideo(playableElec, second!.video_id)?.video_id).toBe(first.video_id);
    expect(getNextPlayableVideo(playableElec, playableElec[playableElec.length - 1]!.video_id)).toBeNull();

    let prog: CategoryVideoProgress = { lastVideoId: null, completedIds: {}, watchedPct: {}, bookmarkedIds: {} };
    prog = applyWatchProgress(prog, first.video_id, VIDEO_COMPLETION_THRESHOLD_PCT - 1);
    expect(prog.completedIds[first.video_id]).toBeUndefined();
    prog = applyWatchProgress(prog, first.video_id, VIDEO_COMPLETION_THRESHOLD_PCT);
    expect(prog.completedIds[first.video_id]).toBe(true);
  });

  it('includes all 16 Electronics & Robotics levels plus 22 Electronics and 20 Robotics projects', () => {
    expect(ELECTRONICS_ACADEMY_LEVELS).toHaveLength(16);
    expect(ROBOTICS_ACADEMY_LEVELS).toHaveLength(16);
    expect(ELECTRONICS_PRACTICAL_PROJECTS).toHaveLength(22);
    expect(ROBOTICS_PRACTICAL_PROJECTS).toHaveLength(20);
  });

  it('provides unique verified spoken-Telugu Electronics and Robotics video libraries', () => {
    expect(TELUGU_ELECTRONICS_VIDEOS.length).toBeGreaterThanOrEqual(45);
    expect(TELUGU_ROBOTICS_VIDEOS.length).toBeGreaterThanOrEqual(3);
    const allTe = [...TELUGU_ELECTRONICS_VIDEOS, ...TELUGU_ROBOTICS_VIDEOS];
    const ids = new Set(allTe.map((v) => v.youtube_video_id));
    expect(ids.size).toBe(allTe.length);
    expect(allTe.every((v) => v.language === 'te' && v.verification_status === 'verified')).toBe(true);
  });
});
