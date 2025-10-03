
import React, { useState } from 'react';
import { StrategyParams } from '../types';
import { TranslationKey } from '../i18n';

const Keyword = ({ children }: { children: React.ReactNode }) => <span className="text-pink-400 font-medium">{children}</span>;
const FunctionCall = ({ children }: { children: React.ReactNode }) => <span className="text-blue-400">{children}</span>;
const Variable = ({ children }: { children: React.ReactNode }) => <span className="text-cyan-400">{children}</span>;
const Comment = ({ children }: { children: React.ReactNode }) => <span className="text-gray-500 italic">// {children}</span>;
const StringLiteral = ({ children }: { children: React.ReactNode }) => <span className="text-green-400">"{children}"</span>;
const NumberLiteral = ({ children }: { children: React.ReactNode }) => <span className="text-yellow-400">{children}</span>;
const Operator = ({ children }: { children: React.ReactNode }) => <span className="text-gray-400">{children}</span>;
const CodeLine = ({ children, indent = 0, faded = false }: { children: React.ReactNode, indent?: number, faded?: boolean }) => (
    <div style={{ paddingLeft: `${indent * 1.5}rem` }} className={`whitespace-pre ${faded ? 'opacity-40' : ''}`}>
        {children}
    </div>
);

interface ChevronIconProps {
  className?: string;
}
const ChevronIcon: React.FC<ChevronIconProps> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
  </svg>
);


interface AlgorithmDisplayProps {
  params: StrategyParams;
  t: (key: TranslationKey) => string;
}

const AlgorithmDisplay: React.FC<AlgorithmDisplayProps> = ({ params, t }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    return (
        <div className="bg-gray-800/60 rounded-lg shadow-2xl border border-gray-700">
            <button 
                className="w-full flex justify-between items-center p-4"
                onClick={() => setIsExpanded(!isExpanded)}
                aria-expanded={isExpanded}
            >
                <h3 className="text-lg font-semibold text-cyan-300">{t('algorithmTitle')}</h3>
                <ChevronIcon className={`w-5 h-5 text-gray-400 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
            </button>
            {isExpanded && (
                <div className="p-4 pt-0">
                    <pre className="bg-gray-900/70 p-4 rounded-md text-sm font-mono text-gray-300 overflow-x-auto">
                        <CodeLine><Keyword>for</Keyword> each <Variable>candle</Variable> <Keyword>in</Keyword> <FunctionCall>entryData</FunctionCall>:</CodeLine>
                        
                        <CodeLine indent={1}><Comment>1. Manage open positions (Check for Stop Loss / Take Profit)</Comment></CodeLine>
                        <CodeLine indent={1}><Keyword>if</Keyword> <Variable>position</Variable> is open:</CodeLine>
                        <CodeLine indent={2}><Keyword>check</Keyword> if <Variable>candle.low</Variable> hits <Variable>stopLoss</Variable> <Operator>||</Operator> <Variable>candle.high</Variable> hits <Variable>takeProfit</Variable></CodeLine>
                        <CodeLine indent={2}><Keyword>if</Keyword> true, <FunctionCall>closePosition</FunctionCall>()</CodeLine>
                        
                        <CodeLine indent={1}><Comment>2. Check for new trade opportunities if no position is open</Comment></CodeLine>
                        <CodeLine indent={1}><Keyword>if</Keyword> NO <Variable>position</Variable> is open <Operator>&&</Operator> NO <Variable>plannedTrade</Variable>:</CodeLine>

                        <CodeLine indent={2}><Comment>--- High-Timeframe (HTF) Context Analysis ---</Comment></CodeLine>
                        <CodeLine indent={2}><Variable>htf_direction</Variable> <Operator>=</Operator> <StringLiteral>NEUTRAL</StringLiteral></CodeLine>
                        
                        <CodeLine indent={2} faded={!params.useSR}><Keyword>if</Keyword> <Variable>price</Variable> is in HTF <FunctionCall>SupportZone</FunctionCall>() <Operator>--></Operator> <Variable>htf_direction</Variable> <Operator>=</Operator> <StringLiteral>BULLISH</StringLiteral></CodeLine>
                        <CodeLine indent={2} faded={!params.useSR}><Keyword>if</Keyword> <Variable>price</Variable> is in HTF <FunctionCall>ResistanceZone</FunctionCall>() <Operator>--></Operator> <Variable>htf_direction</Variable> <Operator>=</Operator> <StringLiteral>BEARISH</StringLiteral></CodeLine>
                        
                        <CodeLine indent={2} faded={!params.useFibonacci}><Keyword>if</Keyword> <Variable>price</Variable> is at HTF <FunctionCall>FibSupport</FunctionCall>() <Operator>--></Operator> <Variable>htf_direction</Variable> <Operator>=</Operator> <StringLiteral>BULLISH</StringLiteral></CodeLine>
                        <CodeLine indent={2} faded={!params.useFibonacci}><Keyword>if</Keyword> <Variable>price</Variable> is at HTF <FunctionCall>FibResistance</FunctionCall>() <Operator>--></Operator> <Variable>htf_direction</Variable> <Operator>=</Operator> <StringLiteral>BEARISH</StringLiteral></CodeLine>

                        <CodeLine indent={2} faded={!params.useMACDAnalysis}><Keyword>if</Keyword> HTF <FunctionCall>BullishDivergence</FunctionCall>() detected <Operator>--></Operator> <Variable>htf_direction</Variable> <Operator>=</Operator> <StringLiteral>BULLISH</StringLiteral></CodeLine>
                        <CodeLine indent={2} faded={!params.useMACDAnalysis}><Keyword>if</Keyword> HTF <FunctionCall>BearishDivergence</FunctionCall>() detected <Operator>--></Operator> <Variable>htf_direction</Variable> <Operator>=</Operator> <StringLiteral>BEARISH</StringLiteral></CodeLine>
                        
                        <CodeLine indent={2}><Comment>--- Low-Timeframe (LTF) Entry Trigger ---</Comment></CodeLine>
                        <CodeLine indent={2}><Variable>entry_signal</Variable> <Operator>=</Operator> <Keyword>null</Keyword></CodeLine>
                        <CodeLine indent={2}><Keyword>if</Keyword> <Variable>htf_direction</Variable> is NOT <StringLiteral>NEUTRAL</StringLiteral>:</CodeLine>
                        
                        <CodeLine indent={3} faded={!params.useMACDCrossover}><Keyword>if</Keyword> (<Variable>htf_direction</Variable> <Operator>==</Operator> <StringLiteral>BULLISH</StringLiteral> <Operator>&&</Operator> <FunctionCall>MACDCrossover_Bullish</FunctionCall>()) <Operator>||</Operator> (<Variable>htf_direction</Variable> <Operator>==</Operator> <StringLiteral>BEARISH</StringLiteral> <Operator>&&</Operator> <FunctionCall>MACDCrossover_Bearish</FunctionCall>())</CodeLine>
                        <CodeLine indent={4} faded={!params.useMACDCrossover}><Variable>entry_signal</Variable> <Operator>=</Operator> <StringLiteral>MACD_CROSSOVER</StringLiteral></CodeLine>

                        <CodeLine indent={3} faded={!params.useCHOCH}><Keyword>if</Keyword> (<Variable>htf_direction</Variable> <Operator>==</Operator> <StringLiteral>BULLISH</StringLiteral> <Operator>&&</Operator> <FunctionCall>CHOCH_Bullish</FunctionCall>()) <Operator>||</Operator> (<Variable>htf_direction</Variable> <Operator>==</Operator> <StringLiteral>BEARISH</StringLiteral> <Operator>&&</Operator> <FunctionCall>CHOCH_Bearish</FunctionCall>())</CodeLine>
                        <CodeLine indent={4} faded={!params.useCHOCH}><Variable>entry_signal</Variable> <Operator>=</Operator> <StringLiteral>CHOCH</StringLiteral></CodeLine>

                        <CodeLine indent={3} faded={!params.useSMC}><Keyword>if</Keyword> (<Variable>htf_direction</Variable> <Operator>==</Operator> <StringLiteral>BULLISH</StringLiteral> <Operator>&&</Operator> <FunctionCall>SMC_BullishImbalanceFill</FunctionCall>()) <Operator>||</Operator> (<Variable>htf_direction</Variable> <Operator>==</Operator> <StringLiteral>BEARISH</StringLiteral> <Operator>&&</Operator> <FunctionCall>SMC_BearishImbalanceFill</FunctionCall>())</CodeLine>
                        <CodeLine indent={4} faded={!params.useSMC}><Variable>entry_signal</Variable> <Operator>=</Operator> <StringLiteral>SMC_IMBALANCE</StringLiteral></CodeLine>

                        <CodeLine indent={3} faded={!params.usePinbar}><Keyword>if</Keyword> (<Variable>htf_direction</Variable> <Operator>==</Operator> <StringLiteral>BULLISH</StringLiteral> <Operator>&&</Operator> <FunctionCall>BullishPinbar</FunctionCall>()) <Operator>||</Operator> (<Variable>htf_direction</Variable> <Operator>==</Operator> <StringLiteral>BEARISH</StringLiteral> <Operator>&&</Operator> <FunctionCall>BearishPinbar</FunctionCall>())</CodeLine>
                        <CodeLine indent={4} faded={!params.usePinbar}><Variable>entry_signal</Variable> <Operator>=</Operator> <StringLiteral>PINBAR</StringLiteral></CodeLine>

                        <CodeLine indent={2}><Comment>--- Create Trade Plan ---</Comment></CodeLine>
                        <CodeLine indent={2}><Keyword>if</Keyword> <Variable>entry_signal</Variable>:</CodeLine>
                        <CodeLine indent={3}><Variable>entryPrice</Variable> <Operator>=</Operator> <FunctionCall>calculateEntry</FunctionCall>(<Variable>signalCandle</Variable>)</CodeLine>
                        <CodeLine indent={3}><Variable>stopLoss</Variable> <Operator>=</Operator> <Variable>signalCandle.low</Variable> <Comment>for long</Comment> or <Variable>signalCandle.high</Variable> <Comment>for short</Comment></CodeLine>
                        <CodeLine indent={3}><Variable>riskAmount</Variable> <Operator>=</Operator> <Variable>totalEquity</Variable> <Operator>*</Operator> <NumberLiteral>{params.maxRiskPerTrade}%</NumberLiteral></CodeLine>
                        <CodeLine indent={3}><Variable>positionSize</Variable> <Operator>=</Operator> <FunctionCall>calculateSize</FunctionCall>(<Variable>riskAmount</Variable>, <Variable>stopLoss</Variable>)</CodeLine>
                        <CodeLine indent={3}><Variable>takeProfit</Variable> <Operator>=</Operator> <FunctionCall>calculateTP</FunctionCall>(<Variable>entryPrice</Variable>, <Variable>stopLoss</Variable>, <Variable>RR</Variable>:<NumberLiteral>{params.riskRewardRatio}</NumberLiteral>)</CodeLine>
                        <CodeLine indent={3}><FunctionCall>createPlannedTrade</FunctionCall>()</CodeLine>

                        <CodeLine indent={1}><Comment>3. Execute planned trade if entry price is hit on current candle</Comment></CodeLine>
                        <CodeLine indent={1}><Keyword>if</Keyword> <Variable>plannedTrade</Variable> exists <Operator>&&</Operator> <Variable>candle.low</Variable> hits <Variable>entryPrice</Variable>:</CodeLine>
                        <CodeLine indent={2}><FunctionCall>openPosition</FunctionCall>()</CodeLine>

                        <CodeLine><Comment>4. Update equity curve with current portfolio value</Comment></CodeLine>
                        <CodeLine><FunctionCall>updateEquityCurve</FunctionCall>()</CodeLine>

                    </pre>
                </div>
            )}
        </div>
    )
}

export default AlgorithmDisplay;
