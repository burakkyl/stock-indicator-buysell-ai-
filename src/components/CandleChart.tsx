import { useEffect, useMemo, useRef, useState } from 'react';
import { createChart, ColorType, type IChartApi, type UTCTimestamp } from 'lightweight-charts';
import type { Candle } from '../lib/types';
import { chartOverlays } from '../lib/indicators';

interface Props {
  candles: Candle[];
  show: { ema: boolean; bb: boolean; vwap: boolean; ichimoku: boolean; sar: boolean };
  theme?: 'light' | 'dark';
  symbol?: string;
  compare?: { symbol: string; candles: Candle[] } | null;
  labels?: { recent?: string; all?: string; bars?: string };
}

type SpanMode = '150' | '300' | '800' | 'all';

function fmtShortDate(unixSec: number): string {
  try {
    return new Date(unixSec * 1000).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: '2-digit' });
  } catch {
    return '';
  }
}

export default function CandleChart({ candles, show, theme = 'light', symbol = 'Ana', compare, labels }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const [spanMode, setSpanMode] = useState<SpanMode>('300');

  const cmpStats = (() => {
    if (!compare || !compare.candles.length || !candles.length) return null;
    const baseMain = candles[0].close;
    const baseCmp = compare.candles[0].close;
    const mainEnd = ((candles[candles.length - 1].close - baseMain) / baseMain) * 100;
    const cmpEnd = ((compare.candles[compare.candles.length - 1].close - baseCmp) / baseCmp) * 100;
    return { mainEnd, cmpEnd };
  })();

  const dateSpan = useMemo(() => {
    if (!candles.length) return '';
    return `${fmtShortDate(candles[0].time)} – ${fmtShortDate(candles[candles.length - 1].time)}`;
  }, [candles]);

  const applyRange = (chart: IChartApi, len: number, mode: SpanMode) => {
    if (mode === 'all') {
      chart.timeScale().fitContent();
      return;
    }
    const bars = mode === '150' ? 150 : mode === '300' ? 300 : 800;
    if (len <= bars) {
      chart.timeScale().fitContent();
      return;
    }
    chart.timeScale().setVisibleLogicalRange({
      from: Math.max(0, len - bars),
      to: len + 4,
    });
  };

  useEffect(() => {
    if (!ref.current || !candles.length) return;
    const isDark = theme === 'dark';
    const chart = createChart(ref.current, {
      layout: {
        background: { type: ColorType.Solid, color: isDark ? '#111827' : '#ffffff' },
        textColor: isDark ? '#94a3b8' : '#5f6f87',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: isDark ? '#1e293b' : '#e8ecf3' },
        horzLines: { color: isDark ? '#1e293b' : '#e8ecf3' },
      },
      rightPriceScale: { borderColor: isDark ? '#273549' : '#d4dce7' },
      timeScale: {
        borderColor: isDark ? '#273549' : '#d4dce7',
        timeVisible: true,
        minBarSpacing: 0.4,
        rightOffset: 4,
      },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: false,
      },
      handleScale: {
        axisPressedMouseMove: true,
        mouseWheel: true,
        pinch: true,
      },
      width: ref.current.clientWidth,
      height: 380,
    });
    chartRef.current = chart;

    if (compare && compare.candles.length) {
      const cmpMap = new Map<number, number>();
      for (const c of compare.candles) cmpMap.set(c.time, c.close);

      const alignedMain: { time: UTCTimestamp; value: number }[] = [];
      const alignedCmp: { time: UTCTimestamp; value: number }[] = [];

      const mainBase = candles[0].close || 1;
      const cmpStart = compare.candles.find((c) => c.time >= candles[0].time)?.close ?? compare.candles[0].close ?? 1;

      for (const c of candles) {
        alignedMain.push({
          time: c.time as UTCTimestamp,
          value: Number((((c.close - mainBase) / mainBase) * 100).toFixed(2)),
        });
        const match = cmpMap.get(c.time);
        if (match !== undefined) {
          alignedCmp.push({
            time: c.time as UTCTimestamp,
            value: Number((((match - cmpStart) / cmpStart) * 100).toFixed(2)),
          });
        }
      }

      const fallbackCmp = alignedCmp.length >= 10
        ? alignedCmp
        : compare.candles.slice(-candles.length).map((c) => ({
            time: c.time as UTCTimestamp,
            value: Number((((c.close - cmpStart) / cmpStart) * 100).toFixed(2)),
          }));

      const s1 = chart.addLineSeries({
        color: isDark ? '#3b82f6' : '#1d5fd1',
        lineWidth: 2,
        priceFormat: { type: 'custom', formatter: (p: number) => `${p >= 0 ? '+' : ''}${p.toFixed(1)}%` },
      });
      s1.setData(alignedMain);

      const s2 = chart.addLineSeries({
        color: '#f59e0b',
        lineWidth: 2,
        priceFormat: { type: 'custom', formatter: (p: number) => `${p >= 0 ? '+' : ''}${p.toFixed(1)}%` },
      });
      s2.setData(fallbackCmp);
    } else {
      const main = chart.addCandlestickSeries({
        upColor: isDark ? '#10b981' : '#0f9d63',
        downColor: isDark ? '#f43f5e' : '#d6455e',
        borderVisible: false,
        wickUpColor: isDark ? '#10b981' : '#0f9d63',
        wickDownColor: isDark ? '#f43f5e' : '#d6455e',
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
      if (show.sar) line(ov.sar, isDark ? '#e2e8f0' : '#0f172a');
    }

    applyRange(chart, candles.length, spanMode);
    const onResize = () => { if (ref.current) chart.applyOptions({ width: ref.current.clientWidth }); };
    window.addEventListener('resize', onResize);
    return () => { window.removeEventListener('resize', onResize); chartRef.current = null; chart.remove(); };
  }, [candles, show, theme, compare]);

  const changeSpan = (mode: SpanMode) => {
    setSpanMode(mode);
    if (chartRef.current) applyRange(chartRef.current, candles.length, mode);
  };

  return (
    <div className="chart-shell">
      <div className="chart-top-bar">
        <div className="chart-span-group">
          <button className={spanMode === '150' ? 'chart-span-btn active' : 'chart-span-btn'} onClick={() => changeSpan('150')}>150</button>
          <button className={spanMode === '300' ? 'chart-span-btn active' : 'chart-span-btn'} onClick={() => changeSpan('300')}>300</button>
          {candles.length > 500 && (
            <button className={spanMode === '800' ? 'chart-span-btn active' : 'chart-span-btn'} onClick={() => changeSpan('800')}>800</button>
          )}
          <button className={spanMode === 'all' ? 'chart-span-btn active' : 'chart-span-btn'} onClick={() => changeSpan('all')}>
            {labels?.all ?? 'Tümü'} ({candles.length})
          </button>
        </div>
        <span className="chart-bars-meta muted mono">{dateSpan}</span>
        {compare && cmpStats && (
          <div className="chart-cmp-legend">
            <span className="cmp-dot main"><i />{symbol} ({cmpStats.mainEnd >= 0 ? '+' : ''}{cmpStats.mainEnd.toFixed(2)}%)</span>
            <span className="cmp-dot other"><i />{compare.symbol} ({cmpStats.cmpEnd >= 0 ? '+' : ''}{cmpStats.cmpEnd.toFixed(2)}%)</span>
          </div>
        )}
      </div>
      <div ref={ref} style={{ width: '100%' }} />
    </div>
  );
}
