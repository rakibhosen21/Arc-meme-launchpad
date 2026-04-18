import { useEffect, useRef } from 'react';
import {
  createChart,
  ColorType,
  CandlestickSeries,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts';

export interface Candle {
  time: UTCTimestamp;
  open: number;
  high: number;
  low: number;
  close: number;
}

export default function CandleChart({ data }: { data: Candle[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#8A9BB5',
        fontSize: 11,
        fontFamily: 'JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace',
      },
      grid: {
        vertLines: { color: 'rgba(28, 49, 83, 0.4)' },
        horzLines: { color: 'rgba(28, 49, 83, 0.4)' },
      },
      rightPriceScale: {
        borderColor: 'rgba(28, 49, 83, 0.6)',
        scaleMargins: { top: 0.1, bottom: 0.1 },
      },
      timeScale: {
        borderColor: 'rgba(28, 49, 83, 0.6)',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 4,
        barSpacing: 12,
      },
      crosshair: {
        mode: 1,
        vertLine: {
          color: 'rgba(243, 184, 71, 0.6)',
          labelBackgroundColor: '#F3B847',
          width: 1,
          style: 3,
        },
        horzLine: {
          color: 'rgba(243, 184, 71, 0.6)',
          labelBackgroundColor: '#F3B847',
          width: 1,
          style: 3,
        },
      },
      autoSize: true,
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#5DCFC9',
      downColor: '#E87B6C',
      borderVisible: false,
      wickUpColor: '#5DCFC9',
      wickDownColor: '#E87B6C',
      priceFormat: {
        type: 'price',
        precision: 8,
        minMove: 0.00000001,
      },
    });

    chartRef.current = chart;
    seriesRef.current = series;

    return () => {
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!seriesRef.current || !chartRef.current) return;
    seriesRef.current.setData(data);
    chartRef.current.timeScale().fitContent();
  }, [data]);

  return <div ref={containerRef} className="w-full h-full" />;
}
