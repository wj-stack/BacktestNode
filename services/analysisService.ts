import { Kline, KeyZone, MacdPoint } from '../types';

/**
 * Detects significant swing points (highs/lows) in a series of kline data.
 * @param data - Array of Kline data.
 * @param pivotLegs - The number of candles on each side of a pivot to confirm it.
 * @returns An object containing arrays of swing highs and lows.
 */
export const detectSwingPoints = (data: Kline[], pivotLegs: number = 10) => {
    const swingHighs: Kline[] = [];
    const swingLows: Kline[] = [];

    if (data.length < pivotLegs * 2 + 1) {
        return { swingHighs, swingLows };
    }

    for (let i = pivotLegs; i < data.length - pivotLegs; i++) {
        const currentCandle = data[i];
        let isSwingHigh = true;
        let isSwingLow = true;

        for (let j = 1; j <= pivotLegs; j++) {
            if (data[i - j].high > currentCandle.high || data[i + j].high > currentCandle.high) {
                isSwingHigh = false;
            }
            if (data[i - j].low < currentCandle.low || data[i + j].low < currentCandle.low) {
                isSwingLow = false;
            }
        }

        if (isSwingHigh) swingHighs.push(currentCandle);
        if (isSwingLow) swingLows.push(currentCandle);
    }
    return { swingHighs, swingLows };
};

/**
 * Creates advanced Support and Resistance zones by clustering swing points.
 * @param data - Array of Kline data (HTF).
 * @param pivotLegs - The number of candles to confirm a swing point.
 * @param clusterTolerancePercent - The percentage tolerance to group swing points into a single zone.
 * @param useSR - A boolean to enable/disable the S/R zone logic.
 * @returns An array of KeyZone objects with strength ratings.
 */
export const createAdvancedSRZones = (data: Kline[], pivotLegs: number, clusterTolerancePercent: number, useSR: boolean): KeyZone[] => {
    if (!useSR) {
        return []; // If S/R analysis is disabled, return no zones.
    }
    
    const { swingHighs, swingLows } = detectSwingPoints(data, pivotLegs);

    const clusterPoints = (points: number[], type: 'SUPPORT' | 'RESISTANCE'): KeyZone[] => {
        if (points.length === 0) return [];
        points.sort((a, b) => a - b);

        const zones: { points: number[] }[] = [];
        let currentCluster = [points[0]];

        for (let i = 1; i < points.length; i++) {
            const lastPointInCluster = currentCluster[currentCluster.length - 1];
            if ((points[i] - lastPointInCluster) / lastPointInCluster < (clusterTolerancePercent / 100)) {
                currentCluster.push(points[i]);
            } else {
                zones.push({ points: currentCluster });
                currentCluster = [points[i]];
            }
        }
        zones.push({ points: currentCluster });

        return zones.map(zone => ({
            startPrice: Math.min(...zone.points),
            endPrice: Math.max(...zone.points),
            type,
            strength: zone.points.length
        }));
    };

    const resistanceZones = clusterPoints(swingHighs.map(sh => sh.high), 'RESISTANCE');
    const supportZones = clusterPoints(swingLows.map(sl => sl.low), 'SUPPORT');

    return [...resistanceZones, ...supportZones];
};


/**
 * Calculates Fibonacci retracement levels based on the most recent major swing.
 * @param data Array of Kline data.
 * @param lookback The number of candles to look back to find the swing high/low.
 * @returns An object with high, low, trend direction, and fib levels, or null.
 */
export const calculateFibonacciRetracement = (data: Kline[], lookback: number) => {
    if (data.length < lookback) lookback = data.length;
    if (lookback < 2) return null;

    const relevantData = data.slice(-lookback);
    let highestHigh = { price: -Infinity, time: 0 };
    let lowestLow = { price: Infinity, time: 0 };

    relevantData.forEach(k => {
        if (k.high > highestHigh.price) highestHigh = { price: k.high, time: k.openTime };
        if (k.low < lowestLow.price) lowestLow = { price: k.low, time: k.openTime };
    });

    if (highestHigh.price === -Infinity || lowestLow.price === Infinity) return null;

    const trend = highestHigh.time > lowestLow.time ? 'UP' : 'DOWN';
    const range = highestHigh.price - lowestLow.price;
    const levels = [0.236, 0.382, 0.5, 0.618, 0.786];
    
    const fibLevels: { [key: string]: number } = {};
    if (trend === 'UP') {
        levels.forEach(level => {
            fibLevels[level.toString()] = highestHigh.price - range * level;
        });
    } else { // DOWN trend
        levels.forEach(level => {
            fibLevels[level.toString()] = lowestLow.price + range * level;
        });
    }

    return {
        high: highestHigh.price,
        low: lowestLow.price,
        trend,
        levels: fibLevels,
    };
};

/**
 * Detects regular bullish or bearish divergence on the MACD histogram.
 * @param prices Array of Kline data.
 * @param macdData Array of MACD points.
 * @returns 'BULLISH', 'BEARISH', or null.
 */
export const detectMacdDivergence = (prices: Kline[], macdData: MacdPoint[]): 'BULLISH' | 'BEARISH' | null => {
    const pivotLegs = 5;
    if (prices.length < 2 * pivotLegs + 1 || macdData.length !== prices.length) return null;

    const findPivots = (data: (number | null)[]) => {
        const pivots: { index: number; value: number }[] = [];
        for (let i = pivotLegs; i < data.length - pivotLegs; i++) {
            const val = data[i];
            if (val === null) continue;
            let isHigh = true, isLow = true;
            for (let j = 1; j <= pivotLegs; j++) {
                if (data[i - j]! >= val || data[i + j]! > val) isHigh = false;
                if (data[i - j]! <= val || data[i + j]! < val) isLow = false;
            }
            if (isHigh || isLow) pivots.push({ index: i, value: val });
        }
        return pivots;
    };
    
    const priceLows = findPivots(prices.map(p => p.low));
    const priceHighs = findPivots(prices.map(p => p.high));
    const macdHistPivots = findPivots(macdData.map(m => m.histogram));

    // Bearish Divergence: Higher high in price, lower high in MACD
    const filteredPriceHighs = priceHighs.filter(p => p.value > 0);
    const lastPriceHigh = filteredPriceHighs[filteredPriceHighs.length - 1];
    const prevPriceHigh = filteredPriceHighs[filteredPriceHighs.length - 2];
    const filteredMacdHighs = macdHistPivots.filter(p => p.value > 0);
    const lastMacdHigh = filteredMacdHighs[filteredMacdHighs.length - 1];
    const prevMacdHigh = filteredMacdHighs[filteredMacdHighs.length - 2];

    if (lastPriceHigh && prevPriceHigh && lastMacdHigh && prevMacdHigh) {
        if (lastPriceHigh.value > prevPriceHigh.value && lastMacdHigh.value < prevMacdHigh.value) {
            return 'BEARISH';
        }
    }

    // Bullish Divergence: Lower low in price, higher low in MACD
    const filteredPriceLows = priceLows.filter(p => p.value > 0);
    const lastPriceLow = filteredPriceLows[filteredPriceLows.length - 1];
    const prevPriceLow = filteredPriceLows[filteredPriceLows.length - 2];
    const filteredMacdLows = macdHistPivots.filter(p => p.value < 0);
    const lastMacdLow = filteredMacdLows[filteredMacdLows.length - 1];
    const prevMacdLow = filteredMacdLows[filteredMacdLows.length - 2];

    if (lastPriceLow && prevPriceLow && lastMacdLow && prevMacdLow) {
        if (lastPriceLow.value < prevPriceLow.value && lastMacdLow.value > prevMacdLow.value) {
            return 'BULLISH';
        }
    }
    
    return null;
};


/**
 * Checks if a candle is a bullish Pinbar.
 * @param candle - The Kline candle to check.
 * @returns True if it's a bullish Pinbar.
 */
export const isBullishPinbar = (candle: Kline): boolean => {
    const range = candle.high - candle.low;
    if (range === 0) return false;

    const bodySize = Math.abs(candle.open - candle.close);
    const upperWick = candle.high - Math.max(candle.open, candle.close);
    const lowerWick = Math.min(candle.open, candle.close) - candle.low;

    return (
        lowerWick > bodySize * 2 && // Lower wick is at least 2x the body
        upperWick < bodySize &&     // Upper wick is small
        bodySize / range < 0.33      // Body is less than 1/3 of the total range
    );
};

/**
 * Checks if a candle is a bearish Pinbar.
 * @param candle - The Kline candle to check.
 * @returns True if it's a bearish Pinbar.
 */
export const isBearishPinbar = (candle: Kline): boolean => {
    const range = candle.high - candle.low;
    if (range === 0) return false;

    const bodySize = Math.abs(candle.open - candle.close);
    const upperWick = candle.high - Math.max(candle.open, candle.close);
    const lowerWick = Math.min(candle.open, candle.close) - candle.low;

    return (
        upperWick > bodySize * 2 && // Upper wick is at least 2x the body
        lowerWick < bodySize &&     // Lower wick is small
        bodySize / range < 0.33      // Body is less than 1/3 of the total range
    );
};

/**
 * Interface for an Imbalance or Fair Value Gap (FVG).
 */
export interface Imbalance {
    startPrice: number;
    endPrice: number;
    type: 'BULLISH' | 'BEARISH';
    detectedAtIndex: number; // The index of the 3rd candle that confirms the imbalance
}

/**
 * Detects imbalances (Fair Value Gaps) in the kline data.
 * @param data Array of Kline data.
 * @returns An array of detected Imbalance objects.
 */
export const detectImbalances = (data: Kline[]): Imbalance[] => {
    const imbalances: Imbalance[] = [];
    if (data.length < 3) return imbalances;

    for (let i = 2; i < data.length; i++) {
        const candle1 = data[i - 2];
        const candle3 = data[i];

        // Bullish Imbalance: The low of the 3rd candle is higher than the high of the 1st.
        if (candle3.low > candle1.high) {
            imbalances.push({
                startPrice: candle1.high,
                endPrice: candle3.low,
                type: 'BULLISH',
                detectedAtIndex: i,
            });
        }

        // Bearish Imbalance: The high of the 3rd candle is lower than the low of the 1st.
        if (candle3.high < candle1.low) {
            imbalances.push({
                startPrice: candle3.high,
                endPrice: candle1.low,
                type: 'BEARISH',
                detectedAtIndex: i,
            });
        }
    }
    return imbalances;
};

/**
 * Interface for a Change of Character (CHOCH) event.
 */
export interface CHOCH {
    index: number; // The index of the candle that broke the structure
    type: 'BULLISH' | 'BEARISH';
    level: number; // The price level that was broken
}

/**
 * Detects Change of Character (CHOCH) patterns.
 * @param data Array of Kline data.
 * @param pivotLegs The number of candles to confirm a swing point.
 * @returns An array of detected CHOCH events.
 */
export const detectCHOCH = (data: Kline[], pivotLegs: number = 5): CHOCH[] => {
    const { swingHighs, swingLows } = detectSwingPoints(data, pivotLegs);
    const chochEvents: CHOCH[] = [];
    const processedIndices = new Set<number>();

    // Detect Bullish CHOCH (break of a lower high)
    for (let i = 1; i < swingHighs.length; i++) {
        const prevHigh = swingHighs[i - 1];
        const currentHigh = swingHighs[i];

        if (currentHigh.high < prevHigh.high) { // We have a potential lower high
            const lowsBetween = swingLows.filter(sl => sl.openTime > prevHigh.openTime && sl.openTime < currentHigh.openTime);
            if (lowsBetween.length === 0) continue;

            const startIndex = data.findIndex(k => k.openTime >= currentHigh.openTime);
            if (startIndex === -1) continue;

            for (let j = startIndex; j < data.length; j++) {
                if (data[j].close > prevHigh.high) {
                    if (!processedIndices.has(j)) {
                        chochEvents.push({ index: j, type: 'BULLISH', level: prevHigh.high });
                        processedIndices.add(j);
                    }
                    const nextHighIndex = swingHighs.findIndex(sh => sh.openTime >= data[j].openTime);
                    i = (nextHighIndex > i) ? nextHighIndex -1 : i;
                    break; 
                }
            }
        }
    }
    
    // Detect Bearish CHOCH (break of a higher low)
    for (let i = 1; i < swingLows.length; i++) {
        const prevLow = swingLows[i - 1];
        const currentLow = swingLows[i];
        
        if (currentLow.low > prevLow.low) { // We have a potential higher low
             const highsBetween = swingHighs.filter(sh => sh.openTime > prevLow.openTime && sh.openTime < currentLow.openTime);
             if (highsBetween.length === 0) continue;

             const startIndex = data.findIndex(k => k.openTime >= currentLow.openTime);
             if (startIndex === -1) continue;

             for (let j = startIndex; j < data.length; j++) {
                 if (data[j].close < prevLow.low) {
                     if (!processedIndices.has(j)) {
                         chochEvents.push({ index: j, type: 'BEARISH', level: prevLow.low });
                         processedIndices.add(j);
                     }
                     const nextLowIndex = swingLows.findIndex(sl => sl.openTime >= data[j].openTime);
                     i = (nextLowIndex > i) ? nextLowIndex - 1: i;
                     break;
                 }
             }
        }
    }

    return chochEvents.sort((a,b) => a.index - b.index);
};