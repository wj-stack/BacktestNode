
import React, { useEffect, useRef, useMemo, useState } from 'react';
import { createChart, ColorType, CrosshairMode, IChartApi, Time, CandlestickData, WhitespaceData, ISeriesApi, LineStyle, HistogramData, LogicalRange, UTCTimestamp } from 'lightweight-charts';
import { BacktestResult, StrategyParams, Trade, Kline, TradeReason, TradeType } from '../types';
import { TranslationKey } from '../i18n';
import { detectImbalances, detectCHOCH, createAdvancedSRZones, calculateFibonacciRetracement } from '../services/analysisService';
import EyeIcon from './icons/EyeIcon';

interface TradeDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  trade: Trade;
  result: BacktestResult;
  params: StrategyParams;
  t: (key: TranslationKey) => string;
  trendKlineData: Kline[];
}

const commonChartOptions = (t: (key: TranslationKey) => string) => ({
    autoSize: true,
    layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: '#A0AEC0' },
    localization: {
        timeFormatter: (timestamp: Time) => {
            const date = new Date((timestamp as number) * 1000);
            return date.toLocaleString();
        },
    },
    grid: { vertLines: { color: 'rgba(74, 85, 104, 0.2)' }, horzLines: { color: 'rgba(74, 85, 104, 0.2)' } },
    crosshair: { mode: CrosshairMode.Normal },
    timeScale: { borderColor: '#4A5568', timeVisible: true, secondsVisible: false },
    rightPriceScale: { borderColor: '#4A5568' },
});


const TradeDetailModal: React.FC<TradeDetailModalProps> = ({ isOpen, onClose, trade, result, params, t, trendKlineData }) => {
  const ltfChartContainerRef = useRef<HTMLDivElement>(null);
  const htfChartContainerRef = useRef<HTMLDivElement>(null);
  const ltfChartRef = useRef<IChartApi | null>(null);
  const htfChartRef = useRef<IChartApi | null>(null);
  const visibilityDropdownRef = useRef<HTMLDivElement>(null);

  const [isVisibilityDropdownOpen, setIsVisibilityDropdownOpen] = useState(false);
  const [visibility, setVisibility] = useState({
    tradeLines: true,
    htfSr: true,
    htfFib: true,
    ltfSignals: true,
  });

  const handleVisibilityChange = (key: keyof typeof visibility) => {
    setVisibility(prev => ({ ...prev, [key]: !prev[key] }));
  };
  
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (visibilityDropdownRef.current && !visibilityDropdownRef.current.contains(event.target as Node)) {
        setIsVisibilityDropdownOpen(false);
      }
    };
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const { ltfViewData, entryIndexInView, exitIndexInView, signalCandleIndexInView } = useMemo(() => {
    if (!trade) return { ltfViewData: [], entryIndexInView: -1, exitIndexInView: -1, signalCandleIndexInView: -1 };
    
    const entryIndex = result.chartData.findIndex(d => d.openTime === trade.time);
    if (entryIndex < 0) return { ltfViewData: [], entryIndexInView: -1, exitIndexInView: -1, signalCandleIndexInView: -1 };

    const closingTrade = result.trades.find((t, i) => i > result.trades.indexOf(trade) && (t.type === TradeType.CLOSE_LONG || t.type === TradeType.CLOSE_SHORT));
    const exitIndex = closingTrade ? result.chartData.findIndex(d => d.openTime === closingTrade.time) : -1;
    
    const PRE_CANDLES = 50;
    const POST_CANDLES = 30;

    const startIndex = Math.max(0, entryIndex - PRE_CANDLES);
    const endIndex = Math.min(result.chartData.length, (exitIndex !== -1 ? exitIndex : entryIndex) + POST_CANDLES);

    const dataSlice = result.chartData.slice(startIndex, endIndex);

    return {
      ltfViewData: dataSlice,
      entryIndexInView: entryIndex - startIndex,
      exitIndexInView: exitIndex !== -1 ? exitIndex - startIndex : -1,
      signalCandleIndexInView: entryIndex - startIndex - 1 >= 0 ? entryIndex - startIndex - 1 : 0
    };
  }, [trade, result]);

  const { htfViewData, htfHighlightData } = useMemo(() => {
    if (!trendKlineData.length || !ltfViewData.length) return { htfViewData: [], htfHighlightData: [] };
    const ltfStartTime = ltfViewData[0].openTime;
    const ltfEndTime = ltfViewData[ltfViewData.length - 1].openTime;
    
    const htfCandlestickData = trendKlineData.map(k => ({
        time: (k.openTime / 1000) as Time, open: k.open, high: k.high, low: k.low, close: k.close
    }));

    const htfHighlightHistogramData = trendKlineData.map(k => ({
        time: (k.openTime / 1000) as Time,
        value: (k.openTime >= ltfStartTime && k.openTime <= ltfEndTime) ? 1 : 0,
        color: 'rgba(0, 188, 212, 0.15)'
    }));
    
    return { htfViewData: htfCandlestickData, htfHighlightData: htfHighlightHistogramData };
  }, [trendKlineData, ltfViewData]);


  // LTF Chart Effect
  useEffect(() => {
    const container = ltfChartContainerRef.current;
    if (!isOpen || !container || ltfViewData.length === 0 || entryIndexInView === -1) return;
    
    const chart = createChart(container, { ...commonChartOptions(t) });
    ltfChartRef.current = chart;

    const candlestickSeries = (chart as any).addCandlestickSeries({
      upColor: '#48BB78', downColor: '#F56565', borderDownColor: '#F56565',
      borderUpColor: '#48BB78', wickDownColor: '#F56565', wickUpColor: '#48BB78',
    });

    const candlestickData: (CandlestickData<Time> | WhitespaceData<Time>)[] = ltfViewData.map((d, index) => ({
        time: (d.openTime / 1000) as Time, open: d.open, high: d.high, low: d.low, close: d.close,
        ...(index === signalCandleIndexInView && { borderColor: '#0BC5EA', borderUpColor: '#0BC5EA', borderDownColor: '#0BC5EA' })
    }));
    candlestickSeries.setData(candlestickData);

    if (visibility.tradeLines) {
        candlestickSeries.createPriceLine({ price: trade.price, color: '#0BC5EA', lineWidth: 2, lineStyle: LineStyle.Solid, axisLabelVisible: true, title: t('tradeDetailToggleEntry') });
        if (trade.stopLossPrice) candlestickSeries.createPriceLine({ price: trade.stopLossPrice, color: '#F56565', lineWidth: 2, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: 'SL' });
        if (trade.takeProfitPrice) candlestickSeries.createPriceLine({ price: trade.takeProfitPrice, color: '#48BB78', lineWidth: 2, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: 'TP' });
    }

    const markers = [];
    markers.push({ time: (ltfViewData[entryIndexInView].openTime / 1000) as Time, position: trade.type === TradeType.OPEN_LONG ? 'belowBar' : 'aboveBar', color: '#38B2AC', shape: trade.type === TradeType.OPEN_LONG ? 'arrowUp' : 'arrowDown', text: 'Entry' });
    if (exitIndexInView !== -1) {
       markers.push({ time: (ltfViewData[exitIndexInView].openTime / 1000) as Time, position: trade.type === TradeType.OPEN_LONG ? 'aboveBar' : 'belowBar', color: '#A0AEC0', shape: trade.type === TradeType.OPEN_LONG ? 'arrowDown' : 'arrowUp', text: 'Exit' });
    }
    candlestickSeries.setMarkers(markers);
    
    const reasons = new Set(trade.reasons);
    
    if(visibility.ltfSignals) {
        if(reasons.has(TradeReason.SMC_IMBALANCE_BULLISH) || reasons.has(TradeReason.SMC_IMBALANCE_BEARISH)) {
            const imbalances = detectImbalances(ltfViewData);
            const relevantImbalance = imbalances.find(imb => imb.detectedAtIndex <= signalCandleIndexInView && ltfViewData[signalCandleIndexInView].low <= imb.endPrice && ltfViewData[signalCandleIndexInView].high >= imb.startPrice);
            if (relevantImbalance) {
                const color = relevantImbalance.type === 'BULLISH' ? 'rgba(72, 187, 120, 0.5)' : 'rgba(245, 101, 101, 0.5)';
                candlestickSeries.createPriceLine({ price: relevantImbalance.startPrice, color, lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: false, title: `FVG` });
                candlestickSeries.createPriceLine({ price: relevantImbalance.endPrice, color, lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: false, title: `FVG` });
            }
        }
        if(reasons.has(TradeReason.CHOCH_BULLISH) || reasons.has(TradeReason.CHOCH_BEARISH)) {
            const chochEvents = detectCHOCH(ltfViewData, 5);
            const relevantChoch = chochEvents.find(c => c.index <= signalCandleIndexInView);
             if (relevantChoch) {
                const color = relevantChoch.type === 'BULLISH' ? '#2962FF' : '#FF6D00';
                candlestickSeries.createPriceLine({ price: relevantChoch.level, color, lineWidth: 1, lineStyle: LineStyle.Solid, axisLabelVisible: true, title: `CHOCH @ ${relevantChoch.level.toFixed(2)}` });
            }
        }
    }
    
    chart.timeScale().fitContent();

    return () => {
        chart.remove();
        ltfChartRef.current = null;
    };
  }, [isOpen, ltfViewData, entryIndexInView, exitIndexInView, signalCandleIndexInView, trade, params, visibility, t]);


  // HTF Chart Effect
  useEffect(() => {
    const container = htfChartContainerRef.current;
    if (!isOpen || !container || htfViewData.length === 0) return;

    const chart = createChart(container, { ...commonChartOptions(t) });
    htfChartRef.current = chart;
    
    const candlestickSeries = (chart as any).addCandlestickSeries({ upColor: '#48BB78', downColor: '#F56565', borderDownColor: '#F56565', borderUpColor: '#48BB78', wickDownColor: '#F56565', wickUpColor: '#48BB78' });
    candlestickSeries.setData(htfViewData);

    const highlightSeries = (chart as any).addHistogramSeries({ priceScaleId: 'highlight_scale', lastValueVisible: false, priceLineVisible: false });
    highlightSeries.setData(htfHighlightData);
    chart.priceScale('highlight_scale').applyOptions({ visible: false });
    
    const relevantHtfData = trendKlineData.filter(k => k.openTime <= trade.time);
    const reasons = new Set(trade.reasons);
    
    if (visibility.htfSr && params.useSR && (reasons.has(TradeReason.IN_SUPPORT_ZONE) || reasons.has(TradeReason.IN_RESISTANCE_ZONE))) {
        const htfZones = createAdvancedSRZones(relevantHtfData, 10, 0.3, true);
        const entryPrice = trade.price;
        const activeZone = htfZones.find(zone => entryPrice >= zone.startPrice && entryPrice <= zone.endPrice);
        if (activeZone) {
            const lineColor = activeZone.type === 'SUPPORT' ? '#48BB78' : '#F56565';
            candlestickSeries.createPriceLine({ price: activeZone.startPrice, color: lineColor, lineWidth: 1, lineStyle: LineStyle.Solid, axisLabelVisible: true, title: `HTF ${activeZone.type}` });
            candlestickSeries.createPriceLine({ price: activeZone.endPrice, color: lineColor, lineWidth: 1, lineStyle: LineStyle.Solid, axisLabelVisible: false, title: `` });
        }
    }

    if (visibility.htfFib && params.useFibonacci && (reasons.has(TradeReason.FIB_RETRACEMENT_SUPPORT) || reasons.has(TradeReason.FIB_RETRACEMENT_RESISTANCE))) {
        const fibRetracement = calculateFibonacciRetracement(relevantHtfData, 200);
        if (fibRetracement?.levels) {
            Object.entries(fibRetracement.levels).forEach(([level, price]) => {
                candlestickSeries.createPriceLine({ price, color: 'rgba(255, 193, 7, 0.7)', lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: true, title: `Fib ${level}` });
            });
        }
    }
    
    const ltfStartTime = ltfViewData[0]?.openTime / 1000 as UTCTimestamp;
    const ltfEndTime = ltfViewData[ltfViewData.length-1]?.openTime / 1000 as UTCTimestamp;
    
    if (ltfStartTime && ltfEndTime) {
        const htfDataForRange = htfViewData.filter(d => (d.time as UTCTimestamp) >= ltfStartTime && (d.time as UTCTimestamp) <= ltfEndTime);
        if (htfDataForRange.length > 2) {
            const fromIndex = htfViewData.indexOf(htfDataForRange[0]) - 15;
            const toIndex = htfViewData.indexOf(htfDataForRange[htfDataForRange.length - 1]) + 15;
            chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, fromIndex), to: Math.min(htfViewData.length -1, toIndex) });
        } else {
             chart.timeScale().fitContent();
        }
    } else {
        chart.timeScale().fitContent();
    }
    
    return () => {
        chart.remove();
        htfChartRef.current = null;
    };
  }, [isOpen, htfViewData, htfHighlightData, trade, params, trendKlineData, visibility, ltfViewData, t]);


  if (!isOpen) return null;
  
  const Toggle: React.FC<{ label: string; checked: boolean; onChange: () => void; }> = ({ label, checked, onChange }) => (
    <label className="flex items-center w-full px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 cursor-pointer">
        <input type="checkbox" checked={checked} onChange={onChange} className="form-checkbox h-4 w-4 text-cyan-500 bg-gray-900 border-gray-600 rounded-sm focus:ring-cyan-500 focus:ring-offset-gray-800" />
        <span className="ml-3">{label}</span>
    </label>
);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div 
        className="bg-gray-800 rounded-lg shadow-2xl border border-gray-700 w-full max-w-6xl h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center p-3 border-b border-gray-700 flex-shrink-0">
          <div className="flex items-center space-x-4">
            <h3 className="text-xl font-bold text-cyan-300">{t('tradeDetailTitle')}</h3>
            <div ref={visibilityDropdownRef} className="relative">
              <button
                onClick={() => setIsVisibilityDropdownOpen(!isVisibilityDropdownOpen)}
                className="p-1.5 rounded-md text-gray-400 hover:bg-gray-700 hover:text-white transition-colors"
                title={t('tradeDetailChartVisibility')}
              >
                <EyeIcon className="w-5 h-5" />
              </button>
              {isVisibilityDropdownOpen && (
                <div className="absolute left-0 mt-2 w-56 bg-gray-800 border border-gray-600 rounded-md shadow-lg z-30">
                  <Toggle label={t('tradeDetailToggleSlTp')} checked={visibility.tradeLines} onChange={() => handleVisibilityChange('tradeLines')} />
                  <Toggle label={t('tradeDetailToggleHtfSr')} checked={visibility.htfSr} onChange={() => handleVisibilityChange('htfSr')} />
                  <Toggle label={t('tradeDetailToggleHtfFib')} checked={visibility.htfFib} onChange={() => handleVisibilityChange('htfFib')} />
                  <Toggle label={t('tradeDetailToggleLtfSignals')} checked={visibility.ltfSignals} onChange={() => handleVisibilityChange('ltfSignals')} />
                </div>
              )}
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-2xl font-bold">&times;</button>
        </div>
        <div className="flex-grow p-4 flex flex-col space-y-4 overflow-hidden">
            <div className="flex-shrink-0 h-1/3 flex flex-col">
                 <h4 className="text-md font-semibold text-gray-300 mb-2 pl-2">{t('tradeDetailHtfChartTitle')}</h4>
                 <div ref={htfChartContainerRef} className="w-full h-full flex-grow" />
            </div>
             <div className="flex-grow h-2/3 flex flex-col">
                 <h4 className="text-md font-semibold text-gray-300 mb-2 pl-2">{t('tradeDetailLtfChartTitle')}</h4>
                 <div ref={ltfChartContainerRef} className="w-full h-full flex-grow" />
            </div>
        </div>
      </div>
    </div>
  );
};

export default TradeDetailModal;
