import React, { useMemo } from 'react';
import { 
  ResponsiveContainer, 
  ComposedChart,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ReferenceLine,
  Cell,
  Bar
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';

// Custom Candlestick Component
const Candlestick = (props) => {
  const { payload, x, y, width, height } = props;
  
  if (!payload || !payload.open || !payload.high || !payload.low || !payload.close) {
    return null;
  }
  
  const { open, high, low, close } = payload;
  
  // Determine if it's a bullish (green) or bearish (red) candle
  const isBullish = close >= open;
  const color = isBullish ? '#10b981' : '#ef4444'; // Green for bullish, red for bearish
  
  // Calculate positions
  const bodyTop = Math.max(open, close);
  const bodyBottom = Math.min(open, close);
  const bodyHeight = Math.abs(close - open);
  
  // Scale values to chart coordinates
  const chartHeight = height || 300;
  const chartTop = y || 0;
  const priceRange = high - low;
  const scale = chartHeight / priceRange;
  
  // Calculate pixel positions
  const highY = chartTop + (high - high) * scale;
  const lowY = chartTop + (high - low) * scale;
  const bodyTopY = chartTop + (high - bodyTop) * scale;
  const bodyBottomY = chartTop + (high - bodyBottom) * scale;
  
  const candleWidth = Math.max(width * 0.6, 2);
  const wickWidth = Math.max(1, candleWidth * 0.1);
  const candleX = x + width / 2 - candleWidth / 2;
  const wickX = x + width / 2 - wickWidth / 2;
  
  return (
    <g>
      {/* High-Low Wick */}
      <line
        x1={x + width / 2}
        y1={highY}
        x2={x + width / 2}
        y2={lowY}
        stroke={color}
        strokeWidth={wickWidth}
      />
      
      {/* Body Rectangle */}
      <rect
        x={candleX}
        y={bodyTopY}
        width={candleWidth}
        height={Math.max(bodyHeight * scale, 1)}
        fill={isBullish ? color : color}
        fillOpacity={isBullish ? 0.8 : 1}
        stroke={color}
        strokeWidth={1}
      />
    </g>
  );
};

// Custom Candlestick Bar Component for Recharts
const CandlestickBar = (props) => {
  const { payload, x, y, width, height } = props;
  
  if (!payload) return null;
  
  const isBullish = payload.close >= payload.open;
  const color = isBullish ? '#10b981' : '#ef4444';
  
  return (
    <rect
      x={x}
      y={y}
      width={width}
      height={height}
      fill={color}
      fillOpacity={0.8}
      stroke={color}
      strokeWidth={1}
    />
  );
};

const StockChart = ({ analysis, rawData }) => {
  // Process chart data for candlesticks with proper timeframe intervals
  const chartData = useMemo(() => {
    if (!rawData || !rawData.data || !analysis) return [];
    
    const timeframe = analysis.timeframe.toLowerCase();
    
    // Use more data points for TradingView-style density - up to 150 candles
    return rawData.data.slice(0, 150).reverse().map((item, index) => {
      // Generate proper datetime based on timeframe
      let date = new Date();
      
      // Calculate proper time intervals for each timeframe
      switch(timeframe) {
        case '15minute':
          // Each candle represents 15 minutes
          date.setMinutes(date.getMinutes() - (index * 15));
          break;
        case '1hour':
          // Each candle represents 1 hour
          date.setHours(date.getHours() - index);
          break;
        case '4hour':
          // Each candle represents 4 hours
          date.setHours(date.getHours() - (index * 4));
          break;
        case 'daily':
          // Each candle represents 1 day
          date.setDate(date.getDate() - index);
          break;
        case 'weekly':
          // Each candle represents 1 week (7 days)
          date.setDate(date.getDate() - (index * 7));
          break;
        case 'monthly':
          // Each candle represents 1 month
          date.setMonth(date.getMonth() - index);
          break;
        default:
          // Default to daily
          date.setDate(date.getDate() - index);
      }
      
      const open = parseFloat(item['1. open']);
      const high = parseFloat(item['2. high']);
      const low = parseFloat(item['3. low']);
      const close = parseFloat(item['4. close']);
      
      return {
        date: date.toISOString(),
        dateFormatted: date,
        open,
        high,
        low,
        close,
        volume: parseInt(item['5. volume']),
        timeframe: analysis.timeframe,
        // For the bar chart representation
        upperWick: high,
        lowerWick: low,
        bodyTop: Math.max(open, close),
        bodyBottom: Math.min(open, close),
        isBullish: close >= open
      };
    });
  }, [rawData, analysis]);

  // Custom date formatter based on timeframe
  const formatDateForTimeframe = (date, timeframe) => {
    const dateObj = new Date(date);
    
    switch(timeframe?.toLowerCase()) {
      case '15minute':
      case '1hour':
      case '4hour':
        // Show time for intraday timeframes
        return format(dateObj, 'HH:mm');
      case 'daily':
        // Show date for daily
        return format(dateObj, 'MMM dd');
      case 'weekly':
        // Show week for weekly
        return format(dateObj, 'MMM dd');
      case 'monthly':
        // Show month for monthly
        return format(dateObj, 'MMM yyyy');
      default:
        return format(dateObj, 'MMM dd');
    }
  };

  // Custom tooltip for candlestick data
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const isBullish = data.close >= data.open;
      const change = data.close - data.open;
      const changePercent = ((change / data.open) * 100).toFixed(2);
      
      // Format date/time based on timeframe
      let timeLabel = '';
      const timeframe = analysis?.timeframe?.toLowerCase();
      
      switch(timeframe) {
        case '15minute':
          timeLabel = format(new Date(label), 'MMM dd, HH:mm') + ' (15min)';
          break;
        case '1hour':
          timeLabel = format(new Date(label), 'MMM dd, HH:mm') + ' (1hour)';
          break;
        case '4hour':
          timeLabel = format(new Date(label), 'MMM dd, HH:mm') + ' (4hour)';
          break;
        case 'daily':
          timeLabel = format(new Date(label), 'MMM dd, yyyy') + ' (Daily)';
          break;
        case 'weekly':
          timeLabel = format(new Date(label), 'MMM dd, yyyy') + ' (Weekly)';
          break;
        case 'monthly':
          timeLabel = format(new Date(label), 'MMM yyyy') + ' (Monthly)';
          break;
        default:
          timeLabel = format(new Date(label), 'MMM dd, yyyy');
      }
      
      return (
        <div className="bg-white p-4 border border-slate-200 rounded-lg shadow-lg">
          <p className="font-medium text-slate-900 mb-2">{timeLabel}</p>
          <div className="grid grid-cols-2 gap-3 text-sm">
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
              <span className="font-medium text-slate-900 ml-1">${data.close?.toFixed(2)}</span>
            </div>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-200">
            <div className={`text-sm font-medium ${isBullish ? 'text-green-600' : 'text-red-600'}`}>
              {isBullish ? '↗' : '↘'} {change >= 0 ? '+' : ''}{change.toFixed(2)} ({changePercent}%)
            </div>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Volume: {data.volume?.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500">
            Timeframe: {analysis?.timeframe}
          </div>
        </div>
      );
    }
    return null;
  };

  // Calculate last week's closing price
  const lastWeekClose = useMemo(() => {
    if (!chartData || chartData.length < 7) return null;
    
    const timeframe = analysis?.timeframe?.toLowerCase();
    let lookbackIndex = 0;
    
    // Calculate appropriate lookback based on timeframe
    switch(timeframe) {
      case '15minute':
        // 1 week = 7 days * 24 hours * 4 (15-min intervals per hour) = 672 intervals
        // But for practical display, use 1 day worth of 15-min intervals = 96
        lookbackIndex = Math.min(96, Math.floor(chartData.length * 0.7));
        break;
      case '1hour':
        // 1 week = 7 days * 24 hours = 168 hours
        // For practical display, use 1 day = 24 hours
        lookbackIndex = Math.min(24, Math.floor(chartData.length * 0.7));
        break;
      case '4hour':
        // 1 week = 7 days * 6 (4-hour intervals per day) = 42 intervals
        lookbackIndex = Math.min(42, Math.floor(chartData.length * 0.7));
        break;
      case 'daily':
        // 1 week = 7 trading days
        lookbackIndex = Math.min(7, Math.floor(chartData.length * 0.5));
        break;
      case 'weekly':
        // 1 week = 1 weekly candle ago
        lookbackIndex = Math.min(1, Math.floor(chartData.length * 0.1));
        break;
      case 'monthly':
        // For monthly, show 1 week within the month context (roughly 1/4 of data)
        lookbackIndex = Math.min(1, Math.floor(chartData.length * 0.25));
        break;
      default:
        lookbackIndex = Math.min(7, Math.floor(chartData.length * 0.5));
    }
    
    // Get the closing price from the calculated lookback
    const lastWeekData = chartData[chartData.length - 1 - lookbackIndex];
    return lastWeekData ? lastWeekData.close : null;
  }, [chartData, analysis?.timeframe]);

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
            <span>Candlestick Chart</span>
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
            <span>{analysis?.ticker} TradingView Style Chart</span>
            <Badge variant="outline" className="bg-blue-50 text-blue-700">
              {analysis?.timeframe}
            </Badge>
          </CardTitle>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-blue-600 rounded-sm"></div>
              <span className="text-sm text-slate-600">Bullish</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-black rounded-sm"></div>
              <span className="text-sm text-slate-600">Bearish</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-0.5 bg-orange-500"></div>
              <span className="text-sm text-slate-600">Last Week Close</span>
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
            <ComposedChart
              data={chartData}
              margin={{
                top: 10,
                right: 15,
                left: 10,
                bottom: 10,
              }}
              barCategoryGap={-1}
              maxBarSize={6}
            >
              <CartesianGrid 
                strokeDasharray="3 3" 
                className="opacity-30"
                stroke="#e2e8f0"
              />
              <XAxis 
                dataKey="date"
                tickFormatter={(date) => formatDateForTimeframe(date, analysis?.timeframe)}
                className="text-slate-600"
                fontSize={10}
                tick={{ fill: '#64748b' }}
                interval="preserveStartEnd"
                tickCount={6}
                axisLine={false}
                tickLine={false}
              />
              <YAxis 
                domain={[priceRange.min, priceRange.max]}
                tickFormatter={(value) => `$${value.toFixed(2)}`}
                className="text-slate-600"
                fontSize={10}
                tick={{ fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                width={60}
              />
              <Tooltip content={<CustomTooltip />} />
              
              {/* TradingView-style Candlestick - No White Space */}
              <Bar 
                dataKey="close"
                fill="transparent"
                maxBarSize={6}
                shape={(props) => {
                  const { payload, x, y, width, height } = props;
                  if (!payload) return null;
                  
                  const isBullish = payload.close >= payload.open;
                  // TradingView colors: Blue for bullish, Black for bearish
                  const color = isBullish ? '#2962ff' : '#000000';
                  
                  // Fill the entire available width to eliminate white space
                  const candleWidth = width; // Use full width available
                  const candleX = x;
                  const wickWidth = 0.8; // Hair-thin wicks like TradingView
                  
                  // Calculate body dimensions
                  const bodyHeight = Math.abs(payload.close - payload.open);
                  const bodyTop = Math.max(payload.open, payload.close);
                  const bodyBottom = Math.min(payload.open, payload.close);
                  
                  // Price range for scaling
                  const priceRange = payload.high - payload.low;
                  const pixelPerDollar = height / priceRange;
                  
                  // Calculate positions in pixels
                  const bodyTopPixel = y + (payload.high - bodyTop) * pixelPerDollar;
                  const bodyBottomPixel = y + (payload.high - bodyBottom) * pixelPerDollar;
                  const wickTopPixel = y + (payload.high - payload.high) * pixelPerDollar;
                  const wickBottomPixel = y + (payload.high - payload.low) * pixelPerDollar;
                  
                  const bodyPixelHeight = Math.max(Math.abs(bodyBottomPixel - bodyTopPixel), 0.5);
                  
                  return (
                    <g>
                      {/* Upper wick - hair thin like TradingView */}
                      <line
                        x1={x + width / 2}
                        y1={wickTopPixel}
                        x2={x + width / 2}
                        y2={bodyTopPixel}
                        stroke={color}
                        strokeWidth={wickWidth}
                      />
                      
                      {/* Lower wick - hair thin like TradingView */}
                      <line
                        x1={x + width / 2}
                        y1={bodyBottomPixel}
                        x2={x + width / 2}
                        y2={wickBottomPixel}
                        stroke={color}
                        strokeWidth={wickWidth}
                      />
                      
                      {/* Candle body - fills full width to eliminate gaps */}
                      <rect
                        x={candleX}
                        y={bodyTopPixel}
                        width={candleWidth}
                        height={bodyPixelHeight}
                        fill={isBullish ? color : color}
                        fillOpacity={isBullish ? 0.9 : 1}
                        stroke={color}
                        strokeWidth={0.1}
                      />
                    </g>
                  );
                }}
              />
              
              {/* Last Week Close Reference Line */}
              {lastWeekClose && (
                <ReferenceLine
                  y={lastWeekClose}
                  stroke="#f97316"
                  strokeWidth={2}
                  strokeDasharray="8 4"
                  label={{
                    value: `Last Week Close $${lastWeekClose.toFixed(2)}`,
                    position: 'insideTopRight',
                    offset: 10,
                    style: {
                      textAnchor: 'end',
                      fontSize: '12px',
                      fill: '#f97316',
                      fontWeight: 'bold',
                      backgroundColor: 'rgba(255, 255, 255, 0.9)',
                      padding: '2px 6px',
                      borderRadius: '3px'
                    }
                  }}
                />
              )}

              {/* Support Levels - Labels inside chart */}
              {supportLevels.map((level, index) => (
                <ReferenceLine
                  key={`support-${index}`}
                  y={level.price}
                  stroke="#10b981"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  label={{
                    value: `Support $${level.price.toFixed(2)}`,
                    position: 'insideTopLeft',
                    offset: 10,
                    style: {
                      textAnchor: 'start',
                      fontSize: '12px',
                      fill: '#10b981',
                      fontWeight: 'bold',
                      backgroundColor: 'rgba(255, 255, 255, 0.8)',
                      padding: '2px 6px',
                      borderRadius: '3px'
                    }
                  }}
                />
              ))}
              
              {/* Resistance Levels - Labels inside chart */}
              {resistanceLevels.map((level, index) => (
                <ReferenceLine
                  key={`resistance-${index}`}
                  y={level.price}
                  stroke="#ef4444"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  label={{
                    value: `Resistance $${level.price.toFixed(2)}`,
                    position: 'insideTopLeft',
                    offset: 10,
                    style: {
                      textAnchor: 'start',
                      fontSize: '12px',
                      fill: '#ef4444',
                      fontWeight: 'bold',
                      backgroundColor: 'rgba(255, 255, 255, 0.8)',
                      padding: '2px 6px',
                      borderRadius: '3px'
                    }
                  }}
                />
              ))}
            </ComposedChart>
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