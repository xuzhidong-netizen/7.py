import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { JIAXING_DANCES, LASHOU_DANCES, JITI_DANCES, OTHER_DANCES } from '@/types';

export function RulesPanel() {
  const [isExpanded, setIsExpanded] = useState(false);

  const categories = [
    {
      name: '架型舞',
      dances: JIAXING_DANCES,
      color: 'bg-blue-100 text-blue-800 border-blue-200',
      description: '蓝色系+绿色系',
    },
    {
      name: '拉手舞',
      dances: LASHOU_DANCES,
      color: 'bg-orange-100 text-orange-800 border-orange-200',
      description: '橙色系+粉色',
    },
    {
      name: '集体舞',
      dances: JITI_DANCES,
      color: 'bg-gray-100 text-gray-800 border-gray-200',
      description: '灰色系',
    },
    {
      name: '其他',
      dances: OTHER_DANCES,
      color: 'bg-red-100 text-red-800 border-red-200',
      description: '浅红色系',
    },
  ];

  return (
    <Card className="overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
      >
        <h3 className="text-lg font-semibold">舞种分类说明</h3>
        {isExpanded ? (
          <ChevronUp className="w-5 h-5 text-gray-400" />
        ) : (
          <ChevronDown className="w-5 h-5 text-gray-400" />
        )}
      </button>

      {isExpanded && (
        <div className="p-4 border-t space-y-4">
          {categories.map((category) => (
            <div
              key={category.name}
              className={`p-3 rounded-lg border ${category.color}`}
            >
              <div className="font-medium mb-1">
                {category.name}
                <span className="text-xs opacity-75 ml-2">({category.description})</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {category.dances.map((dance) => (
                  <span
                    key={dance}
                    className="text-xs px-2 py-0.5 bg-white/60 rounded"
                  >
                    {dance}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
