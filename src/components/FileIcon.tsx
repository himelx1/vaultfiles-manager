import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { getExtension, IMAGE_EXTS, toFileUri, VIDEO_EXTS } from '../utils/format';
import { getFileIconMeta } from '../utils/fileIcons';

const videoThumbCache = new Map<string, string>();

interface Props {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
}

export const FileIcon: React.FC<Props> = ({ name, path, isDirectory, size }) => {
  const ext = getExtension(name);
  const isImage = !isDirectory && IMAGE_EXTS.has(ext);
  const isVideo = !isDirectory && VIDEO_EXTS.has(ext);
  const meta = getFileIconMeta(name, isDirectory);

  const [thumbUri, setThumbUri] = useState<string | null>(
    isImage ? toFileUri(path) : isVideo ? videoThumbCache.get(path) || null : null
  );

  useEffect(() => {
    let active = true;
    if (isImage) {
      setThumbUri(toFileUri(path));
      return;
    }
    if (isVideo) {
      const cached = videoThumbCache.get(path);
      if (cached) {
        setThumbUri(cached);
        return;
      }
      VideoThumbnails.getThumbnailAsync(toFileUri(path), { time: 1000, quality: 0.45 })
        .then(({ uri }) => {
          videoThumbCache.set(path, uri);
          if (active) setThumbUri(uri);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [path, isImage, isVideo]);

  const radius = Math.max(8, Math.round(size * 0.22));

  if ((isImage || isVideo) && thumbUri) {
    return (
      <View style={{ width: size, height: size, borderRadius: radius, overflow: 'hidden', backgroundColor: '#1A2230' }}>
        <Image source={{ uri: thumbUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        {isVideo && (
          <View style={styles.videoBadge}>
            <MaterialCommunityIcons name="play" size={Math.max(12, Math.round(size * 0.34))} color="#FFFFFF" />
          </View>
        )}
      </View>
    );
  }

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: meta.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <MaterialCommunityIcons name={meta.name} size={Math.round(size * 0.56)} color={meta.color} />
    </View>
  );
};

const styles = StyleSheet.create({
  videoBadge: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.34)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
