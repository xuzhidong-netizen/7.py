import type { Song, DanceTypeRatio } from '@/types';
import * as mm from 'music-metadata';
import { parseFileName, detectDanceType, formatDuration } from './musicParser';
import { isGroupDance } from '@/types';

/**
 * 从曲库中扫描歌曲
 * 注意：由于前端安全限制，实际实现是通过用户上传文件模拟
 */
export async function scanLibrary(files: File[]): Promise<Song[]> {
  const songs: Song[] = [];
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    if (isAudioFile(file)) {
      const song = await parseLibraryFile(file);
      if (song) {
        songs.push(song);
      }
    }
  }
  
  return songs;
}

/**
 * 解析曲库中的音乐文件
 */
async function parseLibraryFile(file: File): Promise<Song | null> {
  const parsedInfo = parseFileName(file.name);
  
  // 如果歌名、作者或舞种都是未知，则不读取
  if (!parsedInfo.title || parsedInfo.title === '未知' || 
      parsedInfo.artist === '未知歌手' && parsedInfo.danceType === '未知') {
    return null;
  }
  
  try {
    // 尝试解析音频元数据以获取时长
    let duration = 0;
    let durationFormatted = '00:00';
    
    try {
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      const metadata = await mm.parseBuffer(uint8Array, file.type || undefined);
      duration = metadata.format.duration || 0;
      durationFormatted = formatDuration(duration);
    } catch (error) {
      console.error('解析音频元数据失败:', error);
    }
    
    let danceType = parsedInfo.danceType || '未知';
    if (danceType === '未知') {
      danceType = detectDanceType(file.name, parsedInfo.title, parsedInfo.artist);
    }
    
    return {
      id: generateId(),
      fileName: file.name,
      title: parsedInfo.title,
      artist: parsedInfo.artist,
      duration,
      durationFormatted,
      danceType,
      file,
    };
  } catch (error) {
    console.error('解析音乐文件失败:', error);
    return null;
  }
}

/**
 * 根据指定的时长和舞种比例从曲库中选择歌曲
 */
export function selectSongsByRatio(
  librarySongs: Song[],
  targetDuration: number, // 目标时长（分钟）
  ratio: DanceTypeRatio,
  fixedSongs: Song[] = [], // 固定歌曲
  groupDanceInterval: number = 9
): Song[] {
  const availableLibrarySongs = librarySongs.filter(song => 
    !fixedSongs.some(fixed => fixed.id === song.id)
  );

  // 如果曲库歌曲数量少于10首，直接返回固定歌曲和全部可用曲库歌曲
  if (librarySongs.length <= 10) {
    return [...fixedSongs, ...availableLibrarySongs];
  }
  
  // 首先添加固定歌曲
  const selectedSongs: Song[] = [...fixedSongs];
  
  // 计算固定歌曲的总时长
  const fixedDuration = fixedSongs.reduce((sum, song) => sum + (song.duration || 180), 0);
  
  // 分离集体舞和其他歌曲
  const groupDanceSongs = availableLibrarySongs.filter(song => isGroupDance(song.danceType));
  const mainSongs = availableLibrarySongs.filter(song => !isGroupDance(song.danceType));
  
  // 计算目标总时长（秒）
  const targetDurationSeconds = targetDuration * 60;
  
  // 计算应该提取的集体舞数量
  // 公式：总时长 / [(间隔+1) * 200秒]
  const targetGroupDanceCount = Math.floor(targetDurationSeconds / ((groupDanceInterval + 1) * 200));
  
  // 先提取集体舞（按目标数量，而不是目标时长）
  const shuffledGroupDances = shuffleArray([...groupDanceSongs]);
  let groupDanceDuration = 0;
  for (let i = 0; i < Math.min(targetGroupDanceCount, shuffledGroupDances.length); i++) {
    selectedSongs.push(shuffledGroupDances[i]);
    groupDanceDuration += shuffledGroupDances[i].duration || 180;
  }
  
  // 按舞种分组（仅主歌）
  const songsByDanceType = groupByDanceType(mainSongs);
  
  // 计算总比例
  const totalRatio = Object.values(ratio).reduce((sum, value) => sum + value, 0);
  
  // 计算剩余需要的时长（扣除固定歌曲和集体舞）
  const currentDuration = fixedDuration + groupDanceDuration;
  const remainingDuration = Math.max(0, targetDurationSeconds - currentDuration);
  
  // 计算每种舞种的目标时长
  const targetDurationByDanceType: Record<string, number> = {};
  for (const [danceType, ratioValue] of Object.entries(ratio)) {
    targetDurationByDanceType[danceType] = (ratioValue / totalRatio) * remainingDuration;
  }
  
  let mainCurrentDuration = currentDuration;
  
  for (const [danceType, targetDuration] of Object.entries(targetDurationByDanceType)) {
    const danceSongs = songsByDanceType.get(danceType) || [];
    if (danceSongs.length === 0) continue;
    
    // 随机打乱歌曲顺序
    const shuffledSongs = shuffleArray([...danceSongs]);
    
    let danceDuration = 0;
    for (const song of shuffledSongs) {
      if (danceDuration < targetDuration) {
        selectedSongs.push(song);
        danceDuration += song.duration || 180; // 假设平均每首歌3分钟
        mainCurrentDuration += song.duration || 180;
      } else {
        break;
      }
    }
  }
  
  // 确保至少选择10首歌曲
  if (selectedSongs.length < 10) {
    const remainingSongs = librarySongs.filter(song => 
      !selectedSongs.some(selected => selected.id === song.id)
    );
    
    const shuffledRemaining = shuffleArray(remainingSongs);
    for (const song of shuffledRemaining) {
      if (selectedSongs.length < 10) {
        selectedSongs.push(song);
        mainCurrentDuration += song.duration || 180;
      } else {
        break;
      }
    }
  }
  
  // 如果总时长不够，添加更多歌曲
  if (mainCurrentDuration < targetDurationSeconds) {
    const remainingSongs = librarySongs.filter(song => 
      !selectedSongs.some(selected => selected.id === song.id)
    );
    
    const shuffledRemaining = shuffleArray(remainingSongs);
    for (const song of shuffledRemaining) {
      if (mainCurrentDuration < targetDurationSeconds) {
        selectedSongs.push(song);
        mainCurrentDuration += song.duration || 180;
      } else {
        break;
      }
    }
  }
  
  return selectedSongs;
}

/**
 * 按舞种分组歌曲
 */
function groupByDanceType(songs: Song[]): Map<string, Song[]> {
  const groups = new Map<string, Song[]>();
  for (const song of songs) {
    if (!groups.has(song.danceType)) {
      groups.set(song.danceType, []);
    }
    groups.get(song.danceType)!.push(song);
  }
  return groups;
}

/**
 * 检查文件是否为音频文件
 */
function isAudioFile(file: File): boolean {
  const audioExtensions = ['.mp3', '.flac', '.wav', '.aac', '.ogg', '.m4a', '.wma'];
  const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
  return audioExtensions.includes(ext);
}

/**
 * 生成唯一ID
 */
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

/**
 * 打乱数组顺序
 */
function shuffleArray<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
