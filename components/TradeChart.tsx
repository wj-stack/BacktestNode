import React, { useEffect, useRef } from 'react';
import { 
    createChart, 
    ColorType, 
    IChartApi, 
    ISeriesApi, 
    SeriesMarker, 
    Time,
    CandlestickData,
    HistogramData
} from 'lightweight-charts';
import { ChartDataPoint } from '../types';

interface TradeChartProps {
  data: ChartDataPoint[];
}

const TradeChart: React.FC<TradeChartProps> = ({ data }) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const resizeObserver = useRef<ResizeObserver | null>(null);

  // Chart initialization effect
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
        layout: {
            background: { type: ColorType.Solid, color: 'transparent' },
            textColor: '#A0AEC0',
        },
        grid: {
            vertLines: { color: 'rgba(74, 85, 104, 0.5)' },
            horzLines: { color: 'rgba(74, 85, 104, 0.5)' },
        },
        crosshair: {
            mode: 1, // Magnet mode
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
    chartRef.current = chart;

    candlestickSeriesRef.current = chart.addCandlestickSeries({
        upColor: '#48BB78',
        downColor: '#F56565',
        borderDownColor: '#F56565',
        borderUpColor: '#48BB78',
        wickDownColor: '#F56565',
        wickUpColor: '#48BB78',
    });

    volumeSeriesRef.current = chart.addHistogramSeries({
        color: '#4A5568', // Base color, will be overridden by data points
        priceFormat: {
            type: 'volume',
        },
        priceScaleId: 'volume_scale', // Link to a separate price scale
    });
    // Configure the volume price scale to be displayed below the main chart
    chart.priceScale('volume_scale').applyOptions({
        scaleMargins: {
            top: 0.75, // 75% for price, 25% for volume
            bottom: 0,
        },
    });

    // Handle responsive resizing
    resizeObserver.current = new ResizeObserver(entries => {
        const { width, height } = entries[0].contentRect;
        chart.applyOptions({ width, height });
    });
    resizeObserver.current.observe(chartContainerRef.current);

    return () => {
        resizeObserver.current?.disconnect();
        chart.remove();
        chartRef.current = null;
        candlestickSeriesRef.current = null;
        volumeSeriesRef.current = null;
    };
  }, []); // Empty dependency array means this runs once on mount

  // Data update effect
  useEffect(() => {
    if (!candlestickSeriesRef.current || !volumeSeriesRef.current || !chartRef.current) {
      return;
    }

    const candlestickData: CandlestickData<Time>[] = data.map(d => ({
        time: (d.openTime / 1000) as Time,
        open: d.open,
        high: d.high,
        low: d.low,
        close: d.close,
    }));
    
    const volumeData: HistogramData<Time>[] = data.map(d => ({
        time: (d.openTime / 1000) as Time,
        value: d.volume,
        color: d.close >= d.open ? 'rgba(72, 187, 120, 0.5)' : 'rgba(245, 101, 101, 0.5)',
    }));

    const markers: SeriesMarker<Time>[] = [];
    data.forEach(d => {
        if (d.buySignal !== undefined) {
            markers.push({
                time: (d.openTime / 1000) as Time,
                position: 'belowBar',
                color: '#48BB78',
                shape: 'arrowUp',
                text: 'Buy',
            });
        }
        if (d.sellSignal !== undefined) {
            markers.push({
                time: (d.openTime / 1000) as Time,
                position: 'aboveBar',
                color: '#F56565',
                shape: 'arrowDown',
                text: 'Sell',
            });
        }
    });

    candlestickSeriesRef.current.setData(candlestickData);
    candlestickSeriesRef.current.setMarkers(markers);
    volumeSeriesRef.current.setData(volumeData);
    
    if(data.length > 0) {
      chartRef.current.timeScale().fitContent();
    }

  }, [data]); // Re-run this effect when data changes

  return <div ref={chartContainerRef} className="w-full h-full" />;
};

export default TradeChart;