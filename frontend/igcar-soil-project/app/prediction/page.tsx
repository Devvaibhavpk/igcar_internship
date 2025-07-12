'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Brain, 
  Upload, 
  AlertCircle, 
  CheckCircle, 
  TrendingUp, 
  BarChart3,
  Zap,
  Target,
  Activity
} from 'lucide-react';

interface RadioactiveData {
  station: string;
  lat: number;
  lon: number;
  k_40: number;
  u_238: number;
  th_232: number;
  absorbed_dose_rate: number;
  annual_effective_dose: number;
  radium_equivalent_dose: number;
  external_hazard_index: number;
  internal_hazard_index: number;
  annual_gonadal_dose_rate: number;
  indoor_annual_effective_dose: number;
  outdoor_annual_effective_dose: number;
}

interface PredictionResponse {
  predicted_district: string;
  confidence_scores: Record<string, number>;
  model_used: string;
  input_data: RadioactiveData;
}

interface BothModelsResponse {
  knn_prediction: PredictionResponse;
  ann_prediction: PredictionResponse;
  input_data: RadioactiveData;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const MLPredictionPage: React.FC = () => {
  const [formData, setFormData] = useState<RadioactiveData>({
    station: '',
    lat: 0,
    lon: 0,
    k_40: 0,
    u_238: 0,
    th_232: 0,
    absorbed_dose_rate: 0,
    annual_effective_dose: 0,
    radium_equivalent_dose: 0,
    external_hazard_index: 0,
    internal_hazard_index: 0,
    annual_gonadal_dose_rate: 0,
    indoor_annual_effective_dose: 0,
    outdoor_annual_effective_dose: 0,
  });

  const [loading, setLoading] = useState<boolean>(false);
  const [results, setResults] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState<string>('');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'station' ? value : parseFloat(value) || 0
    }));
  };

  const handleSubmit = async (modelType: string) => {
    setLoading(true);
    setError(null);
    setResults(null);
    setSelectedModel(modelType);

    try {
      const response = await fetch(`${API_BASE_URL}/predict/${modelType}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      setResults(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const renderConfidenceScores = (scores: Record<string, number>) => {
    return Object.entries(scores)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([district, score]) => (
        <div key={district} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
          <span className="text-sm font-medium text-gray-700">{district}</span>
          <div className="flex items-center space-x-3">
            <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${score * 100}%` }}
                transition={{ duration: 0.8, delay: 0.2 }}
              />
            </div>
            <span className="text-sm font-semibold text-gray-800 w-12">{(score * 100).toFixed(1)}%</span>
          </div>
        </div>
      ));
  };

  const renderSingleModelResult = (result: PredictionResponse) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-white rounded-xl shadow-lg border border-gray-200 p-6"
    >
      <div className="flex items-center space-x-3 mb-6">
        <div className="p-2 bg-blue-100 rounded-lg">
          <Brain className="h-6 w-6 text-blue-600" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900">
          {result.model_used} Model Prediction
        </h3>
      </div>
      
      <div className="mb-6">
        <p className="text-sm font-medium text-gray-600 mb-2">Predicted District:</p>
        <div className="bg-blue-50 rounded-lg p-4">
          <p className="text-3xl font-bold text-blue-600">{result.predicted_district}</p>
        </div>
      </div>
      
      <div>
        <p className="text-sm font-medium text-gray-600 mb-4">Confidence Scores:</p>
        <div className="space-y-2">
          {renderConfidenceScores(result.confidence_scores)}
        </div>
      </div>
    </motion.div>
  );

  const renderBothModelsResult = (result: BothModelsResponse) => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-white rounded-xl shadow-lg border border-gray-200 p-6"
      >
        <div className="flex items-center space-x-3 mb-6">
          <div className="p-2 bg-purple-100 rounded-lg">
            <Target className="h-6 w-6 text-purple-600" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900">KNN Model</h3>
        </div>
        
        <div className="mb-6">
          <p className="text-sm font-medium text-gray-600 mb-2">Predicted District:</p>
          <div className="bg-purple-50 rounded-lg p-4">
            <p className="text-2xl font-bold text-purple-600">{result.knn_prediction.predicted_district}</p>
          </div>
        </div>
        
        <div>
          <p className="text-sm font-medium text-gray-600 mb-4">Confidence Scores:</p>
          <div className="space-y-2">
            {renderConfidenceScores(result.knn_prediction.confidence_scores)}
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="bg-white rounded-xl shadow-lg border border-gray-200 p-6"
      >
        <div className="flex items-center space-x-3 mb-6">
          <div className="p-2 bg-green-100 rounded-lg">
            <Activity className="h-6 w-6 text-green-600" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900">ANN Model</h3>
        </div>
        
        <div className="mb-6">
          <p className="text-sm font-medium text-gray-600 mb-2">Predicted District:</p>
          <div className="bg-green-50 rounded-lg p-4">
            <p className="text-2xl font-bold text-green-600">{result.ann_prediction.predicted_district}</p>
          </div>
        </div>
        
        <div>
          <p className="text-sm font-medium text-gray-600 mb-4">Confidence Scores:</p>
          <div className="space-y-2">
            {renderConfidenceScores(result.ann_prediction.confidence_scores)}
          </div>
        </div>
      </motion.div>
    </div>
  );

  const inputFields = [
    { name: 'station', label: 'Station Name', type: 'text', placeholder: 'Enter station name'  },
    { name: 'lat', label: 'Latitude', type: 'number', step: '0.000001', placeholder: '11.127123',  },
    { name: 'lon', label: 'Longitude', type: 'number', step: '0.000001', placeholder: '78.656891' },
    { name: 'k_40', label: 'K-40 (Bq/kg)', type: 'number', step: '0.01', placeholder: '400.5' },
    { name: 'u_238', label: 'U-238 (Bq/kg)', type: 'number', step: '0.01', placeholder: '25.3' },
    { name: 'th_232', label: 'Th-232 (Bq/kg)', type: 'number', step: '0.01', placeholder: '45.7' },
    { name: 'absorbed_dose_rate', label: 'Absorbed Dose Rate (nGy/h)', type: 'number', step: '0.01', placeholder: '50.2'},
    { name: 'annual_effective_dose', label: 'Annual Effective Dose (µSv/y)', type: 'number', step: '0.01', placeholder: '61.5' },
    { name: 'radium_equivalent_dose', label: 'Radium Equivalent Dose (Bq/kg)', type: 'number', step: '0.01', placeholder: '110.3' },
    { name: 'external_hazard_index', label: 'External Hazard Index', type: 'number', step: '0.001', placeholder: '0.298' },
    { name: 'internal_hazard_index', label: 'Internal Hazard Index', type: 'number', step: '0.001', placeholder: '0.356' },
    { name: 'annual_gonadal_dose_rate', label: 'Annual Gonadal Dose Rate (µSv/y)', type: 'number', step: '0.01', placeholder: '350.2' },
    { name: 'indoor_annual_effective_dose', label: 'Indoor Annual Effective Dose (µSv/y)', type: 'number', step: '0.01', placeholder: '245.6' },
    { name: 'outdoor_annual_effective_dose', label: 'Outdoor Annual Effective Dose (µSv/y)', type: 'number', step: '0.01', placeholder: '61.5'},
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Brain className="h-8 w-8 text-blue-600" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">ML District Prediction</h1>
                <p className="text-gray-600 mt-1">Predict Tamil Nadu districts using machine learning models</p>
              </div>
            </div>
          </div>
      
        </div>

        {/* Input Form */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 mb-8">
          <div className="flex items-center gap-3 mb-6">
            <Upload className="h-6 w-6 text-blue-600" />
            <h2 className="text-xl font-semibold text-gray-900">Input Radiation Data</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {inputFields.map((field, index) => (
              <motion.div
                key={field.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                className="space-y-2"
              >
                <label className="flex items-center gap-2 text-sm font-medium text-blue-950">
                  <span className="text-lg"></span>
                  {field.label}
                </label>
                <input
                  type={field.type}
                  name={field.name}
                  value={formData[field.name as keyof RadioactiveData]}
                  onChange={handleInputChange}
                  placeholder={field.placeholder}
                  step={field.step}
                  className="w-full px-4 py-3 border text-blue-950 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 hover:border-gray-400"
                  required
                />
              </motion.div>
            ))}
          </div>

          {/* Model Selection */}
          <div className="border-t border-gray-200 pt-8">
            <div className="text-center mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Select Prediction Model</h3>
              <p className="text-gray-600">Choose which machine learning model to use for prediction</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleSubmit('knn')}
                disabled={loading}
                className="flex items-center justify-center gap-3 px-6 py-4 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Target className="h-5 w-5" />
                {loading && selectedModel === 'knn' ? 'Processing...' : 'KNN Model'}
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleSubmit('ann')}
                disabled={loading}
                className="flex items-center justify-center gap-3 px-6 py-4 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Activity className="h-5 w-5" />
                {loading && selectedModel === 'ann' ? 'Processing...' : 'ANN Model'}
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleSubmit('both')}
                disabled={loading}
                className="flex items-center justify-center gap-3 px-6 py-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Zap className="h-5 w-5" />
                {loading && selectedModel === 'both' ? 'Processing...' : 'Compare Both'}
              </motion.button>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 mb-8">
            <div className="flex items-center justify-center gap-3">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent"></div>
              <span className="text-lg font-medium text-gray-700">
                Running {selectedModel.toUpperCase()} model prediction...
              </span>
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 mb-8">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-6 w-6 text-red-500 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="text-lg font-semibold text-red-800 mb-2">Prediction Error</h3>
                <p className="text-red-700 mb-2">{error}</p>
                <p className="text-sm text-red-600">
                  Please ensure the FastAPI server is running on localhost:8000 and all required fields are filled.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Results Display */}
        {results && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
              <div className="flex items-center gap-3 mb-4">
                <TrendingUp className="h-6 w-6 text-blue-600" />
                <h2 className="text-xl font-semibold text-gray-900">Prediction Results</h2>
              </div>
              <div className="w-full h-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full mb-6"></div>
            </div>
            
            {selectedModel === 'both' 
              ? renderBothModelsResult(results)
              : renderSingleModelResult(results)
            }
          </div>
        )}
      </div>
    </div>
  );
};

export default MLPredictionPage;
