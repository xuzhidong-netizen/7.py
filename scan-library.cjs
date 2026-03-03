const fs = require('fs');
const path = require('path');
const mm = require('music-metadata');

const LIBRARY_PATH = './past_playlist';
const OUTPUT_PATH = './public/library.json';

function parseFileName(fileName) {
  // 移除扩展名
  const nameWithoutExt = fileName.replace(/\.[^/.]+$/, '');
  
  // 尝试匹配格式：序号-歌名-歌手-舞种 或 歌名-歌手-舞种
  const parts = nameWithoutExt.split('-').map(p => p.trim()).filter(p => p);
  
  if (parts.length === 0) {
    return { title: nameWithoutExt, artist: '未知歌手', danceType: '未知' };
  }
  
  let index = undefined;
  let title = '';
  let artist = '未知歌手';
  let danceType = '未知';
  
  // 检查第一部分是否是序号（纯数字）
  let startIdx = 0;
  if (parts.length >= 2 && /^\d+$/.test(parts[0])) {
    index = parseInt(parts[0], 10);
    startIdx = 1;
  }
  
  // 检查最后一部分是否是舞种
  let endIdx = parts.length;
  const lastPart = parts[parts.length - 1];
  const danceTypes = ['慢四', '平四', '并四', '伦巴', '吉特巴', '快三', '中三', '慢三', '华尔兹', '维也纳', '64步', '32步', '16步', '恰恰', '兔子舞', '蒙古舞', '阿拉伯之夜'];
  if (danceTypes.includes(lastPart)) {
    danceType = lastPart;
    endIdx = parts.length - 1;
  }
  
  const middleParts = parts.slice(startIdx, endIdx);
  
  if (middleParts.length === 0) {
    title = nameWithoutExt;
  } else if (middleParts.length === 1) {
    title = middleParts[0];
  } else if (middleParts.length === 2) {
    title = middleParts[0];
    artist = middleParts[1];
  } else {
    title = middleParts.slice(0, -1).join('-');
    artist = middleParts[middleParts.length - 1];
  }
  
  return { index, title, artist, danceType };
}

async function scanLibrary() {
  console.log('正在扫描曲库...');
  
  try {
    // 检查文件夹是否存在
    if (!fs.existsSync(LIBRARY_PATH)) {
      console.error(`文件夹不存在: ${LIBRARY_PATH}`);
      process.exit(1);
    }
    
    // 读取文件夹内容
    const files = fs.readdirSync(LIBRARY_PATH);
    const songs = [];
    
    for (const file of files) {
      const filePath = path.join(LIBRARY_PATH, file);
      const stat = fs.statSync(filePath);
      
      if (stat.isFile() && file.match(/\.(mp3|wav|flac|m4a|ogg)$/i)) {
        const parsedInfo = parseFileName(file);
        
        // 尝试解析元数据
        let duration = 0;
        try {
          const metadata = await mm.parseFile(filePath);
          duration = metadata.format.duration || 0;
        } catch (e) {
          console.log(`无法解析 ${file} 的元数据`);
        }
        
        songs.push({
          id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          title: parsedInfo.title,
          artist: parsedInfo.artist,
          danceType: parsedInfo.danceType,
          originalIndex: parsedInfo.index,
          fileName: file,
          duration: duration,
          durationFormatted: formatDuration(duration),
          source: 'local'
        });
        
        const indexStr = parsedInfo.index !== undefined ? `[${parsedInfo.index}] ` : '';
        console.log(`已扫描: ${indexStr}${parsedInfo.title} - ${parsedInfo.artist} (${parsedInfo.danceType})`);
      }
    }
    
    // 确保public目录存在
    const publicDir = path.dirname(OUTPUT_PATH);
    if (!fs.existsSync(publicDir)) {
      fs.mkdirSync(publicDir, { recursive: true });
    }
    
    // 保存到JSON文件
    fs.writeFileSync(OUTPUT_PATH, JSON.stringify(songs, null, 2));
    
    console.log(`\n扫描完成！共找到 ${songs.length} 首歌曲`);
    console.log(`数据已保存到: ${OUTPUT_PATH}`);
    
    // 统计舞种
    const danceTypeCount = {};
    songs.forEach(song => {
      danceTypeCount[song.danceType] = (danceTypeCount[song.danceType] || 0) + 1;
    });
    
    console.log('\n舞种统计:');
    Object.entries(danceTypeCount)
      .sort((a, b) => b[1] - a[1])
      .forEach(([danceType, count]) => {
        console.log(`  ${danceType}: ${count}首`);
      });
    
  } catch (error) {
    console.error('扫描失败:', error);
    process.exit(1);
  }
}

function formatDuration(seconds) {
  if (!seconds || isNaN(seconds)) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

scanLibrary();
