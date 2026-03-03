import { useCallback, useState } from 'react';
import { Upload, FileMusic, X, Library } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LibrarySongSelector } from './LibrarySongSelector';
import type { Song } from '@/types';

interface FileUploaderProps {
  onMusicFilesSelect: (files: File[]) => void;
  onLibraryFilesSelect: (files: File[]) => void;
  onLibrarySongsSelect?: (songs: Song[]) => void;
  selectedMusicFiles: File[];
  selectedLibraryFiles: File[];
  librarySongs?: Song[];
}

export const FileUploader: React.FC<FileUploaderProps> = ({
  onMusicFilesSelect,
  onLibraryFilesSelect,
  onLibrarySongsSelect,
  selectedMusicFiles,
  selectedLibraryFiles,
  librarySongs = [],
}) => {
  const [isDraggingMusic, setIsDraggingMusic] = useState(false);
  const [isDraggingLibrary, setIsDraggingLibrary] = useState(false);
  const [showLibrarySelector, setShowLibrarySelector] = useState(false);

  const handleMusicDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDraggingMusic(false);
      const files = Array.from(e.dataTransfer.files).filter((file) =>
        isAudioFile(file)
      );
      onMusicFilesSelect([...selectedMusicFiles, ...files]);
    },
    [onMusicFilesSelect, selectedMusicFiles]
  );

  const handleMusicInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []).filter((file) =>
        isAudioFile(file)
      );
      onMusicFilesSelect([...selectedMusicFiles, ...files]);
    },
    [onMusicFilesSelect, selectedMusicFiles]
  );

  const removeMusicFile = (index: number) => {
    const newFiles = [...selectedMusicFiles];
    newFiles.splice(index, 1);
    onMusicFilesSelect(newFiles);
  };

  const handleLibraryDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDraggingLibrary(false);
      const files = Array.from(e.dataTransfer.files).filter((file) =>
        isAudioFile(file)
      );
      onLibraryFilesSelect(files);
    },
    [onLibraryFilesSelect]
  );

  const handleLibraryInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []).filter((file) =>
        isAudioFile(file)
      );
      onLibraryFilesSelect(files);
    },
    [onLibraryFilesSelect]
  );

  const removeLibraryFile = (index: number) => {
    const newFiles = [...selectedLibraryFiles];
    newFiles.splice(index, 1);
    onLibraryFilesSelect(newFiles);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* 曲库文件上传 */}
      <Card className="p-6 md:col-span-2">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Library className="w-5 h-5 text-purple-500" />
          上传曲库文件
        </h3>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingLibrary(true);
          }}
          onDragLeave={() => setIsDraggingLibrary(false)}
          onDrop={handleLibraryDrop}
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            isDraggingLibrary
              ? 'border-purple-500 bg-purple-50'
              : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <p className="text-gray-600 mb-2">拖拽曲库音乐文件到此处</p>
          <p className="text-sm text-gray-400 mb-4">支持 MP3, FLAC, WAV, AAC 等格式</p>
          <input
            type="file"
            accept=".mp3,.flac,.wav,.aac,.ogg,.m4a,.wma"
            multiple
            onChange={handleLibraryInput}
            className="hidden"
            id="library-input"
          />
          <Button
            variant="outline"
            onClick={() => document.getElementById('library-input')?.click()}
          >
            选择文件
          </Button>
        </div>

        {/* 已选曲库文件列表 */}
        {selectedLibraryFiles.length > 0 && (
          <div className="mt-4 max-h-48 overflow-y-auto">
            <p className="text-sm text-gray-500 mb-2">
              已选择 {selectedLibraryFiles.length} 个曲库文件
            </p>
            <div className="space-y-2">
              {selectedLibraryFiles.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded text-sm"
                >
                  <span className="truncate flex-1">{file.name}</span>
                  <button
                    onClick={() => removeLibraryFile(index)}
                    className="text-red-500 hover:text-red-700 ml-2"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* 本次歌单固定歌曲 */}
      <Card className="p-6 md:col-span-2">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <FileMusic className="w-5 h-5 text-blue-500" />
          本次歌单固定歌曲
        </h3>
        
        {/* 操作按钮区 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <Button
            onClick={() => document.getElementById('music-input')?.click()}
            className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white"
          >
            <Upload className="w-4 h-4 mr-2" />
            上传新文件
          </Button>
          <Button
            variant="outline"
            className="border-blue-500 text-blue-500 hover:bg-blue-50"
            onClick={() => setShowLibrarySelector(true)}
            disabled={librarySongs.length === 0}
          >
            <Library className="w-4 h-4 mr-2" />
            从曲库选择
          </Button>
        </div>
        
        {/* 拖拽区域 */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingMusic(true);
          }}
          onDragLeave={() => setIsDraggingMusic(false)}
          onDrop={handleMusicDrop}
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-all duration-300 ${
            isDraggingMusic
              ? 'border-blue-500 bg-blue-50 scale-105'
              : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
          }`}
        >
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
              <Upload className="w-8 h-8 text-blue-500" />
            </div>
            <h4 className="text-lg font-medium text-gray-800 mb-2">拖拽音乐文件到此处</h4>
            <p className="text-sm text-gray-500 mb-4">支持 MP3, FLAC, WAV, AAC 等格式</p>
            <p className="text-xs text-gray-400">或点击上方按钮选择文件</p>
          </div>
          <input
            type="file"
            accept=".mp3,.flac,.wav,.aac,.ogg,.m4a,.wma"
            multiple
            onChange={handleMusicInput}
            className="hidden"
            id="music-input"
          />
        </div>

        {/* 已选音乐文件列表 */}
        {selectedMusicFiles.length > 0 && (
          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium text-gray-700">已添加的歌曲 ({selectedMusicFiles.length})</h4>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-gray-500 hover:text-gray-700"
                onClick={() => onMusicFilesSelect([])}
              >
                清空
              </Button>
            </div>
            <div className="max-h-64 overflow-y-auto rounded-lg border border-gray-200">
              <div className="divide-y divide-gray-200">
                {selectedMusicFiles.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <div className="w-8 h-8 bg-blue-100 rounded flex items-center justify-center">
                        <FileMusic className="w-4 h-4 text-blue-500" />
                      </div>
                      <span className="truncate font-medium text-gray-800">{file.name}</span>
                    </div>
                    <button
                      onClick={() => removeMusicFile(index)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors"
                      title="删除"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Card>

      <LibrarySongSelector
        open={showLibrarySelector}
        onOpenChange={setShowLibrarySelector}
        librarySongs={librarySongs}
        onSelect={(selectedSongs) => {
          if (onLibrarySongsSelect) {
            onLibrarySongsSelect(selectedSongs);
          }
        }}
      />
    </div>
  );
};

function isAudioFile(file: File): boolean {
  const audioExtensions = ['.mp3', '.flac', '.wav', '.aac', '.ogg', '.m4a', '.wma'];
  const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
  return audioExtensions.includes(ext);
}
