import { useState, useRef, useEffect } from 'react';
import { api } from '../context/AuthContext';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { 
  Send, 
  Sparkles, 
  BookOpen, 
  HelpCircle,
  Clock,
  CheckCircle,
  FileText,
  AlertTriangle,
  Info
} from 'lucide-react';

const markdownComponents = {
  h1: ({ children }) => <h1 className="mb-3 mt-1 text-xl font-bold text-slate-900">{children}</h1>,
  h2: ({ children }) => <h2 className="mb-3 mt-1 text-lg font-bold text-slate-900">{children}</h2>,
  h3: ({ children }) => <h3 className="mb-2 mt-4 text-sm font-bold text-slate-800">{children}</h3>,
  p: ({ children }) => <p className="my-2 leading-6 text-slate-700">{children}</p>,
  ul: ({ children }) => <ul className="my-3 list-disc space-y-2 pl-5 text-slate-700">{children}</ul>,
  ol: ({ children }) => <ol className="my-3 list-decimal space-y-2 pl-5 text-slate-700">{children}</ol>,
  li: ({ children }) => <li className="pl-1 leading-6">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-4 border-l-4 border-brand-300 bg-brand-50/60 px-4 py-2 text-slate-600">
      {children}
    </blockquote>
  ),
  code: ({ children, className }) => (
    <code className={className || 'rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.9em] text-brand-700'}>
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="my-4 overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs leading-6 text-slate-100 shadow-inner">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="my-4 overflow-x-auto">
      <table className="w-full border-collapse text-left text-xs">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border border-slate-200 bg-slate-50 px-3 py-2 font-bold">{children}</th>,
  td: ({ children }) => <td className="border border-slate-200 px-3 py-2 align-top">{children}</td>,
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noreferrer" className="font-semibold text-brand-600 underline">
      {children}
    </a>
  )
};

const answerEngineLabels = {
  mock: 'Mock AI',
  openai: 'OpenAI',
  gemini: 'Gemini'
};

const getAnswerEngineLabel = (provider) => answerEngineLabels[provider] || answerEngineLabels.mock;

const Ask = () => {
  const [question, setQuestion] = useState('');
  const [answerProvider, setAnswerProvider] = useState('mock');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hello! I am your Enterprise Knowledge Assistant. Ask me questions based on the uploaded policies, SOPs, or documentation, and I will search the vector store to generate a grounded answer with citations.',
      sources: [],
      confidence: null,
      responseTime: null
    }
  ]);
  const [loading, setLoading] = useState(false);
  const [activeSources, setActiveSources] = useState([]); // Sources for the currently selected/latest response
  const [activeMetadata, setActiveMetadata] = useState(null); // Metadata (confidence, latency) for the selected response
  
  const chatEndRef = useRef(null);

  // Auto scroll chat to bottom when messages update
  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSubmit = async (e, suggestedQuery = null) => {
    if (e) e.preventDefault();
    const queryText = suggestedQuery || question;
    if (!queryText.trim() || loading) return;

    // Add user message
    const userMsg = { role: 'user', content: queryText };
    setMessages(prev => [...prev, userMsg]);
    setQuestion('');
    setLoading(true);

    try {
      const response = await api.post('/ask', {
        question: queryText.trim(),
        provider: answerProvider
      });
      const {
        answer,
        sources,
        confidence,
        responseTimeMs,
        requestedProvider,
        providerUsed,
        fallbackReason
      } = response.data;

      const assistantMsg = {
        role: 'assistant',
        content: answer,
        sources,
        confidence,
        responseTime: responseTimeMs,
        requestedProvider,
        providerUsed,
        fallbackReason
      };

      setMessages(prev => [...prev, assistantMsg]);
      setActiveSources(sources);
      setActiveMetadata({
        confidence,
        responseTimeMs,
        question: queryText,
        requestedProvider,
        providerUsed,
        fallbackReason
      });
    } catch (err) {
      console.error('Ask Assistant API error:', err);
      const errorMsg = err.response?.data?.error || 'Failed to generate answer. Please try again.';
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `Error: ${errorMsg}`,
        sources: [],
        confidence: 'Low',
        responseTime: 0,
        isError: true
      }]);
      setActiveSources([]);
      setActiveMetadata(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestClick = (q) => {
    handleSubmit(null, q);
  };

  const handleSelectMessageSources = (msg) => {
    if (msg.role !== 'assistant') return;
    setActiveSources(msg.sources || []);
    setActiveMetadata({
      confidence: msg.confidence,
      responseTimeMs: msg.responseTime,
      question: msg.content.substring(0, 40) + '...',
      requestedProvider: msg.requestedProvider,
      providerUsed: msg.providerUsed,
      fallbackReason: msg.fallbackReason
    });
  };

  const getConfidenceBadge = (confidence) => {
    switch (confidence) {
      case 'High':
        return (
          <span className="inline-flex items-center space-x-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700 border border-green-100 status-glow-green">
            <CheckCircle size={10} />
            <span>High Confidence</span>
          </span>
        );
      case 'Medium':
        return (
          <span className="inline-flex items-center space-x-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 border border-blue-100 status-glow-blue">
            <Info size={10} />
            <span>Medium Confidence</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center space-x-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-100 status-glow-orange">
            <AlertTriangle size={10} />
            <span>Low Confidence</span>
          </span>
        );
    }
  };

  const suggestions = [
    "What is the leave policy for employees?",
    "What security controls are required for customer data?",
    "Summarize the employee travel policy."
  ];

  return (
    <div className="flex h-full flex-col lg:flex-row gap-6">
      
      {/* Left panel: Conversation interface */}
      <div className="flex flex-1 flex-col glass-card rounded-2xl overflow-hidden h-[75vh] border">
        
        {/* Chat box header */}
        <div className="bg-slate-50/80 px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <Sparkles size={18} className="text-brand-500 animate-pulse-slow" />
            <h3 className="font-bold text-slate-800 text-sm">Grounded Knowledge Assistant</h3>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <span>Answer engine</span>
            <select
              aria-label="Answer engine"
              value={answerProvider}
              onChange={(e) => setAnswerProvider(e.target.value)}
              disabled={loading}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-brand-500 focus:outline-none disabled:opacity-50"
            >
              <option value="mock">Mock AI</option>
              <option value="openai">OpenAI</option>
              <option value="gemini">Gemini</option>
            </select>
          </label>
        </div>

        {/* Messages list */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              onClick={() => handleSelectMessageSources(msg)}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} ${msg.role === 'assistant' && msg.sources?.length > 0 ? 'cursor-pointer' : ''}`}
            >
              <div 
                className={`max-w-[85%] rounded-2xl px-5 py-3.5 text-sm leading-relaxed shadow-sm border ${
                  msg.role === 'user' 
                    ? 'bg-gradient-to-tr from-brand-600 to-indigo-600 text-white border-brand-500 rounded-tr-none' 
                    : msg.isError 
                      ? 'bg-rose-50 text-rose-700 border-rose-100 rounded-tl-none'
                      : 'bg-white text-slate-700 border-slate-200 rounded-tl-none hover:border-brand-200 transition'
                }`}
              >
                {msg.role === 'assistant' ? (
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                    {msg.content}
                  </ReactMarkdown>
                ) : (
                  <div className="whitespace-pre-line font-sans">{msg.content}</div>
                )}

                {/* Show short citation list in message body */}
                {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && (
                  <div className="mt-3.5 pt-2 border-t border-slate-100 flex flex-wrap gap-1.5 items-center">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center mr-1">
                      <BookOpen size={10} className="mr-0.5 text-brand-500" /> Sources:
                    </span>
                    {Array.from(new Set(msg.sources.map(s => s.documentName))).map((docName, sidx) => (
                      <span 
                        key={sidx}
                        className="inline-flex items-center space-x-1 rounded bg-slate-50 border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:border-brand-500 transition"
                        title={docName}
                      >
                        <FileText size={8} />
                        <span>{docName}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
              
              {/* Message metadata tag */}
              {msg.role === 'assistant' && msg.responseTime && (
                <span className="text-[10px] text-slate-400 mt-1 pl-1 flex items-center space-x-2">
                  <span>Latency: {msg.responseTime}ms</span>
                  <span>•</span>
                  <span>Confidence: {msg.confidence}</span>
                  {msg.providerUsed && (
                    <>
                      <span>•</span>
                      <span>
                        Engine: {getAnswerEngineLabel(msg.providerUsed)}
                        {msg.requestedProvider !== msg.providerUsed ? ' (fallback)' : ''}
                      </span>
                    </>
                  )}
                </span>
              )}
            </div>
          ))}

          {/* Typing Loading Indicator */}
          {loading && (
            <div className="flex flex-col items-start">
              <div className="bg-slate-50/50 border border-slate-200 rounded-2xl rounded-tl-none px-5 py-3.5 shadow-sm flex items-center space-x-1.5">
                <span className="h-2 w-2 rounded-full bg-brand-500 animate-bounce" style={{ animationDelay: '0ms' }}></span>
                <span className="h-2 w-2 rounded-full bg-brand-500 animate-bounce" style={{ animationDelay: '150ms' }}></span>
                <span className="h-2 w-2 rounded-full bg-brand-500 animate-bounce" style={{ animationDelay: '300ms' }}></span>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Suggestion Chips */}
        {messages.length === 1 && !loading && (
          <div className="px-6 py-3 bg-slate-50/50 border-t border-slate-100 space-y-2">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center">
              <HelpCircle size={10} className="mr-1 text-brand-500" /> Suggested Queries
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSuggestClick(s)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-brand-500 hover:text-brand-600 transition active:scale-[0.98] shadow-sm"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Chat input box form */}
        <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200 bg-slate-50/30 flex space-x-3">
          <input
            type="text"
            required
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={loading}
            className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-slate-800 placeholder-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 focus:outline-none transition text-sm disabled:opacity-50"
            placeholder="Ask a question about your enterprise documents..."
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="rounded-xl bg-brand-600 px-5 py-3.5 text-white hover:bg-brand-700 transition hover:shadow-lg hover:shadow-brand-500/20 active:scale-[0.97] disabled:opacity-40 flex items-center justify-center"
          >
            <Send size={16} />
          </button>
        </form>
      </div>

      {/* Right panel: Citation detail details */}
      <div className="w-full lg:w-80 flex-shrink-0 space-y-5">
        <div className="glass-card rounded-2xl p-6 border h-full space-y-6">
          <h3 className="font-bold text-slate-800 flex items-center space-x-2 border-b border-slate-100 pb-3">
            <BookOpen size={16} className="text-brand-500" />
            <span>Retrieved Context</span>
          </h3>

          {activeSources.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400 text-center space-y-2">
              <BookOpen size={36} className="stroke-[1.5] text-slate-300" />
              <h4 className="font-bold text-slate-600 text-xs">No active citations</h4>
              <p className="text-[10px] text-slate-400 max-w-[180px]">
                Submit a question or click on an assistant answer card to display matching document snippets.
              </p>
            </div>
          ) : (
            <div className="space-y-5 overflow-y-auto max-h-[60vh] pr-1">
              {/* Telemetry metadata */}
              {activeMetadata && (
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-[11px] font-medium text-slate-500 space-y-2">
                  <div className="flex justify-between items-center">
                    <span>Confidence:</span>
                    {getConfidenceBadge(activeMetadata.confidence)}
                  </div>
                  {activeMetadata.providerUsed && (
                    <div className="flex justify-between items-center">
                      <span>Answer engine:</span>
                      <span className="font-bold text-slate-700">
                        {getAnswerEngineLabel(activeMetadata.providerUsed)}
                        {activeMetadata.requestedProvider !== activeMetadata.providerUsed ? ' (fallback)' : ''}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between items-center">
                    <span className="flex items-center space-x-1">
                      <Clock size={10} />
                      <span>RAG Latency:</span>
                    </span>
                    <span className="font-bold text-slate-700">{activeMetadata.responseTimeMs} ms</span>
                  </div>
                </div>
              )}

              {/* Source lists */}
              <div className="space-y-4">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Cited Text Chunks</p>
                {activeSources.map((source, sidx) => (
                  <div key={sidx} className="bg-slate-50/50 border border-slate-150 rounded-xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-700 truncate max-w-[120px]" title={source.documentName}>
                        {source.documentName}
                      </span>
                      <span className="text-[10px] font-extrabold text-brand-600 bg-brand-50 px-1.5 py-0.5 rounded border border-brand-100">
                        {Math.round(source.score * 100)}% Match
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-normal line-clamp-4 bg-white p-2 rounded border border-slate-100 italic">
                      "{source.chunkText}"
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};

export default Ask;
