export type AttachmentType = 'photo' | 'video' | 'audio' | 'file';

export interface Attachment {
  id: string;
  type: AttachmentType;
  uri: string;
  name: string;
  duration?: number; // for audio/video in ms
  thumbnailUri?: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  body: string;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  attachments: Attachment[];
  mood?: string;
  isHidden?: boolean;
}

export interface AppSettings {
  dailyReminder: boolean;
  moodTracker: boolean;
  passcodeLock: boolean;
  passcode?: string;
  showHidden?: boolean;
}
