
import React, { useState, useCallback } from 'react';
import { StrategyParams, BacktestResult, Kline, MacdPoint, ChartDataPoint, Trade, TradeType, MarkerData, EquityDataPoint, TradeReason } from './types';
import ControlPanel from './components/ControlPanel';
import ResultsDashboard from './components/ResultsDashboard';
import { fetchKlineData } from './services/binanceService';
import { calculateMACD, calculateEMA } from './services/indicatorService';
import { Language, useTranslations, TranslationKey } from './i18n';

export default function App() {
  const [backtestResult, setBacktestResult] = useState<BacktestResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastParams, setLastParams] = useState<StrategyParams | null>(null);
  const [language, setLanguage] = useState<Language>('zh');

  const t = useTranslations(language);

  const toggleLanguage = () => {
    setLanguage(prevLang => prevLang === 'en' ? 'zh' : 'en');
  };

  const runBacktest = useCallback(async (params: StrategyParams) => {
    setIsLoading(true);
    setError(null);
    setBacktestResult(null);
    setLastParams(params);

    try {
      const klineData: Kline[] = await fetchKlineData(params.symbol, params.interval, params.startDate, params.endDate);
      
      if (klineData.length < params.macdSlow) {
        throw new Error("Not enough historical data for the selected date range to calculate indicators.");
      }

      const closePrices = klineData.map(k => k.close);
      const macdData: MacdPoint[] = calculateMACD(closePrices, params.macdFast, params.macdSlow, params.macdSignal);
      const ema24Data = calculateEMA(closePrices, 24);
      const ema52Data = calculateEMA(closePrices, 52);


      // --- Simulation Logic with Commissions & R/R Ratio ---
      let portfolioEquity = params.initialCapital;
      let cash = params.initialCapital;
      const trades: Trade[] = [];
      const equityCurve: EquityDataPoint[] = [{ time: klineData[0].openTime, value: params.initialCapital }];
      const commissionFactor = params.commissionRate / 100;

      let currentPosition: {
        type: 'LONG' | 'SHORT';
        entryPrice: number;
        quantity: number;
        stopLossPrice: number;
        takeProfitPrice: number;
      } | null = null;
      
      for (let i = 1; i < klineData.length; i++) {
        const kline = klineData[i];
        const prevMacd = macdData[i-1];
        const currentMacd = macdData[i];

        if (!prevMacd?.histogram || !currentMacd?.histogram) {
            equityCurve.push({ time: kline.openTime, value: equityCurve[equityCurve.length - 1].value });
            continue;
        };

        const sellSignal = prevMacd.histogram > 0 && currentMacd.histogram < 0;
        const buySignal = prevMacd.histogram < 0 && currentMacd.histogram > 0;

        // 1. Check for exit conditions on an existing position
        if (currentPosition) {
            let closePrice: number | null = null;
            let exitSignal: TradeType | null = null;
            let exitReason: TradeReason | null = null;

            if (currentPosition.type === 'LONG') {
                if (kline.low <= currentPosition.stopLossPrice) {
                    closePrice = currentPosition.stopLossPrice;
                    exitSignal = TradeType.CLOSE_LONG;
                    exitReason = TradeReason.STOP_LOSS;
                } else if (kline.high >= currentPosition.takeProfitPrice) {
                    closePrice = currentPosition.takeProfitPrice;
                    exitSignal = TradeType.CLOSE_LONG;
                    exitReason = TradeReason.TAKE_PROFIT;
                } else if (sellSignal) {
                    closePrice = kline.close;
                    exitSignal = TradeType.CLOSE_LONG;
                    exitReason = TradeReason.MACD_CROSSOVER;
                }
            } else { // SHORT
                if (kline.high >= currentPosition.stopLossPrice) {
                    closePrice = currentPosition.stopLossPrice;
                    exitSignal = TradeType.CLOSE_SHORT;
                    exitReason = TradeReason.STOP_LOSS;
                } else if (kline.low <= currentPosition.takeProfitPrice) {
                    closePrice = currentPosition.takeProfitPrice;
                    exitSignal = TradeType.CLOSE_SHORT;
                    exitReason = TradeReason.TAKE_PROFIT;
                } else if (buySignal) {
                    closePrice = kline.close;
                    exitSignal = TradeType.CLOSE_SHORT;
                    exitReason = TradeReason.MACD_CROSSOVER;
                }
            }

            if (closePrice !== null && exitSignal !== null && exitReason !== null) {
                const entryValue = currentPosition.quantity * currentPosition.entryPrice;
                const closeValue = currentPosition.quantity * closePrice;
                const pnl = (exitSignal === TradeType.CLOSE_LONG) ? (closeValue - entryValue) : (entryValue - closeValue);
                const commission = closeValue * commissionFactor;
                
                portfolioEquity += pnl - commission;
                
                const marginReleased = entryValue / params.leverage;
                cash += marginReleased + pnl - commission;
                
                trades.push({ type: exitSignal, price: closePrice, time: kline.openTime, value: closeValue, marginUsed: 0, pnl, equityAfterTrade: portfolioEquity, reason: exitReason, commission });
                currentPosition = null;
            }
        }

        // 2. Check for entry signals if no position is open
        if (!currentPosition) {
            const entryPrice = kline.close;
            let quantity = 0;

            if (buySignal && params.stopLoss > 0 && params.maxRiskPerTrade > 0) {
                const stopLossPrice = entryPrice * (1 - params.stopLoss / 100);
                const riskAmount = portfolioEquity * (params.maxRiskPerTrade / 100);
                const priceDiffPerUnit = entryPrice - stopLossPrice;

                if (priceDiffPerUnit > 0) {
                    quantity = riskAmount / priceDiffPerUnit;
                    const positionValue = quantity * entryPrice;
                    const marginUsed = positionValue / params.leverage;
                    const commission = positionValue * commissionFactor;

                    if (marginUsed + commission <= cash) {
                       const takeProfitPrice = entryPrice + (priceDiffPerUnit * params.riskRewardRatio);
                       currentPosition = { type: 'LONG', entryPrice, quantity, stopLossPrice, takeProfitPrice };
                       cash -= (marginUsed + commission);
                       portfolioEquity -= commission;
                       trades.push({ type: TradeType.OPEN_LONG, price: entryPrice, time: kline.openTime, value: positionValue, marginUsed, equityAfterTrade: portfolioEquity, reason: TradeReason.MACD_CROSSOVER, commission });
                    }
                }
            } else if (sellSignal && params.shortingEnabled && params.stopLoss > 0 && params.maxRiskPerTrade > 0) {
                const stopLossPrice = entryPrice * (1 + params.stopLoss / 100);
                const riskAmount = portfolioEquity * (params.maxRiskPerTrade / 100);
                const priceDiffPerUnit = stopLossPrice - entryPrice;

                if (priceDiffPerUnit > 0) {
                    quantity = riskAmount / priceDiffPerUnit;
                    const positionValue = quantity * entryPrice;
                    const marginUsed = positionValue / params.leverage;
                    const commission = positionValue * commissionFactor;
                    
                    if (marginUsed + commission <= cash) {
                       const takeProfitPrice = entryPrice - (priceDiffPerUnit * params.riskRewardRatio);
                       currentPosition = { type: 'SHORT', entryPrice, quantity, stopLossPrice, takeProfitPrice };
                       cash -= (marginUsed + commission); 
                       portfolioEquity -= commission;
                       trades.push({ type: TradeType.OPEN_SHORT, price: entryPrice, time: kline.openTime, value: positionValue, marginUsed, equityAfterTrade: portfolioEquity, reason: TradeReason.MACD_CROSSOVER, commission });
                    }
                }
            }
        }
         // 3. Calculate and record mark-to-market equity for the curve
        let currentTotalValue = cash;
        if (currentPosition) {
            const currentPrice = klineData[i].close;
            const marketValue = currentPosition.quantity * currentPrice;
            const marginUsed = (currentPosition.quantity * currentPosition.entryPrice) / params.leverage;
            if (currentPosition.type === 'LONG') {
                 const pnl = marketValue - (currentPosition.quantity * currentPosition.entryPrice);
                 currentTotalValue = cash + marginUsed + pnl;
            } else { // SHORT
                 const pnl = (currentPosition.quantity * currentPosition.entryPrice) - marketValue;
                 currentTotalValue = cash + marginUsed + pnl;
            }
        }
        equityCurve.push({ time: kline.openTime, value: currentTotalValue });
      }

      // Final portfolio value calculation (mark-to-market for any open position)
      let finalValue = cash;
      if (currentPosition) {
          const finalPrice = klineData[klineData.length - 1].close;
          const entryValue = currentPosition.quantity * currentPosition.entryPrice;
          const finalMarketValue = currentPosition.quantity * finalPrice;
          const pnl = (currentPosition.type === 'LONG') 
              ? (finalMarketValue - entryValue)
              : (entryValue - finalMarketValue);
          const marginUsed = entryValue / params.leverage;
          finalValue = cash + marginUsed + pnl;
      }
      
      const totalReturn = ((finalValue - params.initialCapital) / params.initialCapital) * 100;

      // Win Rate Calculation
      let wins = 0;
      let closedTradesCount = 0;
      const openTrades: {[key: string]: Trade[]} = { 'long': [], 'short': [] };

      for(const trade of trades) {
        if (trade.type === TradeType.OPEN_LONG) openTrades.long.push(trade);
        if (trade.type === TradeType.OPEN_SHORT) openTrades.short.push(trade);
        if (trade.type === TradeType.CLOSE_LONG) {
            const openTrade = openTrades.long.shift();
            if (openTrade && trade.pnl && trade.pnl > 0) wins++;
            if (trade.pnl !== undefined) closedTradesCount++;
        }
        if (trade.type === TradeType.CLOSE_SHORT) {
            const openTrade = openTrades.short.shift();
            if (openTrade && trade.pnl && trade.pnl > 0) wins++;
            if (trade.pnl !== undefined) closedTradesCount++;
        }
      }
      const winRate = closedTradesCount > 0 ? (wins / closedTradesCount) * 100 : 0;
      
      // Maximum Drawdown Calculation
      const calculateMaxDrawdown = (equityCurve: EquityDataPoint[]): number => {
          let peak = -Infinity;
          let maxDrawdown = 0;

          for (const point of equityCurve) {
              const equity = point.value;
              if (equity > peak) {
                  peak = equity;
              }
              const drawdown = (equity - peak) / peak;
              if (drawdown < maxDrawdown) {
                  maxDrawdown = drawdown;
              }
          }
          return maxDrawdown * 100;
      };
      const maxDrawdown = calculateMaxDrawdown(equityCurve);

      const getTradeTypeLabel = (type: TradeType) => {
        const key = `tradeType_${type}` as TranslationKey;
        return t(key);
      };

      const chartData: ChartDataPoint[] = klineData.map((k, i) => {
        const tradesOnBar = trades.filter(t => t.time === k.openTime);
        let markers: MarkerData[] | undefined = undefined;

        if (tradesOnBar.length > 0) {
            markers = tradesOnBar.map(trade => {
                const isBuy = trade.type === TradeType.OPEN_LONG || trade.type === TradeType.CLOSE_SHORT;
                return {
                    time: k.openTime,
                    position: isBuy ? 'belowBar' : 'aboveBar',
                    color: isBuy ? '#48BB78' : '#F56565',
                    shape: isBuy ? 'arrowUp' : 'arrowDown',
                    text: getTradeTypeLabel(trade.type),
                };
            });
        }
        
        return {
          ...k,
          ...macdData[i],
          ema24: ema24Data[i],
          ema52: ema52Data[i],
          markers,
        };
      });

      setBacktestResult({
        finalValue,
        totalReturn,
        tradeCount: closedTradesCount, // Only count closed round trips
        winRate,
        maxDrawdown,
        trades,
        chartData,
        equityCurve
      });

    } catch (e: any) {
      setError(e.message || "An unknown error occurred.");
    } finally {
      setIsLoading(false);
    }
  }, [language]);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans">
      <header className="bg-gray-800/50 backdrop-blur-sm shadow-lg border-b border-gray-700 sticky top-0 z-10">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div>
              <h1 className="text-2xl font-bold text-cyan-400 tracking-wider">
                {t('headerTitle')}
              </h1>
              <p className="text-sm text-gray-400 hidden md:block">{t('headerSubtitle')}</p>
            </div>
            <button
              onClick={toggleLanguage}
              className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded transition-colors duration-200"
            >
              {t('language')}
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto p-4 sm:p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-3">
            <ControlPanel onRunBacktest={runBacktest} isLoading={isLoading} t={t} />
          </div>
          <div className="lg:col-span-9">
            <ResultsDashboard result={backtestResult} isLoading={isLoading} error={error} t={t} />
          </div>
        </div>
      </main>
    </div>
  );
}