import { useMemo } from 'react';

interface SparklineProps {
  prices: number[];
  width?: number;
  height?: number;
  color?: string;
}

/** Hafif SVG içi çizgi grafik — homepage kartlarında fiyat hareketini gösterir. */
export default function Sparkline({ prices, width = 96, height = 26, color = '#1d5fd1' }: SparklineProps) {
  const path = useMemo(() => {
    if (!prices || prices.length < 2) return '';
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const range = max - min || 1;
    const step = width / (prices.length - 1);
    const points = prices.map((p, i) => {
      const x = i * step;
      const y = height - ((p - min) / range) * height;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
    return `M${points}`;
  }, [prices, width, height]);

  return (
    <svg width={width} height={height} style={{ display: 'block' }} aria-hidden="true">
      <path d={path} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
