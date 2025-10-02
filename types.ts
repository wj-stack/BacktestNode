
export interface Kline {
  openTime: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  closeTime: number;
  quoteAssetVolume: number;
  numberOfTrades: number;
  takerBuyBaseAssetVolume: number;
  takerBuyQuoteAssetVolume: number;
}

export interface StrategyParams {
  symbol: string;
  interval: string;
  startDate: string;
  endDate: string;
  initialCapital: number;
  leverage: number;
  shortingEnabled: boolean;
  macdFast: number;
  macdSlow: number;
  macdSignal: number;
}

export enum TradeType {
    OPEN_LONG = 'OPEN_LONG',
    CLOSE_LONG = 'CLOSE_LONG',
    OPEN_SHORT = 'OPEN_SHORT',
    CLOSE_SHORT = 'CLOSE_SHORT'
}

export interface Trade {
  type: TradeType;
  price: number;
  quantity: number;
  time: number;
  value: number;
}

export interface BacktestResult {
  finalValue: number;
  totalReturn: number;
  tradeCount: number;
  winRate: number;
  trades: Trade[];
  chartData: ChartDataPoint[];
}

export interface MacdPoint {
  macd: number | null;
  signal: number | null;
  histogram: number | null;
}

export interface ChartDataPoint extends Kline, MacdPoint {
  buySignal?: number;
  sellSignal?: number;
}
