import React from 'react';
import { motion } from 'framer-motion';

export const RiskGauge = ({ score = 0, verdict = 'safe' }) => {
  // Determine risk level color & text scheme
  const getScheme = () => {
    if (score >= 60) {
      return {
        color: '#ef4444', // Crimson
        glowClass: 'soc-crimson-glow',
        badgeBg: 'bg-rose-500/20 text-rose-400 border-rose-500/40',
        label: verdict === 'smishing' ? 'SMISHING THREAT' : 'PHISHING THREAT',
      };
    }
    if (score >= 25) {
      return {
        color: '#f59e0b', // Amber
        glowClass: 'soc-amber-glow',
        badgeBg: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
        label: 'SUSPICIOUS',
      };
    }
    return {
      color: '#10b981', // Emerald
      glowClass: 'soc-emerald-glow',
      badgeBg: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40',
      label: 'SAFE / CLEAN',
    };
  };

  const scheme = getScheme();
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center p-6 bg-slate-900/90 border border-slate-800 rounded-2xl relative overflow-hidden soc-glass">
      {/* Background radial glow */}
      <div 
        className="absolute w-40 h-40 rounded-full blur-3xl opacity-20 transition-all duration-700"
        style={{ backgroundColor: scheme.color }}
      />

      <div className="relative w-48 h-48 flex items-center justify-center">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 160 160">
          {/* Background circle track */}
          <circle
            cx="80"
            cy="80"
            r={radius}
            stroke="#1e293b"
            strokeWidth="12"
            fill="transparent"
          />
          {/* Animated score arc */}
          <motion.circle
            cx="80"
            cy="80"
            r={radius}
            stroke={scheme.color}
            strokeWidth="12"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
            strokeLinecap="round"
            fill="transparent"
          />
        </svg>

        {/* Center score display */}
        <div className="absolute flex flex-col items-center justify-center text-center">
          <motion.span
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="text-4xl font-extrabold tracking-tighter"
            style={{ color: scheme.color }}
          >
            {score}
          </motion.span>
          <span className="text-[11px] text-slate-400 font-mono tracking-widest uppercase mt-0.5">Risk Score</span>
        </div>
      </div>

      {/* Verdict Badge */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.6 }}
        className={`mt-4 px-4 py-1.5 rounded-full text-xs font-extrabold tracking-widest uppercase border ${scheme.badgeBg}`}
      >
        {scheme.label}
      </motion.div>
    </div>
  );
};
