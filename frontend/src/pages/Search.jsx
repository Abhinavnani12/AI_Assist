import { useState } from 'react';
import { api } from '../context/AuthContext';
import { Search as SearchIcon, FileText, Calendar, Copy, Check, Info } from 'lucide-react';
import { motion } from 'framer-motion';

const Search = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setHasSearched(true);
    setErrorMsg('');

    try {
      const response = await api.post('/search', { query: query.trim() });
      setResults(response.data.results || []);
    } catch (err) {
      console.error('Vector search error:', err);
      setErrorMsg(err.response?.data?.error || 'An error occurred while querying the vector database.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedId(idx);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getScoreColor = (score) => {
    if (score >= 0.75) return 'bg-emerald-500';
    if (score >= 0.45) return 'bg-blue-500';
    return 'bg-amber-500';
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Semantic Search</h1>
        <p className="text-sm text-slate-500">Query the corporate vector store using natural language to retrieve matching document chunks.</p>
      </div>

      {/* Search Input Bar */}
      <form onSubmit={handleSearch} className="flex space-x-3">
        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
            <SearchIcon size={20} />
          </div>
          <input
            type="text"
            required
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="block w-full rounded-2xl border border-slate-200 bg-white px-5 py-3.5 pl-12 text-slate-800 placeholder-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 focus:outline-none transition shadow-sm text-sm"
            placeholder="e.g., Which documents discuss data retention requirements?"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-2xl bg-brand-600 px-6 py-3.5 text-sm font-semibold text-white hover:bg-brand-700 transition hover:shadow-lg hover:shadow-brand-500/20 active:scale-[0.98] disabled:opacity-50 flex items-center space-x-2"
        >
          {loading ? (
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
          ) : (
            <span>Search</span>
          )}
        </button>
      </form>

      {/* Error Info */}
      {errorMsg && (
        <div className="rounded-xl bg-rose-50 border border-rose-100 p-4 text-sm text-rose-600">
          <p className="font-semibold">{errorMsg}</p>
        </div>
      )}

      {/* Results panel */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
          <p className="text-sm text-slate-400 font-medium">Computing embeddings and matching vector blocks...</p>
        </div>
      ) : (
        <div className="space-y-4">
          {hasSearched && results.length === 0 && (
            <div className="glass-card rounded-2xl p-10 text-center text-slate-500">
              <Info size={40} className="mx-auto text-slate-300 stroke-[1.5] mb-2" />
              <h3 className="font-bold text-slate-700">No matching chunks found</h3>
              <p className="text-xs text-slate-400 mt-1">Try rephrasing your search query or uploading documents related to the topic.</p>
            </div>
          )}

          {results.map((result, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="glass-card rounded-2xl p-6 border space-y-4 transition hover:shadow-md relative overflow-hidden group"
            >
              {/* Header: Document Name, Type badge, Relevance Score */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
                <div className="flex items-center space-x-2.5 min-w-0">
                  <FileText size={18} className="text-brand-500 flex-shrink-0" />
                  <span className="font-bold text-slate-800 truncate" title={result.documentName}>
                    {result.documentName}
                  </span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500 uppercase border border-slate-200">
                    {result.documentType}
                  </span>
                </div>

                {/* Score bar */}
                <div className="flex items-center space-x-2.5">
                  <div className="text-right">
                    <span className="text-[10px] font-medium text-slate-400 block leading-none">Relevance Score</span>
                    <span className="text-xs font-extrabold text-slate-700 leading-none mt-1 inline-block">
                      {Math.round(result.score * 100)}%
                    </span>
                  </div>
                  
                  {/* Score colored bar */}
                  <div className="w-16 bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${getScoreColor(result.score)}`}
                      style={{ width: `${result.score * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Chunk text content */}
              <div className="bg-slate-50/50 rounded-xl p-4 border border-slate-100 text-sm text-slate-700 leading-relaxed max-h-[160px] overflow-y-auto font-sans">
                {result.chunkText}
              </div>

              {/* Footer: Date and Copy Actions */}
              <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                <span className="flex items-center space-x-1">
                  <Calendar size={12} />
                  <span>Uploaded {new Date(result.uploadDate).toLocaleDateString()}</span>
                </span>
                
                <button
                  onClick={() => handleCopy(result.chunkText, idx)}
                  className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-brand-600 hover:bg-slate-50 transition active:scale-[0.98]"
                >
                  {copiedId === idx ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
                  <span>{copiedId === idx ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Search;
