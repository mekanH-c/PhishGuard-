import React, { useEffect, useState } from 'react';
import { Search, Terminal, History, BarChart3, ShieldAlert, X } from 'lucide-react';

export const CommandPalette = ({ isOpen, onClose, onSelectOption }) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else onClose(true); // Toggle open
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const options = [
    {
      id: 'scan-url',
      title: 'Analyze New URL Payload',
      subtitle: 'Submit suspicious URL for multi-agent inspection',
      icon: Terminal,
      action: () => onSelectOption('dashboard', { type: 'url' }),
    },
    {
      id: 'scan-sms',
      title: 'Analyze SMS / Smishing Text',
      subtitle: 'Scan text message for social engineering markers',
      icon: ShieldAlert,
      action: () => onSelectOption('dashboard', { type: 'sms' }),
    },
    {
      id: 'scan-email',
      title: 'Analyze Email Body',
      subtitle: 'Scan raw email header & content for credential harvest',
      icon: Terminal,
      action: () => onSelectOption('dashboard', { type: 'email' }),
    },
    {
      id: 'nav-history',
      title: 'View Past Scan Logs',
      subtitle: 'Browse paginated audit trail of previous analyses',
      icon: History,
      action: () => onSelectOption('history'),
    },
    {
      id: 'nav-trends',
      title: 'Open Public Threat Intelligence Trends',
      subtitle: 'Explore aggregate phishing/smishing visual charts',
      icon: BarChart3,
      action: () => onSelectOption('trends'),
    },
  ];

  const filteredOptions = options.filter(
    (opt) =>
      opt.title.toLowerCase().includes(query.toLowerCase()) ||
      opt.subtitle.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden soc-amber-glow">
        {/* Search Input Header */}
        <div className="flex items-center px-4 py-3.5 border-b border-slate-800 bg-slate-950/60">
          <Search className="w-5 h-5 text-amber-500 mr-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or search scanner actions..."
            className="w-full bg-transparent text-slate-100 placeholder-slate-500 text-sm focus:outline-none font-mono"
            autoFocus
          />
          <button
            onClick={() => onClose()}
            className="p-1 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Options List */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filteredOptions.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">No matching commands found</div>
          ) : (
            filteredOptions.map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  onClick={() => {
                    opt.action();
                    onClose();
                  }}
                  className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-800/80 transition-all text-left group"
                >
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-lg bg-slate-800 text-amber-400 group-hover:bg-amber-500 group-hover:text-slate-950 transition-all">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-200 group-hover:text-amber-300">{opt.title}</p>
                      <p className="text-[11px] text-slate-400">{opt.subtitle}</p>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono group-hover:text-slate-400">Select &rarr;</span>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 bg-slate-950 border-t border-slate-800 text-[10px] text-slate-500 flex justify-between items-center font-mono">
          <span>Navigate with mouse or arrow keys</span>
          <span>ESC to exit</span>
        </div>
      </div>
    </div>
  );
};
