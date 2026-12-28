import React from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BottomSheet } from './BottomSheet';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, RADIUS } from '../theme/tokens';
import { IconSize, SortBy } from '../types/file';

interface Props {
  visible: boolean;
  onClose: () => void;
}

const SORT_OPTIONS: { key: SortBy; label: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }[] = [
  { key: 'name', label: 'Name', icon: 'sort-alphabetical-ascending' },
  { key: 'date', label: 'Date', icon: 'calendar-clock' },
  { key: 'size', label: 'Size', icon: 'harddisk' },
  { key: 'type', label: 'Type', icon: 'file-outline' },
];

const SIZE_OPTIONS: { key: IconSize; label: string }[] = [
  { key: 'small', label: 'Small' },
  { key: 'medium', label: 'Medium' },
  { key: 'large', label: 'Large' },
];

export const ViewSettingsSheet: React.FC<Props> = ({ visible, onClose }) => {
  const {
    viewMode,
    setViewMode,
    iconSize,
    setIconSize,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    showHidden,
    setShowHidden,
  } = useApp();

  return (
    <BottomSheet visible={visible} onClose={onClose} title="View & Sort Settings">
      <Text style={styles.sectionLabel}>Layout</Text>
      <View style={styles.segmentRow}>
        <TouchableOpacity
          onPress={() => setViewMode('list')}
          style={[styles.segmentBtn, viewMode === 'list' && styles.segmentActive]}
        >
          <MaterialCommunityIcons
            name="view-list"
            size={18}
            color={viewMode === 'list' ? '#FFFFFF' : COLORS.textSecondary}
          />
          <Text style={[styles.segmentText, viewMode === 'list' && styles.segmentTextActive]}>
            List
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setViewMode('grid')}
          style={[styles.segmentBtn, viewMode === 'grid' && styles.segmentActive]}
        >
          <MaterialCommunityIcons
            name="view-grid"
            size={18}
            color={viewMode === 'grid' ? '#FFFFFF' : COLORS.textSecondary}
          />
          <Text style={[styles.segmentText, viewMode === 'grid' && styles.segmentTextActive]}>
            Grid
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionLabel}>Icon Size</Text>
      <View style={styles.segmentRow}>
        {SIZE_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.key}
            onPress={() => setIconSize(opt.key)}
            style={[styles.segmentBtn, iconSize === opt.key && styles.segmentActive]}
          >
            <Text style={[styles.segmentText, iconSize === opt.key && styles.segmentTextActive]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.sortHeader}>
        <Text style={styles.sectionLabel}>Sort By</Text>
        <TouchableOpacity
          onPress={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
          style={styles.orderBtn}
        >
          <MaterialCommunityIcons
            name={sortOrder === 'asc' ? 'arrow-up' : 'arrow-down'}
            size={14}
            color={COLORS.accentLight}
          />
          <Text style={styles.orderText}>{sortOrder === 'asc' ? 'Asc' : 'Desc'}</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.chipRow}>
        {SORT_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.key}
            onPress={() => setSortBy(opt.key)}
            style={[styles.chip, sortBy === opt.key && styles.chipActive]}
          >
            <MaterialCommunityIcons
              name={opt.icon}
              size={15}
              color={sortBy === opt.key ? COLORS.accentLight : COLORS.textSecondary}
            />
            <Text style={[styles.chipText, sortBy === opt.key && styles.chipTextActive]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.switchRow}>
        <View>
          <Text style={styles.switchTitle}>Show hidden files</Text>
          <Text style={styles.switchSub}>Display dotfiles and system folders</Text>
        </View>
        <Switch
          value={showHidden}
          onValueChange={setShowHidden}
          trackColor={{ false: COLORS.border, true: COLORS.accent }}
          thumbColor="#FFFFFF"
        />
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  sectionLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginTop: 12,
    marginBottom: 8,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segmentActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  segmentText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  sortHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accentSoft,
    marginTop: 4,
  },
  orderText: {
    fontFamily: FONTS.monoMedium,
    fontSize: 11,
    color: COLORS.accentLight,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accent,
  },
  chipText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.accentLight,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  switchTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  switchSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
