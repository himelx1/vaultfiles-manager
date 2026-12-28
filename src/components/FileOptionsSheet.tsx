import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BottomSheet } from './BottomSheet';
import { FileItem } from '../types/file';
import { formatBytes, formatDate } from '../utils/format';
import { COLORS, FONTS, RADIUS } from '../theme/tokens';

interface Props {
  item: FileItem | null;
  onClose: () => void;
  onCopy: (item: FileItem) => void;
  onMove: (item: FileItem) => void;
  onRename: (item: FileItem) => void;
  onDelete: (item: FileItem) => void;
  onShare: (item: FileItem) => void;
}

export const FileOptionsSheet: React.FC<Props> = ({
  item,
  onClose,
  onCopy,
  onMove,
  onRename,
  onDelete,
  onShare,
}) => {
  if (!item) return null;

  const actions: {
    label: string;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    color: string;
    onPress: () => void;
    hidden?: boolean;
  }[] = [
    { label: 'Copy', icon: 'content-copy', color: COLORS.textPrimary, onPress: () => { onClose(); onCopy(item); } },
    { label: 'Move', icon: 'folder-move-outline', color: COLORS.textPrimary, onPress: () => { onClose(); onMove(item); } },
    { label: 'Rename', icon: 'rename-box', color: COLORS.textPrimary, onPress: () => { onClose(); onRename(item); } },
    { label: 'Share', icon: 'share-variant-outline', color: COLORS.textPrimary, onPress: () => { onClose(); onShare(item); }, hidden: item.isDirectory },
    { label: 'Delete', icon: 'trash-can-outline', color: COLORS.danger, onPress: () => { onClose(); onDelete(item); } },
  ];

  const meta = item.isDirectory
    ? `${item.childCount} items • ${formatDate(item.modifiedAt)}`
    : `${formatBytes(item.size)} • ${formatDate(item.modifiedAt)}`;

  return (
    <BottomSheet visible={!!item} onClose={onClose} title={item.name} subtitle={meta}>
      <View style={styles.list}>
        {actions
          .filter((a) => !a.hidden)
          .map((action) => (
            <TouchableOpacity
              key={action.label}
              onPress={action.onPress}
              style={styles.row}
            >
              <View style={styles.iconBox}>
                <MaterialCommunityIcons name={action.icon} size={20} color={action.color} />
              </View>
              <Text style={[styles.label, { color: action.color }]}>{action.label}</Text>
            </TouchableOpacity>
          ))}
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  list: { gap: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderRadius: RADIUS.md,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  label: {
    fontFamily: FONTS.semiBold,
    fontSize: 15,
  },
});
