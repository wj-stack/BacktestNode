
import { MacdPoint } from '../types';

export const calculateEMA = (prices: number[], period: number): (number | null)[] => {
    if (prices.length < period) return new Array(prices.length).fill(null);
    
    const k = 2 / (period + 1);
    const emaArray: (number | null)[] = new Array(prices.length).fill(null);
    
    let sum = 0;
    for (let i = 0; i < period; i++) {
        sum += prices[i];
    }
    emaArray[period - 1] = sum / period;

    for (let i = period; i < prices.length; i++) {
        emaArray[i] = prices[i] * k + (emaArray[i - 1] as number) * (1 - k);
    }
    return emaArray;
};


export const calculateMACD = (prices: number[], fastPeriod: number, slowPeriod: number, signalPeriod: number): MacdPoint[] => {
    const fastEMA = calculateEMA(prices, fastPeriod);
    const slowEMA = calculateEMA(prices, slowPeriod);
    const macdLine: (number | null)[] = new Array(prices.length).fill(null);

    for (let i = slowPeriod - 1; i < prices.length; i++) {
        if (fastEMA[i] !== null && slowEMA[i] !== null) {
            macdLine[i] = (fastEMA[i] as number) - (slowEMA[i] as number);
        }
    }

    const macdValuesForSignal = macdLine.filter(val => val !== null) as number[];
    const signalLineRaw = calculateEMA(macdValuesForSignal, signalPeriod);
    
    const signalLine: (number | null)[] = new Array(prices.length).fill(null);
    let signalIndex = 0;
    for (let i = 0; i < macdLine.length; i++) {
        if (macdLine[i] !== null) {
            if(signalLineRaw[signalIndex] !== undefined) {
                signalLine[i] = signalLineRaw[signalIndex];
            }
            signalIndex++;
        }
    }

    const results: MacdPoint[] = [];
    for (let i = 0; i < prices.length; i++) {
        const macd = macdLine[i];
        const signal = signalLine[i];
        const histogram = (macd !== null && signal !== null) ? macd - signal : null;
        results.push({ macd, signal, histogram });
    }

    return results;
};