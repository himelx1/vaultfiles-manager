import React, { useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { formatBytes, formatDate } from '../utils/format';
import { FileIcon } from '../components/FileIcon';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { COLORS, FONTS, RADIUS } from '../theme/tokens';

export const RecycleBinScreen: React.FC = () => {
  const { trash, goBack, restoreFromTrash, purgeTrash } = useApp();
  const [confirmEmpty, setConfirmEmpty] = useState(false);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={goBack} style={styles.iconBtn}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Recycle Bin</Text>
          <Text style={styles.sub}>{trash.length} items</Text>
        </View>
        {trash.length > 0 && (
          <TouchableOpacity onPress={() => setConfirmEmpty(true)} style={styles.emptyBtn}>
            <Text style={styles.emptyBtnText}>Empty</Text>
          </TouchableOpacity>
        )}
      </View>

      {trash.length === 0 ? (
        <View style={styles.center}>
          <MaterialCommunityIcons name="trash-can-outline" size={54} color={COLORS.textMuted} />
          <Text style={styles.emptyText}>Recycle Bin is empty</Text>
        </View>
      ) : (
        <FlatList
          data={trash}
          keyExtractor={(t) => t.id}
          contentContainerStyle={{ padding: 12, paddingBottom: 30 }}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <FileIcon name={item.name} path={item.trashPath} isDirectory={item.isDirectory} size={42} />
              <View style={styles.body}>
                <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.meta}>
                  {item.isDirectory ? 'Folder' : formatBytes(item.size)} • {formatDate(item.deletedAt)}
                </Text>
              </View>
              <TouchableOpacity onPress={() => restoreFromTrash([item])} style={styles.restoreBtn}>
                <MaterialCommunityIcons name="restore" size={20} color={COLORS.success} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => purgeTrash([item])} style={styles.delBtn}>
                <MaterialCommunityIcons name="delete-forever-outline" size={20} color={COLORS.danger} />
              </TouchableOpacity>
            </View>
          )}
        />
      )}

      <ConfirmDeleteModal
        visible={confirmEmpty}
        count={trash.length}
        forcePermanent
        onCancel={() => setConfirmEmpty(false)}
        onConfirm={async () => {
          setConfirmEmpty(false);
          await purgeTrash(trash);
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
  emptyBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.dangerSoft,
    marginRight: 6,
  },
  emptyBtnText: { fontFamily: FONTS.semiBold, fontSize: 12, color: COLORS.danger },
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
  restoreBtn: { padding: 8, marginRight: 2 },
  delBtn: { padding: 8 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyText: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.textMuted },
});
