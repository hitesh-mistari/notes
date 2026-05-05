import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, Spacing, Radius, FontFamily, FontSize } from '../constants/theme';

import { 
  HandDrawnSmile, 
  HandDrawnFrown, 
  HandDrawnNeutral, 
  HandDrawnExcited, 
  HandDrawnCalm 
} from './HandDrawnIcons';

interface MoodPickerProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (mood: string) => void;
  currentMood?: string;
}

const moods = [
  { label: 'Happy', icon: HandDrawnSmile, value: 'happy', color: '#1A1810' },
  { label: 'Sad', icon: HandDrawnFrown, value: 'sad', color: '#1A1810' },
  { label: 'Thoughtful', icon: HandDrawnNeutral, value: 'thoughtful', color: '#1A1810' },
  { label: 'Excited', icon: HandDrawnExcited, value: 'excited', color: '#1A1810' },
  { label: 'Calm', icon: HandDrawnCalm, value: 'calm', color: '#1A1810' },
];

export default function MoodPicker({ visible, onClose, onSelect, currentMood }: MoodPickerProps) {
  if (!visible) return null;

  return (
    <View style={styles.moodOverlay}>
      <TouchableOpacity style={styles.moodBackdrop} onPress={onClose} activeOpacity={1} />
      <View style={styles.moodContainer}>
        <Text style={styles.moodTitle}>How are you feeling?</Text>
        <View style={styles.moodList}>
          {moods.map((m) => (
            <TouchableOpacity 
              key={m.value} 
              style={[styles.moodItem, currentMood === m.value && styles.moodItemActive]}
              onPress={() => onSelect(m.value)}
            >
              <m.icon size={42} color={m.color} strokeWidth={1.2} />
              <Text style={styles.moodLabel}>{m.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  moodOverlay: {
    position: 'absolute',
    inset: 0,
    zIndex: 1000,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodBackdrop: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(44,42,30,0.45)',
  },
  moodContainer: {
    width: '85%',
    backgroundColor: '#FFF8C5',
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  moodTitle: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.lg,
    color: Colors.ink,
    marginBottom: Spacing.xl,
  },
  moodList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.lg,
  },
  moodItem: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 80,
    height: 100,
    borderRadius: Radius.lg,
    backgroundColor: 'rgba(44,42,30,0.05)',
  },
  moodItemActive: {
    backgroundColor: 'rgba(212,168,67,0.15)',
    borderWidth: 2,
    borderColor: 'rgba(212,168,67,0.4)',
  },
  moodEmojiLarge: {
    fontSize: 42,
    marginBottom: 4,
  },
  moodLabel: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.ink,
  },
});
