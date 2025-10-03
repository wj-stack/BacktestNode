
import React, { useEffect, useRef, useState } from 'react';
import {
  createChart,
  ColorType,
  CrosshairMode,
  IChartApi,
  Time,
} from 'lightweight-charts';
import { ChartDataPoint } from '../types';

interface MacdChartProps {
  data: ChartDataPoint[];
}

interface TooltipData {
    time: string;
    macd: string;
    signal: string;
    histogram: string;
}

const MacdChart: React.FC<MacdChartProps> = ({ data }) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<{
    visible: boolean;
    x: number;
    y: number;
    data: TooltipData | null;
  } | null>(null);

  useEffect(() => {
    if (!chartContainerRef.current || data.length === 0) return;

    const chart = createChart(chartContainerRef.current, {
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

    const macdSeries = chart.addLineSeries({ color: '#2962FF', lineWidth: 2, title: 'MACD' });
    const signalSeries = chart.addLineSeries({ color: '#FF6D00', lineWidth: 2, title: 'Signal' });
    const histogramSeries = chart.addHistogramSeries({ title: 'Histogram' });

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
        const formatIndicator = (val: number | null | undefined) => (val != null ? val.toFixed(4) : 'N/A');

        setTooltip({
            visible: true,
            x: param.point.x,
            y: param.point.y,
            data: {
                time: date.toLocaleString(),
                macd: formatIndicator(dataPoint.macd),
                signal: formatIndicator(dataPoint.signal),
                histogram: formatIndicator(dataPoint.histogram),
            },
        });
    });


    const macdData = data.filter(d => d.macd != null).map(d => ({ time: (d.openTime / 1000) as Time, value: d.macd! }));
    const signalData = data.filter(d => d.signal != null).map(d => ({ time: (d.openTime / 1000) as Time, value: d.signal! }));
    const histogramData = data.filter(d => d.histogram != null).map(d => ({
        time: (d.openTime / 1000) as Time, value: d.histogram!,
        color: d.histogram! > 0 ? 'rgba(72, 187, 120, 0.7)' : 'rgba(245, 101, 101, 0.7)',
    }));
    
    macdSeries.setData(macdData);
    signalSeries.setData(signalData);
    histogramSeries.setData(histogramData);

    chart.timeScale().fitContent();

    const resizeObserver = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      chart.applyOptions({ width, height });
    });
    resizeObserver.observe(chartContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
    };
  }, [data]);

    const tooltipWidth = 180;
    const tooltipHeight = 100;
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
            <div className="flex justify-between"><span className="text-gray-400">MACD:</span> <span>{tooltip.data.macd}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Signal:</span> <span>{tooltip.data.signal}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Hist:</span> <span>{tooltip.data.histogram}</span></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MacdChart;
