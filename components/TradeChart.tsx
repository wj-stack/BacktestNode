
import React from 'react';
import { ResponsiveContainer, ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Scatter } from 'recharts';
import { ChartDataPoint } from '../types';

interface TradeChartProps {
  data: ChartDataPoint[];
}

const TradeChart: React.FC<TradeChartProps> = ({ data }) => {
  const formatXAxis = (tickItem: number) => {
    // Format to 'Jan 01' style
    return new Date(tickItem).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };
  
  const formatYAxis = (tickItem: number) => {
    // Format to compact currency, e.g., $45.5K
    return tickItem.toLocaleString('en-US', { style: 'currency', currency: 'USD', notation: 'compact' });
  }

  const formatTooltipLabel = (label: number) => {
    return new Date(label).toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
  };
  
  const formatTooltipValue = (value: number | string, name: string) => {
      if (typeof value !== 'number') return [value, name];

      if (name === 'Close Price') {
        return [value.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }), 'Price'];
      }
      if (name === 'Volume') {
        return [value.toLocaleString(), 'Volume'];
      }
      // For buy/sell signals, we don't want them in the tooltip body
      if (name === 'Buy' || name === 'Sell') {
        return null;
      }
      return [value, name];
  }


  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={data} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
        <XAxis 
          dataKey="openTime" 
          tickFormatter={formatXAxis} 
          stroke="#A0AEC0"
          tick={{ fontSize: 12 }}
        />
        <YAxis 
          yAxisId="left" 
          orientation="left" 
          stroke="#A0AEC0"
          tickFormatter={formatYAxis}
          tick={{ fontSize: 12 }}
          width={80} // Give space for labels like $60K
        />
        <YAxis 
          yAxisId="right" 
          orientation="right" 
          stroke="#A0AEC0"
          tick={{ fontSize: 12 }}
          tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`} // Format volume axis
        />
        <Tooltip 
            contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568', borderRadius: '0.5rem' }}
            labelStyle={{ color: '#E2E8F0' }}
            formatter={formatTooltipValue}
            labelFormatter={formatTooltipLabel}
        />
        <Legend wrapperStyle={{fontSize: "14px", paddingTop: "20px"}} />
        <Bar yAxisId="right" dataKey="volume" barSize={20} fill="#4A5568" name="Volume" />
        <Line yAxisId="left" type="monotone" dataKey="close" stroke="#38B2AC" strokeWidth={2} dot={false} name="Close Price" />
        <Scatter yAxisId="left" dataKey="buySignal" fill="#48BB78" shape="triangle" name="Buy" />
        <Scatter yAxisId="left" dataKey="sellSignal" fill="#F56565" shape="triangle" name="Sell" />
      </ComposedChart>
    </ResponsiveContainer>
  );
};

export default TradeChart;
