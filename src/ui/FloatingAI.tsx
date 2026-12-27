'use client';
import { useState } from 'react';
import type { TopicContext } from '@/engine/topicAssistant';
import Assistant from './Assistant';

export function AIAssistantIcon({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden="true" className="wb-ai-svg">
      {/* Subtle chat bubble outer silhouette */}
      <path
        d="M18 3C9.7 3 3 8.8 3 16c0 3.7 1.7 7 4.5 9.4L6.2 31.8c-.2.8.6 1.4 1.3 1l5.7-3.1c1.5.4 3.1.6 4.8.6 8.3 0 15-5.8 15-13.3C33 8.8 26.3 3 18 3Z"
        fill="#0f172a"
        stroke="#5aa9ff"
        strokeWidth="1.7"
      />
      {/* Electronic circuit traces */}
      <path
        d="M12 16h3.5l2-3.5 2.5 6.5 2-3h2.5M18 9.5V7M18 25v-2.5M10.5 12l2 1.5M25.5 12l-2 1.5"
        fill="none"
        stroke="#5aa9ff"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Glowing circuit / AI brain nodes */}
      <circle cx="11" cy="16" r="2" fill="#ff7a3d" />
      <circle cx="25" cy="16" r="2" fill="#ff7a3d" />
      <circle cx="18" cy="10" r="1.8" fill="#5aa9ff" />
      <circle cx="18" cy="22.5" r="1.8" fill="#5aa9ff" />
      <circle cx="17.5" cy="12.5" r="1.4" fill="#ffb38a" />
      <circle cx="20" cy="19" r="1.4" fill="#ffb38a" />
    </svg>
  );
}

export default function FloatingAI({ topic }: { topic: TopicContext }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Keep Assistant mounted when closed so per-topic conversations are preserved */}
      <div
        className={`wb-chat-popup ${open ? 'open' : ''}`}
        role="dialog"
        aria-label="Engineering Lab AI"
        aria-hidden={!open}
      >
        <div className="wb-chat-popup-head">
          <div className="wb-chat-popup-title">
            <AIAssistantIcon size={24} />
            <div>
              <strong>Engineering Lab AI</strong>
              <small>{topic.title}</small>
            </div>
          </div>
          <div className="wb-chat-popup-acts">
            <button
              type="button"
              className="wb-mini"
              onClick={() => setOpen(false)}
              title="Minimize"
              aria-label="Minimize AI Assistant"
            >
              _
            </button>
            <button
              type="button"
              className="wb-mini"
              onClick={() => setOpen(false)}
              title="Close"
              aria-label="Close AI Assistant"
            >
              ✕
            </button>
          </div>
        </div>
        <div className="wb-chat-popup-body">
          <Assistant topic={topic} />
        </div>
      </div>

      <button
        type="button"
        className={`wb-fab ${open ? 'active' : ''}`}
        onClick={() => setOpen((v) => !v)}
        title="AI Engineering Assistant"
        aria-label={open ? 'Close AI Engineering Assistant' : 'Open AI Engineering Assistant'}
        aria-expanded={open}
      >
        <AIAssistantIcon size={32} />
      </button>
    </>
  );
}
