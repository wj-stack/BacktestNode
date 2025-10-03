
import React, { useState } from 'react';
import { BacktestResult } from '../types';
import Spinner from './Spinner';
import TradeChart from './TradeChart';
import TradeLog from './TradeLog';
import EquityCurveChart from './EquityCurveChart';
import MacdChart from './MacdChart';
import InfoIcon from './icons/InfoIcon';
import { TranslationKey } from '../i18n';

interface ResultsDashboardProps {
  result: BacktestResult | null;
  isLoading: boolean;
  error: string | null;
  t: (key: TranslationKey) => string;
}

const ResultsDashboard: React.FC<ResultsDashboardProps> = ({ result, isLoading, error, t }) => {
  const [indicatorVisibility, setIndicatorVisibility] = useState({
    ema24: true,
    ema52: true,
    markers: true,
  });

  const handleVisibilityChange = (indicator: keyof typeof indicatorVisibility) => {
    setIndicatorVisibility(prev => ({ ...prev, [indicator]: !prev[indicator] }));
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
    
    const isProfit = result.totalReturn >= 0;
    const returnColor = isProfit ? 'text-green-400' : 'text-red-400';

    return (
      <div className="space-y-8">
        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <KpiCard title={t('finalValueTitle')} value={`$${result.finalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} />
          <KpiCard title={t('totalReturnTitle')} value={`${result.totalReturn.toFixed(2)}%`} valueClassName={returnColor} />
          <KpiCard title={t('totalTradesTitle')} value={result.tradeCount.toString()} />
          <KpiCard title={t('winRateTitle')} value={`${result.winRate.toFixed(2)}%`} tooltip={t('winRateTooltip')}/>
          <KpiCard title={t('maxDrawdownTitle')} value={`${Math.abs(result.maxDrawdown).toFixed(2)}%`} tooltip={t('maxDrawdownTooltip')} valueClassName="text-red-400" />
        </div>

        {/* Indicator Controls */}
        <div className="bg-gray-800/60 p-3 rounded-lg shadow-inner border border-gray-700">
            <div className="flex items-center justify-center flex-wrap gap-4 sm:gap-6">
                <h4 className="text-sm font-semibold text-gray-300 hidden sm:block">{t('indicatorSettingsTitle')}:</h4>
                <IndicatorToggle
                    label="EMA 24"
                    color="rgba(255, 193, 7, 0.9)"
                    checked={indicatorVisibility.ema24}
                    onChange={() => handleVisibilityChange('ema24')}
                />
                <IndicatorToggle
                    label="EMA 52"
                    color="rgba(3, 169, 244, 0.9)"
                    checked={indicatorVisibility.ema52}
                    onChange={() => handleVisibilityChange('ema52')}
                />
                <IndicatorToggle
                    label={t('tradeMarkersLabel')}
                    color="#A0AEC0"
                    checked={indicatorVisibility.markers}
                    onChange={() => handleVisibilityChange('markers')}
                />
            </div>
        </div>

        {/* Price Chart */}
        <div className="bg-gray-800/60 p-4 rounded-lg shadow-2xl border border-gray-700">
            <h3 className="text-lg font-semibold text-cyan-300 mb-4">{t('chartTitle')}</h3>
            <div className="h-96 relative">
                <TradeChart data={result.chartData} visibility={indicatorVisibility} />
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

// New sub-component for the toggles
interface IndicatorToggleProps {
    label: string;
    color: string;
    checked: boolean;
    onChange: () => void;
}

const IndicatorToggle: React.FC<IndicatorToggleProps> = ({ label, color, checked, onChange }) => (
    <label className="flex items-center space-x-2 text-sm text-gray-300 cursor-pointer">
        <input 
            type="checkbox" 
            checked={checked} 
            onChange={onChange} 
            className="form-checkbox h-4 w-4 text-cyan-500 bg-gray-900 border-gray-600 rounded-sm focus:ring-cyan-500 focus:ring-offset-gray-800"
        />
        <span style={{ color }}>{label}</span>
    </label>
);

export default ResultsDashboard;