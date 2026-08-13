import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { BarChart3, ShieldAlert, Globe, MessageSquare, Mail, Activity, Eye } from 'lucide-react';
import { apiRequest } from '../lib/api';

export const PublicTrendsPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPublicStats = async () => {
      try {
        const res = await apiRequest('/stats/public');
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (e) {
        console.error('Fetch public stats error:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchPublicStats();
  }, []);

  const categoryColors = {
    safe: '#10b981',
    suspicious: '#f59e0b',
    phishing: '#ef4444',
    smishing: '#a855f7',
  };

  const pieData = stats
    ? Object.entries(stats.summary.categoryCounts).map(([key, value]) => ({
        name: key.toUpperCase(),
        value,
        color: categoryColors[key] || '#38bdf8',
      }))
    : [];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      <div className="border-b border-slate-800 pb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-mono mb-2">
            <Eye className="w-3.5 h-3.5" />
            <span>Public Threat Intelligence Feed</span>
          </div>
          <h1 className="text-3xl font-black text-slate-100 tracking-tight">
            Global Cyber Threat Trends
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Anonymized real-time analytics on phishing domain distributions, smishing vectors, and verdict breakdowns.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-500 text-xs font-mono space-y-2">
          <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p>Compiling global threat telemetry stats...</p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Summary Stat Counter Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 soc-glass">
              <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
                <span>Total Inspected</span>
                <Activity className="w-4 h-4 text-sky-400" />
              </div>
              <p className="text-2xl font-black text-slate-100 mt-2">
                {stats?.summary?.totalScans?.toLocaleString() || 0}
              </p>
              <p className="text-[10px] text-slate-500 mt-1">Global scan telemetry</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 soc-glass">
              <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
                <span>Indexed Threat DB</span>
                <ShieldAlert className="w-4 h-4 text-rose-400" />
              </div>
              <p className="text-2xl font-black text-rose-400 mt-2">
                {stats?.summary?.knownThreatsCount?.toLocaleString() || 0}
              </p>
              <p className="text-[10px] text-slate-500 mt-1">KnownThreat cache entities</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 soc-glass">
              <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
                <span>Phishing Flagged</span>
                <Globe className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-2xl font-black text-amber-400 mt-2">
                {stats?.summary?.categoryCounts?.phishing?.toLocaleString() || 0}
              </p>
              <p className="text-[10px] text-slate-500 mt-1">URL & Email phishing</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 soc-glass">
              <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
                <span>Smishing Flagged</span>
                <MessageSquare className="w-4 h-4 text-purple-400" />
              </div>
              <p className="text-2xl font-black text-purple-400 mt-2">
                {stats?.summary?.categoryCounts?.smishing?.toLocaleString() || 0}
              </p>
              <p className="text-[10px] text-slate-500 mt-1">SMS text attacks</p>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Bar Chart: Trends Over Time */}
            <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 soc-glass space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-100 flex items-center space-x-2">
                  <BarChart3 className="w-4 h-4 text-amber-500" />
                  <span>Threat Detection Trends Over Time</span>
                </h3>
                <span className="text-[10px] text-slate-500 font-mono">Monthly Telemetry</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats?.trendsOverTime || []}>
                    <XAxis dataKey="month" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Bar dataKey="phishing" fill="#ef4444" name="Phishing" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="smishing" fill="#a855f7" name="Smishing" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="suspicious" fill="#f59e0b" name="Suspicious" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="safe" fill="#10b981" name="Safe" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Pie Chart: Verdict Distribution */}
            <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 soc-glass space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-100 flex items-center space-x-2">
                  <ShieldAlert className="w-4 h-4 text-amber-500" />
                  <span>Verdict Category Breakdown</span>
                </h3>
                <span className="text-[10px] text-slate-500 font-mono">Proportional Analysis</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} stroke="#0f172a" strokeWidth={2} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
