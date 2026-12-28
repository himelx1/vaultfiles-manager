import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getExtension } from './format';

export interface FileIconMeta {
  name: keyof typeof MaterialCommunityIcons.glyphMap;
  color: string;
  bg: string;
}

export function getFileIconMeta(filename: string, isDirectory: boolean): FileIconMeta {
  if (isDirectory) {
    return { name: 'folder', color: '#3B82F6', bg: 'rgba(59,130,246,0.14)' };
  }
  const ext = getExtension(filename);

  switch (ext) {
    case 'pdf':
      return { name: 'file-pdf-box', color: '#EF4444', bg: 'rgba(239,68,68,0.14)' };
    case 'txt':
    case 'md':
    case 'log':
    case 'rtf':
      return { name: 'file-document-outline', color: '#94A3B8', bg: 'rgba(148,163,184,0.14)' };
    case 'doc':
    case 'docx':
      return { name: 'file-word-box', color: '#60A5FA', bg: 'rgba(96,165,250,0.15)' };
    case 'xls':
    case 'xlsx':
    case 'csv':
      return { name: 'file-excel-box', color: '#10B981', bg: 'rgba(16,185,129,0.14)' };
    case 'ppt':
    case 'pptx':
      return { name: 'file-powerpoint-box', color: '#F97316', bg: 'rgba(249,115,22,0.14)' };
    case 'mp4':
    case 'mkv':
    case 'avi':
    case 'mov':
    case 'wmv':
    case 'webm':
    case '3gp':
    case 'm4v':
      return { name: 'file-video', color: '#A855F7', bg: 'rgba(168,85,247,0.14)' };
    case 'mp3':
    case 'wav':
    case 'aac':
    case 'flac':
    case 'ogg':
    case 'm4a':
    case 'opus':
      return { name: 'file-music', color: '#EC4899', bg: 'rgba(236,72,153,0.14)' };
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'gif':
    case 'webp':
    case 'bmp':
    case 'heic':
    case 'svg':
      return { name: 'file-image', color: '#06B6D4', bg: 'rgba(6,182,212,0.14)' };
    case 'zip':
    case 'rar':
    case '7z':
    case 'tar':
    case 'gz':
      return { name: 'folder-zip', color: '#F59E0B', bg: 'rgba(245,158,11,0.14)' };
    case 'apk':
    case 'xapk':
    case 'apks':
      return { name: 'android', color: '#22C55E', bg: 'rgba(34,197,94,0.14)' };
    case 'json':
    case 'js':
    case 'ts':
    case 'py':
    case 'html':
    case 'css':
    case 'xml':
    case 'kt':
    case 'java':
      return { name: 'file-code-outline', color: '#38BDF8', bg: 'rgba(56,189,248,0.14)' };
    default:
      return { name: 'file-outline', color: '#64748B', bg: 'rgba(100,116,139,0.14)' };
  }
}
