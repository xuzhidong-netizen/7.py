import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Song, DanceType, DanceCategory } from '@/types';
import { 
  JIAXING_DANCES, 
  LASHOU_DANCES, 
  JITI_DANCES, 
  OTHER_DANCES,
  DANCE_TYPE_COLORS,
  getDanceCategory
} from '@/types';

interface SongEditDialogProps {
  song: Song | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (updatedSong: Song) => void;
}

// 大类选项
const CATEGORIES: { value: DanceCategory; label: string; color: string }[] = [
  { value: '架型舞', label: '架型舞', color: 'bg-blue-500' },
  { value: '拉手舞', label: '拉手舞', color: 'bg-orange-500' },
  { value: '集体舞', label: '集体舞', color: 'bg-gray-500' },
  { value: '其他', label: '其他', color: 'bg-red-400' },
];

export function SongEditDialog({ song, open, onOpenChange, onSave }: SongEditDialogProps) {
  const [editedSong, setEditedSong] = useState<Partial<Song>>(() =>
    song
      ? {
          title: song.title,
          artist: song.artist,
          danceType: song.danceType,
          originalIndex: song.originalIndex,
        }
      : {}
  );
  const [selectedCategory, setSelectedCategory] = useState<DanceCategory>(() =>
    song ? getDanceCategory(song.danceType) : '其他'
  );

  const handleSave = () => {
    if (!song) return;
    
    onSave({
      ...song,
      title: editedSong.title || song.title,
      artist: editedSong.artist || song.artist,
      danceType: (editedSong.danceType as DanceType) || song.danceType,
      originalIndex: editedSong.originalIndex,
    });
    onOpenChange(false);
  };

  const handleCategoryChange = (category: DanceCategory) => {
    setSelectedCategory(category);
    // 自动选择该类别下的第一个舞种
    let defaultDance: DanceType;
    switch (category) {
      case '架型舞':
        defaultDance = JIAXING_DANCES[0];
        break;
      case '拉手舞':
        defaultDance = LASHOU_DANCES[0];
        break;
      case '集体舞':
        defaultDance = JITI_DANCES[0];
        break;
      default:
        defaultDance = OTHER_DANCES[0];
    }
    setEditedSong({ ...editedSong, danceType: defaultDance });
  };

  const getDancesByCategory = (category: DanceCategory): DanceType[] => {
    switch (category) {
      case '架型舞':
        return JIAXING_DANCES;
      case '拉手舞':
        return LASHOU_DANCES;
      case '集体舞':
        return JITI_DANCES;
      default:
        return OTHER_DANCES;
    }
  };

  if (!song) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>编辑歌曲信息</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          {/* 文件名显示（只读） */}
          <div className="space-y-2">
            <Label className="text-xs text-gray-500">原文件名</Label>
            <Input value={song.fileName} disabled className="bg-gray-50 text-xs" />
          </div>
          
          {/* 序号 */}
          <div className="space-y-2">
            <Label htmlFor="index">序号</Label>
            <Input
              id="index"
              type="number"
              value={editedSong.originalIndex || ''}
              onChange={(e) => setEditedSong({
                ...editedSong,
                originalIndex: e.target.value ? parseInt(e.target.value) : undefined
              })}
              placeholder="可选"
            />
          </div>
          
          {/* 歌曲名 */}
          <div className="space-y-2">
            <Label htmlFor="title">歌曲名</Label>
            <Input
              id="title"
              value={editedSong.title || ''}
              onChange={(e) => setEditedSong({ ...editedSong, title: e.target.value })}
              placeholder="输入歌曲名"
            />
          </div>
          
          {/* 歌手 */}
          <div className="space-y-2">
            <Label htmlFor="artist">歌手</Label>
            <Input
              id="artist"
              value={editedSong.artist || ''}
              onChange={(e) => setEditedSong({ ...editedSong, artist: e.target.value })}
              placeholder="输入歌手名"
            />
          </div>
          
          {/* 舞种选择 - 大类 */}
          <div className="space-y-2">
            <Label>舞种大类</Label>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => handleCategoryChange(cat.value)}
                  className={`p-2 rounded-lg border-2 text-sm font-medium transition-all ${
                    selectedCategory === cat.value
                      ? `border-${cat.color.replace('bg-', '')} bg-opacity-20 ${cat.color.replace('bg-', 'bg-')}`
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  style={{
                    backgroundColor: selectedCategory === cat.value 
                      ? getCategoryColor(cat.value) + '33'
                      : undefined,
                    borderColor: selectedCategory === cat.value 
                      ? getCategoryColor(cat.value)
                      : undefined,
                  }}
                >
                  <span 
                    className="w-3 h-3 rounded-full inline-block mr-2"
                    style={{ backgroundColor: getCategoryColor(cat.value) }}
                  />
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
          
          {/* 舞种选择 - 小类 */}
          <div className="space-y-2">
            <Label>具体舞种</Label>
            <Select
              value={editedSong.danceType}
              onValueChange={(value) => setEditedSong({ ...editedSong, danceType: value as DanceType })}
            >
              <SelectTrigger>
                <SelectValue placeholder="选择舞种" />
              </SelectTrigger>
              <SelectContent>
                {getDancesByCategory(selectedCategory).map((dance) => (
                  <SelectItem key={dance} value={dance}>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: `#${DANCE_TYPE_COLORS[dance]}` }}
                      />
                      {dance}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={handleSave} className="bg-gradient-to-r from-purple-500 to-pink-500">
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function getCategoryColor(category: DanceCategory): string {
  switch (category) {
    case '架型舞':
      return '#3B82F6'; // 蓝色
    case '拉手舞':
      return '#F97316'; // 橙色
    case '集体舞':
      return '#6B7280'; // 灰色
    default:
      return '#F87171'; // 浅红色
  }
}
