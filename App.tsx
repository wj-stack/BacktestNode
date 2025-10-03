
import React, { useState, useCallback, useMemo, useRef } from 'react';
import { StrategyParams, BacktestResult, Kline, MacdPoint, ChartDataPoint, Trade, TradeType, MarkerData, EquityDataPoint, TradeReason, KeyZone, LiveSignalResult, PlannedTrade } from './types';
import ResultsDashboard from './components/ResultsDashboard';
import { fetchKlineData, fetchLatestKlineData } from './services/binanceService';
import { calculateMACD, calculateEMA } from './services/indicatorService';
import { createAdvancedSRZones, isBearishPinbar, isBullishPinbar, calculateFibonacciRetracement, detectMacdDivergence, detectImbalances, detectCHOCH } from './services/analysisService';
import { Language, useTranslations, TranslationKey } from './i18n';
import Toolbar from './components/Toolbar';
import SignalModal from './components/SignalModal';
import ConfigurationModal from './components/ConfigurationModal';

const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
};

export default function App() {
  const [backtestResult, setBacktestResult] = useState<BacktestResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isRerunning, setIsRerunning] = useState<boolean>(false);
  const [isSignalLoading, setIsSignalLoading] = useState<boolean>(false);
  const [isSignalModalOpen, setIsSignalModalOpen] = useState<boolean>(false);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [language, setLanguage] = useState<Language>('zh');
  
  const [trendKlineData, setTrendKlineData] = useState<Kline[]>([]);
  const [entryKlineData, setEntryKlineData] = useState<Kline[]>([]);
  const [liveSignal, setLiveSignal] = useState<LiveSignalResult | null>(null);

  const [indicatorVisibility, setIndicatorVisibility] = useState({
    ema24: true,
    ema52: true,
    markers: true,
  });

  const [params, setParams] = useState<StrategyParams>(() => {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(endDate.getMonth() - 3);

    return {
      symbol: 'BTCUSDT',
      trendInterval: '4h',
      entryInterval: '15m',
      startDate: formatDate(startDate),
      endDate: formatDate(endDate),
      initialCapital: 10000,
      leverage: 10,
      commissionRate: 0.1,
      shortingEnabled: true,
      riskRewardRatio: 2,
      stopLoss: 2, // This is now a fallback, SL is calculated dynamically
      maxRiskPerTrade: 1,
      macdFast: 12,
      macdSlow: 26,
      macdSignal: 9,
      useMACDAnalysis: true,
      useFibonacci: true,
      useSR: true,
      useMACDCrossover: true,
      useSMC: false,
      useCHOCH: false,
      usePinbar: false,
    };
  });
  
  const lastRunParams = useRef<StrategyParams | null>(null);

  const t = useTranslations(language);

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
  };

  const handleVisibilityChange = (indicator: keyof typeof indicatorVisibility) => {
    setIndicatorVisibility(prev => ({ ...prev, [indicator]: !prev[indicator] }));
  };
  
  const intervalToMinutes = (interval: string): number => {
    const unit = interval.slice(-1);
    const value = parseInt(interval.slice(0, -1));
    switch (unit) {
        case 'm': return value;
        case 'h': return value * 60;
        case 'd': return value * 60 * 24;
        case 'w': return value * 60 * 24 * 7;
        default: return 0;
    }
  };

  const executeBacktest = useCallback((currentParams: StrategyParams, trendData: Kline[], entryData: Kline[]): BacktestResult => {
      const trendMacdData: MacdPoint[] = currentParams.useMACDAnalysis 
          ? calculateMACD(trendData.map(k => k.close), currentParams.macdFast, currentParams.macdSlow, currentParams.macdSignal) : [];
      const imbalances = currentParams.useSMC ? detectImbalances(entryData) : [];
      const chochSignals = currentParams.useCHOCH ? detectCHOCH(entryData, 5) : [];

      let portfolioEquity = currentParams.initialCapital;
      let cash = currentParams.initialCapital;
      const trades: Trade[] = [];
      const equityCurve: EquityDataPoint[] = [{ time: entryData[0].openTime, value: currentParams.initialCapital }];
      const commissionFactor = currentParams.commissionRate / 100;
      let totalCommissionPaid = 0;

      const entryClosePrices = entryData.map(k => k.close);
      const macdData: MacdPoint[] = calculateMACD(entryClosePrices, currentParams.macdFast, currentParams.macdSlow, currentParams.macdSignal);
      const ema24Data = calculateEMA(entryClosePrices, 24);
      const ema52Data = calculateEMA(entryClosePrices, 52);

      let currentPosition: { type: 'LONG' | 'SHORT'; entryPrice: number; quantity: number; stopLossPrice: number; takeProfitPrice: number; } | null = null;
      let plannedTrade: PlannedTrade | null = null;
      
      const findCorrespondingTrendIndex = (entryTime: number, trendData: Kline[]) => {
          for (let i = trendData.length - 1; i >= 0; i--) { if (trendData[i].openTime <= entryTime) return i; } return 0;
      };

      let lastTrendIndex = -1;
      let keyZones: KeyZone[] = [];
      let fibRetracement: ReturnType<typeof calculateFibonacciRetracement> = null;
      
      for (let i = 1; i < entryData.length; i++) {
        const kline = entryData[i];
        const trendIndex = findCorrespondingTrendIndex(kline.openTime, trendData);

        // Recalculate HTF analysis only when a new HTF candle starts to optimize performance
        // This also prevents look-ahead bias by using only data available up to this point in time.
        if (trendIndex !== lastTrendIndex) {
            const currentTrendDataSlice = trendData.slice(0, trendIndex + 1);
            if (currentParams.useSR && currentTrendDataSlice.length > 21) { // Min length for swing points (pivotLegs * 2 + 1)
                keyZones = createAdvancedSRZones(currentTrendDataSlice, 10, 0.3, true);
            }
            if (currentParams.useFibonacci && currentTrendDataSlice.length > 1) {
                fibRetracement = calculateFibonacciRetracement(currentTrendDataSlice, 200);
            }
            lastTrendIndex = trendIndex;
        }
        
        // 1. Manage existing open position
        if (currentPosition) {
            let closePrice: number | null = null;
            let exitReason: TradeReason | null = null;
            
            if (currentPosition.type === 'LONG') {
                if (kline.low <= currentPosition.stopLossPrice) { closePrice = currentPosition.stopLossPrice; exitReason = TradeReason.STOP_LOSS; } 
                else if (kline.high >= currentPosition.takeProfitPrice) { closePrice = currentPosition.takeProfitPrice; exitReason = TradeReason.TAKE_PROFIT; }
            } else { // SHORT
                if (kline.high >= currentPosition.stopLossPrice) { closePrice = currentPosition.stopLossPrice; exitReason = TradeReason.STOP_LOSS; } 
                else if (kline.low <= currentPosition.takeProfitPrice) { closePrice = currentPosition.takeProfitPrice; exitReason = TradeReason.TAKE_PROFIT; }
            }
            if (closePrice !== null && exitReason !== null) {
                const exitSignal = currentPosition.type === 'LONG' ? TradeType.CLOSE_LONG : TradeType.CLOSE_SHORT;
                const entryValue = currentPosition.quantity * currentPosition.entryPrice;
                const closeValue = currentPosition.quantity * closePrice;
                const pnl = (exitSignal === TradeType.CLOSE_LONG) ? (closeValue - entryValue) : (entryValue - closeValue);
                const commission = closeValue * commissionFactor;
                totalCommissionPaid += commission;
                portfolioEquity += pnl - commission;
                const marginReleased = entryValue / currentParams.leverage;
                cash += marginReleased + pnl - commission;
                trades.push({ type: exitSignal, price: closePrice, time: kline.openTime, value: closeValue, marginUsed: 0, pnl, equityAfterTrade: portfolioEquity, reasons: [exitReason], commission });
                currentPosition = null;
            }
        }
        
        // 2. Check and execute or invalidate planned trade
        if (!currentPosition && plannedTrade) {
            const isInvalidated = (plannedTrade.direction === 'LONG' && kline.low < plannedTrade.invalidationPrice) || (plannedTrade.direction === 'SHORT' && kline.high > plannedTrade.invalidationPrice);
            if (isInvalidated) {
                plannedTrade = null;
            } else {
                const isExecuted = (plannedTrade.direction === 'LONG' && kline.low <= plannedTrade.entryPrice) || (plannedTrade.direction === 'SHORT' && kline.high >= plannedTrade.entryPrice);
                if (isExecuted) {
                    const { entryPrice, stopLossPrice, takeProfitPrice, direction, reasons } = plannedTrade;
                    const priceDiffPerUnit = Math.abs(entryPrice - stopLossPrice);
                    const riskAmount = portfolioEquity * (currentParams.maxRiskPerTrade / 100);
                    const quantity = riskAmount / priceDiffPerUnit;
                    const positionValue = quantity * entryPrice;
                    const marginUsed = positionValue / currentParams.leverage;
                    const commission = positionValue * commissionFactor;
                    
                    if (marginUsed + commission <= cash) {
                        totalCommissionPaid += commission;
                        currentPosition = { type: direction, entryPrice, quantity, stopLossPrice, takeProfitPrice };
                        cash -= (marginUsed + commission);
                        portfolioEquity -= commission;
                        trades.push({ type: (direction === 'LONG' ? TradeType.OPEN_LONG : TradeType.OPEN_SHORT), price: entryPrice, time: kline.openTime, value: positionValue, marginUsed, equityAfterTrade: portfolioEquity, reasons, commission, stopLossPrice, takeProfitPrice });
                    }
                    plannedTrade = null;
                }
            }
        }

        // 3. Look for new signals to create a trade plan
        if (!currentPosition && !plannedTrade) {
            const htfContextReasons: TradeReason[] = [];
            const isAnyHtfEnabled = currentParams.useSR || currentParams.useFibonacci || currentParams.useMACDAnalysis;
            let activeHtfDirection: 'BUY' | 'SELL' | 'ANY' | 'NONE';

            if (isAnyHtfEnabled) {
                if (currentParams.useSR) keyZones.forEach(zone => { if (kline.low <= zone.endPrice && kline.high >= zone.startPrice) htfContextReasons.push(zone.type === 'SUPPORT' ? TradeReason.IN_SUPPORT_ZONE : TradeReason.IN_RESISTANCE_ZONE); });
                if (currentParams.useFibonacci && fibRetracement?.levels) Object.values(fibRetracement.levels).forEach(level => { const tolerance = level * 0.002; if (kline.low <= level + tolerance && kline.high >= level - tolerance) htfContextReasons.push(fibRetracement.trend === 'UP' ? TradeReason.FIB_RETRACEMENT_SUPPORT : TradeReason.FIB_RETRACEMENT_RESISTANCE); });
                if (currentParams.useMACDAnalysis && trendIndex > 50) { const divergence = detectMacdDivergence(trendData.slice(Math.max(0, trendIndex - 60), trendIndex + 1), trendMacdData.slice(Math.max(0, trendIndex - 60), trendIndex + 1)); if (divergence) htfContextReasons.push(divergence === 'BULLISH' ? TradeReason.BULLISH_DIVERGENCE_ENTRY : TradeReason.BEARISH_DIVERGENCE_ENTRY); }
                
                const hasBuySignal = htfContextReasons.some(r => new Set([TradeReason.IN_SUPPORT_ZONE, TradeReason.FIB_RETRACEMENT_SUPPORT, TradeReason.BULLISH_DIVERGENCE_ENTRY]).has(r));
                const hasSellSignal = htfContextReasons.some(r => new Set([TradeReason.IN_RESISTANCE_ZONE, TradeReason.FIB_RETRACEMENT_RESISTANCE, TradeReason.BEARISH_DIVERGENCE_ENTRY]).has(r));
                if (hasBuySignal && !hasSellSignal) activeHtfDirection = 'BUY'; else if (hasSellSignal && !hasBuySignal) activeHtfDirection = 'SELL'; else activeHtfDirection = 'NONE';
            } else activeHtfDirection = 'ANY';
            
            if (activeHtfDirection !== 'NONE') {
                let entrySignal: 'BUY' | 'SELL' | null = null; let ltfTriggerReason: TradeReason | null = null;
                const canBuy = activeHtfDirection === 'BUY' || activeHtfDirection === 'ANY'; const canSell = activeHtfDirection === 'SELL' || activeHtfDirection === 'ANY';
                const signalKline = entryData[i-1]; // Signal is on the previous candle's close
                const prevMacd = macdData[i-1]; const currentMacd = macdData[i];

                if (currentParams.useCHOCH) { const choch = chochSignals.find(c => c.index === i-1); if(choch){ if (choch.type === 'BULLISH' && canBuy) { entrySignal = 'BUY'; ltfTriggerReason = TradeReason.CHOCH_BULLISH; } else if (choch.type === 'BEARISH' && canSell && currentParams.shortingEnabled) { entrySignal = 'SELL'; ltfTriggerReason = TradeReason.CHOCH_BEARISH; } } }
                if (!entrySignal && currentParams.useSMC) { const bullImb = imbalances.filter(imb => imb.type === 'BULLISH' && imb.detectedAtIndex < i-1).pop(); if (bullImb && signalKline.low <= bullImb.endPrice && canBuy) { entrySignal = 'BUY'; ltfTriggerReason = TradeReason.SMC_IMBALANCE_BULLISH; } const bearImb = imbalances.filter(imb => imb.type === 'BEARISH' && imb.detectedAtIndex < i-1).pop(); if (!entrySignal && bearImb && signalKline.high >= bearImb.startPrice && canSell && currentParams.shortingEnabled) { entrySignal = 'SELL'; ltfTriggerReason = TradeReason.SMC_IMBALANCE_BEARISH; } }
                if (!entrySignal && currentParams.usePinbar) { if (isBullishPinbar(signalKline) && canBuy) { entrySignal = 'BUY'; ltfTriggerReason = TradeReason.PINBAR_SUPPORT_ZONE; } else if (isBearishPinbar(signalKline) && canSell && currentParams.shortingEnabled) { entrySignal = 'SELL'; ltfTriggerReason = TradeReason.PINBAR_RESISTANCE_ZONE; } }
                if (!entrySignal && currentParams.useMACDCrossover) { const isBuyCrossover = prevMacd?.histogram && currentMacd?.histogram && prevMacd.histogram < 0 && currentMacd.histogram > 0; if (isBuyCrossover && canBuy) { entrySignal = 'BUY'; ltfTriggerReason = TradeReason.MACD_CROSSOVER; } const isSellCrossover = prevMacd?.histogram && currentMacd?.histogram && prevMacd.histogram > 0 && currentMacd.histogram < 0; if (isSellCrossover && canSell && currentParams.shortingEnabled) { entrySignal = 'SELL'; ltfTriggerReason = TradeReason.MACD_CROSSOVER; } }
                
                if (entrySignal && ltfTriggerReason) {
                    const candleRange = signalKline.high - signalKline.low;
                    if (candleRange > 0) {
                        const entryPrice = entrySignal === 'BUY' ? signalKline.low + candleRange * 0.5 : signalKline.high - candleRange * 0.5;
                        const stopLossPrice = entrySignal === 'BUY' ? signalKline.low : signalKline.high;
                        const priceDiffPerUnit = Math.abs(entryPrice - stopLossPrice);
                        if (priceDiffPerUnit > 0) {
                            const takeProfitPrice = entrySignal === 'BUY' ? entryPrice + priceDiffPerUnit * currentParams.riskRewardRatio : entryPrice - priceDiffPerUnit * currentParams.riskRewardRatio;
                            plannedTrade = { direction: entrySignal === 'BUY' ? 'LONG' : 'SHORT', entryPrice, stopLossPrice, takeProfitPrice, invalidationPrice: stopLossPrice, reasons: [...htfContextReasons, ltfTriggerReason], time: kline.openTime };
                        }
                    }
                }
            }
        }

        let currentTotalValue = cash;
        if (currentPosition) { const currentPrice = kline.close; const marketValue = currentPosition.quantity * currentPrice; const marginUsed = (currentPosition.quantity * currentPosition.entryPrice) / currentParams.leverage; const pnl = (currentPosition.type === 'LONG') ? (marketValue - (currentPosition.quantity * currentPosition.entryPrice)) : ((currentPosition.quantity * currentPosition.entryPrice) - marketValue); currentTotalValue = cash + marginUsed + pnl; }
        equityCurve.push({ time: kline.openTime, value: currentTotalValue });
      }

      let finalValue = cash;
      if (currentPosition) { const finalPrice = entryData[entryData.length - 1].close; const entryValue = currentPosition.quantity * currentPosition.entryPrice; const finalMarketValue = currentPosition.quantity * finalPrice; const pnl = (currentPosition.type === 'LONG') ? (finalMarketValue - entryValue) : (entryValue - finalMarketValue); finalValue = cash + (entryValue / currentParams.leverage) + pnl; }
      const totalReturn = ((finalValue - currentParams.initialCapital) / currentParams.initialCapital) * 100;
      const closedTrades = trades.filter(t => t.pnl !== undefined);
      const wins = closedTrades.filter(t => t.pnl! > 0).length;
      const winRate = closedTrades.length > 0 ? (wins / closedTrades.length) * 100 : 0;
      const calculateMaxDrawdown = (curve: EquityDataPoint[]): number => { let peak = -Infinity; let maxDD = 0; for (const point of curve) { if (point.value > peak) peak = point.value; const dd = (point.value - peak) / peak; if (dd < maxDD) maxDD = dd; } return maxDD * 100; };
      const maxDrawdown = calculateMaxDrawdown(equityCurve);
      
      const chartData: ChartDataPoint[] = entryData.map((k, i) => {
        const tradesOnBar = trades.filter(t => t.time === k.openTime);
        const markers: MarkerData[] | undefined = tradesOnBar.length > 0 ? tradesOnBar.map(trade => { const isBuy = trade.type === TradeType.OPEN_LONG || trade.type === TradeType.CLOSE_SHORT; return { time: k.openTime, position: isBuy ? 'belowBar' : 'aboveBar', color: isBuy ? '#48BB78' : '#F56565', shape: isBuy ? 'arrowUp' : 'arrowDown', text: t(`tradeType_${trade.type}` as TranslationKey) }; }) : undefined;
        return { ...k, ...macdData[i], ema24: ema24Data[i], ema52: ema52Data[i], markers };
      });
      return { finalValue, totalReturn, tradeCount: closedTrades.length, winRate, maxDrawdown, totalCommission: totalCommissionPaid, trades, chartData, equityCurve };
  }, [t]);

  const handleRunBacktest = useCallback(async () => {
    setIsConfigModalOpen(false);
    setIsLoading(true);
    setError(null);
    setBacktestResult(null);
    
    try {
      if (intervalToMinutes(params.entryInterval) >= intervalToMinutes(params.trendInterval)) { throw new Error("Entry timeframe must be shorter than the trend timeframe."); }
      const newTrendData = await fetchKlineData(params.symbol, params.trendInterval, params.startDate, params.endDate);
      const newEntryData = await fetchKlineData(params.symbol, params.entryInterval, params.startDate, params.endDate);
      if (newEntryData.length < 50 || newTrendData.length < 50) { throw new Error("Not enough historical data for the selected date range. Please select a longer period."); }
      setTrendKlineData(newTrendData);
      setEntryKlineData(newEntryData);
      const result = executeBacktest(params, newTrendData, newEntryData);
      setBacktestResult(result);
      lastRunParams.current = params;
    } catch (e: any) { setError(e.message || "An unknown error occurred."); } finally { setIsLoading(false); }
  }, [executeBacktest, params]);
  
  const handleRerunBacktest = useCallback(() => {
    if (!lastRunParams.current || trendKlineData.length === 0 || entryKlineData.length === 0) { setError("No data available to re-run. Please fetch data first."); return; }
    setIsConfigModalOpen(false);
    setIsRerunning(true);
    setError(null);
    setBacktestResult(null);
    setTimeout(() => {
        try { const result = executeBacktest(params, trendKlineData, entryKlineData); setBacktestResult(result); } catch (e: any) { setError(e.message || "An unknown error occurred during re-run."); } finally { setIsRerunning(false); }
    }, 50);
  }, [params, trendKlineData, entryKlineData, executeBacktest]);

  const analyzeLatestCandle = useCallback((currentParams: StrategyParams, trendData: Kline[], entryData: Kline[]): LiveSignalResult => {
      const i = entryData.length - 1;
      if (i < 1) return { suggestion: 'HOLD', reason: 'Not enough recent data.', timestamp: Date.now() };
      
      const kline = entryData[i];
      const entryClosePrices = entryData.map(k => k.close);
      const macdData = calculateMACD(entryClosePrices, currentParams.macdFast, currentParams.macdSlow, currentParams.macdSignal);
      const prevMacd = macdData[i - 1]; const currentMacd = macdData[i];
      const keyZones = createAdvancedSRZones(trendData, 10, 0.3, currentParams.useSR);
      const trendMacdData = currentParams.useMACDAnalysis ? calculateMACD(trendData.map(k => k.close), currentParams.macdFast, currentParams.macdSlow, currentParams.macdSignal) : [];
      const fibRetracement = currentParams.useFibonacci ? calculateFibonacciRetracement(trendData, 200) : null;
      const imbalances = currentParams.useSMC ? detectImbalances(entryData) : [];
      const chochSignals = currentParams.useCHOCH ? detectCHOCH(entryData, 5) : [];
      
      const htfContextReasons: TradeReason[] = [];
      const isAnyHtfEnabled = currentParams.useSR || currentParams.useFibonacci || currentParams.useMACDAnalysis;
      let activeHtfDirection: 'BUY' | 'SELL' | 'ANY' | 'NONE';

      if (isAnyHtfEnabled) {
          if (currentParams.useSR) keyZones.forEach(zone => { if (kline.low <= zone.endPrice && kline.high >= zone.startPrice) htfContextReasons.push(zone.type === 'SUPPORT' ? TradeReason.IN_SUPPORT_ZONE : TradeReason.IN_RESISTANCE_ZONE); });
          if (currentParams.useFibonacci && fibRetracement?.levels) Object.values(fibRetracement.levels).forEach(level => { const tolerance = level * 0.002; if (kline.low <= level + tolerance && kline.high >= level - tolerance) htfContextReasons.push(fibRetracement.trend === 'UP' ? TradeReason.FIB_RETRACEMENT_SUPPORT : TradeReason.FIB_RETRACEMENT_RESISTANCE); });
          if (currentParams.useMACDAnalysis) { const divergence = detectMacdDivergence(trendData, trendMacdData); if (divergence) htfContextReasons.push(divergence === 'BULLISH' ? TradeReason.BULLISH_DIVERGENCE_ENTRY : TradeReason.BEARISH_DIVERGENCE_ENTRY); }
          
          const hasBuySignal = htfContextReasons.some(r => new Set([TradeReason.IN_SUPPORT_ZONE, TradeReason.FIB_RETRACEMENT_SUPPORT, TradeReason.BULLISH_DIVERGENCE_ENTRY]).has(r));
          const hasSellSignal = htfContextReasons.some(r => new Set([TradeReason.IN_RESISTANCE_ZONE, TradeReason.FIB_RETRACEMENT_RESISTANCE, TradeReason.BEARISH_DIVERGENCE_ENTRY]).has(r));
          if (hasBuySignal && !hasSellSignal) activeHtfDirection = 'BUY'; else if (hasSellSignal && !hasBuySignal) activeHtfDirection = 'SELL'; else activeHtfDirection = 'NONE';
      } else activeHtfDirection = 'ANY';
      
      if (activeHtfDirection !== 'NONE') {
          let entrySignal: 'BUY' | 'SELL' | null = null; let ltfTriggerReason: TradeReason | null = null;
          const canBuy = activeHtfDirection === 'BUY' || activeHtfDirection === 'ANY'; const canSell = activeHtfDirection === 'SELL' || activeHtfDirection === 'ANY';
          
          if (currentParams.useCHOCH) { const choch = chochSignals.find(c => c.index === i); if(choch){ if (choch.type === 'BULLISH' && canBuy) { entrySignal = 'BUY'; ltfTriggerReason = TradeReason.CHOCH_BULLISH; } else if (choch.type === 'BEARISH' && canSell && currentParams.shortingEnabled) { entrySignal = 'SELL'; ltfTriggerReason = TradeReason.CHOCH_BEARISH; } } }
          if (!entrySignal && currentParams.useSMC) { const bullImb = imbalances.filter(imb => imb.type === 'BULLISH' && imb.detectedAtIndex < i).pop(); if (bullImb && kline.low <= bullImb.endPrice && canBuy) { entrySignal = 'BUY'; ltfTriggerReason = TradeReason.SMC_IMBALANCE_BULLISH; } const bearImb = imbalances.filter(imb => imb.type === 'BEARISH' && imb.detectedAtIndex < i).pop(); if (!entrySignal && bearImb && kline.high >= bearImb.startPrice && canSell && currentParams.shortingEnabled) { entrySignal = 'SELL'; ltfTriggerReason = TradeReason.SMC_IMBALANCE_BEARISH; } }
          if (!entrySignal && currentParams.usePinbar) { if (isBullishPinbar(kline) && canBuy) { entrySignal = 'BUY'; ltfTriggerReason = TradeReason.PINBAR_SUPPORT_ZONE; } else if (isBearishPinbar(kline) && canSell && currentParams.shortingEnabled) { entrySignal = 'SELL'; ltfTriggerReason = TradeReason.PINBAR_RESISTANCE_ZONE; } }
          if (!entrySignal && currentParams.useMACDCrossover) { const isBuyCrossover = prevMacd?.histogram && currentMacd?.histogram && prevMacd.histogram < 0 && currentMacd.histogram > 0; if (isBuyCrossover && canBuy) { entrySignal = 'BUY'; ltfTriggerReason = TradeReason.MACD_CROSSOVER; } const isSellCrossover = prevMacd?.histogram && currentMacd?.histogram && prevMacd.histogram > 0 && currentMacd.histogram < 0; if (isSellCrossover && canSell && currentParams.shortingEnabled) { entrySignal = 'SELL'; ltfTriggerReason = TradeReason.MACD_CROSSOVER; } }
          
          if (entrySignal && ltfTriggerReason) {
              const candleRange = kline.high - kline.low;
              if (candleRange > 0) {
                  const entryPrice = entrySignal === 'BUY' ? kline.low + candleRange * 0.5 : kline.high - candleRange * 0.5;
                  const stopLossPrice = entrySignal === 'BUY' ? kline.low : kline.high;
                  const priceDiffPerUnit = Math.abs(entryPrice - stopLossPrice);
                  if (priceDiffPerUnit > 0) {
                      const takeProfitPrice = entrySignal === 'BUY' ? entryPrice + priceDiffPerUnit * currentParams.riskRewardRatio : entryPrice - priceDiffPerUnit * currentParams.riskRewardRatio;
                      const finalReasons = [...new Set([...htfContextReasons, ltfTriggerReason])];
                      const reasonString = finalReasons.map(r => t(`tradeReason_${r}` as TranslationKey)).join(' + ');
                      return { suggestion: entrySignal === 'BUY' ? 'PLAN_BUY' : 'PLAN_SELL', reason: reasonString, timestamp: kline.openTime, entryPrice, stopLossPrice, takeProfitPrice };
                  }
              }
          }
      }
      return { suggestion: 'HOLD', reason: t('reason_NO_SIGNAL' as TranslationKey), timestamp: kline.openTime };
  }, [t]);

  const handleGetLiveSignal = useCallback(async () => {
      setIsSignalLoading(true);
      setError(null);
      setLiveSignal(null);
      setIsSignalModalOpen(true);

      try {
          const trendData = await fetchLatestKlineData(params.symbol, params.trendInterval, 200);
          const entryData = await fetchLatestKlineData(params.symbol, params.entryInterval, 200);
          if (trendData.length < 50 || entryData.length < 50) { throw new Error("Not enough recent data to generate a reliable signal."); }
          const signal = analyzeLatestCandle(params, trendData, entryData);
          setLiveSignal(signal);
      } catch (e: any) {
          setError(e.message || "Failed to generate live signal.");
          setLiveSignal({ suggestion: 'HOLD', reason: e.message, timestamp: Date.now() });
      } finally { setIsSignalLoading(false); }
  }, [analyzeLatestCandle, params]);

  const canRerun = useMemo(() => !!lastRunParams.current && trendKlineData.length > 0 && entryKlineData.length > 0, [trendKlineData, entryKlineData]);
  
  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans flex flex-col">
      <Toolbar 
        t={t}
        onRunBacktest={handleRunBacktest}
        onRerunBacktest={handleRerunBacktest}
        onGetLiveSignal={handleGetLiveSignal}
        isLoading={isLoading}
        isRerunning={isRerunning}
        isSignalLoading={isSignalLoading}
        canRerun={canRerun}
        onOpenConfig={() => setIsConfigModalOpen(true)}
        onLanguageChange={handleLanguageChange}
        currentLanguage={language}
        indicatorVisibility={indicatorVisibility}
        onVisibilityChange={handleVisibilityChange}
      />
      
      <main className="container mx-auto p-4 sm:p-6 lg:p-8 flex-grow">
        <ResultsDashboard 
            result={backtestResult} 
            isLoading={isLoading || isRerunning} 
            error={error} 
            t={t} 
            visibility={indicatorVisibility}
            params={lastRunParams.current}
            trendKlineData={trendKlineData}
        />
      </main>

      <SignalModal
        isOpen={isSignalModalOpen}
        onClose={() => setIsSignalModalOpen(false)}
        signal={liveSignal}
        isLoading={isSignalLoading}
        t={t}
      />
      
      <ConfigurationModal
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        params={params}
        onParamsChange={setParams}
        t={t}
      />
    </div>
  );
}
