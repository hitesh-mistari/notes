import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Pressable,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Image, Video, Mic, FileText, X } from 'lucide-react-native';
import { Colors, Spacing, Radius, FontFamily, FontSize } from '../constants/theme';
import { Attachment } from '../types/journal';
import { generateId } from '../utils/id';

interface Props {
  visible: boolean;
  onClose: () => void;
  onAdd: (attachment: Attachment) => void;
}

export default function AttachmentModal({ visible, onClose, onAdd }: Props) {
  async function handlePhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      onAdd({
        id: generateId(),
        type: 'photo',
        uri: result.assets[0].uri,
        name: result.assets[0].fileName || 'photo.jpg',
      });
    }
    onClose();
  }

  async function handleVideo() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      onAdd({
        id: generateId(),
        type: 'video',
        uri: result.assets[0].uri,
        name: result.assets[0].fileName || 'video.mp4',
        duration: result.assets[0].duration ?? undefined,
      });
    }
    onClose();
  }

  async function handleAudio() {
    const result = await DocumentPicker.getDocumentAsync({ type: 'audio/*' });
    if (!result.canceled && result.assets[0]) {
      onAdd({
        id: generateId(),
        type: 'audio',
        uri: result.assets[0].uri,
        name: result.assets[0].name,
      });
    }
    onClose();
  }

  async function handleFile() {
    const result = await DocumentPicker.getDocumentAsync({ type: '*/*' });
    if (!result.canceled && result.assets[0]) {
      onAdd({
        id: generateId(),
        type: 'file',
        uri: result.assets[0].uri,
        name: result.assets[0].name,
      });
    }
    onClose();
  }

  const options = [
    { label: 'Photo', icon: <Image size={22} color={Colors.inkLight} strokeWidth={1.8} />, action: handlePhoto },
    { label: 'Video', icon: <Video size={22} color={Colors.inkLight} strokeWidth={1.8} />, action: handleVideo },
    { label: 'Audio', icon: <Mic size={22} color={Colors.inkLight} strokeWidth={1.8} />, action: handleAudio },
    { label: 'File', icon: <FileText size={22} color={Colors.inkLight} strokeWidth={1.8} />, action: handleFile },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Add Attachment</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <X size={18} color={Colors.inkLight} strokeWidth={2} />
            </TouchableOpacity>
          </View>

          {/* Option rows */}
          {options.map((opt, i) => (
            <React.Fragment key={opt.label}>
              {i > 0 && <View style={styles.divider} />}
              <TouchableOpacity style={styles.row} onPress={opt.action} activeOpacity={0.7}>
                <View style={styles.iconWrap}>{opt.icon}</View>
                <Text style={styles.rowLabel}>{opt.label}</Text>
              </TouchableOpacity>
            </React.Fragment>
          ))}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: 220,
    backgroundColor: '#FFF8C5',
    borderRadius: Radius.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    shadowColor: 'rgba(44,42,30,0.28)',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  title: {
    flex: 1,
    fontFamily: FontFamily.bold,
    fontSize: FontSize.md + 1,
    color: Colors.ink,
  },
  closeBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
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
    paddingVertical: Spacing.sm + 4,
    gap: Spacing.md,
  },
  iconWrap: {
    width: 26,
    alignItems: 'center',
  },
  rowLabel: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.md,
    color: Colors.ink,
  },
});
