import React, { useEffect, useState, useMemo } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import axios from 'axios';
import { 
  Brain, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle, 
  DollarSign, 
  PiggyBank, 
  ArrowRight,
  MessageSquare,
  RefreshCw,
  Sparkles,
  ShieldCheck
} from 'lucide-react';

const API_BASE = `${import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:4000" : "https://expense-tracker-online-k6kc.onrender.com")}/api`;

const getAuthHeader = () => {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const AIController = () => {
  const { transactions = [], refreshTransactions } = useOutletContext();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // States for API data
  const [summaryData, setSummaryData] = useState(null);
  const [insightsData, setInsightsData] = useState(null);
  const [recommendationsData, setRecommendationsData] = useState(null);
  const [healthData, setHealthData] = useState(null);

  const fetchAIData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const headers = getAuthHeader();
      const [summaryRes, insightsRes, recsRes, healthRes] = await Promise.all([
        axios.get(`${API_BASE}/ai/summary?range=monthly`, { headers }),
        axios.get(`${API_BASE}/ai/insights?range=monthly`, { headers }),
        axios.get(`${API_BASE}/ai/recommendations`, { headers }),
        axios.get(`${API_BASE}/ai/financial-health`, { headers })
      ]);

      if (summaryRes.data.success) setSummaryData(summaryRes.data.data);
      if (insightsRes.data.success) setInsightsData(insightsRes.data.data);
      if (recsRes.data.success) setRecommendationsData(recsRes.data.data);
      if (healthRes.data.success) setHealthData(healthRes.data.data);

    } catch (err) {
      console.error("Error fetching AI Controller data:", err);
      setError(err?.response?.data?.message || "Failed to load AI financial insights. Please verify backend connectivity.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAIData();
  }, [transactions]);

  const handleRefresh = async () => {
    await refreshTransactions?.();
    await fetchAIData();
  };

  // Safe checks for empty states
  const hasTransactions = transactions.length > 0;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-8">
        <RefreshCw className="w-12 h-12 text-teal-600 animate-spin mb-4" />
        <p className="text-gray-600 font-medium animate-pulse">Analyzing transactions and generating AI insights...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-6 max-w-2xl mx-auto my-8 text-center shadow-sm">
        <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-red-800 mb-2">Analysis Failed</h3>
        <p className="text-red-700 mb-6 text-sm">{error}</p>
        <button 
          onClick={handleRefresh}
          className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold px-5 py-2.5 rounded-xl transition-all shadow hover:shadow-md"
        >
          <RefreshCw className="w-4 h-4" /> Try Again
        </button>
      </div>
    );
  }

  if (!hasTransactions) {
    return (
      <div className="bg-white rounded-3xl p-8 max-w-2xl mx-auto my-12 text-center border border-gray-100 shadow-lg">
        <div className="w-20 h-20 bg-teal-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <Brain className="w-10 h-10 text-teal-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-800 mb-3">AI Finance Controller</h2>
        <p className="text-gray-600 mb-6 max-w-md mx-auto text-sm leading-relaxed">
          Unlock premium financial health scoring, category budgets, anomaly flags, and personalized saving tips. Add a few transactions in the Income or Expenses sections to get started!
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-3">
          <Link 
            to="/" 
            className="bg-teal-500 hover:bg-teal-600 text-white font-semibold px-6 py-3 rounded-xl transition-all shadow hover:shadow-md"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const score = healthData?.score || 50;
  const scoreColorClass = score >= 80 ? 'text-green-600' : score >= 60 ? 'text-amber-500' : 'text-red-500';
  const scoreBgClass = score >= 80 ? 'bg-green-500/10' : score >= 60 ? 'bg-amber-500/10' : 'bg-red-500/10';

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 md:p-6">
      
      {/* Page Header */}
      <div className="bg-gradient-to-r from-teal-500/10 to-cyan-500/10 border border-white/30 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-sm backdrop-blur-lg">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold bg-gradient-to-r from-teal-600 to-cyan-700 bg-clip-text text-transparent flex items-center gap-3">
            <Brain className="w-8 h-8 text-teal-600 animate-pulse" />
            AI Finance Controller
          </h1>
          <p className="text-gray-600 text-sm md:text-base mt-2">
            Intelligent spending behaviors, health meters, and real-time category advice.
          </p>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <button 
            onClick={handleRefresh}
            className="flex-1 md:flex-initial flex items-center justify-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-medium px-4 py-2.5 rounded-xl transition-all text-sm hover:shadow-sm"
          >
            <RefreshCw className="w-4 h-4 text-gray-500" /> Refresh AI
          </button>
          <Link 
            to="/ai-chat"
            className="flex-1 md:flex-initial flex items-center justify-center gap-2 bg-teal-500 hover:bg-teal-600 text-white font-medium px-4 py-2.5 rounded-xl transition-all text-sm shadow hover:shadow-md"
          >
            <MessageSquare className="w-4 h-4" /> Ask Finance AI
          </Link>
        </div>
      </div>

      {/* Main Grid: Health Score and MoM Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Health Score Card */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-teal-500" /> Financial Health Score
            </h3>
            <div className="flex flex-col items-center justify-center py-4">
              <div className={`w-32 h-32 rounded-full ${scoreBgClass} flex items-center justify-center border-4 border-white shadow-inner relative`}>
                <div className="text-center">
                  <span className={`text-4xl font-black ${scoreColorClass}`}>{score}</span>
                  <span className="text-gray-400 block text-xs">/100</span>
                </div>
              </div>
              <p className="text-gray-500 text-xs mt-3 text-center">Calculated from savings, debt index, MoM trend</p>
            </div>
          </div>
          
          <div className="space-y-3 mt-4 border-t border-gray-50 pt-4">
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Analysis Factors</h4>
            {healthData?.reasons?.map((reason, idx) => (
              <div key={idx} className="flex gap-2.5 items-start text-xs text-gray-600">
                <div className="mt-0.5 rounded-full bg-teal-50 text-teal-600 p-0.5 flex-shrink-0">
                  <CheckCircle className="w-3.5 h-3.5" />
                </div>
                <span>{reason}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Financial Summary Card */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm lg:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-teal-500" /> AI Financial Summary
              </h3>
              <span className="bg-teal-50 text-teal-700 text-xs px-2.5 py-1 rounded-full font-bold">This Month</span>
            </div>
            
            {/* Quick Metrics row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-4 mb-4 border-b border-gray-50">
              <div className="bg-gray-50 rounded-2xl p-4">
                <p className="text-xs text-gray-500 font-semibold">Total Income</p>
                <p className="text-lg font-bold text-green-600 mt-1">${summaryData?.metrics?.totalIncome?.toLocaleString()}</p>
              </div>
              <div className="bg-gray-50 rounded-2xl p-4">
                <p className="text-xs text-gray-500 font-semibold">Total Expenses</p>
                <p className="text-lg font-bold text-orange-600 mt-1">${summaryData?.metrics?.totalExpenses?.toLocaleString()}</p>
              </div>
              <div className="bg-gray-50 rounded-2xl p-4">
                <p className="text-xs text-gray-500 font-semibold">Savings</p>
                <p className="text-lg font-bold text-teal-600 mt-1">${summaryData?.metrics?.netSavings?.toLocaleString()}</p>
              </div>
              <div className="bg-gray-50 rounded-2xl p-4">
                <p className="text-xs text-gray-500 font-semibold">Savings Rate</p>
                <p className="text-lg font-bold text-cyan-600 mt-1">{summaryData?.metrics?.savingsRate}%</p>
              </div>
            </div>

            {/* AI Narrative text */}
            <div className="bg-teal-50/50 border border-teal-100/50 rounded-2xl p-5 mb-4 relative overflow-hidden">
              <Sparkles className="absolute right-3 top-3 w-8 h-8 text-teal-600/10 pointer-events-none" />
              <p className="text-sm font-semibold text-teal-900 mb-1 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-teal-600" /> AI Copilot Insights
              </p>
              <p className="text-teal-800 text-sm leading-relaxed">{summaryData?.textSummary}</p>
            </div>
          </div>

          {/* MoM comparisons */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 bg-gray-50 rounded-2xl p-4">
              <div className={`p-2 rounded-xl ${summaryData?.metrics?.incomeChange >= 0 ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                {summaryData?.metrics?.incomeChange >= 0 ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold">Income MoM Change</p>
                <p className="text-sm font-bold text-gray-800">
                  {summaryData?.metrics?.incomeChange >= 0 ? '+' : ''}{summaryData?.metrics?.incomeChange}%
                  <span className="text-gray-400 font-normal text-xs ml-1">vs last month</span>
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 bg-gray-50 rounded-2xl p-4">
              <div className={`p-2 rounded-xl ${summaryData?.metrics?.expenseChange <= 0 ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                {summaryData?.metrics?.expenseChange <= 0 ? <TrendingDown className="w-5 h-5" /> : <TrendingUp className="w-5 h-5" />}
              </div>
              <div>
                <p className="text-xs text-gray-500 font-semibold">Expense MoM Change</p>
                <p className="text-sm font-bold text-gray-800">
                  {summaryData?.metrics?.expenseChange >= 0 ? '+' : ''}{summaryData?.metrics?.expenseChange}%
                  <span className="text-gray-400 font-normal text-xs ml-1">vs last month</span>
                </p>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Middle Section: Spending Analysis vs Target Budgets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Spending Analysis Card */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-teal-500" /> Spending Pattern Analysis
            </h3>
            
            {/* Insights list */}
            <div className="space-y-4">
              {insightsData?.insights?.map((insight, idx) => (
                <div key={idx} className="bg-gray-50 rounded-2xl p-4 flex gap-3 items-start border border-gray-100">
                  <div className="mt-0.5 p-1.5 rounded-xl bg-teal-50 text-teal-600 flex-shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <p className="text-sm text-gray-700 leading-relaxed font-medium">{insight}</p>
                </div>
              ))}
            </div>
          </div>

          {/* High spending categories list */}
          {insightsData?.highSpending && insightsData.highSpending.length > 0 && (
            <div className="mt-6 border-t border-gray-50 pt-4">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">High Outflow Warnings (&gt;30%)</h4>
              <div className="flex flex-wrap gap-2">
                {insightsData.highSpending.map((hs, idx) => (
                  <span key={idx} className="bg-red-50 text-red-700 border border-red-100 text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-sm">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {hs.category}: ${hs.amount.toLocaleString()} ({hs.percent}%)
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Budgets Card */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <PiggyBank className="w-5 h-5 text-teal-500" /> Recommended Category Budgets
            </h3>
            <p className="text-gray-500 text-xs mb-5">Target limits calculated automatically from your average monthly category spending.</p>
            
            <div className="space-y-5">
              {recommendationsData?.budgetRecommendations?.map((rec, idx) => {
                const limit = rec.recommendedBudget;
                const avg = rec.currentAverage;
                const ratio = avg > 0 ? Math.min((limit / avg) * 100, 100) : 100;
                
                return (
                  <div key={idx} className="space-y-2">
                    <div className="flex justify-between items-center text-sm font-semibold">
                      <span className="text-gray-800">{rec.category}</span>
                      <span className="text-gray-500 text-xs">
                        Limit: <strong className="text-teal-600">${limit}</strong> <span className="text-gray-300 mx-1">|</span> Avg: ${avg}
                      </span>
                    </div>
                    {/* Progress slider representation */}
                    <div className="w-full bg-gray-100 h-3 rounded-full overflow-hidden flex">
                      <div className="bg-teal-400 h-full rounded-full" style={{ width: `${ratio}%` }}></div>
                    </div>
                  </div>
                );
              })}
              
              {(!recommendationsData?.budgetRecommendations || recommendationsData.budgetRecommendations.length === 0) && (
                <p className="text-sm text-gray-500 text-center py-6">Add expense records to trigger personalized category budgets.</p>
              )}
            </div>
          </div>

          <div className="bg-teal-50 rounded-2xl p-4 mt-6 text-center text-teal-800 text-xs font-semibold">
            🎯 Implementing these recommendations will improve your budget adherence score.
          </div>
        </div>

      </div>

      {/* Bottom Section: Unusual Spending and Actionable Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Actionable Recommendations List */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm lg:col-span-2">
          <h3 className="text-lg font-bold text-gray-800 mb-5 flex items-center gap-2">
            <Brain className="w-5 h-5 text-teal-500" /> Actionable Recommendations
          </h3>
          <div className="space-y-3">
            {recommendationsData?.recommendations?.map((rec, idx) => (
              <div key={idx} className="flex gap-3 bg-teal-50/30 border border-teal-100/20 rounded-2xl p-4 items-center">
                <div className="w-8 h-8 rounded-full bg-teal-500/10 text-teal-600 flex items-center justify-center flex-shrink-0 font-bold text-sm">
                  {idx + 1}
                </div>
                <p className="text-sm font-bold text-teal-950 leading-relaxed">{rec}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Unusual Spending Alert Column */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-500" /> Unusual Spending Alerts
            </h3>
            
            <div className="space-y-4 overflow-y-auto max-h-72">
              {insightsData?.anomalies?.map((anomaly, idx) => (
                <div key={idx} className="bg-orange-50 border border-orange-100 rounded-2xl p-4 space-y-2">
                  <div className="flex justify-between items-start">
                    <span className="bg-orange-100 text-orange-800 font-bold text-[10px] uppercase px-2 py-0.5 rounded-full">
                      {anomaly.category}
                    </span>
                    <span className="text-xs text-gray-500">
                      {new Date(anomaly.date).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm font-black text-orange-950">
                    "${anomaly.description}" spent ${anomaly.amount}
                  </p>
                  <p className="text-xs text-orange-800 leading-relaxed font-semibold">
                    {anomaly.reason}
                  </p>
                </div>
              ))}

              {(!insightsData?.anomalies || insightsData.anomalies.length === 0) && (
                <div className="text-center py-8">
                  <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-3">
                    <CheckCircle className="w-6 h-6 text-green-500" />
                  </div>
                  <p className="text-sm text-gray-600 font-bold">All clear!</p>
                  <p className="text-xs text-gray-400 mt-1">No anomalous transactions detected in your recent logs.</p>
                </div>
              )}
            </div>
          </div>

          <div className="text-[10px] text-gray-400 italic text-center mt-4">
            ⚠️ Analytics are generated dynamically and should not be used as official investment advice.
          </div>
        </div>

      </div>

    </div>
  );
};

export default AIController;
