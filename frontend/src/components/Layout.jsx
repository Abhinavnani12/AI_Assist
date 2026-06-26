import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  UploadCloud, 
  Library, 
  Search, 
  MessageSquare, 
  LineChart, 
  LogOut, 
  User, 
  Database,
  Brain,
  ShieldCheck,
  Menu,
  X,
  Settings,
  Eye,
  EyeOff,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Layout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [systemInfo, setSystemInfo] = useState({
    database: 'MySQL 8',
    aiProvider: 'Mock Mode',
    status: 'UP'
  });

  // Settings Modal states
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [providerInput, setProviderInput] = useState('mock');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [openaiApiKeyInput, setOpenaiApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [showOpenaiKey, setShowOpenaiKey] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  // Sync provider input when system info is fetched
  useEffect(() => {
    setProviderInput(
      systemInfo.aiProvider === 'Gemini AI' ? 'gemini' 
      : systemInfo.aiProvider === 'OpenAI' ? 'openai' 
      : 'mock'
    );
  }, [systemInfo]);

  // Fetch health/system status on mount
  useEffect(() => {
    const fetchSystemStatus = async () => {
      try {
        const response = await api.get('/health');
        setSystemInfo({
          database: response.data.database === 'mysql' ? 'MySQL 8' : response.data.database,
          aiProvider: response.data.aiProvider === 'gemini' ? 'Gemini AI' 
                    : response.data.aiProvider === 'openai' ? 'OpenAI' 
                    : 'Mock Mode',
          status: response.data.status
        });
      } catch (err) {
        console.error('Error loading system info:', err);
      }
    };
    fetchSystemStatus();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaveLoading(true);
    setSaveMessage('');
    setSaveError('');

    try {
      const response = await api.post('/settings', {
        aiProvider: providerInput,
        geminiApiKey: providerInput === 'gemini' ? apiKeyInput : undefined,
        openaiApiKey: providerInput === 'openai' ? openaiApiKeyInput : undefined
      });

      setSaveMessage(response.data.message || 'Settings saved successfully. Server restarting...');
      
      // Reload page after 3.5 seconds to let backend reboot and load new keys
      setTimeout(() => {
        setSettingsOpen(false);
        window.location.reload();
      }, 3500);
    } catch (err) {
      console.error('Error saving settings:', err);
      setSaveError(err.response?.data?.error || 'Failed to save settings.');
    } finally {
      setSaveLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'employee'] },
    { name: 'Upload Documents', path: '/upload', icon: UploadCloud, roles: ['admin', 'employee'] },
    { name: 'Document Library', path: '/library', icon: Library, roles: ['admin', 'employee'] },
    { name: 'Natural Search', path: '/search', icon: Search, roles: ['admin', 'employee'] },
    { name: 'Ask Assistant', path: '/ask', icon: MessageSquare, roles: ['admin', 'employee'] },
    { name: 'Evaluation Logs', path: '/evaluation', icon: LineChart, roles: ['admin', 'employee'] }
  ];

  // Helper to determine page title
  const getPageTitle = () => {
    const matched = navItems.find(item => item.path === location.pathname);
    return matched ? matched.name : 'Knowledge Assistant';
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50">
      
      {/* Sidebar - Desktop */}
      <aside className="glass-sidebar hidden w-64 flex-col lg:flex">
        {/* Sidebar Header */}
        <div className="flex h-16 items-center space-x-3 px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-brand-600 to-purple-600 text-white shadow-md shadow-brand-500/20">
            <Brain size={20} />
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-800 tracking-tight leading-none">Enterprise RAG</h1>
            <span className="text-[10px] font-medium text-slate-400">Knowledge Assistant</span>
          </div>
        </div>

        {/* Sidebar Nav Links */}
        <nav className="flex-1 space-y-1.5 px-3 py-6">
          {navItems.map((item) => {
            // Hide admin routes from employees
            if (item.roles && !item.roles.includes(user?.role)) return null;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => 
                  `flex items-center space-x-3 rounded-xl px-4 py-3 text-sm font-medium transition duration-200 hover:bg-slate-100 hover:text-slate-900 ${
                    isActive 
                      ? 'active-nav-link text-brand-600' 
                      : 'text-slate-600'
                  }`
                }
              >
                <item.icon size={18} />
                <span className="flex-1">{item.name}</span>
                {item.roles.length === 1 && item.roles[0] === 'employee' && (
                  <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[9px] font-semibold text-brand-600 border border-brand-100 uppercase">
                    User
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* User Info & System Status */}
        <div className="border-t border-slate-100 p-4 space-y-3">
          {/* System Status Indicators */}
          <div className="rounded-xl bg-slate-50 p-3 text-[11px] font-medium text-slate-500 space-y-2 border border-slate-100">
            <div className="flex items-center justify-between">
              <span className="flex items-center space-x-1.5">
                <Database size={12} className="text-slate-400" />
                <span>Database:</span>
              </span>
              <span className="font-semibold text-slate-700">{systemInfo.database}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center space-x-1.5">
                <Brain size={12} className="text-slate-400" />
                <span>AI Engine:</span>
              </span>
              <span className="font-semibold text-slate-700">{systemInfo.aiProvider}</span>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-slate-100">
              <span>System Status:</span>
              <span className="flex items-center space-x-1 font-semibold text-green-600">
                <span className="h-1.5 w-1.5 rounded-full bg-green-500 status-glow-green"></span>
                <span>Active</span>
              </span>
            </div>
          </div>

          {/* User profile */}
          <div className="flex items-center justify-between rounded-xl bg-slate-50 p-2.5 border border-slate-100">
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-indigo-50 to-purple-50 text-brand-600 border border-brand-100">
                <User size={18} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-800">{user?.name}</p>
                <div className="flex items-center space-x-1 text-[10px] text-slate-400 capitalize">
                  <ShieldCheck size={10} className="text-brand-500" />
                  <span>{user?.role}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-1">
              <button
                onClick={() => setSettingsOpen(true)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-650 transition"
                title="System Settings"
                hidden={user?.role !== 'admin'}
              >
                <Settings size={15} />
              </button>
              <button
                onClick={handleLogout}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition"
                title="Logout"
              >
                <LogOut size={15} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        
        {/* Top Header */}
        <header className="glass-nav flex h-16 items-center justify-between px-6 z-10">
          <div className="flex items-center space-x-3">
            <button
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={20} />
            </button>
            <h2 className="text-lg font-bold text-slate-800 tracking-tight">{getPageTitle()}</h2>
          </div>

          <div className="flex items-center space-x-4">
            {/* Quick user details topbar */}
            <div className="flex items-center space-x-2.5">
              <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-600 border border-brand-100 capitalize">
                {user?.role} Mode
              </span>
              <span className="text-xs text-slate-400 hidden sm:inline">|</span>
              <span className="text-xs font-medium text-slate-600 hidden sm:inline">{user?.email}</span>
            </div>
          </div>
        </header>

        {/* Dynamic Nested Route Content */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="h-full"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Sidebar Mobile Overlay Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            {/* Background Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black"
            />

            {/* Sidebar drawer content */}
            <motion.div 
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative flex w-64 max-w-xs flex-col bg-white h-full"
            >
              <div className="absolute right-2 top-2">
                <button
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                  onClick={() => setMobileOpen(false)}
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex h-16 items-center space-x-3 px-6 border-b border-slate-100">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-md">
                  <Brain size={20} />
                </div>
                <div>
                  <h1 className="text-sm font-bold text-slate-800">Enterprise RAG</h1>
                  <span className="text-[10px] text-slate-400">Knowledge Assistant</span>
                </div>
              </div>

              <nav className="flex-1 space-y-1.5 px-3 py-6 overflow-y-auto">
                {navItems.map((item) => {
                  if (item.roles && !item.roles.includes(user?.role)) return null;

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) => 
                        `flex items-center space-x-3 rounded-xl px-4 py-3 text-sm font-medium transition duration-200 hover:bg-slate-100 ${
                          isActive 
                            ? 'active-nav-link text-brand-600' 
                            : 'text-slate-600'
                        }`
                      }
                    >
                      <item.icon size={18} />
                      <span className="flex-1">{item.name}</span>
                    </NavLink>
                  );
                })}
              </nav>

              <div className="border-t border-slate-100 p-4 space-y-3 bg-slate-50">
                <div className="flex items-center justify-between rounded-xl bg-white p-2.5 shadow-sm border border-slate-100">
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-50 text-brand-600">
                      <User size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-800">{user?.name}</p>
                      <span className="text-[9px] text-slate-400 capitalize">{user?.role}</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => { setMobileOpen(false); setSettingsOpen(true); }}
                      hidden={user?.role !== 'admin'}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                      <Settings size={14} />
                    </button>
                    <button
                      onClick={handleLogout}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                      <LogOut size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* RAG Settings Integration Modal Overlay */}
      <AnimatePresence>
        {settingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => !saveLoading && setSettingsOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            />

            {/* Modal Body */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="glass-card relative w-full max-w-md rounded-2xl p-6 shadow-2xl z-10 border border-slate-200"
            >
              <div className="flex items-center space-x-2.5 pb-4 border-b border-slate-100">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 border border-brand-100">
                  <Settings size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">System Integration</h3>
                  <p className="text-[10px] text-slate-400">Configure AI Providers & API credentials</p>
                </div>
              </div>

              {saveMessage && (
                <div className="mt-4 rounded-xl bg-green-50 border border-green-100 p-3 text-xs text-green-700 font-medium">
                  {saveMessage}
                </div>
              )}

              {saveError && (
                <div className="mt-4 rounded-xl bg-rose-50 border border-rose-100 p-3 text-xs text-rose-700 font-medium">
                  {saveError}
                </div>
              )}

              <form onSubmit={handleSaveSettings} className="mt-5 space-y-4">
                {/* Provider select */}
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">AI Provider Engine</label>
                  <select
                    value={providerInput}
                    onChange={(e) => setProviderInput(e.target.value)}
                    disabled={saveLoading}
                    className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white/50 px-3 py-2 text-slate-800 text-xs focus:border-brand-500 focus:outline-none transition cursor-pointer"
                  >
                    <option value="mock">Developer Demo Mode (Local Mock RAG - offline friendly)</option>
                    <option value="gemini">Google Gemini AI (Live grounded generation)</option>
                    <option value="openai">OpenAI (Live grounded generation)</option>
                  </select>
                </div>

                {/* Gemini key input */}
                {providerInput === 'gemini' && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Gemini API Key</label>
                    <div className="relative mt-1">
                      <input
                        type={showKey ? 'text' : 'password'}
                        value={apiKeyInput}
                        onChange={(e) => setApiKeyInput(e.target.value)}
                        required={providerInput === 'gemini'}
                        disabled={saveLoading}
                        className="block w-full rounded-xl border border-slate-200 bg-white/50 pl-3 pr-10 py-2.5 text-slate-800 text-xs focus:border-brand-500 focus:outline-none transition"
                        placeholder="AIzaSy..."
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey(!showKey)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition"
                      >
                        {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>
                )}

                {/* OpenAI key input */}
                {providerInput === 'openai' && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">OpenAI API Key</label>
                    <div className="relative mt-1">
                      <input
                        type={showOpenaiKey ? 'text' : 'password'}
                        value={openaiApiKeyInput}
                        onChange={(e) => setOpenaiApiKeyInput(e.target.value)}
                        required={providerInput === 'openai'}
                        disabled={saveLoading}
                        className="block w-full rounded-xl border border-slate-200 bg-white/50 pl-3 pr-10 py-2.5 text-slate-800 text-xs focus:border-brand-500 focus:outline-none transition"
                        placeholder="sk-proj-..."
                      />
                      <button
                        type="button"
                        onClick={() => setShowOpenaiKey(!showOpenaiKey)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition"
                      >
                        {showOpenaiKey ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>
                )}

                <div className="rounded-lg bg-slate-50 p-3 border border-slate-100 text-[10px] text-slate-400 leading-normal">
                  <span className="font-semibold text-slate-500 block mb-0.5">ℹ️ System Notice</span>
                  Saving these settings will write credentials directly to your local <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-600 font-mono">.env</code> file. Nodemon will automatically reboot the backend server, reloading the new AI provider instantly.
                </div>

                {/* Action buttons */}
                <div className="flex justify-end space-x-2.5 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={saveLoading}
                    onClick={() => { setSettingsOpen(false); setSaveMessage(''); setSaveError(''); }}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition active:scale-[0.98] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saveLoading}
                    className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 transition active:scale-[0.98] hover:shadow-md hover:shadow-brand-500/10 disabled:opacity-50 flex items-center space-x-1.5"
                  >
                    {saveLoading ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <span>Save Settings</span>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Layout;
