import React from 'react';
import { Trade, TradeType, TradeReason, BacktestResult } from '../types';
import { TranslationKey } from '../i18n';
import InfoIcon from './icons/InfoIcon';
import ChartIcon from './icons/ChartIcon';
import Tooltip from './Tooltip';

interface TradeLogProps {
  result: BacktestResult;
  t: (key: TranslationKey) => string;
  onViewDetails: (trade: Trade) => void;
}

const TradeLog: React.FC<TradeLogProps> = ({ result, t, onViewDetails }) => {
  const { trades } = result;

  if (trades.length === 0) {
    return <p className="text-gray-500 text-center py-4">{t('noTradesMessage')}</p>;
  }

  const getTradeTypeStyle = (type: TradeType) => {
    switch (type) {
      case TradeType.OPEN_LONG:
      case TradeType.CLOSE_SHORT:
        return 'bg-green-900 text-green-300'; // Buy actions
      case TradeType.OPEN_SHORT:
      case TradeType.CLOSE_LONG:
        return 'bg-red-900 text-red-300'; // Sell actions
      default:
        return 'bg-gray-700 text-gray-300';
    }
  };

  const getTradeTypeLabel = (type: TradeType) => {
    const key = `tradeType_${type}` as TranslationKey;
    return t(key);
  }

  const getTradeReasonLabel = (reason: TradeReason) => {
    if (!reason) return '--';
    const key = `tradeReason_${reason}` as TranslationKey;
    return t(key);
  };
  
  const ltfTriggers = new Set([
      TradeReason.MACD_CROSSOVER,
      TradeReason.SMC_IMBALANCE_BULLISH,
      TradeReason.SMC_IMBALANCE_BEARISH,
      TradeReason.CHOCH_BULLISH,
      TradeReason.CHOCH_BEARISH,
      TradeReason.PINBAR_SUPPORT_ZONE,
      TradeReason.PINBAR_RESISTANCE_ZONE,
  ]);
  
  const exitTriggers = new Set([
      TradeReason.STOP_LOSS,
      TradeReason.TAKE_PROFIT,
  ]);

  const formatCurrency = (value: number | undefined | null) => {
    if (value === undefined || value === null) return '--';
    return `$${value.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
  };
  
  return (
    <div className="overflow-x-auto max-h-96">
      <table className="min-w-full divide-y divide-gray-700">
        <thead className="bg-gray-900/50 sticky top-0 z-10">
          <tr>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">{t('tradeTypeHeader')}</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">{t('tradeDateHeader')}</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">{t('tradePriceHeader')}</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                <div className="flex items-center space-x-1">
                    <span>{t('tradeValueHeader')}</span>
                    <Tooltip content={t('tradeValueTooltip')}>
                        <InfoIcon className="w-3.5 h-3.5 text-gray-500 cursor-pointer"/>
                    </Tooltip>
                </div>
            </th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                <div className="flex items-center space-x-1">
                    <span>{t('tradeMarginHeader')}</span>
                    <Tooltip content={t('tradeMarginTooltip')}>
                        <InfoIcon className="w-3.5 h-3.5 text-gray-500 cursor-pointer"/>
                    </Tooltip>
                </div>
            </th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">{t('tradePnlHeader')}</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">{t('tradeCommissionHeader')}</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                <div className="flex items-center space-x-1">
                    <span>{t('tradeSlHeader')}</span>
                    <Tooltip content={t('tradeSlTooltip')}>
                        <InfoIcon className="w-3.5 h-3.5 text-gray-500 cursor-pointer"/>
                    </Tooltip>
                </div>
            </th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                <div className="flex items-center space-x-1">
                    <span>{t('tradeTpHeader')}</span>
                    <Tooltip content={t('tradeTpTooltip')}>
                        <InfoIcon className="w-3.5 h-3.5 text-gray-500 cursor-pointer"/>
                    </Tooltip>
                </div>
            </th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">{t('tradeEquityHeader')}</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">{t('tradeReasonHeader')}</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">{t('actionsHeader')}</th>
          </tr>
        </thead>
        <tbody className="bg-gray-800/60 divide-y divide-gray-700">
          {trades.map((trade, index) => {
            const pnl = trade.pnl;
            const pnlExists = pnl !== undefined && pnl !== null;
            const pnlColor = pnlExists && pnl >= 0 ? 'text-green-400' : 'text-red-400';
            const isOpeningTrade = trade.type === TradeType.OPEN_LONG || trade.type === TradeType.OPEN_SHORT;

            return (
              <tr key={index}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getTradeTypeStyle(trade.type)}`}>
                    {getTradeTypeLabel(trade.type)}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">{new Date(trade.time).toLocaleString()}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{formatCurrency(trade.price)}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{formatCurrency(trade.value)}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{formatCurrency(trade.marginUsed)}</td>
                <td className={`px-6 py-4 whitespace-nowrap text-sm ${pnlExists ? pnlColor : 'text-gray-500'}`}>
                  {pnlExists 
                    ? `${pnl >= 0 ? '+' : ''}${pnl.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}` 
                    : '--'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                    {formatCurrency(trade.commission)}
                </td>
                 <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">{formatCurrency(trade.stopLossPrice)}</td>
                 <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">{formatCurrency(trade.takeProfitPrice)}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                  {trade.equityAfterTrade !== undefined
                    ? formatCurrency(trade.equityAfterTrade)
                    : '--'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                  {trade.reasons && trade.reasons.length > 0 ? (
                    <ul className="list-none p-0 m-0 space-y-1">
                      {trade.reasons.map((reason, idx) => {
                        const isLtf = ltfTriggers.has(reason);
                        const isExit = exitTriggers.has(reason);
                        const isHtf = !isLtf && !isExit;
                        
                        const style = isLtf ? 'text-cyan-300 font-semibold' : isExit ? 'text-yellow-400' : '';
                        const prefix = isHtf ? '•' : '▶';
                        const prefixColor = isHtf ? 'text-gray-500' : isLtf ? 'text-cyan-400' : 'text-yellow-500';

                        return (
                          <li key={idx} className={`flex items-center text-xs ${style}`}>
                            <span className={`mr-1.5 w-4 text-center ${prefixColor}`}>{prefix}</span>
                            <span>{getTradeReasonLabel(reason)}</span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    '--'
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                  {isOpeningTrade && (
                    <Tooltip content={t('viewTradeDetailsTooltip')}>
                      <button 
                        onClick={() => onViewDetails(trade)}
                        className="p-1.5 rounded-md hover:bg-gray-700 text-cyan-400 hover:text-cyan-300 transition-colors"
                        aria-label={t('viewTradeDetailsTooltip')}
                      >
                        <ChartIcon className="w-5 h-5" />
                      </button>
                    </Tooltip>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default TradeLog;