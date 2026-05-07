import { useState, useRef } from 'react';
import { JournalEntry } from '../types';
import { Plus, Search, Trash2, Pin } from 'lucide-react';
import FoldedCorner from './FoldedCorner';

interface Props {
  entries: JournalEntry[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

function fmtDateLong(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric'
  });
}

const MOOD_EMOJIS: Record<string, string> = {
  'happy': '😊',
  'neutral': '😐',
  'sad': '😔',
  'excited': '🤩',
  'calm': '😌',
};

function SwipeableNote({ entry, isActive, onSelect, onDelete }: { 
  entry: JournalEntry, 
  isActive: boolean, 
  onSelect: (id: string) => void,
  onDelete: (id: string) => void 
}) {
  const [offsetX, setOffsetX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const startXRef = useRef(0);
  const threshold = -80;

  const handleStart = (e: React.TouchEvent | React.MouseEvent) => {
    const x = 'touches' in e ? e.touches[0].clientX : e.clientX;
    startXRef.current = x;
    setIsSwiping(true);
  };

  const handleMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!isSwiping) return;
    const x = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const diff = x - startXRef.current;
    if (diff < 0) {
      setOffsetX(Math.max(diff, -120));
    } else {
      setOffsetX(0);
    }
  };

  const handleEnd = () => {
    setIsSwiping(false);
    if (offsetX < threshold) {
      setOffsetX(-100);
    } else {
      setOffsetX(0);
    }
  };

  return (
    <div className="relative flex-shrink-0 rounded-2xl shadow-sm overflow-hidden" style={{ minHeight: 180 }}>
      {/* Delete Background */}
      <div 
        className="absolute inset-0 bg-red-500 flex items-center justify-end pr-6"
        style={{ opacity: offsetX < -20 ? 1 : 0 }}
      >
        <button 
          onClick={(e) => { e.stopPropagation(); onDelete(entry.id); }}
          className="text-white"
        >
          <Trash2 size={24} />
        </button>
      </div>

      {/* Note Content (The Card) */}
      <div 
        onClick={() => onSelect(entry.id)}
        onMouseDown={handleStart}
        onMouseMove={handleMove}
        onMouseUp={handleEnd}
        onMouseLeave={handleEnd}
        onTouchStart={handleStart}
        onTouchMove={handleMove}
        onTouchEnd={handleEnd}
        className={`relative flex flex-col transition-all duration-300 ease-out p-6 w-full`}
        style={{ 
          transform: `translateX(${offsetX}px)`,
          background: '#FBF3A2',
          borderRadius: '20px',
          height: '190px', // Fixed height to prevent shrinking
          boxShadow: isActive 
            ? '0 25px 50px -12px rgba(92,74,30,0.25)' 
            : '0 10px 15px -3px rgba(92,74,30,0.1)',
          cursor: 'pointer',
          zIndex: isActive ? 10 : 1,
        }}
      >
        <div className="flex justify-between items-start mb-3">
          <span className="font-sans font-medium text-xs text-ink-mid opacity-70">
            {fmtDateLong(entry.created_at)}
          </span>
          {isActive && <Pin size={14} className="text-ink fill-ink" />}
        </div>
        
        <p className="wf text-base text-ink line-clamp-3 leading-relaxed flex-1">
          {entry.content || 'Start writing your journal...'}
        </p>

        <div className="flex justify-between items-end mt-4">
          <span className="font-sans text-[11px] text-ink-lt font-medium">
            {new Date(entry.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
          </span>
          <span className="text-lg">
            {entry.mood ? MOOD_EMOJIS[entry.mood] || '😊' : '😊'}
          </span>
        </div>

        {/* The Folded Corner */}
        <FoldedCorner size={40} className="scale-[0.8] origin-bottom-right" />
      </div>
    </div>
  );
}

export default function Sidebar({ entries, activeId, onSelect, onNew, onDelete, searchQuery, onSearchChange }: Props) {
  const filtered = entries.filter(e => 
    e.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
    new Date(e.created_at).toLocaleDateString().includes(searchQuery)
  );

  return (
    <div className="flex flex-col h-full bg-[#FDF6C3] border-r border-divider flex-shrink-0" style={{ width: 360 }}>
      <div className="p-6 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <h1 className="font-sans font-bold text-[#2d2410] text-2xl tracking-tight">My Journal</h1>
          <button 
            onClick={onNew}
            className="p-2.5 bg-[#2d2410] text-white rounded-full hover:scale-105 transition-transform shadow-lg"
          >
            <Plus size={22} strokeWidth={2.5} />
          </button>
        </div>

        <div className="relative">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-lt" />
          <input 
            type="text"
            placeholder="Search notes..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full bg-white/60 border border-divider rounded-2xl py-3 pl-11 pr-4 text-sm font-sans text-ink focus:ring-1 focus:ring-ink outline-none transition-all shadow-sm"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-6">
        {filtered.map(entry => (
          <SwipeableNote 
            key={entry.id}
            entry={entry}
            isActive={activeId === entry.id}
            onSelect={onSelect}
            onDelete={onDelete}
          />
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-10 opacity-30 wf text-xl">
            No notes found
          </div>
        )}
      </div>
    </div>
  );
}
