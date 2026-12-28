import React from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { formatBytes } from '../utils/format';
import { COLORS, FONTS, RADIUS } from '../theme/tokens';
import { CategoryKey } from '../types/file';

export const HomeScreen: React.FC = () => {
  const {
    volumes,
    stats,
    scanning,
    trash,
    navigate,
    refreshAccessAndData,
  } = useApp();

  const categories: {
    key: CategoryKey;
    label: string;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    color: string;
    bg: string;
    count: number;
    size: number;
  }[] = [
    {
      key: 'videos',
      label: 'Videos',
      icon: 'video-outline',
      color: '#A855F7',
      bg: 'rgba(168,85,247,0.14)',
      count: stats.videos.length,
      size: stats.videosSize,
    },
    {
      key: 'images',
      label: 'Images',
      icon: 'image-outline',
      color: '#06B6D4',
      bg: 'rgba(6,182,212,0.14)',
      count: stats.images.length,
      size: stats.imagesSize,
    },
    {
      key: 'audios',
      label: 'Audio',
      icon: 'music-note-outline',
      color: '#EC4899',
      bg: 'rgba(236,72,153,0.14)',
      count: stats.audios.length,
      size: stats.audiosSize,
    },
    {
      key: 'documents',
      label: 'Documents',
      icon: 'file-document-outline',
      color: '#3B82F6',
      bg: 'rgba(59,130,246,0.14)',
      count: stats.documents.length,
      size: stats.documentsSize,
    },
    {
      key: 'archives',
      label: 'Archives',
      icon: 'folder-zip-outline',
      color: '#F59E0B',
      bg: 'rgba(245,158,11,0.14)',
      count: stats.archives.length,
      size: stats.archivesSize,
    },
    {
      key: 'apks',
      label: 'APKs',
      icon: 'android',
      color: '#22C55E',
      bg: 'rgba(34,197,94,0.14)',
      count: stats.apks.length,
      size: stats.apksSize,
    },
  ];

  const internalRoot = volumes[0]?.path;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={scanning}
          onRefresh={refreshAccessAndData}
          tintColor={COLORS.accent}
          colors={[COLORS.accent]}
        />
      }
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.brand}>VaultFiles</Text>
          <Text style={styles.tagline}>Storage & Media Manager</Text>
        </View>
        <TouchableOpacity
          onPress={() => {
            if (internalRoot) navigate({ name: 'browser', path: internalRoot, volumeName: 'Internal Storage' });
          }}
          style={styles.searchPill}
        >
          <MaterialCommunityIcons name="magnify" size={19} color={COLORS.accentLight} />
          <Text style={styles.searchPillText}>Browse</Text>
        </TouchableOpacity>
      </View>

      {/* Storage Volumes */}
      <Text style={styles.sectionTitle}>Storage</Text>
      {volumes.map((vol) => {
        const pct = vol.totalBytes > 0 ? Math.min(1, vol.usedBytes / vol.totalBytes) : 0;
        const pctText = `${Math.round(pct * 100)}%`;
        return (
          <TouchableOpacity
            key={vol.id}
            activeOpacity={0.82}
            onPress={() => navigate({ name: 'browser', path: vol.path, volumeName: vol.name })}
            style={styles.storageCard}
          >
            <View style={styles.storageHeader}>
              <View style={styles.storageIconWrap}>
                <MaterialCommunityIcons
                  name={vol.isRemovable ? 'sd' : 'cellphone'}
                  size={22}
                  color={COLORS.accentLight}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.storageName}>{vol.name}</Text>
                <Text style={styles.storageSub}>
                  {formatBytes(vol.usedBytes)} used of {formatBytes(vol.totalBytes)}
                </Text>
              </View>
              <View style={styles.pctBadge}>
                <Text style={styles.pctText}>{pctText}</Text>
              </View>
            </View>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${Math.max(4, pct * 100)}%` }]} />
            </View>
            <View style={styles.storageFooter}>
              <Text style={styles.freeText}>{formatBytes(vol.freeBytes)} free</Text>
              <View style={styles.openRow}>
                <Text style={styles.openText}>Open</Text>
                <MaterialCommunityIcons name="chevron-right" size={16} color={COLORS.accentLight} />
              </View>
            </View>
          </TouchableOpacity>
        );
      })}

      {/* Categories Grid */}
      <View style={styles.catHeader}>
        <Text style={styles.sectionTitle}>Categories</Text>
        {scanning && <ActivityIndicator size="small" color={COLORS.accentLight} />}
      </View>
      <View style={styles.catGrid}>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat.key}
            activeOpacity={0.82}
            onPress={() => navigate({ name: 'category', category: cat.key })}
            style={styles.catCard}
          >
            <View style={[styles.catIconBox, { backgroundColor: cat.bg }]}>
              <MaterialCommunityIcons name={cat.icon} size={22} color={cat.color} />
            </View>
            <Text style={styles.catLabel}>{cat.label}</Text>
            <Text style={styles.catStats}>
              {cat.count} files • {formatBytes(cat.size)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Utilities */}
      <Text style={styles.sectionTitle}>Utilities</Text>
      <TouchableOpacity
        activeOpacity={0.82}
        onPress={() => navigate({ name: 'recycleBin' })}
        style={styles.utilityCard}
      >
        <View style={[styles.utilityIcon, { backgroundColor: COLORS.dangerSoft }]}>
          <MaterialCommunityIcons name="trash-can-outline" size={22} color={COLORS.danger} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.utilityTitle}>Recycle Bin</Text>
          <Text style={styles.utilitySub}>
            {trash.length === 0
              ? 'Empty'
              : `${trash.length} item${trash.length === 1 ? '' : 's'} recoverable`}
          </Text>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={20} color={COLORS.textMuted} />
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 18, paddingBottom: 38 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  brand: {
    fontFamily: FONTS.bold,
    fontSize: 24,
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
  },
  tagline: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchPillText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    color: COLORS.accentLight,
  },
  sectionTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
    marginBottom: 10,
    marginTop: 8,
  },
  storageCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 12,
  },
  storageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  storageIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storageName: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  storageSub: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  pctBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accentSoft,
  },
  pctText: {
    fontFamily: FONTS.monoMedium,
    fontSize: 12,
    color: COLORS.accentLight,
  },
  barTrack: {
    height: 7,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 14,
  },
  barFill: {
    height: '100%',
    backgroundColor: COLORS.accent,
    borderRadius: 4,
  },
  storageFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  freeText: {
    fontFamily: FONTS.mono,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  openRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  openText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.accentLight,
  },
  catHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  catCard: {
    width: '48.3%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  catIconBox: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  catLabel: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  catStats: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  utilityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  utilityIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  utilityTitle: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  utilitySub: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
