import * as mm from 'music-metadata';
import type { Song, DanceType } from '@/types';
import { DANCE_KEYWORDS, ALL_DANCE_NAMES } from '@/types';

type ExcelSongRow = Record<string, unknown> & {
  歌曲名?: string;
  歌手?: string;
  舞种?: string;
};

type AudioContextWindow = Window & typeof globalThis & {
  webkitAudioContext?: typeof AudioContext;
};

export async function parseMusicFile(file: File): Promise<Song> {
  const arrayBuffer = await file.arrayBuffer();
  const uint8Array = new Uint8Array(arrayBuffer);
  
  const parsedInfo = parseFileName(file.name);
  
  let duration = 0;
  let title = parsedInfo.title || getFileNameWithoutExt(file.name);
  let artist = parsedInfo.artist || '未知歌手';
  
  try {
    // 根据文件扩展名推断MIME类型，而不是依赖file.type
    const mimeType = getMimeTypeFromFileName(file.name);
    const metadata = await mm.parseBuffer(uint8Array, mimeType);
    
    title = parsedInfo.title || metadata.common.title || getFileNameWithoutExt(file.name);
    artist = parsedInfo.artist || metadata.common.artist || '未知歌手';
    duration = metadata.format.duration || 0;
  } catch (error) {
    console.warn('music-metadata解析失败，尝试使用Web Audio API:', error);
    // 如果music-metadata解析失败，尝试使用Web Audio API
    try {
      duration = await getAudioDurationWithWebAudio(file);
    } catch (webAudioError) {
      console.error('Web Audio API也失败:', webAudioError);
    }
  }
  
  // 如果仍然没有获取到时长，再次尝试Web Audio API
  if (duration === 0) {
    try {
      duration = await getAudioDurationWithWebAudio(file);
    } catch (e) {
      console.error('备用时长获取失败:', e);
    }
  }
  
  let danceType: DanceType = parsedInfo.danceType || '未知';
  if (danceType === '未知') {
    danceType = detectDanceType(file.name, title, artist);
  }
  
  return {
    id: generateId(),
    fileName: file.name,
    originalIndex: parsedInfo.index,
    title,
    artist,
    duration,
    durationFormatted: formatDuration(duration),
    danceType,
    file,
  };
}

export function parseFileName(fileName: string): {
  index?: number;
  title: string;
  artist: string;
  danceType?: DanceType;
} {
  const nameWithoutExt = getFileNameWithoutExt(fileName);
  const parts = nameWithoutExt.split('-').map(p => p.trim()).filter(p => p);
  
  if (parts.length === 0) {
    return { title: nameWithoutExt, artist: '未知歌手' };
  }
  
  let index: number | undefined;
  let title = '';
  let artist = '未知歌手';
  let danceType: DanceType | undefined;
  
  let startIdx = 0;
  // 只要第一部分是纯数字，就解析为序号（支持2部分及以上的格式）
  if (parts.length >= 2 && /^\d+$/.test(parts[0])) {
    index = parseInt(parts[0], 10);
    startIdx = 1;
  }
  
  let endIdx = parts.length;
  const lastPart = parts[parts.length - 1];
  const detectedDance = detectDanceTypeFromString(lastPart);
  if (detectedDance && detectedDance !== '未知') {
    danceType = detectedDance;
    endIdx = parts.length - 1;
  }
  
  const middleParts = parts.slice(startIdx, endIdx);
  
  if (middleParts.length === 0) {
    title = nameWithoutExt;
  } else if (middleParts.length === 1) {
    title = middleParts[0];
  } else if (middleParts.length === 2) {
    // 格式：歌曲名-歌手
    title = middleParts[0];
    artist = middleParts[1];
  } else {
    // 格式：序号-歌曲名-歌手-舞种 或 歌曲名-歌手-其他信息
    // 假设最后一个部分是歌手，前面的都是歌曲名
    title = middleParts.slice(0, -1).join('-');
    artist = middleParts[middleParts.length - 1];
  }
  
  return { index, title, artist, danceType };
}

function detectDanceTypeFromString(str: string): DanceType | undefined {
  const lowerStr = str.toLowerCase().trim();
  
  for (const danceName of ALL_DANCE_NAMES) {
    if (lowerStr === danceName.toLowerCase()) {
      return danceName as DanceType;
    }
  }
  
  for (const [danceType, keywords] of Object.entries(DANCE_KEYWORDS)) {
    for (const keyword of keywords) {
      if (lowerStr.includes(keyword.toLowerCase())) {
        return danceType as DanceType;
      }
    }
  }
  
  return undefined;
}

export function detectDanceType(fileName: string, title: string, artist: string): DanceType {
  const combinedText = `${fileName} ${title} ${artist}`.toLowerCase();
  
  for (const [danceType, keywords] of Object.entries(DANCE_KEYWORDS)) {
    for (const keyword of keywords) {
      if (combinedText.includes(keyword.toLowerCase())) {
        return danceType as DanceType;
      }
    }
  }
  
  return '未知';
}

export function matchDanceTypeFromExcel(
  song: Song, 
  excelData: ExcelSongRow[]
): DanceType {
  const exactMatch = excelData.find(row => {
    const rowTitle = (row.歌曲名 || row['歌曲名'] || '').trim().toLowerCase();
    const rowArtist = (row.歌手 || row['歌手'] || '').trim().toLowerCase();
    return rowTitle === song.title.toLowerCase() && 
           (rowArtist === song.artist.toLowerCase() || rowArtist === '');
  });
  
  if (exactMatch?.舞种 || exactMatch?.['舞种']) {
    const danceType = (exactMatch.舞种 || exactMatch['舞种']).trim() as DanceType;
    if (isValidDanceType(danceType)) {
      return danceType;
    }
  }
  
  const titleMatch = excelData.find(row => {
    const rowTitle = (row.歌曲名 || row['歌曲名'] || '').trim().toLowerCase();
    return rowTitle === song.title.toLowerCase();
  });
  
  if (titleMatch?.舞种 || titleMatch?.['舞种']) {
    const danceType = (titleMatch.舞种 || titleMatch['舞种']).trim() as DanceType;
    if (isValidDanceType(danceType)) {
      return danceType;
    }
  }
  
  const fuzzyMatch = excelData.find(row => {
    const rowTitle = (row.歌曲名 || row['歌曲名'] || '').trim().toLowerCase();
    return song.fileName.toLowerCase().includes(rowTitle) || 
           rowTitle.includes(song.title.toLowerCase());
  });
  
  if (fuzzyMatch?.舞种 || fuzzyMatch?.['舞种']) {
    const danceType = (fuzzyMatch.舞种 || fuzzyMatch['舞种']).trim() as DanceType;
    if (isValidDanceType(danceType)) {
      return danceType;
    }
  }
  
  return song.danceType;
}
function isValidDanceType(type: string): boolean {
  const validTypes: string[] = [
    '慢三', '慢四', '快三', '中三', '维也纳', '华尔兹',
    '快四', '吉特巴', '并四', '平四', '集体舞',
    '伦巴', '恰恰','64步', '32步', '16步', '兔子舞', '蒙古舞', '阿拉伯之夜', '未知'
  ];
  return validTypes.includes(type);
}

export function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * 使用Web Audio API获取音频时长
 * 用于处理music-metadata无法解析的文件（如某些转换后的mp3）
 */
function getAudioDurationWithWebAudio(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const AudioContextClass = window.AudioContext || (window as AudioContextWindow).webkitAudioContext;
    if (!AudioContextClass) {
      reject(new Error('当前浏览器不支持 Web Audio API'));
      return;
    }

    const audioContext = new AudioContextClass();
    const reader = new FileReader();
    
    reader.onload = async (e) => {
      try {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        if (!arrayBuffer) {
          reject(new Error('无法读取文件'));
          return;
        }
        
        // 解码音频数据
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
        const duration = audioBuffer.duration;
        
        // 关闭音频上下文
        audioContext.close();
        
        resolve(duration);
      } catch (error) {
        audioContext.close();
        reject(error);
      }
    };
    
    reader.onerror = () => {
      reject(new Error('文件读取失败'));
    };
    
    reader.readAsArrayBuffer(file);
  });
}

function getFileNameWithoutExt(fileName: string): string {
  return fileName.replace(/\.[^/.]+$/, '');
}

/**
 * 根据文件扩展名获取MIME类型
 * 用于解决浏览器无法正确识别某些转换后文件类型的问题
 */
function getMimeTypeFromFileName(fileName: string): string | undefined {
  const ext = fileName.slice(fileName.lastIndexOf('.')).toLowerCase();
  
  const mimeTypeMap: Record<string, string> = {
    '.mp3': 'audio/mpeg',
    '.flac': 'audio/flac',
    '.wav': 'audio/wav',
    '.aac': 'audio/aac',
    '.ogg': 'audio/ogg',
    '.m4a': 'audio/mp4',
    '.wma': 'audio/x-ms-wma',
    '.mp4': 'audio/mp4',
  };
  
  return mimeTypeMap[ext];
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

export async function parseMusicFiles(files: File[]): Promise<Song[]> {
  const songs: Song[] = [];
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    if (isAudioFile(file)) {
      const song = await parseMusicFile(file);
      songs.push(song);
    }
  }
  
  return songs;
}

function isAudioFile(file: File): boolean {
  const audioExtensions = ['.mp3', '.flac', '.wav', '.aac', '.ogg', '.m4a', '.wma'];
  const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
  return audioExtensions.includes(ext);
}

export function sortByOriginalIndex(songs: Song[]): Song[] {
  return [...songs].sort((a, b) => {
    const indexA = a.originalIndex ?? Infinity;
    const indexB = b.originalIndex ?? Infinity;
    return indexA - indexB;
  });
}
