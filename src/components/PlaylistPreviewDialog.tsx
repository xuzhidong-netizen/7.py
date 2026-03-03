import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import type { Song } from '@/types';

interface PlaylistPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imageUrl: string;
  songs: Song[];
  partyName?: string;
}

export function PlaylistPreviewDialog({
  open,
  onOpenChange,
  imageUrl,
  songs,
  partyName
}: PlaylistPreviewDialogProps) {
  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `歌单图片_${partyName || new Date().toLocaleDateString('zh-CN')}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>歌单预览</span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              className="flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              下载图片
            </Button>
          </DialogTitle>
        </DialogHeader>
        
        <div className="mt-4">
          {imageUrl && (
            <img
              src={imageUrl}
              alt="歌单预览"
              className="w-full h-auto border rounded-lg shadow-sm"
            />
          )}
        </div>
        
        <div className="mt-4 text-sm text-gray-500">
          <p>共 {songs.length} 首歌曲</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
