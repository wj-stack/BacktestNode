
import React from 'react';
import { Trade, TradeType, TradeReason } from '../types';
import { TranslationKey } from '../i18n';

interface TradeLogProps {
  trades: Trade[];
  t: (key: TranslationKey) => string;
}

const TradeLog: React.FC<TradeLogProps> = ({ trades, t }) => {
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

  const getTradeReasonLabel = (reason: TradeReason | undefined) => {
    if (!reason) return '--';
    const key = `tradeReason_${reason}` as TranslationKey;
    return t(key);
  };

  return (
    <div className="overflow-x-auto max-h-96">
      <table className="min-w-full divide-y divide-gray-700">
        <thead className="bg-gray-900/50 sticky top-0">
          <tr>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">{t('tradeTypeHeader')}</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">{t('tradeDateHeader')}</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">{t('tradePriceHeader')}</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">{t('tradeValueHeader')}</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">{t('tradeMarginHeader')}</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">{t('tradePnlHeader')}</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">{t('tradeCommissionHeader')}</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">{t('tradeEquityHeader')}</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">{t('tradeReasonHeader')}</th>
          </tr>
        </thead>
        <tbody className="bg-gray-800/60 divide-y divide-gray-700">
          {trades.map((trade, index) => {
            const pnl = trade.pnl;
            const pnlExists = pnl !== undefined && pnl !== null;
            const pnlColor = pnlExists && pnl >= 0 ? 'text-green-400' : 'text-red-400';

            return (
              <tr key={index}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getTradeTypeStyle(trade.type)}`}>
                    {getTradeTypeLabel(trade.type)}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">{new Date(trade.time).toLocaleString()}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">${trade.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">${trade.value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">${trade.marginUsed.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td className={`px-6 py-4 whitespace-nowrap text-sm ${pnlExists ? pnlColor : 'text-gray-500'}`}>
                  {pnlExists 
                    ? `${pnl >= 0 ? '+' : ''}${pnl.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` 
                    : '--'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                    ${(trade.commission ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                  {trade.equityAfterTrade !== undefined
                    ? `$${trade.equityAfterTrade.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    : '--'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                  {getTradeReasonLabel(trade.reason)}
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