import { useState, useEffect, useCallback } from 'react';
import { JournalEntry } from '../types/journal';
import { loadEntries, upsertEntry, deleteEntry } from '../storage/journalStorage';

export function useJournal() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const data = await loadEntries();
    setEntries(data.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()));
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const save = useCallback(async (entry: JournalEntry) => {
    await upsertEntry(entry);
    await refresh();
  }, [refresh]);

  const remove = useCallback(async (id: string) => {
    await deleteEntry(id);
    await refresh();
  }, [refresh]);

  return { entries, loading, refresh, save, remove };
}
