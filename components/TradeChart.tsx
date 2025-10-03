
import React, { useEffect, useRef, useState } from 'react';
import {
  createChart,
  ColorType,
  CrosshairMode,
  IChartApi,
  Time,
  CandlestickData,
  WhitespaceData,
  HistogramData,
  SeriesMarker,
  // FIX: Replaced v4 series types with the v3 generic ISeriesApi to match environment.
  ISeriesApi,
} from 'lightweight-charts';
import { ChartDataPoint } from '../types';

interface TradeChartProps {
  data: ChartDataPoint[];
  visibility: {
    ema24: boolean;
    ema52: boolean;
    markers: boolean;
  };
}

interface TooltipData {
  time: string;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: string;
  ema24: string;
  ema52: string;
}

// FIX: Updated ChartSeries interface to use v3-style generic types.
interface ChartSeries {
    candlestick: ISeriesApi<'Candlestick'>;
    volume: ISeriesApi<'Histogram'>;
    ema24: ISeriesApi<'Line'>;
    ema52: ISeriesApi<'Line'>;
}

const TradeChart: React.FC<TradeChartProps> = ({ data, visibility }) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<Partial<ChartSeries>>({});
  const markersRef = useRef<SeriesMarker<Time>[]>([]);

  const [tooltip, setTooltip] = useState<{
    visible: boolean;
    x: number;
    y: number;
    data: TooltipData | null;
  } | null>(null);

  useEffect(() => {
    if (!chartContainerRef.current || data.length === 0) return;

    chartRef.current = createChart(chartContainerRef.current, {
        height: chartContainerRef.current.clientHeight,
        width: chartContainerRef.current.clientWidth,
        layout: {
            background: { type: ColorType.Solid, color: 'transparent' },
            textColor: '#A0AEC0',
        },
        localization: {
            timeFormatter: (timestamp: Time) => {
                const date = new Date((timestamp as number) * 1000);
                return date.toLocaleString();
            },
        },
        grid: {
            vertLines: { color: 'rgba(74, 85, 104, 0.5)' },
            horzLines: { color: 'rgba(74, 85, 104, 0.5)' },
        },
        crosshair: {
            mode: CrosshairMode.Magnet,
        },
        rightPriceScale: {
            borderColor: '#4A5568',
        },
        timeScale: {
            borderColor: '#4A5568',
            timeVisible: true,
            secondsVisible: false,
        },
    });

    const chart = chartRef.current;

    chart.subscribeCrosshairMove(param => {
        if (
            !param.time ||
            param.point === undefined ||
            !chartContainerRef.current
        ) {
            setTooltip(prev => (prev?.visible ? { ...prev, visible: false } : prev));
            return;
        }

        const dataPoint = data.find(d => d.openTime / 1000 === param.time);

        if (!dataPoint) {
            setTooltip(prev => (prev?.visible ? { ...prev, visible: false } : prev));
            return;
        }

        const date = new Date(dataPoint.openTime);
        const formatPrice = (price: number) => price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
        const formatIndicator = (val: number | null | undefined) => (val != null ? val.toFixed(4) : 'N/A');

        setTooltip({
            visible: true,
            x: param.point.x,
            y: param.point.y,
            data: {
                time: date.toLocaleString(),
                open: formatPrice(dataPoint.open),
                high: formatPrice(dataPoint.high),
                low: formatPrice(dataPoint.low),
                close: formatPrice(dataPoint.close),
                volume: dataPoint.volume.toLocaleString('en-US', { maximumFractionDigits: 0 }),
                ema24: formatIndicator(dataPoint.ema24),
                ema52: formatIndicator(dataPoint.ema52),
            },
        });
    });
    
    // Series Creation
    seriesRef.current.candlestick = chart.addCandlestickSeries({
        upColor: '#48BB78', downColor: '#F56565', borderDownColor: '#F56565',
        borderUpColor: '#48BB78', wickDownColor: '#F56565', wickUpColor: '#48BB78',
    });

    seriesRef.current.volume = chart.addHistogramSeries({
        color: '#4A5568', priceFormat: { type: 'volume' }, priceScaleId: 'volume_scale',
    });
    chart.priceScale('volume_scale').applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });
    
    seriesRef.current.ema24 = chart.addLineSeries({ color: 'rgba(255, 193, 7, 0.9)', lineWidth: 2, title: 'EMA 24' });
    seriesRef.current.ema52 = chart.addLineSeries({ color: 'rgba(3, 169, 244, 0.9)', lineWidth: 2, title: 'EMA 52' });
    
    // Data setting
    const candlestickData: (CandlestickData<Time> | WhitespaceData<Time>)[] = data.map(d => ({
        time: (d.openTime / 1000) as Time, open: d.open, high: d.high, low: d.low, close: d.close,
    }));
    const volumeData: HistogramData<Time>[] = data.map(d => ({
        time: (d.openTime / 1000) as Time, value: d.volume,
        color: d.close >= d.open ? 'rgba(72, 187, 120, 0.5)' : 'rgba(245, 101, 101, 0.5)',
    }));
    
    markersRef.current = data.flatMap(d => d.markers?.map(m => ({
        time: (m.time / 1000) as Time, position: m.position, color: m.color, shape: m.shape, text: m.text,
    })) || []);

    seriesRef.current.candlestick?.setData(candlestickData);
    seriesRef.current.volume?.setData(volumeData);
    
    const ema24Data = data.filter(d => d.ema24 != null).map(d => ({ time: (d.openTime / 1000) as Time, value: d.ema24! }));
    const ema52Data = data.filter(d => d.ema52 != null).map(d => ({ time: (d.openTime / 1000) as Time, value: d.ema52! }));
    seriesRef.current.ema24?.setData(ema24Data);
    seriesRef.current.ema52?.setData(ema52Data);
    
    chart.timeScale().fitContent();

    const resizeObserver = new ResizeObserver(entries => {
        const { width, height } = entries[0].contentRect;
        chart.applyOptions({ width, height });
    });
    resizeObserver.observe(chartContainerRef.current);

    return () => {
        resizeObserver.disconnect();
        chart.remove();
        chartRef.current = null;
    };
  }, [data]);

  useEffect(() => {
    seriesRef.current.ema24?.applyOptions({ visible: visibility.ema24 });
    seriesRef.current.ema52?.applyOptions({ visible: visibility.ema52 });
    seriesRef.current.candlestick?.setMarkers(visibility.markers ? markersRef.current : []);
  }, [visibility]);

  const tooltipWidth = 180;
  const tooltipHeight = 180;
  let tooltipLeft = tooltip?.x ? tooltip.x + 20 : 0;
  let tooltipTop = tooltip?.y ? tooltip.y + 20 : 0;
  
  if (chartContainerRef.current && tooltip) {
      const containerRect = chartContainerRef.current.getBoundingClientRect();
      if (tooltipLeft + tooltipWidth > containerRect.width) tooltipLeft = tooltip.x - tooltipWidth - 20;
      if (tooltipTop + tooltipHeight > containerRect.height) tooltipTop = tooltip.y - tooltipHeight - 20;
      if (tooltipLeft < 0) tooltipLeft = 5;
      if (tooltipTop < 0) tooltipTop = 5;
  }

  return (
    <div className="w-full h-full relative">
      <div ref={chartContainerRef} className="w-full h-full" />
      
      {tooltip?.visible && tooltip.data && (
        <div
          className="absolute bg-gray-900/80 backdrop-blur-sm border border-gray-600 rounded-md p-2 text-xs text-gray-300 pointer-events-none z-20"
          style={{ top: `${tooltipTop}px`, left: `${tooltipLeft}px`, width: `${tooltipWidth}px` }}
        >
          <div className="font-semibold mb-2">{tooltip.data.time}</div>
          <div className="space-y-1 font-mono">
            <div className="flex justify-between"><span className="text-gray-400">O:</span> <span>{tooltip.data.open}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">H:</span> <span className="text-green-400">{tooltip.data.high}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">L:</span> <span className="text-red-400">{tooltip.data.low}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">C:</span> <span>{tooltip.data.close}</span></div>
            <div className="flex justify-between border-t border-gray-700 mt-1 pt-1"><span className="text-gray-400">Vol:</span> <span>{tooltip.data.volume}</span></div>
            <div className="flex justify-between border-t border-gray-700 mt-1 pt-1"><span className="text-gray-400">EMA24:</span> <span>{tooltip.data.ema24}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">EMA52:</span> <span>{tooltip.data.ema52}</span></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TradeChart;
