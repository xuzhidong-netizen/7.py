import { useState } from 'react';
import { Settings2, ChevronDown, ChevronUp } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { SortRulesConfig } from '@/types';
import { DEFAULT_SORT_RULES } from '@/types';

interface RulesConfigPanelProps {
  rules: SortRulesConfig;
  onRulesChange: (rules: SortRulesConfig) => void;
}

export function RulesConfigPanel({ rules, onRulesChange }: RulesConfigPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleRuleToggle = (ruleKey: keyof SortRulesConfig['enabled']) => {
    onRulesChange({
      ...rules,
      enabled: {
        ...rules.enabled,
        [ruleKey]: !rules.enabled[ruleKey],
      },
    });
  };

  const handleIntervalChange = (value: string) => {
    const numValue = parseInt(value, 10);
    if (!isNaN(numValue) && numValue >= 1 && numValue <= 50) {
      onRulesChange({
        ...rules,
        groupDanceInterval: numValue,
      });
    }
  };

  const handleReset = () => {
    onRulesChange(DEFAULT_SORT_RULES);
  };

  const ruleItems = [
    {
      key: 'noConsecutive3Lashou' as const,
      label: '禁止连续3首拉手舞',
      description: '平四、吉特巴、伦巴',
      color: 'bg-orange-100 text-orange-800 border-orange-200',
    },
    {
      key: 'noConsecutive3Jiaxing' as const,
      label: '禁止连续3首架型舞',
      description: '慢四、并四、慢三、中三、快三、维也纳',
      color: 'bg-blue-100 text-blue-800 border-blue-200',
    },
    {
      key: 'noConsecutive2Fast' as const,
      label: '禁止连续2首快节奏',
      description: '快三、并四、平四、吉特巴、快步',
      color: 'bg-green-100 text-green-800 border-green-200',
    },
    {
      key: 'endingMustBeSlow4' as const,
      label: '最后一首必须是慢四',
      description: '确保歌单以慢四结束',
      color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    },
  ];

  return (
    <Card className="overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Settings2 className="w-5 h-5 text-purple-500" />
          <span className="font-semibold">排序规则配置</span>
        </div>
        {isExpanded ? (
          <ChevronUp className="w-5 h-5 text-gray-400" />
        ) : (
          <ChevronDown className="w-5 h-5 text-gray-400" />
        )}
      </button>

      {isExpanded && (
        <div className="p-4 border-t space-y-4">
          {/* 集体舞间隔设置 */}
          <div className="space-y-2">
            <Label htmlFor="groupDanceInterval" className="font-medium">
              集体舞插入间隔
            </Label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">每</span>
              <Input
                id="groupDanceInterval"
                type="number"
                min={1}
                max={50}
                value={rules.groupDanceInterval}
                onChange={(e) => handleIntervalChange(e.target.value)}
                className="w-20 text-center"
              />
              <span className="text-sm text-gray-600">首主歌插入1支集体舞</span>
            </div>
            <p className="text-xs text-gray-500">
              集体舞包含：64步、32步、16步、恰恰、蒙古舞、阿拉伯之夜
            </p>
          </div>

          {/* 规则列表 */}
          <div className="space-y-3">
            <Label className="font-medium">启用规则</Label>
            {ruleItems.map((item) => (
              <div
                key={item.key}
                className={`flex items-start gap-3 p-3 rounded-lg border ${item.color}`}
              >
                <Checkbox
                  id={item.key}
                  checked={rules.enabled[item.key]}
                  onCheckedChange={() => handleRuleToggle(item.key)}
                  className="mt-0.5"
                />
                <div className="flex-1">
                  <Label
                    htmlFor={item.key}
                    className="font-medium cursor-pointer"
                  >
                    {item.label}
                  </Label>
                  <p className="text-xs opacity-75 mt-1">{item.description}</p>
                </div>
              </div>
            ))}
          </div>

          {/* 重置按钮 */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="w-full"
          >
            恢复默认设置
          </Button>
        </div>
      )}
    </Card>
  );
}
