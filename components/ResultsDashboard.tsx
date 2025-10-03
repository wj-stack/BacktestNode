
import React, { useState } from 'react';
import { BacktestResult, StrategyParams, Kline } from '../types';
import Spinner from './Spinner';
import TradeChart from './TradeChart';
import TradeLog from './TradeLog';
import EquityCurveChart from './EquityCurveChart';
import MacdChart from './MacdChart';
import InfoIcon from './icons/InfoIcon';
import { TranslationKey } from '../i18n';
import AlgorithmDisplay from './AlgorithmDisplay';
import TradeDetailModal from './TradeDetailModal';
import { Trade } from '../types';

interface ResultsDashboardProps {
  result: BacktestResult | null;
  params: StrategyParams | null;
  isLoading: boolean;
  error: string | null;
  t: (key: TranslationKey) => string;
  visibility: {
    ema24: boolean;
    ema52: boolean;
    markers: boolean;
  };
  trendKlineData: Kline[];
}

const ResultsDashboard: React.FC<ResultsDashboardProps> = ({ result, params, isLoading, error, t, visibility, trendKlineData }) => {
  const [detailTrade, setDetailTrade] = useState<Trade | null>(null);

  const handleViewTradeDetails = (trade: Trade) => {
    setDetailTrade(trade);
  };
  
  const handleCloseModal = () => {
    setDetailTrade(null);
  };

  const renderContent = () => {
    if (isLoading) {
      return <div className="flex flex-col items-center justify-center h-96"><Spinner /><p className="mt-4 text-gray-400">{t('loadingMessage')}</p></div>;
    }

    if (error) {
      return <div className="flex items-center justify-center h-96 bg-red-900/20 border border-red-700 rounded-lg p-4"><p className="text-red-400 text-center">{error}</p></div>;
    }

    if (!result) {
      return (
        <div className="flex flex-col items-center justify-center h-96 text-center bg-gray-800/50 border-2 border-dashed border-gray-700 rounded-lg">
          <p className="text-xl font-medium text-gray-400">{t('readyMessage')}</p>
          <p className="text-gray-500 mt-2">{t('readyInstructions')}</p>
        </div>
      );
    }
    
    const isProfit = result?.totalReturn ? result.totalReturn >= 0 : false;
    const returnColor = isProfit ? 'text-green-400' : 'text-red-400';

    return (
      <div className="space-y-8">
        {result && (
          <>
            {/* KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              <KpiCard title={t('finalValueTitle')} value={`$${result.finalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} />
              <KpiCard title={t('totalReturnTitle')} value={`${result.totalReturn.toFixed(2)}%`} valueClassName={returnColor} />
              <KpiCard title={t('totalTradesTitle')} value={result.tradeCount.toString()} />
              <KpiCard title={t('winRateTitle')} value={`${result.winRate.toFixed(2)}%`} tooltip={t('winRateTooltip')}/>
              <KpiCard title={t('maxDrawdownTitle')} value={`${Math.abs(result.maxDrawdown).toFixed(2)}%`} tooltip={t('maxDrawdownTooltip')} valueClassName="text-red-400" />
              <KpiCard title={t('totalCommissionTitle')} value={`$${result.totalCommission.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} tooltip={t('totalCommissionTooltip')} valueClassName="text-yellow-400" />
            </div>

            {/* Algorithm Display */}
            {params && <AlgorithmDisplay params={params} t={t} />}

            {/* Price Chart */}
            <div className="bg-gray-800/60 p-4 rounded-lg shadow-2xl border border-gray-700">
                <h3 className="text-lg font-semibold text-cyan-300 mb-4">{t('chartTitle')}</h3>
                <div className="h-96 relative">
                    <TradeChart data={result.chartData} visibility={visibility} />
                </div>
            </div>

            {/* MACD Chart */}
            <div className="bg-gray-800/60 p-4 rounded-lg shadow-2xl border border-gray-700">
                <h3 className="text-lg font-semibold text-cyan-300 mb-4">{t('macdChartTitle')}</h3>
                <div className="h-48 relative">
                    <MacdChart data={result.chartData} />
                </div>
            </div>
            
            {/* Equity Curve Chart */}
            <div className="bg-gray-800/60 p-4 rounded-lg shadow-2xl border border-gray-700">
                <h3 className="text-lg font-semibold text-cyan-300 mb-4">{t('equityCurveTitle')}</h3>
                <div className="h-72 relative">
                    <EquityCurveChart data={result.equityCurve} />
                </div>
            </div>

            {/* Trade Log */}
            <div className="bg-gray-800/60 p-4 rounded-lg shadow-2xl border border-gray-700">
                <h3 className="text-lg font-semibold text-cyan-300 mb-4">{t('logTitle')}</h3>
                <TradeLog 
                  result={result} 
                  t={t} 
                  onViewDetails={handleViewTradeDetails} 
                />
            </div>
            
            {detailTrade && params && (
              <TradeDetailModal
                  isOpen={!!detailTrade}
                  onClose={handleCloseModal}
                  trade={detailTrade}
                  result={result}
                  params={params}
                  t={t}
                  trendKlineData={trendKlineData}
              />
            )}
          </>
        )}
      </div>
    );
  };
  
  return (
    <div>
      {renderContent()}
    </div>
  );
};

interface KpiCardProps { title: string; value: string; valueClassName?: string; tooltip?: string; }
const KpiCard: React.FC<KpiCardProps> = ({ title, value, valueClassName = 'text-white', tooltip }) => (
    <div className="bg-gray-800/60 p-4 rounded-lg shadow-lg border border-gray-700">
        <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-gray-400">{title}</h4>
            {tooltip && ( <div className="relative group"> <InfoIcon className="w-4 h-4 text-gray-500"/> <div className="absolute bottom-full right-0 mb-2 w-48 p-2 text-xs text-white bg-gray-900 border border-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">{tooltip}</div></div> )}
        </div>
        <p className={`text-2xl font-semibold mt-1 ${valueClassName}`}>{value}</p>
    </div>
);

export default ResultsDashboard;
