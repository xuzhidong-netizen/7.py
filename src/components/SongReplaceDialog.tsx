import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DanceTypeBadge } from './DanceTypeBadge';
import type { Song } from '@/types';

interface SongReplaceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  librarySongs: Song[];
  onReplace: (song: Song) => void;
  currentSong: Song | null;
}

export function SongReplaceDialog({
  open,
  onOpenChange,
  librarySongs,
  onReplace,
  currentSong,
}: SongReplaceDialogProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);

  const filteredSongs = librarySongs.filter(song => {
    const searchLower = searchTerm.toLowerCase();
    return (
      song.title.toLowerCase().includes(searchLower) ||
      song.artist.toLowerCase().includes(searchLower) ||
      song.danceType.toLowerCase().includes(searchLower)
    );
  });

  const handleSelectSong = (song: Song) => {
    setSelectedSong(song);
  };

  const handleReplace = () => {
    if (selectedSong) {
      onReplace(selectedSong);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>替换歌曲</DialogTitle>
        </DialogHeader>
        
        {currentSong && (
          <div className="mb-4 p-3 bg-gray-50 rounded-md">
            <h4 className="font-medium mb-2">当前歌曲</h4>
            <div className="flex items-center gap-3">
              <div>
                <div className="font-medium">{currentSong.title}</div>
                <div className="text-sm text-gray-600">{currentSong.artist}</div>
                <div className="text-sm text-gray-500">{currentSong.durationFormatted}</div>
              </div>
              <DanceTypeBadge danceType={currentSong.danceType} />
            </div>
          </div>
        )}
        
        <div className="mb-4">
          <Label htmlFor="search">搜索曲库歌曲</Label>
          <Input
            id="search"
            placeholder="输入歌曲名、歌手或舞种"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="mt-1"
          />
        </div>
        
        <div className="max-h-64 overflow-y-auto border rounded-md">
          <table className="w-full">
            <thead className="bg-gray-100 sticky top-0">
              <tr>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-600">歌曲名</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-600">歌手</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-600">舞种</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-600">时长</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredSongs.map((song) => (
                <tr
                  key={song.id}
                  className={`hover:bg-gray-50 cursor-pointer ${selectedSong?.id === song.id ? 'bg-blue-50' : ''}`}
                  onClick={() => handleSelectSong(song)}
                >
                  <td className="px-4 py-2">{song.title}</td>
                  <td className="px-4 py-2 text-sm text-gray-600">{song.artist}</td>
                  <td className="px-4 py-2">
                    <DanceTypeBadge danceType={song.danceType} size="sm" />
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-500">{song.durationFormatted}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            onClick={handleReplace}
            disabled={!selectedSong}
            className="bg-purple-500 hover:bg-purple-600"
          >
            替换
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
