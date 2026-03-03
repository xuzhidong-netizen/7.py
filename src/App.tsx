import { useState, useCallback, useEffect } from 'react';
import { 
  Music, 
  FileDown, 
  Sparkles, 
  RotateCcw, 
  AlertCircle, 
  Undo2,
  ListMusic,
  Library
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

import { FileUploader } from '@/components/FileUploader';
import { SongList } from '@/components/SongList';
import { RulesPanel } from '@/components/RulesPanel';
import { RulesConfigPanel } from '@/components/RulesConfigPanel';
import { ResetConfirmDialog } from '@/components/ResetConfirmDialog';
import { LibraryConfigPanel } from '@/components/LibraryConfigPanel';
import { SongReplaceDialog } from '@/components/SongReplaceDialog';
import { PlaylistPreviewDialog } from '@/components/PlaylistPreviewDialog';
import type { Song, SortRulesConfig, LibraryConfig } from '@/types';
import { DEFAULT_SORT_RULES, DEFAULT_LIBRARY_CONFIG } from '@/types';

import { parseMusicFiles, sortByOriginalIndex } from '@/utils/musicParser';
import { sortPlaylist, validatePlaylist } from '@/utils/playlistSorter';
import { exportMp3Collection, generatePlaylistImage } from '@/utils/mp3Export';
import { historyManager } from '@/utils/historyManager';
import { scanLibrary, selectSongsByRatio } from '@/utils/libraryScanner';

function App() {
  const [musicFiles, setMusicFiles] = useState<File[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [sortedSongs, setSortedSongs] = useState<Song[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState('original');
  const [sortByOriginal, setSortByOriginal] = useState(false);
  const [isExportingMp3, setIsExportingMp3] = useState(false);
  const [rules, setRules] = useState<SortRulesConfig>(DEFAULT_SORT_RULES);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [replaceDialogOpen, setReplaceDialogOpen] = useState(false);
  const [replacingSongIndex, setReplacingSongIndex] = useState<number>(-1);
  const [isReplacingFromSorted, setIsReplacingFromSorted] = useState(false);
  
  // 歌单预览相关状态
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string>('');
  const [previewSongs, setPreviewSongs] = useState<Song[]>([]);
  
  // 曲库相关状态
  const [libraryConfig, setLibraryConfig] = useState<LibraryConfig>(DEFAULT_LIBRARY_CONFIG);
  const [librarySongs, setLibrarySongs] = useState<Song[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [libraryFiles, setLibraryFiles] = useState<File[]>([]);
  const [partyName, setPartyName] = useState<string>('');

  useEffect(() => {
    setCanUndo(historyManager.canUndo());
  }, [songs, sortedSongs, musicFiles]);

  const saveToHistory = useCallback(() => {
    historyManager.saveState(songs, sortedSongs, musicFiles);
    setCanUndo(historyManager.canUndo());
  }, [songs, sortedSongs, musicFiles]);

  const handleMusicFilesSelect = useCallback(async (files: File[]) => {
    if (musicFiles.length > 0) {
      saveToHistory();
    }

    setMusicFiles(files);
    if (files.length > 0) {
      setIsProcessing(true);
      const loadingToast = toast.info('正在解析音乐文件...', { duration: Infinity });
      
      try {
        const parsedSongs = await parseMusicFiles(files);
        const finalSongs = sortByOriginal ? sortByOriginalIndex(parsedSongs) : parsedSongs;
        
        setSongs(finalSongs);
        setSortedSongs([]);
        toast.success(`成功解析 ${finalSongs.length} 首歌曲`, { id: loadingToast });
      } catch (error) {
        toast.error('解析音乐文件失败', { id: loadingToast });
        console.error(error);
      } finally {
        setIsProcessing(false);
      }
    } else {
      setSongs([]);
      setSortedSongs([]);
    }
  }, [sortByOriginal, musicFiles, saveToHistory]);

  const handleLibrarySongsSelect = useCallback((selectedLibrarySongs: Song[]) => {
    if (selectedLibrarySongs.length === 0) return;
    
    saveToHistory();
    
    // 将选中的曲库歌曲添加到固定歌曲列表
    const newSongs = [...songs, ...selectedLibrarySongs];
    setSongs(newSongs);
    
    // 同时更新musicFiles（用于显示）
    const newFiles = selectedLibrarySongs
      .map(song => song.file)
      .filter((file): file is File => file !== undefined);
    setMusicFiles(prev => [...prev, ...newFiles]);
    
    setSortedSongs([]);
    toast.success(`已添加 ${selectedLibrarySongs.length} 首歌曲到固定列表`);
  }, [songs, saveToHistory]);

  const handleSort = useCallback(() => {
    if (songs.length === 0) {
      toast.warning('请先上传音乐文件');
      return;
    }
    
    saveToHistory();
    setIsProcessing(true);
    const loadingToast = toast.info('正在进行智能排序...', { duration: Infinity });
    
    try {
      // 如果勾选了使用原序号，先按原序号排序
      const songsToSort = [...songs];
      if (sortByOriginal) {
        songsToSort.sort((a, b) => {
          const indexA = a.originalIndex ?? Infinity;
          const indexB = b.originalIndex ?? Infinity;
          return indexA - indexB;
        });
      }
      
      // 使用libraryConfig中的集体舞插入间隔
      const updatedRules = {
        ...rules,
        groupDanceInterval: libraryConfig.groupDanceInterval
      };
      
      const sorted = sortPlaylist(songsToSort, updatedRules, libraryConfig.targetDuration);
      setSortedSongs(sorted);
      setActiveTab('sorted');
      
      const { valid, violations } = validatePlaylist(sorted, updatedRules);
      if (valid) {
        toast.success('排序完成！歌单符合所有规则', { id: loadingToast });
      } else {
        toast.warning(`排序完成，存在 ${violations.length} 处规则冲突`, { id: loadingToast });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      toast.error(`排序失败: ${errorMessage}`, { id: loadingToast });
      console.error('排序错误详情:', error);
    } finally {
      setIsProcessing(false);
    }
  }, [songs, rules, libraryConfig, saveToHistory, sortByOriginal]);

  const handlePreviewPlaylist = useCallback(async () => {
    const songsToPreview = sortedSongs.length > 0 ? sortedSongs : songs;
    
    if (songsToPreview.length === 0) {
      toast.warning('没有可预览的歌曲');
      return;
    }
    
    const loadingToast = toast.info('正在生成歌单预览...', { duration: Infinity });
    
    try {
      const imageBlob = await generatePlaylistImage(songsToPreview, partyName || undefined);
      const imageUrl = URL.createObjectURL(imageBlob);
      
      setPreviewImageUrl(imageUrl);
      setPreviewSongs(songsToPreview);
      setPreviewDialogOpen(true);
      toast.success('歌单预览已生成', { id: loadingToast });
    } catch (error) {
      toast.error('生成预览失败', { id: loadingToast });
      console.error(error);
    }
  }, [songs, sortedSongs, partyName]);

  const handleExportMp3Collection = useCallback(async () => {
    const songsToExport = sortedSongs.length > 0 ? sortedSongs : songs;
    
    if (songsToExport.length === 0) {
      toast.warning('没有可导出的歌曲');
      return;
    }
    
    setIsExportingMp3(true);
    
    try {
      await exportMp3Collection(songsToExport, toast, () => {
        setIsExportingMp3(false);
      }, partyName || undefined);
    } catch {
      setIsExportingMp3(false);
    }
  }, [songs, sortedSongs, partyName]);



  const handleUndo = useCallback(() => {
    const previousState = historyManager.undo();
    if (previousState) {
      setSongs(previousState.songs);
      setSortedSongs(previousState.sortedSongs);
      setMusicFiles(previousState.musicFiles);
      toast.success('已撤回上一步操作');
      setCanUndo(historyManager.canUndo());
    } else {
      toast.warning('没有可撤回的操作');
    }
  }, []);

  const handleReset = useCallback(() => {
    setMusicFiles([]);
    setSongs([]);
    setSortedSongs([]);
    setActiveTab('original');
    setRules(DEFAULT_SORT_RULES);
    historyManager.clear();
    setCanUndo(false);
    toast.info('已重置');
  }, []);

  const openResetDialog = useCallback(() => {
    setResetDialogOpen(true);
  }, []);

  const handleRemoveSong = useCallback((index: number) => {
    saveToHistory();
    
    const newSongs = [...songs];
    newSongs.splice(index, 1);
    setSongs(newSongs);
    
    const newFiles = [...musicFiles];
    newFiles.splice(index, 1);
    setMusicFiles(newFiles);
    
    setSortedSongs([]);
  }, [songs, musicFiles, saveToHistory]);

  const handleReorderSongs = useCallback((newSongs: Song[]) => {
    saveToHistory();
    setSongs(newSongs);
    setSortedSongs([]);
  }, [saveToHistory]);

  const handleEditSong = useCallback((index: number, updatedSong: Song) => {
    saveToHistory();
    const newSongs = [...songs];
    newSongs[index] = updatedSong;
    setSongs(newSongs);
    setSortedSongs([]);
    toast.success('歌曲信息已更新');
  }, [songs, saveToHistory]);

  const handleSortedSongReorder = useCallback((newSongs: Song[]) => {
    saveToHistory();
    setSortedSongs(newSongs);
  }, [saveToHistory]);

  const handleSortedSongRemove = useCallback((index: number) => {
    saveToHistory();
    const newSortedSongs = [...sortedSongs];
    newSortedSongs.splice(index, 1);
    setSortedSongs(newSortedSongs);
  }, [sortedSongs, saveToHistory]);

  const handleSortedSongEdit = useCallback((index: number, updatedSong: Song) => {
    saveToHistory();
    const newSortedSongs = [...sortedSongs];
    
    // 如果指定了新的序号，移动歌曲到指定位置
    if (updatedSong.originalIndex !== undefined && updatedSong.originalIndex !== index + 1) {
      // 移除原位置的歌曲
      newSortedSongs.splice(index, 1);
      // 计算新位置（序号从1开始，数组索引从0开始）
      const newIndex = Math.max(0, Math.min(updatedSong.originalIndex - 1, newSortedSongs.length));
      // 插入到新位置
      newSortedSongs.splice(newIndex, 0, updatedSong);
      toast.success(`歌曲已移动到第 ${newIndex + 1} 位`);
    } else {
      // 只更新信息，不移动位置
      newSortedSongs[index] = updatedSong;
      toast.success('歌曲信息已更新');
    }
    
    setSortedSongs(newSortedSongs);
  }, [sortedSongs, saveToHistory]);

  const handleReplaceSong = useCallback((index: number, fromSorted: boolean = false) => {
    setReplacingSongIndex(index);
    setIsReplacingFromSorted(fromSorted);
    setReplaceDialogOpen(true);
  }, []);

  const handleReplaceSongConfirm = useCallback((replacementSong: Song) => {
    if (replacingSongIndex === -1) return;
    
    saveToHistory();
    
    if (isReplacingFromSorted) {
      const newSortedSongs = [...sortedSongs];
      newSortedSongs[replacingSongIndex] = replacementSong;
      setSortedSongs(newSortedSongs);
    } else {
      const newSongs = [...songs];
      newSongs[replacingSongIndex] = replacementSong;
      setSongs(newSongs);
      setSortedSongs([]); // 重置排序结果
    }
    
    setReplaceDialogOpen(false);
    setReplacingSongIndex(-1);
    setIsReplacingFromSorted(false);
    toast.success('歌曲已替换');
  }, [songs, sortedSongs, replacingSongIndex, isReplacingFromSorted, saveToHistory]);

  // 曲库相关处理函数
  const handleLibraryConfigChange = useCallback((config: LibraryConfig) => {
    setLibraryConfig(config);
  }, []);

  const handleScanLibrary = useCallback(async (files: File[]) => {
    setLibraryFiles(files);
    if (files.length > 0) {
      setIsScanning(true);
      const loadingToast = toast.info('正在扫描曲库...', { duration: Infinity });
      
      try {
        const scannedSongs = await scanLibrary(files);
        setLibrarySongs(scannedSongs);
        toast.success(`成功扫描到 ${scannedSongs.length} 首歌曲`, { id: loadingToast });
      } catch (error) {
        toast.error('扫描曲库失败', { id: loadingToast });
        console.error(error);
      } finally {
        setIsScanning(false);
      }
    } else {
      setLibrarySongs([]);
    }
  }, []);

  const handleGeneratePlaylist = useCallback(() => {
    if (librarySongs.length === 0) {
      toast.warning('请先扫描曲库');
      return;
    }
    
    saveToHistory();
    setIsProcessing(true);
    const loadingToast = toast.info('正在生成歌单...', { duration: Infinity });
    
    try {
        const selectedSongs = selectSongsByRatio(
          librarySongs,
          libraryConfig.targetDuration,
          libraryConfig.parsedRatio,
          songs,
          libraryConfig.groupDanceInterval
        );
        
        setSongs(selectedSongs);
        setSortedSongs([]);
        setActiveTab('original');
      
      toast.success(`成功生成包含 ${selectedSongs.length} 首歌曲的歌单`, { id: loadingToast });
    } catch (error) {
      toast.error('生成歌单失败', { id: loadingToast });
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  }, [librarySongs, libraryConfig, songs, saveToHistory]);

  const unknownDanceCount = songs.filter(s => s.danceType === '未知').length;
  
  // 计算歌单总时长
  const totalDuration = songs.reduce((sum, song) => sum + (song.duration || 0), 0);
  const totalDurationFormatted = () => {
    const hours = Math.floor(totalDuration / 3600);
    const minutes = Math.floor((totalDuration % 3600) / 60);
    const seconds = Math.floor(totalDuration % 60);
    if (hours > 0) {
      return `${hours}小时${minutes}分钟${seconds}秒`;
    } else if (minutes > 0) {
      return `${minutes}分钟${seconds}秒`;
    } else {
      return `${seconds}秒`;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
              <Music className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                舞会歌单制作工具
              </h1>
              <p className="text-sm text-gray-500">智能识别 · 自动排序 · 一键导出</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column */}
          <div className="lg:col-span-1 space-y-6">
            <Card className="p-4">
              <div className="flex items-center space-x-2 mb-4">
                <Checkbox
                  id="sortByOriginal"
                  checked={sortByOriginal}
                  onCheckedChange={(checked) => setSortByOriginal(checked as boolean)}
                />
                <Label htmlFor="sortByOriginal" className="text-sm cursor-pointer">
                  使用原序号排序
                </Label>
              </div>
              <p className="text-xs text-gray-500">
                文件名格式：【序号-歌曲名-歌手-舞种】
              </p>
            </Card>
            
            <FileUploader
              onMusicFilesSelect={handleMusicFilesSelect}
              onLibraryFilesSelect={handleScanLibrary}
              onLibrarySongsSelect={handleLibrarySongsSelect}
              selectedMusicFiles={musicFiles}
              selectedLibraryFiles={libraryFiles}
              librarySongs={librarySongs}
            />
            
            <LibraryConfigPanel
              config={libraryConfig}
              onConfigChange={handleLibraryConfigChange}
              onScanLibrary={() => handleScanLibrary(libraryFiles)}
              isScanning={isScanning}
            />
            
            <RulesConfigPanel rules={rules} onRulesChange={setRules} />
            
            <RulesPanel />
          </div>

          {/* Right Column */}
          <div className="lg:col-span-2 space-y-4">
            {/* Action Buttons */}
            <Card className="p-4">
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  onClick={handleSort}
                  disabled={isProcessing || songs.length === 0}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  智能排序
                </Button>
                
                <Button
                  onClick={handleGeneratePlaylist}
                  disabled={isProcessing || librarySongs.length === 0}
                  className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                >
                  <Library className="w-4 h-4 mr-2" />
                  生成歌单
                </Button>
                
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="sortByOriginalInline"
                    checked={sortByOriginal}
                    onCheckedChange={(checked) => setSortByOriginal(checked as boolean)}
                  />
                  <Label htmlFor="sortByOriginalInline" className="text-sm cursor-pointer whitespace-nowrap">
                    使用原序号
                  </Label>
                </div>
                
                <Button
                  variant="outline"
                  onClick={handlePreviewPlaylist}
                  disabled={songs.length === 0}
                >
                  <FileDown className="w-4 h-4 mr-2" />
                  预览歌单
                </Button>
                
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="输入舞会名称（如：新春舞会）"
                    value={partyName}
                    onChange={(e) => setPartyName(e.target.value)}
                    className="px-3 py-2 border rounded-md text-sm w-48"
                  />
                  <Button
                    variant="outline"
                    onClick={handleExportMp3Collection}
                    disabled={songs.length === 0 || isExportingMp3}
                  >
                    <ListMusic className="w-4 h-4 mr-2" />
                    {isExportingMp3 ? '导出中...' : '导出MP3合集'}
                  </Button>
                </div>
                

                
                <Button
                  variant="outline"
                  onClick={handleUndo}
                  disabled={!canUndo}
                >
                  <Undo2 className="w-4 h-4 mr-2" />
                  撤回
                </Button>
                
                <Button
                  variant="ghost"
                  onClick={openResetDialog}
                  disabled={songs.length === 0}
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  重置
                </Button>
              </div>
              
              {unknownDanceCount > 0 && (
                <div className="mt-3 flex items-center gap-2 text-amber-600 text-sm">
                  <AlertCircle className="w-4 h-4" />
                  <span>有 {unknownDanceCount} 首歌曲舞种未知，可上传歌单合集进行匹配</span>
                </div>
              )}
            </Card>

            {/* Song Lists */}
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="original">
                  原始歌单 ({songs.length}) - {totalDurationFormatted()}
                </TabsTrigger>
                <TabsTrigger value="sorted" disabled={sortedSongs.length === 0}>
                  排序后 ({sortedSongs.length})
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="original" className="mt-4">
                <SongList
                  songs={songs}
                  onRemoveSong={handleRemoveSong}
                  onReorderSongs={handleReorderSongs}
                  onEditSong={handleEditSong}
                  onReplaceSong={(index) => handleReplaceSong(index, false)}
                  title="原始歌单"
                />
              </TabsContent>
              
              <TabsContent value="sorted" className="mt-4">
                <SongList
                  songs={sortedSongs}
                  showValidation={true}
                  rules={rules}
                  title="智能排序后的歌单"
                  onReorderSongs={handleSortedSongReorder}
                  onRemoveSong={handleSortedSongRemove}
                  onEditSong={handleSortedSongEdit}
                  onReplaceSong={(index) => handleReplaceSong(index, true)}
                />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t mt-12">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <p className="text-center text-sm text-gray-500">
            舞会歌单制作工具 · 支持 MP3, FLAC, WAV 等格式
          </p>
        </div>
      </footer>

      <ResetConfirmDialog
        open={resetDialogOpen}
        onOpenChange={setResetDialogOpen}
        onConfirm={handleReset}
      />

      <SongReplaceDialog
        open={replaceDialogOpen}
        onOpenChange={setReplaceDialogOpen}
        librarySongs={librarySongs}
        onReplace={handleReplaceSongConfirm}
        currentSong={
          isReplacingFromSorted
            ? sortedSongs[replacingSongIndex]
            : songs[replacingSongIndex]
        }
      />

      <PlaylistPreviewDialog
        open={previewDialogOpen}
        onOpenChange={setPreviewDialogOpen}
        imageUrl={previewImageUrl}
        songs={previewSongs}
        partyName={partyName}
      />
    </div>
  );
}

export default App;
