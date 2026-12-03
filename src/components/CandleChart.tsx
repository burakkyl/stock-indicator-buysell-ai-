import { useEffect, useRef } from 'react';
import { createChart, ColorType, type UTCTimestamp } from 'lightweight-charts';
import type { Candle } from '../lib/types';
import { chartOverlays } from '../lib/indicators';

interface Props {
  candles: Candle[];
  show: { ema: boolean; bb: boolean; vwap: boolean; ichimoku: boolean; sar: boolean };
}

export default function CandleChart({ candles, show }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current || !candles.length) return;
    const chart = createChart(ref.current, {
      layout: { background: { type: ColorType.Solid, color: '#0f172a' }, textColor: '#94a3b8', fontSize: 11 },
      grid: { vertLines: { color: '#1e293b' }, horzLines: { color: '#1e293b' } },
      rightPriceScale: { borderColor: '#334155' },
      timeScale: { borderColor: '#334155', timeVisible: true },
      width: ref.current.clientWidth,
      height: 340,
    });
    const main = chart.addCandlestickSeries({
      upColor: '#22c55e', downColor: '#ef4444', borderVisible: false,
      wickUpColor: '#22c55e', wickDownColor: '#ef4444',
    });
    main.setData(candles.map((c) => ({ time: c.time as UTCTimestamp, open: c.open, high: c.high, low: c.low, close: c.close })));

    const ov = chartOverlays(candles);
    const line = (data: { time: any; value: number }[], color: string, width = 1) => {
      if (!data.length) return;
      const s = chart.addLineSeries({ color, lineWidth: width as any, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      s.setData(data as any);
    };
    if (show.ema) { line(ov.ema20, '#38bdf8'); line(ov.ema50, '#f59e0b'); }
    if (show.bb) { line(ov.bbUpper, '#a78bfa'); line(ov.bbLower, '#a78bfa'); line(ov.bbMid, '#64748b'); }
    if (show.vwap) line(ov.vwap, '#facc15', 2);
    if (show.ichimoku) { line(ov.tenkan, '#f472b6'); line(ov.kijun, '#60a5fa'); line(ov.senkouA, '#34d399'); line(ov.senkouB, '#34d399'); }
    if (show.sar) line(ov.sar, '#e2e8f0');

    chart.timeScale().fitContent();
    const onResize = () => { if (ref.current) chart.applyOptions({ width: ref.current.clientWidth }); };
    window.addEventListener('resize', onResize);
    return () => { window.removeEventListener('resize', onResize); chart.remove(); };
  }, [candles, show]);

  return <div ref={ref} style={{ width: '100%' }} />;
}
