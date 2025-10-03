
import { Kline } from '../types';

const API_BASE_URL = 'https://api.binance.com/api/v3/klines';

// Binance API returns data in a specific array format.
// [ openTime, open, high, low, close, volume, closeTime, quoteAssetVolume, numberOfTrades, takerBuyBaseAssetVolume, takerBuyQuoteAssetVolume, ignore ]
type BinanceKlineArray = [
    number, string, string, string, string, string, number, 
    string, number, string, string, string
];

const parseKline = (k: BinanceKlineArray): Kline => ({
    openTime: k[0],
    open: parseFloat(k[1]),
    high: parseFloat(k[2]),
    low: parseFloat(k[3]),
    close: parseFloat(k[4]),
    volume: parseFloat(k[5]),
    closeTime: k[6],
    quoteAssetVolume: parseFloat(k[7]),
    numberOfTrades: k[8],
    takerBuyBaseAssetVolume: parseFloat(k[9]),
    takerBuyQuoteAssetVolume: parseFloat(k[10]),
});

export async function fetchKlineData(symbol: string, interval: string, startDate: string, endDate: string): Promise<Kline[]> {
    let allKlines: Kline[] = [];
    let currentStartTime = new Date(startDate).getTime();
    const finalEndTime = new Date(endDate).getTime();
    const limit = 1000; // Binance API max limit

    while (currentStartTime < finalEndTime) {
        const url = `${API_BASE_URL}?symbol=${symbol.toUpperCase()}&interval=${interval}&startTime=${currentStartTime}&endTime=${finalEndTime}&limit=${limit}`;

        const response = await fetch(url);

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Failed to fetch data from Binance: ${errorData.msg || response.statusText}`);
        }

        const klinesChunk: BinanceKlineArray[] = await response.json();

        if (klinesChunk.length === 0) {
            // No more data available for this range, break the loop
            break;
        }

        allKlines = allKlines.concat(klinesChunk.map(parseKline));

        // Update startTime for the next request to be after the last candle's close time
        currentStartTime = klinesChunk[klinesChunk.length - 1][6] + 1;
    }

    if (allKlines.length === 0) {
        throw new Error("No data found for the specified symbol and date range. Please check the symbol or expand the date range.");
    }

    return allKlines;
}

export async function fetchLatestKlineData(symbol: string, interval: string, limit: number): Promise<Kline[]> {
    const url = `${API_BASE_URL}?symbol=${symbol.toUpperCase()}&interval=${interval}&limit=${limit}`;
    const response = await fetch(url);

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Failed to fetch latest data from Binance: ${errorData.msg || response.statusText}`);
    }

    const klinesChunk: BinanceKlineArray[] = await response.json();

    if (klinesChunk.length === 0) {
        throw new Error("No recent data found for the specified symbol.");
    }

    return klinesChunk.map(parseKline);
}
