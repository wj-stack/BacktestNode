
import React, { useState, useCallback } from 'react';
import { StrategyParams, BacktestResult, Kline, MacdPoint, ChartDataPoint, Trade, TradeType } from './types';
import ControlPanel from './components/ControlPanel';
import ResultsDashboard from './components/ResultsDashboard';
import { fetchKlineData } from './services/binanceService';
import { calculateMACD } from './services/indicatorService';
import { Language, useTranslations } from './i18n';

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

      // --- New Simulation Logic for Leverage and Shorting ---
      let cash = params.initialCapital;
      let assetAmount = 0; // Can be positive (long) or negative (short)
      const trades: Trade[] = [];
      
      for (let i = 1; i < klineData.length; i++) {
        const prevMacd = macdData[i-1];
        const currentMacd = macdData[i];

        if (!prevMacd?.histogram || !currentMacd?.histogram) continue;

        const currentPrice = klineData[i].close;
        const buySignal = prevMacd.histogram < 0 && currentMacd.histogram > 0;
        const sellSignal = prevMacd.histogram > 0 && currentMacd.histogram < 0;

        // Close Long Position
        if (assetAmount > 0 && sellSignal) {
          const tradeValue = assetAmount * currentPrice;
          cash += tradeValue;
          trades.push({ type: TradeType.CLOSE_LONG, price: currentPrice, quantity: assetAmount, time: klineData[i].openTime, value: tradeValue });
          assetAmount = 0;
        } 
        // Close Short Position
        else if (assetAmount < 0 && buySignal) {
          const tradeValue = -assetAmount * currentPrice;
          cash -= tradeValue; // Buy back the asset
          trades.push({ type: TradeType.CLOSE_SHORT, price: currentPrice, quantity: -assetAmount, time: klineData[i].openTime, value: tradeValue });
          assetAmount = 0;
        }

        // Open new position if flat
        if (assetAmount === 0) {
            // Open Long
            if (buySignal) {
                const investment = cash * params.leverage;
                const quantity = investment / currentPrice;
                assetAmount += quantity;
                cash -= investment;
                trades.push({ type: TradeType.OPEN_LONG, price: currentPrice, quantity, time: klineData[i].openTime, value: investment });
            }
            // Open Short
            else if (sellSignal && params.shortingEnabled) {
                const investment = cash * params.leverage;
                const quantity = investment / currentPrice;
                assetAmount -= quantity; // asset amount is negative
                cash += investment; // cash increases from selling borrowed asset
                trades.push({ type: TradeType.OPEN_SHORT, price: currentPrice, quantity, time: klineData[i].openTime, value: investment });
            }
        }
      }

      // Final portfolio value calculation
      const finalPrice = klineData[klineData.length - 1].close;
      const finalValue = cash + (assetAmount * finalPrice);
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
            if (openTrade && trade.price > openTrade.price) wins++;
            closedTradesCount++;
        }
        if (trade.type === TradeType.CLOSE_SHORT) {
            const openTrade = openTrades.short.shift();
            if (openTrade && trade.price < openTrade.price) wins++;
            closedTradesCount++;
        }
      }
      const winRate = closedTradesCount > 0 ? (wins / closedTradesCount) * 100 : 0;

      const chartData: ChartDataPoint[] = klineData.map((k, i) => {
        const trade = trades.find(t => t.time === k.openTime);
        const isBuyAction = trade?.type === TradeType.OPEN_LONG || trade?.type === TradeType.CLOSE_SHORT;
        const isSellAction = trade?.type === TradeType.CLOSE_LONG || trade?.type === TradeType.OPEN_SHORT;
        return {
          ...k,
          ...macdData[i],
          buySignal: isBuyAction ? k.low * 0.98 : undefined,
          sellSignal: isSellAction ? k.high * 1.02 : undefined,
        };
      });

      setBacktestResult({
        finalValue,
        totalReturn,
        tradeCount: trades.length,
        winRate,
        trades,
        chartData
      });

    } catch (e: any) {
      setError(e.message || "An unknown error occurred.");
    } finally {
      setIsLoading(false);
    }
  }, []);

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
