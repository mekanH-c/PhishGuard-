import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Terminal, Globe, MessageSquare, Mail, Play, Download, ShieldAlert, Cpu, Sparkles, AlertCircle, FileText } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { RiskGauge } from '../components/RiskGauge';
import { AgentStatusCard } from '../components/AgentStatusCard';
import { useAuth } from '../context/AuthContext';

export const DashboardPage = ({ initialInputType = 'url' }) => {
  const { user } = useAuth();
  const [inputType, setInputType] = useState(initialInputType);
  const [autoDetect, setAutoDetect] = useState(true);
  const [inputVal, setInputVal] = useState('');
  const [scanning, setScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Agent States for live pipeline visualization
  const [structureStatus, setStructureStatus] = useState('pending'); // 'pending' | 'analyzing' | 'complete'
  const [contentStatus, setContentStatus] = useState('pending');
  const [reputationStatus, setReputationStatus] = useState('pending');

  const [scanResult, setScanResult] = useState(null);
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    setInputType(initialInputType);
  }, [initialInputType]);

  // Auto-detect input type logic
  const handleInputChange = (e) => {
    const val = e.target.value;
    setInputVal(val);

    if (autoDetect && val.trim().length > 0) {
      const trimmed = val.trim();
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.includes('www.') || trimmed.includes('.com')) {
        setInputType('url');
      } else if (trimmed.includes('Subject:') || trimmed.includes('From:') || trimmed.length > 250) {
        setInputType('email');
      } else {
        setInputType('sms');
      }
    }
  };

  const handleScanSubmit = async (e) => {
    e.preventDefault();
    if (!inputVal.trim()) return;

    if (!user) {
      setErrorMsg('Please sign in or register to analyze URLs, SMS, or emails.');
      return;
    }

    setScanning(true);
    setErrorMsg(null);
    setScanResult(null);

    // Reset Agent statuses to pending
    setStructureStatus('pending');
    setContentStatus('pending');
    setReputationStatus('pending');

    // Visual sequence synced with actual API call
    setTimeout(() => setStructureStatus('analyzing'), 200);
    setTimeout(() => setContentStatus('analyzing'), 400);
    setTimeout(() => setReputationStatus('analyzing'), 600);

    try {
      const res = await apiRequest('/scan', {
        method: 'POST',
        body: JSON.stringify({ input: inputVal.trim(), inputType }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Scan analysis failed');
      }

      // Mark agents complete when API response arrives
      setStructureStatus('complete');
      setContentStatus('complete');
      setReputationStatus('complete');

      setScanResult(data.scan);
    } catch (err) {
      setErrorMsg(err.message);
      setStructureStatus('pending');
      setContentStatus('pending');
      setReputationStatus('pending');
    } finally {
      setScanning(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!scanResult) return;
    setDownloadingPdf(true);
    try {
      const scanId = scanResult._id || scanResult.id;
      const res = await apiRequest(`/report/${scanId}`, { method: 'GET' });
      if (!res.ok) throw new Error('PDF download failed');

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `PhishGuard_Security_Report_${scanId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert('Failed to download PDF report: ' + err.message);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const samplePayloads = {
    url: 'http://secure-update-paypal-login.com.account-verify-auth.top/login',
    sms: 'Urgent Chase Alert: Your account is restricted. Verify details at http://bit.ly/chase-lock within 2 hours.',
    email: 'Subject: Immediate Tax Refund Action Required\nFrom: IRS Support <refunds@irs-tax-claim.xyz>\nPlease log in with your SSN to claim your $1,420 refund.',
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* Header Banner */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-mono">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Multi-Agent Groq Llama-3.3-70B Pipeline Active</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-100 tracking-tight">
          Autonomous Phishing & Smishing Detection
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 max-w-2xl mx-auto">
          Submit any suspicious URL, SMS text, or email body. Parallel Groq AI agents inspect structure, social engineering content, and threat reputation in real-time.
        </p>
      </div>

      {/* Input Form Card */}
      <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 soc-glass shadow-2xl">
        <form onSubmit={handleScanSubmit} className="space-y-4">
          {/* Controls bar: Type selector + Auto-detect toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center space-x-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => { setInputType('url'); setAutoDetect(false); }}
                className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  inputType === 'url' ? 'bg-amber-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>URL Domain</span>
              </button>

              <button
                type="button"
                onClick={() => { setInputType('sms'); setAutoDetect(false); }}
                className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  inputType === 'sms' ? 'bg-amber-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>SMS Message</span>
              </button>

              <button
                type="button"
                onClick={() => { setInputType('email'); setAutoDetect(false); }}
                className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  inputType === 'email' ? 'bg-amber-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email Body</span>
              </button>
            </div>

            <div className="flex items-center space-x-2">
              <label className="flex items-center space-x-2 text-xs text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoDetect}
                  onChange={(e) => setAutoDetect(e.target.checked)}
                  className="rounded bg-slate-950 border-slate-800 text-amber-500 focus:ring-amber-500"
                />
                <span className="font-mono text-[11px]">Auto-detect type</span>
              </label>

              <button
                type="button"
                onClick={() => { setInputVal(samplePayloads[inputType]); setAutoDetect(false); }}
                className="text-[11px] text-amber-400 hover:underline font-mono bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20"
              >
                Load Sample
              </button>
            </div>
          </div>

          {/* Text Area */}
          <div className="relative">
            <textarea
              rows={4}
              value={inputVal}
              onChange={handleInputChange}
              placeholder={
                inputType === 'url'
                  ? 'Paste suspicious website URL (e.g. http://secure-update-paypal.com.top/login)...'
                  : inputType === 'sms'
                  ? 'Paste SMS text payload (e.g. Urgent Chase notice: Your account is locked. Verify at bit.ly/...)'
                  : 'Paste email body or headers (e.g. Subject: Tax Refund Action Required...)'
              }
              className="w-full p-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-600 text-xs sm:text-sm focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/30 transition-all font-mono resize-none"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={scanning || !inputVal.trim()}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs sm:text-sm shadow-lg shadow-amber-500/20 flex items-center justify-center space-x-2 disabled:opacity-50 transition-all cursor-pointer"
            >
              {scanning ? (
                <>
                  <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  <span>Inspecting Multi-Agent Pipeline...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Execute Threat Analysis</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Live Analysis Pipeline View */}
      {(scanning || scanResult) && (
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-2">
              <Cpu className="w-5 h-5 text-amber-500" />
              <h3 className="text-base font-bold text-slate-100">Parallel Agent Telemetry</h3>
            </div>
            <span className="text-xs text-slate-400 font-mono">3 Parallel Workers + 1 Verdict Synthesizer</span>
          </div>

          {/* 3 Agent Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <AgentStatusCard
              title="Structure Agent"
              role="Typosquat & Syntax Analysis"
              status={structureStatus}
              result={scanResult?.agentResults?.structure}
              icon={Globe}
              delay={0.1}
            />

            <AgentStatusCard
              title="Content Agent"
              role="Social Engineering & Bait NLP"
              status={contentStatus}
              result={scanResult?.agentResults?.content}
              icon={MessageSquare}
              delay={0.2}
            />

            <AgentStatusCard
              title="Reputation Agent"
              role="KnownThreat DB & Campaign Match"
              status={reputationStatus}
              result={scanResult?.agentResults?.reputation}
              icon={ShieldAlert}
              delay={0.3}
            />
          </div>

          {/* Verdict Synthesis Result View */}
          {scanResult && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 soc-glass space-y-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                {/* Radial Gauge */}
                <div className="md:col-span-1 flex justify-center">
                  <RiskGauge score={scanResult.riskScore} verdict={scanResult.verdict} />
                </div>

                {/* Explanation & Action Bar */}
                <div className="md:col-span-2 space-y-4">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-mono tracking-wider font-semibold">
                      Chief Security Officer AI Verdict:
                    </span>
                    <p className="text-sm text-slate-200 mt-1 leading-relaxed bg-slate-950 p-4 rounded-xl border border-slate-800">
                      {scanResult.explanation}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      onClick={handleDownloadPDF}
                      disabled={downloadingPdf}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs flex items-center space-x-2 border border-slate-700 transition-all cursor-pointer"
                    >
                      {downloadingPdf ? (
                        <div className="w-4 h-4 border-2 border-slate-100 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Download className="w-4 h-4 text-amber-400" />
                      )}
                      <span>Download PDF Security Report</span>
                    </button>

                    <button
                      onClick={() => setShowTechnicalDetails(!showTechnicalDetails)}
                      className="px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-slate-200 text-xs font-mono border border-slate-800 transition-all"
                    >
                      {showTechnicalDetails ? 'Hide Raw Telemetry' : 'View Raw Telemetry JSON'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Expandable Technical Details JSON */}
              {showTechnicalDetails && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono overflow-x-auto text-emerald-400 space-y-2"
                >
                  <div className="text-slate-500 font-bold uppercase tracking-wider">Raw Pipeline Response:</div>
                  <pre className="whitespace-pre-wrap">{JSON.stringify(scanResult, null, 2)}</pre>
                </motion.div>
              )}
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
};
