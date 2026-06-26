import { useState, useEffect } from 'react';
import { api, useAuth } from '../context/AuthContext';
import { 
  Trash2, 
  RefreshCw, 
  Search, 
  FileText, 
  AlertCircle,
  CheckCircle,
  XCircle,
  HelpCircle,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';

const Library = () => {
  const { user } = useAuth();
  const canManage = user?.role === 'admin';

  const [documents, setDocuments] = useState([]);
  const [filterQuery, setFilterQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null); // ID of doc undergoing delete/reprocess
  const [errorMsg, setErrorMsg] = useState('');

  const fetchDocuments = async () => {
    try {
      const response = await api.get('/documents');
      setDocuments(response.data.documents || []);
    } catch (err) {
      console.error('Error fetching documents list:', err);
      setErrorMsg('Failed to load corporate documents list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleDelete = async (docId, name) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"? This will delete the file from storage and remove all of its indexed search chunks.`)) {
      return;
    }

    setActionLoading(docId);
    setErrorMsg('');

    try {
      await api.delete(`/documents/${docId}`);
      // Remove from state list
      setDocuments(prev => prev.filter(d => d.id !== docId));
    } catch (err) {
      console.error('Delete document error:', err);
      setErrorMsg(err.response?.data?.error || `Failed to delete "${name}".`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReprocess = async (docId, name) => {
    setActionLoading(docId);
    setErrorMsg('');

    try {
      // Optimistically update status to processing
      setDocuments(prev => prev.map(d => d.id === docId ? { ...d, processing_status: 'processing' } : d));
      
      const response = await api.post(`/documents/${docId}/process`);
      alert(response.data.message || `Reprocessing started for "${name}".`);
      
      // Start polling statuses in background
      setTimeout(fetchDocuments, 2000);
    } catch (err) {
      console.error('Reprocess document error:', err);
      setErrorMsg(err.response?.data?.error || `Failed to trigger reprocessing for "${name}".`);
      fetchDocuments();
    } finally {
      setActionLoading(null);
    }
  };

  // Filter documents list by name
  const filteredDocs = documents.filter(doc => 
    doc.document_name.toLowerCase().includes(filterQuery.toLowerCase())
  );

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center space-x-1 rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700 border border-green-100">
            <CheckCircle size={12} />
            <span>Completed</span>
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center space-x-1 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 border border-rose-100">
            <XCircle size={12} />
            <span>Failed</span>
          </span>
        );
      case 'processing':
        return (
          <span className="inline-flex items-center space-x-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 border border-blue-100 animate-pulse">
            <Loader2 size={12} className="animate-spin" />
            <span>Processing</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center space-x-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 border border-amber-100">
            <HelpCircle size={12} />
            <span>Pending</span>
          </span>
        );
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
          <p className="text-sm text-slate-500 font-medium">Loading document library...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Document Library</h1>
          <p className="text-sm text-slate-500">Corporate knowledge corpus currently indexed inside the assistant.</p>
        </div>
        
        {/* Table actions top right */}
        <button 
          onClick={fetchDocuments}
          className="flex items-center space-x-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition active:scale-[0.98]"
        >
          <RefreshCw size={14} />
          <span>Refresh List</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center space-y-3 sm:space-y-0 sm:space-x-4">
        <div className="relative w-full sm:max-w-md">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Search size={16} />
          </div>
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            className="block w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 py-2 text-slate-800 placeholder-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 focus:outline-none transition text-sm"
            placeholder="Search documents by name..."
          />
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center space-x-2 rounded-xl bg-rose-50 border border-rose-100 p-4 text-sm text-rose-600">
          <AlertCircle size={18} className="flex-shrink-0" />
          <span className="font-semibold">{errorMsg}</span>
        </div>
      )}

      {/* Documents Library Table Grid */}
      <div className="glass-card rounded-2xl overflow-hidden shadow-sm">
        {filteredDocs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <FileText size={48} className="stroke-[1.5] mb-2" />
            <p className="text-sm font-medium">No matching documents found</p>
            {documents.length === 0 && canManage && (
              <Link to="/upload" className="mt-2 text-xs font-semibold text-brand-600 underline">Upload your first document</Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-xs font-bold text-slate-400 uppercase">
                  <th className="px-6 py-4 font-semibold">Document Name</th>
                  <th className="px-6 py-4 font-semibold">Type</th>
                  <th className="px-6 py-4 font-semibold">Chunks</th>
                  <th className="px-6 py-4 font-semibold">Uploaded By</th>
                  <th className="px-6 py-4 font-semibold">Upload Date</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  {canManage && <th className="px-6 py-4 font-semibold text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                <AnimatePresence>
                  {filteredDocs.map((doc) => (
                    <motion.tr 
                      key={doc.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="hover:bg-slate-50/30 transition group"
                    >
                      <td className="px-6 py-4 font-medium text-slate-800 flex items-center space-x-3">
                        <FileText size={18} className="text-slate-400 group-hover:text-brand-500 transition flex-shrink-0" />
                        <span className="truncate max-w-[200px] sm:max-w-xs" title={doc.document_name}>
                          {doc.document_name}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600 uppercase border border-slate-200">
                          {doc.document_type}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-600 font-semibold">
                        {doc.total_chunks}
                      </td>
                      <td className="px-6 py-4 text-slate-500 font-medium">
                        {doc.uploaded_by_name || 'System'}
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {new Date(doc.upload_date).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(doc.processing_status)}
                      </td>
                      {canManage && (
                        <td className="px-6 py-4 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            onClick={() => handleReprocess(doc.id, doc.document_name)}
                            disabled={actionLoading === doc.id || doc.processing_status === 'processing'}
                            className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600 transition disabled:opacity-50"
                            title="Reprocess text & vectors"
                          >
                            <RefreshCw size={14} className={actionLoading === doc.id ? 'animate-spin' : ''} />
                          </button>
                          <button
                            onClick={() => handleDelete(doc.id, doc.document_name)}
                            disabled={actionLoading === doc.id}
                            className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-100 transition disabled:opacity-50"
                            title="Delete file"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      )}
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Library;
