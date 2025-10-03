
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
  commissionRate: number;
  leverage: number;
  shortingEnabled: boolean;
  macdFast: number;
  macdSlow: number;
  macdSignal: number;
  riskRewardRatio: number;
  stopLoss: number;
  maxRiskPerTrade: number;
}

export enum TradeType {
    OPEN_LONG = 'OPEN_LONG',
    CLOSE_LONG = 'CLOSE_LONG',
    OPEN_SHORT = 'OPEN_SHORT',
    CLOSE_SHORT = 'CLOSE_SHORT'
}

export enum TradeReason {
    MACD_CROSSOVER = 'MACD_CROSSOVER',
    STOP_LOSS = 'STOP_LOSS',
    TAKE_PROFIT = 'TAKE_PROFIT'
}

export interface Trade {
  type: TradeType;
  price: number;
  time: number;
  value: number;
  marginUsed: number;
  pnl?: number;
  equityAfterTrade?: number;
  reason?: TradeReason;
  commission?: number;
}

export interface EquityDataPoint {
  time: number;
  value: number;
}

export interface BacktestResult {
  finalValue: number;
  totalReturn: number;
  tradeCount: number;
  winRate: number;
  maxDrawdown: number;
  trades: Trade[];
  chartData: ChartDataPoint[];
  equityCurve: EquityDataPoint[];
}

export interface MacdPoint {
  macd: number | null;
  signal: number | null;
  histogram: number | null;
}

export interface MarkerData {
    time: number;
    position: 'aboveBar' | 'belowBar';
    color: string;
    shape: 'arrowUp' | 'arrowDown';
    text: string;
}

export interface ChartDataPoint extends Kline, MacdPoint {
  markers?: MarkerData[];
  ema24?: number | null;
  ema52?: number | null;
}