import React, { useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import { useApp } from '../context/AppContext';
import { FileItem } from '../types/file';
import { formatBytes, toFileUri } from '../utils/format';
import { COLORS, FONTS } from '../theme/tokens';

const { width, height } = Dimensions.get('window');

interface Props {
  item: FileItem;
  gallery: FileItem[];
}

export const ImageViewerScreen: React.FC<Props> = ({ item, gallery }) => {
  const { goBack } = useApp();
  const list = gallery.length > 0 ? gallery : [item];
  const initialIndex = Math.max(0, list.findIndex((i) => i.path === item.path));
  const [currentIdx, setCurrentIdx] = useState(initialIndex);
  const current = list[currentIdx] || item;

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={goBack} style={styles.iconBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={{ flex: 1, paddingHorizontal: 6 }}>
          <Text style={styles.title} numberOfLines={1}>{current.name}</Text>
          <Text style={styles.sub}>
            {currentIdx + 1}/{list.length} • {formatBytes(current.size)}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => Sharing.shareAsync(toFileUri(current.path)).catch(() => {})}
          style={styles.iconBtn}
        >
          <MaterialCommunityIcons name="share-variant-outline" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={list}
        horizontal
        pagingEnabled
        initialScrollIndex={initialIndex}
        getItemLayout={(_, idx) => ({ length: width, offset: width * idx, index: idx })}
        keyExtractor={(i) => i.path}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / width);
          setCurrentIdx(idx);
        }}
        renderItem={({ item: img }) => (
          <View style={styles.slide}>
            <Image
              source={{ uri: toFileUri(img.path) }}
              style={styles.image}
              resizeMode="contain"
            />
          </View>
        )}
      />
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
    backgroundColor: 'rgba(11,14,20,0.88)',
  },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: FONTS.semiBold, fontSize: 15, color: '#FFFFFF' },
  sub: { fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textSecondary },
  slide: { width, height: height - 90, justifyContent: 'center', alignItems: 'center' },
  image: { width: '100%', height: '100%' },
});
