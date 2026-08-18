import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store';
import Login from './pages/Login';
import UserPortal from './pages/UserPortal';
import AdminDashboard from './pages/AdminDashboard';
import { Shield } from 'lucide-react';

function ProtectedRoute({ children, role }: { children: JSX.Element, role?: string }) {
  const authRole = useAuthStore(state => state.role);
  if (!authRole) return <Navigate to="/" />;
  if (role && authRole !== role) return <Navigate to="/" />;
  return children;
}

function App() {
  const logout = useAuthStore(state => state.logout);
  const user = useAuthStore(state => state.username);
  const role = useAuthStore(state => state.role);

  return (
    <Router>
      <div className="min-h-screen bg-slate-900 text-white flex flex-col font-sans">
        {/* Top Navbar */}
        <nav className="w-full h-16 bg-slate-800/80 backdrop-blur-md border-b border-slate-700/50 flex items-center justify-between px-6 sticky top-0 z-50">
          <div className="flex items-center gap-3 text-cyan-400">
            <Shield size={28} className="text-cyan-400" />
            <h1 className="text-xl font-semibold tracking-wide">SecureAuth <span className="text-slate-400">|</span> SOC Platform</h1>
          </div>
          {user && (
            <div className="flex items-center gap-4">
              <span className="text-sm text-slate-300">
                Logged in as <strong className="text-cyan-400">{user}</strong> ({role})
              </span>
              <button onClick={logout} className="glass-button text-sm">
                Logout
              </button>
            </div>
          )}
        </nav>

        {/* Main Content Area */}
        <main className="flex-1 relative overflow-hidden flex flex-col">
          {/* Decorative background blurs */}
          <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />
          <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-blue-500/10 rounded-full blur-[120px] pointer-events-none" />
          
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/user" element={
              <ProtectedRoute role="user">
                <UserPortal />
              </ProtectedRoute>
            } />
            <Route path="/admin" element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            } />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
