import * as XLSX from 'xlsx';
import type { Song } from '@/types';
import { DANCE_TYPE_COLORS } from '@/types';

export function exportPlaylistToExcel(songs: Song[], fileName: string = '舞会歌单.xlsx'): void {
  const data = songs.map((song, index) => ({
    '序号': index + 1,
    '原序号': song.originalIndex || '',
    '歌曲名': song.title,
    '歌手': song.artist,
    '时长': song.durationFormatted,
    '舞种': song.danceType,
    '文件名': song.fileName,
  }));
  
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(data);
  
  ws['!cols'] = [
    { wch: 8 }, { wch: 8 }, { wch: 30 }, { wch: 20 },
    { wch: 10 }, { wch: 15 }, { wch: 40 },
  ];
  
  for (let i = 0; i < songs.length; i++) {
    const cellRef = `F${i + 2}`;
    const cell = ws[cellRef];
    if (cell) {
      const color = DANCE_TYPE_COLORS[songs[i].danceType];
      if (color) {
        cell.s = {
          fill: { patternType: 'solid', fgColor: { rgb: color } },
          font: { bold: true },
          alignment: { horizontal: 'center', vertical: 'center' },
        };
      }
    }
  }
  
  const headerCols = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  for (let i = 0; i < headerCols.length; i++) {
    const cellRef = `${headerCols[i]}1`;
    const cell = ws[cellRef];
    if (cell) {
      cell.s = {
        font: { bold: true, color: { rgb: 'FFFFFF' } },
        fill: { patternType: 'solid', fgColor: { rgb: '4472C4' } },
        alignment: { horizontal: 'center', vertical: 'center' },
      };
    }
  }
  
  XLSX.utils.book_append_sheet(wb, ws, '歌单');
  
  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbout], { type: 'application/octet-stream' });
  
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseExcelFile(file: File): Promise<Array<Record<string, unknown>>> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        if (!data) {
          reject(new Error('读取文件失败'));
          return;
        }
        
        const workbook = XLSX.read(data, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet);
        resolve(jsonData);
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = (error) => reject(error);
    reader.readAsBinaryString(file);
  });
}
