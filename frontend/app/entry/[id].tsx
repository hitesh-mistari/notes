import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { generateId } from '../../utils/id';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Audio } from 'expo-av';
import {
  ArrowLeft,
  Mic,
  MicOff,
  Paperclip,
  ChevronDown,
  X,
  CircleStop,
  MoreVertical,
} from 'lucide-react-native';
import { Colors, Spacing, Radius, FontFamily, FontSize } from '../../constants/theme';
import { JournalEntry, Attachment } from '../../types/journal';
import { 
  upsertEntry, 
  loadEntries, 
  deleteEntry, 
  loadPasscode, 
  savePasscode, 
  verifyPasscode 
} from '../../storage/journalStorage';
import { getSuggestion } from '../../hooks/useSuggestions';
import { useVoiceRecognition } from '../../hooks/useVoiceRecognition';
import WaveformAnimation from '../../components/WaveformAnimation';
import AttachmentModal from '../../components/AttachmentModal';
import AttachmentStripComp from '../../components/AttachmentStrip';
import PageCurl from '../../components/PageCurl';
import MoodPicker from '../../components/MoodPicker';
import { 
  HandDrawnSmile, 
  HandDrawnFrown, 
  HandDrawnNeutral, 
  HandDrawnExcited, 
  HandDrawnCalm 
} from '../../components/HandDrawnIcons';

function formatDateTop(iso: string): string {
  const d = new Date(iso);
  const dateStr = d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timeStr = d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `${dateStr} · ${timeStr}`;
}

// --- Memoized Listening Sheet ---
const ListeningSheet = React.memo(({ 
  voice, 
  isRecording, 
  recordingDuration, 
  stopRecording, 
  startRecording, 
  formatDuration 
}: {
  voice: any;
  isRecording: boolean;
  recordingDuration: number;
  stopRecording: () => void;
  startRecording: () => void;
  formatDuration: (s: number) => string;
}) => {
  if (!voice.listening && !isRecording && !voice.error) return null;

  return (
    <View style={styles.listeningSheet}>
      {/* Real-time transcript */}
      <View style={styles.transcriptBox}>
        <Text style={[styles.transcriptText, !!voice.error && { color: Colors.error }]} numberOfLines={4}>
          {isRecording 
            ? `Recording voice note locally... ${formatDuration(recordingDuration)}` 
            : voice.error 
              ? voice.error
              : (voice.partial ? `${voice.partial} (${formatDuration(recordingDuration)})` : `Listening... ${formatDuration(recordingDuration)}`)}
        </Text>
      </View>

      {/* Waveform */}
      <WaveformAnimation active={(isRecording || voice.listening) && !voice.error} />

      <View style={styles.micRow}>
        {voice.listening ? (
          <TouchableOpacity style={styles.micCircle} onPress={voice.stop} activeOpacity={0.85}>
            <Mic size={32} color={Colors.ink} strokeWidth={1.5} />
          </TouchableOpacity>
        ) : isRecording ? (
          <TouchableOpacity style={[styles.micCircle, { backgroundColor: Colors.error }]} onPress={stopRecording} activeOpacity={0.85}>
            <CircleStop size={32} color="white" strokeWidth={1.5} />
          </TouchableOpacity>
        ) : (
          // Error state - show close button or retry
          <TouchableOpacity style={[styles.micCircle, { backgroundColor: Colors.inkMuted }]} onPress={voice.clearError} activeOpacity={0.85}>
            <X size={32} color="white" strokeWidth={1.5} />
          </TouchableOpacity>
        )}
        
        {!!voice.error && voice.error.toLowerCase().includes('network') && (
          <TouchableOpacity 
            style={styles.fallbackBtn} 
            onPress={() => {
              voice.clearError();
              startRecording();
            }}
          >
            <Text style={styles.fallbackBtnText}>Use Local Audio Recorder</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.tapHint}>
        {isRecording 
          ? 'Tap square to stop and save' 
          : voice.error 
            ? 'Tap X to dismiss' 
            : 'Tap mic to stop'}
      </Text>
    </View>
  );
});

ListeningSheet.displayName = 'ListeningSheet';

export default function EntryScreen() {
  const router = useRouter();
  const { id, isNew } = useLocalSearchParams<{ id: string; isNew?: string }>();

  const [body, setBody] = useState('');
  const [entryMeta, setEntryMeta] = useState<Omit<JournalEntry, 'body'>>({
    id: id as string,
    title: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    attachments: [],
  });

  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [showAttachModal, setShowAttachModal] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const dirty = useRef(false);
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragCounter = useRef(0);

  const bodyRef = useRef('');
  useEffect(() => { bodyRef.current = body; }, [body]);

  const voiceCallbacks = {
    getBody: () => bodyRef.current,
    onAppend: (text: string) => {
      setBody((prev) => {
        const spacer = prev.length > 0 && !prev.endsWith(' ') && !prev.endsWith('\n') ? ' ' : '';
        const next = prev + spacer + text;
        bodyRef.current = next;
        return next;
      });
      dirty.current = true;
    },
    onReplaceBody: (newBody: string) => {
      setBody(newBody);
      bodyRef.current = newBody;
      dirty.current = true;
    },
  };

  const voice = useVoiceRecognition(voiceCallbacks);

  // Load existing entry
  useEffect(() => {
    if (isNew !== '1') {
      loadEntries().then((entries) => {
        const found = entries.find((e) => e.id === id);
        if (found) {
          const { body: b, ...meta } = found;
          setBody(b);
          setEntryMeta(meta);
        }
      });
    }
  }, [id, isNew]);

  // Auto-save
  useEffect(() => {
    dirty.current = true;
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      if (dirty.current) {
        upsertEntry({ ...entryMeta, body, updatedAt: new Date().toISOString() });
      }
    }, 800);
    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [body, entryMeta]);

  function handleBodyChange(text: string) {
    setBody(text);
    setSuggestion(getSuggestion(text));
  }

  function acceptSuggestion() {
    if (suggestion) {
      setBody((prev) => prev + suggestion);
      setSuggestion(null);
    }
  }

  async function handleBack() {
    try {
      if (voice.listening) voice.stop();
      await upsertEntry({ ...entryMeta, body, updatedAt: new Date().toISOString() });
    } catch (e) {
      console.warn('Auto-save on back failed:', e);
    }
    
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }
  function handleMoreOptions() {
    Alert.alert('Options', 'What would you like to do?', [
      {
        text: 'Change Mood',
        onPress: () => setShowMoodModal(true),
      },
      {
        text: (entryMeta as any).isHidden ? 'Unhide Note' : 'Hide Note',
        onPress: async () => {
          const passcode = await loadPasscode();
          if (!passcode) {
            Alert.prompt('Set Passcode', 'Please set a 4-digit passcode to hide notes', [
              { text: 'Cancel', style: 'cancel' },
              { 
                text: 'Set', 
                onPress: async (val?: string) => {
                  if (val && val.length >= 4) {
                    await savePasscode(val);
                    toggleHidden();
                  } else {
                    Alert.alert('Error', 'Passcode must be at least 4 digits');
                  }
                } 
              }
            ]);
          } else {
            Alert.prompt('Enter Passcode', 'Enter your passcode to confirm', [
              { text: 'Cancel', style: 'cancel' },
              { 
                text: 'Verify', 
                onPress: async (val?: string) => {
                  const isValid = await verifyPasscode(val ?? '');
                  if (isValid) {
                    toggleHidden();
                  } else {
                    Alert.alert('Error', 'Invalid passcode');
                  }
                } 
              }
            ]);
          }
        }
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          Alert.alert('Delete Entry', 'This will permanently delete this entry.', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Delete',
              style: 'destructive',
              onPress: async () => {
                try {
                  await deleteEntry(entryMeta.id);
                  if (router.canGoBack()) {
                    router.back();
                  } else {
                    router.replace('/');
                  }
                } catch (e) {
                  Alert.alert('Error', 'Failed to delete entry');
                }
              },
            },
          ]);
        }
      },
      { text: 'Cancel', style: 'cancel' }
    ]);
  }

  async function toggleHidden() {
    const updatedMeta = { ...entryMeta, isHidden: !(entryMeta as any).isHidden };
    setEntryMeta(updatedMeta);
    await upsertEntry({ ...updatedMeta, body, updatedAt: new Date().toISOString() });
    router.back();
  }

  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [showMoodModal, setShowMoodModal] = useState(false);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (voice.listening || isRecording) {
      interval = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } else {
      setRecordingDuration(0);
    }
    return () => clearInterval(interval);
  }, [voice.listening, isRecording]);

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  async function startRecording() {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(recording);
      setIsRecording(true);
    } catch (err) {
      console.error('Failed to start recording', err);
    }
  }

  async function stopRecording() {
    if (!recording) return;
    setIsRecording(false);
    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();
    if (uri) {
      addAttachment({
        id: generateId(),
        type: 'audio',
        uri,
        name: `Voice Note ${new Date().toLocaleTimeString()}.m4a`,
      });
    }
    setRecording(null);
  }

  function toggleVoice() {
    if (voice.listening) {
      voice.stop();
    } else {
      voice.start();
    }
  }

  function addAttachment(att: Attachment) {
    setEntryMeta((m) => ({ ...m, attachments: [...m.attachments, att] }));
  }

  function removeAttachment(attId: string) {
    setEntryMeta((m) => ({ ...m, attachments: m.attachments.filter((a) => a.id !== attId) }));
  }

  async function handlePickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      addAttachment({
        id: generateId(),
        type: 'photo',
        uri: result.assets[0].uri,
        name: result.assets[0].fileName || 'image.jpg',
      });
    }
  }

  async function handlePickVideo() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      addAttachment({
        id: generateId(),
        type: 'video',
        uri: result.assets[0].uri,
        name: result.assets[0].fileName || 'video.mp4',
        duration: result.assets[0].duration ?? undefined,
      });
    }
  }

  // Web drag-and-drop handlers
  function handleDragEnter(e: any) {
    e.preventDefault();
    dragCounter.current += 1;
    setIsDragOver(true);
  }

  function handleDragLeave(e: any) {
    e.preventDefault();
    dragCounter.current -= 1;
    if (dragCounter.current === 0) setIsDragOver(false);
  }

  function handleDragOver(e: any) {
    e.preventDefault();
  }

  function handleDrop(e: any) {
    e.preventDefault();
    dragCounter.current = 0;
    setIsDragOver(false);
    const files: FileList = e.dataTransfer?.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file: File) => {
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');
      const isAudio = file.type.startsWith('audio/');
      if (!isImage && !isVideo && !isAudio) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const uri = ev.target?.result as string;
        addAttachment({
          id: generateId(),
          type: isImage ? 'photo' : isVideo ? 'video' : 'audio',
          uri,
          name: file.name,
        });
      };
      reader.readAsDataURL(file);
    });
  }

  const inkColor = 'rgba(44,42,30,0.55)';

  const MoodIcon = (() => {
    switch (entryMeta.mood) {
      case 'happy': return HandDrawnSmile;
      case 'sad': return HandDrawnFrown;
      case 'thoughtful': return HandDrawnNeutral;
      case 'excited': return HandDrawnExcited;
      case 'calm': return HandDrawnCalm;
      default: return null;
    }
  })();


  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: Colors.butter }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View
          style={[styles.card, isDragOver && styles.cardDragOver]}
          // @ts-ignore — web-only drag props
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          {/* Drag-and-drop overlay */}
          {isDragOver && (
            <View style={styles.dropOverlay} pointerEvents="none">
              <View style={styles.dropHint}>
                <Text style={styles.dropHintText}>Drop image here</Text>
              </View>
            </View>
          )}

          {/* Toolbar */}
          <View style={styles.toolbar}>
            <TouchableOpacity onPress={handleBack} style={styles.toolBtn} hitSlop={8}>
              <ArrowLeft size={22} color={inkColor} />
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.dateBtn} 
              activeOpacity={0.7}
              onPress={() => {/* future calendar picker */}}
            >
              <Text style={styles.dateText}>{formatDateTop(entryMeta.updatedAt)}</Text>
              <ChevronDown size={14} color={inkColor} style={{ marginLeft: 6, marginTop: 2 }} />
            </TouchableOpacity>

            <View style={styles.toolbarGroup}>
              <TouchableOpacity
                onPress={() => setShowMoodModal(true)}
                style={styles.toolBtn}
                hitSlop={8}
              >
                {MoodIcon ? (
                  <MoodIcon size={22} color={Colors.accent} strokeWidth={1.5} />
                ) : (
                  <HandDrawnSmile size={22} color={inkColor} strokeWidth={1.5} />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={toggleVoice}
                style={[styles.toolBtn, voice.listening && styles.toolBtnActive]}
                hitSlop={8}>
                {voice.listening
                  ? <MicOff size={22} color={Colors.accent} />
                  : <Mic size={22} color={inkColor} />}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowAttachModal(true)} style={styles.toolBtn} hitSlop={8}>
                <Paperclip size={22} color={inkColor} />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleMoreOptions} style={styles.toolBtn} hitSlop={8}>
                <MoreVertical size={22} color={inkColor} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Error banner */}
          {!!voice.error && (
            <View style={styles.errorBar}>
              <Text style={styles.errorText}>{voice.error}</Text>
              <TouchableOpacity onPress={voice.clearError} hitSlop={8}>
                <X size={14} color={Colors.error} />
              </TouchableOpacity>
            </View>
          )}

          {/* Writing area */}
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>

            {!body && !voice.partial && (
              <Text style={styles.placeholderLabel}>Start writing your journal...</Text>
            )}

            <TextInput
              style={styles.bodyInput}
              value={voice.listening
                ? body + (voice.partial ? (body && !body.endsWith(' ') ? ' ' : '') + voice.partial : '')
                : body}
              onChangeText={handleBodyChange}
              multiline
              placeholder=""
              placeholderTextColor="transparent"
              textAlignVertical="top"
              autoFocus={isNew === '1'}
              selectionColor={Colors.accent}
              editable={!voice.listening}
            />

            {!!suggestion && !voice.listening && (
              <TouchableOpacity onPress={acceptSuggestion} style={styles.suggestionBox} activeOpacity={0.8}>
                <Text style={styles.suggestionText}>→ {suggestion}</Text>
                <View style={styles.suggestionChip}>
                  <Text style={styles.suggestionChipText}>tap</Text>
                </View>
              </TouchableOpacity>
            )}

            <AttachmentStripComp attachments={entryMeta.attachments} onRemove={removeAttachment} />
          </ScrollView>

          {/* Listening bottom sheet or error state */}
          <ListeningSheet 
            voice={voice}
            isRecording={isRecording}
            recordingDuration={recordingDuration}
            stopRecording={stopRecording}
            startRecording={startRecording}
            formatDuration={formatDuration}
          />

          <PageCurl size={56} />
        </View>
      </KeyboardAvoidingView>

      <AttachmentModal
        visible={showAttachModal}
        onClose={() => setShowAttachModal(false)}
        onAdd={addAttachment}
      />

      <MoodPicker
        visible={showMoodModal}
        onClose={() => setShowMoodModal(false)}
        onSelect={(mood) => {
          setEntryMeta((m) => ({ ...m, mood }));
          upsertEntry({ ...entryMeta, mood, body, updatedAt: new Date().toISOString() });
          setShowMoodModal(false);
        }}
        currentMood={entryMeta.mood}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.butterLight,
  },
  card: {
    flex: 1,
    borderRadius: 0,
    backgroundColor: Colors.butterLight,
    overflow: 'hidden',
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm + 2,
    paddingBottom: Spacing.sm,
  },
  toolbarGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  toolBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
  },
  toolBtnActive: {
    backgroundColor: 'rgba(212,168,67,0.25)',
  },
  dateBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.md,
    color: 'rgba(44,42,30,0.7)',
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(44,42,30,0.35)',
    paddingBottom: 1,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(44,42,30,0.08)',
    marginHorizontal: Spacing.md,
  },
  listeningSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '50%',
    backgroundColor: '#FBF0B2',
    borderTopWidth: 1,
    borderTopColor: 'rgba(212,168,67,0.4)',
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    zIndex: 50,
    shadowColor: 'rgba(44,42,30,0.18)',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 12,
  },
  transcriptBox: {
    width: '100%',
    minHeight: 64,
    backgroundColor: 'rgba(246,226,127,0.6)',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(212,168,67,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  transcriptText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.md,
    color: Colors.ink,
    textAlign: 'center',
    fontStyle: 'italic',
    lineHeight: FontSize.md * 1.6,
  },
  micCircle: {
    width: 80,
    height: 80,
    borderRadius: Radius.full,
    backgroundColor: '#EDD96A',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: 'rgba(44,42,30,0.22)',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 8,
  },
  micRow: {
    alignItems: 'center',
    gap: Spacing.md,
  },
  fallbackBtn: {
    backgroundColor: 'rgba(44,42,30,0.08)',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    borderRadius: Radius.full,
  },
  fallbackBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.sm,
    color: Colors.ink,
  },
  tapHint: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.inkMuted,
  },
  errorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    backgroundColor: 'rgba(192,57,43,0.08)',
    gap: Spacing.sm,
  },
  errorText: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.error,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: 72 + Spacing.xl,
    flexGrow: 1,
  },
  placeholderLabel: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.lg,
    color: 'rgba(44,42,30,0.35)',
    marginBottom: 4,
    position: 'absolute',
    top: Spacing.md,
    left: Spacing.lg,
  },
  bodyInput: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.lg,
    color: Colors.ink,
    lineHeight: FontSize.lg * 1.75,
    minHeight: 300,
    textAlignVertical: 'top',
    borderWidth: 0,
    // @ts-ignore — web only
    outlineStyle: 'none' as any,
  },
  interimText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.lg,
    color: 'rgba(44,42,30,0.4)',
    fontStyle: 'italic',
  },
  suggestionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.md,
    backgroundColor: 'rgba(212,168,67,0.22)',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  suggestionText: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: FontSize.md,
    color: Colors.inkLight,
    fontStyle: 'italic',
  },
  suggestionChip: {
    backgroundColor: Colors.butterDark,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  suggestionChipText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.xs,
    color: Colors.ink,
  },
  cardDragOver: {
    borderWidth: 2,
    borderColor: Colors.accent,
    borderStyle: 'dashed',
  },
  dropOverlay: {
    position: 'absolute',
    inset: 0,
    zIndex: 100,
    backgroundColor: 'rgba(212,168,67,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropHint: {
    backgroundColor: Colors.butter,
    borderWidth: 2,
    borderColor: Colors.accent,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    shadowColor: 'rgba(0,0,0,0.12)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 6,
  },
  dropHintText: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.lg,
    color: Colors.ink,
  },
});
