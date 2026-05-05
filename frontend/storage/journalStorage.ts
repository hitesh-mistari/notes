import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { JournalEntry, AppSettings } from '../types/journal';

const SETTINGS_KEY = '@journal_settings';
const DEVICE_ID_KEY = '@journal_device_id';

async function getDeviceId(): Promise<string> {
  let id = await AsyncStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = Math.random().toString(36).slice(2) + Date.now().toString(36);
    await AsyncStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

const hostUri = Constants?.expoConfig?.hostUri;
const API_URL = hostUri ? `http://${hostUri.split(':')[0]}:3000/api/entries` : 'http://localhost:3000/api/entries';

export async function loadEntries(): Promise<JournalEntry[]> {
  try {
    const userId = await getDeviceId();
    const res = await fetch(`${API_URL}?userId=${userId}`);
    if (!res.ok) throw new Error('Failed to fetch entries');
    const data = await res.json();
    return data;
  } catch (err) {
    console.error('loadEntries error:', err);
    return [];
  }
}

export async function upsertEntry(entry: JournalEntry): Promise<void> {
  try {
    const userId = await getDeviceId();
    const payload = { ...entry, userId };
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to upsert entry');
  } catch (err) {
    console.error('upsertEntry error:', err);
  }
}

export async function deleteEntry(id: string): Promise<void> {
  try {
    const userId = await getDeviceId();
    const res = await fetch(`${API_URL}?id=${id}&userId=${userId}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete entry');
  } catch (err) {
    console.error('deleteEntry error:', err);
  }
}

export async function loadSettings(): Promise<AppSettings> {
  const raw = await AsyncStorage.getItem(SETTINGS_KEY);
  if (!raw) {
    return { dailyReminder: false, moodTracker: false, passcodeLock: false };
  }
  return JSON.parse(raw) as AppSettings;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

// Passcode helpers
const PASSCODE_KEY = '@journal_passcode';

export async function loadPasscode(): Promise<string | null> {
  return await AsyncStorage.getItem(PASSCODE_KEY);
}

export async function savePasscode(code: string): Promise<void> {
  await AsyncStorage.setItem(PASSCODE_KEY, code);
}

export async function verifyPasscode(input: string): Promise<boolean> {
  const code = await loadPasscode();
  return code === input;
}
