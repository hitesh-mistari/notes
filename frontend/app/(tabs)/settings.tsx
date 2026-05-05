import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Switch,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import {
  AlarmClock,
  Smile,
  Lock,
  Download,
  Info,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react-native';
import { Colors, Spacing, Radius, FontFamily, FontSize } from '../../constants/theme';
import { loadSettings, saveSettings, loadEntries } from '../../storage/journalStorage';
import { AppSettings } from '../../types/journal';

// --- Row components ---

function DividerLine() {
  return <View style={styles.divider} />;
}

function ToggleRow({
  icon,
  label,
  value,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.iconWrap}>{icon}</View>
      <Text style={styles.rowLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: '#D0CCAA', true: '#5C8A6A' }}
        thumbColor={Colors.white}
        style={styles.toggle}
      />
    </View>
  );
}

function ValueRow({
  icon,
  label,
  value,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string;
  onPress?: () => void;
}) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={onPress ? 0.7 : 1}>
      <View style={styles.iconWrap}>{icon}</View>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.rowRight}>
        {value ? <Text style={styles.rowValue}>{value}</Text> : null}
        <ChevronRight size={18} color={Colors.inkMuted} strokeWidth={2} />
      </View>
    </TouchableOpacity>
  );
}

// --- Screen ---

export default function SettingsScreen() {
  const [settings, setSettings] = useState<AppSettings>({
    dailyReminder: false,
    moodTracker: false,
    passcodeLock: false,
  });

  useEffect(() => {
    loadSettings().then(setSettings);
  }, []);

  async function updateSetting(key: keyof AppSettings, value: boolean) {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    await saveSettings(updated);
  }

  async function handleExport() {
    const entries = await loadEntries();
    const json = JSON.stringify(entries, null, 2);

    if (Platform.OS === 'web') {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'journal_backup.json';
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    const path = `${(FileSystem as any).documentDirectory}journal_backup.json`;
    await FileSystem.writeAsStringAsync(path, json);
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(path, { mimeType: 'application/json', dialogTitle: 'Export Journal' });
    } else {
      Alert.alert('Exported', `Saved to: ${path}`);
    }
  }

  const iconColor = Colors.inkLight;
  const iconSize = 20;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} activeOpacity={0.7}>
            <ChevronLeft size={22} color={Colors.inkLight} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={styles.title}>Settings</Text>
        </View>

        {/* Main card */}
        <View style={styles.card}>

          <ValueRow
            icon={<AlarmClock size={iconSize} color={iconColor} strokeWidth={1.8} />}
            label="Daily Reminder"
            value={settings.dailyReminder ? '9:00 PM' : undefined}
            onPress={() => updateSetting('dailyReminder', !settings.dailyReminder)}
          />

          <DividerLine />

          <ToggleRow
            icon={<Smile size={iconSize} color={iconColor} strokeWidth={1.8} />}
            label="Mood Tracker"
            value={settings.moodTracker}
            onChange={(v) => updateSetting('moodTracker', v)}
          />

          <DividerLine />

          <ToggleRow
            icon={<Lock size={iconSize} color={iconColor} strokeWidth={1.8} />}
            label="Passcode Lock"
            value={settings.passcodeLock}
            onChange={(v) => updateSetting('passcodeLock', v)}
          />

          <DividerLine />

          <ValueRow
            icon={<Download size={iconSize} color={iconColor} strokeWidth={1.8} />}
            label="Backup & Export"
            onPress={handleExport}
          />

          <DividerLine />

          <ValueRow
            icon={<Info size={iconSize} color={iconColor} strokeWidth={1.8} />}
            label="About"
            onPress={() => Alert.alert('My Journal', 'Version 1.0.0')}
          />

        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F6E27F',
  },
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.lg,
    marginBottom: Spacing.lg,
    gap: Spacing.xs,
  },
  backBtn: {
    padding: 4,
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xl,
    color: Colors.ink,
  },
  card: {
    backgroundColor: '#FFF8C5',
    borderRadius: Radius.lg,
    overflow: 'hidden',
    shadowColor: 'rgba(44,42,30,0.15)',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 4,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(44,42,30,0.08)',
    marginHorizontal: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md + 2,
    gap: Spacing.md,
  },
  iconWrap: {
    width: 24,
    alignItems: 'center',
  },
  rowLabel: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: FontSize.md + 1,
    color: Colors.ink,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  rowValue: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.inkMuted,
  },
  toggle: {
    transform: [{ scaleX: 0.9 }, { scaleY: 0.9 }],
  },
});
