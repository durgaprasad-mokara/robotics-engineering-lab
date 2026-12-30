'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

export type CarouselCategory = 'Robotics + IoT' | 'Robotics' | 'Industrial IoT';

export interface CarouselSlide {
  id: string;
  src: string;
  alt: string;
  category: CarouselCategory;
  title: string;
  description: string;
}

export const LAB_CAROUSEL_SLIDES: CarouselSlide[] = [
  // Category A: Robotics + IoT (4 images)
  {
    id: 'slide-01',
    src: '/images/lab-carousel/01-robotics-lab.jpg',
    alt: 'Integrated robotics and Industrial IoT engineering laboratory with robotic arms, mobile robots, connected sensors, and telemetry dashboards',
    category: 'Robotics + IoT',
    title: 'Robotics + IoT Integration',
    description: 'Connecting intelligent robotic systems with industrial IoT technologies.',
  },
  {
    id: 'slide-02',
    src: '/images/lab-carousel/02-smart-factory.jpg',
    alt: 'Automated smart manufacturing production line with industrial robotic arms, connected machine sensors, and operational monitoring',
    category: 'Robotics + IoT',
    title: 'Smart Factory Automation',
    description: 'Intelligent manufacturing powered by robotics, sensors, and connected systems.',
  },
  {
    id: 'slide-03',
    src: '/images/lab-carousel/03-autonomous-iot.jpg',
    alt: 'Autonomous mobile robot equipped with a LiDAR scanner and wireless telemetry sensors navigating a testing facility',
    category: 'Robotics + IoT',
    title: 'Autonomous Robotics & IoT',
    description: 'Connecting autonomous machines through intelligent sensing and real-time communication.',
  },
  {
    id: 'slide-04',
    src: '/images/lab-carousel/04-ai-robotics-iot.jpg',
    alt: 'Robotic manipulator assembling precision components in a research laboratory with live computer monitoring displays',
    category: 'Robotics + IoT',
    title: 'AI-Powered Robotics & IoT',
    description: 'Bringing artificial intelligence, robotics, and connected engineering together.',
  },

  // Category B: Robotics (3 images)
  {
    id: 'slide-05',
    src: '/images/lab-carousel/05-industrial-robotics.jpg',
    alt: 'Precision KUKA industrial robotic arms configured for automated manufacturing, assembly, and material handling',
    category: 'Robotics',
    title: 'Industrial Robotics',
    description: 'Exploring robotic arms, precision movement, and industrial automation.',
  },
  {
    id: 'slide-06',
    src: '/images/lab-carousel/06-humanoid-robotics.jpg',
    alt: 'Full-size humanoid robot inside a robotics research laboratory showcasing articulated joints, sensors, and vision systems',
    category: 'Robotics',
    title: 'Humanoid Robotics',
    description: 'Developing intelligent machines with human-inspired movement and interaction.',
  },
  {
    id: 'slide-07',
    src: '/images/lab-carousel/07-amr-robotics.jpg',
    alt: 'Autonomous mobile robot platform with LiDAR, wheel encoders, and onboard compute for navigation and logistics',
    category: 'Robotics',
    title: 'Autonomous Mobile Robotics',
    description: 'Building intelligent mobile robots for navigation, logistics, and automation.',
  },

  // Category C: Industrial IoT (3 images)
  {
    id: 'slide-08',
    src: '/images/lab-carousel/04-iiot-lab.jpg',
    alt: 'Industrial IoT instrumentation workbench with RS485 energy meters, sensors, PLC controllers, and live telemetry',
    category: 'Industrial IoT',
    title: 'Industrial IoT & Sensors',
    description: 'Connecting industrial instruments, sensors, and intelligent monitoring systems.',
  },
  {
    id: 'slide-09',
    src: '/images/lab-carousel/07-embedded-lab.jpg',
    alt: 'Embedded systems and wireless telemetry workbench with microcontrollers, LoRaWAN gateways, oscilloscopes, and RS485 converters',
    category: 'Industrial IoT',
    title: 'IoT Connectivity & Telemetry',
    description: 'Exploring LoRaWAN, wireless communication, gateways, and real-time industrial data.',
  },
  {
    id: 'slide-10',
    src: '/images/lab-carousel/10-iiot-monitoring.jpg',
    alt: 'Industrial IoT control and monitoring center with multi-screen live telemetry, machine diagnostics, and operational dashboards',
    category: 'Industrial IoT',
    title: 'Industrial IoT & Smart Monitoring',
    description: 'Transforming connected industrial equipment into intelligent, data-driven systems.',
  },
];

const CATEGORY_CLASS: Record<CarouselCategory, string> = {
  'Robotics + IoT': 'cat-combo',
  'Robotics': 'cat-robotics',
  'Industrial IoT': 'cat-iiot',
};

export default function LabHeroCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [broken, setBroken] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  const total = LAB_CAROUSEL_SLIDES.length;

  const next = useCallback(() => setIndex((i) => (i + 1) % total), [total]);
  const prev = useCallback(() => setIndex((i) => (i - 1 + total) % total), [total]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion) return;
    const t = setInterval(next, 6000);
    return () => clearInterval(t);
  }, [paused, reducedMotion, next]);

  return (
    <section
      className="lab-carousel"
      aria-roledescription="carousel"
      aria-label="Robotics & IoT Lab Engineering Showcase"
      tabIndex={0}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(dx) > 40) {
          if (dx < 0) next();
          else prev();
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') next();
        else if (e.key === 'ArrowLeft') prev();
      }}
    >
      <div className="lab-carousel-track" style={{ transform: `translateX(-${index * 100}%)` }}>
        {LAB_CAROUSEL_SLIDES.map((slide, idx) => (
          <div
            key={slide.id}
            className="lab-carousel-slide"
            aria-hidden={idx !== index}
          >
            {!broken[slide.id] ? (
              <img
                src={slide.src}
                alt={slide.alt}
                loading={idx === 0 ? 'eager' : 'lazy'}
                fetchPriority={idx === 0 ? 'high' : 'auto'}
                onError={() => setBroken((b) => ({ ...b, [slide.id]: true }))}
              />
            ) : (
              <div className="lab-carousel-fallback" />
            )}
            <div className="lab-carousel-overlay">
              <span className={`lab-carousel-cat ${CATEGORY_CLASS[slide.category]}`}>
                {slide.category}
              </span>
              <h2>{slide.title}</h2>
              <p>{slide.description}</p>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        className="lab-carousel-btn prev"
        aria-label="Previous slide"
        onClick={prev}
      >
        ‹
      </button>
      <button
        type="button"
        className="lab-carousel-btn next"
        aria-label="Next slide"
        onClick={next}
      >
        ›
      </button>
    </section>
  );
}
