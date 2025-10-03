
import React from 'react';
import { LiveSignalResult } from '../types';
import Spinner from './Spinner';
import { TranslationKey } from '../i18n';

interface SignalModalProps {
  isOpen: boolean;
  onClose: () => void;
  signal: LiveSignalResult | null;
  isLoading: boolean;
  t: (key: TranslationKey) => string;
}

const SignalModal: React.FC<SignalModalProps> = ({ isOpen, onClose, signal, isLoading, t }) => {
  if (!isOpen) return null;

  const getSuggestionStyle = (suggestion: LiveSignalResult['suggestion']) => {
    if (suggestion === 'PLAN_BUY') return 'bg-green-500 text-white';
    if (suggestion === 'PLAN_SELL') return 'bg-red-500 text-white';
    return 'bg-gray-600 text-gray-200';
  };
  
  const getSuggestionLabel = (suggestion: LiveSignalResult['suggestion']) => {
    if (suggestion === 'PLAN_BUY') return t('suggestionPlanBuy');
    if (suggestion === 'PLAN_SELL') return t('suggestionPlanSell');
    return t('suggestionHold');
  };
  
  const formatPrice = (price: number | undefined) => {
    if (price === undefined) return 'N/A';
    return price.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 4 });
  }

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center h-48">
          <Spinner />
          <p className="mt-4 text-gray-400">{t('runningButton')}</p>
        </div>
      );
    }

    if (!signal) {
      return (
        <div className="flex flex-col items-center justify-center h-48">
          <p className="text-red-400">Failed to retrieve signal.</p>
        </div>
      );
    }
    
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
            <div className="md:col-span-1 flex flex-col items-center justify-center">
                <span className="text-sm text-gray-400 mb-1">{t('liveSignalSuggestion')}</span>
                <div className={`px-4 py-2 rounded-md text-lg font-bold ${getSuggestionStyle(signal.suggestion)}`}>
                    {getSuggestionLabel(signal.suggestion)}
                </div>
            </div>
            <div className="md:col-span-2">
                <p className="text-sm text-gray-400">{t('liveSignalReason')}:</p>
                <p className="text-gray-200">{signal.reason}</p>
                <p className="text-xs text-gray-500 mt-2">
                  {t('tradeDateHeader')}: {new Date(signal.timestamp).toLocaleString()}
                </p>
            </div>
        </div>
        { (signal.suggestion === 'PLAN_BUY' || signal.suggestion === 'PLAN_SELL') && (
            <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-3 space-y-2 mt-4 text-sm font-mono">
                <div className="flex justify-between items-center">
                    <span className="text-gray-400">{t('liveSignalEntryPrice')}:</span>
                    <span className="text-cyan-300 font-bold">{formatPrice(signal.entryPrice)}</span>
                </div>
                 <div className="flex justify-between items-center">
                    <span className="text-gray-400">{t('tradeTpHeader')}:</span>
                    <span className="text-green-400">{formatPrice(signal.takeProfitPrice)}</span>
                </div>
                 <div className="flex justify-between items-center">
                    <span className="text-gray-400">{t('tradeSlHeader')}:</span>
                    <span className="text-red-400">{formatPrice(signal.stopLossPrice)}</span>
                </div>
            </div>
        )}
      </div>
    );
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 transition-opacity duration-300"
      onClick={onClose}
    >
      <div 
        className="bg-gray-800 rounded-lg shadow-2xl p-6 border border-gray-700 w-full max-w-lg transform transition-all duration-300 scale-95 opacity-0 animate-fade-in-scale"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: 'fade-in-scale 0.3s forwards' }}
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-cyan-300">{t('liveSignalTitle')}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white">&times;</button>
        </div>
        
        {renderContent()}

        <button 
          onClick={onClose} 
          className="mt-6 w-full flex justify-center py-2 px-4 border border-gray-600 rounded-md shadow-sm text-sm font-medium text-white bg-gray-700 hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-gray-500 transition-colors"
        >
          {t('closeButton')}
        </button>
      </div>
      <style>{`
        @keyframes fade-in-scale {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in-scale {
          animation: fade-in-scale 0.2s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default SignalModal;