'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Activity, Cpu, MemoryStick, HardDrive, Wifi, Server, ShieldAlert, ShieldCheck,
  CheckCircle2, XCircle, RefreshCw, LogOut, MonitorSmartphone, Gauge,
} from 'lucide-react';
import type { ArgusMode } from '@/components/three/ArgusCore';

const ArgusCore = dynamic(() => import('@/components/three/ArgusCore'), { ssr: false, loading: () => null });

// ---- types (subset of /lib/map shapes) ----
type Summary = {
  totalDevices: number; onlineDevices: number; offlineDevices: number;
  averageHealthScore: number; totalIssues: number; criticalIssues: number; highIssues: number;
};
type FleetMetrics = { avgCpu: number; avgRam: number; avgDisk: number; avgNetwork: number; totalProcesses: number };
type Device = {
  deviceId: string; hostname: string; isOnline: boolean; healthScore: number;
  issues: { severity: string }[]; metrics: { cpu: number; ram: number; disk: number } | null;
};
type HistoryItem = { actionType: string; status: string; output?: string; completedAt?: string };

const fetchJSON = async (url: string) => {
  const r = await fetch(url, { cache: 'no-store' });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
};

export default function ArgusDashboard() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [metrics, setMetrics] = useState<FleetMetrics | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, d, h] = await Promise.all([
        fetchJSON('/api/dashboard/summary'),
        fetchJSON('/api/dashboard/devices'),
        fetchJSON('/api/remediation/history'),
      ]);
      setSummary(s.summary); setMetrics(s.fleetMetrics);
      setDevices(d.devices ?? []); setHistory(h.history ?? []);
    } catch { /* transient */ }
    finally { setReady(true); }
  }, []);

  useEffect(() => { load(); const id = setInterval(load, 5000); return () => clearInterval(id); }, [load]);

  // Core color reacts to real fleet state.
  const mode: ArgusMode = useMemo(() => {
    if (!summary) return 'idle';
    if (summary.criticalIssues > 0) return 'threat';
    if (summary.totalIssues > 0) return 'scan';
    return 'idle';
  }, [summary]);

  const online = summary?.onlineDevices ?? 0;
  const total = summary?.totalDevices ?? 0;

  const logout = async () => {
    try { await fetch('/api/auth/logout', { method: 'POST' }); } catch {}
    window.location.href = '/login';
  };

  return (
    <main className="min-h-[100dvh] bg-argus-obsidian text-white">
      {/* faint grid backdrop */}
      <div className="pointer-events-none fixed inset-0" style={{
        backgroundImage: 'linear-gradient(rgba(37,232,200,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(37,232,200,0.04) 1px, transparent 1px)',
        backgroundSize: '52px 52px',
      }} />

      {/* Top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-white/[0.06] bg-argus-obsidian/80 px-4 py-3 backdrop-blur-xl sm:px-6">
        <div className="flex items-center gap-3">
          <span className="text-sm font-black tracking-[0.3em]">ARGUS</span>
          <span className="hidden text-[0.65rem] uppercase tracking-[0.3em] text-white/40 sm:inline">Command Center</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-xs text-white/60">
            <span className={`h-2 w-2 rounded-full ${online > 0 ? 'bg-argus-teal' : 'bg-white/30'}`}
              style={online > 0 ? { boxShadow: '0 0 8px #25E8C8' } : {}} />
            {online}/{total} online
          </span>
          <button onClick={load} aria-label="Refresh" className="rounded-lg p-2 text-white/60 hover:bg-white/5"><RefreshCw className="h-4 w-4" aria-hidden="true" /></button>
          <button onClick={logout} aria-label="Sign out" className="rounded-lg p-2 text-white/60 hover:bg-white/5"><LogOut className="h-4 w-4" aria-hidden="true" /></button>
        </div>
      </header>

      <div className="relative z-10 mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
        {/* ===== Command core + fleet vitals ===== */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Panel className="lg:col-span-7">
            <PanelHead icon={Gauge} label="Command Core" accent="#25E8C8" />
            <div className="relative h-72">
              <ArgusCore mode={mode} />
              <div className="pointer-events-none absolute inset-x-0 bottom-2 text-center">
                <p className="text-[0.65rem] uppercase tracking-[0.4em]"
                  style={{ color: mode === 'threat' ? '#FF3D71' : mode === 'scan' ? '#FFB347' : '#25E8C8' }}>
                  {mode === 'threat' ? 'Threats detected' : mode === 'scan' ? 'Anomalies present' : 'All systems nominal'}
                </p>
              </div>
            </div>
          </Panel>

          <Panel className="lg:col-span-5">
            <PanelHead icon={Activity} label="Fleet Vitals" accent="#8B7BFF" />
            <div className="space-y-4 py-2">
              <Vital icon={Cpu} label="CPU" value={metrics?.avgCpu ?? 0} unit="%" />
              <Vital icon={MemoryStick} label="Memory" value={metrics?.avgRam ?? 0} unit="%" />
              <Vital icon={HardDrive} label="Disk" value={metrics?.avgDisk ?? 0} unit="%" />
              <Vital icon={Wifi} label="Network" value={metrics?.avgNetwork ?? 0} unit="ms" max={300} />
            </div>
          </Panel>
        </div>

        {/* ===== KPI row ===== */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat icon={Server} label="Devices" value={total} color="#25E8C8" />
          <Stat icon={MonitorSmartphone} label="Online" value={online} color="#36F1A6" />
          <Stat icon={ShieldAlert} label="Critical issues" value={summary?.criticalIssues ?? 0} color="#FF3D71" />
          <Stat icon={ShieldCheck} label="Avg health" value={summary?.averageHealthScore ?? 0} suffix="%" color="#FFB347" />
        </div>

        {/* ===== Devices + Remediation ===== */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel>
            <PanelHead icon={Server} label="Devices" accent="#25E8C8" />
            <div className="divide-y divide-white/[0.04]">
              {devices.length === 0 ? (
                <Empty ready={ready} text="No devices reporting yet. Install the ARGUS agent to begin." />
              ) : devices.map((d) => {
                const crit = d.issues?.filter((i) => i.severity === 'critical' || i.severity === 'high').length ?? 0;
                return (
                  <div key={d.deviceId} className="flex items-center gap-3 py-3">
                    <span className={`h-2 w-2 flex-shrink-0 rounded-full ${d.isOnline ? 'bg-argus-teal' : 'bg-white/25'}`}
                      style={d.isOnline ? { boxShadow: '0 0 8px #25E8C8' } : {}} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">{d.hostname}</p>
                      <p className="text-xs text-white/45">{d.isOnline ? 'Online' : 'Offline'}{crit > 0 ? ` · ${crit} issue${crit > 1 ? 's' : ''}` : ''}</p>
                    </div>
                    <HealthPill score={d.healthScore ?? 0} />
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel>
            <PanelHead icon={Activity} label="Remediation Activity" accent="#36F1A6" />
            <div className="divide-y divide-white/[0.04]">
              {history.length === 0 ? (
                <Empty ready={ready} text="No remediations yet." />
              ) : history.slice(0, 8).map((h, i) => (
                <div key={i} className="flex items-center gap-3 py-3">
                  {h.status === 'completed'
                    ? <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-argus-teal" aria-hidden="true" />
                    : <XCircle className="h-4 w-4 flex-shrink-0 text-argus-threat" aria-hidden="true" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-white">{h.actionType?.replace(/_/g, ' ')}</p>
                    {h.output ? <p className="truncate text-xs text-white/45">{h.output}</p> : null}
                  </div>
                  <span className="flex-shrink-0 text-xs tabular-nums text-white/40">
                    {h.completedAt ? new Date(h.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                  </span>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <p className="pt-2 text-center text-[0.65rem] uppercase tracking-[0.4em] text-white/25">ARGUS V2.0 preview · Phase 2 command center</p>
      </div>
    </main>
  );
}

// ---------------- small UI atoms ----------------
function Panel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-white/[0.06] bg-argus-panel/60 p-5 backdrop-blur-sm ${className}`}>
      {children}
    </section>
  );
}

function PanelHead({ icon: Icon, label, accent }: { icon: React.ComponentType<{ className?: string }>; label: string; accent: string }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <Icon className="h-4 w-4" />
      <h2 className="text-sm font-semibold text-white">{label}</h2>
      <span className="ml-auto h-1.5 w-1.5 rounded-full" style={{ background: accent, boxShadow: `0 0 8px ${accent}` }} />
    </div>
  );
}

function Vital({ icon: Icon, label, value, unit, max = 100 }: { icon: React.ComponentType<{ className?: string }>; label: string; value: number; unit: string; max?: number }) {
  const pct = Math.min(100, (value / max) * 100);
  const color = pct > 85 ? '#FF3D71' : pct > 65 ? '#FFB347' : '#25E8C8';
  return (
    <div className="flex items-center gap-3">
      <Icon className="h-4 w-4 flex-shrink-0 text-white/50" />
      <span className="w-16 flex-shrink-0 text-xs text-white/60">{label}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
        <motion.div className="h-full rounded-full" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6 }} style={{ background: color }} />
      </div>
      <span className="w-12 flex-shrink-0 text-right text-sm font-mono tabular-nums text-white">{Math.round(value)}<span className="text-xs text-white/40">{unit}</span></span>
    </div>
  );
}

function Stat({ icon: Icon, label, value, color, suffix = '' }: { icon: React.ComponentType<{ className?: string }>; label: string; value: number; color: string; suffix?: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-argus-panel/60 p-4">
      <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full opacity-20 blur-2xl" style={{ background: color }} />
      <span className="flex h-9 w-9 items-center justify-center rounded-xl border" style={{ color, background: `${color}1a`, borderColor: `${color}33` }}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="mt-3 text-2xl font-extrabold tabular-nums text-white">{value}{suffix}</div>
      <div className="mt-0.5 text-xs text-white/55">{label}</div>
    </div>
  );
}

function HealthPill({ score }: { score: number }) {
  const color = score >= 80 ? '#25E8C8' : score >= 50 ? '#FFB347' : '#FF3D71';
  return (
    <span className="flex-shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums" style={{ color, background: `${color}1a` }}>
      {Math.round(score)}%
    </span>
  );
}

function Empty({ ready, text }: { ready: boolean; text: string }) {
  return <p className="py-8 text-center text-sm text-white/40">{ready ? text : 'Loading…'}</p>;
}
