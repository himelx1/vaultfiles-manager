import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import { useApp } from '../context/AppContext';
import { FileItem } from '../types/file';
import {
  AUDIO_EXTS,
  formatBytes,
  formatDate,
  getExtension,
  IMAGE_EXTS,
  sortItems,
  toFileUri,
  VIDEO_EXTS,
} from '../utils/format';
import { storageAPI } from '../utils/storage';
import { FileIcon } from '../components/FileIcon';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { InputModal } from '../components/InputModal';
import { FileOptionsSheet } from '../components/FileOptionsSheet';
import { ViewSettingsSheet } from '../components/ViewSettingsSheet';
import { COLORS, FONTS, RADIUS } from '../theme/tokens';

interface Props {
  initialPath: string;
  volumeName?: string;
}

export const BrowserScreen: React.FC<Props> = ({ initialPath, volumeName }) => {
  const {
    goBack,
    navigate,
    viewMode,
    iconSize,
    sortBy,
    sortOrder,
    showHidden,
    clipboard,
    setClipboard,
    moveToTrash,
    deletePermanently,
    refreshToken,
    bumpRefresh,
    showToast,
  } = useApp();

  // Internal folder stack ensures Back button steps back through every visited folder
  const [folderHistory, setFolderHistory] = useState<string[]>([initialPath]);
  const currentPath = folderHistory[folderHistory.length - 1];

  const [items, setItems] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const selectionMode = selectedPaths.size > 0;

  const [showViewSheet, setShowViewSheet] = useState(false);
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [optionItem, setOptionItem] = useState<FileItem | null>(null);
  const [renameItem, setRenameItem] = useState<FileItem | null>(null);
  const [deleteTargets, setDeleteTargets] = useState<FileItem[] | null>(null);

  const loadFolder = useCallback(async () => {
    setLoading(true);
    try {
      const list = await storageAPI.listDirectory(currentPath, showHidden);
      setItems(list);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [currentPath, showHidden]);

  useEffect(() => {
    loadFolder();
  }, [loadFolder, refreshToken]);

  const handleBack = useCallback((): boolean => {
    if (showViewSheet) { setShowViewSheet(false); return true; }
    if (optionItem) { setOptionItem(null); return true; }
    if (selectionMode) { setSelectedPaths(new Set()); return true; }
    if (searchOpen) { setSearchOpen(false); setSearchQuery(''); return true; }
    if (folderHistory.length > 1) {
      setFolderHistory((prev) => prev.slice(0, -1));
      return true;
    }
    return goBack();
  }, [showViewSheet, optionItem, selectionMode, searchOpen, folderHistory.length, goBack]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', handleBack);
    return () => sub.remove();
  }, [handleBack]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q ? items.filter((i) => i.name.toLowerCase().includes(q)) : items;
    return sortItems(filtered, sortBy, sortOrder);
  }, [items, searchQuery, sortBy, sortOrder]);

  const openItem = (item: FileItem) => {
    if (selectionMode) {
      toggleSelect(item.path);
      return;
    }
    if (item.isDirectory) {
      setFolderHistory((prev) => [...prev, item.path]);
      return;
    }
    const ext = getExtension(item.name);
    if (IMAGE_EXTS.has(ext)) {
      const gallery = visibleItems.filter((f) => !f.isDirectory && IMAGE_EXTS.has(getExtension(f.name)));
      navigate({ name: 'imageViewer', item, gallery });
      return;
    }
    if (VIDEO_EXTS.has(ext)) {
      navigate({ name: 'videoPlayer', item });
      return;
    }
    if (AUDIO_EXTS.has(ext)) {
      const playlist = visibleItems.filter((f) => !f.isDirectory && AUDIO_EXTS.has(getExtension(f.name)));
      navigate({ name: 'audioPlayer', item, playlist });
      return;
    }
    Sharing.isAvailableAsync().then((ok) => {
      if (ok) Sharing.shareAsync(toFileUri(item.path)).catch(() => {});
      else showToast(`Selected: ${item.name}`);
    });
  };

  const toggleSelect = (path: string) => {
    setSelectedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedPaths.size === visibleItems.length && visibleItems.length > 0) {
      setSelectedPaths(new Set());
    } else {
      setSelectedPaths(new Set(visibleItems.map((i) => i.path)));
    }
  };

  const selectedItems = useMemo(
    () => visibleItems.filter((i) => selectedPaths.has(i.path)),
    [visibleItems, selectedPaths]
  );

  const handlePaste = async () => {
    if (!clipboard) return;
    let count = 0;
    for (const item of clipboard.items) {
      try {
        if (clipboard.mode === 'copy') {
          await storageAPI.copyItem(item.path, currentPath);
        } else {
          await storageAPI.moveItem(item.path, currentPath);
        }
        count++;
      } catch {}
    }
    setClipboard(null);
    bumpRefresh();
    showToast(`${clipboard.mode === 'copy' ? 'Copied' : 'Moved'} ${count} item${count === 1 ? '' : 's'}`);
  };

  const handleCreateFolder = async (name: string) => {
    setShowNewFolder(false);
    try {
      await storageAPI.createDirectory(`${currentPath}/${name}`);
      bumpRefresh();
      showToast(`Created "${name}"`);
    } catch {
      showToast('Could not create folder');
    }
  };

  const handleRename = async (newName: string) => {
    if (!renameItem) return;
    const target = renameItem;
    setRenameItem(null);
    try {
      await storageAPI.renameItem(target.path, newName);
      bumpRefresh();
      showToast('Renamed successfully');
    } catch {
      showToast('Rename failed');
    }
  };

  const handleDeleteConfirm = async (useRecycleBin: boolean) => {
    if (!deleteTargets) return;
    const targets = deleteTargets;
    setDeleteTargets(null);
    setSelectedPaths(new Set());
    if (useRecycleBin) await moveToTrash(targets);
    else await deletePermanently(targets);
  };

  const iconPx = iconSize === 'small' ? 36 : iconSize === 'large' ? 54 : 44;
  const gridCols = iconSize === 'small' ? 4 : iconSize === 'large' ? 2 : 3;

  const breadcrumbs = useMemo(() => {
    const rel = currentPath.startsWith(initialPath)
      ? currentPath.slice(initialPath.length)
      : '';
    const parts = rel.split('/').filter(Boolean);
    const crumbs: { label: string; path: string }[] = [
      { label: volumeName || 'Storage', path: initialPath },
    ];
    let acc = initialPath;
    for (const part of parts) {
      acc += `/${part}`;
      crumbs.push({ label: part, path: acc });
    }
    return crumbs;
  }, [currentPath, initialPath, volumeName]);

  const renderItem = ({ item }: { item: FileItem }) => {
    const isSelected = selectedPaths.has(item.path);
    if (viewMode === 'grid') {
      return (
        <TouchableOpacity
          activeOpacity={0.78}
          onPress={() => openItem(item)}
          onLongPress={() => toggleSelect(item.path)}
          style={[
            styles.gridCard,
            { width: `${100 / gridCols - 2}%` },
            isSelected && styles.itemSelected,
          ]}
        >
          <View style={styles.gridIconWrap}>
            <FileIcon name={item.name} path={item.path} isDirectory={item.isDirectory} size={iconPx} />
            {isSelected && (
              <View style={styles.checkOverlay}>
                <MaterialCommunityIcons name="check-circle" size={20} color={COLORS.accent} />
              </View>
            )}
          </View>
          <Text style={styles.gridName} numberOfLines={2}>{item.name}</Text>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        activeOpacity={0.78}
        onPress={() => openItem(item)}
        onLongPress={() => toggleSelect(item.path)}
        style={[styles.listRow, isSelected && styles.itemSelected]}
      >
        <FileIcon name={item.name} path={item.path} isDirectory={item.isDirectory} size={iconPx} />
        <View style={styles.listBody}>
          <Text style={styles.listName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.listMeta}>
            {item.isDirectory ? `${item.childCount} items` : formatBytes(item.size)} • {formatDate(item.modifiedAt)}
          </Text>
        </View>
        {selectionMode ? (
          <MaterialCommunityIcons
            name={isSelected ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'}
            size={22}
            color={isSelected ? COLORS.accent : COLORS.textMuted}
          />
        ) : (
          <TouchableOpacity onPress={() => setOptionItem(item)} style={styles.moreBtn}>
            <MaterialCommunityIcons name="dots-vertical" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.iconBtn}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>

        {selectionMode ? (
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle}>{selectedPaths.size} selected</Text>
          </View>
        ) : searchOpen ? (
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search in folder..."
            placeholderTextColor={COLORS.textMuted}
            autoFocus
            style={styles.searchInput}
          />
        ) : (
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {breadcrumbs[breadcrumbs.length - 1]?.label || 'Files'}
            </Text>
            <Text style={styles.headerCount}>{visibleItems.length} items</Text>
          </View>
        )}

        <View style={styles.headerActions}>
          {selectionMode ? (
            <TouchableOpacity onPress={toggleSelectAll} style={styles.iconBtn}>
              <MaterialCommunityIcons
                name={selectedPaths.size === visibleItems.length ? 'select-off' : 'select-all'}
                size={22}
                color={COLORS.accentLight}
              />
            </TouchableOpacity>
          ) : (
            <>
              <TouchableOpacity onPress={() => setSearchOpen((v) => !v)} style={styles.iconBtn}>
                <MaterialCommunityIcons name="magnify" size={21} color={COLORS.textPrimary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowNewFolder(true)} style={styles.iconBtn}>
                <MaterialCommunityIcons name="folder-plus-outline" size={21} color={COLORS.textPrimary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowViewSheet(true)} style={styles.iconBtn}>
                <MaterialCommunityIcons name="tune-variant" size={21} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>

      {/* Breadcrumbs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.breadBar} contentContainerStyle={{ alignItems: 'center', paddingHorizontal: 14 }}>
        {breadcrumbs.map((crumb, idx) => (
          <React.Fragment key={crumb.path}>
            {idx > 0 && (
              <MaterialCommunityIcons name="chevron-right" size={16} color={COLORS.textMuted} />
            )}
            <TouchableOpacity
              onPress={() => setFolderHistory((prev) => [...prev, crumb.path])}
              style={styles.crumbBtn}
            >
              <Text style={[styles.crumbText, idx === breadcrumbs.length - 1 && styles.crumbActive]}>
                {crumb.label}
              </Text>
            </TouchableOpacity>
          </React.Fragment>
        ))}
      </ScrollView>

      {/* File List / Grid */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.accent} />
        </View>
      ) : visibleItems.length === 0 ? (
        <View style={styles.center}>
          <MaterialCommunityIcons name="folder-open-outline" size={50} color={COLORS.textMuted} />
          <Text style={styles.emptyText}>No files here</Text>
        </View>
      ) : (
        <FlatList
          key={`${viewMode}_${gridCols}`}
          data={visibleItems}
          keyExtractor={(i) => i.path}
          numColumns={viewMode === 'grid' ? gridCols : 1}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={viewMode === 'grid' ? { justifyContent: 'flex-start', gap: 8 } : undefined}
        />
      )}

      {/* Selection Action Bar */}
      {selectionMode && (
        <View style={styles.bottomActionBar}>
          <TouchableOpacity
            onPress={() => {
              setClipboard({ mode: 'copy', items: selectedItems });
              setSelectedPaths(new Set());
              showToast(`Copied ${selectedItems.length} to clipboard`);
            }}
            style={styles.actionItem}
          >
            <MaterialCommunityIcons name="content-copy" size={20} color={COLORS.textPrimary} />
            <Text style={styles.actionLabel}>Copy</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              setClipboard({ mode: 'move', items: selectedItems });
              setSelectedPaths(new Set());
              showToast(`Ready to move ${selectedItems.length} item(s)`);
            }}
            style={styles.actionItem}
          >
            <MaterialCommunityIcons name="folder-move-outline" size={20} color={COLORS.textPrimary} />
            <Text style={styles.actionLabel}>Move</Text>
          </TouchableOpacity>
          {selectedItems.length === 1 && (
            <TouchableOpacity
              onPress={() => setRenameItem(selectedItems[0])}
              style={styles.actionItem}
            >
              <MaterialCommunityIcons name="rename-box" size={20} color={COLORS.textPrimary} />
              <Text style={styles.actionLabel}>Rename</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => setDeleteTargets(selectedItems)}
            style={styles.actionItem}
          >
            <MaterialCommunityIcons name="trash-can-outline" size={20} color={COLORS.danger} />
            <Text style={[styles.actionLabel, { color: COLORS.danger }]}>Delete</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Floating Paste Bar */}
      {clipboard && !selectionMode && (
        <View style={styles.pasteBar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.pasteTitle}>
              {clipboard.mode === 'copy' ? 'Copy' : 'Move'} {clipboard.items.length} item{clipboard.items.length === 1 ? '' : 's'}
            </Text>
            <Text style={styles.pasteSub}>Open destination folder and tap Paste</Text>
          </View>
          <TouchableOpacity onPress={() => setClipboard(null)} style={styles.pasteCancel}>
            <Text style={styles.pasteCancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handlePaste} style={styles.pasteBtn}>
            <Text style={styles.pasteBtnText}>Paste</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Modals & Sheets */}
      <ViewSettingsSheet visible={showViewSheet} onClose={() => setShowViewSheet(false)} />
      <FileOptionsSheet
        item={optionItem}
        onClose={() => setOptionItem(null)}
        onCopy={(it) => { setClipboard({ mode: 'copy', items: [it] }); showToast('Ready to paste'); }}
        onMove={(it) => { setClipboard({ mode: 'move', items: [it] }); showToast('Navigate & tap Paste'); }}
        onRename={(it) => setRenameItem(it)}
        onDelete={(it) => setDeleteTargets([it])}
        onShare={(it) => Sharing.shareAsync(toFileUri(it.path)).catch(() => {})}
      />
      <InputModal
        visible={showNewFolder}
        title="New Folder"
        placeholder="Folder name"
        confirmLabel="Create"
        onCancel={() => setShowNewFolder(false)}
        onSubmit={handleCreateFolder}
      />
      <InputModal
        visible={!!renameItem}
        title="Rename"
        placeholder="New name"
        initialValue={renameItem?.name || ''}
        confirmLabel="Save"
        onCancel={() => setRenameItem(null)}
        onSubmit={handleRename}
      />
      <ConfirmDeleteModal
        visible={!!deleteTargets}
        count={deleteTargets?.length || 0}
        label={deleteTargets?.[0]?.name}
        onCancel={() => setDeleteTargets(null)}
        onConfirm={handleDeleteConfirm}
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
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: { flex: 1, paddingHorizontal: 6 },
  headerTitle: { fontFamily: FONTS.bold, fontSize: 16, color: COLORS.textPrimary },
  headerCount: { fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textSecondary },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginHorizontal: 6,
  },
  breadBar: {
    maxHeight: 40,
    backgroundColor: COLORS.bg,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  crumbBtn: { paddingHorizontal: 6, paddingVertical: 8 },
  crumbText: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.textSecondary },
  crumbActive: { fontFamily: FONTS.semiBold, color: COLORS.accentLight },
  listContent: { padding: 12, paddingBottom: 96 },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: RADIUS.md,
    marginBottom: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  itemSelected: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accent,
  },
  listBody: { flex: 1, marginLeft: 12 },
  listName: { fontFamily: FONTS.semiBold, fontSize: 14, color: COLORS.textPrimary },
  listMeta: { fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  moreBtn: { padding: 6 },
  gridCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 10,
    marginBottom: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  gridIconWrap: { position: 'relative', marginBottom: 8 },
  checkOverlay: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: COLORS.bg,
    borderRadius: 10,
  },
  gridName: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyText: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.textMuted },
  bottomActionBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceAlt,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 10,
    paddingHorizontal: 12,
    justifyContent: 'space-around',
  },
  actionItem: { alignItems: 'center', gap: 3, paddingHorizontal: 12 },
  actionLabel: { fontFamily: FONTS.semiBold, fontSize: 11, color: COLORS.textPrimary },
  pasteBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surfaceAlt,
    borderTopWidth: 1,
    borderColor: COLORS.accent,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pasteTitle: { fontFamily: FONTS.bold, fontSize: 13, color: COLORS.textPrimary },
  pasteSub: { fontFamily: FONTS.regular, fontSize: 11, color: COLORS.textSecondary },
  pasteCancel: { paddingHorizontal: 12, paddingVertical: 8 },
  pasteCancelText: { fontFamily: FONTS.semiBold, fontSize: 13, color: COLORS.textSecondary },
  pasteBtn: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  pasteBtnText: { fontFamily: FONTS.bold, fontSize: 13, color: '#FFFFFF' },
});
