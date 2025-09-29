import React, { useState, useRef, useEffect } from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '/components/ui/card';
import { Button } from '/components/ui/button';
import { Input } from '/components/ui/input';
import { Textarea } from '/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '/components/ui/select';
import { Label } from '/components/ui/label';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, ScatterChart, Scatter, AreaChart, Area, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { Upload, Send, FileSpreadsheet, Brain, TrendingUp, Database, MessageCircle, Download, AlertCircle, CheckCircle, Loader, Mic, MicOff, Settings, Volume2, Eye, BarChart3, FileText, Sparkles, Zap, Activity, Globe, Filter, Layers, Code, Share2, RefreshCw, BookOpen, Calculator } from 'lucide-react';

interface DataRow {
  [key: string]: any;
}

interface ChatMessage {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  chart?: any;
  table?: DataRow[];
  timestamp: Date;
  confidence?: number;
  suggestions?: string[];
  mode?: string;
  language?: string;
}

interface AnalysisResult {
  answer: string;
  chartType?: 'line' | 'bar' | 'pie' | 'scatter' | 'area' | 'radar' | 'combo';
  chartData?: any[];
  tableData?: DataRow[];
  insights?: string[];
  confidence?: number;
  suggestions?: string[];
  keyMetrics?: { [key: string]: any };
  executiveSummary?: string;
  technicalDetails?: string;
}

interface APIConfig {
  provider: 'claude' | 'gemini' | 'openai' | 'anthropic' | 'cohere' | 'huggingface' | 'replicate';
  apiKey?: string;
  model: string;
  temperature?: number;
  maxTokens?: number;
}

interface AnalysisMode {
  mode: 'basic' | 'advanced' | 'expert' | 'business' | 'technical' | 'statistical';
  description: string;
}

interface DataInsight {
  type: 'trend' | 'anomaly' | 'correlation' | 'summary' | 'prediction' | 'pattern';
  title: string;
  description: string;
  confidence: number;
  category: string;
}

interface ExportFormat {
  type: 'json' | 'csv' | 'pdf' | 'excel' | 'sql' | 'powerbi';
  description: string;
}

export default function AIDataAgent() {
  const [uploadedData, setUploadedData] = useState<DataRow[]>([]);
  const [dataColumns, setDataColumns] = useState<string[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [query, setQuery] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [dataPreview, setDataPreview] = useState<DataRow[]>([]);
  const [dataStats, setDataStats] = useState<any>({});
  const [isListening, setIsListening] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [autoVisualize, setAutoVisualize] = useState(true);
  
  const [apiConfig, setApiConfig] = useState<APIConfig>({
    provider: 'claude',
    model: 'openrouter/claude-sonnet-4',
    temperature: 0.7,
    maxTokens: 2000
  });
  
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>({
    mode: 'advanced',
    description: 'Comprehensive analysis with business insights'
  });
  
  const [streamResponse, setStreamResponse] = useState(false);
  const [multiLanguage, setMultiLanguage] = useState('en');
  const [customPrompts, setCustomPrompts] = useState<string[]>([]);
  const [dataVisualizationMode, setDataVisualizationMode] = useState<'auto' | 'manual' | 'interactive'>('auto');
  const [autoInsights, setAutoInsights] = useState<DataInsight[]>([]);
  const [isGeneratingInsights, setIsGeneratingInsights] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>({
    type: 'json',
    description: 'JSON format with complete analysis'
  });
  const [collaborativeMode, setCollaborativeMode] = useState(false);
  const [dataFilters, setDataFilters] = useState<{[key: string]: any}>({});
  const [chartTheme, setChartTheme] = useState<'default' | 'dark' | 'colorful' | 'minimal'>('default');
  const [realTimeAnalysis, setRealTimeAnalysis] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Analysis Modes Configuration
  const analysisModes: AnalysisMode[] = [
    { mode: 'basic', description: 'Simple insights and basic visualizations' },
    { mode: 'advanced', description: 'Comprehensive analysis with business insights' },
    { mode: 'expert', description: 'Deep statistical analysis and machine learning insights' },
    { mode: 'business', description: 'Business-focused KPIs and strategic recommendations' },
    { mode: 'technical', description: 'Technical analysis with code examples and algorithms' },
    { mode: 'statistical', description: 'Statistical tests, significance, and mathematical analysis' }
  ];

  // API Providers Configuration
  const apiProviders = {
    claude: {
      models: ['openrouter/claude-sonnet-4', 'openrouter/claude-opus-4', 'claude-3-5-sonnet-20241022'],
      requiresKey: false
    },
    openai: {
      models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
      requiresKey: true
    },
    gemini: {
      models: ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-1.0-pro'],
      requiresKey: true
    },
    anthropic: {
      models: ['claude-3-opus-20240229', 'claude-3-sonnet-20240229', 'claude-3-haiku-20240307'],
      requiresKey: true
    },
    cohere: {
      models: ['command-r-plus', 'command-r', 'command'],
      requiresKey: true
    },
    huggingface: {
      models: ['microsoft/DialoGPT-large', 'facebook/blenderbot-400M-distill', 'EleutherAI/gpt-neo-2.7B'],
      requiresKey: true
    },
    replicate: {
      models: ['meta/llama-2-70b-chat', 'mistralai/mistral-7b-instruct-v0.1', 'togethercomputer/RedPajama-INCITE-7B-Chat'],
      requiresKey: true
    }
  };

  // Language Support
  const languages = {
    en: 'English',
    es: 'Spanish',
    fr: 'French',
    de: 'German',
    it: 'Italian',
    pt: 'Portuguese',
    zh: 'Chinese',
    ja: 'Japanese',
    ko: 'Korean',
    ru: 'Russian'
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = multiLanguage === 'en' ? 'en-US' : `${multiLanguage}-${multiLanguage.toUpperCase()}`;
        
        recognitionRef.current.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          setQuery(transcript);
          setIsListening(false);
          
          // Auto-submit for certain voice commands
          if (transcript.toLowerCase().includes('analyze') || 
              transcript.toLowerCase().includes('show me') ||
              transcript.toLowerCase().includes('create chart') ||
              transcript.toLowerCase().includes('export data')) {
            setTimeout(() => handleSendMessage(), 1000);
          }
        };
        
        recognitionRef.current.onerror = () => {
          setIsListening(false);
        };
        
        recognitionRef.current.onend = () => {
          setIsListening(false);
        };
      }
      
      synthRef.current = window.speechSynthesis;
    }
    
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [multiLanguage]);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  // Real-time analysis effect
  useEffect(() => {
    if (realTimeAnalysis && uploadedData.length > 0) {
      const interval = setInterval(() => {
        generateAutoInsights();
      }, 30000); // Update insights every 30 seconds
      
      return () => clearInterval(interval);
    }
  }, [realTimeAnalysis, uploadedData]);

  const cleanColumnName = (name: string, index: number): string => {
    if (!name || name.trim() === '' || name.startsWith('Unnamed') || name.includes('__EMPTY')) {
      return `Column_${index + 1}`;
    }
    return name.toString().trim().replace(/[^a-zA-Z0-9_]/g, '_');
  };

  const cleanDataValue = (value: any): any => {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed === '' || trimmed.toLowerCase() === 'n/a' || trimmed.toLowerCase() === 'null') return null;
      if (!isNaN(Number(trimmed)) && trimmed !== '') return Number(trimmed);
      return trimmed;
    }
    return value;
  };

  const processExcelData = (rawData: any[]): { cleanData: DataRow[], columns: string[], stats: any } => {
    if (!rawData || rawData.length === 0) return { cleanData: [], columns: [], stats: {} };

    const firstRow = rawData[0];
    const originalColumns = Object.keys(firstRow);
    const cleanColumns = originalColumns.map((col, idx) => cleanColumnName(col, idx));

    let cleanData = rawData.map(row => {
      const cleanRow: DataRow = {};
      originalColumns.forEach((originalCol, idx) => {
        const cleanCol = cleanColumns[idx];
        cleanRow[cleanCol] = cleanDataValue(row[originalCol]);
      });
      return cleanRow;
    }).filter(row => Object.values(row).some(val => val !== null));

    // Apply data filters if any
    if (Object.keys(dataFilters).length > 0) {
      cleanData = cleanData.filter(row => {
        return Object.entries(dataFilters).every(([col, filterValue]) => {
          if (!filterValue) return true;
          const rowValue = row[col];
          if (typeof filterValue === 'string') {
            return rowValue?.toString().toLowerCase().includes(filterValue.toLowerCase());
          }
          return rowValue === filterValue;
        });
      });
    }

    const stats = {
      totalRows: cleanData.length,
      totalColumns: cleanColumns.length,
      completeness: {},
      dataTypes: {},
      statistics: {},
      correlations: {},
      outliers: {}
    };

    cleanColumns.forEach(col => {
      const values = cleanData.map(row => row[col]).filter(val => val !== null);
      stats.completeness[col] = Math.round((values.length / cleanData.length) * 100);
      
      const numericValues = values.filter(val => typeof val === 'number');
      const stringValues = values.filter(val => typeof val === 'string');
      
      if (numericValues.length > stringValues.length) {
        stats.dataTypes[col] = 'numeric';
        const sum = numericValues.reduce((a, b) => a + b, 0);
        const avg = sum / numericValues.length;
        const sortedValues = numericValues.sort((a, b) => a - b);
        const median = sortedValues[Math.floor(numericValues.length / 2)];
        const q1 = sortedValues[Math.floor(numericValues.length * 0.25)];
        const q3 = sortedValues[Math.floor(numericValues.length * 0.75)];
        const iqr = q3 - q1;
        
        // Calculate outliers
        const outlierThreshold = 1.5 * iqr;
        const outliers = numericValues.filter(val => val < (q1 - outlierThreshold) || val > (q3 + outlierThreshold));
        
        stats.statistics[col] = {
          mean: Math.round(avg * 100) / 100,
          min: Math.min(...numericValues),
          max: Math.max(...numericValues),
          median,
          q1,
          q3,
          iqr,
          standardDeviation: Math.sqrt(numericValues.reduce((sq, val) => sq + Math.pow(val - avg, 2), 0) / (numericValues.length - 1)),
          variance: numericValues.reduce((sq, val) => sq + Math.pow(val - avg, 2), 0) / (numericValues.length - 1),
          skewness: calculateSkewness(numericValues, avg),
          kurtosis: calculateKurtosis(numericValues, avg)
        };
        
        stats.outliers[col] = outliers.length;
      } else {
        stats.dataTypes[col] = 'text';
        const uniqueValues = Array.from(new Set(stringValues));
        const valueCounts = stringValues.reduce((counts, val) => {
          counts[val] = (counts[val] || 0) + 1;
          return counts;
        }, {} as {[key: string]: number});
        
        stats.statistics[col] = {
          uniqueValues: uniqueValues.length,
          mostCommon: Object.entries(valueCounts).sort(([,a], [,b]) => b - a)[0]?.[0],
          diversity: uniqueValues.length / stringValues.length,
          entropy: calculateEntropy(Object.values(valueCounts))
        };
      }
    });

    // Calculate correlations between numeric columns
    const numericCols = cleanColumns.filter(col => stats.dataTypes[col] === 'numeric');
    numericCols.forEach((col1, i) => {
      numericCols.forEach((col2, j) => {
        if (i < j) {
          const values1 = cleanData.map(row => Number(row[col1]) || 0);
          const values2 = cleanData.map(row => Number(row[col2]) || 0);
          stats.correlations[`${col1}_${col2}`] = calculateCorrelation(values1, values2);
        }
      });
    });

    return { cleanData, columns: cleanColumns, stats };
  };

  const calculateSkewness = (values: number[], mean: number): number => {
    const n = values.length;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / n;
    const stdDev = Math.sqrt(variance);
    const skew = values.reduce((sum, val) => sum + Math.pow((val - mean) / stdDev, 3), 0) / n;
    return skew;
  };

  const calculateKurtosis = (values: number[], mean: number): number => {
    const n = values.length;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / n;
    const stdDev = Math.sqrt(variance);
    const kurt = values.reduce((sum, val) => sum + Math.pow((val - mean) / stdDev, 4), 0) / n - 3;
    return kurt;
  };

  const calculateEntropy = (counts: number[]): number => {
    const total = counts.reduce((sum, count) => sum + count, 0);
    return -counts.reduce((entropy, count) => {
      const p = count / total;
      return entropy + (p > 0 ? p * Math.log2(p) : 0);
    }, 0);
  };

  const calculateCorrelation = (x: number[], y: number[]): number => {
    const n = x.length;
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
    const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);
    const sumYY = y.reduce((sum, yi) => sum + yi * yi, 0);
    
    const numerator = n * sumXY - sumX * sumY;
    const denominator = Math.sqrt((n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY));
    
    return denominator === 0 ? 0 : numerator / denominator;
  };

  const startListening = () => {
    if (typeof window !== 'undefined' && recognitionRef.current && !isListening) {
      setIsListening(true);
      try {
        recognitionRef.current.start();
      } catch (error) {
        console.error('Speech recognition error:', error);
        setIsListening(false);
      }
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const speakText = (text: string) => {
    if (typeof window !== 'undefined' && speechEnabled && synthRef.current) {
      synthRef.current.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 0.8;
      utterance.lang = multiLanguage === 'en' ? 'en-US' : `${multiLanguage}-${multiLanguage.toUpperCase()}`;
      synthRef.current.speak(utterance);
    }
  };

  const analyzeWithAPI = async (systemPrompt: string, userPrompt: string): Promise<string> => {
    const requestBody: any = {
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: apiConfig.temperature || 0.7,
      max_tokens: apiConfig.maxTokens || 2000
    };

    try {
      switch (apiConfig.provider) {
        case 'openai':
          const openaiKey = apiConfig.apiKey || process.env.NEXT_PUBLIC_OPENAI_API_KEY;
          if (!openaiKey) throw new Error('OpenAI API key required - add NEXT_PUBLIC_OPENAI_API_KEY to environment variables');
          const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${openaiKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              model: apiConfig.model,
              ...requestBody
            })
          });
          const openaiResult = await openaiResponse.json();
          if (openaiResult.error) throw new Error(openaiResult.error.message);
          return openaiResult.choices[0].message.content;

        case 'anthropic':
          const anthropicKey = apiConfig.apiKey || process.env.NEXT_PUBLIC_ANTHROPIC_API_KEY;
          if (!anthropicKey) throw new Error('Anthropic API key required - add NEXT_PUBLIC_ANTHROPIC_API_KEY to environment variables');
          const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
              'x-api-key': anthropicKey,
              'Content-Type': 'application/json',
              'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
              model: apiConfig.model,
              max_tokens: apiConfig.maxTokens || 2000,
              messages: requestBody.messages
            })
          });
          const anthropicResult = await anthropicResponse.json();
          if (anthropicResult.error) throw new Error(anthropicResult.error.message);
          return anthropicResult.content[0].text;

        case 'cohere':
          if (!apiConfig.apiKey) throw new Error('Cohere API key required');
          const cohereResponse = await fetch('https://api.cohere.ai/v1/chat', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${apiConfig.apiKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              model: apiConfig.model,
              message: userPrompt,
              preamble: systemPrompt,
              temperature: apiConfig.temperature
            })
          });
          const cohereResult = await cohereResponse.json();
          if (cohereResult.error) throw new Error(cohereResult.error.message);
          return cohereResult.text;

        case 'huggingface':
          if (!apiConfig.apiKey) throw new Error('HuggingFace API key required');
          const hfResponse = await fetch(`https://api-inference.huggingface.co/models/${apiConfig.model}`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${apiConfig.apiKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              inputs: `${systemPrompt}\n\nHuman: ${userPrompt}\n\nAssistant:`,
              parameters: {
                temperature: apiConfig.temperature,
                max_new_tokens: apiConfig.maxTokens
              }
            })
          });
          const hfResult = await hfResponse.json();
          if (hfResult.error) throw new Error(hfResult.error);
          return hfResult[0].generated_text.split('Assistant:')[1]?.trim() || hfResult[0].generated_text;

        case 'replicate':
          if (!apiConfig.apiKey) throw new Error('Replicate API key required');
          const replicateResponse = await fetch('https://api.replicate.com/v1/predictions', {
            method: 'POST',
            headers: {
              'Authorization': `Token ${apiConfig.apiKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              version: apiConfig.model,
              input: {
                prompt: `${systemPrompt}\n\nHuman: ${userPrompt}\n\nAssistant:`,
                temperature: apiConfig.temperature,
                max_length: apiConfig.maxTokens
              }
            })
          });
          const replicateResult = await replicateResponse.json();
          if (replicateResult.error) throw new Error(replicateResult.error);
          
          // Poll for completion
          let prediction = replicateResult;
          while (prediction.status === 'starting' || prediction.status === 'processing') {
            await new Promise(resolve => setTimeout(resolve, 1000));
            const statusResponse = await fetch(prediction.urls.get, {
              headers: { 'Authorization': `Token ${apiConfig.apiKey}` }
            });
            prediction = await statusResponse.json();
          }
          
          return prediction.output?.join('') || prediction.output;

        case 'gemini':
          const geminiKey = apiConfig.apiKey || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
          if (!geminiKey) throw new Error('Gemini API key required - add NEXT_PUBLIC_GEMINI_API_KEY to environment variables');
          const geminiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${apiConfig.model}:generateContent?key=${geminiKey}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              contents: [{
                parts: [{
                  text: `${systemPrompt}\n\n${userPrompt}`
                }]
              }],
              generationConfig: {
                temperature: apiConfig.temperature,
                maxOutputTokens: apiConfig.maxTokens
              }
            })
          });
          const geminiResult = await geminiResponse.json();
          if (geminiResult.error) throw new Error(geminiResult.error.message);
          return geminiResult.candidates[0].content.parts[0].text;

        default: // Claude (default)
          const claudeResponse = await fetch('https://oi-server.onrender.com/chat/completions', {
            method: 'POST',
            headers: {
              'customerId': 'cus_T7bynU1y6Ifku5',
              'Content-Type': 'application/json',
              'Authorization': 'Bearer xxx'
            },
            body: JSON.stringify({
              model: apiConfig.model,
              messages: requestBody.messages,
              temperature: apiConfig.temperature,
              max_tokens: apiConfig.maxTokens,
              timeout: 300000
            })
          });
          const claudeResult = await claudeResponse.json();
          if (claudeResult.error) throw new Error(claudeResult.error.message);
          return claudeResult.choices[0].message.content;
      }
    } catch (error) {
      console.error(`API Error (${apiConfig.provider}):`, error);
      throw error;
    }
  };

  const generateAutoInsights = async () => {
    setIsGeneratingInsights(true);
    try {
      const systemPrompt = `You are an expert data analyst. Generate comprehensive insights from this dataset based on the analysis mode: ${analysisMode.mode}. 

Analysis Mode: ${analysisMode.description}

Return a JSON array of insights with this structure:
{
  "type": "trend|anomaly|correlation|summary|prediction|pattern",
  "title": "Insight title",
  "description": "Detailed description",
  "confidence": 0.0-1.0,
  "category": "business|technical|statistical|predictive"
}

Focus on actionable insights relevant to the ${analysisMode.mode} analysis mode.`;
      
      const dataContext = `Dataset Statistics:
- Rows: ${dataStats.totalRows}
- Columns: ${dataStats.totalColumns}
- Data Types: ${JSON.stringify(dataStats.dataTypes)}
- Completeness: ${JSON.stringify(dataStats.completeness)}
- Statistics: ${JSON.stringify(dataStats.statistics)}
- Correlations: ${JSON.stringify(dataStats.correlations)}
- Outliers: ${JSON.stringify(dataStats.outliers)}

Sample Data: ${JSON.stringify(uploadedData.slice(0, 10))}`;
      
      const response = await analyzeWithAPI(systemPrompt, dataContext);
      
      try {
        const insights = JSON.parse(response);
        if (Array.isArray(insights)) {
          setAutoInsights(insights);
        } else {
          throw new Error('Invalid insights format');
        }
      } catch {
        // Fallback insights based on actual data analysis
        const generatedInsights: DataInsight[] = [];
        
        // Data quality insight
        const avgCompleteness = Object.values(dataStats.completeness).reduce((a: any, b: any) => a + b, 0) / dataStats.totalColumns;
        generatedInsights.push({
          type: 'summary',
          title: 'Data Quality Assessment',
          description: `Dataset has ${avgCompleteness.toFixed(1)}% average completeness across ${dataStats.totalColumns} columns with ${dataStats.totalRows} records.`,
          confidence: 0.95,
          category: 'technical'
        });

        // Correlation insights
        const strongCorrelations = Object.entries(dataStats.correlations).filter(([, corr]) => Math.abs(corr as number) > 0.7);
        if (strongCorrelations.length > 0) {
          generatedInsights.push({
            type: 'correlation',
            title: 'Strong Variable Relationships',
            description: `Found ${strongCorrelations.length} strong correlations between variables, indicating potential predictive relationships.`,
            confidence: 0.85,
            category: 'statistical'
          });
        }

        // Outlier detection
        const totalOutliers = Object.values(dataStats.outliers).reduce((a: any, b: any) => a + b, 0);
        if (totalOutliers > 0) {
          generatedInsights.push({
            type: 'anomaly',
            title: 'Data Anomalies Detected',
            description: `Identified ${totalOutliers} outliers across numeric columns that may require investigation or special handling.`,
            confidence: 0.8,
            category: 'technical'
          });
        }

        // Business insight based on data diversity
        const numericColumns = Object.entries(dataStats.dataTypes).filter(([, type]) => type === 'numeric').length;
        const textColumns = dataStats.totalColumns - numericColumns;
        
        if (numericColumns > textColumns) {
          generatedInsights.push({
            type: 'pattern',
            title: 'Quantitative Data Focus',
            description: `Dataset is primarily quantitative (${numericColumns} numeric vs ${textColumns} categorical columns), suitable for statistical modeling and trend analysis.`,
            confidence: 0.9,
            category: 'business'
          });
        }

        setAutoInsights(generatedInsights);
      }
    } catch (error) {
      console.error('Error generating insights:', error);
      setAutoInsights([
        {
          type: 'summary',
          title: 'Analysis Ready',
          description: 'Dataset processed and ready for analysis. Try asking specific questions about your data.',
          confidence: 0.7,
          category: 'business'
        }
      ]);
    } finally {
      setIsGeneratingInsights(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.match(/\.(xlsx|xls|csv)$/)) {
      alert('Please upload an Excel file (.xlsx, .xls) or CSV file');
      return;
    }

    setIsProcessing(true);
    setFileName(file.name);

    try {
      if (typeof window !== 'undefined') {
        const XLSX = (window as any).XLSX;
        if (!XLSX) {
          const script = document.createElement('script');
          script.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
          script.onload = () => processFile(file);
          script.onerror = () => {
            alert('Failed to load Excel processing library. Please try again.');
            setIsProcessing(false);
          };
          document.head.appendChild(script);
        } else {
          processFile(file);
        }
      }
    } catch (error) {
      console.error('Error processing file:', error);
      alert('Error processing file. Please try again.');
      setIsProcessing(false);
    }
  };

  const processFile = async (file: File) => {
    try {
      const XLSX = (window as any).XLSX;
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      
      let sheetData: any[] = [];
      const sheetNames = workbook.SheetNames;
      
      for (const sheetName of sheetNames) {
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
        if (jsonData.length > 0) {
          sheetData = jsonData;
          break;
        }
      }

      if (sheetData.length === 0) {
        throw new Error('No data found in Excel file');
      }

      const { cleanData, columns, stats } = processExcelData(sheetData);
      
      setUploadedData(cleanData);
      setDataColumns(columns);
      setDataPreview(cleanData.slice(0, 5));
      setDataStats(stats);
      
      const welcomeMessage: ChatMessage = {
        id: Date.now().toString(),
        type: 'assistant',
        content: `🎉 Successfully processed ${fileName}!

📊 **Dataset Overview:**
- Total Records: ${stats.totalRows.toLocaleString()}
- Columns: ${stats.totalColumns}
- Data Quality: ${Math.round(Object.values(stats.completeness).reduce((a: any, b: any) => a + b, 0) / stats.totalColumns)}% complete
- Analysis Mode: ${analysisMode.mode.toUpperCase()}
- AI Provider: ${apiConfig.provider.toUpperCase()}

🎤 **Voice Commands Available:**
- "Show me trends"
- "Analyze correlations"  
- "Create visualization"
- "Generate business insights"
- "Export analysis"

🚀 **Advanced Features:**
- Multi-language support (${languages[multiLanguage as keyof typeof languages]})
- Real-time insights${realTimeAnalysis ? ' (ACTIVE)' : ''}
- Statistical analysis with outlier detection
- Collaborative sharing${collaborativeMode ? ' (ENABLED)' : ''}

Ready to analyze your data with AI! Ask me anything about your dataset.`,
        timestamp: new Date(),
        confidence: 0.95,
        mode: analysisMode.mode,
        language: multiLanguage
      };
      
      setMessages([welcomeMessage]);
      
      const speechText = `Data uploaded successfully! ${stats.totalRows.toLocaleString()} rows and ${stats.totalColumns} columns processed. Analysis mode is set to ${analysisMode.mode}. You can now ask questions or use voice commands.`;
      speakText(speechText);
      
      if (autoVisualize) {
        setTimeout(() => generateAutoInsights(), 2000);
      }
    } catch (error) {
      console.error('Error processing file:', error);
      alert(`Error processing Excel file: ${(error as Error).message}. Please check the file format and try again.`);
    } finally {
      setIsProcessing(false);
    }
  };

  const getSystemPrompt = (): string => {
    const basePrompt = `You are an expert data analyst with expertise in business intelligence and statistical analysis.`;
    
    const modePrompts = {
      basic: `${basePrompt} Provide simple, easy-to-understand insights and basic visualizations. Focus on clear explanations suitable for general audiences.`,
      advanced: `${basePrompt} Provide comprehensive analysis with business insights, statistical significance, and actionable recommendations.`,
      expert: `${basePrompt} Conduct deep statistical analysis with machine learning insights, advanced statistical tests, and sophisticated modeling approaches.`,
      business: `${basePrompt} Focus on business KPIs, strategic recommendations, ROI analysis, and executive-level insights. Emphasize actionable business intelligence.`,
      technical: `${basePrompt} Provide technical analysis with code examples, algorithm explanations, data engineering insights, and implementation details.`,
      statistical: `${basePrompt} Perform rigorous statistical analysis including hypothesis testing, confidence intervals, significance tests, and mathematical proofs.`
    };

    const languageInstruction = multiLanguage !== 'en' ? `Respond in ${languages[multiLanguage as keyof typeof languages]} language.` : '';
    
    return `${modePrompts[analysisMode.mode]} ${languageInstruction}

Dataset Information:
- Columns: ${dataColumns.join(', ')}
- Row count: ${uploadedData.length.toLocaleString()}
- Data types: ${JSON.stringify(dataStats.dataTypes)}
- Data completeness: ${JSON.stringify(dataStats.completeness)}
- Statistical measures: ${JSON.stringify(dataStats.statistics)}
- Correlations: ${JSON.stringify(dataStats.correlations)}
- Outliers detected: ${JSON.stringify(dataStats.outliers)}

Analysis Mode: ${analysisMode.description}

Sample data (first 3 rows):
${JSON.stringify(dataPreview.slice(0, 3), null, 2)}

Instructions:
1. Analyze the user's query in the context of the ${analysisMode.mode} analysis mode
2. Provide insights appropriate to the analysis level
3. Suggest relevant visualizations
4. Format response as JSON with these fields:
   - answer: Detailed analysis matching the mode requirements
   - chartType: "line"|"bar"|"pie"|"scatter"|"area"|"radar"|"combo"|null
   - insights: Array of key findings relevant to the mode
   - confidence: Confidence score (0-1)
   - suggestions: Array of follow-up questions
   - keyMetrics: Important metrics and KPIs
   - executiveSummary: Brief executive summary (for business/advanced modes)
   - technicalDetails: Technical implementation details (for technical/expert modes)

Focus on providing valuable insights that match the ${analysisMode.mode} analysis requirements.`;
  };

  const analyzeQuery = async (userQuery: string): Promise<AnalysisResult> => {
    const systemPrompt = getSystemPrompt();
    const dataSubset = uploadedData.slice(0, Math.min(200, uploadedData.length)); // Limit data for API efficiency

    try {
      const analysis = await analyzeWithAPI(systemPrompt, `Dataset: ${JSON.stringify(dataSubset)}\n\nUser Query: ${userQuery}`);

      let parsedAnalysis: any;
      try {
        parsedAnalysis = JSON.parse(analysis);
      } catch {
        // Fallback parsing for non-JSON responses
        parsedAnalysis = {
          answer: analysis,
          insights: [`Analysis completed in ${analysisMode.mode} mode`],
          confidence: 0.8,
          suggestions: ['Ask for more specific insights', 'Request a different visualization', 'Try a different analysis mode']
        };
      }

      const analysisResult: AnalysisResult = {
        answer: parsedAnalysis.answer || analysis,
        insights: parsedAnalysis.insights || [],
        confidence: parsedAnalysis.confidence || 0.8,
        suggestions: parsedAnalysis.suggestions || [],
        keyMetrics: parsedAnalysis.keyMetrics || {},
        executiveSummary: parsedAnalysis.executiveSummary,
        technicalDetails: parsedAnalysis.technicalDetails,
        chartType: parsedAnalysis.chartType || null,
        chartData: generateChartData(parsedAnalysis.chartType, userQuery),
        tableData: generateRelevantTable(userQuery)
      };

      return analysisResult;
    } catch (error) {
      console.error('Analysis error:', error);
      return {
        answer: `I encountered an error while analyzing your query with the ${apiConfig.provider} API: ${(error as Error).message}\n\nPlease check your API configuration or try a different provider. For ${apiConfig.provider}, ensure you have provided a valid API key in the settings.`,
        insights: ['API Error - Check configuration'],
        confidence: 0.3,
        suggestions: ['Check API settings', 'Try a different AI provider', 'Verify API key']
      };
    }
  };

  const generateChartData = (chartType: string | null, query: string): any[] => {
    if (!chartType || uploadedData.length === 0) return [];

    const numericColumns = dataColumns.filter(col => dataStats.dataTypes[col] === 'numeric');
    const textColumns = dataColumns.filter(col => dataStats.dataTypes[col] === 'text');

    if (numericColumns.length === 0) return [];

    switch (chartType) {
      case 'bar':
        if (textColumns.length > 0 && numericColumns.length > 0) {
          const groupCol = textColumns[0];
          const valueCol = numericColumns[0];
          const grouped = uploadedData.reduce((acc, row) => {
            const key = row[groupCol] || 'Unknown';
            if (!acc[key]) acc[key] = 0;
            acc[key] += Number(row[valueCol]) || 0;
            return acc;
          }, {} as Record<string, number>);
          
          return Object.entries(grouped).slice(0, 15).map(([name, value]) => ({ name, value }));
        }
        break;
      
      case 'line':
      case 'area':
        if (numericColumns.length >= 1) {
          return uploadedData.slice(0, 50).map((row, index) => {
            const dataPoint: any = { index: index + 1 };
            numericColumns.slice(0, 3).forEach(col => {
              dataPoint[col] = Number(row[col]) || 0;
            });
            return dataPoint;
          });
        }
        break;
      
      case 'pie':
        if (textColumns.length > 0) {
          const groupCol = textColumns[0];
          const counts = uploadedData.reduce((acc, row) => {
            const key = row[groupCol] || 'Unknown';
            acc[key] = (acc[key] || 0) + 1;
            return acc;
          }, {} as Record<string, number>);
          
          return Object.entries(counts).slice(0, 10).map(([name, value]) => ({ name, value }));
        }
        break;
      
      case 'scatter':
        if (numericColumns.length >= 2) {
          return uploadedData.slice(0, 200).map(row => ({
            x: Number(row[numericColumns[0]]) || 0,
            y: Number(row[numericColumns[1]]) || 0,
            z: numericColumns.length > 2 ? Number(row[numericColumns[2]]) || 0 : undefined
          }));
        }
        break;

      case 'radar':
        if (numericColumns.length >= 3) {
          const avgData: any = { category: 'Average' };
          numericColumns.slice(0, 6).forEach(col => {
            const values = uploadedData.map(row => Number(row[col]) || 0);
            avgData[col] = values.reduce((a, b) => a + b, 0) / values.length;
          });
          return [avgData];
        }
        break;

      case 'combo':
        if (numericColumns.length >= 2) {
          return uploadedData.slice(0, 30).map((row, index) => ({
            index: index + 1,
            primary: Number(row[numericColumns[0]]) || 0,
            secondary: Number(row[numericColumns[1]]) || 0,
            category: textColumns.length > 0 ? row[textColumns[0]] : `Item ${index + 1}`
          }));
        }
        break;
    }

    return [];
  };

  const generateRelevantTable = (query: string): DataRow[] => {
    if (query.toLowerCase().includes('summary') || query.toLowerCase().includes('overview')) {
      const summary = dataColumns.map(col => {
        const values = uploadedData.map(row => row[col]).filter(val => val !== null);
        const stats = dataStats.statistics[col];
        
        return {
          Column: col,
          Type: dataStats.dataTypes[col],
          'Non-null Count': values.length,
          'Completeness %': dataStats.completeness[col],
          'Outliers': dataStats.outliers[col] || 0,
          ...stats
        };
      });
      return summary;
    }
    
    if (query.toLowerCase().includes('correlation')) {
      return Object.entries(dataStats.correlations).map(([pair, correlation]) => ({
        'Variable Pair': pair.replace('_', ' ↔ '),
        'Correlation': Number(correlation).toFixed(4),
        'Strength': Math.abs(Number(correlation)) > 0.8 ? 'Strong' : Math.abs(Number(correlation)) > 0.5 ? 'Moderate' : 'Weak',
        'Direction': Number(correlation) > 0 ? 'Positive' : 'Negative'
      }));
    }
    
    return uploadedData.slice(0, 20);
  };

  const handleSendMessage = async () => {
    if (!query.trim() || uploadedData.length === 0) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: query,
      timestamp: new Date(),
      mode: analysisMode.mode,
      language: multiLanguage
    };

    setMessages(prev => [...prev, userMessage]);
    const currentQuery = query;
    setQuery('');
    setIsAnalyzing(true);

    try {
      const analysis = await analyzeQuery(currentQuery);
      
      let responseContent = analysis.answer;
      
      if (analysis.executiveSummary && (analysisMode.mode === 'business' || analysisMode.mode === 'advanced')) {
        responseContent = `📋 **Executive Summary:**\n${analysis.executiveSummary}\n\n📊 **Detailed Analysis:**\n${analysis.answer}`;
      }
      
      if (analysis.technicalDetails && (analysisMode.mode === 'technical' || analysisMode.mode === 'expert')) {
        responseContent += `\n\n⚙️ **Technical Details:**\n${analysis.technicalDetails}`;
      }
      
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: responseContent,
        chart: analysis.chartData && analysis.chartData.length > 0 ? {
          type: analysis.chartType,
          data: analysis.chartData
        } : null,
        table: analysis.tableData,
        timestamp: new Date(),
        confidence: analysis.confidence,
        suggestions: analysis.suggestions,
        mode: analysisMode.mode,
        language: multiLanguage
      };

      setMessages(prev => [...prev, assistantMessage]);
      
      if (speechEnabled) {
        const summaryText = analysis.executiveSummary || analysis.answer.substring(0, 200) + "...";
        speakText(summaryText);
      }
    } catch (error) {
      console.error('Error analyzing query:', error);
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: `I apologize, but I encountered an error while analyzing your query using ${apiConfig.provider}: ${(error as Error).message}\n\nPlease check your API configuration or try a different provider.`,
        timestamp: new Date(),
        mode: analysisMode.mode,
        language: multiLanguage
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const exportData = () => {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    
    const dataToExport = {
      metadata: {
        fileName,
        exportDate: new Date().toISOString(),
        analysisMode: analysisMode.mode,
        apiProvider: apiConfig.provider,
        language: multiLanguage,
        totalRecords: uploadedData.length,
        columns: dataColumns.length
      },
      dataset: {
        stats: dataStats,
        preview: dataPreview,
        fullData: exportFormat.type === 'json' ? uploadedData : uploadedData.slice(0, 1000)
      },
      analysis: {
        conversations: messages,
        insights: autoInsights,
        correlations: dataStats.correlations,
        outliers: dataStats.outliers
      },
      configuration: {
        apiConfig: { ...apiConfig, apiKey: apiConfig.apiKey ? '[HIDDEN]' : undefined },
        analysisMode,
        settings: {
          speechEnabled,
          autoVisualize,
          multiLanguage,
          dataVisualizationMode,
          collaborativeMode,
          realTimeAnalysis
        }
      }
    };

    let blob: Blob;
    let filename: string;
    
    switch (exportFormat.type) {
      case 'csv':
        const csvContent = [
          dataColumns.join(','),
          ...uploadedData.slice(0, 5000).map(row => 
            dataColumns.map(col => 
              typeof row[col] === 'string' && row[col].includes(',') 
                ? `"${row[col]}"` 
                : row[col] || ''
            ).join(',')
          )
        ].join('\n');
        blob = new Blob([csvContent], { type: 'text/csv' });
        filename = `analysis-${fileName.replace(/\.[^/.]+$/, '')}-${timestamp}.csv`;
        break;
      
      case 'sql':
        const tableName = fileName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9]/g, '_');
        const sqlContent = [
          `-- Data Analysis Export for ${fileName}`,
          `-- Generated on ${new Date().toISOString()}`,
          `-- Analysis Mode: ${analysisMode.mode}`,
          '',
          `CREATE TABLE ${tableName} (`,
          dataColumns.map(col => `  ${col} ${dataStats.dataTypes[col] === 'numeric' ? 'DECIMAL(18,2)' : 'VARCHAR(255)'}`).join(',\n'),
          ');',
          '',
          ...uploadedData.slice(0, 1000).map(row => 
            `INSERT INTO ${tableName} VALUES (${dataColumns.map(col => 
              dataStats.dataTypes[col] === 'numeric' 
                ? (row[col] || 'NULL')
                : `'${(row[col] || '').toString().replace(/'/g, "''")}'`
            ).join(', ')});`
          )
        ].join('\n');
        blob = new Blob([sqlContent], { type: 'text/sql' });
        filename = `analysis-${fileName.replace(/\.[^/.]+$/, '')}-${timestamp}.sql`;
        break;
      
      default: // JSON
        blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
        filename = `analysis-${fileName.replace(/\.[^/.]+$/, '')}-${timestamp}.json`;
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    speakText(`Analysis exported as ${exportFormat.type.toUpperCase()} file`);
  };

  const getChartColors = () => {
    const themes = {
      default: ['#8884d8', '#82ca9d', '#ffc658', '#ff7c7c', '#8dd1e1', '#ffb347', '#87ceeb'],
      dark: ['#bb86fc', '#03dac6', '#cf6679', '#ff9800', '#4caf50', '#2196f3', '#e91e63'],
      colorful: ['#e74c3c', '#3498db', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c', '#e67e22'],
      minimal: ['#34495e', '#7f8c8d', '#95a5a6', '#bdc3c7', '#ecf0f1', '#d5dbdb', '#85929e']
    };
    return themes[chartTheme];
  };

  const renderChart = (chart: any) => {
    if (!chart || !chart.data || chart.data.length === 0) return null;

    const colors = getChartColors();

    switch (chart.type) {
      case 'line':
        return (
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey="index" />
              <YAxis />
              <Tooltip contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', border: '1px solid #ccc' }} />
              <Legend />
              {Object.keys(chart.data[0]).filter(key => key !== 'index').map((key, index) => (
                <Line 
                  key={key} 
                  type="monotone" 
                  dataKey={key} 
                  stroke={colors[index % colors.length]} 
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        );
      
      case 'area':
        return (
          <ResponsiveContainer width="100%" height={350}>
            <AreaChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey="index" />
              <YAxis />
              <Tooltip />
              <Legend />
              {Object.keys(chart.data[0]).filter(key => key !== 'index').map((key, index) => (
                <Area 
                  key={key} 
                  type="monotone" 
                  dataKey={key} 
                  stackId="1"
                  stroke={colors[index % colors.length]} 
                  fill={colors[index % colors.length]}
                  fillOpacity={0.6}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        );
      
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill={colors[0]} />
            </BarChart>
          </ResponsiveContainer>
        );
      
      case 'pie':
        return (
          <ResponsiveContainer width="100%" height={350}>
            <PieChart>
              <Pie
                data={chart.data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {chart.data.map((entry: any, index: number) => (
                  <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        );
      
      case 'scatter':
        return (
          <ResponsiveContainer width="100%" height={350}>
            <ScatterChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis type="number" dataKey="x" />
              <YAxis type="number" dataKey="y" />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} />
              <Scatter dataKey="y" fill={colors[0]} />
            </ScatterChart>
          </ResponsiveContainer>
        );

      case 'radar':
        return (
          <ResponsiveContainer width="100%" height={350}>
            <RadarChart data={chart.data}>
              <PolarGrid />
              <PolarAngleAxis dataKey="category" />
              <PolarRadiusAxis />
              <Radar name="Values" dataKey="value" stroke={colors[0]} fill={colors[0]} fillOpacity={0.6} />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        );
      
      default:
        return null;
    }
  };

  const renderTable = (data: DataRow[]) => {
    if (!data || data.length === 0) return null;

    const columns = Object.keys(data[0]).slice(0, 10); // Limit columns for display
    
    return (
      <div className="overflow-x-auto max-h-96">
        <table className="min-w-full bg-background border border-border rounded-lg">
          <thead className="bg-muted sticky top-0">
            <tr>
              {columns.map((col, index) => (
                <th key={index} className="px-4 py-3 text-left text-foreground font-medium border-b border-border">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.slice(0, 25).map((row, rowIndex) => (
              <tr key={rowIndex} className={rowIndex % 2 === 0 ? 'bg-background' : 'bg-muted/30'}>
                {columns.map((col, colIndex) => (
                  <td key={colIndex} className="px-4 py-2 text-foreground border-b border-border text-sm">
                    {row[col] !== null && row[col] !== undefined ? 
                      (typeof row[col] === 'number' ? 
                        Number(row[col]).toLocaleString() : 
                        row[col].toString().substring(0, 100)
                      ) : '-'
                    }
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {data.length > 25 && (
          <div className="text-center text-sm text-muted-foreground py-2">
            Showing 25 of {data.length} rows
          </div>
        )}
      </div>
    );
  };

  const addCustomPrompt = () => {
    const prompt = window.prompt('Enter a custom analysis prompt:');
    if (prompt && prompt.trim()) {
      setCustomPrompts([...customPrompts, prompt.trim()]);
    }
  };

  const shareAnalysis = async () => {
    if (navigator.share && collaborativeMode) {
      try {
        await navigator.share({
          title: `Data Analysis - ${fileName}`,
          text: `Analysis results for ${fileName} using ${analysisMode.mode} mode`,
          url: window.location.href
        });
      } catch (error) {
        console.log('Sharing not available, copying to clipboard');
        const shareData = {
          fileName,
          analysisMode: analysisMode.mode,
          insights: autoInsights.slice(0, 5),
          timestamp: new Date().toISOString()
        };
        await navigator.clipboard.writeText(JSON.stringify(shareData, null, 2));
        alert('Analysis summary copied to clipboard!');
      }
    } else {
      const shareData = {
        fileName,
        analysisMode: analysisMode.mode,
        insights: autoInsights.slice(0, 5),
        timestamp: new Date().toISOString()
      };
      await navigator.clipboard.writeText(JSON.stringify(shareData, null, 2));
      alert('Analysis summary copied to clipboard!');
    }
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Brain className="w-8 h-8 text-primary" />
            <h1 className="text-4xl font-bold text-foreground">Ultimate AI Data Agent</h1>
            <Sparkles className="w-6 h-6 text-yellow-500" />
          </div>
          <p className="text-xl text-muted-foreground mb-4">
            Advanced multi-AI platform with voice commands, statistical analysis, and real-time insights
          </p>
          <div className="flex flex-wrap justify-center gap-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Globe className="w-4 h-4" />
              {languages[multiLanguage as keyof typeof languages]}
            </span>
            <span className="flex items-center gap-1">
              <Brain className="w-4 h-4" />
              {apiConfig.provider.toUpperCase()}
            </span>
            <span className="flex items-center gap-1">
              <Activity className="w-4 h-4" />
              {analysisMode.mode.toUpperCase()}
            </span>
            {realTimeAnalysis && (
              <span className="flex items-center gap-1 text-green-600">
                <RefreshCw className="w-4 h-4" />
                LIVE
              </span>
            )}
          </div>
          
          <div className="flex flex-wrap justify-center gap-3 mt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSettings(!showSettings)}
            >
              <Settings className="w-4 h-4 mr-2" />
              Advanced Settings
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={exportData}
              disabled={uploadedData.length === 0}
            >
              <Download className="w-4 h-4 mr-2" />
              Export Analysis
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={shareAnalysis}
              disabled={uploadedData.length === 0}
            >
              <Share2 className="w-4 h-4 mr-2" />
              Share Results
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={addCustomPrompt}
            >
              <Code className="w-4 h-4 mr-2" />
              Custom Prompt
            </Button>
          </div>
        </div>

        {showSettings && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Advanced Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="space-y-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Brain className="w-4 h-4" />
                    AI Provider Settings
                  </h3>
                  
                  <div>
                    <Label>AI Provider</Label>
                    <Select value={apiConfig.provider} onValueChange={(value: any) => setApiConfig({...apiConfig, provider: value})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="claude">Claude (No Key Required)</SelectItem>
                        <SelectItem value="openai">OpenAI GPT</SelectItem>
                        <SelectItem value="gemini">Google Gemini</SelectItem>
                        <SelectItem value="anthropic">Anthropic Claude</SelectItem>
                        <SelectItem value="cohere">Cohere Command</SelectItem>
                        <SelectItem value="huggingface">HuggingFace</SelectItem>
                        <SelectItem value="replicate">Replicate</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {apiProviders[apiConfig.provider].requiresKey && (
                    <div>
                      <Label>API Key</Label>
                      <Input
                        type="password"
                        placeholder={`Enter your ${apiConfig.provider} API key`}
                        value={apiConfig.apiKey || ''}
                        onChange={(e) => setApiConfig({...apiConfig, apiKey: e.target.value})}
                      />
                    </div>
                  )}
                  
                  <div>
                    <Label>Model</Label>
                    <Select value={apiConfig.model} onValueChange={(value) => setApiConfig({...apiConfig, model: value})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {apiProviders[apiConfig.provider].models.map(model => (
                          <SelectItem key={model} value={model}>{model}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Temperature: {apiConfig.temperature}</Label>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value={apiConfig.temperature || 0.7}
                      onChange={(e) => setApiConfig({...apiConfig, temperature: parseFloat(e.target.value)})}
                      className="w-full"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Calculator className="w-4 h-4" />
                    Analysis Settings
                  </h3>
                  
                  <div>
                    <Label>Analysis Mode</Label>
                    <Select value={analysisMode.mode} onValueChange={(value: any) => {
                      const mode = analysisModes.find(m => m.mode === value);
                      if (mode) setAnalysisMode(mode);
                    }}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {analysisModes.map(mode => (
                          <SelectItem key={mode.mode} value={mode.mode}>
                            {mode.mode.toUpperCase()} - {mode.description}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Language</Label>
                    <Select value={multiLanguage} onValueChange={setMultiLanguage}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(languages).map(([code, name]) => (
                          <SelectItem key={code} value={code}>{name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Visualization Mode</Label>
                    <Select value={dataVisualizationMode} onValueChange={(value: any) => setDataVisualizationMode(value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">Auto-Select Charts</SelectItem>
                        <SelectItem value="manual">Manual Selection</SelectItem>
                        <SelectItem value="interactive">Interactive Mode</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Chart Theme</Label>
                    <Select value={chartTheme} onValueChange={(value: any) => setChartTheme(value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="default">Default</SelectItem>
                        <SelectItem value="dark">Dark</SelectItem>
                        <SelectItem value="colorful">Colorful</SelectItem>
                        <SelectItem value="minimal">Minimal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Zap className="w-4 h-4" />
                    Advanced Features
                  </h3>
                  
                  <div className="space-y-3">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={speechEnabled}
                        onChange={(e) => setSpeechEnabled(e.target.checked)}
                        className="rounded"
                      />
                      <Volume2 className="w-4 h-4" />
                      Speech Output
                    </label>
                    
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoVisualize}
                        onChange={(e) => setAutoVisualize(e.target.checked)}
                        className="rounded"
                      />
                      <Eye className="w-4 h-4" />
                      Auto Insights
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={realTimeAnalysis}
                        onChange={(e) => setRealTimeAnalysis(e.target.checked)}
                        className="rounded"
                      />
                      <RefreshCw className="w-4 h-4" />
                      Real-time Analysis
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={collaborativeMode}
                        onChange={(e) => setCollaborativeMode(e.target.checked)}
                        className="rounded"
                      />
                      <Share2 className="w-4 h-4" />
                      Collaborative Mode
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={streamResponse}
                        onChange={(e) => setStreamResponse(e.target.checked)}
                        className="rounded"
                      />
                      <Zap className="w-4 h-4" />
                      Stream Responses
                    </label>
                  </div>

                  <div>
                    <Label>Export Format</Label>
                    <Select value={exportFormat.type} onValueChange={(value: any) => setExportFormat({
                      type: value,
                      description: value === 'json' ? 'Complete analysis data' : 
                                  value === 'csv' ? 'Dataset only' :
                                  value === 'sql' ? 'SQL insert statements' : 'Analysis report'
                    })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="json">JSON (Complete)</SelectItem>
                        <SelectItem value="csv">CSV (Data Only)</SelectItem>
                        <SelectItem value="sql">SQL (Database)</SelectItem>
                        <SelectItem value="excel">Excel (Report)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {customPrompts.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Custom Analysis Prompts:</h4>
                  <div className="flex flex-wrap gap-2">
                    {customPrompts.map((prompt, index) => (
                      <Button
                        key={index}
                        variant="outline"
                        size="sm"
                        onClick={() => setQuery(prompt)}
                        className="text-xs"
                      >
                        {prompt.substring(0, 30)}...
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          <div className="xl:col-span-1">
            <Card className="h-fit mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="w-5 h-5" />
                  Data Upload
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <FileSpreadsheet className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <Button 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isProcessing}
                    className="mb-2"
                  >
                    {isProcessing ? (
                      <>
                        <Loader className="w-4 h-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 mr-2" />
                        Upload Dataset
                      </>
                    )}
                  </Button>
                  <p className="text-sm text-muted-foreground">
                    Excel (.xlsx, .xls) and CSV files supported
                  </p>
                </div>

                {fileName && (
                  <div className="bg-muted p-3 rounded-lg">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="text-sm font-medium">{fileName}</span>
                    </div>
                  </div>
                )}

                {uploadedData.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Database className="w-4 h-4" />
                        <span className="font-medium">Dataset Stats</span>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={generateAutoInsights}
                        disabled={isGeneratingInsights}
                      >
                        {isGeneratingInsights ? (
                          <Loader className="w-3 h-3 animate-spin" />
                        ) : (
                          <Activity className="w-3 h-3" />
                        )}
                      </Button>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>Rows: {dataStats.totalRows.toLocaleString()}</div>
                      <div>Columns: {dataStats.totalColumns}</div>
                      <div>Quality: {Math.round(Object.values(dataStats.completeness).reduce((a: any, b: any) => a + b, 0) / dataStats.totalColumns)}%</div>
                      <div>Outliers: {Object.values(dataStats.outliers).reduce((a: any, b: any) => a + b, 0)}</div>
                    </div>
                    
                    <div>
                      <h4 className="font-medium text-sm mb-2">Column Analysis:</h4>
                      <div className="space-y-1 max-h-32 overflow-y-auto">
                        {Object.entries(dataStats.dataTypes).slice(0, 8).map(([col, type]) => (
                          <div key={col} className="text-xs flex justify-between items-center">
                            <span className="truncate flex-1">{col}</span>
                            <span className={`px-1 rounded text-xs ${type === 'numeric' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                              {type === 'numeric' ? 'NUM' : 'TXT'}
                            </span>
                            <span className="text-muted-foreground ml-1">
                              {dataStats.completeness[col]}%
                            </span>
                          </div>
                        ))}
                        {Object.keys(dataStats.dataTypes).length > 8 && (
                          <div className="text-xs text-muted-foreground text-center">
                            +{Object.keys(dataStats.dataTypes).length - 8} more columns...
                          </div>
                        )}
                      </div>
                    </div>

                    {Object.keys(dataStats.correlations).length > 0 && (
                      <div>
                        <h4 className="font-medium text-sm mb-2">Strong Correlations:</h4>
                        <div className="space-y-1 max-h-24 overflow-y-auto">
                          {Object.entries(dataStats.correlations)
                            .filter(([, corr]) => Math.abs(corr as number) > 0.7)
                            .slice(0, 3)
                            .map(([pair, corr]) => (
                              <div key={pair} className="text-xs">
                                <div className="truncate">{pair.replace('_', ' ↔ ')}</div>
                                <div className="text-muted-foreground">r = {(corr as number).toFixed(3)}</div>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {autoInsights.length > 0 && (
              <Card className="h-fit">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5" />
                    AI Insights
                    {realTimeAnalysis && <RefreshCw className="w-3 h-3 animate-spin text-green-500" />}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {autoInsights.slice(0, 6).map((insight, index) => (
                    <div key={index} className="p-3 bg-muted rounded-lg">
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-xs font-medium px-2 py-1 rounded ${
                          insight.type === 'trend' ? 'bg-blue-100 text-blue-800' :
                          insight.type === 'anomaly' ? 'bg-red-100 text-red-800' :
                          insight.type === 'correlation' ? 'bg-green-100 text-green-800' :
                          insight.type === 'prediction' ? 'bg-purple-100 text-purple-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {insight.type.toUpperCase()}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {Math.round(insight.confidence * 100)}%
                        </span>
                      </div>
                      <h4 className="text-sm font-medium">{insight.title}</h4>
                      <p className="text-xs text-muted-foreground mt-1">
                        {insight.description}
                      </p>
                      <div className="text-xs text-muted-foreground mt-1">
                        {insight.category}
                      </div>
                    </div>
                  ))}
                  
                  {autoInsights.length > 6 && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="w-full"
                      onClick={() => setQuery("Show me all insights in detail")}
                    >
                      View All {autoInsights.length} Insights
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          <div className="xl:col-span-3">
            <Card className="h-[700px] flex flex-col">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageCircle className="w-5 h-5" />
                  AI Analysis Chat
                  <div className="ml-auto flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      {analysisMode.mode} • {apiConfig.provider}
                    </span>
                    <Button
                      size="sm"
                      variant={isListening ? "destructive" : "outline"}
                      onClick={isListening ? stopListening : startListening}
                      disabled={uploadedData.length === 0 || (typeof window !== 'undefined' && !('webkitSpeechRecognition' in window || 'SpeechRecognition' in window))}
                    >
                      {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col">
                <div ref={chatContainerRef} className="flex-1 overflow-y-auto space-y-4 mb-4">
                  {messages.length === 0 && uploadedData.length === 0 && (
                    <div className="text-center text-muted-foreground py-8">
                      <Brain className="w-16 h-16 mx-auto mb-4 text-muted-foreground/50" />
                      <h3 className="text-lg font-medium mb-2">Welcome to Ultimate AI Data Agent</h3>
                      <p className="mb-4">Upload your dataset to unlock advanced AI-powered analysis</p>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div className="p-3 bg-muted rounded-lg">
                          <Globe className="w-6 h-6 mx-auto mb-2 text-blue-500" />
                          <div>Multi-Language Support</div>
                        </div>
                        <div className="p-3 bg-muted rounded-lg">
                          <Mic className="w-6 h-6 mx-auto mb-2 text-green-500" />
                          <div>Voice Commands</div>
                        </div>
                        <div className="p-3 bg-muted rounded-lg">
                          <BarChart3 className="w-6 h-6 mx-auto mb-2 text-purple-500" />
                          <div>Advanced Analytics</div>
                        </div>
                        <div className="p-3 bg-muted rounded-lg">
                          <Sparkles className="w-6 h-6 mx-auto mb-2 text-yellow-500" />
                          <div>7 AI Providers</div>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {messages.map((message) => (
                    <div key={message.id} className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] p-4 rounded-lg space-y-3 ${
                        message.type === 'user' 
                          ? 'bg-primary text-primary-foreground' 
                          : 'bg-muted text-foreground'
                      }`}>
                        <div className="whitespace-pre-wrap">{message.content}</div>
                        
                        {message.confidence && (
                          <div className="flex items-center justify-between text-xs opacity-75">
                            <div className="flex items-center gap-2">
                              <span>Confidence: {Math.round(message.confidence * 100)}%</span>
                              {message.confidence >= 0.9 && <CheckCircle className="w-3 h-3 text-green-500" />}
                              {message.confidence >= 0.7 && message.confidence < 0.9 && <AlertCircle className="w-3 h-3 text-yellow-500" />}
                              {message.confidence < 0.7 && <AlertCircle className="w-3 h-3 text-red-500" />}
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                              <span>{message.mode}</span>
                              <span>•</span>
                              <span>{languages[message.language as keyof typeof languages]}</span>
                            </div>
                          </div>
                        )}
                        
                        {message.chart && (
                          <div className="bg-background p-4 rounded-lg">
                            {renderChart(message.chart)}
                          </div>
                        )}
                        
                        {message.table && (
                          <div className="bg-background p-4 rounded-lg">
                            {renderTable(message.table)}
                          </div>
                        )}
                        
                        {message.suggestions && message.suggestions.length > 0 && (
                          <div className="space-y-2">
                            <div className="text-xs font-medium opacity-75">💡 Follow-up suggestions:</div>
                            <div className="flex flex-wrap gap-2">
                              {message.suggestions.slice(0, 4).map((suggestion, index) => (
                                <Button
                                  key={index}
                                  size="sm"
                                  variant="outline"
                                  className="text-xs h-7"
                                  onClick={() => setQuery(suggestion)}
                                >
                                  {suggestion}
                                </Button>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        <div className="text-xs opacity-70 flex justify-between">
                          <span>{message.timestamp.toLocaleTimeString()}</span>
                          {message.type === 'assistant' && (
                            <span className="flex items-center gap-1">
                              <Brain className="w-3 h-3" />
                              {apiConfig.provider}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {isAnalyzing && (
                    <div className="flex justify-start">
                      <div className="bg-muted text-foreground p-4 rounded-lg flex items-center gap-2">
                        <Loader className="w-4 h-4 animate-spin" />
                        Analyzing your data with AI...
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="flex gap-2">
                    <Textarea
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={uploadedData.length > 0 ? (isListening ? "🎤 Listening..." : "Ask a question or use voice command...") : "Upload a file first"}
                      className="flex-1 min-h-[60px] resize-none"
                      disabled={uploadedData.length === 0 || isAnalyzing}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                    />
                    <Button 
                      onClick={handleSendMessage}
                      disabled={!query.trim() || uploadedData.length === 0 || isAnalyzing}
                      size="lg"
                      className="px-4"
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>

                  {uploadedData.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {[
                        "What are the main trends?",
                        "Show me key metrics summary",
                        "Create a visualization",
                        "Find correlations",
                        "Identify outliers",
                        "Export insights"
                      ].map((suggestion, index) => (
                        <Button
                          key={index}
                          variant="outline"
                          size="sm"
                          onClick={() => setQuery(suggestion)}
                          disabled={isAnalyzing}
                          className="text-xs"
                        >
                          {suggestion}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {dataPreview.length > 0 && (
          <div className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Data Preview & Statistics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="mb-4">
                  <p className="text-sm text-muted-foreground">
                    Showing first 5 rows of cleaned and processed data
                  </p>
                </div>
                {renderTable(dataPreview)}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
