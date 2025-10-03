
import React from 'react';
import { BacktestResult } from '../types';
import Spinner from './Spinner';
import TradeChart from './TradeChart';
// FIX: Import the TradeLog component to resolve the 'Cannot find name' error.
import TradeLog from './TradeLog';
import InfoIcon from './icons/InfoIcon';
import { TranslationKey } from '../i18n';

interface ResultsDashboardProps {
  result: BacktestResult | null;
  isLoading: boolean;
  error: string | null;
  t: (key: TranslationKey) => string;
}

const ResultsDashboard: React.FC<ResultsDashboardProps> = ({ result, isLoading, error, t }) => {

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
    
    const isProfit = result.totalReturn >= 0;
    const returnColor = isProfit ? 'text-green-400' : 'text-red-400';

    return (
      <div className="space-y-8">
        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <KpiCard title={t('finalValueTitle')} value={`$${result.finalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} />
          <KpiCard title={t('totalReturnTitle')} value={`${result.totalReturn.toFixed(2)}%`} valueClassName={returnColor} />
          <KpiCard title={t('totalTradesTitle')} value={result.tradeCount.toString()} />
          <KpiCard title={t('winRateTitle')} value={`${result.winRate.toFixed(2)}%`} tooltip={t('winRateTooltip')}/>
        </div>

        {/* Chart */}
        <div className="bg-gray-800/60 p-4 rounded-lg shadow-2xl border border-gray-700">
            <h3 className="text-lg font-semibold text-cyan-300 mb-4">{t('chartTitle')}</h3>
            <div className="h-96 relative">
                <TradeChart data={result.chartData} />
            </div>
        </div>

        {/* Trade Log */}
        <div className="bg-gray-800/60 p-4 rounded-lg shadow-2xl border border-gray-700">
            <h3 className="text-lg font-semibold text-cyan-300 mb-4">{t('logTitle')}</h3>
            <TradeLog trades={result.trades} t={t} />
        </div>
      </div>
    );
  };
  
  return (
    <div>
      {renderContent()}
    </div>
  );
};

interface KpiCardProps {
    title: string;
    value: string;
    valueClassName?: string;
    tooltip?: string;
}

const KpiCard: React.FC<KpiCardProps> = ({ title, value, valueClassName = 'text-white', tooltip }) => (
    <div className="bg-gray-800/60 p-4 rounded-lg shadow-lg border border-gray-700">
        <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-gray-400">{title}</h4>
            {tooltip && (
                <div className="relative group">
                    <InfoIcon className="w-4 h-4 text-gray-500"/>
                    <div className="absolute bottom-full right-0 mb-2 w-48 p-2 text-xs text-white bg-gray-900 border border-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                        {tooltip}
                    </div>
                </div>
            )}
        </div>
        <p className={`text-2xl font-semibold mt-1 ${valueClassName}`}>{value}</p>
    </div>
);


export default ResultsDashboard;