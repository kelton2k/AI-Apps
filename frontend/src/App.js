import React, { useState, useEffect } from "react";
import "./App.css";
import axios from "axios";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/ui/card";
import { Badge } from "./components/ui/badge";
import { Separator } from "./components/ui/separator";
import { AlertCircle, TrendingUp, TrendingDown, Target, Shield, DollarSign, BarChart3, Activity, TrendingUp as ChartIcon } from "lucide-react";
import { Alert, AlertDescription } from "./components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import StockChart from "./components/StockChart";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [ticker, setTicker] = useState("");
  const [timeframe, setTimeframe] = useState("Daily");
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recentAnalyses, setRecentAnalyses] = useState([]);

  const timeframes = [
    "Monthly",
    "Weekly", 
    "Daily",
    "4Hour",
    "1Hour",
    "15minute"
  ];

  useEffect(() => {
    fetchRecentAnalyses();
  }, []);

  const fetchRecentAnalyses = async () => {
    try {
      const response = await axios.get(`${API}/analyses?limit=5`);
      setRecentAnalyses(response.data);
    } catch (error) {
      console.error("Error fetching recent analyses:", error);
    }
  };

  const handleAnalyze = async () => {
    if (!ticker.trim()) {
      setError("Please enter a stock ticker");
      return;
    }

    setLoading(true);
    setError("");
    setAnalysis(null); // Clear previous analysis immediately

    try {
      console.log(`Analyzing ${ticker.toUpperCase()} on ${timeframe} timeframe...`);
      const response = await axios.post(`${API}/analyze`, {
        ticker: ticker.toUpperCase(),
        timeframe: timeframe
      });
      
      console.log("Analysis completed:", response.data);
      setAnalysis(response.data);
      fetchRecentAnalyses(); // Refresh recent analyses
    } catch (error) {
      console.error("Analysis error:", error);
      const errorMsg = error.response?.data?.detail || "Analysis failed. Please try again.";
      setError(errorMsg);
      setAnalysis(null); // Clear analysis on error
    } finally {
      setLoading(false);
    }
  };

  // Clear analysis when ticker or timeframe changes
  const handleTickerChange = (value) => {
    setTicker(value.toUpperCase());
    if (analysis) {
      setAnalysis(null); // Clear analysis when ticker changes
    }
  };

  const handleTimeframeChange = (value) => {
    setTimeframe(value);
    if (analysis) {
      setAnalysis(null); // Clear analysis when timeframe changes
    }
  };

  const getSignalColor = (signal) => {
    const signalLower = signal?.toLowerCase() || '';
    if (signalLower.includes('call') || signalLower.includes('bullish')) return "text-green-600 bg-green-50";
    if (signalLower.includes('put') || signalLower.includes('bearish')) return "text-red-600 bg-red-50"; 
    return "text-blue-600 bg-blue-50";
  };

  const getSignalIcon = (signal) => {
    const signalLower = signal?.toLowerCase() || '';
    if (signalLower.includes('call') || signalLower.includes('bullish')) return <TrendingUp className="w-4 h-4" />;
    if (signalLower.includes('put') || signalLower.includes('bearish')) return <TrendingDown className="w-4 h-4" />;
    return <BarChart3 className="w-4 h-4" />;
  };

  const formatPrice = (price) => {
    return typeof price === 'number' ? `$${price.toFixed(2)}` : price;
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="flex items-center justify-center w-10 h-10 bg-blue-600 rounded-lg">
                <Activity className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Veridian Analytics</h1>
                <p className="text-sm text-slate-500">AI-Powered Stock Pattern Recognition</p>
              </div>
            </div>
            <div className="text-sm text-slate-500">
              Professional Trading Analysis
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Analysis Input Panel */}
          <div className="lg:col-span-1">
            <Card className="shadow-lg border-slate-200">
              <CardHeader className="bg-slate-50 border-b border-slate-200">
                <CardTitle className="flex items-center space-x-2">
                  <BarChart3 className="w-5 h-5 text-blue-600" />
                  <span>Analysis Parameters</span>
                </CardTitle>
                <CardDescription>
                  Enter stock details for AI-powered technical analysis
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Stock Ticker</label>
                  <Input
                    placeholder="e.g., AAPL, MSFT, TSLA"
                    value={ticker}
                    onChange={(e) => handleTickerChange(e.target.value)}
                    className="text-lg font-mono"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Time Frame</label>
                  <Select value={timeframe} onValueChange={handleTimeframeChange}>
                    <SelectTrigger className="z-10 relative">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="z-50">
                      {timeframes.map((tf) => (
                        <SelectItem key={tf} value={tf}>
                          {tf}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button 
                  onClick={handleAnalyze} 
                  disabled={loading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3"
                >
                  {loading ? (
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Analyzing...</span>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2">
                      <Target className="w-4 h-4" />
                      <span>Analyze Stock</span>
                    </div>
                  )}
                </Button>

                {error && (
                  <Alert className="border-red-200 bg-red-50">
                    <AlertCircle className="h-4 w-4 text-red-600" />
                    <AlertDescription className="text-red-700">
                      {error}
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Analysis Results Panel */}
          <div className="lg:col-span-2">
            {analysis ? (
              <div className="space-y-6 fade-in">
                {/* Stock Overview */}
                <Card className="shadow-lg border-slate-200">
                  <CardHeader className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-2xl font-bold">{analysis.ticker}</CardTitle>
                        <CardDescription className="text-blue-100">
                          {analysis.timeframe} Analysis • {formatTimestamp(analysis.timestamp)}
                        </CardDescription>
                      </div>
                      <div className="text-right">
                        <div className="text-3xl font-bold">{formatPrice(analysis.current_price)}</div>
                        <div className="text-blue-100">Current Price</div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="flex items-center space-x-4">
                        <div className={`p-3 rounded-lg ${getSignalColor(analysis.overall_signal)}`}>
                          {getSignalIcon(analysis.overall_signal)}
                        </div>
                        <div>
                          <div className="text-sm text-slate-500">Overall Signal</div>
                          <div className="text-lg font-semibold text-slate-900">{analysis.overall_signal}</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-4">
                        <div className="p-3 rounded-lg bg-purple-50 text-purple-600">
                          <Shield className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="text-sm text-slate-500">Confidence</div>
                          <div className="text-lg font-semibold text-slate-900">{analysis.confidence}%</div>
                        </div>
                      </div>
                    </div>
                    
                    <Separator className="my-4" />
                    
                    <div className="bg-slate-50 p-4 rounded-lg">
                      <h4 className="font-medium text-slate-900 mb-2">Analysis Summary</h4>
                      <p className="text-slate-700">{analysis.analysis_summary}</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Detailed Analysis Tabs */}
                <Card className="shadow-lg border-slate-200">
                  <Tabs defaultValue="chart" className="w-full">
                    <CardHeader className="bg-slate-50 border-b border-slate-200">
                      <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="chart" className="flex items-center space-x-2">
                          <ChartIcon className="w-4 h-4" />
                          <span>Price Chart</span>
                        </TabsTrigger>
                        <TabsTrigger value="levels">Support & Resistance</TabsTrigger>
                        <TabsTrigger value="patterns">Chart Patterns</TabsTrigger>
                      </TabsList>
                    </CardHeader>
                    
                    <TabsContent value="chart" className="p-0">
                      <StockChart analysis={analysis} rawData={analysis.raw_data} />
                    </TabsContent>
                    
                    <TabsContent value="levels" className="p-6">
                      <div className="space-y-4">
                        <h3 className="text-lg font-semibold text-slate-900 mb-4">Key Price Levels</h3>
                        {analysis.support_resistance_levels.map((level, index) => (
                          <div key={index} className={`p-4 rounded-lg border-l-4 ${
                            level.level_type === 'SUPPORT' 
                              ? 'bg-green-50 border-green-500' 
                              : 'bg-red-50 border-red-500'
                          }`}>
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center space-x-3">
                                <Badge className={
                                  level.level_type === 'SUPPORT' 
                                    ? 'bg-green-100 text-green-800' 
                                    : 'bg-red-100 text-red-800'
                                }>
                                  {level.level_type}
                                </Badge>
                                <span className="text-xl font-bold text-slate-900">
                                  {formatPrice(level.price)}
                                </span>
                              </div>
                              <div className="text-right">
                                <div className="text-sm text-slate-500">Strength</div>
                                <div className="font-medium text-slate-900">{level.strength}</div>
                              </div>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-slate-600">{level.description}</span>
                              <span className="text-slate-500">{level.touches} touches</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="patterns" className="p-6">
                      <div className="space-y-4">
                        <h3 className="text-lg font-semibold text-slate-900 mb-4">Identified Chart Patterns</h3>
                        {analysis.patterns.map((pattern, index) => (
                          <div key={index} className="p-6 bg-white rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between mb-4">
                              <div className="flex items-center space-x-3">
                                <div className={`p-3 rounded-lg ${getSignalColor(pattern.signal)}`}>
                                  {getSignalIcon(pattern.signal)}
                                </div>
                                <div>
                                  <h4 className="text-xl font-bold text-slate-900">{pattern.pattern_type}</h4>
                                  <div className="flex items-center space-x-2 mt-1">
                                    <Badge className={getSignalColor(pattern.signal)}>
                                      {pattern.signal} Signal
                                    </Badge>
                                    <span className="text-sm text-slate-500">•</span>
                                    <span className="text-sm font-medium text-slate-600">{analysis.timeframe} Timeframe</span>
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-sm text-slate-500">Pattern Confidence</div>
                                <div className="text-2xl font-bold text-slate-900">{pattern.confidence}%</div>
                              </div>
                            </div>
                            
                            <p className="text-slate-700 mb-4 leading-relaxed">{pattern.description}</p>
                            
                            {(pattern.entry_point || pattern.target || pattern.stop_loss) && (
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 p-4 bg-slate-50 rounded-lg">
                                {pattern.entry_point && (
                                  <div className="text-center">
                                    <div className="text-sm text-slate-500 font-medium">Entry Point</div>
                                    <div className="text-xl font-bold text-blue-600">
                                      {formatPrice(pattern.entry_point)}
                                    </div>
                                  </div>
                                )}
                                {pattern.target && (
                                  <div className="text-center">
                                    <div className="text-sm text-slate-500 font-medium">Price Target</div>
                                    <div className="text-xl font-bold text-green-600">
                                      {formatPrice(pattern.target)}
                                    </div>
                                  </div>
                                )}
                                {pattern.stop_loss && (
                                  <div className="text-center">
                                    <div className="text-sm text-slate-500 font-medium">Stop Loss</div>
                                    <div className="text-xl font-bold text-red-600">
                                      {formatPrice(pattern.stop_loss)}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </TabsContent>
                  </Tabs>
                </Card>

                {/* Recent Analyses - Moved below analysis results */}
                {recentAnalyses.length > 0 && (
                  <Card className="shadow-lg border-slate-200">
                    <CardHeader className="bg-slate-50 border-b border-slate-200">
                      <CardTitle className="flex items-center space-x-2">
                        <BarChart3 className="w-5 h-5 text-slate-600" />
                        <span>Recent Analyses</span>
                      </CardTitle>
                      <CardDescription>
                        Your previous stock analysis history
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {recentAnalyses.map((item, index) => (
                          <div key={index} className="p-4 bg-white rounded-lg border border-slate-200 hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between mb-3">
                              <div>
                                <div className="text-lg font-bold text-slate-900">{item.ticker}</div>
                                <div className="text-sm text-slate-500">{item.timeframe} • {formatTimestamp(item.timestamp)}</div>
                              </div>
                              <Badge className={getSignalColor(item.overall_signal)}>
                                {item.overall_signal}
                              </Badge>
                            </div>
                            <div className="text-sm text-slate-600">
                              <div className="flex items-center justify-between">
                                <span>Price:</span>
                                <span className="font-semibold">{formatPrice(item.current_price)}</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span>Confidence:</span>
                                <span className="font-semibold">{item.confidence}%</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            ) : (
              <Card className="shadow-lg border-slate-200">
                <CardContent className="p-12 text-center">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <BarChart3 className="w-8 h-8 text-blue-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 mb-2">Ready for Analysis</h3>
                  <p className="text-slate-600">
                    Enter a stock ticker and select a timeframe to get started with AI-powered pattern recognition and support/resistance analysis.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;