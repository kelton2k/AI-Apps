import React, { useMemo } from 'react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ReferenceLine,
  Legend
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';

const StockChart = ({ analysis, rawData }) => {
  // Process chart data
  const chartData = useMemo(() => {
    if (!rawData || !rawData.data) return [];
    
    return rawData.data.slice(0, 50).reverse().map((item, index) => {
      // Create a date for each data point (most recent first in original data)
      const date = new Date();
      date.setDate(date.getDate() - (rawData.data.length - index));
      
      return {
        date: date.toISOString().split('T')[0],
        price: parseFloat(item['4. close']),
        high: parseFloat(item['2. high']),
        low: parseFloat(item['3. low']),
        open: parseFloat(item['1. open']),
        volume: parseInt(item['5. volume'])
      };
    });
  }, [rawData]);

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border border-slate-200 rounded-lg shadow-lg">
          <p className="font-medium text-slate-900">{format(new Date(label), 'MMM dd, yyyy')}</p>
          <div className="grid grid-cols-2 gap-2 mt-2 text-sm">
            <div>
              <span className="text-slate-500">Open:</span>
              <span className="font-medium text-slate-900 ml-1">${data.open?.toFixed(2)}</span>
            </div>
            <div>
              <span className="text-slate-500">High:</span>
              <span className="font-medium text-green-600 ml-1">${data.high?.toFixed(2)}</span>
            </div>
            <div>
              <span className="text-slate-500">Low:</span>
              <span className="font-medium text-red-600 ml-1">${data.low?.toFixed(2)}</span>
            </div>
            <div>
              <span className="text-slate-500">Close:</span>
              <span className="font-medium text-slate-900 ml-1">${data.price?.toFixed(2)}</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  // Get support and resistance levels for reference lines
  const supportLevels = analysis?.support_resistance_levels?.filter(level => level.level_type === 'SUPPORT') || [];
  const resistanceLevels = analysis?.support_resistance_levels?.filter(level => level.level_type === 'RESISTANCE') || [];

  // Calculate price range for better chart scaling
  const priceRange = useMemo(() => {
    if (!chartData.length) return { min: 0, max: 100 };
    
    const prices = chartData.flatMap(d => [d.high, d.low]);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const padding = (maxPrice - minPrice) * 0.1; // 10% padding
    
    return {
      min: Math.max(0, minPrice - padding),
      max: maxPrice + padding
    };
  }, [chartData]);

  if (!chartData.length) {
    return (
      <Card className="shadow-lg border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>Price Chart</span>
            <Badge variant="outline">No Data</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-64">
          <p className="text-slate-500">Chart data not available</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg border-slate-200">
      <CardHeader className="bg-slate-50 border-b border-slate-200">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center space-x-3">
            <span>{analysis?.ticker} Price Chart</span>
            <Badge variant="outline" className="bg-blue-50 text-blue-700">
              {analysis?.timeframe}
            </Badge>
          </CardTitle>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              <span className="text-sm text-slate-600">Price</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-0.5 bg-green-500"></div>
              <span className="text-sm text-slate-600">Support</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-0.5 bg-red-500"></div>
              <span className="text-sm text-slate-600">Resistance</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-6">
        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{
                top: 20,
                right: 30,
                left: 20,
                bottom: 20,
              }}
            >
              <CartesianGrid 
                strokeDasharray="3 3" 
                className="opacity-30"
                stroke="#e2e8f0"
              />
              <XAxis 
                dataKey="date"
                tickFormatter={(date) => format(new Date(date), 'MMM dd')}
                className="text-slate-600"
                fontSize={12}
                tick={{ fill: '#64748b' }}
              />
              <YAxis 
                domain={[priceRange.min, priceRange.max]}
                tickFormatter={(value) => `$${value.toFixed(2)}`}
                className="text-slate-600"
                fontSize={12}
                tick={{ fill: '#64748b' }}
              />
              <Tooltip content={<CustomTooltip />} />
              
              {/* Price Line */}
              <Line
                type="monotone"
                dataKey="price"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={false}
                activeDot={{ 
                  r: 4, 
                  fill: '#3b82f6',
                  stroke: '#ffffff',
                  strokeWidth: 2 
                }}
              />
              
              {/* Support Levels */}
              {supportLevels.map((level, index) => (
                <ReferenceLine
                  key={`support-${index}`}
                  y={level.price}
                  stroke="#10b981"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  label={{
                    value: `Support $${level.price.toFixed(2)}`,
                    position: 'left',
                    className: 'text-xs fill-green-600 font-medium'
                  }}
                />
              ))}
              
              {/* Resistance Levels */}
              {resistanceLevels.map((level, index) => (
                <ReferenceLine
                  key={`resistance-${index}`}
                  y={level.price}
                  stroke="#ef4444"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  label={{
                    value: `Resistance $${level.price.toFixed(2)}`,
                    position: 'right',
                    className: 'text-xs fill-red-600 font-medium'
                  }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
        
        {/* Chart Pattern Information */}
        {analysis?.patterns && analysis.patterns.length > 0 && (
          <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h4 className="font-semibold text-blue-900 mb-2">Chart Pattern Identified</h4>
            <div className="flex items-center justify-between">
              <span className="text-blue-800">{analysis.patterns[0].pattern_type}</span>
              <Badge className="bg-blue-100 text-blue-800">
                {analysis.patterns[0].confidence}% Confidence
              </Badge>
            </div>
            <p className="text-sm text-blue-700 mt-2">{analysis.patterns[0].description}</p>
          </div>
        )}
        
        {/* Trading Levels Summary */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center p-3 bg-slate-50 rounded-lg">
            <div className="text-sm text-slate-500">Current Price</div>
            <div className="text-xl font-bold text-slate-900">
              ${analysis?.current_price?.toFixed(2)}
            </div>
          </div>
          
          {supportLevels.length > 0 && (
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <div className="text-sm text-green-600">Key Support</div>
              <div className="text-xl font-bold text-green-700">
                ${supportLevels[0]?.price?.toFixed(2)}
              </div>
            </div>
          )}
          
          {resistanceLevels.length > 0 && (
            <div className="text-center p-3 bg-red-50 rounded-lg">
              <div className="text-sm text-red-600">Key Resistance</div>
              <div className="text-xl font-bold text-red-700">
                ${resistanceLevels[0]?.price?.toFixed(2)}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default StockChart;