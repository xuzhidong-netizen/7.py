import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { DanceTypeBadge } from './DanceTypeBadge';
import type { Song } from '@/types';

interface LibrarySongSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  librarySongs: Song[];
  onSelect: (selectedSongs: Song[]) => void;
}

export function LibrarySongSelector({
  open,
  onOpenChange,
  librarySongs,
  onSelect,
}: LibrarySongSelectorProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const filteredSongs = librarySongs.filter(song => {
    const searchLower = searchTerm.toLowerCase();
    return (
      song.title.toLowerCase().includes(searchLower) ||
      song.artist.toLowerCase().includes(searchLower) ||
      song.danceType.toLowerCase().includes(searchLower)
    );
  });

  const handleToggleSong = (songId: string) => {
    const newSelectedIds = new Set(selectedIds);
    if (newSelectedIds.has(songId)) {
      newSelectedIds.delete(songId);
    } else {
      newSelectedIds.add(songId);
    }
    setSelectedIds(newSelectedIds);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === filteredSongs.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredSongs.map(song => song.id)));
    }
  };

  const handleConfirm = () => {
    const selectedSongs = librarySongs.filter(song => selectedIds.has(song.id));
    onSelect(selectedSongs);
    setSelectedIds(new Set());
    onOpenChange(false);
  };

  const handleCancel = () => {
    setSelectedIds(new Set());
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleCancel}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>从曲库选择歌曲</DialogTitle>
        </DialogHeader>
        
        <div className="mb-4">
          <Input
            placeholder="搜索歌曲名、歌手或舞种"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex items-center gap-2 mb-2">
          <Checkbox
            id="selectAll"
            checked={selectedIds.size === filteredSongs.length && filteredSongs.length > 0}
            onCheckedChange={handleSelectAll}
          />
          <Label htmlFor="selectAll" className="text-sm cursor-pointer">
            全选 ({selectedIds.size}/{filteredSongs.length})
          </Label>
        </div>
        
        <div className="flex-1 overflow-y-auto border rounded-md">
          <table className="w-full">
            <thead className="bg-gray-100 sticky top-0">
              <tr>
                <th className="px-3 py-2 text-left text-sm font-medium text-gray-600 w-10">选择</th>
                <th className="px-3 py-2 text-left text-sm font-medium text-gray-600">歌曲名</th>
                <th className="px-3 py-2 text-left text-sm font-medium text-gray-600">歌手</th>
                <th className="px-3 py-2 text-left text-sm font-medium text-gray-600">舞种</th>
                <th className="px-3 py-2 text-left text-sm font-medium text-gray-600">时长</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredSongs.map((song) => (
                <tr
                  key={song.id}
                  className={`hover:bg-gray-50 ${selectedIds.has(song.id) ? 'bg-blue-50' : ''}`}
                >
                  <td className="px-3 py-2">
                    <Checkbox
                      checked={selectedIds.has(song.id)}
                      onCheckedChange={() => handleToggleSong(song.id)}
                    />
                  </td>
                  <td className="px-3 py-2">{song.title}</td>
                  <td className="px-3 py-2 text-sm text-gray-600">{song.artist}</td>
                  <td className="px-3 py-2">
                    <DanceTypeBadge danceType={song.danceType} size="sm" />
                  </td>
                  <td className="px-3 py-2 text-sm text-gray-500">{song.durationFormatted}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={handleCancel}>
            取消
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={selectedIds.size === 0}
            className="bg-blue-500 hover:bg-blue-600"
          >
            确认选择 ({selectedIds.size}首)
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
