import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { CommandPalette } from './components/CommandPalette';
import { DashboardPage } from './pages/DashboardPage';
import { HistoryPage } from './pages/HistoryPage';
import { PublicTrendsPage } from './pages/PublicTrendsPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

const AppContent = () => {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'history' | 'trends' | 'login' | 'register'
  const [cmdPaletteOpen, setCmdPaletteOpen] = useState(false);
  const [dashboardInputType, setDashboardInputType] = useState('url');

  const handleCommandPaletteSelect = (tab, params) => {
    setActiveTab(tab);
    if (params?.type) {
      setDashboardInputType(params.type);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#07090e] flex items-center justify-center text-slate-500 font-mono text-xs">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
          <span>Initializing Security Telemetry...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 scanlines flex flex-col font-sans">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenCmdPalette={() => setCmdPaletteOpen(true)}
      />

      <CommandPalette
        isOpen={cmdPaletteOpen}
        onClose={() => setCmdPaletteOpen(false)}
        onSelectOption={handleCommandPaletteSelect}
      />

      <main className="flex-1 pb-16">
        {activeTab === 'dashboard' && <DashboardPage initialInputType={dashboardInputType} />}
        {activeTab === 'history' && <HistoryPage />}
        {activeTab === 'trends' && <PublicTrendsPage />}
        {activeTab === 'login' && (
          <LoginPage
            onSwitchToRegister={() => setActiveTab('register')}
            onLoginSuccess={() => setActiveTab('dashboard')}
          />
        )}
        {activeTab === 'register' && (
          <RegisterPage
            onSwitchToLogin={() => setActiveTab('login')}
            onRegisterSuccess={() => setActiveTab('dashboard')}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#05070a] py-6 px-4 text-center text-xs text-slate-500 font-mono">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>PhishGuard AI Telemetry Engine Online &bull; v1.0.0</span>
          </div>
          <div>
            Powered by Groq API (llama-3.3-70b-versatile) Multi-Agent AI
          </div>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
