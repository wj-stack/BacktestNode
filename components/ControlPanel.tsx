import React from 'react';
import { StrategyParams } from '../types';
import { TranslationKey } from '../i18n';
import InfoIcon from './icons/InfoIcon';

interface ControlPanelProps {
  params: StrategyParams;
  onParamsChange: (newParams: StrategyParams) => void;
  t: (key: TranslationKey) => string;
}

const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <fieldset className="border border-gray-700 p-4 rounded-md">
        <legend className="px-2 text-lg font-semibold text-gray-300">{title}</legend>
        <div className="space-y-4 pt-2">
            {children}
        </div>
    </fieldset>
);

const ControlPanel: React.FC<ControlPanelProps> = ({ params, onParamsChange, t }) => {
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;

    if (type === 'checkbox') {
        const { checked } = e.target as HTMLInputElement;
        onParamsChange({ ...params, [name]: checked });
        return;
    }

    const numberFields = ['initialCapital', 'leverage', 'riskRewardRatio', 'stopLoss', 'maxRiskPerTrade', 'macdFast', 'macdSlow', 'macdSignal', 'commissionRate'];
    const parsedValue = numberFields.includes(name) ? Number(value) : value;

    onParamsChange({
      ...params,
      [name]: name === 'symbol' ? value.toUpperCase() : parsedValue,
    });
  };

  const today = formatDate(new Date());

  return (
    <div className="bg-gray-800/60 p-6 rounded-lg shadow-2xl border border-gray-700">
      <h2 className="text-xl font-bold mb-6 text-cyan-300 border-b border-gray-600 pb-3">{t('configTitle')}</h2>
      <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
        
        <Section title={t('marketSettingsTitle')}>
            <div>
              <label htmlFor="symbol" className="block text-sm font-medium text-gray-300 mb-1">{t('symbolLabel')}</label>
              <input type="text" name="symbol" id="symbol" value={params.symbol} onChange={handleChange} className="w-full bg-gray-900 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500" placeholder={t('symbolPlaceholder')} />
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
        </Section>

        <Section title={t('multiTimeframeSettingsTitle')}>
            <div>
              <label htmlFor="trendInterval" className="block text-sm font-medium text-gray-300 mb-1">{t('trendIntervalLabel')}</label>
              <select name="trendInterval" id="trendInterval" value={params.trendInterval} onChange={handleChange} className="w-full bg-gray-900 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500">
                <option value="4h">{t('interval4h')}</option>
                <option value="1d">{t('interval1d')}</option>
                <option value="1w">{t('interval1w')}</option>
              </select>
            </div>
            <div>
              <label htmlFor="entryInterval" className="block text-sm font-medium text-gray-300 mb-1">{t('entryIntervalLabel')}</label>
              <select name="entryInterval" id="entryInterval" value={params.entryInterval} onChange={handleChange} className="w-full bg-gray-900 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500">
                <option value="1m">{t('interval1m')}</option>
                <option value="5m">{t('interval5m')}</option>
                <option value="15m">{t('interval15m')}</option>
                 <option value="1h">{t('interval1h')}</option>
              </select>
            </div>
        </Section>
        
        <Section title={t('htfAnalysisTitle')}>
            <p className="text-xs text-gray-400 -mt-2 mb-2">{t('htfAnalysisTooltip')}</p>
            <div className="flex items-center"><input type="checkbox" name="useMACDAnalysis" id="useMACDAnalysis" checked={params.useMACDAnalysis} onChange={handleChange} className="h-4 w-4 bg-gray-900 border-gray-600 text-cyan-600 focus:ring-cyan-500 rounded" /><label htmlFor="useMACDAnalysis" className="ml-2 block text-sm text-gray-300">{t('useMACDAnalysisLabel')}</label></div>
            <div className="flex items-center"><input type="checkbox" name="useFibonacci" id="useFibonacci" checked={params.useFibonacci} onChange={handleChange} className="h-4 w-4 bg-gray-900 border-gray-600 text-cyan-600 focus:ring-cyan-500 rounded" /><label htmlFor="useFibonacci" className="ml-2 block text-sm text-gray-300">{t('useFibonacciLabel')}</label></div>
            <div className="flex items-center"><input type="checkbox" name="useSR" id="useSR" checked={params.useSR} onChange={handleChange} className="h-4 w-4 bg-gray-900 border-gray-600 text-cyan-600 focus:ring-cyan-500 rounded" /><label htmlFor="useSR" className="ml-2 block text-sm text-gray-300">{t('useSRLabel')}</label></div>
        </Section>
        
        <Section title={t('ltfEntryTitle')}>
            <p className="text-xs text-gray-400 -mt-2 mb-2">{t('ltfEntryTooltip')}</p>
            <div className="flex items-center"><input type="checkbox" name="useMACDCrossover" id="useMACDCrossover" checked={params.useMACDCrossover} onChange={handleChange} className="h-4 w-4 bg-gray-900 border-gray-600 text-cyan-600 focus:ring-cyan-500 rounded" /><label htmlFor="useMACDCrossover" className="ml-2 block text-sm text-gray-300">{t('useMACDCrossoverLabel')}</label></div>
            <div className="flex items-center"><input type="checkbox" name="useSMC" id="useSMC" checked={params.useSMC} onChange={handleChange} className="h-4 w-4 bg-gray-900 border-gray-600 text-cyan-600 focus:ring-cyan-500 rounded" /><label htmlFor="useSMC" className="ml-2 block text-sm text-gray-300">{t('useSMCLabel')}</label></div>
            <div className="flex items-center"><input type="checkbox" name="useCHOCH" id="useCHOCH" checked={params.useCHOCH} onChange={handleChange} className="h-4 w-4 bg-gray-900 border-gray-600 text-cyan-600 focus:ring-cyan-500 rounded" /><label htmlFor="useCHOCH" className="ml-2 block text-sm text-gray-300">{t('useCHOCHLabel')}</label></div>
            <div className="flex items-center"><input type="checkbox" name="usePinbar" id="usePinbar" checked={params.usePinbar} onChange={handleChange} className="h-4 w-4 bg-gray-900 border-gray-600 text-cyan-600 focus:ring-cyan-500 rounded" /><label htmlFor="usePinbar" className="ml-2 block text-sm text-gray-300">{t('usePinbarLabel')}</label></div>
        </Section>

        <Section title={t('riskManagementTitle')}>
            <div className="grid grid-cols-3 gap-2">
                 <div>
                    <div className="flex items-center justify-between mb-1">
                        <label htmlFor="riskRewardRatio" className="block text-xs font-medium text-gray-400">{t('riskRewardRatioLabel')}</label>
                        <div className="relative group"><InfoIcon className="w-3.5 h-3.5 text-gray-500 cursor-pointer"/><div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 text-xs text-center text-white bg-gray-900 border border-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">{t('riskRewardRatioTooltip')}</div></div>
                    </div>
                    <input type="number" name="riskRewardRatio" id="riskRewardRatio" value={params.riskRewardRatio} onChange={handleChange} min="0" step="0.1" className="w-full bg-gray-900 border border-gray-600 rounded-md py-1 px-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500" />
                </div>
                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label htmlFor="stopLoss" className="block text-xs font-medium text-gray-400">{t('stopLossLabel')}</label>
                         <div className="relative group"><InfoIcon className="w-3.5 h-3.5 text-gray-500 cursor-pointer"/><div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 text-xs text-center text-white bg-gray-900 border border-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">{t('stopLossTooltip')}</div></div>
                    </div>
                    <input type="number" name="stopLoss" id="stopLoss" value={params.stopLoss} onChange={handleChange} min="0.1" step="0.1" className="w-full bg-gray-900 border border-gray-600 rounded-md py-1 px-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500" />
                </div>
                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label htmlFor="maxRiskPerTrade" className="block text-xs font-medium text-gray-400">{t('riskPerTradeLabel')}</label>
                        <div className="relative group"><InfoIcon className="w-3.5 h-3.5 text-gray-500 cursor-pointer"/><div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 text-xs text-center text-white bg-gray-900 border border-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">{t('riskPerTradeTooltip')}</div></div>
                    </div>
                    <input type="number" name="maxRiskPerTrade" id="maxRiskPerTrade" value={params.maxRiskPerTrade} onChange={handleChange} min="0.1" step="0.1" className="w-full bg-gray-900 border border-gray-600 rounded-md py-1 px-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500" />
                </div>
            </div>
        </Section>
        
        <Section title={t('accountSettingsTitle')}>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label htmlFor="initialCapital" className="block text-sm font-medium text-gray-300 mb-1">{t('initialCapitalLabel')}</label>
                    <input type="number" name="initialCapital" id="initialCapital" value={params.initialCapital} onChange={handleChange} min="1" className="w-full bg-gray-900 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500" />
                </div>
                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label htmlFor="commissionRate" className="block text-sm font-medium text-gray-300">{t('commissionLabel')}</label>
                        <div className="relative group"><InfoIcon className="w-4 h-4 text-gray-500 cursor-pointer"/><div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 text-xs text-center text-white bg-gray-900 border border-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">{t('commissionTooltip')}</div></div>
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
        </Section>
        
        <Section title={t('macdParamsTitle')}>
            <div className="grid grid-cols-3 gap-2">
                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label htmlFor="macdFast" className="block text-xs font-medium text-gray-400">{t('macdFastLabel')}</label>
                        <div className="relative group"><InfoIcon className="w-3.5 h-3.5 text-gray-500 cursor-pointer"/><div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 text-xs text-center text-white bg-gray-900 border border-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">{t('macdFastTooltip')}</div></div>
                    </div>
                    <input type="number" name="macdFast" id="macdFast" value={params.macdFast} onChange={handleChange} min="1" className="w-full bg-gray-900 border border-gray-600 rounded-md py-1 px-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500" />
                </div>
                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label htmlFor="macdSlow" className="block text-xs font-medium text-gray-400">{t('macdSlowLabel')}</label>
                         <div className="relative group"><InfoIcon className="w-3.5 h-3.5 text-gray-500 cursor-pointer"/><div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 text-xs text-center text-white bg-gray-900 border border-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">{t('macdSlowTooltip')}</div></div>
                    </div>
                    <input type="number" name="macdSlow" id="macdSlow" value={params.macdSlow} onChange={handleChange} min="1" className="w-full bg-gray-900 border border-gray-600 rounded-md py-1 px-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500" />
                </div>
                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label htmlFor="macdSignal" className="block text-xs font-medium text-gray-400">{t('macdSignalLabel')}</label>
                        <div className="relative group"><InfoIcon className="w-3.5 h-3.5 text-gray-500 cursor-pointer"/><div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 text-xs text-center text-white bg-gray-900 border border-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">{t('macdSignalTooltip')}</div></div>
                    </div>
                    <input type="number" name="macdSignal" id="macdSignal" value={params.macdSignal} onChange={handleChange} min="1" className="w-full bg-gray-900 border border-gray-600 rounded-md py-1 px-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500" />
                </div>
            </div>
        </Section>

      </form>
    </div>
  );
};

export default ControlPanel;