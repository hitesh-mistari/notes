import { useState, useRef, useEffect, useCallback } from 'react';
import {
  ArrowLeft, Mic, Paperclip, MoreVertical,
  ChevronDown, ChevronLeft, ChevronRight,
} from 'lucide-react';
import { JournalEntry } from '../types';
import { useSuggestions } from '../hooks/useSuggestions';
import AttachmentModal from '../components/AttachmentModal';
import AttachmentPreview from '../components/AttachmentPreview';
import VoiceOverlay from '../components/VoiceOverlay';
import FoldedCorner from '../components/FoldedCorner';
interface Props {
  entry: JournalEntry;
  onUpdate: (id: string, content: string) => void;
  onUpdateMood: (id: string, mood: string | null) => void;
  onAddAttachment: (
    entryId: string,
    att: { id: string; file_url: string; file_type: 'image' | 'video' | 'audio' | 'file'; file_name: string },
  ) => void;
  onRemoveAttachment: (attachmentId: string) => void;
  onOpenMenu: () => void;
  onOpenSettings: () => void;
}

// ── Formatting helpers ────────────────────────────────
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric',
  });
}
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric', minute: '2-digit', hour12: true,
  });
}
function fmtSec(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

// ── Calendar constants ────────────────────────────────
const DAYS   = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

// ── Calendar picker ───────────────────────────────────
function Calendar({ selected, onSelect, onClose }: {
  selected: Date;
  onSelect: (d: Date) => void;
  onClose: () => void;
}) {
  const [viewing, setViewing] = useState(
    new Date(selected.getFullYear(), selected.getMonth(), 1),
  );

  const year  = viewing.getFullYear();
  const month = viewing.getMonth();

  const firstDow    = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const isSel   = (d: number) => d === selected.getDate() && month === selected.getMonth() && year === selected.getFullYear();
  const isToday = (d: number) => { const t = new Date(); return d === t.getDate() && month === t.getMonth() && year === t.getFullYear(); };

  return (
    <>
      <div className="fixed inset-0 z-40" style={{ background: 'rgba(0,0,0,0.18)' }} onClick={onClose} />
      <div
        className="absolute left-1/2 z-50 fade-up"
        style={{
          top: 46, transform: 'translateX(-50%)',
          background: '#FBF3A2', borderRadius: 16,
          boxShadow: '0 8px 36px rgba(92,74,30,0.22)',
          padding: '14px 14px 16px', width: 268, userSelect: 'none',
        }}
      >
        <div className="flex items-center justify-between" style={{ marginBottom: 10 }}>
          <button onClick={() => setViewing(new Date(year, month - 1, 1))} className="text-ink-mid hover:text-ink p-1 transition-colors">
            <ChevronLeft size={16} strokeWidth={2} />
          </button>
          <span className="font-sans font-semibold text-ink" style={{ fontSize: 13 }}>
            {MONTHS[month]} {year}
          </span>
          <button onClick={() => setViewing(new Date(year, month + 1, 1))} className="text-ink-mid hover:text-ink p-1 transition-colors">
            <ChevronRight size={16} strokeWidth={2} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', marginBottom: 3 }}>
          {DAYS.map(d => (
            <div key={d} className="font-sans text-ink-ghost" style={{ fontSize: 10, textAlign: 'center', paddingBottom: 3 }}>{d}</div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2 }}>
          {cells.map((d, i) => (
            <button
              key={i}
              disabled={!d}
              onClick={() => { if (d) { onSelect(new Date(year, month, d)); onClose(); } }}
              style={{
                height: 30, borderRadius: 7, border: 'none',
                cursor: d ? 'pointer' : 'default',
                background: d && isSel(d) ? '#5C4A1E' : d && isToday(d) ? 'rgba(92,74,30,0.14)' : 'transparent',
                color: d && isSel(d) ? '#FBF3A2' : d ? '#5C4A1E' : 'transparent',
                fontFamily: 'Inter, sans-serif', fontSize: 12,
                fontWeight: d && isSel(d) ? 600 : 400,
                transition: 'background 0.1s',
              }}
              onMouseEnter={e => { if (d && !isSel(d)) (e.currentTarget as HTMLElement).style.background = 'rgba(92,74,30,0.10)'; }}
              onMouseLeave={e => { if (d && !isSel(d)) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
            >
              {d ?? ''}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

// ── Main component ────────────────────────────────────
export default function HomeEditor({
  entry, onUpdate, onUpdateMood, onAddAttachment, onRemoveAttachment, onOpenMenu, onOpenSettings,
}: Props) {
  const [content, setContent]       = useState(entry.content);
  const [showAttach, setShowAttach] = useState(false);
  const [moreOpen, setMoreOpen]     = useState(false);
  const [calOpen, setCalOpen]       = useState(false);
  const [entryDate, setEntryDate]   = useState(() => new Date(entry.created_at));
  const [now, setNow]               = useState(() => new Date());

  // Tick every second for live time display
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // ── Voice state ───────────────────────────────────
  const [voiceOpen, setVoiceOpen]     = useState(false);
  const [voiceSec, setVoiceSec]       = useState(0);
  const [interimText, setInterimText] = useState('');
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const timerRef       = useRef<ReturnType<typeof setInterval> | null>(null);
  const accumulatedRef = useRef('');

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suggestion  = useSuggestions(content);

  useEffect(() => {
    setContent(entry.content);
    setEntryDate(new Date(entry.created_at));
    stopVoice();
  }, [entry.id]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.max(ta.scrollHeight, window.innerHeight - 250)}px`;
  }, [content]);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      textareaRef.current?.focus();
      const len = textareaRef.current?.value.length ?? 0;
      textareaRef.current?.setSelectionRange(len, len);
    });
    return () => cancelAnimationFrame(id);
  }, [entry.id]);

  const persist = useCallback((val: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => onUpdate(entry.id, val), 800);
  }, [entry.id, onUpdate]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setContent(val);
    persist(val);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab' && suggestion) {
      e.preventDefault();
      const next = content + suggestion;
      setContent(next);
      persist(next);
    }
  };

  // ── Voice start / stop ────────────────────────────
  const startVoice = () => {
    const SR =
      (window as unknown as Record<string, unknown>)['SpeechRecognition'] as typeof SpeechRecognition
      || (window as unknown as Record<string, unknown>)['webkitSpeechRecognition'] as typeof SpeechRecognition;
    if (!SR) return;

    accumulatedRef.current = content;

    const rec = new SR();
    rec.continuous     = true;
    rec.interimResults = true;
    rec.lang           = 'en-US';

    rec.onresult = (e: SpeechRecognitionEvent) => {
      let finalChunk = '', interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalChunk += e.results[i][0].transcript;
        else interim += e.results[i][0].transcript;
      }
      if (finalChunk) {
        const next = accumulatedRef.current
          ? `${accumulatedRef.current} ${finalChunk}`
          : finalChunk;
        accumulatedRef.current = next;
        setContent(next);
        persist(next);
      }
      setInterimText(interim);
    };

    rec.onerror = () => stopVoice();
    rec.onend   = () => stopVoice();

    recognitionRef.current = rec;
    rec.start();
    setVoiceOpen(true);
    setVoiceSec(0);
    setInterimText('');
    timerRef.current = setInterval(() => setVoiceSec(s => s + 1), 1000);
  };

  const stopVoice = () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    setVoiceOpen(false);
    setInterimText('');
    setTimeout(() => textareaRef.current?.focus(), 50);
  };

  const handleAttach = (url: string, type: 'image' | 'video' | 'audio' | 'file', name: string) => {
    onAddAttachment(entry.id, { id: crypto.randomUUID(), file_url: url, file_type: type, file_name: name });
  };

  const attachments = entry.attachments ?? [];

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#F2EDD8' }}>
      {/* ── Full-page yellow sticky note ─────────── */}
      <div
        className="flex-1 flex flex-col"
        style={{
          background: 'var(--bg-note)',
          margin: '32px 40px',
          borderRadius: 'var(--radius)',
          boxShadow: '0 12px 64px rgba(45,36,16,0.12)',
          position: 'relative',
          overflow: 'hidden',
          minHeight: 'calc(100vh - 64px)',
          clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 100px), calc(100% - 100px) 100%, 0 100%)',
        }}
      >
        {/* ── Toolbar ──────────────────────────── */}
        <div
          className="flex items-center shrink-0"
          style={{ padding: '13px 18px 10px' }}
        >
          <div className="flex items-center gap-2" style={{ marginRight: 'auto' }}>
            <div 
              className="w-3 h-3 rounded-full bg-red-400 opacity-50" 
              style={{ boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.1)' }}
            />
            <div 
              className="w-3 h-3 rounded-full bg-yellow-400 opacity-50"
              style={{ boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.1)' }}
            />
            <div 
              className="w-3 h-3 rounded-full bg-green-400 opacity-50"
              style={{ boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.1)' }}
            />
          </div>

          {/* Center: date · time format requested */}
          <div className="relative" style={{ marginLeft: 'auto', marginRight: 'auto' }}>
            <button
              className="flex items-center gap-1.5 select-none"
              onClick={() => setCalOpen(v => !v)}
              style={{ padding: '2px 4px' }}
            >
              <span className="font-sans font-medium text-ink" style={{ fontSize: 14 }}>
                {fmtDate(entryDate.toISOString())} - {fmtTime(now.toISOString())}
              </span>
              <ChevronDown
                size={14} strokeWidth={2} className="text-ink-lt ml-1"
                style={{ transform: calOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.18s' }}
              />
            </button>

            {calOpen && (
              <Calendar
                selected={entryDate}
                onSelect={d => setEntryDate(d)}
                onClose={() => setCalOpen(false)}
              />
            )}
          </div>

          {/* Right: mic · paperclip · three-dot */}
          <div className="flex items-center" style={{ gap: 18, marginLeft: 'auto' }}>
            <button
              onClick={startVoice}
              className="text-ink-mid hover:text-ink transition-colors"
              aria-label="Voice"
            >
              <Mic size={19} strokeWidth={1.9} />
            </button>

            <button
              onClick={() => setShowAttach(v => !v)}
              className="text-ink-mid hover:text-ink transition-colors"
              aria-label="Attach"
            >
              <Paperclip size={19} strokeWidth={1.9} />
            </button>

            <div className="relative">
              <button
                onClick={() => setMoreOpen(v => !v)}
                className="text-ink-mid hover:text-ink transition-colors"
                aria-label="More"
              >
                <MoreVertical size={19} strokeWidth={1.9} />
              </button>
              {moreOpen && (
                <div
                  className="absolute right-0 z-30 bg-white rounded-2xl shadow-card-lg py-1.5 fade-up"
                  style={{ top: 30, minWidth: 150 }}
                  onMouseLeave={() => setMoreOpen(false)}
                >
                  <button
                    onClick={() => { onOpenSettings(); setMoreOpen(false); }}
                    className="w-full text-left font-sans text-sm text-ink hover:bg-card transition-colors"
                    style={{ padding: '10px 16px' }}
                  >
                    Settings
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Divider */}
        <div style={{ height: 1, background: 'rgba(180,155,50,0.20)', margin: '0 18px' }} />

        {/* ── Attachments inline ───────────────── */}
        {attachments.length > 0 && (
          <AttachmentPreview attachments={attachments} onRemove={onRemoveAttachment} />
        )}

        {/* ── Writing area ─────────────────────── */}
        <div className="flex-1 relative" style={{ padding: '14px 18px 52px' }}>
          {/* Ghost suggestion */}
          {suggestion && content && (
            <div
              className="absolute pointer-events-none wf text-lg leading-relaxed"
              style={{
                inset: 0, padding: '14px 18px 52px',
                color: '#C0AE70',
                whiteSpace: 'pre-wrap', wordBreak: 'break-word', overflowWrap: 'break-word',
              }}
            >
              <span style={{ visibility: 'hidden' }}>{content}</span>
              <span>{suggestion}</span>
            </div>
          )}

          <textarea
            ref={textareaRef}
            value={content}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder="Start writing your journal..."
            className="w-full wf text-lg leading-relaxed relative z-10"
            style={{
              color: '#5C4A1E',
              caretColor: '#5C4A1E',
              minHeight: 'calc(100vh - 180px)',
              display: 'block',
            }}
          />
        </div>

        {/* Tab hint */}
        {suggestion && (
          <div
            className="absolute bottom-4 left-5 flex items-center gap-1.5 pointer-events-none fade-in"
            style={{ zIndex: 2 }}
          >
            <span className="wf text-sm text-ink-ghost">{suggestion}</span>
            <span
              className="font-sans text-xs text-ink-ghost rounded px-1.5 py-0.5"
              style={{ background: 'rgba(92,74,30,0.09)' }}
            >
              Tab
            </span>
          </div>
        )}

        {/* ── Folded Corner (Peel) ── */}
        <FoldedCorner size={160} />
      </div>

      {/* ── Voice overlay (centered floating card) ── */}
      {voiceOpen && (
        <VoiceOverlay
          seconds={voiceSec}
          interim={interimText}
          onStop={stopVoice}
        />
      )}

      {/* ── Attachment picker (top-right panel) ───── */}
      {showAttach && (
        <AttachmentModal
          onClose={() => setShowAttach(false)}
          onAttach={(url, type, name) => { handleAttach(url, type, name); setShowAttach(false); }}
        />
      )}
    </div>
  );
}
