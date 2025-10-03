
import React, { useEffect, useRef, useState } from 'react';
import {
  createChart,
  ColorType,
  CrosshairMode,
  IChartApi,
  Time,
  LineData,
} from 'lightweight-charts';
import { EquityDataPoint } from '../types';

interface EquityCurveChartProps {
  data: EquityDataPoint[];
}

interface TooltipData {
    time: string;
    value: string;
}

const EquityCurveChart: React.FC<EquityCurveChartProps> = ({ data }) => {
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
                const year = date.getFullYear();
                const month = (date.getMonth() + 1).toString().padStart(2, '0');
                const day = date.getDate().toString().padStart(2, '0');
                const hours = date.getHours().toString().padStart(2, '0');
                const minutes = date.getMinutes().toString().padStart(2, '0');

                return `${year}-${month}-${day} ${hours}:${minutes}`;
            },
            priceFormatter: (price: number) => `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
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

    const lineSeries = chart.addLineSeries({
        color: '#2DD4BF',
        lineWidth: 2,
    });
    
    chart.subscribeCrosshairMove(param => {
        if (
            !param.time ||
            param.point === undefined ||
            !param.seriesData.size ||
            !chartContainerRef.current
        ) {
            setTooltip(prev => (prev?.visible ? { ...prev, visible: false } : prev));
            return;
        }

        const seriesData = param.seriesData.get(lineSeries) as LineData<Time> | undefined;
        if (!seriesData) {
            setTooltip(prev => (prev?.visible ? { ...prev, visible: false } : prev));
            return;
        }
      
        const price = seriesData.value;
        const date = new Date((param.time as number) * 1000);
        
        setTooltip({
            visible: true,
            x: param.point.x,
            y: param.point.y,
            data: {
                time: date.toLocaleString(),
                value: `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
            },
        });
    });

    const formattedData = data.map(d => ({
        time: (d.time / 1000) as Time,
        value: d.value,
    }));

    lineSeries.setData(formattedData);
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
  const tooltipHeight = 60;
  let tooltipLeft = tooltip?.x ? tooltip.x + 20 : 0;
  let tooltipTop = tooltip?.y ? tooltip.y + 20 : 0;
  
  if (chartContainerRef.current && tooltip) {
      const containerRect = chartContainerRef.current.getBoundingClientRect();
      if (tooltipLeft + tooltipWidth > containerRect.width) {
          tooltipLeft = tooltip.x - tooltipWidth - 20;
      }
      if (tooltipTop + tooltipHeight > containerRect.height) {
          tooltipTop = tooltip.y - tooltipHeight - 20;
      }
      if (tooltipLeft < 0) tooltipLeft = 5;
      if (tooltipTop < 0) tooltipTop = 5;
  }

  return (
    <div className="w-full h-full relative">
      <div ref={chartContainerRef} className="w-full h-full" />
      {tooltip?.visible && tooltip.data && (
        <div
          className="absolute bg-gray-900/80 backdrop-blur-sm border border-gray-600 rounded-md p-2 text-xs text-gray-300 pointer-events-none z-20"
          style={{ top: `${tooltipTop}px`, left: `${tooltipLeft}px` }}
        >
          <div className="font-semibold mb-1">{tooltip.data.time}</div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400 mr-2">Equity:</span>
            <span className="font-mono text-cyan-400">{tooltip.data.value}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default EquityCurveChart;
