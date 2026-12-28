import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS } from '../theme/tokens';

interface Props {
  visible: boolean;
  count: number;
  label?: string;
  forcePermanent?: boolean;
  onCancel: () => void;
  onConfirm: (sendToRecycleBin: boolean) => void;
}

export const ConfirmDeleteModal: React.FC<Props> = ({
  visible,
  count,
  label,
  forcePermanent = false,
  onCancel,
  onConfirm,
}) => {
  const [useRecycleBin, setUseRecycleBin] = useState(true);

  useEffect(() => {
    if (visible) setUseRecycleBin(!forcePermanent);
  }, [visible, forcePermanent]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} />
        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <MaterialCommunityIcons
              name={useRecycleBin ? 'trash-can-outline' : 'delete-forever-outline'}
              size={26}
              color={useRecycleBin ? COLORS.accent : COLORS.danger}
            />
          </View>
          <Text style={styles.title}>
            {count === 1 ? `Delete "${label || 'item'}"?` : `Delete ${count} items?`}
          </Text>
          <Text style={styles.desc}>
            {useRecycleBin
              ? 'Files will be moved to the Recycle Bin so you can restore them later.'
              : 'These files will be permanently erased from storage and cannot be recovered.'}
          </Text>

          {!forcePermanent && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setUseRecycleBin((v) => !v)}
              style={styles.checkRow}
            >
              <View style={[styles.checkbox, useRecycleBin && styles.checkboxChecked]}>
                {useRecycleBin && (
                  <MaterialCommunityIcons name="check" size={15} color="#FFFFFF" />
                )}
              </View>
              <Text style={styles.checkLabel}>Move to Recycle Bin</Text>
            </TouchableOpacity>
          )}

          <View style={styles.actions}>
            <TouchableOpacity onPress={onCancel} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onConfirm(useRecycleBin)}
              style={[
                styles.confirmBtn,
                { backgroundColor: useRecycleBin ? COLORS.accent : COLORS.danger },
              ]}
            >
              <Text style={styles.confirmText}>
                {useRecycleBin ? 'Move to Bin' : 'Delete Forever'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 17,
    color: COLORS.textPrimary,
  },
  desc: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    marginTop: 6,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: COLORS.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  checkboxChecked: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  checkLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  cancelText: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  confirmText: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    color: '#FFFFFF',
  },
});
