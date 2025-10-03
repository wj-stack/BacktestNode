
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

export interface KeyZone {
    startPrice: number;
    endPrice: number;
    type: 'SUPPORT' | 'RESISTANCE';
    strength: number;
}

export interface StrategyParams {
  symbol: string;
  // Multi-timeframe settings
  trendInterval: string;
  entryInterval: string;

  startDate: string;
  endDate: string;
  initialCapital: number;
  commissionRate: number;
  leverage: number;
  shortingEnabled: boolean;

  // Layer 1: HTF Key Zone Analysis Toggles
  useMACDAnalysis: boolean;
  useFibonacci: boolean;
  useSR: boolean;

  // Layer 2: LTF Entry Model Toggles
  useMACDCrossover: boolean;
  useSMC: boolean;
  useCHOCH: boolean;
  usePinbar: boolean;

  // Indicator Parameters
  macdFast: number;
  macdSlow: number;
  macdSignal: number;

  // Risk Management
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
    TAKE_PROFIT = 'TAKE_PROFIT',
    PINBAR_SUPPORT_ZONE = 'PINBAR_SUPPORT_ZONE',
    PINBAR_RESISTANCE_ZONE = 'PINBAR_RESISTANCE_ZONE',
    BULLISH_DIVERGENCE_ENTRY = 'BULLISH_DIVERGENCE_ENTRY',
    BEARISH_DIVERGENCE_ENTRY = 'BEARISH_DIVERGENCE_ENTRY',
    FIB_RETRACEMENT_SUPPORT = 'FIB_RETRACEMENT_SUPPORT',
    FIB_RETRACEMENT_RESISTANCE = 'FIB_RETRACEMENT_RESISTANCE',
    SMC_IMBALANCE_BULLISH = 'SMC_IMBALANCE_BULLISH',
    SMC_IMBALANCE_BEARISH = 'SMC_IMBALANCE_BEARISH',
    CHOCH_BULLISH = 'CHOCH_BULLISH',
    CHOCH_BEARISH = 'CHOCH_BEARISH',
    IN_SUPPORT_ZONE = 'IN_SUPPORT_ZONE',
    IN_RESISTANCE_ZONE = 'IN_RESISTANCE_ZONE',
}

export interface Trade {
  type: TradeType;
  price: number;
  time: number;
  value: number;
  marginUsed: number;
  pnl?: number;
  equityAfterTrade?: number;
  reasons: TradeReason[];
  commission?: number;
  stopLossPrice?: number;
  takeProfitPrice?: number;
}

export interface PlannedTrade {
    direction: 'LONG' | 'SHORT';
    entryPrice: number;
    stopLossPrice: number;
    takeProfitPrice: number;
    invalidationPrice: number;
    reasons: TradeReason[];
    time: number;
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
  totalCommission: number;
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

export interface LiveSignalResult {
  suggestion: 'PLAN_BUY' | 'PLAN_SELL' | 'HOLD';
  reason: string;
  timestamp: number;
  entryPrice?: number;
  stopLossPrice?: number;
  takeProfitPrice?: number;
}