import React, { useState, useEffect } from 'react';
import { History, ShieldAlert, Download, ChevronLeft, ChevronRight, FileText, Globe, MessageSquare, Mail, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../lib/api';

export const HistoryPage = ({ onSelectScan }) => {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedScanModal, setSelectedScanModal] = useState(null);

  const fetchHistory = async (pageNum = 1) => {
    setLoading(true);
    try {
      const res = await apiRequest(`/scan/history?page=${pageNum}&limit=8`);
      if (res.ok) {
        const data = await res.json();
        setScans(data.scans || []);
        setTotalPages(data.pagination?.totalPages || 1);
      }
    } catch (e) {
      console.error('Fetch history error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory(page);
  }, [page]);

  const handleDownloadPDF = async (scanId) => {
    try {
      const res = await apiRequest(`/report/${scanId}`, { method: 'GET' });
      if (!res.ok) throw new Error('PDF report generation failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `PhishGuard_Security_Report_${scanId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (e) {
      alert('Error downloading PDF report: ' + e.message);
    }
  };

  const getVerdictBadge = (verdict, score) => {
    if (score >= 60) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-rose-500/20 text-rose-400 border border-rose-500/30">
          {verdict}
        </span>
      );
    }
    if (score >= 25) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-amber-500/20 text-amber-400 border border-amber-500/30">
          {verdict}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
        {verdict}
      </span>
    );
  };

  const getTypeIcon = (type) => {
    if (type === 'url') return <Globe className="w-4 h-4 text-sky-400" />;
    if (type === 'sms') return <MessageSquare className="w-4 h-4 text-purple-400" />;
    return <Mail className="w-4 h-4 text-amber-400" />;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 flex items-center space-x-2">
            <History className="w-6 h-6 text-amber-500" />
            <span>Scan Audit Trail</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Historical records of evaluated URLs, SMS payloads, and Email headers
          </p>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-500 text-xs font-mono space-y-2">
          <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p>Retrieving user security audit logs...</p>
        </div>
      ) : scans.length === 0 ? (
        <div className="p-12 text-center bg-slate-900/60 border border-slate-800 rounded-2xl text-slate-400 text-xs">
          No security scan logs recorded yet. Submit a payload from the Scanner tab to get started!
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3">
            {scans.map((scan) => (
              <div
                key={scan._id || scan.id}
                className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 soc-glass"
              >
                <div className="flex items-start space-x-3 max-w-2xl">
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 shrink-0">
                    {getTypeIcon(scan.inputType)}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="text-[10px] font-mono text-slate-400 uppercase font-bold px-1.5 py-0.5 rounded bg-slate-800">
                        {scan.inputType}
                      </span>
                      {getVerdictBadge(scan.verdict, scan.riskScore)}
                      <span className="text-[10px] text-slate-500 font-mono">
                        {new Date(scan.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs font-mono text-slate-200 line-clamp-1 truncate max-w-lg">
                      {scan.input}
                    </p>
                    <p className="text-[11px] text-slate-400 line-clamp-1 italic">
                      "{scan.explanation}"
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0 self-end sm:self-auto">
                  <button
                    onClick={() => setSelectedScanModal(scan)}
                    className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 text-xs font-semibold border border-slate-800 transition-all"
                  >
                    View Details
                  </button>
                  <button
                    onClick={() => handleDownloadPDF(scan._id || scan.id)}
                    title="Download PDF Security Report"
                    className="p-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 transition-all"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t border-slate-800">
              <span className="text-xs text-slate-500 font-mono">
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center space-x-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 disabled:opacity-40 flex items-center space-x-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 disabled:opacity-40 flex items-center space-x-1"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Detail View */}
      {selectedScanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-2xl w-full max-h-[85vh] overflow-y-auto space-y-6 soc-amber-glow">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-amber-500" />
                <h3 className="text-base font-bold text-slate-100">Scan Details - #{selectedScanModal._id || selectedScanModal.id}</h3>
              </div>
              <button
                onClick={() => setSelectedScanModal(null)}
                className="text-xs text-slate-400 hover:text-slate-100 font-mono bg-slate-800 px-2 py-1 rounded"
              >
                Close (ESC)
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 font-mono text-slate-200">
                <span className="text-slate-500 font-bold block mb-1">Payload Input:</span>
                <p className="whitespace-pre-wrap break-all">{selectedScanModal.input}</p>
              </div>

              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-mono">Verdict Classification:</span>
                  {getVerdictBadge(selectedScanModal.verdict, selectedScanModal.riskScore)}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-mono">Aggregate Risk Score:</span>
                  <span className="font-bold text-amber-400">{selectedScanModal.riskScore}/100</span>
                </div>
                <p className="text-slate-300 italic pt-2 border-t border-slate-800">
                  "{selectedScanModal.explanation}"
                </p>
              </div>

              {/* Agent Breakdown */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-200 uppercase font-mono text-[11px]">Multi-Agent Telemetry:</h4>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between font-bold text-sky-400">
                    <span>1. Structure Agent</span>
                    <span>Score: {selectedScanModal.agentResults?.structure?.score || 0}/100</span>
                  </div>
                  <ul className="pl-4 list-disc text-slate-300 text-[11px]">
                    {(selectedScanModal.agentResults?.structure?.riskIndicators || []).map((ind, i) => (
                      <li key={i}>{ind}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between font-bold text-purple-400">
                    <span>2. Content Agent</span>
                    <span>Score: {selectedScanModal.agentResults?.content?.score || 0}/100</span>
                  </div>
                  <ul className="pl-4 list-disc text-slate-300 text-[11px]">
                    {(selectedScanModal.agentResults?.content?.riskIndicators || []).map((ind, i) => (
                      <li key={i}>{ind}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between font-bold text-amber-400">
                    <span>3. Reputation Agent</span>
                    <span>Score: {selectedScanModal.agentResults?.reputation?.score || 0}/100</span>
                  </div>
                  <ul className="pl-4 list-disc text-slate-300 text-[11px]">
                    {(selectedScanModal.agentResults?.reputation?.riskIndicators || []).map((ind, i) => (
                      <li key={i}>{ind}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800">
              <button
                onClick={() => handleDownloadPDF(selectedScanModal._id || selectedScanModal.id)}
                className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs flex items-center space-x-2 hover:bg-amber-400"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF Security Report</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
