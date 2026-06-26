import { useState, useRef, useEffect, useCallback } from 'react';
import { api } from '../context/AuthContext';
import { 
  UploadCloud, 
  FileText, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Loader2,
  RefreshCw,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const checkNeedPolling = (list) =>
  list.some(item => item.status === 'pending' || item.status === 'processing');

const Upload = () => {
  const [dragActive, setDragActive] = useState(false);
  const [uploadList, setUploadList] = useState([]); // Files currently being uploaded or processed in this session
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef(null);
  
  // Ref for holding interval ID to clear it later
  const pollIntervalRef = useRef(null);

  // Poll server for document statuses
  const pollDocumentStatuses = useCallback(async () => {
    try {
      const response = await api.get('/documents');
      const latestDocsList = response.data.documents || [];

      setUploadList(prevList => {
        const updated = prevList.map(item => {
          // If already terminal state, keep it
          if (item.status === 'completed' || item.status === 'failed') return item;

          // Find the doc in the latest API response
          const match = latestDocsList.find(d => d.id === item.id);
          if (match) {
            return {
              ...item,
              status: match.processing_status,
              chunks: match.total_chunks
            };
          }
          return item;
        });

        // If no more documents are processing, stop the interval
        if (!checkNeedPolling(updated) && pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
          pollIntervalRef.current = null;
          console.log('Cleared status polling interval.');
        }

        return updated;
      });
    } catch (err) {
      console.error('Error polling document status:', err);
    }
  }, []);

  // Start polling if we have files in pending/processing state
  useEffect(() => {
    if (checkNeedPolling(uploadList)) {
      if (!pollIntervalRef.current) {
        console.log('Starting document status polling interval (every 3s)...');
        pollIntervalRef.current = setInterval(pollDocumentStatuses, 3000);
      }
    }
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, [uploadList, pollDocumentStatuses]);

  // Handle drag events
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  // Handle dropped files
  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    setErrorMsg('');

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  };

  // Handle selected files
  const handleFileChange = (e) => {
    setErrorMsg('');
    if (e.target.files && e.target.files[0]) {
      handleFiles(e.target.files);
    }
  };

  // Validate files and upload
  const handleFiles = (files) => {
    Array.from(files).forEach(file => {
      const allowedExts = ['pdf', 'docx', 'txt'];
      const ext = file.name.split('.').pop().toLowerCase();
      
      // File Type Validation
      if (!allowedExts.includes(ext)) {
        setErrorMsg('Unsupported file type. Only PDF, DOCX, and TXT files are allowed.');
        return;
      }

      // File Size Validation (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        setErrorMsg(`File size too large: "${file.name}" exceeds the 10MB limit.`);
        return;
      }

      uploadSingleFile(file);
    });
  };

  // Perform upload request
  const uploadSingleFile = async (file) => {
    const tempId = Math.random().toString(36).substring(7);
    
    // Add file to progress list
    const newUploadItem = {
      id: tempId,
      name: file.name,
      size: (file.size / 1024).toFixed(1) + ' KB',
      progress: 0,
      status: 'uploading',
      chunks: 0
    };

    setUploadList(prev => [newUploadItem, ...prev]);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/documents/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadList(prev => 
            prev.map(item => 
              item.id === tempId ? { ...item, progress: percentCompleted } : item
            )
          );
        }
      });

      // Update state with actual document ID and server status
      const { documentId, status } = response.data;
      setUploadList(prev => 
        prev.map(item => 
          item.id === tempId ? { ...item, id: documentId, status: status, progress: 100 } : item
        )
      );
    } catch (err) {
      console.error('File upload failed:', err);
      const errMsg = err.response?.data?.error || `Failed to upload "${file.name}".`;
      setUploadList(prev => 
        prev.map(item => 
          item.id === tempId ? { ...item, status: 'failed', error: errMsg } : item
        )
      );
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current.click();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Ingest Documents</h1>
        <p className="text-sm text-slate-500">Upload policies, research papers, or user handbooks to process and index them into the RAG vector store.</p>
      </div>

      {/* Drag & Drop Area */}
      <div 
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        className={`glass-card relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition cursor-pointer ${
          dragActive 
            ? 'border-brand-500 bg-brand-50/20 scale-[1.01]' 
            : 'border-slate-300 hover:border-brand-400 hover:bg-slate-50/50'
        }`}
        onClick={triggerFileInput}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileChange}
          className="hidden"
          accept=".pdf,.docx,.txt"
        />

        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-600 mb-4 border border-brand-100">
          <UploadCloud size={28} />
        </div>

        <h3 className="text-base font-bold text-slate-700">Drag & Drop Files Here</h3>
        <p className="text-xs text-slate-400 mt-1">or click to browse your local filesystem</p>
        
        <div className="mt-6 flex justify-center space-x-6 text-[11px] font-semibold text-slate-400">
          <span className="flex items-center space-x-1"><FileText size={12} /><span>PDF, DOCX, TXT</span></span>
          <span>•</span>
          <span>Max 10 MB per file</span>
        </div>
      </div>

      {/* Error alert */}
      {errorMsg && (
        <motion.div 
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center space-x-2 rounded-xl bg-amber-50 border border-amber-100 p-4 text-sm text-amber-700"
        >
          <AlertTriangle size={18} className="flex-shrink-0" />
          <span className="font-semibold">{errorMsg}</span>
        </motion.div>
      )}

      {/* Session Upload Tracker List */}
      {uploadList.length > 0 && (
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800 flex items-center space-x-2">
              <span>Upload History</span>
              {checkNeedPolling(uploadList) && (
                <span className="flex items-center space-x-1 text-xs font-semibold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full animate-pulse border border-brand-100">
                  <Loader2 size={10} className="animate-spin" />
                  <span>Processing vectors...</span>
                </span>
              )}
            </h3>
            
            <button 
              onClick={pollDocumentStatuses}
              className="p-1 rounded bg-slate-50 border border-slate-200 text-slate-400 hover:text-slate-600 transition"
              title="Refresh status"
            >
              <RefreshCw size={12} />
            </button>
          </div>

          <div className="divide-y divide-slate-100 max-h-[400px] overflow-y-auto pr-1">
            <AnimatePresence>
              {uploadList.map((item) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="py-3.5 flex flex-col space-y-2 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center space-x-2 min-w-0">
                      <FileText size={16} className="text-slate-400 flex-shrink-0" />
                      <span className="font-medium text-slate-800 truncate" title={item.name}>{item.name}</span>
                      <span className="text-[10px] text-slate-400">({item.size})</span>
                    </div>

                    <div className="flex items-center space-x-2">
                      {item.status === 'uploading' && (
                        <span className="text-xs font-semibold text-slate-500">{item.progress}%</span>
                      )}
                      
                      {item.status === 'pending' && (
                        <span className="inline-flex items-center space-x-1 text-xs font-semibold text-slate-400">
                          <Clock size={12} />
                          <span>Queued</span>
                        </span>
                      )}

                      {item.status === 'processing' && (
                        <span className="inline-flex items-center space-x-1 text-xs font-semibold text-blue-600">
                          <Loader2 size={12} className="animate-spin" />
                          <span>Indexing chunks...</span>
                        </span>
                      )}

                      {item.status === 'completed' && (
                        <span className="inline-flex items-center space-x-1 text-xs font-semibold text-green-600 bg-green-50 px-2 py-0.5 rounded-full border border-green-100">
                          <CheckCircle2 size={12} />
                          <span>Completed ({item.chunks} chunks)</span>
                        </span>
                      )}

                      {item.status === 'failed' && (
                        <span 
                          className="inline-flex items-center space-x-1 text-xs font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-100"
                          title={item.error}
                        >
                          <XCircle size={12} />
                          <span>Failed</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Upload progress slider */}
                  {item.status === 'uploading' && (
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-brand-500 h-full rounded-full transition-all duration-300"
                        style={{ width: `${item.progress}%` }}
                      ></div>
                    </div>
                  )}

                  {/* Show error explanation if failed */}
                  {item.status === 'failed' && item.error && (
                    <p className="text-[10px] text-rose-500 font-medium pl-6 leading-tight">{item.error}</p>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
};

export default Upload;
