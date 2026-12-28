export interface FileItem {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  modifiedAt: number;
  childCount: number;
}

export interface StorageVolume {
  id: string;
  name: string;
  path: string;
  isRemovable: boolean;
  totalBytes: number;
  freeBytes: number;
  usedBytes: number;
}

export type CategoryKey =
  | 'videos'
  | 'images'
  | 'audios'
  | 'documents'
  | 'archives'
  | 'apks';

export interface CategoryStats {
  videos: FileItem[];
  videosSize: number;
  images: FileItem[];
  imagesSize: number;
  audios: FileItem[];
  audiosSize: number;
  documents: FileItem[];
  documentsSize: number;
  archives: FileItem[];
  archivesSize: number;
  apks: FileItem[];
  apksSize: number;
}

export interface TrashRecord {
  id: string;
  name: string;
  originalPath: string;
  trashPath: string;
  isDirectory: boolean;
  size: number;
  deletedAt: number;
}

export type ViewMode = 'list' | 'grid';
export type IconSize = 'small' | 'medium' | 'large';
export type SortBy = 'name' | 'date' | 'size' | 'type';
export type SortOrder = 'asc' | 'desc';

export interface ClipboardState {
  mode: 'copy' | 'move';
  items: FileItem[];
}

export type AppScreen =
  | { name: 'home' }
  | { name: 'browser'; path: string; volumeName?: string }
  | { name: 'category'; category: CategoryKey }
  | { name: 'recycleBin' }
  | { name: 'videoPlayer'; item: FileItem }
  | { name: 'audioPlayer'; item: FileItem; playlist: FileItem[] }
  | { name: 'imageViewer'; item: FileItem; gallery: FileItem[] };
