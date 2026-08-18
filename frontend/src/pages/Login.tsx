import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuthStore } from '../store';
import { Fingerprint, Lock } from 'lucide-react';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const setAuth = useAuthStore(state => state.setAuth);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const formData = new URLSearchParams();
      formData.append('username', username);
      formData.append('password', password);

      const res = await fetch('http://localhost:8000/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData,
      });

      if (!res.ok) throw new Error('Invalid credentials');

      const data = await res.json();
      
      // Decode JWT to get role (naive decode for demo)
      const payload = JSON.parse(atob(data.access_token.split('.')[1]));
      
      setAuth(data.access_token, payload.role, username);
      
      if (payload.role === 'admin') navigate('/admin');
      else navigate('/user');

    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel w-full max-w-md p-8 relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 to-blue-500" />
        
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-full bg-cyan-500/10 flex items-center justify-center mb-4 border border-cyan-500/20">
            <Fingerprint className="text-cyan-400 w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-white tracking-wide">Continuous Auth</h2>
          <p className="text-slate-400 text-sm mt-1">Identity verification gateway</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          {error && (
            <div className="bg-crimson-500/20 border border-crimson-500/50 text-crimson-500 p-3 rounded-lg text-sm text-center">
              {error}
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Username</label>
            <input 
              type="text" 
              className="glass-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin or user"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Password</label>
            <div className="relative">
              <input 
                type="password" 
                className="glass-input pl-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
              <Lock className="absolute left-3 top-2.5 text-slate-500 w-5 h-5" />
            </div>
          </div>
          
          <button type="submit" className="glass-button w-full flex items-center justify-center gap-2 mt-4">
            Authenticate
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-slate-700/50 text-center">
          <p className="text-xs text-slate-500">
            Demo Admin: <code className="text-cyan-400">purvik_admin</code> / <code className="text-cyan-400">SVCE_Secure2026!</code>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
