import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Server, Users, AlertTriangle, ShieldOff } from 'lucide-react';

interface SessionData {
  session_id: string;
  trust_score: number;
  confidence: number;
  metrics: any;
}

export default function AdminDashboard() {
  const [sessions, setSessions] = useState<{ [key: string]: SessionData }>({});
  const [history, setHistory] = useState<{ time: string, score: number }[]>([]);
  const ws = useRef<WebSocket | null>(null);

  useEffect(() => {
    ws.current = new WebSocket('ws://localhost:8000/ws/admin');
    
    ws.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.session_id) {
        setSessions(prev => ({
          ...prev,
          [data.session_id]: data
        }));
        
        // Build graph history
        setHistory(prev => {
          const newHist = [...prev, { time: new Date().toLocaleTimeString(), score: data.trust_score * 100 }];
          if (newHist.length > 20) newHist.shift();
          return newHist;
        });
      }
    };

    return () => ws.current?.close();
  }, []);

  const terminateSession = (session_id: string) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ action: 'terminate', session_id }));
      setSessions(prev => {
        const newSessions = { ...prev };
        delete newSessions[session_id];
        return newSessions;
      });
    }
  };

  const activeCount = Object.keys(sessions).length;
  const criticalCount = Object.values(sessions).filter(s => s.trust_score < 0.85).length;

  return (
    <div className="flex-1 p-8 flex flex-col gap-6 max-w-[1600px] mx-auto w-full">
      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="glass-panel p-6 flex items-center gap-4">
          <div className="p-3 bg-cyan-500/10 rounded-lg text-cyan-400 border border-cyan-500/20"><Server /></div>
          <div><p className="text-sm text-slate-400">System Status</p><p className="text-xl font-bold text-white">Online</p></div>
        </motion.div>
        
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-panel p-6 flex items-center gap-4">
          <div className="p-3 bg-blue-500/10 rounded-lg text-blue-400 border border-blue-500/20"><Users /></div>
          <div><p className="text-sm text-slate-400">Active Sessions</p><p className="text-xl font-bold text-white">{activeCount}</p></div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-panel p-6 flex items-center gap-4">
          <div className="p-3 bg-crimson-500/10 rounded-lg text-crimson-400 border border-crimson-500/20"><AlertTriangle /></div>
          <div><p className="text-sm text-slate-400">Critical Anomalies</p><p className="text-xl font-bold text-white">{criticalCount}</p></div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-panel p-6 flex items-center gap-4">
          <div className="p-3 bg-slate-700/50 rounded-lg text-slate-300 border border-slate-600"><ShieldOff /></div>
          <div><p className="text-sm text-slate-400">Global Threshold (θ)</p><p className="text-xl font-bold text-white">0.85</p></div>
        </motion.div>
      </div>

      <div className="flex gap-6 h-[500px]">
        {/* Graph */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="glass-panel p-6 flex-[2] flex flex-col">
          <h3 className="text-lg font-semibold mb-6 border-b border-slate-700/50 pb-4">Global Telemetry (Trust Score)</h3>
          <div className="flex-1 w-full min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={12} tickMargin={10} />
                <YAxis domain={[0, 100]} stroke="#64748b" fontSize={12} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px' }}
                  itemStyle={{ color: '#22d3ee' }}
                />
                <Line type="monotone" dataKey="score" stroke="#06b6d4" strokeWidth={3} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Session List */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="glass-panel p-6 flex-[1] flex flex-col">
          <h3 className="text-lg font-semibold mb-4 border-b border-slate-700/50 pb-4">Network Topology</h3>
          <div className="flex-1 overflow-y-auto pr-2 space-y-3">
            {Object.keys(sessions).length === 0 ? (
              <p className="text-sm text-slate-500 text-center mt-10">No active sessions detected.</p>
            ) : (
              Object.values(sessions).map(session => (
                <div key={session.session_id} className={`p-4 rounded-lg border ${session.trust_score > 0.85 ? 'bg-slate-900/50 border-slate-700/50' : 'bg-crimson-500/10 border-crimson-500/50'}`}>
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-mono text-xs text-slate-300 truncate w-32">{session.session_id}</span>
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${session.trust_score > 0.85 ? 'bg-cyan-500/20 text-cyan-400' : 'bg-crimson-500/20 text-crimson-400'}`}>
                      {(session.trust_score * 100).toFixed(1)}% Trust
                    </span>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button onClick={() => terminateSession(session.session_id)} className="w-full py-1.5 bg-crimson-500/20 hover:bg-crimson-500/40 border border-crimson-500/50 text-crimson-400 rounded transition-colors text-xs">
                      Terminate
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
