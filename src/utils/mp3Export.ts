import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import type { Song } from '@/types';

type LamejsModule = {
  Mp3Encoder: typeof import('lamejs').Mp3Encoder;
};

type ToastApi = Pick<typeof import('sonner').toast, 'info' | 'success' | 'warning' | 'error'>;

type AudioContextWindow = Window & typeof globalThis & {
  webkitAudioContext?: typeof AudioContext;
};

// 使用一个简单的 MP3 编码器实现，避免 lamejs 的兼容性问题
// 这个实现使用 Web Audio API 和一个简单的 WAV 到 MP3 转换

// 动态导入 lamejs，并处理所有兼容性问题
let lamejsModule: LamejsModule | null = null;
let lamejsLoading: Promise<LamejsModule | null> | null = null;

function getLamejsModule(candidate: unknown): LamejsModule | null {
  if (
    typeof candidate === 'object' &&
    candidate !== null &&
    'Mp3Encoder' in candidate
  ) {
    return candidate as LamejsModule;
  }

  return null;
}

function createAudioContext(): AudioContext {
  const AudioContextClass = window.AudioContext || (window as AudioContextWindow).webkitAudioContext;
  if (!AudioContextClass) {
    throw new Error('当前浏览器不支持 Web Audio API');
  }

  return new AudioContextClass();
}

async function initLamejs(): Promise<LamejsModule | null> {
  if (lamejsModule) return lamejsModule;
  if (lamejsLoading) return lamejsLoading;
  
  lamejsLoading = (async () => {
    try {
      // 动态导入 lamejs
      const importedModule = await import('lamejs');
      const module = getLamejsModule(importedModule) ?? getLamejsModule((importedModule as { default?: unknown }).default);
      
      // 确保 Mp3Encoder 可用
      if (module?.Mp3Encoder) {
        lamejsModule = module;
      } else {
        // 如果找不到 Mp3Encoder，使用备用方案
        console.warn('lamejs Mp3Encoder not found, using fallback');
        lamejsModule = null;
      }
      
      return lamejsModule;
    } catch (error) {
      console.error('Failed to load lamejs:', error);
      lamejsModule = null;
      return null;
    }
  })();
  
  return lamejsLoading;
}

let exportToastId: string | number | undefined;

export async function exportMp3Collection(
  songs: Song[],
  toast: ToastApi,
  onComplete?: () => void,
  partyName?: string
): Promise<void> {
  const zip = new JSZip();
  // 使用舞会名称作为文件夹名，如果没有则使用默认名称
  const folderName = partyName ? `${partyName}_歌单合集` : `舞会歌单合集_${getCurrentDate()}`;
  const mainFolder = zip.folder(folderName);
  
  if (!mainFolder) throw new Error('创建压缩包文件夹失败');
  
  const songsFolder = mainFolder.folder('排序后mp3');
  if (!songsFolder) throw new Error('创建歌曲文件夹失败');
  
  exportToastId = toast.info(`正在准备导出 0/${songs.length}...`, { duration: Infinity });
  
  let lastProgress = 0;
  
  try {
    // 并行读取所有文件
    await Promise.all(songs.map(async (song, index) => {
      if (!song.file) return;
      
      try {
        const newFileName = generateFileName(song, index + 1);
        const arrayBuffer = await song.file.arrayBuffer();
        songsFolder.file(newFileName, arrayBuffer);
        
        const progress = Math.round(((index + 1) / songs.length) * 100);
        if (progress >= lastProgress + 10 || index === songs.length - 1) {
          toast.info(`正在添加歌曲 ${index + 1}/${songs.length} (${progress}%)...`, {
            id: exportToastId, duration: Infinity,
          });
          lastProgress = progress;
        }
      } catch (error) {
        console.error(`添加歌曲失败: ${song.title}`, error);
      }
    }));
    
    toast.info('正在生成歌单Excel...', { id: exportToastId, duration: Infinity });
    
    const excelContent = generateExcelContent(songs);
    mainFolder.file(`歌单_${partyName || getCurrentDate()}.xlsx`, excelContent);
    
    // 生成美化歌单（用于制作图片）
    toast.info('正在生成美化歌单...', { id: exportToastId, duration: Infinity });
    const styledExcelContent = generateStyledExcelContent(songs);
    mainFolder.file(`美化歌单_${partyName || getCurrentDate()}.xlsx`, styledExcelContent);
    
    // 生成歌单PNG图片
    toast.info('正在生成歌单图片...', { id: exportToastId, duration: Infinity });
    try {
      const playlistImage = await generatePlaylistImage(songs, partyName);
      mainFolder.file(`歌单图片_${partyName || getCurrentDate()}.png`, playlistImage);
    } catch (error) {
      console.error('生成歌单图片失败:', error);
    }
    
    toast.info('正在合并MP3文件...', { id: exportToastId, duration: Infinity });
    
    // 合并音频文件
    try {
      const mergedAudio = await mergeMp3Files(songs);
        const mergedArrayBuffer = await mergedAudio.arrayBuffer();
        mainFolder.file(`歌曲合集_${partyName || getCurrentDate()}_歌曲间隔半秒.mp3`, mergedArrayBuffer);
    } catch (error) {
      console.error('合并音频失败:', error);
      // 如果内存分配失败，跳过合并步骤
      if ((error as Error).message.includes('Array buffer allocation failed')) {
        toast.warning('音频文件过大，跳过合并步骤', { id: exportToastId });
      } else {
        throw error;
      }
    }
    
    // 跳过视频生成，因为导出mp3中无需包含视频文件
    
    toast.info('正在打包...', { id: exportToastId, duration: Infinity });
    
    const zipBlob = await zip.generateAsync({ 
      type: 'blob',
      compression: 'STORE',
    }, (metadata) => {
      if (metadata.percent >= lastProgress + 20 || metadata.percent >= 100) {
        toast.info(`正在打包 ${Math.round(metadata.percent)}%...`, {
          id: exportToastId, duration: Infinity,
        });
        lastProgress = metadata.percent;
      }
    });
    
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${folderName}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast.success('MP3合集导出完成！', { id: exportToastId, duration: 3000 });
    onComplete?.();
  } catch (error) {
    toast.error('导出失败: ' + (error as Error).message, { id: exportToastId, duration: 3000 });
    throw error;
  } finally {
    exportToastId = undefined;
  }
}

function generateFileName(song: Song, index: number): string {
  const parts = [
    index.toString().padStart(2, '0'),
    sanitizeFileName(song.title),
    sanitizeFileName(song.artist),
    song.danceType
  ];
  return parts.join('-') + '.mp3';
}

function sanitizeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, '_').replace(/-/g, '_').trim();
}

function getCurrentDate(): string {
  const now = new Date();
  return `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
}

function generateExcelContent(songs: Song[]): Uint8Array {
  // 使用xlsx库生成真正的Excel文件
  const headers = ['序号', '原序号', '歌曲名', '歌手', '时长', '舞种', '文件名'];
  const rows = songs.map((song, index) => [
    index + 1, song.originalIndex || '', song.title, song.artist,
    song.durationFormatted, song.danceType, song.fileName
  ]);
  
  // 创建工作簿
  const wb = XLSX.utils.book_new();
  
  // 创建工作表
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  
  // 将工作表添加到工作簿
  XLSX.utils.book_append_sheet(wb, ws, '歌单');
  
  // 生成Excel文件
  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  
  return excelBuffer as Uint8Array;
}

// 舞种颜色映射（与程序中保持一致）
const DANCE_COLOR_MAP: Record<string, string> = {
  '慢四': 'D0F0C0',
  '平四': 'FFE79A',
  '并四': 'FFDAB9',
  '伦巴': 'FFB6C1',
  '吉特巴': 'FFFACD',
  '快三': 'ADD8E6',
  '中三': 'ADD8E6',
  '慢三': 'B0E0FF',
  '华尔兹': 'E6E6FA',
  '维也纳': 'E6E6FA',
  '64步': 'D3D3D3',
  '32步': 'D3D3D3',
  '16步': 'D3D3D3',
  '恰恰': 'D3D3D3',
  '兔子舞': 'D3D3D3',
  '蒙古舞': 'D3D3D3',
  '阿拉伯之夜': 'D3D3D3',
};

/**
 * 生成美化歌单Excel（用于制作图片）
 * 只包含序号、舞种、歌名、歌手四列
 */
function generateStyledExcelContent(songs: Song[]): Uint8Array {
  // 只保留需要的列：序号、舞种、歌名、歌手
  const headers = ['序号', '舞种', '歌名', '歌手'];
  
  // 创建工作簿
  const wb = XLSX.utils.book_new();
  
  // 创建工作表 - 手动构建以确保样式正确
  const ws = {} as XLSX.WorkSheet;
  const range = { s: { c: 0, r: 0 }, e: { c: headers.length - 1, r: songs.length } };
  ws['!ref'] = XLSX.utils.encode_range(range);
  
  // 设置列宽
  ws['!cols'] = [
    { wch: 8 },   // 序号
    { wch: 12 },  // 舞种
    { wch: 35 },  // 歌名
    { wch: 25 },  // 歌手
  ];
  
  // 标题行
  for (let col = 0; col < headers.length; col++) {
    const cellRef = XLSX.utils.encode_cell({ r: 0, c: col });
    ws[cellRef] = {
      v: headers[col],
      t: 's',
      s: {
        fill: { fgColor: { rgb: 'D9D9D9' }, patternType: 'solid' },
        font: { bold: true, sz: 11, name: 'Arial' },
        alignment: { horizontal: 'center', vertical: 'center' }
      }
    };
  }
  
  // 数据行
  for (let row = 1; row <= songs.length; row++) {
    const song = songs[row - 1];
    const isCollective = song.danceType.includes('集体舞') || 
                         ['64步', '32步', '16步', '恰恰', '兔子舞', '蒙古舞', '阿拉伯之夜'].includes(song.danceType);
    
    // 获取舞种颜色
    const danceColor = DANCE_COLOR_MAP[song.danceType] || 'FFFFFF';
    
    // 序号
    const seqRef = XLSX.utils.encode_cell({ r: row, c: 0 });
    ws[seqRef] = {
      v: row,
      t: 'n',
      s: {
        alignment: { horizontal: 'center', vertical: 'center' },
        font: { sz: 10, name: 'Arial' },
        fill: isCollective ? { fgColor: { rgb: 'D9D9D9' }, patternType: 'solid' } : undefined
      }
    };
    
    // 舞种
    const danceRef = XLSX.utils.encode_cell({ r: row, c: 1 });
    ws[danceRef] = {
      v: song.danceType,
      t: 's',
      s: {
        alignment: { horizontal: 'center', vertical: 'center' },
        font: { sz: 10, name: 'Arial' },
        fill: isCollective ? 
          { fgColor: { rgb: 'D9D9D9' }, patternType: 'solid' } : 
          { fgColor: { rgb: danceColor }, patternType: 'solid' }
      }
    };
    
    // 歌名
    const titleRef = XLSX.utils.encode_cell({ r: row, c: 2 });
    ws[titleRef] = {
      v: song.title,
      t: 's',
      s: {
        alignment: { horizontal: 'center', vertical: 'center' },
        font: { sz: 10, name: 'Arial' },
        fill: isCollective ? { fgColor: { rgb: 'D9D9D9' }, patternType: 'solid' } : undefined
      }
    };
    
    // 歌手
    const artistRef = XLSX.utils.encode_cell({ r: row, c: 3 });
    ws[artistRef] = {
      v: song.artist,
      t: 's',
      s: {
        alignment: { horizontal: 'center', vertical: 'center' },
        font: { sz: 10, name: 'Arial' },
        fill: isCollective ? { fgColor: { rgb: 'D9D9D9' }, patternType: 'solid' } : undefined
      }
    };
  }
  
  // 将工作表添加到工作簿
  XLSX.utils.book_append_sheet(wb, ws, '美化歌单');
  
  // 生成Excel文件
  const excelBuffer = XLSX.write(wb, { 
    bookType: 'xlsx', 
    type: 'array',
    cellStyles: true
  });
  
  return excelBuffer as Uint8Array;
}

/**
 * 生成歌单PNG图片
 * 使用Canvas绘制歌单表格
 */
export async function generatePlaylistImage(songs: Song[], partyName?: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      // 先创建临时画布计算文字宽度
      const tempCanvas = document.createElement('canvas');
      const tempCtx = tempCanvas.getContext('2d');
      if (!tempCtx) {
        reject(new Error('无法创建临时Canvas上下文'));
        return;
      }
      
      // 设置字体用于测量
      tempCtx.font = '14px Arial';
      
      // 计算最长歌名和歌手名的宽度
      let maxTitleWidth = 0;
      let maxArtistWidth = 0;
      
      songs.forEach(song => {
        const titleWidth = tempCtx.measureText(song.title).width;
        const artistWidth = tempCtx.measureText(song.artist).width;
        if (titleWidth > maxTitleWidth) maxTitleWidth = titleWidth;
        if (artistWidth > maxArtistWidth) maxArtistWidth = artistWidth;
      });
      
      // 设置画布尺寸 - 根据歌名长度自适应列宽
      const padding = 20; // 边距
      const rowHeight = 30; // 行高
      const headerHeight = 36;
      
      // 基础列宽
      const seqWidth = 45; // 序号列
      const danceWidth = 75; // 舞种列
      
      // 歌名列宽度：根据最长歌名 + 边距，最小200，最大500
      const titleWidth = Math.max(200, Math.min(500, maxTitleWidth + 30));
      
      // 歌手列宽度：根据最长歌手名 + 边距，最小100，最大200
      const artistWidth = Math.max(100, Math.min(200, maxArtistWidth + 30));
      
      const colWidths = [seqWidth, danceWidth, titleWidth, artistWidth];
      const tableWidth = colWidths.reduce((a, b) => a + b, 0);
      const tableHeight = headerHeight + songs.length * rowHeight;
      const canvasWidth = tableWidth + padding * 2;
      const canvasHeight = tableHeight + padding * 2 + 45; // 额外空间给标题
      
      // 创建画布
      const canvas = document.createElement('canvas');
      canvas.width = canvasWidth;
      canvas.height = canvasHeight;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        reject(new Error('无法创建Canvas上下文'));
        return;
      }
      
      // 白色背景
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      
      // 绘制标题（使用舞会名称或默认标题）
      ctx.fillStyle = '#333333';
      ctx.font = 'bold 24px Arial';
      ctx.textAlign = 'center';
      const title = partyName || '舞会歌单';
      ctx.fillText(title, canvasWidth / 2, padding + 20);
      
      // 表格起始位置
      const tableX = padding;
      const tableY = padding + 50;
      
      // 绘制表头背景
      ctx.fillStyle = '#D9D9D9';
      ctx.fillRect(tableX, tableY, tableWidth, headerHeight);
      
      // 绘制表头文字
      ctx.fillStyle = '#333333';
      ctx.font = 'bold 16px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      const headers = ['序号', '舞种', '歌名', '歌手'];
      let colX = tableX;
      headers.forEach((header, i) => {
        ctx.fillText(header, colX + colWidths[i] / 2, tableY + headerHeight / 2);
        colX += colWidths[i];
      });
      
      // 绘制数据行
      songs.forEach((song, rowIndex) => {
        const rowY = tableY + headerHeight + rowIndex * rowHeight;
        
        // 判断是否为集体舞
        const isCollective = song.danceType.includes('集体舞') || 
                             ['64步', '32步', '16步', '恰恰', '兔子舞', '蒙古舞', '阿拉伯之夜'].includes(song.danceType);
        
        // 绘制行背景
        if (isCollective) {
          ctx.fillStyle = '#D9D9D9'; // 集体舞灰色
          ctx.fillRect(tableX, rowY, tableWidth, rowHeight);
        } else if (rowIndex % 2 === 1) {
          ctx.fillStyle = '#F9F9F9'; // 斑马纹
          ctx.fillRect(tableX, rowY, tableWidth, rowHeight);
        }
        
        // 绘制舞种背景色
        if (!isCollective) {
          const danceColor = DANCE_COLOR_MAP[song.danceType] || 'FFFFFF';
          ctx.fillStyle = `#${danceColor}`;
          ctx.fillRect(tableX + colWidths[0], rowY, colWidths[1], rowHeight);
        }
        
        // 绘制文字
        ctx.fillStyle = '#333333';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // 序号
        ctx.fillText(String(rowIndex + 1), tableX + colWidths[0] / 2, rowY + rowHeight / 2);
        
        // 舞种
        ctx.fillText(song.danceType, tableX + colWidths[0] + colWidths[1] / 2, rowY + rowHeight / 2);
        
        // 歌名（居中）- 单行显示完整歌名
        ctx.fillText(song.title, tableX + colWidths[0] + colWidths[1] + colWidths[2] / 2, rowY + rowHeight / 2);
        
        // 歌手（居中）- 单行显示完整歌手名
        ctx.fillText(song.artist, tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] / 2, rowY + rowHeight / 2);
      });
      
      // 绘制表格边框
      ctx.strokeStyle = '#CCCCCC';
      ctx.lineWidth = 1;
      ctx.strokeRect(tableX, tableY, tableWidth, tableHeight);
      
      // 绘制列分隔线
      ctx.beginPath();
      colX = tableX;
      for (let i = 0; i < colWidths.length - 1; i++) {
        colX += colWidths[i];
        ctx.moveTo(colX, tableY);
        ctx.lineTo(colX, tableY + tableHeight);
      }
      ctx.stroke();
      
      // 绘制行分隔线
      ctx.beginPath();
      for (let i = 0; i <= songs.length; i++) {
        const y = tableY + headerHeight + i * rowHeight;
        ctx.moveTo(tableX, y);
        ctx.lineTo(tableX + tableWidth, y);
      }
      ctx.stroke();
      
      // 导出为PNG
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('生成PNG失败'));
        }
      }, 'image/png');
      
    } catch (error) {
      reject(error);
    }
  });
}

export async function exportSingleMp3(song: Song, index: number): Promise<void> {
  if (!song.file) return;
  const newFileName = generateFileName(song, index);
  const arrayBuffer = await song.file.arrayBuffer();
  const blob = new Blob([arrayBuffer], { type: 'audio/mpeg' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = newFileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * 合并多个音频文件，在歌曲之间添加0.5秒空隙
 */
export async function mergeMp3Files(songs: Song[]): Promise<Blob> {
  // 使用Web Audio API解码和合并音频
  const audioContext = createAudioContext();
  
  try {
    // 解码所有歌曲
    const decodedBuffers: AudioBuffer[] = [];
    
    for (const song of songs) {
      if (!song.file) continue;
      
      const arrayBuffer = await song.file.arrayBuffer();
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
      decodedBuffers.push(audioBuffer);
    }
    
    if (decodedBuffers.length === 0) {
      throw new Error('没有可合并的音频文件');
    }
    
    // 计算总长度（包括每首歌之间的0.5秒空隙）
    const gapDuration = 0.5; // 0.5秒空隙
    const totalDuration = decodedBuffers.reduce((total, buffer) => total + buffer.duration, 0) + (decodedBuffers.length - 1) * gapDuration;
    
    // 创建一个新的音频缓冲区
    const mergedBuffer = audioContext.createBuffer(
      2, // 立体声
      Math.ceil(totalDuration * audioContext.sampleRate),
      audioContext.sampleRate
    );
    
    // 复制音频数据到新缓冲区
    let offset = 0;
    for (let i = 0; i < decodedBuffers.length; i++) {
      const buffer = decodedBuffers[i];
      
      // 复制左声道
      const leftChannel = mergedBuffer.getChannelData(0);
      const bufferLeft = buffer.getChannelData(0);
      leftChannel.set(bufferLeft, offset);
      
      // 复制右声道
      const rightChannel = mergedBuffer.getChannelData(1);
      const bufferRight = buffer.getChannelData(1);
      rightChannel.set(bufferRight, offset);
      
      // 移动偏移量（包括1秒空隙）
      offset += buffer.length + Math.ceil(gapDuration * audioContext.sampleRate);
    }
    
    // 转换为MP3格式
    const mp3Blob = await encodeAudioBufferToMp3(mergedBuffer);
    return mp3Blob;
  } finally {
    audioContext.close();
  }
}

/**
 * 将AudioBuffer转换为MP3格式
 */
async function encodeAudioBufferToMp3(audioBuffer: AudioBuffer): Promise<Blob> {
  const lamejs = await initLamejs();
  
  // 如果 lamejs 加载失败，使用 WAV 格式作为备用
  if (!lamejs || !lamejs.Mp3Encoder) {
    console.warn('lamejs not available, falling back to WAV format');
    return encodeAudioBufferToWav(audioBuffer);
  }
  
  try {
    const sampleRate = audioBuffer.sampleRate;
    const numChannels = audioBuffer.numberOfChannels;
    const mp3Encoder = new lamejs.Mp3Encoder(numChannels, sampleRate, 128); // 128 kbps
    
    const leftChannel = audioBuffer.getChannelData(0);
    const rightChannel = numChannels > 1 ? audioBuffer.getChannelData(1) : leftChannel;
    
    // 转换为16位整数
    const leftInt16 = convertFloat32ToInt16(leftChannel);
    const rightInt16 = convertFloat32ToInt16(rightChannel);
    
    const mp3Data = [];
    const blockSize = 1152; // lamejs的块大小
    
    for (let i = 0; i < leftInt16.length; i += blockSize) {
      const leftBlock = leftInt16.subarray(i, i + blockSize);
      const rightBlock = rightInt16.subarray(i, i + blockSize);
      
      const mp3buf = mp3Encoder.encodeBuffer(leftBlock, rightBlock);
      if (mp3buf.length > 0) {
        mp3Data.push(new Int8Array(mp3buf));
      }
    }
    
    // 刷新编码器
    const mp3buf = mp3Encoder.flush();
    if (mp3buf.length > 0) {
      mp3Data.push(new Int8Array(mp3buf));
    }
    
    // 合并所有MP3数据
    const totalLength = mp3Data.reduce((sum, array) => sum + array.length, 0);
    const result = new Uint8Array(totalLength);
    let offset = 0;
    for (const array of mp3Data) {
      result.set(array, offset);
      offset += array.length;
    }
    
    return new Blob([result], { type: 'audio/mp3' });
  } catch (error) {
    console.error('MP3 encoding failed:', error);
    // 如果 MP3 编码失败，使用 WAV 作为备用
    return encodeAudioBufferToWav(audioBuffer);
  }
}

/**
 * 将AudioBuffer转换为WAV格式（备用）
 */
async function encodeAudioBufferToWav(audioBuffer: AudioBuffer): Promise<Blob> {
  const numOfChan = audioBuffer.numberOfChannels;
  const length = audioBuffer.length * numOfChan * 2;
  const result = new ArrayBuffer(44 + length);
  const view = new DataView(result);
  
  // RIFF 标识符
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + length, true);
  writeString(view, 8, 'WAVE');
  
  // fmt 子块
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM 格式
  view.setUint16(22, numOfChan, true);
  view.setUint32(24, audioBuffer.sampleRate, true);
  view.setUint32(28, audioBuffer.sampleRate * 2 * numOfChan, true);
  view.setUint16(32, numOfChan * 2, true); // 每采样字节数
  view.setUint16(34, 16, true); // 位深度
  
  // data 子块
  writeString(view, 36, 'data');
  view.setUint32(40, length, true);
  
  // 写入音频数据
  let offset = 44;
  const channels = [];
  for (let i = 0; i < numOfChan; i++) {
    channels.push(audioBuffer.getChannelData(i));
  }
  
  for (let i = 0; i < audioBuffer.length; i++) {
    for (let j = 0; j < numOfChan; j++) {
      const sample = Math.max(-1, Math.min(1, channels[j][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
      offset += 2;
    }
  }
  
  return new Blob([result], { type: 'audio/wav' });
}

function writeString(view: DataView, offset: number, string: string): void {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

/**
 * 将Float32音频数据转换为Int16
 */
function convertFloat32ToInt16(buffer: Float32Array): Int16Array {
  const result = new Int16Array(buffer.length);
  for (let i = 0; i < buffer.length; i++) {
    const sample = buffer[i];
    result[i] = sample < -1 ? -32768 : sample > 1 ? 32767 : sample * 32768;
  }
  return result;
}
