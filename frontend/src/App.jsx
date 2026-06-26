import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Upload from './pages/Upload';
import Library from './pages/Library';
import Search from './pages/Search';
import Ask from './pages/Ask';
import Evaluation from './pages/Evaluation';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Auth Route */}
          <Route path="/login" element={<Login />} />

          {/* Secure Portal Layout Shell */}
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            {/* Redirect root to dashboard */}
            <Route index element={<Navigate to="/dashboard" replace />} />
            
            {/* Dashboard (Admin & Employee) */}
            <Route path="dashboard" element={<Dashboard />} />
            
            {/* Upload screen (Admin & Employee) */}
            <Route 
              path="upload" 
              element={
                <ProtectedRoute>
                  <Upload />
                </ProtectedRoute>
              } 
            />
            
            {/* Library management list (Admin & Employee - different actions) */}
            <Route path="library" element={<Library />} />
            
            {/* Vector Search matches screen (Admin & Employee) */}
            <Route path="search" element={<Search />} />
            
            {/* QA chat interface (Admin & Employee) */}
            <Route path="ask" element={<Ask />} />
            
            {/* Logs evaluation reporting metrics (Admin & Employee) */}
            <Route path="evaluation" element={<Evaluation />} />
          </Route>

          {/* Fallback route - redirect anything else to root */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
