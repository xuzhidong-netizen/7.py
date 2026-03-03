export interface Song {
  id: string;
  fileName: string;
  originalIndex?: number;
  title: string;
  artist: string;
  duration: number;
  durationFormatted: string;
  danceType: DanceType;
  file?: File;
  isEmptySlot?: boolean;
}

export type DanceCategory = '架型舞' | '拉手舞' | '集体舞' | '其他';

export type DanceType = 
  | '慢四' | '并四' | '慢三' | '中三' | '快三' | '维也纳'
  | '平四' | '吉特巴' | '伦巴'
  | '64步' | '32步' | '16步' | '恰恰' | '蒙古舞' | '兔子舞' | '阿拉伯之夜'
  | '快步' | '探戈' | '狐步' | '布鲁斯' | '摇摆舞' | '未知';

export const JIAXING_DANCES: DanceType[] = ['慢四', '并四', '慢三', '中三', '快三', '维也纳'];
export const LASHOU_DANCES: DanceType[] = ['平四', '吉特巴', '伦巴'];
export const JITI_DANCES: DanceType[] = ['64步', '32步', '16步', '恰恰', '蒙古舞', '兔子舞', '阿拉伯之夜'];
export const OTHER_DANCES: DanceType[] = ['快步', '探戈', '狐步', '布鲁斯', '摇摆舞', '未知'];
export const ALL_DANCE_NAMES: DanceType[] = [...JIAXING_DANCES, ...LASHOU_DANCES, ...JITI_DANCES, ...OTHER_DANCES];

export interface SortRulesConfig {
  enabled: {
    noConsecutive3Lashou: boolean;
    noConsecutive3Jiaxing: boolean;
    noConsecutive2Fast: boolean;
    endingMustBeSlow4: boolean;
  };
  groupDanceInterval: number;
}

export const DEFAULT_SORT_RULES: SortRulesConfig = {
  enabled: {
    noConsecutive3Lashou: true,
    noConsecutive3Jiaxing: true,
    noConsecutive2Fast: true,
    endingMustBeSlow4: true,
  },
  groupDanceInterval: 10,
};

export const DANCE_TYPE_COLORS: Record<DanceType, string> = {
  '慢三': '87CEEB', '中三': '5DADE2', '快三': '3498DB', '维也纳': '2E86AB',
  '慢四': '90EE90', '并四': '7FCD7F',
  '吉特巴': 'FFB347', '平四': 'FFA500',
  '伦巴': 'FFB6C1',
  '64步': 'B0B0B0', '32步': 'A9A9A9', '16步': '989898', '恰恰': '808080', '蒙古舞': '696969', '兔子舞': '4B0082', '阿拉伯之夜': '505050',
  '快步': 'FFA07A', '探戈': 'FA8072', '狐步': 'E9967A', '布鲁斯': 'F4A460', '摇摆舞': 'DEB887', '未知': 'D3D3D3',
};

export const DANCE_CATEGORIES: Record<DanceCategory, DanceType[]> = {
  架型舞: ['慢四', '并四', '慢三', '中三', '快三', '维也纳'],
  拉手舞: ['平四', '吉特巴', '伦巴'],
  集体舞: ['64步', '32步', '16步', '恰恰', '蒙古舞', '兔子舞', '阿拉伯之夜'],
  其他: ['快步', '探戈', '狐步', '布鲁斯', '摇摆舞', '未知'],
};

export const DANCE_TYPES: { name: DanceType; color: string; category: DanceCategory }[] = [
  { name: '慢四', color: '90EE90', category: '架型舞' },
  { name: '并四', color: '7FCD7F', category: '架型舞' },
  { name: '慢三', color: '87CEEB', category: '架型舞' },
  { name: '中三', color: '5DADE2', category: '架型舞' },
  { name: '快三', color: '3498DB', category: '架型舞' },
  { name: '维也纳', color: '2E86AB', category: '架型舞' },
  { name: '平四', color: 'FFA500', category: '拉手舞' },
  { name: '吉特巴', color: 'FFB347', category: '拉手舞' },
  { name: '伦巴', color: 'FFB6C1', category: '拉手舞' },
  { name: '64步', color: 'B0B0B0', category: '集体舞' },
  { name: '32步', color: 'A9A9A9', category: '集体舞' },
  { name: '16步', color: '989898', category: '集体舞' },
  { name: '恰恰', color: '808080', category: '集体舞' },
  { name: '蒙古舞', color: '696969', category: '集体舞' },
  { name: '兔子舞', color: '4B0082', category: '集体舞' },
  { name: '阿拉伯之夜', color: '505050', category: '集体舞' },
  { name: '快步', color: 'FFA07A', category: '其他' },
  { name: '探戈', color: 'FA8072', category: '其他' },
  { name: '狐步', color: 'E9967A', category: '其他' },
  { name: '布鲁斯', color: 'F4A460', category: '其他' },
  { name: '摇摆舞', color: 'DEB887', category: '其他' },
  { name: '未知', color: 'D3D3D3', category: '其他' },
];

export function getDanceCategory(danceType: DanceType): DanceCategory {
  if (JIAXING_DANCES.includes(danceType)) return '架型舞';
  if (LASHOU_DANCES.includes(danceType)) return '拉手舞';
  if (JITI_DANCES.includes(danceType)) return '集体舞';
  return '其他';
}

export function isGroupDance(danceType: DanceType): boolean {
  return getDanceCategory(danceType) === '集体舞';
}

export function isJiaxingDance(danceType: DanceType): boolean {
  return getDanceCategory(danceType) === '架型舞';
}

export function isLashouDance(danceType: DanceType): boolean {
  return getDanceCategory(danceType) === '拉手舞';
}

export function isFastDance(danceType: DanceType): boolean {
  return ['快三', '并四', '平四', '吉特巴', '快步'].includes(danceType);
}

export function isSlowDance(danceType: DanceType): boolean {
  return ['慢四', '慢三', '伦巴', '布鲁斯'].includes(danceType);
}

export function isThreeBeatDance(danceType: DanceType): boolean {
  return ['快三', '中三', '慢三'].includes(danceType);
}

export const DANCE_KEYWORDS: Record<string, string[]> = {
  '慢四': ['慢四', '慢4'], '并四': ['并四', '并4'], '慢三': ['慢三', '慢3'],
  '中三': ['中三', '中3'], '快三': ['快三', '快3'], '维也纳': ['维也纳'],
  '平四': ['平四', '平4'], '吉特巴': ['吉特巴'], '伦巴': ['伦巴'],
  '64步': ['64步'], '32步': ['32步'], '16步': ['16步'],
  '恰恰': ['恰恰'], '蒙古舞': ['蒙古舞'], '兔子舞': ['兔子舞'], '阿拉伯之夜': ['阿拉伯之夜'],
  '快步': ['快步'], '探戈': ['探戈'], '狐步': ['狐步'],
  '布鲁斯': ['布鲁斯'], '摇摆舞': ['摇摆舞'],
};

export interface AppState {
  songs: Song[];
  sortedSongs: Song[];
  musicFiles: File[];
  timestamp: number;
}

export interface DanceTypeRatio {
  [key: string]: number;
}

export interface LibraryConfig {
  libraryPath: string;
  targetDuration: number; // 目标时长（分钟）
  danceTypeRatio: string; // 舞种比例字符串，如 "慢四：并四：慢三：中三：快三：平四：吉特巴：伦巴：集体舞=1:0.5:1:0.2:0.2:1:1:1:1"
  parsedRatio: DanceTypeRatio; // 解析后的舞种比例
  groupDanceInterval: number; // 集体舞插入间隔
}

export const DEFAULT_LIBRARY_CONFIG: LibraryConfig = {
  libraryPath: '',
  targetDuration: 120, // 默认2小时
  danceTypeRatio: '慢四：并四：慢三：中三：快三：平四：吉特巴：伦巴=7:2:3:1:2:5:3:3',
  parsedRatio: {
    '慢四': 7,
    '并四': 2,
    '慢三': 3,
    '中三': 1,
    '快三': 2,
    '平四': 5,
    '吉特巴': 3,
    '伦巴': 3
  },
  groupDanceInterval: 9 // 默认每隔9首主歌插入1支集体舞
};
