import { Alert, Linking, NativeModules, Platform } from "react-native";
import { CategoryStats, FileItem, StorageVolume } from "../types/file";

const { StorageBridge } = NativeModules;

export const TRASH_FOLDER_NAME = ".VaultTrash";

export const storageAPI = {
  async hasAllFilesAccess(): Promise<boolean> {
    if (Platform.OS !== "android") return false;
    if (!StorageBridge) return false;
    try {
      return Boolean(await StorageBridge.hasAllFilesAccess());
    } catch {
      return false;
    }
  },

  async openAllFilesAccessSettings(): Promise<boolean> {
    if (Platform.OS !== "android") return false;
    if (StorageBridge && typeof StorageBridge.openAllFilesAccessSettings === "function") {
      try {
        await StorageBridge.openAllFilesAccessSettings();
        return true;
      } catch (e: any) {
        try {
          await Linking.openSettings();
          return true;
        } catch (err: any) {
          Alert.alert("Permission Error", e?.message || err?.message || "Could not open settings.");
          return false;
        }
      }
    }
    try {
      await Linking.openSettings();
      Alert.alert(
        "Enable Storage Access",
        "Native storage bridge was unavailable. Please enable All Files Access in App Settings > Permissions."
      );
      return true;
    } catch (e: any) {
      Alert.alert("Error", "Could not open Android settings: " + (e?.message || "unknown"));
      return false;
    }
  },

  async getStorageVolumes(): Promise<StorageVolume[]> {
    if (Platform.OS !== "android" || !StorageBridge) return [];
    return await StorageBridge.getStorageVolumes();
  },

  async listDirectory(dirPath: string, showHidden = false): Promise<FileItem[]> {
    if (Platform.OS !== "android" || !StorageBridge) return [];
    return await StorageBridge.listDirectory(dirPath, showHidden);
  },

  async createDirectory(dirPath: string): Promise<boolean> {
    if (Platform.OS !== "android" || !StorageBridge) return false;
    return await StorageBridge.createDirectory(dirPath);
  },

  async renameItem(oldPath: string, newName: string): Promise<string> {
    return await StorageBridge.renameItem(oldPath, newName);
  },

  async copyItem(srcPath: string, destDirPath: string): Promise<string> {
    return await StorageBridge.copyItem(srcPath, destDirPath);
  },

  async moveItem(srcPath: string, destDirPath: string): Promise<string> {
    return await StorageBridge.moveItem(srcPath, destDirPath);
  },

  async deleteItem(targetPath: string): Promise<boolean> {
    return await StorageBridge.deleteItem(targetPath);
  },

  async scanCategories(rootPaths: string[]): Promise<CategoryStats> {
    if (Platform.OS !== "android" || !StorageBridge || rootPaths.length === 0) {
      return {
        videos: [], videosSize: 0,
        images: [], imagesSize: 0,
        audios: [], audiosSize: 0,
        documents: [], documentsSize: 0,
        archives: [], archivesSize: 0,
        apks: [], apksSize: 0,
      };
    }
    return await StorageBridge.scanCategories(rootPaths);
  },

  getTrashDirForPath(filePath: string, volumes: StorageVolume[]): string {
    const matched = volumes.find((v) => filePath.startsWith(v.path));
    const root = matched ? matched.path : (volumes[0]?.path || "/storage/emulated/0");
    return root + "/" + TRASH_FOLDER_NAME;
  },
};
