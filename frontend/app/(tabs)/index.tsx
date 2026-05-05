import React, { useCallback, useState, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  TextInput,
  Alert,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Plus, Search, X, Menu, MoreVertical } from 'lucide-react-native';
import { Colors, Spacing, Radius, FontFamily, FontSize } from '../../constants/theme';
import EntryCard from '../../components/EntryCard';
import MoodPicker from '../../components/MoodPicker';
import { useJournal } from '../../hooks/useJournal';
import { 
  loadPasscode, 
  verifyPasscode, 
  savePasscode, 
  upsertEntry, 
  deleteEntry 
} from '../../storage/journalStorage';
import { generateId } from '../../utils/id';
import { JournalEntry } from '../../types/journal';

export default function HomeScreen() {
  const router = useRouter();
  const { entries, loading, refresh } = useJournal();
  const [search, setSearch] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  
  const [moodEntry, setMoodEntry] = useState<JournalEntry | null>(null);
  const [showMoodModal, setShowMoodModal] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const filteredEntries = useMemo(() => {
    let filtered = entries;
    if (!showHidden) {
      filtered = filtered.filter(e => !e.isHidden);
    }
    
    if (!search.trim()) return filtered;
    const q = search.toLowerCase();
    return filtered.filter(e => 
      e.body.toLowerCase().includes(q) || 
      (e.title && e.title.toLowerCase().includes(q))
    );
  }, [entries, search, showHidden]);

  async function handleMoreOptions() {
    Alert.alert('Options', 'What would you like to do?', [
      {
        text: showHidden ? 'Hide Hidden Notes' : 'Show Hidden Notes',
        onPress: async () => {
          if (showHidden) {
            setShowHidden(false);
            return;
          }
          
          const passcode = await loadPasscode();
          if (!passcode) {
            Alert.alert('No Passcode Set', 'Please hide a note first or set a passcode in Settings to use this feature.');
          } else {
            Alert.prompt('Enter Passcode', 'Enter your passcode to show hidden notes', [
              { text: 'Cancel', style: 'cancel' },
              { 
                text: 'Verify', 
                onPress: async (val?: string) => {
                  const isValid = await verifyPasscode(val ?? '');
                  if (isValid) {
                    setShowHidden(true);
                  } else {
                    Alert.alert('Error', 'Invalid passcode');
                  }
                } 
              }
            ]);
          }
        }
      },
      { text: 'Cancel', style: 'cancel' }
    ]);
  }

  function handleLongPress(entry: JournalEntry) {
    Alert.alert('Note Options', 'Manage this entry', [
      {
        text: entry.isHidden ? 'Unhide' : 'Hide',
        onPress: async () => {
          const passcode = await loadPasscode();
          if (!passcode) {
            Alert.prompt('Set Passcode', 'Set a 4-digit passcode to hide notes', [
              { text: 'Cancel', style: 'cancel' },
              { 
                text: 'Set', 
                onPress: async (val?: string) => {
                  if (val && val.length >= 4) {
                    await savePasscode(val);
                    await toggleHidden(entry);
                  } else {
                    Alert.alert('Error', 'Passcode must be at least 4 digits');
                  }
                } 
              }
            ]);
          } else {
            await toggleHidden(entry);
          }
        }
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          Alert.alert('Delete?', 'Remove this entry permanently?', [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Delete', 
              style: 'destructive', 
              onPress: async () => {
                await deleteEntry(entry.id);
                refresh();
              } 
            }
          ]);
        }
      },
      { text: 'Cancel', style: 'cancel' }
    ]);
  }

  async function toggleHidden(entry: JournalEntry) {
    const updated = { ...entry, isHidden: !entry.isHidden };
    await upsertEntry(updated);
    refresh();
  }

  function openEntry(entry: JournalEntry) {
    router.push({ pathname: '/entry/[id]', params: { id: entry.id } });
  }

  function createNew() {
    const id = generateId();
    router.push({ pathname: '/entry/[id]', params: { id, isNew: '1' } });
  }

  async function handleMoodSelect(mood: string) {
    if (!moodEntry) return;
    const updated = { ...moodEntry, mood };
    await upsertEntry(updated);
    setShowMoodModal(false);
    setMoodEntry(null);
    refresh();
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: Colors.butter }]}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.butter} />
      
      <View style={styles.header}>
        {!isSearching ? (
          <View style={styles.headerTop}>
            <View style={styles.headerLeft}>
              <TouchableOpacity hitSlop={12} style={styles.iconBtn}>
                <Menu size={24} color={Colors.ink} strokeWidth={2.2} />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>My Journal</Text>
            </View>
            <View style={styles.headerRight}>
              <TouchableOpacity 
                style={styles.iconBtn} 
                onPress={() => setIsSearching(true)}
                hitSlop={12}
              >
                <Search size={22} color={Colors.ink} strokeWidth={2.2} />
              </TouchableOpacity>
              <TouchableOpacity hitSlop={12} style={styles.iconBtn} onPress={handleMoreOptions}>
                <MoreVertical size={22} color={Colors.ink} strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.searchBarWrap}>
            <Search size={20} color={Colors.inkMuted} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search your notes..."
              placeholderTextColor="rgba(44,42,30,0.4)"
              value={search}
              onChangeText={setSearch}
              autoFocus
              selectionColor={Colors.accent}
            />
            <TouchableOpacity 
              onPress={() => {
                setIsSearching(false);
                setSearch('');
              }}
              style={styles.closeSearchBtn}
            >
              <X size={18} color={Colors.inkMuted} strokeWidth={2.5} />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={Colors.accent} size="large" />
        </View>
      ) : filteredEntries.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>{search ? '🔍' : '📓'}</Text>
          <Text style={styles.emptyTitle}>
            {search ? 'No results found' : 'Nothing here yet'}
          </Text>
          <Text style={styles.emptyText}>
            {search 
              ? `We couldn't find any entries matching "${search}"`
              : 'Tap the + button to write your first entry'}
          </Text>
          {search ? (
            <TouchableOpacity 
              style={styles.clearBtn} 
              onPress={() => setSearch('')}
            >
              <Text style={styles.clearBtnText}>Clear Search</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : (
        <FlatList
          data={filteredEntries}
          keyExtractor={(e) => e.id}
          renderItem={({ item, index }) => (
            <EntryCard 
              entry={item} 
              onPress={() => openEntry(item)} 
              onLongPress={() => handleLongPress(item)}
              onMoodPress={() => {
                setMoodEntry(item);
                setShowMoodModal(true);
              }}
              pinned={index === 0 && !search} 
            />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      <TouchableOpacity style={styles.fab} onPress={createNew} activeOpacity={0.85}>
        <Plus size={28} color={Colors.ink} strokeWidth={2.5} />
      </TouchableOpacity>

      <MoodPicker 
        visible={showMoodModal}
        currentMood={moodEntry?.mood}
        onClose={() => setShowMoodModal(false)}
        onSelect={handleMoodSelect}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.butterLight,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 48,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  iconBtn: {
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xl,
    color: Colors.ink,
    letterSpacing: 0.5,
    marginLeft: 4,
  },
  searchBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(212,168,67,0.22)',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    height: 50,
  },
  searchIcon: {
    marginRight: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: FontSize.md,
    color: Colors.ink,
    paddingVertical: 8,
  },
  closeSearchBtn: {
    padding: 4,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxl,
    paddingBottom: 100,
  },
  emptyIcon: {
    fontSize: 56,
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xl,
    color: Colors.ink,
    marginBottom: Spacing.sm,
  },
  emptyText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.md,
    color: Colors.inkMuted,
    textAlign: 'center',
    lineHeight: FontSize.md * 1.6,
  },
  clearBtn: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    paddingVertical: 10,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(44,42,30,0.08)',
  },
  clearBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.sm,
    color: Colors.ink,
  },
  list: {
    paddingTop: Spacing.xs,
    paddingBottom: 120,
    paddingHorizontal: Spacing.xs,
  },
  fab: {
    position: 'absolute',
    bottom: 40,
    right: Spacing.lg,
    width: 56,
    height: 56,
    borderRadius: Radius.full,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: 'rgba(44,42,30,0.2)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 8,
  },
});
