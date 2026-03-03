import { DANCE_TYPE_COLORS } from '@/types';
import type { DanceType } from '@/types';

interface DanceTypeBadgeProps {
  danceType: DanceType;
  size?: 'sm' | 'md' | 'lg';
}

export function DanceTypeBadge({
  danceType,
  size = 'md',
}: DanceTypeBadgeProps) {
  const color = DANCE_TYPE_COLORS[danceType] || 'CCCCCC';
  
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-sm',
    lg: 'px-4 py-2 text-base',
  };
  
  const textColor = getContrastColor(color);
  
  return (
    <span
      className={`inline-block rounded-full font-medium ${sizeClasses[size]}`}
      style={{
        backgroundColor: `#${color}`,
        color: textColor,
      }}
    >
      {danceType}
    </span>
  );
}

function getContrastColor(hexColor: string): string {
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? '#000000' : '#FFFFFF';
}
