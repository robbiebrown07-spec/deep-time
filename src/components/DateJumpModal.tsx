import React, { useEffect, useRef, useState } from 'react';
import { Calendar, Search, X } from 'lucide-react';
import { parseDateInput, getCosmicCalendar } from '../lib/timeScale';
import { TabId } from '../types';

interface DateJumpModalProps {
  open: boolean;
  onClose: () => void;
  onJump: (yearsAgo: number, targetTab: TabId) => void;
}

const SUGGESTIONS: Array<{ label: string; query: string; note: string; yearsAgo: number; tab: TabId }> = [
  { label: 'The Big Bang', query: '13.8B years ago', note: 'Jan 1 · 12:00 AM', yearsAgo: 13_800_000_000, tab: 'universe' },
  { label: 'First Stars Ignite', query: '13.6B years ago', note: 'Jan 6', yearsAgo: 13_600_000_000, tab: 'universe' },
  { label: 'Earth Is Born', query: '4.54B years ago', note: 'Sep 2', yearsAgo: 4_540_000_000, tab: 'life' },
  { label: 'Snowball Earth', query: '700M years ago', note: 'Dec 13', yearsAgo: 700_000_000, tab: 'life' },
  { label: 'Cambrian Explosion', query: '541M years ago', note: 'Dec 17', yearsAgo: 541_000_000, tab: 'life' },
  { label: 'Chicxulub Asteroid', query: '66M years ago', note: 'Dec 30 · 6:24 AM', yearsAgo: 66_000_000, tab: 'life' },
  { label: 'First Homo sapiens', query: '300K ya', note: 'Dec 31 · 11:48 PM', yearsAgo: 300_000, tab: 'humanity' },
  { label: 'Dawn of Farming', query: '9,700 BCE', note: 'Dec 31 · 11:59 PM', yearsAgo: 11_700, tab: 'humanity' },
  { label: 'Great Pyramids Built', query: '2,550 BCE', note: 'Dec 31 · 11:59 PM', yearsAgo: 4_576, tab: 'humanity' },
  { label: 'Present Day', query: '2026 CE', note: 'Dec 31 · Midnight', yearsAgo: 0, tab: 'humanity' },
];

export const DateJumpModal: React.FC<DateJumpModalProps> = ({ open, onClose, onJump }) => {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setInput('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const parsed = input.trim() ? parseDateInput(input) : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed) return;
    onJump(parsed.yearsAgo, parsed.suggestedTab);
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="jump-modal-title" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="eyebrow">Time Navigator</span>
            <h2 id="jump-modal-title" className="modal-title">
              Jump to any moment in time
            </h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close time navigator">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="jump-form">
          <div className="jump-input-wrap">
            <Search size={17} className="jump-input-icon" />
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Try "66 million years ago", "4.5B", "10,000 BCE", "1492", or "dinosaurs"'
              className="jump-input"
              aria-label="Enter a date or era"
            />
          </div>

          {input.trim() && (
            <div className={`jump-preview ${parsed ? 'is-valid' : 'is-invalid'}`}>
              {parsed ? (
                <>
                  <div className="jump-preview-main">
                    <span className="jump-preview-date">{parsed.displayLabel}</span>
                    <span className="jump-preview-cal">
                      <Calendar size={13} /> Cosmic Year: {getCosmicCalendar(parsed.yearsAgo).full}
                    </span>
                  </div>
                  <button type="submit" className="jump-go-btn">
                    Go to {parsed.suggestedTab === 'universe' ? 'Universe' : parsed.suggestedTab === 'life' ? 'Life on Earth' : 'Humanity'} ↵
                  </button>
                </>
              ) : (
                <span className="jump-hint">
                  Try formats like &ldquo;13.8B&rdquo;, &ldquo;66M&rdquo;, &ldquo;50,000 years ago&rdquo;, &ldquo;3000 BCE&rdquo;, or &ldquo;1969&rdquo;.
                </span>
              )}
            </div>
          )}
        </form>

        <div className="jump-suggestions">
          <div className="jump-suggestions-label">Or explore a turning point (with its Cosmic Year date)</div>
          <div className="jump-grid">
            {SUGGESTIONS.map((s) => (
              <button
                key={s.label}
                type="button"
                className={`jump-chip jump-chip--${s.tab}`}
                onClick={() => {
                  onJump(s.yearsAgo, s.tab);
                  onClose();
                }}
              >
                <span className="jump-chip-title">{s.label}</span>
                <span className="jump-chip-meta">
                  {s.query} · {s.note}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
