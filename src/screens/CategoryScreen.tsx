import React, { useMemo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import { useApp } from '../context/AppContext';
import { CategoryKey, FileItem } from '../types/file';
import { formatBytes, formatDate, sortItems, toFileUri } from '../utils/format';
import { FileIcon } from '../components/FileIcon';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { COLORS, FONTS, RADIUS } from '../theme/tokens';

const TITLES: Record<CategoryKey, string> = {
  videos: 'Videos',
  images: 'Images',
  audios: 'Audio',
  documents: 'Documents',
  archives: 'Archives',
  apks: 'APKs',
};

export const CategoryScreen: React.FC<{ category: CategoryKey }> = ({ category }) => {
  const { stats, goBack, navigate, sortBy, sortOrder, moveToTrash, deletePermanently } = useApp();
  const [query, setQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<FileItem | null>(null);

  const rawItems = stats[category] || [];
  const totalBytes =
    category === 'videos' ? stats.videosSize
    : category === 'images' ? stats.imagesSize
    : category === 'audios' ? stats.audiosSize
    : category === 'documents' ? stats.documentsSize
    : category === 'archives' ? stats.archivesSize
    : stats.apksSize;

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q ? rawItems.filter((i) => i.name.toLowerCase().includes(q)) : rawItems;
    return sortItems(filtered, sortBy, sortOrder);
  }, [rawItems, query, sortBy, sortOrder]);

  const openFile = (item: FileItem) => {
    if (category === 'images') navigate({ name: 'imageViewer', item, gallery: list });
    else if (category === 'videos') navigate({ name: 'videoPlayer', item });
    else if (category === 'audios') navigate({ name: 'audioPlayer', item, playlist: list });
    else Sharing.shareAsync(toFileUri(item.path)).catch(() => {});
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={goBack} style={styles.iconBtn}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{TITLES[category]}</Text>
          <Text style={styles.sub}>
            {rawItems.length} files • {formatBytes(totalBytes)}
          </Text>
        </View>
      </View>

      <View style={styles.searchWrap}>
        <MaterialCommunityIcons name="magnify" size={18} color={COLORS.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={`Search ${TITLES[category].toLowerCase()}...`}
          placeholderTextColor={COLORS.textMuted}
          style={styles.searchInput}
        />
      </View>

      {list.length === 0 ? (
        <View style={styles.center}>
          <MaterialCommunityIcons name="file-search-outline" size={48} color={COLORS.textMuted} />
          <Text style={styles.emptyText}>No files found</Text>
        </View>
      ) : (
        <FlatList
          data={list}
          keyExtractor={(i) => i.path}
          contentContainerStyle={{ padding: 12, paddingBottom: 32 }}
          renderItem={({ item }) => (
            <TouchableOpacity activeOpacity={0.8} onPress={() => openFile(item)} style={styles.row}>
              <FileIcon name={item.name} path={item.path} isDirectory={false} size={44} />
              <View style={styles.body}>
                <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.meta}>
                  {formatBytes(item.size)} • {formatDate(item.modifiedAt)}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setDeleteTarget(item)} style={styles.delBtn}>
                <MaterialCommunityIcons name="trash-can-outline" size={19} color={COLORS.textMuted} />
              </TouchableOpacity>
            </TouchableOpacity>
          )}
        />
      )}

      <ConfirmDeleteModal
        visible={!!deleteTarget}
        count={1}
        label={deleteTarget?.name}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async (useBin) => {
          if (!deleteTarget) return;
          const t = deleteTarget;
          setDeleteTarget(null);
          if (useBin) await moveToTrash([t]);
          else await deletePermanently([t]);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: FONTS.bold, fontSize: 17, color: COLORS.textPrimary },
  sub: { fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textSecondary },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: 12,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.textPrimary,
    paddingVertical: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: 10,
    borderRadius: RADIUS.md,
    marginBottom: 8,
  },
  body: { flex: 1, marginLeft: 12 },
  name: { fontFamily: FONTS.semiBold, fontSize: 14, color: COLORS.textPrimary },
  meta: { fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  delBtn: { padding: 8 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyText: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.textMuted },
});
