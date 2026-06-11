'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell,
} from 'recharts';
import {
  Activity, Cpu, MemoryStick, HardDrive, Wifi, Server, ShieldAlert, ShieldCheck,
  CheckCircle2, XCircle, RefreshCw, LogOut, MonitorSmartphone, Gauge, BarChart3, Settings2,
  Gamepad2, Menu, ArrowLeft, Zap, ChevronRight, AlertTriangle, Wrench,
} from 'lucide-react';
import type { ArgusMode } from '@/components/three/ArgusCore';
import RemediationModal from '@/components/argus/RemediationModal';
import ThreatDefense from '@/components/game/ThreatDefense';
import { ARGUS_REMEDIATIONS, issueToActionType } from '@/lib/argus-remediations';

const ArgusCore = dynamic(() => import('@/components/three/ArgusCore'), { ssr: false, loading: () => null });

// ---------- types ----------
type Issue = { id?: string; title?: string; description?: string; severity?: string; category?: string };
type Device = {
  deviceId: string; hostname: string; username?: string; osVersion?: string; processorName?: string;
  isOnline: boolean; healthScore: number; trustScore?: number; lastSeen?: string;
  issues: Issue[]; metrics: { cpu: number; ram: number; disk: number; network: number; activeProcesses?: number } | null;
  compliance?: { score: number; controls?: any[] };
};
type Summary = { totalDevices: number; onlineDevices: number; offlineDevices: number; averageHealthScore: number; totalIssues: number; criticalIssues: number; highIssues: number; mediumIssues: number; lowIssues: number };
type FleetMetrics = { avgCpu: number; avgRam: number; avgDisk: number; avgNetwork: number; totalProcesses: number };
type HistoryItem = { actionType: string; status: string; output?: string; completedAt?: string };
type Pending = { deviceId: string; deviceName: string; actionType: string };

const fetchJSON = async (url: string) => { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };

const NAV = [
  { id: 'overview', label: 'Command', icon: Gauge },
  { id: 'devices', label: 'Devices', icon: Server },
  { id: 'incidents', label: 'Incidents', icon: ShieldAlert },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'compliance', label: 'Compliance', icon: ShieldCheck },
  { id: 'defense', label: 'Defense Game', icon: Gamepad2 },
  { id: 'settings', label: 'Settings', icon: Settings2 },
] as const;
type ViewId = typeof NAV[number]['id'];

const SEV_COLOR: Record<string, string> = { critical: '#FF3D71', high: '#FFB347', medium: '#8B7BFF', low: '#25E8C8' };

export default function ArgusDashboard() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [metrics, setMetrics] = useState<FleetMetrics | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<ViewId>('overview');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [navOpen, setNavOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, d, h] = await Promise.all([
        fetchJSON('/api/dashboard/summary'), fetchJSON('/api/dashboard/devices'), fetchJSON('/api/remediation/history'),
      ]);
      setSummary(s.summary); setMetrics(s.fleetMetrics); setDevices(d.devices ?? []); setHistory(h.history ?? []);
    } catch { /* transient */ } finally { setReady(true); }
  }, []);
  useEffect(() => { load(); const id = setInterval(load, 5000); return () => clearInterval(id); }, [load]);

  const mode: ArgusMode = useMemo(() => {
    if (!summary) return 'idle';
    if (summary.criticalIssues > 0) return 'threat';
    if (summary.totalIssues > 0) return 'scan';
    return 'idle';
  }, [summary]);

  const online = summary?.onlineDevices ?? 0;
  const total = summary?.totalDevices ?? 0;
  const selected = devices.find((d) => d.deviceId === selectedId) || null;
  const allIssues = useMemo(() => devices.flatMap((d) => (d.issues || []).map((i) => ({ ...i, deviceId: d.deviceId, hostname: d.hostname }))), [devices]);

  const openFix = (deviceId: string, deviceName: string, actionType: string) => setPending({ deviceId, deviceName, actionType });
  const logout = async () => { try { await fetch('/api/auth/logout', { method: 'POST' }); } catch {} window.location.href = '/login'; };
  const go = (v: ViewId) => { setView(v); setSelectedId(null); setNavOpen(false); };

  const SidebarBody = (
    <nav className="flex h-full w-60 flex-col rounded-2xl border border-white/[0.06] bg-argus-panel/70 p-3 backdrop-blur-xl">
      <div className="px-2 py-3">
        <span className="text-base font-black tracking-[0.3em] text-white">ARGUS</span>
      </div>
      <div className="mt-2 flex-1 space-y-1">
        {NAV.map((n) => {
          const Icon = n.icon; const active = view === n.id;
          return (
            <button key={n.id} onClick={() => go(n.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${active ? 'bg-argus-teal/10 text-argus-teal border border-argus-teal/20' : 'text-white/60 hover:bg-white/5 hover:text-white'}`}>
              <Icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />{n.label}
            </button>
          );
        })}
      </div>
      <button onClick={logout} className="mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/50 hover:bg-white/5 hover:text-white">
        <LogOut className="h-5 w-5" aria-hidden="true" />Sign out
      </button>
    </nav>
  );

  return (
    <div className="flex min-h-[100dvh] bg-argus-obsidian text-white">
      <div className="pointer-events-none fixed inset-0" style={{ backgroundImage: 'linear-gradient(rgba(37,232,200,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(37,232,200,0.04) 1px, transparent 1px)', backgroundSize: '52px 52px' }} />

      {/* desktop sidebar */}
      <aside className="relative z-20 hidden p-4 lg:block">{SidebarBody}</aside>

      {/* mobile drawer */}
      <AnimatePresence>
        {navOpen && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setNavOpen(false)} aria-hidden="true" />
            <motion.div className="fixed left-0 top-0 bottom-0 z-50 p-3 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation"
              initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: 'spring', stiffness: 380, damping: 36 }}>{SidebarBody}</motion.div>
          </>
        )}
      </AnimatePresence>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* top bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-white/[0.06] bg-argus-obsidian/80 px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setNavOpen(true)} aria-label="Open navigation" className="rounded-lg p-2 text-white/60 hover:bg-white/5 lg:hidden"><Menu className="h-5 w-5" aria-hidden="true" /></button>
            <h1 className="text-sm font-semibold capitalize text-white">{NAV.find((n) => n.id === view)?.label}</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-xs text-white/60">
              <span className={`h-2 w-2 rounded-full ${online > 0 ? 'bg-argus-teal' : 'bg-white/30'}`} style={online > 0 ? { boxShadow: '0 0 8px #25E8C8' } : {}} />{online}/{total} online
            </span>
            <button onClick={load} aria-label="Refresh" className="rounded-lg p-2 text-white/60 hover:bg-white/5"><RefreshCw className="h-4 w-4" aria-hidden="true" /></button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 sm:p-6">
          {view === 'overview' && <Overview mode={mode} summary={summary} metrics={metrics} devices={devices} history={history} ready={ready} onSelect={(id) => { setSelectedId(id); setView('devices'); }} />}
          {view === 'devices' && (selected
            ? <DeviceDetail device={selected} onBack={() => setSelectedId(null)} onFix={openFix} />
            : <DevicesView devices={devices} ready={ready} onSelect={setSelectedId} />)}
          {view === 'incidents' && <Incidents issues={allIssues} ready={ready} onFix={openFix} />}
          {view === 'analytics' && <Analytics summary={summary} metrics={metrics} devices={devices} />}
          {view === 'compliance' && <Compliance devices={devices} ready={ready} />}
          {view === 'defense' && <ThreatDefense />}
          {view === 'settings' && <SettingsView onLogout={logout} />}
          <p className="pt-2 text-center text-[0.65rem] uppercase tracking-[0.4em] text-white/25">ARGUS V2.0 · command center</p>
        </main>
      </div>

      {pending && <RemediationModal deviceId={pending.deviceId} deviceName={pending.deviceName} actionType={pending.actionType} onClose={() => setPending(null)} onDone={load} />}
    </div>
  );
}

// =================================================================== VIEWS

function Overview({ mode, summary, metrics, devices, history, ready, onSelect }: {
  mode: ArgusMode; summary: Summary | null; metrics: FleetMetrics | null; devices: Device[]; history: HistoryItem[]; ready: boolean; onSelect: (id: string) => void;
}) {
  return (
    <>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Panel className="lg:col-span-7">
          <PanelHead icon={Gauge} label="Command Core" accent="#25E8C8" />
          <div className="relative h-72">
            <ArgusCore mode={mode} />
            <div className="pointer-events-none absolute inset-x-0 bottom-2 text-center">
              <p className="text-[0.65rem] uppercase tracking-[0.4em]" style={{ color: mode === 'threat' ? '#FF3D71' : mode === 'scan' ? '#FFB347' : '#25E8C8' }}>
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
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={Server} label="Devices" value={summary?.totalDevices ?? 0} color="#25E8C8" />
        <Stat icon={MonitorSmartphone} label="Online" value={summary?.onlineDevices ?? 0} color="#36F1A6" />
        <Stat icon={ShieldAlert} label="Critical" value={summary?.criticalIssues ?? 0} color="#FF3D71" />
        <Stat icon={ShieldCheck} label="Avg health" value={summary?.averageHealthScore ?? 0} suffix="%" color="#FFB347" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHead icon={Server} label="Devices" accent="#25E8C8" />
          <div className="divide-y divide-white/[0.04]">
            {devices.length === 0 ? <Empty ready={ready} text="No devices reporting yet. Install the ARGUS agent to begin." />
              : devices.slice(0, 6).map((d) => <DeviceRow key={d.deviceId} d={d} onClick={() => onSelect(d.deviceId)} />)}
          </div>
        </Panel>
        <Panel>
          <PanelHead icon={Activity} label="Remediation Activity" accent="#36F1A6" />
          <div className="divide-y divide-white/[0.04]">
            {history.length === 0 ? <Empty ready={ready} text="No remediations yet." />
              : history.slice(0, 8).map((h, i) => <HistoryRow key={i} h={h} />)}
          </div>
        </Panel>
      </div>
    </>
  );
}

function DevicesView({ devices, ready, onSelect }: { devices: Device[]; ready: boolean; onSelect: (id: string) => void }) {
  if (devices.length === 0) return <Panel><Empty ready={ready} text="No devices reporting yet. Install the ARGUS agent to begin." /></Panel>;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {devices.map((d) => {
        const crit = d.issues?.filter((i) => i.severity === 'critical' || i.severity === 'high').length ?? 0;
        return (
          <button key={d.deviceId} onClick={() => onSelect(d.deviceId)} className="group rounded-2xl border border-white/[0.06] bg-argus-panel/60 p-5 text-left transition-colors hover:border-argus-teal/30">
            <div className="flex items-center justify-between">
              <span className={`h-2.5 w-2.5 rounded-full ${d.isOnline ? 'bg-argus-teal' : 'bg-white/25'}`} style={d.isOnline ? { boxShadow: '0 0 8px #25E8C8' } : {}} />
              <HealthPill score={d.healthScore ?? 0} />
            </div>
            <p className="mt-3 truncate font-semibold text-white">{d.hostname}</p>
            <p className="truncate text-xs text-white/45">{d.osVersion || 'Windows'}{d.username ? ` · ${d.username}` : ''}</p>
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className={crit > 0 ? 'text-argus-threat' : 'text-white/40'}>{crit > 0 ? `${crit} active issue${crit > 1 ? 's' : ''}` : 'Healthy'}</span>
              <ChevronRight className="h-4 w-4 text-white/30 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </div>
          </button>
        );
      })}
    </div>
  );
}

function DeviceDetail({ device, onBack, onFix }: { device: Device; onBack: () => void; onFix: (id: string, name: string, action: string) => void }) {
  const quick = ['temp_cleanup', 'disk_cleanup', 'dns_flush', 'memory_optimization'];
  return (
    <div className="space-y-6">
      <button onClick={onBack} className="flex items-center gap-2 text-sm text-white/60 hover:text-white"><ArrowLeft className="h-4 w-4" aria-hidden="true" />All devices</button>
      <div className="flex flex-wrap items-center gap-3">
        <span className={`h-3 w-3 rounded-full ${device.isOnline ? 'bg-argus-teal' : 'bg-white/25'}`} style={device.isOnline ? { boxShadow: '0 0 10px #25E8C8' } : {}} />
        <h2 className="text-2xl font-bold">{device.hostname}</h2>
        <HealthPill score={device.healthScore ?? 0} />
        <span className="text-xs text-white/40">{device.osVersion || 'Windows'}{device.processorName ? ` · ${device.processorName}` : ''}</span>
      </div>

      {device.metrics && (
        <Panel>
          <PanelHead icon={Activity} label="Live Telemetry" accent="#25E8C8" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <MetricTile label="CPU" value={device.metrics.cpu} unit="%" />
            <MetricTile label="Memory" value={device.metrics.ram} unit="%" />
            <MetricTile label="Disk" value={device.metrics.disk} unit="%" />
            <MetricTile label="Network" value={device.metrics.network} unit="ms" />
          </div>
        </Panel>
      )}

      <Panel>
        <PanelHead icon={ShieldAlert} label={`Issues (${device.issues?.length ?? 0})`} accent="#FF3D71" />
        {(!device.issues || device.issues.length === 0) ? <Empty ready text="No issues detected on this device." />
          : <div className="space-y-3">
            {device.issues.map((iss, i) => {
              const action = iss.severity ? issueToActionType(iss) : 'temp_cleanup';
              return (
                <div key={iss.id || i} className="flex flex-col gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><Sev sev={iss.severity} /><p className="truncate text-sm font-medium text-white">{iss.title}</p></div>
                    {iss.description ? <p className="mt-1 text-xs text-white/50">{iss.description}</p> : null}
                  </div>
                  <button onClick={() => onFix(device.deviceId, device.hostname, action)} className="flex flex-shrink-0 items-center gap-1.5 rounded-lg bg-argus-teal/10 px-3 py-2 text-xs font-semibold text-argus-teal hover:bg-argus-teal/20">
                    <Wrench className="h-3.5 w-3.5" aria-hidden="true" />Run fix
                  </button>
                </div>
              );
            })}
          </div>}
      </Panel>

      <Panel>
        <PanelHead icon={Zap} label="Quick Remediations" accent="#36F1A6" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {quick.map((id) => {
            const r = ARGUS_REMEDIATIONS.find((x) => x.id === id)!;
            return (
              <button key={id} onClick={() => onFix(device.deviceId, device.hostname, id)} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-left hover:border-argus-teal/30">
                <p className="text-sm font-semibold text-white">{r.label}</p>
                <p className="mt-0.5 text-xs text-white/45">{r.desc}</p>
              </button>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}

function Incidents({ issues, ready, onFix }: { issues: (Issue & { deviceId: string; hostname: string })[]; ready: boolean; onFix: (id: string, name: string, action: string) => void }) {
  const order: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
  const sorted = [...issues].sort((a, b) => (order[a.severity ?? 'low'] ?? 9) - (order[b.severity ?? 'low'] ?? 9));
  if (sorted.length === 0) return <Panel><Empty ready={ready} text="No active incidents. The fleet is healthy." /></Panel>;
  return (
    <Panel>
      <PanelHead icon={ShieldAlert} label={`Active Incidents (${sorted.length})`} accent="#FF3D71" />
      <div className="space-y-3">
        {sorted.map((iss, i) => {
          const action = iss.severity ? issueToActionType(iss) : 'temp_cleanup';
          return (
            <div key={i} className="flex flex-col gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><Sev sev={iss.severity} /><p className="truncate text-sm font-medium text-white">{iss.title}</p></div>
                <p className="mt-1 text-xs text-white/45">{iss.hostname}{iss.description ? ` · ${iss.description}` : ''}</p>
              </div>
              <button onClick={() => onFix(iss.deviceId, iss.hostname, action)} className="flex flex-shrink-0 items-center gap-1.5 rounded-lg bg-argus-teal/10 px-3 py-2 text-xs font-semibold text-argus-teal hover:bg-argus-teal/20">
                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />Run fix
              </button>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

function Analytics({ summary, metrics, devices }: { summary: Summary | null; metrics: FleetMetrics | null; devices: Device[] }) {
  const sevData = [
    { name: 'Critical', value: summary?.criticalIssues ?? 0, color: SEV_COLOR.critical },
    { name: 'High', value: summary?.highIssues ?? 0, color: SEV_COLOR.high },
    { name: 'Medium', value: summary?.mediumIssues ?? 0, color: SEV_COLOR.medium },
    { name: 'Low', value: summary?.lowIssues ?? 0, color: SEV_COLOR.low },
  ];
  const healthData = devices.map((d) => ({ name: d.hostname.slice(0, 8), health: Math.round(d.healthScore ?? 0) }));
  const metricData = [
    { name: 'CPU', value: metrics?.avgCpu ?? 0 }, { name: 'RAM', value: metrics?.avgRam ?? 0 },
    { name: 'Disk', value: metrics?.avgDisk ?? 0 },
  ];
  const tip = { background: 'rgba(5,6,10,0.95)', border: '1px solid rgba(37,232,200,0.25)', borderRadius: 10, fontSize: 12 };
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Panel>
        <PanelHead icon={BarChart3} label="Issues by severity" accent="#FF3D71" />
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={sevData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
              <Tooltip contentStyle={tip} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>{sevData.map((d, i) => <Cell key={i} fill={d.color} />)}</Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <Panel>
        <PanelHead icon={Activity} label="Fleet averages" accent="#25E8C8" />
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={metricData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} width={36} />
              <Tooltip contentStyle={tip} formatter={(v: number) => [`${v}%`, 'avg']} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
              <Bar dataKey="value" fill="#25E8C8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <Panel className="lg:col-span-2">
        <PanelHead icon={ShieldCheck} label="Device health" accent="#FFB347" />
        <div className="h-56">
          {healthData.length === 0 ? <Empty ready text="No device data yet." /> : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={healthData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs><linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#25E8C8" stopOpacity={0.5} /><stop offset="100%" stopColor="#25E8C8" stopOpacity={0.02} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} width={36} />
                <Tooltip contentStyle={tip} formatter={(v: number) => [`${v}%`, 'health']} />
                <Area type="monotone" dataKey="health" stroke="#25E8C8" strokeWidth={2} fill="url(#h)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </Panel>
    </div>
  );
}

function Compliance({ devices, ready }: { devices: Device[]; ready: boolean }) {
  const scored = devices.map((d) => ({ name: d.hostname, score: Math.round(d.compliance?.score ?? 0) }));
  const avg = scored.length ? Math.round(scored.reduce((a, s) => a + s.score, 0) / scored.length) : 0;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat icon={ShieldCheck} label="Avg compliance" value={avg} suffix="%" color={avg >= 80 ? '#25E8C8' : avg >= 50 ? '#FFB347' : '#FF3D71'} />
        <Stat icon={CheckCircle2} label="Compliant (≥80%)" value={scored.filter((s) => s.score >= 80).length} color="#36F1A6" />
        <Stat icon={AlertTriangle} label="At risk (<50%)" value={scored.filter((s) => s.score < 50).length} color="#FF3D71" />
      </div>
      <Panel>
        <PanelHead icon={ShieldCheck} label="Per-device compliance" accent="#25E8C8" />
        {scored.length === 0 ? <Empty ready={ready} text="No compliance data yet." />
          : <div className="space-y-3">
            {scored.map((s, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="w-40 flex-shrink-0 truncate text-sm text-white/70">{s.name}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                  <div className="h-full rounded-full" style={{ width: `${s.score}%`, background: s.score >= 80 ? '#25E8C8' : s.score >= 50 ? '#FFB347' : '#FF3D71' }} />
                </div>
                <span className="w-12 flex-shrink-0 text-right text-sm font-mono tabular-nums text-white">{s.score}%</span>
              </div>
            ))}
          </div>}
      </Panel>
    </div>
  );
}

function SettingsView({ onLogout }: { onLogout: () => void }) {
  return (
    <div className="max-w-xl space-y-4">
      <Panel>
        <PanelHead icon={Server} label="Connect a device" accent="#25E8C8" />
        <p className="text-sm text-white/60">Install the ARGUS agent on a Windows device to start streaming telemetry. Generate a one-line installer from your enrollment endpoint, or download the GUI installer.</p>
      </Panel>
      <Panel>
        <PanelHead icon={Settings2} label="Account" accent="#8B7BFF" />
        <button onClick={onLogout} className="flex items-center gap-2 rounded-xl border border-argus-threat/20 bg-argus-threat/10 px-4 py-2.5 text-sm font-medium text-argus-threat hover:bg-argus-threat/20">
          <LogOut className="h-4 w-4" aria-hidden="true" />Sign out
        </button>
      </Panel>
    </div>
  );
}

// =================================================================== ATOMS
function Panel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-white/[0.06] bg-argus-panel/60 p-5 backdrop-blur-sm ${className}`}>{children}</section>;
}
function PanelHead({ icon: Icon, label, accent }: { icon: React.ComponentType<{ className?: string }>; label: string; accent: string }) {
  return <div className="mb-4 flex items-center gap-2"><Icon className="h-4 w-4" /><h2 className="text-sm font-semibold text-white">{label}</h2><span className="ml-auto h-1.5 w-1.5 rounded-full" style={{ background: accent, boxShadow: `0 0 8px ${accent}` }} /></div>;
}
function Vital({ icon: Icon, label, value, unit, max = 100 }: { icon: React.ComponentType<{ className?: string }>; label: string; value: number; unit: string; max?: number }) {
  const pct = Math.min(100, (value / max) * 100); const color = pct > 85 ? '#FF3D71' : pct > 65 ? '#FFB347' : '#25E8C8';
  return (
    <div className="flex items-center gap-3">
      <Icon className="h-4 w-4 flex-shrink-0 text-white/50" /><span className="w-16 flex-shrink-0 text-xs text-white/60">{label}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]"><motion.div className="h-full rounded-full" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6 }} style={{ background: color }} /></div>
      <span className="w-12 flex-shrink-0 text-right text-sm font-mono tabular-nums text-white">{Math.round(value)}<span className="text-xs text-white/40">{unit}</span></span>
    </div>
  );
}
function MetricTile({ label, value, unit }: { label: string; value: number; unit: string }) {
  const color = value > 85 ? '#FF3D71' : value > 65 ? '#FFB347' : '#25E8C8';
  return <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3"><p className="text-xs text-white/50">{label}</p><p className="mt-1 text-xl font-bold tabular-nums" style={{ color }}>{Math.round(value)}<span className="text-sm text-white/40">{unit}</span></p></div>;
}
function Stat({ icon: Icon, label, value, color, suffix = '' }: { icon: React.ComponentType<{ className?: string }>; label: string; value: number; color: string; suffix?: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-argus-panel/60 p-4">
      <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full opacity-20 blur-2xl" style={{ background: color }} />
      <span className="flex h-9 w-9 items-center justify-center rounded-xl border" style={{ color, background: `${color}1a`, borderColor: `${color}33` }}><Icon className="h-4 w-4" /></span>
      <div className="mt-3 text-2xl font-extrabold tabular-nums text-white">{value}{suffix}</div><div className="mt-0.5 text-xs text-white/55">{label}</div>
    </div>
  );
}
function HealthPill({ score }: { score: number }) {
  const color = score >= 80 ? '#25E8C8' : score >= 50 ? '#FFB347' : '#FF3D71';
  return <span className="flex-shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums" style={{ color, background: `${color}1a` }}>{Math.round(score)}%</span>;
}
function Sev({ sev }: { sev?: string }) {
  const c = SEV_COLOR[sev ?? 'low'] ?? '#25E8C8';
  return <span className="flex-shrink-0 rounded px-1.5 py-0.5 text-[0.6rem] font-bold uppercase tracking-wide" style={{ color: c, background: `${c}1a` }}>{sev ?? 'low'}</span>;
}
function DeviceRow({ d, onClick }: { d: Device; onClick: () => void }) {
  const crit = d.issues?.filter((i) => i.severity === 'critical' || i.severity === 'high').length ?? 0;
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 py-3 text-left hover:opacity-90">
      <span className={`h-2 w-2 flex-shrink-0 rounded-full ${d.isOnline ? 'bg-argus-teal' : 'bg-white/25'}`} style={d.isOnline ? { boxShadow: '0 0 8px #25E8C8' } : {}} />
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-white">{d.hostname}</p><p className="text-xs text-white/45">{d.isOnline ? 'Online' : 'Offline'}{crit > 0 ? ` · ${crit} issue${crit > 1 ? 's' : ''}` : ''}</p></div>
      <HealthPill score={d.healthScore ?? 0} />
    </button>
  );
}
function HistoryRow({ h }: { h: HistoryItem }) {
  return (
    <div className="flex items-center gap-3 py-3">
      {h.status === 'completed' ? <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-argus-teal" aria-hidden="true" /> : <XCircle className="h-4 w-4 flex-shrink-0 text-argus-threat" aria-hidden="true" />}
      <div className="min-w-0 flex-1"><p className="truncate text-sm text-white">{h.actionType?.replace(/_/g, ' ')}</p>{h.output ? <p className="truncate text-xs text-white/45">{h.output}</p> : null}</div>
      <span className="flex-shrink-0 text-xs tabular-nums text-white/40">{h.completedAt ? new Date(h.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
    </div>
  );
}
function Empty({ ready, text }: { ready: boolean; text: string }) {
  return <p className="py-8 text-center text-sm text-white/40">{ready ? text : 'Loading…'}</p>;
}
