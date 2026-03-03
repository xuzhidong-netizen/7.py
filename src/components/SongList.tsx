import { useState, Fragment } from 'react';
import { Music, AlertCircle, CheckCircle, Edit2, GripVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { Song, SortRulesConfig } from '@/types';
import { DanceTypeBadge } from './DanceTypeBadge';
import { validatePlaylist } from '@/utils/playlistSorter';
import { SongEditDialog } from './SongEditDialog';

interface SongListProps {
  songs: Song[];
  onRemoveSong?: (index: number) => void;
  onReorderSongs?: (songs: Song[]) => void;
  onEditSong?: (index: number, song: Song) => void;
  onReplaceSong?: (index: number) => void;
  showValidation?: boolean;
  rules?: SortRulesConfig;
  title?: string;
}

export function SongList({
  songs,
  onRemoveSong,
  onReorderSongs,
  onEditSong,
  onReplaceSong,
  showValidation = false,
  rules,
  title = '歌单列表',
}: SongListProps) {
  const [showValidationPanel, setShowValidationPanel] = useState(false);
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number>(-1);
  
  // 拖拽状态
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const validation = showValidation && rules ? validatePlaylist(songs, rules) : null;

  const handleEdit = (song: Song, index: number) => {
    setEditingSong(song);
    setEditingIndex(index);
    setEditDialogOpen(true);
  };

  const handleSaveEdit = (updatedSong: Song) => {
    if (onEditSong && editingIndex >= 0) {
      onEditSong(editingIndex, updatedSong);
    }
  };

  // 拖拽开始
  const handleDragStart = (index: number) => {
    if (!onReorderSongs) return;
    setDraggedIndex(index);
  };

  // 拖拽经过
  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (!onReorderSongs || draggedIndex === null) return;
    setDragOverIndex(index);
  };

  // 拖拽离开
  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  // 拖拽放下
  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (!onReorderSongs || draggedIndex === null) return;
    
    if (draggedIndex !== dropIndex) {
      const newSongs = [...songs];
      const [removed] = newSongs.splice(draggedIndex, 1);
      newSongs.splice(dropIndex, 0, removed);
      onReorderSongs(newSongs);
    }
    
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  // 拖拽结束
  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  if (songs.length === 0) {
    return (
      <Card className="p-8 text-center">
        <Music className="w-12 h-12 mx-auto mb-4 text-gray-300" />
        <p className="text-gray-500">暂无歌曲</p>
        <p className="text-sm text-gray-400 mt-1">请先上传音乐文件</p>
      </Card>
    );
  }

  return (
    <>
      <Card className="overflow-hidden">
        <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">{title}</h3>
            <p className="text-sm text-gray-500">共 {songs.length} 首歌曲</p>
          </div>
          {showValidation && validation && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowValidationPanel(!showValidationPanel)}
              className={validation.valid ? 'text-green-600' : 'text-amber-600'}
            >
              {validation.valid ? (
                <CheckCircle className="w-4 h-4 mr-2" />
              ) : (
                <AlertCircle className="w-4 h-4 mr-2" />
              )}
              {validation.valid ? '符合规则' : '规则检查'}
            </Button>
          )}
        </div>

        {showValidationPanel && validation && (
          <div className={`p-4 border-b ${validation.valid ? 'bg-green-50' : 'bg-amber-50'}`}>
            <h4 className="font-medium mb-2">
              {validation.valid ? '✅ 歌单符合所有规则' : '⚠️ 发现以下问题：'}
            </h4>
            {!validation.valid && (
              <ul className="text-sm space-y-1">
                {validation.violations.map((violation, idx) => (
                  <li key={idx} className="text-amber-700">
                    • {violation}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="max-h-96 overflow-y-auto">
          <table className="w-full">
            <thead className="bg-gray-100 sticky top-0">
              <tr>
                <th className="px-2 py-3 text-left text-sm font-medium text-gray-600 w-8"></th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 w-12">序号</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">歌曲名</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">歌手</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 w-20">时长</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 w-24">舞种</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-gray-600 w-24">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {songs.map((song, index) => (
                <Fragment key={song.id}>
                  <tr
                    draggable={!!onReorderSongs}
                    onDragStart={() => handleDragStart(index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, index)}
                    onDragEnd={handleDragEnd}
                    className={`hover:bg-gray-50 transition-colors cursor-move ${
                      index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'
                    } ${draggedIndex === index ? 'opacity-50' : ''} ${
                      dragOverIndex === index && draggedIndex !== index ? 'bg-blue-100 border-t-2 border-blue-500' : ''
                    }`}
                  >
                    <td className="px-2 py-3">
                      {onReorderSongs && (
                        <GripVertical className="w-4 h-4 text-gray-400" />
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {song.originalIndex !== undefined ? (
                        <span className="font-medium text-blue-600">{song.originalIndex}</span>
                      ) : (
                        index + 1
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{song.title}</div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{song.artist}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{song.durationFormatted}</td>
                    <td className="px-4 py-3">
                      <DanceTypeBadge danceType={song.danceType} size="sm" />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {song.isEmptySlot ? (
                          <button
                            className="p-1 hover:bg-green-100 text-green-500 rounded"
                            onClick={() => {
                              const input = document.createElement('input');
                              input.type = 'file';
                              input.accept = '.mp3,.flac,.wav,.aac,.ogg,.m4a,.wma';
                              input.onchange = async (e) => {
                                const files = Array.from((e.target as HTMLInputElement).files || []);
                                if (files.length > 0) {
                                  alert('请通过左侧的"上传音乐文件"功能添加集体舞歌曲');
                                }
                              };
                              input.click();
                            }}
                          >
                            +
                          </button>
                        ) : (
                          <>
                            {onEditSong && (
                              <button
                                onClick={() => handleEdit(song, index)}
                                className="p-1 hover:bg-blue-100 text-blue-500 rounded"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                            )}
                            {onReplaceSong && (
                              <button
                                onClick={() => onReplaceSong(index)}
                                className="p-1 hover:bg-purple-100 text-purple-500 rounded"
                                title="替换歌曲"
                              >
                                ↓
                              </button>
                            )}
                            {onRemoveSong && (
                              <button
                                onClick={() => onRemoveSong(index)}
                                className="p-1 hover:bg-red-100 text-red-500 rounded"
                              >
                                ×
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <SongEditDialog
        key={editingSong ? `${editingSong.id}-${editDialogOpen ? 'open' : 'closed'}` : 'song-edit-dialog'}
        song={editingSong}
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onSave={handleSaveEdit}
      />
    </>
  );
}
