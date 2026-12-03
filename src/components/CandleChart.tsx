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
      layout: { background: { type: ColorType.Solid, color: '#ffffff' }, textColor: '#5f6f87', fontSize: 11 },
      grid: { vertLines: { color: '#e8ecf3' }, horzLines: { color: '#e8ecf3' } },
      rightPriceScale: { borderColor: '#d4dce7' },
      timeScale: { borderColor: '#d4dce7', timeVisible: true },
      width: ref.current.clientWidth,
      height: 340,
    });
    const main = chart.addCandlestickSeries({
      upColor: '#0f9d63', downColor: '#d6455e', borderVisible: false,
      wickUpColor: '#0f9d63', wickDownColor: '#d6455e',
    });
    main.setData(candles.map((c) => ({ time: c.time as UTCTimestamp, open: c.open, high: c.high, low: c.low, close: c.close })));

    const ov = chartOverlays(candles);
    const line = (data: { time: any; value: number }[], color: string, width = 1) => {
      if (!data.length) return;
      const s = chart.addLineSeries({ color, lineWidth: width as any, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      s.setData(data as any);
    };
    if (show.ema) { line(ov.ema20, '#0284c7'); line(ov.ema50, '#d97706'); }
    if (show.bb) { line(ov.bbUpper, '#7c3aed'); line(ov.bbLower, '#7c3aed'); line(ov.bbMid, '#64748b'); }
    if (show.vwap) line(ov.vwap, '#ca8a04', 2);
    if (show.ichimoku) { line(ov.tenkan, '#db2777'); line(ov.kijun, '#2563eb'); line(ov.senkouA, '#059669'); line(ov.senkouB, '#059669'); }
    if (show.sar) line(ov.sar, '#0f172a');

    chart.timeScale().fitContent();
    const onResize = () => { if (ref.current) chart.applyOptions({ width: ref.current.clientWidth }); };
    window.addEventListener('resize', onResize);
    return () => { window.removeEventListener('resize', onResize); chart.remove(); };
  }, [candles, show]);

  return <div ref={ref} style={{ width: '100%' }} />;
}
