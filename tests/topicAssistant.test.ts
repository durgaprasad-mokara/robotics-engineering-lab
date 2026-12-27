import { describe, expect, it } from 'vitest';
import { AZ_COURSES } from '../src/engine/coursesAZ';
import { answerTopicLocally, generateTopicQuestions, resolveSectionTopic, type TopicContext } from '../src/engine/topicAssistant';

function findTopic(id: string): TopicContext {
  for (const c of AZ_COURSES) {
    for (const m of c.modules) {
      for (const tp of m.topics) {
        if (tp.id === id) {
          return { id: tp.id, courseTitle: c.title.en, moduleTitle: m.title.en, title: tp.title.en, content: tp.content.en };
        }
      }
    }
  }
  throw new Error(`Topic ${id} not found`);
}

describe('Topic-Based AI Assistant', () => {
  it('generates exactly 5 topic-specific questions for AC and DC, Voltage, ESP32, RS485, Radar, and Robotics', () => {
    const acdc = generateTopicQuestions(findTopic('c1-ac-dc'), 'en');
    expect(acdc).toEqual([
      'What is AC and DC electricity?',
      'What is the difference between AC and DC?',
      'How does alternating current work?',
      'What is the frequency of AC?',
      'What are the practical applications of AC and DC?',
    ]);

    const voltage = generateTopicQuestions(findTopic('c1-voltage'), 'en');
    expect(voltage).toHaveLength(5);
    expect(voltage.every((q) => q.toLowerCase().includes('voltage'))).toBe(true);

    const esp32 = generateTopicQuestions(findTopic('c3-4'), 'en');
    expect(esp32).toHaveLength(5);
    expect(esp32.every((q) => q.includes('ESP32'))).toBe(true);

    const rs485 = generateTopicQuestions(findTopic('c5-5'), 'en');
    expect(rs485).toHaveLength(5);
    expect(rs485.every((q) => q.includes('RS485'))).toBe(true);

    const radar = generateTopicQuestions(findTopic('c4-11'), 'en');
    expect(radar).toHaveLength(5);
    expect(radar.every((q) => q.toLowerCase().includes('radar'))).toBe(true);

    const robotics = generateTopicQuestions(findTopic('c9-1'), 'en');
    expect(robotics).toHaveLength(5);
    expect(robotics.every((q) => q.toLowerCase().includes('robotics'))).toBe(true);
  });

  it('retains active topic context on follow-up questions and flags unrelated questions', () => {
    const acdc = findTopic('c1-ac-dc');
    const history = [
      { role: 'user', content: 'What is AC?' },
      { role: 'assistant', content: 'AC is Alternating Current.' },
    ];

    const freq = answerTopicLocally('What is its frequency?', acdc, history, 'en');
    expect(freq).toContain('50 Hz');

    const example = answerTopicLocally('Give me a real-time example', acdc, history, 'en');
    expect(example).toContain('230 V AC');

    const simple = answerTopicLocally('Explain in simple words', acdc, history, 'en');
    expect(simple).toContain('AC');

    const unrelated = answerTopicLocally('Explain Radar sensor', acdc, [], 'en');
    expect(unrelated).toContain('outside the currently selected');
  });

  it('switches suggested questions and answers to Telugu and Hindi', () => {
    const acdcTe = generateTopicQuestions({ id: 'c1-ac-dc', courseTitle: 'C1', moduleTitle: 'M1', title: 'AC మరియు DC' }, 'te');
    expect(acdcTe).toHaveLength(5);
    expect(acdcTe[0]).toContain('ఏమిటి');

    const acdcHi = generateTopicQuestions({ id: 'c1-ac-dc', courseTitle: 'C1', moduleTitle: 'M1', title: 'AC और DC' }, 'hi');
    expect(acdcHi).toHaveLength(5);
    expect(acdcHi[0]).toContain('क्या है');
  });
});


describe('Unified Dashboard Section Context Resolver', () => {
  it('resolves distinct section contexts for Electronics, ESP32, Robotics, and Courses in EN/TE/HI', () => {
    const elec = resolveSectionTopic('electronics', 'en');
    expect(elec.id).toBe('sec:electronics');
    expect(elec.title).toBe('Electronics');
    expect(generateTopicQuestions(elec, 'en')).toHaveLength(5);

    const esp32 = resolveSectionTopic('esp32', 'en', 'esp32-devkit-v1');
    expect(esp32.id).toBe('part:esp32:esp32-devkit-v1');
    expect(esp32.title).toContain('ESP32');
    expect(generateTopicQuestions(esp32, 'en').every((q) => q.includes('ESP32'))).toBe(true);

    const robotics = resolveSectionTopic('robotics', 'en');
    expect(robotics.id).toBe('rob:r-m1-what-is-robotics');
    expect(robotics.courseTitle).toBe('Robotics Engineering');
    expect(generateTopicQuestions(robotics, 'en')).toHaveLength(5);

    const roboticsTe = resolveSectionTopic('robotics', 'te');
    expect(roboticsTe.id).toBe('rob:r-m1-what-is-robotics');
    expect(generateTopicQuestions(roboticsTe, 'te')).toHaveLength(5);
  });
});
