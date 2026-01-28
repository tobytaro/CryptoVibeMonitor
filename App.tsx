
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { MarketReport } from './types';
import { analyzeMarketSentiment } from './services/geminiService';
import Gauge from './components/Gauge';

const CACHE_KEY = 'crypto_vibe_report_cache';
const CACHE_TTL = 3 * 60 * 60 * 1000; // 3 hours

const App: React.FC = () => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<MarketReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'auto' | 'manual'>('auto');
  const checkIntervalRef = useRef<number | null>(null);

  const saveToCache = (data: MarketReport) => {
    const reportWithTimestamp = { ...data, timestamp: Date.now() };
    localStorage.setItem(CACHE_KEY, JSON.stringify(reportWithTimestamp));
    setReport(reportWithTimestamp);
  };

  const getFromCache = (): MarketReport | null => {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return null;
    try {
      const parsed: MarketReport = JSON.parse(cached);
      if (parsed.timestamp && Date.now() - parsed.timestamp < CACHE_TTL) {
        return parsed;
      }
    } catch (e) {
      console.error("Cache parsing error", e);
    }
    return null;
  };

  const handleAnalyze = useCallback(async (manualInput?: string, force: boolean = false) => {
    // Check cache only for automatic mode and if not forced
    if (!manualInput && !force) {
      const cached = getFromCache();
      if (cached) {
        setReport(cached);
        return;
      }
    }

    setLoading(true);
    setError(null);
    try {
      const result = await analyzeMarketSentiment(manualInput);
      if (!manualInput) {
        saveToCache(result);
      } else {
        setReport(result);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || '分析失败，请检查网络连接或 API 配置。');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleModeChange = (newMode: 'auto' | 'manual') => {
    setMode(newMode);
    setError(null);
    if (newMode === 'manual') {
      setReport(null); // Clear report to enter manual mode fresh
    } else {
      const cached = getFromCache();
      if (cached) {
        setReport(cached);
      } else {
        handleAnalyze();
      }
    }
  };

  useEffect(() => {
    if (mode === 'auto') {
      const cached = getFromCache();
      if (cached) {
        setReport(cached);
      } else if (!loading) {
        handleAnalyze();
      }

      checkIntervalRef.current = window.setInterval(() => {
        const currentCached = getFromCache();
        if (!currentCached && !loading) {
          handleAnalyze();
        }
      }, 60000); // Check expiry every minute
    } else {
      if (checkIntervalRef.current) clearInterval(checkIntervalRef.current);
    }

    return () => {
      if (checkIntervalRef.current) clearInterval(checkIntervalRef.current);
    };
  }, [mode, handleAnalyze, loading]);

  const formatTime = (ts?: number) => {
    if (!ts) return '';
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col items-center bg-[#050505] text-zinc-100">
      {/* Navigation / Header */}
      <header className="w-full max-w-2xl text-center mb-8">
        <div className="flex justify-center mb-6">
          <div className="bg-zinc-900 border border-zinc-800 p-1 rounded-xl flex shadow-lg">
            <button 
              onClick={() => handleModeChange('auto')}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 ${mode === 'auto' ? 'bg-zinc-800 text-emerald-400 shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              <span className={`w-2 h-2 rounded-full ${mode === 'auto' ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-700'}`}></span>
              自动全网扫描
            </button>
            <button 
              onClick={() => handleModeChange('manual')}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 ${mode === 'manual' ? 'bg-zinc-800 text-blue-400 shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
              手动深度录入
            </button>
          </div>
        </div>

        <h1 className="text-5xl font-black tracking-tighter mb-2 bg-gradient-to-b from-white via-zinc-200 to-zinc-600 bg-clip-text text-transparent">
          VIBE MONITOR
        </h1>
        <p className="text-zinc-500 text-sm font-medium tracking-wide uppercase">
          Behavioral Intelligence Consensus Engine
        </p>
      </header>

      <main className="w-full max-w-2xl space-y-6">
        {/* Manual Input Form */}
        {mode === 'manual' && !report && !loading && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-300">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-blue-500">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              </span>
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">提供特定市场背景进行深度分析</h3>
            </div>
            <textarea
              className="w-full h-40 bg-zinc-950 border border-zinc-800 rounded-2xl p-4 text-zinc-100 placeholder-zinc-700 focus:outline-none focus:ring-1 focus:ring-blue-500/50 transition-all resize-none mb-6 text-sm leading-relaxed"
              placeholder="粘贴推特讨论、大户地址动向或新闻稿摘要..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button
              onClick={() => handleAnalyze(input)}
              disabled={loading || !input.trim()}
              className={`w-full py-4 rounded-2xl font-black uppercase tracking-widest transition-all ${
                loading || !input.trim()
                  ? 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-500 text-white shadow-[0_10px_30px_-10px_rgba(37,99,235,0.4)]'
              }`}
            >
              运行深度分析
            </button>
          </div>
        )}

        {/* Loading Shell */}
        {loading && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-16 flex flex-col items-center justify-center space-y-6 shadow-2xl">
            <div className="relative w-20 h-20">
              <div className="absolute inset-0 rounded-full border-[3px] border-zinc-800"></div>
              <div className="absolute inset-0 rounded-full border-t-[3px] border-emerald-500 animate-spin"></div>
              <div className="absolute inset-4 rounded-full border-[1px] border-emerald-500/20 animate-pulse"></div>
            </div>
            <div className="text-center space-y-2">
              <p className="text-emerald-500 font-black mono text-sm tracking-widest uppercase">
                {mode === 'auto' ? 'Scanning Mainstream & Social Intelligence...' : 'Processing Manual Signal...'}
              </p>
              <p className="text-zinc-600 text-[10px] mono">Synthesizing consensus layer via Gemini-3-Flash</p>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 text-red-400 text-xs font-bold flex items-center justify-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            {error}
          </div>
        )}

        {/* Intelligence Report Card */}
        {report && !loading && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl animate-in fade-in slide-in-from-bottom-6 duration-700">
            <div className="bg-zinc-800/30 px-6 py-4 border-b border-zinc-800 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <span className={`w-2 h-2 rounded-full ${mode === 'auto' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]' : 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]'}`}></span>
                <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">
                  {mode === 'auto' ? 'Automated Periodic Intel' : 'Manual Signal Analysis'}
                </span>
              </div>
              <div className="flex items-center gap-4">
                {report.timestamp && mode === 'auto' && (
                  <div className="flex flex-col items-end">
                    <span className="text-[9px] text-zinc-600 font-bold uppercase tracking-tighter">Last Scan</span>
                    <span className="text-[10px] text-zinc-400 mono font-bold">{formatTime(report.timestamp)}</span>
                  </div>
                )}
                <button 
                  onClick={() => handleAnalyze(mode === 'manual' ? input : undefined, true)}
                  className="p-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-zinc-500 hover:text-white transition-all group"
                  title="Force Refresh"
                >
                  <svg className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
                </button>
              </div>
            </div>
            
            <div className="p-10">
              <div className="flex flex-col items-center mb-10">
                <Gauge value={report.vibeIndex} />
                <div className="mt-6 text-center">
                  <h2 className="text-3xl font-black uppercase tracking-tighter text-white">
                    {report.label}
                  </h2>
                  <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-[0.2em] mt-1">Market Sentiment State</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
                <section>
                  <h3 className="flex items-center text-zinc-600 text-[10px] font-black uppercase tracking-widest mb-4">
                    <span className="w-1 h-3 bg-zinc-700 mr-2"></span>
                    核心驱动力 (Key Drivers)
                  </h3>
                  <div className="space-y-3">
                    {report.drivers.map((driver, idx) => (
                      <div key={idx} className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800/40 text-zinc-300 text-xs font-semibold leading-relaxed shadow-inner">
                        <span className="text-zinc-600 mr-2">0{idx + 1}</span> {driver}
                      </div>
                    ))}
                  </div>
                </section>

                <section>
                  <h3 className="flex items-center text-zinc-600 text-[10px] font-black uppercase tracking-widest mb-4">
                    <span className="w-1 h-3 bg-zinc-700 mr-2"></span>
                    极简策略 (Verdict)
                  </h3>
                  <div className="bg-[#0a0a0a] border border-zinc-800 p-6 rounded-2xl italic text-zinc-100 text-sm leading-relaxed relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-30 transition-opacity">
                      <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 24 24"><path d="M14.017 21L14.017 18C14.017 16.8954 14.9124 16 16.017 16H19.017C19.5693 16 20.017 15.5523 20.017 15V9C20.017 8.44772 19.5693 8 19.017 8H16.017C15.4647 8 15.017 8.44772 15.017 9V12C15.017 12.5523 14.5693 13 14.017 13H11.017C10.4647 13 10.017 12.5523 10.017 12V9C10.017 8.44772 10.4647 8 11.017 8H14.017C14.5693 8 15.017 7.55228 15.017 7V4C15.017 3.44772 14.5693 3 14.017 3H11.017C10.4647 3 10.017 3.44772 10.017 4V5C10.017 5.55228 9.56929 6 9.01699 6H6.01699C5.46471 6 5.01699 6.44772 5.01699 7V13C5.01699 13.5523 5.46471 14 6.01699 14H9.01699C9.56929 14 10.017 14.4477 10.017 15V21H14.017Z" /></svg>
                    </div>
                    <span className="relative z-10 font-medium">"{report.snapshot}"</span>
                  </div>
                </section>
              </div>

              {/* Intelligence Source Grounding */}
              {report.sources && report.sources.length > 0 && (
                <section className="pt-8 border-t border-zinc-800/60">
                   <h3 className="flex items-center text-zinc-600 text-[10px] font-black uppercase tracking-widest mb-4">
                    🔗 证据链 (Grounding Intel)
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {report.sources.map((source, idx) => (
                      <a 
                        key={idx}
                        href={source.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] bg-zinc-950 hover:bg-zinc-800 text-zinc-500 hover:text-white px-3 py-1.5 rounded-xl border border-zinc-800/60 transition-all truncate max-w-[180px] font-bold"
                        title={source.title}
                      >
                        {source.title}
                      </a>
                    ))}
                  </div>
                </section>
              )}
            </div>

            <footer className="bg-zinc-950/80 p-4 border-t border-zinc-800 flex justify-between items-center px-10">
              <span className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest italic">Signal Persistence Active</span>
              <p className="text-[9px] text-zinc-700 font-bold uppercase tracking-tighter">
                Disclaimer: Analysis provided for educational purposes. Not financial advice.
              </p>
            </footer>
          </div>
        )}
      </main>

      <footer className="mt-auto py-12 text-zinc-900 text-[10px] font-black tracking-[0.4em] uppercase text-center w-full max-w-2xl border-t border-zinc-900/40">
        <p>Behavioral Quant Lab // Tier-1 Logic Gateway</p>
      </footer>
    </div>
  );
};

export default App;
