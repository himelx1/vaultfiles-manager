import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AppScreen,
  CategoryStats,
  ClipboardState,
  FileItem,
  IconSize,
  SortBy,
  SortOrder,
  StorageVolume,
  TrashRecord,
  ViewMode,
} from '../types/file';
import { storageAPI } from '../utils/storage';

const TRASH_KEY = '@vaultfiles_trash_v1';
const PREFS_KEY = '@vaultfiles_prefs_v1';

interface AppContextValue {
  // Permission & volumes
  hasAccess: boolean;
  checkingAccess: boolean;
  requestAccess: () => Promise<void>;
  refreshAccessAndData: () => Promise<void>;
  volumes: StorageVolume[];
  stats: CategoryStats;
  scanning: boolean;

  // Navigation stack (guarantees exact back behavior)
  currentScreen: AppScreen;
  navigate: (screen: AppScreen) => void;
  goBack: () => boolean;
  canGoBack: boolean;

  // View preferences
  viewMode: ViewMode;
  setViewMode: (m: ViewMode) => void;
  iconSize: IconSize;
  setIconSize: (s: IconSize) => void;
  sortBy: SortBy;
  setSortBy: (s: SortBy) => void;
  sortOrder: SortOrder;
  setSortOrder: (o: SortOrder) => void;
  showHidden: boolean;
  setShowHidden: (v: boolean) => void;

  // Clipboard (Copy / Move / Paste)
  clipboard: ClipboardState | null;
  setClipboard: (c: ClipboardState | null) => void;

  // Recycle Bin
  trash: TrashRecord[];
  moveToTrash: (items: FileItem[]) => Promise<void>;
  deletePermanently: (items: FileItem[]) => Promise<void>;
  restoreFromTrash: (records: TrashRecord[]) => Promise<void>;
  purgeTrash: (records: TrashRecord[]) => Promise<void>;

  // Refresh signal for folder browser
  refreshToken: number;
  bumpRefresh: () => void;

  // Toast feedback
  toast: string | null;
  showToast: (msg: string) => void;
}

const EMPTY_STATS: CategoryStats = {
  videos: [], videosSize: 0,
  images: [], imagesSize: 0,
  audios: [], audiosSize: 0,
  documents: [], documentsSize: 0,
  archives: [], archivesSize: 0,
  apks: [], apksSize: 0,
};

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [hasAccess, setHasAccess] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [volumes, setVolumes] = useState<StorageVolume[]>([]);
  const [stats, setStats] = useState<CategoryStats>(EMPTY_STATS);
  const [scanning, setScanning] = useState(false);

  const [stack, setStack] = useState<AppScreen[]>([{ name: 'home' }]);

  const [viewMode, setViewModeState] = useState<ViewMode>('list');
  const [iconSize, setIconSizeState] = useState<IconSize>('medium');
  const [sortBy, setSortByState] = useState<SortBy>('name');
  const [sortOrder, setSortOrderState] = useState<SortOrder>('asc');
  const [showHidden, setShowHiddenState] = useState(false);

  const [clipboard, setClipboard] = useState<ClipboardState | null>(null);
  const [trash, setTrash] = useState<TrashRecord[]>([]);
  const [refreshToken, setRefreshToken] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2600);
  }, []);

  const bumpRefresh = useCallback(() => setRefreshToken((n) => n + 1), []);

  // Persist prefs
  const savePrefs = useCallback(async (patch: Record<string, unknown>) => {
    try {
      const raw = await AsyncStorage.getItem(PREFS_KEY);
      const curr = raw ? JSON.parse(raw) : {};
      await AsyncStorage.setItem(PREFS_KEY, JSON.stringify({ ...curr, ...patch }));
    } catch {}
  }, []);

  const setViewMode = (m: ViewMode) => { setViewModeState(m); savePrefs({ viewMode: m }); };
  const setIconSize = (s: IconSize) => { setIconSizeState(s); savePrefs({ iconSize: s }); };
  const setSortBy = (s: SortBy) => { setSortByState(s); savePrefs({ sortBy: s }); };
  const setSortOrder = (o: SortOrder) => { setSortOrderState(o); savePrefs({ sortOrder: o }); };
  const setShowHidden = (v: boolean) => { setShowHiddenState(v); savePrefs({ showHidden: v }); };

  const persistTrash = useCallback(async (records: TrashRecord[]) => {
    setTrash(records);
    try {
      await AsyncStorage.setItem(TRASH_KEY, JSON.stringify(records));
    } catch {}
  }, []);

  const refreshAccessAndData = useCallback(async () => {
    setCheckingAccess(true);
    try {
      const granted = await storageAPI.hasAllFilesAccess();
      setHasAccess(granted);
      if (granted) {
        const vols = await storageAPI.getStorageVolumes();
        setVolumes(vols);
        setScanning(true);
        const scanned = await storageAPI.scanCategories(vols.map((v) => v.path));
        setStats(scanned);
        setScanning(false);
      }
    } catch {
      setScanning(false);
    } finally {
      setCheckingAccess(false);
    }
  }, []);

  const requestAccess = useCallback(async () => {
    await storageAPI.openAllFilesAccessSettings();
  }, []);

  // Initial load
  useEffect(() => {
    (async () => {
      try {
        const rawPrefs = await AsyncStorage.getItem(PREFS_KEY);
        if (rawPrefs) {
          const p = JSON.parse(rawPrefs);
          if (p.viewMode) setViewModeState(p.viewMode);
          if (p.iconSize) setIconSizeState(p.iconSize);
          if (p.sortBy) setSortByState(p.sortBy);
          if (p.sortOrder) setSortOrderState(p.sortOrder);
          if (typeof p.showHidden === 'boolean') setShowHiddenState(p.showHidden);
        }
        const rawTrash = await AsyncStorage.getItem(TRASH_KEY);
        if (rawTrash) setTrash(JSON.parse(rawTrash));
      } catch {}
      await refreshAccessAndData();
    })();
  }, [refreshAccessAndData]);

  // Navigation stack methods
  const currentScreen = stack[stack.length - 1];
  const canGoBack = stack.length > 1;

  const navigate = useCallback((screen: AppScreen) => {
    setStack((prev) => [...prev, screen]);
  }, []);

  const goBack = useCallback((): boolean => {
    if (stack.length <= 1) return false;
    setStack((prev) => prev.slice(0, -1));
    return true;
  }, [stack.length]);

  // Recycle Bin actions
  const moveToTrash = useCallback(
    async (items: FileItem[]) => {
      const nextTrash = [...trash];
      let movedCount = 0;
      for (const item of items) {
        try {
          const trashDir = storageAPI.getTrashDirForPath(item.path, volumes);
          await storageAPI.createDirectory(trashDir);
          const trashPath = await storageAPI.moveItem(item.path, trashDir);
          nextTrash.unshift({
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            name: item.name,
            originalPath: item.path,
            trashPath,
            isDirectory: item.isDirectory,
            size: item.size,
            deletedAt: Date.now(),
          });
          movedCount++;
        } catch {}
      }
      await persistTrash(nextTrash);
      bumpRefresh();
      showToast(`Moved ${movedCount} item${movedCount === 1 ? '' : 's'} to Recycle Bin`);
      storageAPI.scanCategories(volumes.map((v) => v.path)).then(setStats).catch(() => {});
    },
    [trash, volumes, persistTrash, bumpRefresh, showToast]
  );

  const deletePermanently = useCallback(
    async (items: FileItem[]) => {
      let deletedCount = 0;
      for (const item of items) {
        try {
          await storageAPI.deleteItem(item.path);
          deletedCount++;
        } catch {}
      }
      bumpRefresh();
      showToast(`Permanently deleted ${deletedCount} item${deletedCount === 1 ? '' : 's'}`);
      storageAPI.scanCategories(volumes.map((v) => v.path)).then(setStats).catch(() => {});
    },
    [volumes, bumpRefresh, showToast]
  );

  const restoreFromTrash = useCallback(
    async (records: TrashRecord[]) => {
      const removeIds = new Set<string>();
      let restored = 0;
      for (const rec of records) {
        try {
          const parent = rec.originalPath.slice(0, rec.originalPath.lastIndexOf('/'));
          await storageAPI.createDirectory(parent);
          await storageAPI.moveItem(rec.trashPath, parent);
          removeIds.add(rec.id);
          restored++;
        } catch {}
      }
      await persistTrash(trash.filter((t) => !removeIds.has(t.id)));
      bumpRefresh();
      showToast(`Restored ${restored} item${restored === 1 ? '' : 's'}`);
      storageAPI.scanCategories(volumes.map((v) => v.path)).then(setStats).catch(() => {});
    },
    [trash, volumes, persistTrash, bumpRefresh, showToast]
  );

  const purgeTrash = useCallback(
    async (records: TrashRecord[]) => {
      const removeIds = new Set<string>();
      let purged = 0;
      for (const rec of records) {
        try {
          await storageAPI.deleteItem(rec.trashPath);
          removeIds.add(rec.id);
          purged++;
        } catch {}
      }
      await persistTrash(trash.filter((t) => !removeIds.has(t.id)));
      showToast(`Deleted ${purged} item${purged === 1 ? '' : 's'} forever`);
    },
    [trash, persistTrash, showToast]
  );

  return (
    <AppContext.Provider
      value={{
        hasAccess,
        checkingAccess,
        requestAccess,
        refreshAccessAndData,
        volumes,
        stats,
        scanning,
        currentScreen,
        navigate,
        goBack,
        canGoBack,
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
        clipboard,
        setClipboard,
        trash,
        moveToTrash,
        deletePermanently,
        restoreFromTrash,
        purgeTrash,
        refreshToken,
        bumpRefresh,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
