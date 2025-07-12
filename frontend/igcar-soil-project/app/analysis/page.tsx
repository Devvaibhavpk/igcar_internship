"use client"
import React, { useState, useCallback, useMemo } from 'react';
import { 
  Upload, 
  FileText, 
  BarChart3, 
  TrendingUp, 
  AlertCircle,
  Download,
  RefreshCw,
  Info,
  Activity,
  PieChart,
  ChartScatter as Scatter,
  Box,
  BarChart2
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line,
  Legend,
  ScatterChart,
  Scatter as ScatterDot,
  Cell,
  PieChart as RechartsPieChart,
  Pie,
  ComposedChart,
  Area,
  AreaChart
} from 'recharts';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';

interface RadiationData {
  DISTRICT: string;
  STN: string;
  'TN STN': string;
  LON: number;
  LAT: number;
  'K-40': number;
  'U-238': number;
  'Th-232': number;
  'Absorbed dose rate ADR: (nGyh-1)': number;
  'Annual Effective Dose: AED (μSvy-1)': number;
  'Radium equivalent dose rate  (Raeq)': number;
  'External hazard index (Hex)': number;
  'Internal hazard index (Hin)': number;
  'Annul Gonal dose rate (AGDR)': number;
  'Indoor annual effective dose rate (Ein)': number;
  'outdoor annual effective dose rate (Eout)': number;
}

interface ProcessedData {
  district: string;
  value: number;
  count: number;
  min: number;
  max: number;
  stdDev: number;
  q1: number;
  q3: number;
  median: number;
}

interface HistogramBin {
  range: string;
  count: number;
  frequency: number;
  midpoint: number;
}

interface BoxPlotData {
  district: string;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  outliers: number[];
}

type ChartType = 'bar' | 'line' | 'histogram' | 'boxplot' | 'scatter' | 'pie' | 'distribution';

const METRIC_UNITS = {
  'K-40': 'Bq/kg',
  'U-238': 'Bq/kg',
  'Th-232': 'Bq/kg',
  'Absorbed dose rate ADR: (nGyh-1)': 'nGy/h',
  'Annual Effective Dose: AED (μSvy-1)': 'μSv/y',
  'Radium equivalent dose rate  (Raeq)': 'Bq/kg',
  'External hazard index (Hex)': 'Index',
  'Internal hazard index (Hin)': 'Index',
  'Annul Gonal dose rate (AGDR)': 'μSv/y',
  'Indoor annual effective dose rate (Ein)': 'μSv/y',
  'outdoor annual effective dose rate (Eout)': 'μSv/y'
};

const CHART_COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#84cc16', '#f97316'];

const RadiationDashboard: React.FC = () => {
  const [data, setData] = useState<RadiationData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedMetric, setSelectedMetric] = useState<keyof typeof METRIC_UNITS>('Absorbed dose rate ADR: (nGyh-1)');
  const [selectedChartType, setSelectedChartType] = useState<ChartType>('bar');
  const [fileName, setFileName] = useState<string>('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [histogramBins, setHistogramBins] = useState(10);

  const metrics = Object.keys(METRIC_UNITS) as Array<keyof typeof METRIC_UNITS>;

  const chartTypes = [
    { value: 'bar', label: 'Bar Chart', icon: BarChart3 },
    { value: 'line', label: 'Line Chart', icon: TrendingUp },
    { value: 'histogram', label: 'Histogram', icon: BarChart2 },
    { value: 'boxplot', label: 'Box Plot', icon: Box },
    { value: 'scatter', label: 'Scatter Plot', icon: Scatter },
    { value: 'pie', label: 'Pie Chart', icon: PieChart },
    { value: 'distribution', label: 'Distribution', icon: Activity }
  ];

  // Utility functions
  const parseNumericValue = useCallback((value: any): number => {
    if (value === null || value === undefined || value === '') return 0;
    const parsed = parseFloat(value);
    return isNaN(parsed) ? 0 : parsed;
  }, []);

  const calculateQuartiles = useCallback((values: number[]) => {
    const sorted = [...values].sort((a, b) => a - b);
    const q1Index = Math.floor(sorted.length * 0.25);
    const q3Index = Math.floor(sorted.length * 0.75);
    const medianIndex = Math.floor(sorted.length * 0.5);
    
    return {
      q1: sorted[q1Index],
      median: sorted[medianIndex],
      q3: sorted[q3Index],
      min: sorted[0],
      max: sorted[sorted.length - 1]
    };
  }, []);

  const detectOutliers = useCallback((values: number[], q1: number, q3: number) => {
    const iqr = q3 - q1;
    const lowerBound = q1 - 1.5 * iqr;
    const upperBound = q3 + 1.5 * iqr;
    return values.filter(v => v < lowerBound || v > upperBound);
  }, []);

  // File processing
  const processRowData = useCallback((row: any): RadiationData => {
    return {
      DISTRICT: row.DISTRICT?.toString().trim() || '',
      STN: row.STN?.toString().trim() || '',
      'TN STN': row['TN STN']?.toString().trim() || '',
      LON: parseNumericValue(row.LON),
      LAT: parseNumericValue(row.LAT),
      'K-40': parseNumericValue(row['K-40']),
      'U-238': parseNumericValue(row['U-238']),
      'Th-232': parseNumericValue(row['Th-232']),
      'Absorbed dose rate ADR: (nGyh-1)': parseNumericValue(row['Absorbed dose rate ADR: (nGyh-1)']),
      'Annual Effective Dose: AED (μSvy-1)': parseNumericValue(row['Annual Effective Dose: AED (μSvy-1)']),
      'Radium equivalent dose rate  (Raeq)': parseNumericValue(row['Radium equivalent dose rate  (Raeq)']),
      'External hazard index (Hex)': parseNumericValue(row['External hazard index (Hex)']),
      'Internal hazard index (Hin)': parseNumericValue(row['Internal hazard index (Hin)']),
      'Annul Gonal dose rate (AGDR)': parseNumericValue(row['Annul Gonal dose rate (AGDR)']),
      'Indoor annual effective dose rate (Ein)': parseNumericValue(row['Indoor annual effective dose rate (Ein)']),
      'outdoor annual effective dose rate (Eout)': parseNumericValue(row['outdoor annual effective dose rate (Eout)'])
    };
  }, [parseNumericValue]);

  const processFile = useCallback(async (file: File) => {
    setLoading(true);
    setError(null);
    setFileName(file.name);

    try {
      const fileExtension = file.name.split('.').pop()?.toLowerCase();
      let processedData: RadiationData[] = [];

      if (fileExtension === 'csv') {
        const text = await file.text();
        const parseResult = await new Promise<RadiationData[]>((resolve, reject) => {
          Papa.parse(text, {
            header: true,
            dynamicTyping: false,
            skipEmptyLines: true,
            complete: (results) => {
              try {
                const data = results.data
                  .map(processRowData)
                  .filter(row => row.DISTRICT && row.DISTRICT.trim() !== '');
                resolve(data);
              } catch (err) {
                reject(err);
              }
            },
            error: (error: any) => reject(error)
          });
        });
        processedData = parseResult;
      } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
        
        processedData = jsonData
          .map(processRowData)
          .filter(row => row.DISTRICT && row.DISTRICT.trim() !== '');
      } else {
        throw new Error('Unsupported file format. Please upload CSV or Excel files.');
      }

      if (processedData.length === 0) {
        throw new Error('No valid data found in the file.');
      }

      setData(processedData);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error processing file.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [processRowData]);

  // Drag and drop handlers
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    const file = files[0];
    
    if (file && (file.name.endsWith('.csv') || file.name.endsWith('.xlsx') || file.name.endsWith('.xls'))) {
      processFile(file);
    } else {
      setError('Please drop a valid CSV or Excel file.');
    }
  }, [processFile]);

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processFile(file);
    }
  }, [processFile]);

  const resetData = useCallback(() => {
    setData([]);
    setError(null);
    setFileName('');
  }, []);

  // **MODIFIED**: Preserve district order as they appear in the data
  const getDistrictData = useMemo((): ProcessedData[] => {
    // Get districts in the order they first appear in the data
    const seen = new Set<string>();
    const orderedDistricts: string[] = [];
    
    for (const item of data) {
      if (!seen.has(item.DISTRICT)) {
        seen.add(item.DISTRICT);
        orderedDistricts.push(item.DISTRICT);
      }
    }

    return orderedDistricts
      .map(district => {
        const districtItems = data.filter(item => item.DISTRICT === district);
        const validItems = districtItems.filter(item => {
          const value = item[selectedMetric];
          return value !== null && value !== undefined && !isNaN(value) && value > 0;
        });
        
        if (validItems.length === 0) return null;
        
        const values = validItems.map(item => item[selectedMetric]);
        const sum = values.reduce((acc, val) => acc + val, 0);
        const avgValue = sum / values.length;
        const quartiles = calculateQuartiles(values);
        
        const variance = values.reduce((acc, val) => acc + Math.pow(val - avgValue, 2), 0) / values.length;
        const stdDev = Math.sqrt(variance);
        
        return {
          district,
          value: avgValue,
          count: validItems.length,
          min: quartiles.min,
          max: quartiles.max,
          stdDev,
          q1: quartiles.q1,
          q3: quartiles.q3,
          median: quartiles.median
        };
      })
      .filter((item): item is ProcessedData => item !== null);
  }, [data, selectedMetric, calculateQuartiles]);

  const getHistogramData = useMemo((): HistogramBin[] => {
    const validValues = data
      .map(item => item[selectedMetric])
      .filter(value => value !== null && value !== undefined && !isNaN(value) && value > 0);
    
    if (validValues.length === 0) return [];
    
    const min = Math.min(...validValues);
    const max = Math.max(...validValues);
    const binWidth = (max - min) / histogramBins;
    
    const bins: HistogramBin[] = [];
    for (let i = 0; i < histogramBins; i++) {
      const binStart = min + i * binWidth;
      const binEnd = min + (i + 1) * binWidth;
      const count = validValues.filter(v => v >= binStart && (i === histogramBins - 1 ? v <= binEnd : v < binEnd)).length;
      
      bins.push({
        range: `${binStart.toFixed(2)}-${binEnd.toFixed(2)}`,
        count,
        frequency: count / validValues.length,
        midpoint: (binStart + binEnd) / 2
      });
    }
    
    return bins;
  }, [data, selectedMetric, histogramBins]);

  // **MODIFIED**: Box plot data also preserves district order
  const getBoxPlotData = useMemo((): BoxPlotData[] => {
    // Get districts in the order they first appear in the data
    const seen = new Set<string>();
    const orderedDistricts: string[] = [];
    
    for (const item of data) {
      if (!seen.has(item.DISTRICT)) {
        seen.add(item.DISTRICT);
        orderedDistricts.push(item.DISTRICT);
      }
    }

    return orderedDistricts
      .map(district => {
        const districtItems = data.filter(item => item.DISTRICT === district);
        const validValues = districtItems
          .map(item => item[selectedMetric])
          .filter(value => value !== null && value !== undefined && !isNaN(value) && value > 0);
        
        if (validValues.length === 0) return null;
        
        const quartiles = calculateQuartiles(validValues);
        const outliers = detectOutliers(validValues, quartiles.q1, quartiles.q3);
        
        return {
          district,
          ...quartiles,
          outliers
        };
      })
      .filter((item): item is BoxPlotData => item !== null);
  }, [data, selectedMetric, calculateQuartiles, detectOutliers]);

  const getScatterData = useMemo(() => {
    return data
      .filter(item => {
        const value = item[selectedMetric];
        return value !== null && value !== undefined && !isNaN(value) && value > 0;
      })
      .map((item, index) => ({
        x: index,
        y: item[selectedMetric],
        district: item.DISTRICT,
        station: item.STN
      }));
  }, [data, selectedMetric]);

  const getPieData = useMemo(() => {
    const districtCounts = data.reduce((acc, item) => {
      acc[item.DISTRICT] = (acc[item.DISTRICT] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    return Object.entries(districtCounts).map(([district, count]) => ({
      name: district,
      value: count
    }));
  }, [data]);

  // **MODIFIED**: Get detailed district data also preserves order
  const getDetailedDistrictData = useCallback((district: string) => {
    return data
      .filter(item => item.DISTRICT === district)
      .map((item, index) => ({
        station: item.STN || `Station ${index + 1}`,
        value: item[selectedMetric],
        index: index + 1
      }))
      .filter(item => item.value !== null && item.value !== undefined && !isNaN(item.value) && item.value > 0);
  }, [data, selectedMetric]);

  // Chart rendering functions
  const renderChart = () => {
    const districtData = getDistrictData;
    
    switch (selectedChartType) {
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={districtData} margin={{ top: 20, right: 30, left: 20, bottom: 80 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis 
                dataKey="district" 
                angle={-45}
                textAnchor="end"
                height={80}
                fontSize={12}
                interval={0}
              />
              <YAxis 
                fontSize={12}
                label={{ value: METRIC_UNITS[selectedMetric], angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                formatter={(value: number) => [value.toFixed(2), selectedMetric]}
                labelFormatter={(label) => `District: ${label}`}
              />
              <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        );

      case 'line':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={districtData} margin={{ top: 20, right: 30, left: 20, bottom: 80 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis 
                dataKey="district" 
                angle={-45}
                textAnchor="end"
                height={80}
                fontSize={12}
              />
              <YAxis fontSize={12} />
              <Tooltip />
              <Line 
                type="monotone" 
                dataKey="value" 
                stroke="#3b82f6" 
                strokeWidth={3}
                dot={{ fill: '#3b82f6', strokeWidth: 2, r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        );

      case 'histogram':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={getHistogramData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis 
                dataKey="range" 
                angle={-45}
                textAnchor="end"
                height={60}
                fontSize={10}
              />
              <YAxis 
                fontSize={12}
                label={{ value: 'Frequency', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                formatter={(value: number) => [value, 'Count']}
                labelFormatter={(label) => `Range: ${label}`}
              />
              <Bar dataKey="count" fill="#10b981" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        );

      case 'scatter':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart data={getScatterData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis 
                dataKey="x" 
                fontSize={12}
                label={{ value: 'Data Point Index', position: 'insideBottom', offset: -10 }}
              />
              <YAxis 
                fontSize={12}
                label={{ value: METRIC_UNITS[selectedMetric], angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                formatter={(value: number) => [value.toFixed(2), selectedMetric]}
                labelFormatter={(label, payload) => {
                  const data = payload?.[0]?.payload;
                  return data ? `${data.district} - ${data.station}` : label;
                }}
              />
              <ScatterDot dataKey="y" fill="#8b5cf6" />
            </ScatterChart>
          </ResponsiveContainer>
        );

      case 'pie':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <RechartsPieChart margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
              <Pie
                data={getPieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={120}
                fill="#8884d8"
                dataKey="value"
              >
                {getPieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </RechartsPieChart>
          </ResponsiveContainer>
        );

      case 'distribution':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={getHistogramData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis 
                dataKey="midpoint" 
                fontSize={12}
                label={{ value: METRIC_UNITS[selectedMetric], position: 'insideBottom', offset: -10 }}
              />
              <YAxis 
                fontSize={12}
                label={{ value: 'Density', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                formatter={(value: number) => [value.toFixed(4), 'Frequency']}
                labelFormatter={(label) => `Value: ${label}`}
              />
              <Area 
                type="monotone" 
                dataKey="frequency" 
                stroke="#f59e0b" 
                fill="#f59e0b" 
                fillOpacity={0.6}
              />
            </AreaChart>
          </ResponsiveContainer>
        );

      default:
        return null;
    }
  };

  const summaryStats = useMemo(() => {
    if (data.length === 0) return null;
    
    const validValues = data
      .map(item => item[selectedMetric])
      .filter(value => value !== null && value !== undefined && !isNaN(value) && value > 0);
    
    if (validValues.length === 0) return null;
    
    const sum = validValues.reduce((acc, val) => acc + val, 0);
    const mean = sum / validValues.length;
    const sortedValues = [...validValues].sort((a, b) => a - b);
    const median = sortedValues[Math.floor(sortedValues.length / 2)];
    const min = Math.min(...validValues);
    const max = Math.max(...validValues);
    const variance = validValues.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / validValues.length;
    const stdDev = Math.sqrt(variance);
    
    return { mean, min, max, median, stdDev, count: validValues.length };
  }, [data, selectedMetric]);

  // **MODIFIED**: Districts now preserve order from data
  const districts = useMemo(() => {
    const seen = new Set<string>();
    const orderedDistricts: string[] = [];
    
    for (const item of data) {
      if (!seen.has(item.DISTRICT)) {
        seen.add(item.DISTRICT);
        orderedDistricts.push(item.DISTRICT);
      }
    }
    
    return orderedDistricts;
  }, [data]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <BarChart3 className="h-8 w-8 text-blue-600" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Radiation Data Analysis</h1>
                <p className="text-gray-600 mt-1">All districts plotted in original data order</p>
              </div>
            </div>
            {data.length > 0 && (
              <button
                onClick={resetData}
                className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <RefreshCw className="h-4 w-4" />
                Reset
              </button>
            )}
          </div>
          
          {/* Drag and Drop Upload */}
          <div 
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 ${
              isDragOver 
                ? 'border-blue-400 bg-blue-50' 
                : 'border-gray-300 bg-gray-50 hover:bg-gray-100'
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <Upload className={`mx-auto h-12 w-12 mb-4 ${isDragOver ? 'text-blue-500' : 'text-gray-400'}`} />
            <label htmlFor="file-upload" className="cursor-pointer block">
              <span className="text-lg font-semibold text-gray-700">
                {isDragOver ? 'Drop your file here' : 'Upload or drag & drop your data file'}
              </span>
              <p className="text-sm text-gray-500 mt-2">
                Supports CSV and Excel files (.csv, .xlsx, .xls)
              </p>
              {fileName && (
                <p className="text-sm text-blue-600 mt-2 font-medium">
                  Current file: {fileName}
                </p>
              )}
            </label>
            <input
              id="file-upload"
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>
          
          {/* Loading State */}
          {loading && (
            <div className="mt-6 text-center">
              <div className="inline-flex items-center gap-3 px-4 py-2 bg-blue-50 rounded-lg">
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-600 border-t-transparent"></div>
                <span className="text-blue-700 font-medium">Processing file...</span>
              </div>
            </div>
          )}
          
          {/* Error State */}
          {error && (
            <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-red-800 font-medium">Error Processing File</p>
                <p className="text-red-700 text-sm mt-1">{error}</p>
              </div>
            </div>
          )}
        </div>

        {data.length > 0 && (
          <>
            {/* Controls */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8 text-blue-950">
              <div className="lg:col-span-2 bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                <h2 className="text-xl font-semibold  mb-4">Analysis Configuration</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Radiation Metric
                    </label>
                    <select
                      value={selectedMetric}
                      onChange={(e) => setSelectedMetric(e.target.value as keyof typeof METRIC_UNITS)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {metrics.map(metric => (
                        <option key={metric} value={metric}>
                          {metric} ({METRIC_UNITS[metric]})
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Chart Type
                    </label>
                    <select
                      value={selectedChartType}
                      onChange={(e) => setSelectedChartType(e.target.value as ChartType)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {chartTypes.map(type => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {selectedChartType === 'histogram' && (
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Number of Bins: {histogramBins}
                    </label>
                    <input
                      type="range"
                      min="5"
                      max="50"
                      value={histogramBins}
                      onChange={(e) => setHistogramBins(parseInt(e.target.value))}
                      className="w-full"
                    />
                  </div>
                )}
              </div>

              <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Dataset Overview</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Districts:</span>
                    <span className="font-semibold text-gray-900">{districts.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Stations:</span>
                    <span className="font-semibold text-gray-900">{data.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">File:</span>
                    <span className="font-semibold text-gray-900 text-xs truncate">{fileName}</span>
                  </div>
                </div>
              </div>

              {/* Summary Statistics */}
              {summaryStats && (
                <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Statistical Summary</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Mean:</span>
                      <span className="font-semibold">{summaryStats.mean.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Median:</span>
                      <span className="font-semibold">{summaryStats.median.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Std Dev:</span>
                      <span className="font-semibold">{summaryStats.stdDev.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Range:</span>
                      <span className="font-semibold">{summaryStats.min.toFixed(2)} - {summaryStats.max.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Main Chart */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 mb-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">
                  {chartTypes.find(t => t.value === selectedChartType)?.label} - All Districts (Original Order)
                </h2>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Info className="h-4 w-4" />
                  {METRIC_UNITS[selectedMetric]}
                </div>
              </div>
              
              <div className="h-96">
                {renderChart()}
              </div>
            </div>

            {/* Individual District Charts */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {districts.map(district => {
                const districtStationData = getDetailedDistrictData(district);
                const districtStats = getDistrictData.find(d => d.district === district);
                
                return (
                  <div key={district} className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-5 w-5 text-blue-600" />
                        <h3 className="text-lg font-semibold text-gray-900">{district}</h3>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-500">{districtStationData.length} stations</p>
                        {districtStats && (
                          <p className="text-xs text-gray-400">
                            Avg: {districtStats.value.toFixed(2)} {METRIC_UNITS[selectedMetric]}
                          </p>
                        )}
                      </div>
                    </div>
                    
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={districtStationData} margin={{ top: 5, right: 30, left: 20, bottom: 60 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                          <XAxis 
                            dataKey="station" 
                            fontSize={10}
                            angle={-45}
                            textAnchor="end"
                            height={60}
                            interval={0}
                          />
                          <YAxis 
                            fontSize={10}
                            label={{ value: METRIC_UNITS[selectedMetric], angle: -90, position: 'insideLeft' }}
                          />
                          <Tooltip 
                            formatter={(value: number) => [value.toFixed(2), selectedMetric]}
                            labelFormatter={(label) => `Station: ${label}`}
                          />
                          <Line 
                            type="monotone" 
                            dataKey="value" 
                            stroke="#3b82f6" 
                            strokeWidth={2}
                            dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                            activeDot={{ r: 6, stroke: '#3b82f6', strokeWidth: 2 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Box Plot Details */}
            {selectedChartType === 'boxplot' && (
              <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 mt-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Box Plot Statistics (Original Order)</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">District</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Min</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Q1</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Median</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Q3</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Max</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Outliers</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {getBoxPlotData.map((item, index) => (
                        <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.district}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.min.toFixed(2)}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.q1.toFixed(2)}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.median.toFixed(2)}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.q3.toFixed(2)}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.max.toFixed(2)}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.outliers.length}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default RadiationDashboard;
