import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { Audio } from 'expo-av';
import { Video as ExpoVideo, ResizeMode } from 'expo-av';
import { Play, Pause, FileText, X, Image as ImageIcon } from 'lucide-react-native';
import { Colors, Spacing, Radius, FontFamily, FontSize } from '../constants/theme';
import { Attachment } from '../types/journal';

interface Props {
  attachments: Attachment[];
  onRemove?: (id: string) => void;
}

const THUMB = 110;

function formatDuration(ms?: number): string {
  if (!ms) return '';
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function AudioThumb({ attachment, onRemove }: { attachment: Attachment; onRemove?: () => void }) {
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState<Audio.Sound | null>(null);

  async function toggle() {
    if (playing && sound) {
      await sound.pauseAsync();
      setPlaying(false);
    } else {
      const { sound: s } = await Audio.Sound.createAsync({ uri: attachment.uri });
      setSound(s);
      await s.playAsync();
      setPlaying(true);
      s.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) setPlaying(false);
      });
    }
  }

  return (
    <View style={styles.thumb}>
      {/* Dark background with waveform look */}
      <View style={[styles.thumbInner, styles.audioBg]}>
        <TouchableOpacity onPress={toggle} activeOpacity={0.8}>
          {playing
            ? <Pause size={20} color={Colors.white} strokeWidth={2} />
            : <Play size={20} color={Colors.white} strokeWidth={2} />}
        </TouchableOpacity>
        {/* Mini waveform bars */}
        <View style={styles.waveRow}>
          {[6, 10, 14, 10, 16, 8, 12, 10, 14, 6, 10, 8].map((h, i) => (
            <View key={i} style={[styles.wavebar, { height: h }]} />
          ))}
        </View>
        {attachment.duration ? (
          <Text style={styles.duration}>{formatDuration(attachment.duration)}</Text>
        ) : null}
      </View>
      {onRemove && <RemoveBtn onPress={onRemove} />}
    </View>
  );
}

function RemoveBtn({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.removeBtn} onPress={onPress} hitSlop={4}>
      <X size={11} color={Colors.white} strokeWidth={2.5} />
    </TouchableOpacity>
  );
}

export default function AttachmentStrip({ attachments, onRemove }: Props) {
  if (attachments.length === 0) return null;

  // Group into rows of 3
  const rows: Attachment[][] = [];
  for (let i = 0; i < attachments.length; i += 3) {
    rows.push(attachments.slice(i, i + 3));
  }

  return (
    <View style={styles.container}>
      {rows.map((row, ri) => (
        <View key={ri} style={styles.row}>
          {row.map((att) => {
            if (att.type === 'photo') {
              return (
                <View key={att.id} style={styles.thumb}>
                  <View style={styles.thumbInner}>
                    <Image source={{ uri: att.uri }} style={styles.thumbImg} resizeMode="cover" />
                    <View style={styles.typeChip}>
                      <ImageIcon size={10} color={Colors.white} strokeWidth={2} />
                    </View>
                  </View>
                  {onRemove && <RemoveBtn onPress={() => onRemove(att.id)} />}
                </View>
              );
            }

            if (att.type === 'video') {
              return (
                <View key={att.id} style={styles.thumb}>
                  <View style={styles.thumbInner}>
                    <ExpoVideo
                      source={{ uri: att.uri }}
                      style={styles.thumbImg}
                      resizeMode={ResizeMode.COVER}
                      useNativeControls={false}
                    />
                    {/* Play overlay */}
                    <View style={styles.videoOverlay}>
                      <View style={styles.playCircle}>
                        <Play size={14} color={Colors.white} strokeWidth={2} />
                      </View>
                    </View>
                    {att.duration ? (
                      <View style={styles.durationBadge}>
                        <Text style={styles.durationText}>{formatDuration(att.duration)}</Text>
                      </View>
                    ) : null}
                  </View>
                  {onRemove && <RemoveBtn onPress={() => onRemove(att.id)} />}
                </View>
              );
            }

            if (att.type === 'audio') {
              return (
                <AudioThumb
                  key={att.id}
                  attachment={att}
                  onRemove={onRemove ? () => onRemove(att.id) : undefined}
                />
              );
            }

            // file
            return (
              <View key={att.id} style={styles.thumb}>
                <View style={[styles.thumbInner, styles.fileBg]}>
                  <FileText size={26} color={Colors.accent} strokeWidth={1.5} />
                  <Text style={styles.fileName} numberOfLines={2}>{att.name}</Text>
                </View>
                {onRemove && <RemoveBtn onPress={() => onRemove(att.id)} />}
              </View>
            );
          })}
          {/* Fill empty slots in last row */}
          {row.length < 3 && Array.from({ length: 3 - row.length }).map((_, i) => (
            <View key={`empty-${i}`} style={styles.thumbEmpty} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: Radius.md,
    overflow: 'visible',
  },
  thumbEmpty: {
    width: THUMB,
    height: THUMB,
  },
  thumbInner: {
    width: THUMB,
    height: THUMB,
    borderRadius: Radius.md,
    overflow: 'hidden',
    backgroundColor: Colors.butterLight,
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  typeChip: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: Radius.full,
    padding: 3,
  },
  videoOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.18)',
  },
  playCircle: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  durationText: {
    fontFamily: FontFamily.regular,
    fontSize: 10,
    color: Colors.white,
  },
  audioBg: {
    backgroundColor: '#2C2A1E',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.sm,
  },
  waveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  wavebar: {
    width: 3,
    backgroundColor: 'rgba(255,255,255,0.55)',
    borderRadius: 2,
  },
  duration: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
  },
  fileBg: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    padding: Spacing.sm,
  },
  fileName: {
    fontFamily: FontFamily.regular,
    fontSize: 10,
    color: Colors.inkLight,
    textAlign: 'center',
  },
  removeBtn: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 20,
    height: 20,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(44,42,30,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
});
