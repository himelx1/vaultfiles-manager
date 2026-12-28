import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Audio, AVPlaybackStatus } from 'expo-av';
import Slider from '@react-native-community/slider';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { FileItem } from '../types/file';
import { formatDuration, toFileUri } from '../utils/format';
import { COLORS, FONTS, RADIUS } from '../theme/tokens';

interface Props {
  item: FileItem;
  playlist: FileItem[];
}

export const AudioPlayerScreen: React.FC<Props> = ({ item, playlist }) => {
  const { goBack } = useApp();
  const list = playlist.length > 0 ? playlist : [item];
  const initialIndex = Math.max(0, list.findIndex((i) => i.path === item.path));
  const [index, setIndex] = useState(initialIndex);
  const current = list[index] || item;

  const soundRef = useRef<Audio.Sound | null>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(1);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (soundRef.current) {
        await soundRef.current.unloadAsync().catch(() => {});
        soundRef.current = null;
      }
      const { sound } = await Audio.Sound.createAsync(
        { uri: toFileUri(current.path) },
        { shouldPlay: true },
        (status: AVPlaybackStatus) => {
          if (!mounted || !status.isLoaded) return;
          setPlaying(status.isPlaying);
          setPosition(status.positionMillis);
          setDuration(status.durationMillis || 1);
          if (status.didJustFinish && index < list.length - 1) {
            setIndex((i) => i + 1);
          }
        }
      );
      soundRef.current = sound;
    })();
    return () => {
      mounted = false;
      soundRef.current?.unloadAsync().catch(() => {});
    };
  }, [current.path]);

  const togglePlay = async () => {
    if (!soundRef.current) return;
    if (playing) await soundRef.current.pauseAsync();
    else await soundRef.current.playAsync();
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={goBack} style={styles.iconBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Audio Player</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.artWrap}>
        <View style={styles.artCircle}>
          <MaterialCommunityIcons name="music" size={76} color={COLORS.accentLight} />
        </View>
        <Text style={styles.trackName} numberOfLines={2}>{current.name}</Text>
        <Text style={styles.trackSub}>
          Track {index + 1} of {list.length}
        </Text>
      </View>

      <View style={styles.controls}>
        <Slider
          value={position}
          minimumValue={0}
          maximumValue={duration}
          minimumTrackTintColor={COLORS.accent}
          maximumTrackTintColor={COLORS.border}
          thumbTintColor={COLORS.accentLight}
          onSlidingComplete={(val) => soundRef.current?.setPositionAsync(val)}
        />
        <View style={styles.timeRow}>
          <Text style={styles.timeText}>{formatDuration(position)}</Text>
          <Text style={styles.timeText}>{formatDuration(duration)}</Text>
        </View>

        <View style={styles.btnRow}>
          <TouchableOpacity
            disabled={index <= 0}
            onPress={() => setIndex((i) => Math.max(0, i - 1))}
            style={[styles.skipBtn, index <= 0 && { opacity: 0.35 }]}
          >
            <MaterialCommunityIcons name="skip-previous" size={32} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={togglePlay} style={styles.playBtn}>
            <MaterialCommunityIcons name={playing ? 'pause' : 'play'} size={36} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            disabled={index >= list.length - 1}
            onPress={() => setIndex((i) => Math.min(list.length - 1, i + 1))}
            style={[styles.skipBtn, index >= list.length - 1 && { opacity: 0.35 }]}
          >
            <MaterialCommunityIcons name="skip-next" size={32} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  topTitle: { fontFamily: FONTS.bold, fontSize: 16, color: COLORS.textPrimary },
  artWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  artCircle: {
    width: 196,
    height: 196,
    borderRadius: 98,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  trackName: {
    fontFamily: FONTS.bold,
    fontSize: 18,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  trackSub: {
    fontFamily: FONTS.mono,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 8,
  },
  controls: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 38,
  },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between' },
  timeText: { fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textSecondary },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 28,
    marginTop: 18,
  },
  skipBtn: { padding: 10 },
  playBtn: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
