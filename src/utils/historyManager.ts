import type { Song, AppState } from '@/types';

const MAX_HISTORY_SIZE = 3;

class HistoryManager {
  private history: AppState[] = [];
  private currentIndex: number = -1;

  /**
   * 保存当前状态到历史记录
   */
  saveState(songs: Song[], sortedSongs: Song[], musicFiles: File[]): void {
    // 创建状态的深拷贝（File对象无法深拷贝，需要特殊处理）
    const state: AppState = {
      songs: songs.map(s => ({ ...s, file: s.file })),
      sortedSongs: sortedSongs.map(s => ({ ...s, file: s.file })),
      musicFiles: [...musicFiles],
      timestamp: Date.now(),
    };

    // 如果当前不在历史记录的末尾，删除当前位置之后的所有记录
    if (this.currentIndex < this.history.length - 1) {
      this.history = this.history.slice(0, this.currentIndex + 1);
    }

    // 添加新状态
    this.history.push(state);

    // 如果超过最大历史记录数，删除最旧的记录
    if (this.history.length > MAX_HISTORY_SIZE) {
      this.history.shift();
    } else {
      this.currentIndex++;
    }
  }

  /**
   * 是否可以撤回
   */
  canUndo(): boolean {
    return this.currentIndex >= 0;
  }

  /**
   * 撤回上一次操作
   */
  undo(): AppState | null {
    if (!this.canUndo()) {
      return null;
    }

    const state = this.history[this.currentIndex];
    this.currentIndex--;
    return state;
  }

  /**
   * 获取当前历史记录数量
   */
  getHistoryCount(): number {
    return this.currentIndex + 1;
  }

  /**
   * 获取最大历史记录数
   */
  getMaxHistorySize(): number {
    return MAX_HISTORY_SIZE;
  }

  /**
   * 清空历史记录
   */
  clear(): void {
    this.history = [];
    this.currentIndex = -1;
  }
}

// 导出单例实例
export const historyManager = new HistoryManager();
