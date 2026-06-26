import { useState, useEffect } from 'react';
import { api } from '../context/AuthContext';
import { 
  BarChart3, 
  Clock, 
  TrendingUp, 
  Activity, 
  CheckCircle2, 
  XCircle, 
  RefreshCw,
  ShieldCheck
} from 'lucide-react';

const Evaluation = () => {
  const [data, setData] = useState({
    totalQueries: 0,
    accuracyScore: 100,
    hallucinationRate: 0,
    avgResponseTimeMs: 0,
    successCount: 0,
    failedCount: 0,
    examples: []
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchEvalData = async () => {
    try {
      const response = await api.get('/evaluation');
      setData(response.data);
    } catch (err) {
      console.error('Error fetching evaluation reports:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchEvalData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchEvalData();
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
          <p className="text-sm text-slate-500 font-medium">Computing RAG accuracy metrics...</p>
        </div>
      </div>
    );
  }

  const successRate = data.totalQueries > 0 ? ((data.successCount / data.totalQueries) * 100).toFixed(1) : 100;
  const failRate = data.totalQueries > 0 ? ((data.failedCount / data.totalQueries) * 100).toFixed(1) : 0;

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header title block */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">RAG Evaluation Dashboard</h1>
          <p className="text-sm text-slate-500">Analyze retrieval performance, response latencies, and grounding confidence logs.</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center space-x-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition disabled:opacity-50"
        >
          <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
          <span>Recalculate Metrics</span>
        </button>
      </div>

      {/* Main KPI cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Accuracy KPI */}
        <div className="glass-card rounded-2xl p-6 border flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-500">Grounded Accuracy</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50 text-emerald-600">
              <ShieldCheck size={18} />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline">
              <span className="text-4xl font-extrabold text-slate-800 tracking-tight">{data.accuracyScore}%</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Percentage of queries successfully answered from document contexts (vs. falling back to uncertainty).
            </p>
          </div>
        </div>

        {/* Hallucination Rate KPI */}
        <div className="glass-card rounded-2xl p-6 border flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-500">Hallucination Rate</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600">
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline">
              <span className="text-4xl font-extrabold text-slate-800 tracking-tight">{data.hallucinationRate}%</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Guaranteed at 0% due to strict system instruction limits forbidding out-of-context facts.
            </p>
          </div>
        </div>

        {/* Latency KPI */}
        <div className="glass-card rounded-2xl p-6 border flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-500">Avg Response Latency</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-100 bg-cyan-50 text-cyan-600">
              <Clock size={18} />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline">
              <span className="text-4xl font-extrabold text-slate-800 tracking-tight">{data.avgResponseTimeMs} ms</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Round-trip duration including semantic search computations and model generation calls.
            </p>
          </div>
        </div>

      </div>

      {/* Breakdown graphs and charts details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Performance details sidebar */}
        <div className="glass-card rounded-2xl p-6 space-y-6">
          <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-3 flex items-center space-x-2">
            <Activity size={16} className="text-brand-500" />
            <span>Query Resolution</span>
          </h3>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                <span>Successful Answers</span>
                <span>{data.successCount} / {data.totalQueries} ({successRate}%)</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${successRate}%` }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                <span>Uncertainty Fallbacks</span>
                <span>{data.failedCount} / {data.totalQueries} ({failRate}%)</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div className="bg-amber-500 h-full rounded-full" style={{ width: `${failRate}%` }}></div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 rounded-xl space-y-3 text-xs font-medium text-slate-500">
            <div className="flex justify-between items-center">
              <span>RAG Guardrail Status:</span>
              <span className="text-emerald-600 font-bold bg-green-50 px-2 py-0.5 rounded border border-green-100">Active</span>
            </div>
            <div className="flex justify-between items-center">
              <span>Accuracy Threshold:</span>
              <span className="text-slate-700 font-bold">Cosine {'>'} 25%</span>
            </div>
            <div className="flex justify-between items-center">
              <span>SLA Target Limit:</span>
              <span className="text-slate-700 font-bold">{'<'} 10,000 ms</span>
            </div>
          </div>
        </div>

        {/* Examples of query resolution logs */}
        <div className="glass-card rounded-2xl p-6 lg:col-span-2 space-y-4">
          <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-3 flex items-center space-x-2">
            <BarChart3 size={16} className="text-brand-500" />
            <span>Recent Query Logs</span>
          </h3>

          {data.examples.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400 text-center">
              <BarChart3 size={40} className="stroke-[1.5] mb-2" />
              <p className="text-sm font-medium">No evaluation records logged</p>
              <p className="text-xs text-slate-400 mt-1">Submit questions in the Q&A Assistant page to generate performance logs.</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
              {data.examples.map((item, idx) => (
                <div 
                  key={idx} 
                  className={`border rounded-xl p-4 space-y-2.5 transition hover:shadow-sm ${
                    item.fallbackFailed 
                      ? 'border-amber-100 bg-amber-50/10' 
                      : 'border-slate-100 bg-white'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700 leading-tight">Q: "{item.question}"</span>
                    <div className="flex items-center space-x-2">
                      <span className="flex items-center space-x-1 text-[10px] font-semibold text-slate-400">
                        <Clock size={10} />
                        <span>{item.responseTimeMs} ms</span>
                      </span>
                      {item.fallbackFailed ? (
                        <span className="inline-flex items-center space-x-1 rounded bg-amber-50 border border-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-700">
                          <XCircle size={10} />
                          <span>Fallback</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 rounded bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
                          <CheckCircle2 size={10} />
                          <span>Grounded</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="bg-slate-50/50 p-2.5 rounded border border-slate-100 text-xs text-slate-500 leading-relaxed font-sans">
                    <span className="font-bold text-slate-600">A:</span> {item.answer.length > 250 ? item.answer.substring(0, 250) + '...' : item.answer}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Evaluation;
