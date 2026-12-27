import type { Metadata, Viewport } from 'next';
import '@/ui/app.css';
export const metadata: Metadata = { title: 'Robotics Engineering Lab', description: 'Learn, wire, program and simulate robotics and embedded systems before you build.' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning><head><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" /><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Sans+Devanagari:wght@400;500;600&family=Noto+Sans+Telugu:wght@400;500;600&display=swap" /></head><body>{children}</body></html>;
}
