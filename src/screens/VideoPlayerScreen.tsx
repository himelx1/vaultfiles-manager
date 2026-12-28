import React, { useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import Slider from '@react-native-community/slider';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { FileItem } from '../types/file';
import { formatDuration, toFileUri } from '../utils/format';
import { COLORS, FONTS } from '../theme/tokens';

export const VideoPlayerScreen: React.FC<{ item: FileItem }> = ({ item }) => {
  const { goBack } = useApp();
  const ref = useRef<Video | null>(null);
  const [playing, setPlaying] = useState(true);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(1);

  const onStatus = (status: AVPlaybackStatus) => {
    if (!status.isLoaded) return;
    setPlaying(status.isPlaying);
    setPosition(status.positionMillis);
    setDuration(status.durationMillis || 1);
  };

  const togglePlay = async () => {
    if (!ref.current) return;
    if (playing) await ref.current.pauseAsync();
    else await ref.current.playAsync();
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={goBack} style={styles.iconBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>{item.name}</Text>
      </View>

      <View style={styles.videoWrap}>
        <Video
          ref={ref}
          source={{ uri: toFileUri(item.path) }}
          style={StyleSheet.absoluteFill}
          resizeMode={ResizeMode.CONTAIN}
          shouldPlay
          onPlaybackStatusUpdate={onStatus}
        />
      </View>

      <View style={styles.controls}>
        <Slider
          value={position}
          minimumValue={0}
          maximumValue={duration}
          minimumTrackTintColor={COLORS.accent}
          maximumTrackTintColor="#334155"
          thumbTintColor={COLORS.accentLight}
          onSlidingComplete={(val) => ref.current?.setPositionAsync(val)}
        />
        <View style={styles.timeRow}>
          <Text style={styles.timeText}>{formatDuration(position)}</Text>
          <Text style={styles.timeText}>{formatDuration(duration)}</Text>
        </View>
        <View style={styles.btnRow}>
          <TouchableOpacity onPress={() => ref.current?.setPositionAsync(Math.max(0, position - 10000))} style={styles.seekBtn}>
            <MaterialCommunityIcons name="rewind-10" size={28} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={togglePlay} style={styles.playBtn}>
            <MaterialCommunityIcons name={playing ? 'pause' : 'play'} size={34} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => ref.current?.setPositionAsync(Math.min(duration, position + 10000))} style={styles.seekBtn}>
            <MaterialCommunityIcons name="fast-forward-10" size={28} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 12,
    backgroundColor: 'rgba(11,14,20,0.9)',
  },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontFamily: FONTS.semiBold, fontSize: 15, color: '#FFFFFF', marginLeft: 4 },
  videoWrap: { flex: 1, backgroundColor: '#000000' },
  controls: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
    backgroundColor: COLORS.surface,
  },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  timeText: { fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textSecondary },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 28,
    marginTop: 12,
  },
  seekBtn: { padding: 8 },
  playBtn: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
