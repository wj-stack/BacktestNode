import React, { useState } from 'react';
import { StrategyParams } from '../types';
import { TranslationKey } from '../i18n';
import InfoIcon from './icons/InfoIcon';

interface ControlPanelProps {
  onRunBacktest: (params: StrategyParams) => void;
  isLoading: boolean;
  t: (key: TranslationKey) => string;
}

const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const ControlPanel: React.FC<ControlPanelProps> = ({ onRunBacktest, isLoading, t }) => {
  const [params, setParams] = useState<StrategyParams>(() => {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(endDate.getMonth() - 3);

    return {
      symbol: 'BTCUSDT',
      interval: '4h',
      startDate: formatDate(startDate),
      endDate: formatDate(endDate),
      initialCapital: 10000,
      leverage: 10,
      commissionRate: 0.1,
      shortingEnabled: true,
      riskRewardRatio: 2,
      stopLoss: 2,
      maxRiskPerTrade: 1,
      macdFast: 12,
      macdSlow: 26,
      macdSignal: 9,
    };
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;

    if (type === 'checkbox') {
        const { checked } = e.target as HTMLInputElement;
        setParams(prev => ({ ...prev, [name]: checked }));
        return;
    }

    const numberFields = ['initialCapital', 'leverage', 'riskRewardRatio', 'stopLoss', 'maxRiskPerTrade', 'macdFast', 'macdSlow', 'macdSignal', 'commissionRate'];
    const parsedValue = numberFields.includes(name) ? Number(value) : value;

    setParams(prev => ({
      ...prev,
      [name]: name === 'symbol' ? value.toUpperCase() : parsedValue,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onRunBacktest(params);
  };

  const today = formatDate(new Date());

  return (
    <div className="bg-gray-800/60 p-6 rounded-lg shadow-2xl border border-gray-700">
      <h2 className="text-xl font-bold mb-6 text-cyan-300 border-b border-gray-600 pb-3">{t('configTitle')}</h2>
      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Market Settings */}
        <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-300 mb-2">{t('marketSettingsTitle')}</h3>
            <div>
              <label htmlFor="symbol" className="block text-sm font-medium text-gray-300 mb-1">{t('symbolLabel')}</label>
              <input type="text" name="symbol" id="symbol" value={params.symbol} onChange={handleChange} className="w-full bg-gray-900 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500" placeholder={t('symbolPlaceholder')} />
            </div>
            <div>
              <label htmlFor="interval" className="block text-sm font-medium text-gray-300 mb-1">{t('intervalLabel')}</label>
              <select name="interval" id="interval" value={params.interval} onChange={handleChange} className="w-full bg-gray-900 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500">
                <option value="1h">{t('interval1h')}</option>
                <option value="4h">{t('interval4h')}</option>
                <option value="1d">{t('interval1d')}</option>
                <option value="1w">{t('interval1w')}</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="startDate" className="block text-sm font-medium text-gray-300 mb-1">{t('startDateLabel')}</label>
                <input type="date" name="startDate" id="startDate" value={params.startDate} onChange={handleChange} max={today} className="w-full bg-gray-900 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500" />
              </div>
              <div>
                <label htmlFor="endDate" className="block text-sm font-medium text-gray-300 mb-1">{t('endDateLabel')}</label>
                <input type="date" name="endDate" id="endDate" value={params.endDate} onChange={handleChange} max={today} className="w-full bg-gray-900 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500" />
              </div>
            </div>
        </div>

        {/* Account Settings */}
        <div className="border-t border-gray-700 pt-4 space-y-4">
            <h3 className="text-lg font-semibold text-gray-300 mb-2">{t('accountSettingsTitle')}</h3>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label htmlFor="initialCapital" className="block text-sm font-medium text-gray-300 mb-1">{t('initialCapitalLabel')}</label>
                    <input type="number" name="initialCapital" id="initialCapital" value={params.initialCapital} onChange={handleChange} min="1" className="w-full bg-gray-900 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                </div>
                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label htmlFor="commissionRate" className="block text-sm font-medium text-gray-300">{t('commissionLabel')}</label>
                        <div className="relative group">
                            <InfoIcon className="w-4 h-4 text-gray-500 cursor-pointer"/>
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 text-xs text-center text-white bg-gray-900 border border-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">{t('commissionTooltip')}</div>
                        </div>
                    </div>
                    <input type="number" name="commissionRate" id="commissionRate" value={params.commissionRate} onChange={handleChange} min="0" step="0.01" className="w-full bg-gray-900 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                </div>
                 <div>
                    <label htmlFor="leverage" className="block text-sm font-medium text-gray-300 mb-1">{t('leverageLabel')}</label>
                    <input type="number" name="leverage" id="leverage" value={params.leverage} onChange={handleChange} min="1" step="0.1" className="w-full bg-gray-900 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                </div>
            </div>
            <div className="flex items-center">
                <input type="checkbox" name="shortingEnabled" id="shortingEnabled" checked={params.shortingEnabled} onChange={handleChange} className="h-4 w-4 bg-gray-900 border-gray-600 text-cyan-600 focus:ring-cyan-500 rounded" />
                <label htmlFor="shortingEnabled" className="ml-2 block text-sm text-gray-300">{t('shortingLabel')}</label>
            </div>
        </div>

        {/* Risk Management */}
        <div className="border-t border-gray-700 pt-4">
            <h3 className="text-lg font-semibold text-gray-300 mb-2">{t('riskManagementTitle')}</h3>
            <div className="grid grid-cols-3 gap-2">
                 <div>
                    <div className="flex items-center justify-between mb-1">
                        <label htmlFor="riskRewardRatio" className="block text-xs font-medium text-gray-400">{t('riskRewardRatioLabel')}</label>
                        <div className="relative group">
                            <InfoIcon className="w-3.5 h-3.5 text-gray-500 cursor-pointer"/>
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 text-xs text-center text-white bg-gray-900 border border-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">{t('riskRewardRatioTooltip')}</div>
                        </div>
                    </div>
                    <input type="number" name="riskRewardRatio" id="riskRewardRatio" value={params.riskRewardRatio} onChange={handleChange} min="0" step="0.1" className="w-full bg-gray-900 border border-gray-600 rounded-md py-1 px-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500" />
                </div>
                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label htmlFor="stopLoss" className="block text-xs font-medium text-gray-400">{t('stopLossLabel')}</label>
                         <div className="relative group">
                            <InfoIcon className="w-3.5 h-3.5 text-gray-500 cursor-pointer"/>
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 text-xs text-center text-white bg-gray-900 border border-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">{t('stopLossTooltip')}</div>
                        </div>
                    </div>
                    <input type="number" name="stopLoss" id="stopLoss" value={params.stopLoss} onChange={handleChange} min="0.1" step="0.1" className="w-full bg-gray-900 border border-gray-600 rounded-md py-1 px-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500" />
                </div>
                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label htmlFor="maxRiskPerTrade" className="block text-xs font-medium text-gray-400">{t('riskPerTradeLabel')}</label>
                        <div className="relative group">
                            <InfoIcon className="w-3.5 h-3.5 text-gray-500 cursor-pointer"/>
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 text-xs text-center text-white bg-gray-900 border border-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">{t('riskPerTradeTooltip')}</div>
                        </div>
                    </div>
                    <input type="number" name="maxRiskPerTrade" id="maxRiskPerTrade" value={params.maxRiskPerTrade} onChange={handleChange} min="0.1" step="0.1" className="w-full bg-gray-900 border border-gray-600 rounded-md py-1 px-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500" />
                </div>
            </div>
        </div>
        
        {/* MACD Parameters */}
        <div className="border-t border-gray-700 pt-4">
            <h3 className="text-lg font-semibold text-gray-300 mb-2">{t('macdParamsTitle')}</h3>
            <div className="grid grid-cols-3 gap-2">
                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label htmlFor="macdFast" className="block text-xs font-medium text-gray-400">{t('macdFastLabel')}</label>
                        <div className="relative group">
                            <InfoIcon className="w-3.5 h-3.5 text-gray-500 cursor-pointer"/>
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 text-xs text-center text-white bg-gray-900 border border-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                                {t('macdFastTooltip')}
                            </div>
                        </div>
                    </div>
                    <input type="number" name="macdFast" id="macdFast" value={params.macdFast} onChange={handleChange} min="1" className="w-full bg-gray-900 border border-gray-600 rounded-md py-1 px-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500" />
                </div>
                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label htmlFor="macdSlow" className="block text-xs font-medium text-gray-400">{t('macdSlowLabel')}</label>
                         <div className="relative group">
                            <InfoIcon className="w-3.5 h-3.5 text-gray-500 cursor-pointer"/>
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 text-xs text-center text-white bg-gray-900 border border-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                                {t('macdSlowTooltip')}
                            </div>
                        </div>
                    </div>
                    <input type="number" name="macdSlow" id="macdSlow" value={params.macdSlow} onChange={handleChange} min="1" className="w-full bg-gray-900 border border-gray-600 rounded-md py-1 px-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500" />
                </div>
                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label htmlFor="macdSignal" className="block text-xs font-medium text-gray-400">{t('macdSignalLabel')}</label>
                        <div className="relative group">
                            <InfoIcon className="w-3.5 h-3.5 text-gray-500 cursor-pointer"/>
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 text-xs text-center text-white bg-gray-900 border border-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                                {t('macdSignalTooltip')}
                            </div>
                        </div>
                    </div>
                    <input type="number" name="macdSignal" id="macdSignal" value={params.macdSignal} onChange={handleChange} min="1" className="w-full bg-gray-900 border border-gray-600 rounded-md py-1 px-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500" />
                </div>
            </div>
        </div>

        <div>
          <button type="submit" disabled={isLoading} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-cyan-600 hover:bg-cyan-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-cyan-500 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors duration-200">
            {isLoading ? t('runningButton') : t('runButton')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ControlPanel;