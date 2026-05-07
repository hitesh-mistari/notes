import { useState, useEffect, useRef } from 'react';
import { useJournal } from './hooks/useJournal';
import HomeEditor from './pages/HomeEditor';
import Sidebar from './components/Sidebar';
import Settings from './pages/Settings';
import PasscodeLock, { getStoredPasscode } from './components/PasscodeLock';

export default function App() {
  const {
    entries, loading, createEntry, updateEntry, updateMood, deleteEntry,
    addAttachment, removeAttachment, exportJSON,
  } = useJournal();

  const [view, setView]         = useState<'main' | 'settings'>('main');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [locked, setLocked]     = useState(() => !!getStoredPasscode());
  const [searchQuery, setSearchQuery] = useState('');
  const initialized             = useRef(false);

  // Once entries load, find or create today's entry
  useEffect(() => {
    if (loading || initialized.current) return;
    initialized.current = true;

    const todayStr = new Date().toDateString();
    const existing = entries.find(e => new Date(e.created_at).toDateString() === todayStr);
    if (existing) {
      setActiveId(existing.id);
    } else if (entries.length > 0) {
      setActiveId(entries[0].id);
    } else {
      createEntry().then(e => setActiveId(e.id));
    }
  }, [loading, entries, createEntry]);

  const activeEntry = entries.find(e => e.id === activeId);

  const moodEntries = entries
    .filter(e => e.mood)
    .map(e => ({
      date: new Date(e.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
      mood: e.mood!,
    }));

  if (locked) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-page">
        <div style={{ maxWidth: 480, width: '100%' }}>
          <PasscodeLock mode="verify" onSuccess={() => setLocked(false)} />
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-page">
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%',
            border: '3px solid rgba(92,74,30,0.15)',
            borderTopColor: '#7A6B30',
            animation: 'spin 0.7s linear infinite',
            margin: '0 auto 12px',
          }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          <span className="font-sans" style={{ fontSize: 13, color: '#9A8A50' }}>Loading journal…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-page overflow-hidden">
      {view === 'main' ? (
        <>
          <Sidebar 
            entries={entries}
            activeId={activeId}
            onSelect={setActiveId}
            onNew={() => createEntry().then(e => setActiveId(e.id))}
            onDelete={deleteEntry}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
          
          <main className="flex-1 relative overflow-y-auto">
            {activeEntry ? (
              <HomeEditor
                entry={activeEntry}
                onUpdate={updateEntry}
                onUpdateMood={updateMood}
                onAddAttachment={addAttachment}
                onRemoveAttachment={(attId) => removeAttachment(activeEntry.id, attId)}
                onOpenMenu={() => {}} // Not needed in desktop view
                onOpenSettings={() => setView('settings')}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-ink-lt wf text-2xl">
                Select a note to start writing...
              </div>
            )}
          </main>
        </>
      ) : (
        <Settings
          onBack={() => setView('main')}
          onExport={exportJSON}
          moodEntries={moodEntries}
        />
      )}
    </div>
  );
}
