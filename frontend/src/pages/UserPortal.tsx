import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useAuthStore } from '../store';
import { Activity, ShieldCheck, ShieldAlert } from 'lucide-react';

export default function UserPortal() {
  const [text, setText] = useState('');
  const [trustScore, setTrustScore] = useState(1.0);
  const [status, setStatus] = useState('Connected');
  const ws = useRef<WebSocket | null>(null);
  const { username, logout } = useAuthStore();
  const session_id = `sess_${username}_${Date.now()}`;

  useEffect(() => {
    ws.current = new WebSocket(`ws://localhost:8000/ws/telemetry/${session_id}`);
    
    ws.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.trust_score !== undefined) {
        setTrustScore(data.trust_score);
      }
      if (data.type === 'session_terminated') {
        setStatus('Session Locked');
        alert(data.message);
        logout();
      }
    };

    return () => {
      ws.current?.close();
    };
  }, []);

  const handleKeyPress = (e: React.KeyboardEvent) => {
    // Send basic telemetry mock
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({
        event: 'keypress',
        key: e.key,
        timestamp: Date.now(),
        flight_time: Math.random() * 100 + 50, // Mock
        dwell_time: Math.random() * 50 + 20   // Mock
      }));
    }
  };

  const simulateHijack = () => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({
        mock_attack: true,
        timestamp: Date.now()
      }));
    }
  };

  return (
    <div className="flex-1 p-8 flex gap-8 max-w-7xl mx-auto w-full">
      {/* Left Column: Typing Area */}
      <div className="flex-[2] flex flex-col gap-6">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass-panel p-6"
        >
          <div className="flex items-center gap-3 mb-4 border-b border-slate-700/50 pb-4">
            <Activity className="text-cyan-400" />
            <h2 className="text-xl font-semibold">Calibration Zone</h2>
          </div>
          <p className="text-slate-400 mb-4 text-sm leading-relaxed">
            Please type the paragraph below to establish your biometric baseline. Your keystroke dynamics (flight and dwell times) are being continuously analyzed by the LSTM engine.
          </p>
          <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700/50 text-slate-300 mb-4 select-none font-mono text-sm leading-relaxed">
            The quick brown fox jumps over the lazy dog. Continuous authentication ensures that the user who logged in remains the person operating the device. By analyzing subtle patterns in how you type and move the mouse, the system calculates a fading confidence score.
          </div>
          <textarea
            className="w-full h-48 bg-slate-900/80 border border-slate-700/50 rounded-lg p-4 text-white focus:outline-none focus:border-cyan-500/50 font-mono text-sm resize-none"
            placeholder="Start typing here..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyPress}
            disabled={status !== 'Connected'}
          />
        </motion.div>
      </div>

      {/* Right Column: Trust Gauge */}
      <div className="flex-[1] flex flex-col gap-6">
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass-panel p-6 flex flex-col items-center text-center h-full"
        >
          <h2 className="text-lg font-semibold mb-8 w-full border-b border-slate-700/50 pb-4 text-left">Security Status</h2>
          
          <div className="relative w-48 h-48 flex items-center justify-center">
            {/* Simple CSS Gauge */}
            <svg viewBox="0 0 100 50" className="w-full h-full absolute top-0 left-0">
              <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="#1e293b" strokeWidth="8" strokeLinecap="round" />
              <path 
                d="M 10 50 A 40 40 0 0 1 90 50" 
                fill="none" 
                stroke={trustScore > 0.85 ? "#06b6d4" : "#dc2626"} 
                strokeWidth="8" 
                strokeLinecap="round"
                strokeDasharray="125.6"
                strokeDashoffset={125.6 * (1 - trustScore)}
                className="transition-all duration-500 ease-out"
              />
            </svg>
            <div className="flex flex-col items-center mt-12">
              <span className="text-4xl font-bold tracking-tighter">
                {(trustScore * 100).toFixed(0)}%
              </span>
              <span className="text-slate-400 text-xs mt-1 uppercase tracking-wider">Trust Score</span>
            </div>
          </div>

          <div className={`mt-8 px-4 py-2 rounded-full border flex items-center gap-2 text-sm font-medium transition-colors ${trustScore > 0.85 ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400' : 'bg-crimson-500/10 border-crimson-500/30 text-crimson-400'}`}>
            {trustScore > 0.85 ? <ShieldCheck size={16} /> : <ShieldAlert size={16} />}
            {trustScore > 0.85 ? 'Identity Verified' : 'Anomaly Detected'}
          </div>

          <div className="mt-auto pt-8 w-full border-t border-slate-700/50">
            <button 
              onClick={simulateHijack}
              className="w-full py-2 bg-crimson-500/10 hover:bg-crimson-500/20 border border-crimson-500/30 text-crimson-400 rounded-lg transition-all text-sm font-medium"
            >
              Simulate Hijack Attack
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
