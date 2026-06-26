import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../context/AuthContext';
import { 
  FileText, 
  Layers, 
  CheckCircle2, 
  XCircle, 
  Plus, 
  Search, 
  MessageSquare,
  Clock,
  Sparkles,
  ArrowRight,
  RefreshCw
} from 'lucide-react';
import { motion } from 'framer-motion';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalDocs: 0,
    totalChunks: 0,
    processedDocs: 0,
    failedDocs: 0
  });
  const [recentDocs, setRecentDocs] = useState([]);
  const [evalStats, setEvalStats] = useState({
    totalQueries: 0,
    avgResponseTimeMs: 0,
    accuracyScore: 100
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    try {
      // Fetch documents
      const docsRes = await api.get('/documents');
      const docsList = docsRes.data.documents || [];

      // Calculate stats
      const totalDocs = docsList.length;
      const processedDocs = docsList.filter(d => d.processing_status === 'completed').length;
      const failedDocs = docsList.filter(d => d.processing_status === 'failed').length;
      const totalChunks = docsList.reduce((sum, d) => sum + (d.total_chunks || 0), 0);

      setStats({ totalDocs, totalChunks, processedDocs, failedDocs });
      setRecentDocs(docsList.slice(0, 5));

      // Fetch evaluation stats
      const evalRes = await api.get('/evaluation');
      setEvalStats({
        totalQueries: evalRes.data.totalQueries || 0,
        avgResponseTimeMs: evalRes.data.avgResponseTimeMs || 0,
        accuracyScore: evalRes.data.accuracyScore ?? 100
      });
    } catch (err) {
      console.error('Error fetching dashboard statistics:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.08 }
    }
  };

  const itemVariants = {
    hidden: { y: 15, opacity: 0 },
    show: { y: 0, opacity: 1 }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
          <p className="text-sm text-slate-500 font-medium">Assembling dashboard data...</p>
        </div>
      </div>
    );
  }

  const kpis = [
    { title: 'Total Documents', value: stats.totalDocs, icon: FileText, color: 'text-brand-500 bg-brand-50 border-brand-100' },
    { title: 'Knowledge Chunks', value: stats.totalChunks, icon: Layers, color: 'text-purple-500 bg-purple-50 border-purple-100' },
    { title: 'Processed Docs', value: stats.processedDocs, icon: CheckCircle2, color: 'text-green-500 bg-green-50 border-green-100' },
    { title: 'Failed Extraction', value: stats.failedDocs, icon: XCircle, color: stats.failedDocs > 0 ? 'text-rose-500 bg-rose-50 border-rose-100' : 'text-slate-400 bg-slate-50 border-slate-100' }
  ];

  return (
    <div className="space-y-8">
      {/* Title Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">System Overview</h1>
          <p className="text-sm text-slate-500">Real-time status of your enterprise knowledge ingestion and RAG capabilities.</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center space-x-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition active:scale-[0.98] disabled:opacity-50"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>Refresh Stats</span>
          </button>
          <Link
            to="/upload"
            className="flex items-center space-x-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-700 transition hover:shadow-lg hover:shadow-brand-500/20 active:scale-[0.98]"
          >
            <Plus size={14} />
            <span>Upload Document</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
      >
        {kpis.map((kpi, idx) => (
          <motion.div
            key={idx}
            variants={itemVariants}
            className="glass-card rounded-2xl p-6 border transition hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-500">{kpi.title}</span>
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${kpi.color}`}>
                <kpi.icon size={18} />
              </div>
            </div>
            <div className="mt-4 flex items-baseline">
              <span className="text-3xl font-extrabold text-slate-800 tracking-tight">{kpi.value}</span>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Main Content: Info panels */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Uploads Table */}
        <div className="glass-card rounded-2xl p-6 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800">Recent Ingestions</h3>
            <Link to="/library" className="text-xs font-semibold text-brand-600 hover:text-brand-700 transition flex items-center space-x-1">
              <span>View Library</span>
              <ArrowRight size={12} />
            </Link>
          </div>

          {recentDocs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <FileText size={40} className="stroke-[1.5] mb-2" />
              <p className="text-sm font-medium">No documents uploaded yet</p>
              <Link to="/upload" className="mt-2 text-xs font-semibold text-brand-600 underline">Upload your first file</Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-bold text-slate-400 uppercase">
                    <th className="pb-3 font-semibold">Name</th>
                    <th className="pb-3 font-semibold">Type</th>
                    <th className="pb-3 font-semibold">Chunks</th>
                    <th className="pb-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-sm">
                  {recentDocs.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3.5 font-medium text-slate-800 truncate max-w-[200px]" title={doc.document_name}>
                        {doc.document_name}
                      </td>
                      <td className="py-3.5 text-slate-500 uppercase font-semibold text-xs">
                        {doc.document_type}
                      </td>
                      <td className="py-3.5 text-slate-500 font-medium">
                        {doc.total_chunks || 0}
                      </td>
                      <td className="py-3.5">
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                          doc.processing_status === 'completed' ? 'bg-green-50 text-green-700 border border-green-100' :
                          doc.processing_status === 'failed' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                          doc.processing_status === 'processing' ? 'bg-blue-50 text-blue-700 border border-blue-100 animate-pulse' :
                          'bg-amber-50 text-amber-700 border border-amber-100'
                        }`}>
                          {doc.processing_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick actions & stats side panel */}
        <div className="space-y-6">
          {/* Quick RAG stats */}
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-slate-800">Q&A Telemetry</h3>
            
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-500 border border-indigo-100">
                  <MessageSquare size={18} />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400 leading-none">Total Questions Asked</p>
                  <p className="text-lg font-bold text-slate-700 mt-1">{evalStats.totalQueries}</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-500 border border-cyan-100">
                  <Clock size={18} />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400 leading-none">Average Latency</p>
                  <p className="text-lg font-bold text-slate-700 mt-1">{evalStats.avgResponseTimeMs} ms</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-500 border border-emerald-100">
                  <Sparkles size={18} />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400 leading-none">Retrieval Accuracy</p>
                  <p className="text-lg font-bold text-slate-700 mt-1">{evalStats.accuracyScore}%</p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <Link 
                to="/evaluation" 
                className="w-full flex items-center justify-center space-x-1.5 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                <span>View Evaluation Logs</span>
                <ArrowRight size={12} />
              </Link>
            </div>
          </div>

          {/* Quick links to explore */}
          <div className="glass-card rounded-2xl p-6 bg-gradient-to-tr from-brand-600 to-indigo-700 text-white shadow-lg shadow-brand-500/10">
            <h3 className="font-bold text-white">RAG Portal Active</h3>
            <p className="text-xs text-white/80 mt-2">
              Use natural language queries to search source chunks, or converse with the grounded assistant to get citations.
            </p>
            
            <div className="mt-6 flex flex-col space-y-2">
              <Link 
                to="/search" 
                className="flex items-center justify-between rounded-xl bg-white/10 px-4 py-2.5 text-xs font-semibold hover:bg-white/15 transition"
              >
                <span className="flex items-center space-x-2">
                  <Search size={14} />
                  <span>Semantic Vector Search</span>
                </span>
                <ArrowRight size={12} />
              </Link>
              <Link 
                to="/ask" 
                className="flex items-center justify-between rounded-xl bg-white/10 px-4 py-2.5 text-xs font-semibold hover:bg-white/15 transition"
              >
                <span className="flex items-center space-x-2">
                  <MessageSquare size={14} />
                  <span>Converse with RAG Assistant</span>
                </span>
                <ArrowRight size={12} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
