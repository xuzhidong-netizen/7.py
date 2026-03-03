import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import type { LibraryConfig } from '@/types';

interface LibraryConfigPanelProps {
  config: LibraryConfig;
  onConfigChange: (config: LibraryConfig) => void;
  onScanLibrary: () => void;
  isScanning: boolean;
}

function parseRatioString(ratioString: string): Record<string, number> {
  const result: Record<string, number> = {};
  
  try {
    const [danceTypesStr, ratiosStr] = ratioString.split('=');
    const danceTypes = danceTypesStr.split('：').map(d => d.trim());
    const ratios = ratiosStr.split(':').map(r => parseFloat(r.trim()));
    
    danceTypes.forEach((type, index) => {
      if (index < ratios.length) {
        result[type] = ratios[index];
      }
    });
  } catch (error) {
    console.error('解析舞种比例失败:', error);
  }
  
  return result;
}

export function LibraryConfigPanel({
  config,
  onConfigChange,
  onScanLibrary,
  isScanning
}: LibraryConfigPanelProps) {
  const [localConfig, setLocalConfig] = useState<LibraryConfig>(config);

  useEffect(() => {
    setLocalConfig(config);
  }, [config]);

  const handleDurationChange = (value: number[]) => {
    setLocalConfig(prev => ({ ...prev, targetDuration: value[0] }));
  };

  const handleRatioChange = (value: string) => {
    setLocalConfig(prev => ({
      ...prev,
      danceTypeRatio: value,
      parsedRatio: parseRatioString(value)
    }));
  };

  const handleGroupDanceIntervalChange = (value: number[]) => {
    setLocalConfig(prev => ({ ...prev, groupDanceInterval: value[0] }));
  };

  const handleApply = () => {
    onConfigChange(localConfig);
  };

  return (
    <Card className="p-4">
      <h3 className="text-lg font-medium mb-4">曲库配置</h3>
      
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label htmlFor="targetDuration">目标歌单时长</Label>
            <span className="text-sm text-gray-500">{localConfig.targetDuration} 分钟</span>
          </div>
          <Slider
            id="targetDuration"
            value={[localConfig.targetDuration]}
            min={30}
            max={240}
            step={10}
            onValueChange={handleDurationChange}
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="danceTypeRatio">舞种比例</Label>
          <Input
            id="danceTypeRatio"
            value={localConfig.danceTypeRatio}
            onChange={(e) => handleRatioChange(e.target.value)}
            placeholder="如：慢四：并四：慢三：中三：快三：平四：吉特巴：伦巴=6.8:4.2:2.6:1:2.2:4.6:3.6:3.7"
          />
          <p className="text-xs text-gray-500">
            格式：舞种1：舞种2：...=比例1:比例2:...
          </p>
        </div>
        
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label htmlFor="groupDanceInterval">集体舞插入间隔</Label>
            <span className="text-sm text-gray-500">{localConfig.groupDanceInterval} 首</span>
          </div>
          <Slider
            id="groupDanceInterval"
            value={[localConfig.groupDanceInterval]}
            min={3}
            max={20}
            step={1}
            onValueChange={handleGroupDanceIntervalChange}
          />
          <p className="text-xs text-gray-500">
            每隔多少首主歌插入1支集体舞
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button
            onClick={handleApply}
            className="flex-1"
          >
            应用配置
          </Button>
          <Button
            onClick={onScanLibrary}
            disabled={isScanning}
            className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
          >
            {isScanning ? '扫描中...' : '扫描曲库'}
          </Button>
        </div>
      </div>
    </Card>
  );
}
