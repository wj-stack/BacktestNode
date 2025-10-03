import React from 'react';
import ControlPanel from './ControlPanel';
import { StrategyParams } from '../types';
import { TranslationKey } from '../i18n';

interface ConfigurationModalProps {
  isOpen: boolean;
  onClose: () => void;
  params: StrategyParams;
  onParamsChange: (newParams: StrategyParams) => void;
  t: (key: TranslationKey) => string;
}

const ConfigurationModal: React.FC<ConfigurationModalProps> = ({ isOpen, onClose, params, onParamsChange, t }) => {
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-75 flex items-start justify-center z-40 transition-opacity duration-300 overflow-y-auto py-10"
      onClick={onClose}
    >
      <div 
        className="bg-gray-800 rounded-lg shadow-2xl border border-gray-700 w-full max-w-2xl transform transition-all duration-300 scale-95 opacity-0 animate-fade-in-scale"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: 'fade-in-scale 0.2s ease-out forwards' }}
      >
        <div className="flex justify-between items-center p-4 border-b border-gray-700 sticky top-0 bg-gray-800 z-10">
          <h3 className="text-xl font-bold text-cyan-300">{t('configModalTitle')}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-2xl font-bold">&times;</button>
        </div>
        
        <div className="p-1 max-h-[80vh] overflow-y-auto">
          <ControlPanel params={params} onParamsChange={onParamsChange} t={t} />
        </div>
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

export default ConfigurationModal;