import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Pin, Lock, Smile } from 'lucide-react-native';
import { 
  HandDrawnSmile, 
  HandDrawnFrown, 
  HandDrawnNeutral, 
  HandDrawnExcited, 
  HandDrawnCalm 
} from './HandDrawnIcons';
import { Colors, Spacing, Radius, FontFamily, FontSize } from '../constants/theme';
import { JournalEntry } from '../types/journal';
import PageCurl from './PageCurl';

interface Props {
  entry: JournalEntry;
  onPress: () => void;
  onLongPress?: () => void;
  onMoodPress?: () => void;
  pinned?: boolean;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export default function EntryCard({ entry, onPress, onLongPress, onMoodPress, pinned = false }: Props) {
  const preview = entry.body.trim().slice(0, 140) || 'No content yet...';
  const hasMore = entry.body.trim().length > 140;

  // Map mood strings to hand-drawn sketch icons
  const MoodIcon = (() => {
    switch (entry.mood) {
      case 'happy': return HandDrawnSmile;
      case 'sad': return HandDrawnFrown;
      case 'thoughtful': return HandDrawnNeutral;
      case 'excited': return HandDrawnExcited;
      case 'calm': return HandDrawnCalm;
      default: return null;
    }
  })();

  return (
    <TouchableOpacity 
      style={styles.card} 
      onPress={onPress} 
      onLongPress={onLongPress}
      activeOpacity={0.8}
    >
      {/* Header row: date + optional pin */}
      <View style={styles.headerRow}>
        <Text style={styles.date}>{formatDate(entry.updatedAt)}</Text>
        <View style={styles.headerRight}>
          {(entry as any).isHidden && <Lock size={14} color={Colors.inkMuted} style={{ marginRight: 8 }} />}
          {pinned && <Pin size={16} color={Colors.inkMuted} fill={Colors.inkMuted} style={{ marginRight: 8 }} />}
          
          <TouchableOpacity 
            onPress={(e) => {
              e.stopPropagation();
              onMoodPress?.();
            }}
            hitSlop={12}
          >
            {MoodIcon ? (
              <MoodIcon size={20} color={Colors.ink} strokeWidth={1.5} />
            ) : (
              <HandDrawnSmile size={20} color={Colors.inkMuted} strokeWidth={1.2} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Body preview */}
      <Text style={styles.preview} numberOfLines={4}>
        {preview}{hasMore ? '...' : ''}
      </Text>

      <View style={styles.footer}>
        <Text style={styles.time}>{formatTime(entry.updatedAt)}</Text>
      </View>
      <PageCurl size={42} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.butter,
    borderRadius: Radius.lg,
    borderBottomRightRadius: 0,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.xl,
    borderWidth: 1,
    borderColor: 'rgba(212,168,67,0.12)',
    // @ts-ignore
    boxShadow: '0 12px 30px rgba(26,24,16,0.18), 0 6px 12px rgba(26,24,16,0.08)',
    elevation: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs + 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  date: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.inkLight,
    letterSpacing: 0.2,
  },
  preview: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.lg,
    color: Colors.ink,
    lineHeight: FontSize.lg * 1.6,
    marginBottom: Spacing.sm + 4,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 32, // Clear the PageCurl
  },
  time: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.inkMuted,
  },
  moodEmoji: {
    fontSize: 18,
  },
});
