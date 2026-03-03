import type { Song, SortRulesConfig } from '@/types';
import { 
  isGroupDance, 
  isJiaxingDance, 
  isLashouDance, 
  isFastDance
} from '@/types';

export function sortPlaylist(songs: Song[], rules: SortRulesConfig, totalDuration: number = 120): Song[] {
  if (songs.length === 0) return [];
  
  // 分离集体舞和其他歌曲
  const groupDances = songs.filter(s => isGroupDance(s.danceType));
  const mainSongs = songs.filter(s => !isGroupDance(s.danceType));
  
  // 对集体舞进行分组，按类别组织
  const groupDancesByCategory = groupByDanceType(groupDances);
  
  // 按舞种分组
  const songsByDanceType = groupByDanceType(mainSongs);
  
  // 优先确保最后一首是慢四（如果启用该规则）
  let endingSong: Song | null = null;
  if (rules.enabled.endingMustBeSlow4) {
    const slow4Songs = songsByDanceType.get('慢四') || [];
    endingSong = slow4Songs.length > 0 ? slow4Songs.pop()! : null;
    if (endingSong) {
      songsByDanceType.set('慢四', slow4Songs);
    }
  }
  
  // 计算应该插入的集体舞数量
  const totalDurationSeconds = totalDuration * 60;
  const targetGroupDanceCount = Math.floor(totalDurationSeconds / ((rules.groupDanceInterval + 1) * 200));
  
  // 准备集体舞，确保类别不重复
  const groupDanceCategories = Array.from(groupDancesByCategory.keys());
  const usedGroupDances: Set<string> = new Set(); // 使用Set存储已使用的歌曲ID
  let lastGroupDanceCategory: string | null = null;
  let groupDanceCategoryIndex = 0; // 用于循环选择不同类别
  
  // 构建歌单
  const sortedSongs: Song[] = [];
  const GROUP_DANCE_INTERVAL = rules.groupDanceInterval;
  
  // 必要舞种列表（包含并四）
  const requiredDances = ['平四', '吉特巴', '伦巴', '慢四', '慢三', '并四'];
  let currentSegmentDances: Map<string, number> = new Map(); // 记录当前段每种舞种的数量
  let mainSongCount = 0;
  
  // 计算总共会有多少段
  const estimatedMainSongs = mainSongs.length;
  const estimatedSegments = Math.ceil(estimatedMainSongs / GROUP_DANCE_INTERVAL) + 1;
  
  // 检查每种必要舞种是否有足够的歌曲分配到每段
  const danceTypeCounts: Record<string, number> = {};
  requiredDances.forEach(dance => {
    danceTypeCounts[dance] = songsByDanceType.get(dance)?.length || 0;
  });
  
  // 判断哪些是稀有舞种（数量 <= 段数）
  const rareDances = requiredDances.filter(dance => {
    const count = danceTypeCounts[dance] || 0;
    return count > 0 && count <= estimatedSegments;
  });
  
  // 打乱主歌曲顺序，但按舞种交错排列
  const remainingSongs = interleaveByDanceType(songsByDanceType);
  
  while (remainingSongs.length > 0 || usedGroupDances.size < targetGroupDanceCount) {
    // 检查是否需要插入集体舞
    if (mainSongCount >= GROUP_DANCE_INTERVAL && usedGroupDances.size < targetGroupDanceCount) {
      // 选择下一个集体舞（确保不与前一个重复类别）
      const nextGroupDance = selectNextGroupDanceV2(
        groupDancesByCategory, 
        groupDanceCategories, 
        lastGroupDanceCategory,
        usedGroupDances,
        groupDanceCategoryIndex
      );
      
      if (nextGroupDance) {
        sortedSongs.push(nextGroupDance);
        usedGroupDances.add(nextGroupDance.id);
        lastGroupDanceCategory = nextGroupDance.danceType;
        groupDanceCategoryIndex = (groupDanceCategoryIndex + 1) % groupDanceCategories.length;
        mainSongCount = 0;
        currentSegmentDances = new Map(); // 重置为Map
        continue;
      }
    }
    
    // 如果没有主歌了，但还需要插入集体舞
    if (remainingSongs.length === 0) {
      if (usedGroupDances.size < targetGroupDanceCount) {
        const nextGroupDance = selectNextGroupDanceV2(
          groupDancesByCategory, 
          groupDanceCategories, 
          lastGroupDanceCategory,
          usedGroupDances,
          groupDanceCategoryIndex
        );
        if (nextGroupDance) {
          sortedSongs.push(nextGroupDance);
          usedGroupDances.add(nextGroupDance.id);
          lastGroupDanceCategory = nextGroupDance.danceType;
          groupDanceCategoryIndex = (groupDanceCategoryIndex + 1) % groupDanceCategories.length;
          continue;
        }
      }
      break;
    }
    
    // 寻找下一首合适的歌曲
    // 优先选择当前段缺少的必要舞种（稀有舞种优先）
    const missingDances = requiredDances.filter(d => (currentSegmentDances.get(d) || 0) === 0);
    let nextSong: Song | null = null;
    let nextIndex = -1;
    
    // 如果缺少的必要舞种数量 >= 剩余容量，必须优先选择必要舞种
    if (missingDances.length > 0) {
      // 按优先级排序：稀有舞种优先，然后是数量少的舞种
      const sortedMissingDances = missingDances.sort((a, b) => {
        const isRareA = rareDances.includes(a);
        const isRareB = rareDances.includes(b);
        if (isRareA && !isRareB) return -1;
        if (!isRareA && isRareB) return 1;
        const countA = danceTypeCounts[a] || 0;
        const countB = danceTypeCounts[b] || 0;
        return countA - countB;
      });
      
      // 优先选择缺少的必要舞种
      for (const danceType of sortedMissingDances) {
        for (let i = 0; i < remainingSongs.length; i++) {
          if (remainingSongs[i].danceType === danceType) {
            nextSong = remainingSongs[i];
            nextIndex = i;
            break;
          }
        }
        if (nextSong) break;
      }
    }
    
    // 如果没有找到必要舞种，或者剩余容量充足，使用评分系统选择
    if (!nextSong) {
      let bestScore = -Infinity;
      const candidatesToCheck = Math.min(remainingSongs.length, 20);
      
      for (let i = 0; i < candidatesToCheck; i++) {
        const score = evaluateSongFitV3(sortedSongs, remainingSongs[i], rules, currentSegmentDances, rareDances);
        if (score > bestScore) {
          bestScore = score;
          nextIndex = i;
        }
      }
      
      if (nextIndex >= 0) {
        nextSong = remainingSongs[nextIndex];
      }
    }
    
    if (nextSong && nextIndex >= 0) {
      remainingSongs.splice(nextIndex, 1);
      sortedSongs.push(nextSong);
      const currentCount = currentSegmentDances.get(nextSong.danceType) || 0;
      currentSegmentDances.set(nextSong.danceType, currentCount + 1);
      mainSongCount++;
    } else {
      break;
    }
  }
  
  // 添加剩余的歌曲
  remainingSongs.forEach(song => sortedSongs.push(song));
  
  // 如果集体舞数量还不够，在末尾继续添加
  while (usedGroupDances.size < targetGroupDanceCount && groupDanceCategories.length > 0) {
    const nextGroupDance = selectNextGroupDanceV2(
      groupDancesByCategory, 
      groupDanceCategories, 
      lastGroupDanceCategory,
      usedGroupDances,
      groupDanceCategoryIndex
    );
    
    if (nextGroupDance) {
      sortedSongs.push(nextGroupDance);
      usedGroupDances.add(nextGroupDance.id);
      lastGroupDanceCategory = nextGroupDance.danceType;
      groupDanceCategoryIndex = (groupDanceCategoryIndex + 1) % groupDanceCategories.length;
    } else {
      break;
    }
  }
  
  // 处理结尾歌曲
  if (rules.enabled.endingMustBeSlow4) {
    if (endingSong) {
      ensureEndingWithSlow4(sortedSongs, endingSong);
    } else {
      moveSlow4ToEnd(sortedSongs);
    }
  }
  
  return sortedSongs;
}

/**
 * 选择下一个集体舞，确保不与前一个重复类别（改进版）
 */
function selectNextGroupDanceV2(
  groupDancesByCategory: Map<string, Song[]>,
  categories: string[],
  lastCategory: string | null,
  usedGroupDances: Set<string>,
  startIndex: number
): Song | null {
  if (categories.length === 0) return null;
  
  // 从startIndex开始遍历所有类别
  for (let i = 0; i < categories.length; i++) {
    const categoryIndex = (startIndex + i) % categories.length;
    const category = categories[categoryIndex];
    
    // 如果只有一个类别，或者所有类别都尝试过，允许重复
    if (i > 0 || categories.length === 1 || category !== lastCategory) {
      const songs = groupDancesByCategory.get(category) || [];
      
      // 找到该类别的下一首未使用的歌曲
      for (const song of songs) {
        if (!usedGroupDances.has(song.id)) {
          return song;
        }
      }
    }
  }
  
  // 如果所有类别都尝试过，允许重复类别
  for (const category of categories) {
    const songs = groupDancesByCategory.get(category) || [];
    for (const song of songs) {
      if (!usedGroupDances.has(song.id)) {
        return song;
      }
    }
  }
  
  return null;
}

/**
 * 改进的歌曲适配评分函数V3
 * 添加稀有舞种重复扣分机制
 */
function evaluateSongFitV3(
  currentPlaylist: Song[], 
  candidate: Song, 
  rules: SortRulesConfig,
  currentSegmentDances: Map<string, number>,
  rareDances: string[]
): number {
  if (currentPlaylist.length === 0) return 100;
  
  const last5 = currentPlaylist.slice(-5);
  const last3 = currentPlaylist.slice(-3);
  const last2 = currentPlaylist.slice(-2);
  const lastDanceType = last2[last2.length - 1]?.danceType;
  
  let score = 100;
  
  // 规则1: 禁止连续3首拉手舞
  if (rules.enabled.noConsecutive3Lashou && isLashouDance(candidate.danceType)) {
    const last2AreLashou = last2.every(s => isLashouDance(s.danceType));
    if (last2AreLashou) return -1000;
    if (isLashouDance(lastDanceType)) score -= 60;
  }
  
  // 规则2: 禁止连续3首架型舞
  if (rules.enabled.noConsecutive3Jiaxing && isJiaxingDance(candidate.danceType)) {
    const last2AreJiaxing = last2.every(s => isJiaxingDance(s.danceType));
    if (last2AreJiaxing) return -1000;
    if (isJiaxingDance(lastDanceType)) score -= 70;
  }
  
  // 规则3: 禁止连续2首快节奏
  if (rules.enabled.noConsecutive2Fast && isFastDance(candidate.danceType)) {
    if (isFastDance(lastDanceType)) return -1000;
  }
  
  // 检查同舞种在最近的5首歌中出现的次数（防止扎堆）
  const sameDanceTypeInLast5 = last5.filter(s => s.danceType === candidate.danceType).length;
  if (sameDanceTypeInLast5 >= 1) {
    score -= 50 * sameDanceTypeInLast5;
  }
  
  // 检查同类别在最近的3首歌中出现的次数
  const candidateCategory = getDanceCategory(candidate.danceType);
  const sameCategoryInLast3 = last3.filter(s => getDanceCategory(s.danceType) === candidateCategory).length;
  if (sameCategoryInLast3 >= 1) {
    score -= 40 * sameCategoryInLast3;
  }
  
  // 检查当前段是否已有相同舞种
  const currentSegmentCount = currentSegmentDances.get(candidate.danceType) || 0;
  if (currentSegmentCount > 0) {
    // 如果是稀有舞种，重复扣100分
    if (rareDances.includes(candidate.danceType)) {
      score -= 100;
    } else {
      // 非稀有舞种重复扣30分
      score -= 30;
    }
  }
  
  // 奖励：不同类别交替
  const lastCategory = getDanceCategory(lastDanceType);
  if (candidateCategory !== lastCategory) {
    score += 40;
  }
  
  // 奖励：不同舞种交替
  if (candidate.danceType !== lastDanceType) {
    score += 30;
  }
  
  // 惩罚：相同舞种连续
  if (candidate.danceType === lastDanceType) {
    score -= 50;
  }
  
  // 额外奖励：如果候选歌曲是慢四，且前面是其他舞种，增加奖励
  if (candidate.danceType === '慢四' && lastDanceType !== '慢四') {
    score += 25;
  }
  
  return score;
}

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

function interleaveByDanceType(groups: Map<string, Song[]>): Song[] {
  const result: Song[] = [];
  const danceTypes = Array.from(groups.keys());
  
  // 先打乱每个舞种内部的歌曲顺序
  const shuffledGroups = new Map<string, Song[]>();
  for (const [danceType, songs] of groups) {
    shuffledGroups.set(danceType, shuffleArray([...songs]));
  }
  
  // 随机打乱舞种顺序，避免总是按固定顺序排列
  const shuffledDanceTypes = shuffleArray([...danceTypes]);
  
  let hasMore = true;
  let index = 0;
  
  while (hasMore) {
    hasMore = false;
    // 每一轮都重新打乱舞种顺序，增加随机性
    const roundDanceTypes = index % 3 === 0 ? shuffleArray([...shuffledDanceTypes]) : shuffledDanceTypes;
    
    for (const danceType of roundDanceTypes) {
      const songs = shuffledGroups.get(danceType) || [];
      if (index < songs.length) {
        result.push(songs[index]);
        hasMore = true;
      }
    }
    index++;
  }
  
  return result;
}

function getDanceCategory(danceType: string): string {
  const jiaxing = ['慢三', '中三', '快三', '慢四', '维也纳', '并四'];
  const lashou = ['吉特巴', '平四', '伦巴'];
  const jiti = ['64步', '32步', '16步', '恰恰', '兔子舞','蒙古舞', '阿拉伯之夜'];
  
  if (jiaxing.includes(danceType)) return '架型舞';
  if (lashou.includes(danceType)) return '拉手舞';
  if (jiti.includes(danceType)) return '集体舞';
  return '其他';
}

function ensureEndingWithSlow4(sortedSongs: Song[], endingSong: Song): void {
  // 确保最后一首一定是慢四
  // 找到指定的慢四歌曲在歌单中的位置
  const endingSongIndex = sortedSongs.findIndex(s => s.id === endingSong.id);
  
  // 如果找到了，将其移动到末尾
  if (endingSongIndex !== -1 && endingSongIndex < sortedSongs.length - 1) {
    sortedSongs.splice(endingSongIndex, 1);
  }
  
  // 确保末尾是慢四歌曲
  if (sortedSongs.length === 0 || sortedSongs[sortedSongs.length - 1].danceType !== '慢四') {
    sortedSongs.push(endingSong);
  } else if (sortedSongs[sortedSongs.length - 1].id !== endingSong.id) {
    // 如果末尾已经是慢四但不是指定的那首，替换它
    sortedSongs.pop();
    sortedSongs.push(endingSong);
  }
  
  // 检查倒数第二首是否也是慢四，如果是，需要调整
  if (sortedSongs.length > 1 && sortedSongs[sortedSongs.length - 2].danceType === '慢四') {
    // 寻找一个非慢四的歌曲来替换倒数第二首
    const nonSlow4Index = sortedSongs.findIndex((s, index) => 
      s.danceType !== '慢四' && index < sortedSongs.length - 1
    );
    if (nonSlow4Index !== -1) {
      const temp = sortedSongs[nonSlow4Index];
      sortedSongs[nonSlow4Index] = sortedSongs[sortedSongs.length - 2];
      sortedSongs[sortedSongs.length - 2] = temp;
    }
  }
}

function moveSlow4ToEnd(sortedSongs: Song[]): void {
  const lastSlow4Index = findLastIndex(sortedSongs, s => s.danceType === '慢四');
  if (lastSlow4Index !== -1 && lastSlow4Index < sortedSongs.length - 1) {
    const slow4Song = sortedSongs.splice(lastSlow4Index, 1)[0];
    sortedSongs.push(slow4Song);
  }
}

function findLastIndex<T>(array: T[], predicate: (item: T) => boolean): number {
  for (let i = array.length - 1; i >= 0; i--) {
    if (predicate(array[i])) {
      return i;
    }
  }
  return -1;
}

export function validatePlaylist(songs: Song[], rules: SortRulesConfig): { valid: boolean; violations: string[] } {
  const violations: string[] = [];
  
  for (let i = 0; i < songs.length; i++) {
    const last2 = songs.slice(Math.max(0, i - 2), i);
    const current = songs[i];
    
    // 规则1: 禁止连续3首拉手舞
    if (rules.enabled.noConsecutive3Lashou && isLashouDance(current.danceType)) {
      if (last2.length === 2 && last2.every(s => isLashouDance(s.danceType))) {
        violations.push(`第${i + 1}首《${current.title}》: 连续3首拉手舞`);
      }
    }
    
    // 规则2: 禁止连续3首架型舞
    if (rules.enabled.noConsecutive3Jiaxing && isJiaxingDance(current.danceType)) {
      if (last2.length === 2 && last2.every(s => isJiaxingDance(s.danceType))) {
        violations.push(`第${i + 1}首《${current.title}》: 连续3首架型舞`);
      }
    }
    
    // 规则3: 禁止连续2首快节奏
    if (rules.enabled.noConsecutive2Fast && isFastDance(current.danceType)) {
      if (last2.length > 0 && isFastDance(last2[last2.length - 1].danceType)) {
        violations.push(`第${i + 1}首《${current.title}》: 连续2首快节奏`);
      }
    }
  }
  
  // 规则4: 最后一首必须是慢四
  if (rules.enabled.endingMustBeSlow4) {
    if (songs.length > 0 && songs[songs.length - 1].danceType !== '慢四') {
      violations.push('最后一首不是慢四');
    }
  }
  
  return {
    valid: violations.length === 0,
    violations
  };
}

/**
 * 打乱数组顺序（Fisher-Yates算法）
 */
function shuffleArray<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
