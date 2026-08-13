import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Loader2, AlertTriangle, Cpu, CheckCircle2, Clock } from 'lucide-react';

export const AgentStatusCard = ({ title, role, status, result, icon: Icon, delay = 0 }) => {
  // Status: 'pending' | 'analyzing' | 'complete'
  const isPending = status === 'pending';
  const isAnalyzing = status === 'analyzing';
  const isComplete = status === 'complete';

  const score = result?.score ?? 0;
  const isHighRisk = score >= 60;
  const isMedRisk = score >= 25 && score < 60;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className={`p-4 rounded-xl border transition-all ${
        isAnalyzing
          ? 'bg-slate-900/90 border-amber-500/50 soc-amber-glow'
          : isComplete
          ? 'bg-slate-900/80 border-slate-800'
          : 'bg-slate-950/60 border-slate-900 opacity-60'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-3">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center border ${
              isAnalyzing
                ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                : isComplete
                ? isHighRisk
                  ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                  : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                : 'bg-slate-800 text-slate-500 border-slate-700'
            }`}
          >
            <Icon className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-100">{title}</h4>
            <p className="text-[10px] text-slate-400 font-mono">{role}</p>
          </div>
        </div>

        {/* Status indicator pill */}
        <div>
          {isPending && (
            <span className="flex items-center space-x-1 text-[10px] font-mono text-slate-500 bg-slate-800/80 px-2 py-0.5 rounded-full border border-slate-700">
              <Clock className="w-3 h-3" />
              <span>PENDING</span>
            </span>
          )}
          {isAnalyzing && (
            <span className="flex items-center space-x-1.5 text-[10px] font-mono text-amber-400 bg-amber-500/20 px-2.5 py-0.5 rounded-full border border-amber-500/40 animate-pulse">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>ANALYZING...</span>
            </span>
          )}
          {isComplete && (
            <span className="flex items-center space-x-1 text-[10px] font-mono text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/40">
              <CheckCircle2 className="w-3 h-3" />
              <span>COMPLETE</span>
            </span>
          )}
        </div>
      </div>

      {/* Result details when complete */}
      {isComplete && result && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="mt-3 pt-3 border-t border-slate-800/80 text-xs space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-slate-400 font-mono">Agent Risk Level:</span>
            <span
              className={`font-bold font-mono px-2 py-0.5 rounded text-[10px] ${
                isHighRisk
                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                  : isMedRisk
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              }`}
            >
              {score} / 100
            </span>
          </div>

          {result.details && (
            <p className="text-slate-300 text-[11px] leading-relaxed italic bg-slate-950/60 p-2 rounded-lg border border-slate-800/60">
              "{result.details}"
            </p>
          )}

          {result.riskIndicators && result.riskIndicators.length > 0 && (
            <div className="space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-mono tracking-wider font-semibold">Flagged Indicators:</span>
              <ul className="space-y-1 pl-1">
                {result.riskIndicators.map((ind, idx) => (
                  <li key={idx} className="flex items-start space-x-1.5 text-[11px] text-slate-300">
                    <span className="text-amber-400 mt-0.5">•</span>
                    <span>{ind}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </motion.div>
      )}
    </motion.div>
  );
};
