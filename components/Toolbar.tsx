import React, { useState, useRef, useEffect } from 'react';
import { Language, TranslationKey } from '../i18n';
import SettingsIcon from './icons/SettingsIcon';
import SignalIcon from './icons/SignalIcon';
import RerunIcon from './icons/RerunIcon';
import PlayIcon from './icons/PlayIcon';
import IndicatorsIcon from './icons/IndicatorsIcon';
import LanguageIcon from './icons/LanguageIcon';

interface ToolbarProps {
  isLoading: boolean;
  isRerunning: boolean;
  isSignalLoading: boolean;
  canRerun: boolean;
  onGetLiveSignal: () => void;
  onRerunBacktest: () => void;
  onRunBacktest: () => void;
  onOpenConfig: () => void;
  onLanguageChange: (lang: Language) => void;
  currentLanguage: Language;
  indicatorVisibility: {
    ema24: boolean;
    ema52: boolean;
    markers: boolean;
  };
  onVisibilityChange: (indicator: keyof ToolbarProps['indicatorVisibility']) => void;
  t: (key: TranslationKey) => string;
}

const IndicatorToggle: React.FC<{ label: string; color: string; checked: boolean; onChange: () => void; }> = ({ label, color, checked, onChange }) => (
    <label className="flex items-center w-full px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 cursor-pointer">
        <input type="checkbox" checked={checked} onChange={onChange} className="form-checkbox h-4 w-4 text-cyan-500 bg-gray-900 border-gray-600 rounded-sm focus:ring-cyan-500 focus:ring-offset-gray-800" />
        <span className="ml-3" style={{ color }}>{label}</span>
    </label>
);

const IconButton: React.FC<{ tooltip: string; onClick: () => void; disabled?: boolean; children: React.ReactNode; className?: string; }> = ({ tooltip, onClick, disabled = false, children, className = '' }) => (
    <div className="relative group">
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`p-2 rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 focus:ring-offset-gray-900 ${className} ${disabled ? 'text-gray-600 bg-gray-800 cursor-not-allowed' : 'text-gray-300 hover:bg-gray-700 hover:text-white'}`}
        >
            {children}
        </button>
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max px-2 py-1 text-xs text-center text-white bg-gray-900 border border-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
            {tooltip}
        </div>
    </div>
);

const Toolbar: React.FC<ToolbarProps> = ({
  isLoading, isRerunning, isSignalLoading, canRerun,
  onGetLiveSignal, onRerunBacktest, onRunBacktest, onOpenConfig, onLanguageChange, currentLanguage,
  indicatorVisibility, onVisibilityChange, t
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const anyLoading = isLoading || isRerunning || isSignalLoading;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <header className="bg-gray-800/70 backdrop-blur-sm shadow-lg border-b border-gray-700 sticky top-0 z-30">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-4">
            <h1 className="text-xl md:text-2xl font-bold text-cyan-400 tracking-wider">{t('headerTitle')}</h1>
          </div>

          <div className="flex items-center space-x-2 md:space-x-3">
            <IconButton tooltip={t('tooltip_config')} onClick={onOpenConfig} disabled={anyLoading}>
                <SettingsIcon className="w-6 h-6" />
            </IconButton>

            <div className="h-6 w-px bg-gray-600" />

            <IconButton tooltip={t('tooltip_signal')} onClick={onGetLiveSignal} disabled={anyLoading} className={isSignalLoading ? 'text-teal-400 animate-pulse' : 'text-teal-400'}>
                <SignalIcon className="w-6 h-6" />
            </IconButton>
            <IconButton tooltip={t('tooltip_rerun')} onClick={onRerunBacktest} disabled={!canRerun || anyLoading}>
                <RerunIcon className={`w-6 h-6 ${isRerunning ? 'animate-spin' : ''}`} />
            </IconButton>
            <IconButton tooltip={t('tooltip_run')} onClick={onRunBacktest} disabled={anyLoading} className="text-white bg-cyan-600 hover:bg-cyan-700 disabled:bg-gray-800">
                {isLoading ? <RerunIcon className="w-6 h-6 animate-spin" /> : <PlayIcon className="w-6 h-6" />}
            </IconButton>

            <div className="h-6 w-px bg-gray-600" />

            {/* Indicator Dropdown */}
            <div className="relative group" ref={dropdownRef}>
              <button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="p-2 rounded-md transition-colors duration-200 text-gray-300 hover:bg-gray-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 focus:ring-offset-gray-900"
              >
                <IndicatorsIcon className="w-6 h-6" />
              </button>
               <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max px-2 py-1 text-xs text-center text-white bg-gray-900 border border-gray-600 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                {t('tooltip_indicators')}
              </div>
              {isDropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-gray-800 border border-gray-600 rounded-md shadow-lg z-30">
                    <IndicatorToggle label="EMA 24" color="rgba(255, 193, 7, 0.9)" checked={indicatorVisibility.ema24} onChange={() => onVisibilityChange('ema24')} />
                    <IndicatorToggle label="EMA 52" color="rgba(3, 169, 244, 0.9)" checked={indicatorVisibility.ema52} onChange={() => onVisibilityChange('ema52')} />
                    <IndicatorToggle label={t('tradeMarkersLabel')} color="#A0AEC0" checked={indicatorVisibility.markers} onChange={() => onVisibilityChange('markers')} />
                </div>
              )}
            </div>
            
            {/* Language Selector */}
            <div className="flex items-center bg-gray-800 rounded-md border border-gray-700">
                 <LanguageIcon className="w-5 h-5 ml-2 text-gray-400"/>
                 <select 
                    value={currentLanguage} 
                    onChange={(e) => onLanguageChange(e.target.value as Language)}
                    className="bg-transparent text-gray-300 text-sm focus:outline-none focus:ring-0 border-0 pl-2 pr-3 py-1.5"
                 >
                    <option value="en" className="bg-gray-800">EN</option>
                    <option value="zh" className="bg-gray-800">ZH</option>
                 </select>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Toolbar;