'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Trophy, Heart, Zap } from 'lucide-react';

// ---- threat taxonomy: each maps to the real-world control that counters it ----
type ThreatType = 'phishing' | 'malware' | 'ddos' | 'ransomware' | 'intrusion';
const THREATS: Record<ThreatType, { label: string; glyph: string; color: string; lesson: string }> = {
  phishing:   { label: 'Phishing',   glyph: '✉', color: '#FFB347', lesson: 'Phishing tricks users into handing over credentials — counter it with email/spam filtering and user awareness.' },
  malware:    { label: 'Malware',    glyph: '☣', color: '#FF3D71', lesson: 'Malware is malicious software — counter it with endpoint antivirus and timely patching.' },
  ddos:       { label: 'DDoS',       glyph: '⇉', color: '#8B7BFF', lesson: 'A DDoS floods you with traffic — counter it with rate limiting and traffic scrubbing.' },
  ransomware: { label: 'Ransomware', glyph: '🔒', color: '#36F1A6', lesson: 'Ransomware encrypts files for ransom — counter it with offline backups and host isolation.' },
  intrusion:  { label: 'Intrusion',  glyph: '⚿', color: '#FF6B6B', lesson: 'An intrusion is unauthorized access — counter it with firewall rules and MFA.' },
};
const DEFENSES: { id: ThreatType; label: string; key: string }[] = [
  { id: 'phishing', label: 'Spam Filter', key: '1' },
  { id: 'malware', label: 'Antivirus', key: '2' },
  { id: 'ddos', label: 'Rate Limit', key: '3' },
  { id: 'ransomware', label: 'Backup', key: '4' },
  { id: 'intrusion', label: 'Firewall', key: '5' },
];
const TYPE_KEYS = Object.keys(THREATS) as ThreatType[];

type Mob = { id: number; type: ThreatType; x: number; y: number; speed: number };

export default function ThreatDefense() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mobs = useRef<Mob[]>([]);
  const flash = useRef<{ x: number; y: number; color: string; r: number }[]>([]);
  const raf = useRef<number | null>(null);
  const running = useRef(false);
  const lastSpawn = useRef(0);
  const seq = useRef(0);
  const defuses = useRef(0);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const integrityRef = useRef(100);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [integrity, setIntegrity] = useState(100);
  const [level, setLevel] = useState(1);
  const [phase, setPhase] = useState<'idle' | 'playing' | 'over'>('idle');
  const [lesson, setLesson] = useState<string>('');
  const [best, setBest] = useState(0);

  useEffect(() => { setBest(Number(localStorage.getItem('argus_td_best') || 0)); }, []);

  // size the canvas to its container (crisp on HiDPI)
  const size = useCallback(() => {
    const c = canvasRef.current, w = wrapRef.current;
    if (!c || !w) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = w.clientWidth * dpr; c.height = 380 * dpr;
    const ctx = c.getContext('2d'); if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }, []);
  useEffect(() => { size(); window.addEventListener('resize', size); return () => window.removeEventListener('resize', size); }, [size]);

  const draw = useCallback(() => {
    const c = canvasRef.current; const ctx = c?.getContext('2d'); if (!c || !ctx) return;
    const W = c.clientWidth, H = 380, coreY = H - 34;
    ctx.clearRect(0, 0, W, H);
    // core line + glow
    const grad = ctx.createLinearGradient(0, coreY, 0, H);
    grad.addColorStop(0, 'rgba(37,232,200,0.35)'); grad.addColorStop(1, 'rgba(37,232,200,0)');
    ctx.fillStyle = grad; ctx.fillRect(0, coreY, W, H - coreY);
    ctx.strokeStyle = 'rgba(37,232,200,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, coreY); ctx.lineTo(W, coreY); ctx.stroke();
    // mobs
    for (const m of mobs.current) {
      const t = THREATS[m.type];
      ctx.beginPath(); ctx.arc(m.x, m.y, 16, 0, Math.PI * 2);
      ctx.fillStyle = t.color + '22'; ctx.fill();
      ctx.strokeStyle = t.color; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = t.color; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(t.glyph, m.x, m.y);
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = '9px sans-serif';
      ctx.fillText(t.label, m.x, m.y + 26);
    }
    // flashes
    flash.current = flash.current.filter((f) => f.r < 40);
    for (const f of flash.current) {
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.strokeStyle = f.color + Math.max(0, Math.round((1 - f.r / 40) * 255)).toString(16).padStart(2, '0');
      ctx.lineWidth = 2; ctx.stroke(); f.r += 2.5;
    }
  }, []);

  const end = useCallback(() => {
    running.current = false; setPhase('over');
    const b = Math.max(scoreRef.current, Number(localStorage.getItem('argus_td_best') || 0));
    localStorage.setItem('argus_td_best', String(b)); setBest(b);
  }, []);

  const loop = useCallback((ts: number) => {
    if (!running.current) return;
    const c = canvasRef.current; if (!c) return;
    const W = c.clientWidth, coreY = 380 - 34;
    const lvl = Math.floor(defuses.current / 8) + 1;
    const spawnEvery = Math.max(520, 1400 - lvl * 90);
    if (ts - lastSpawn.current > spawnEvery) {
      lastSpawn.current = ts;
      const type = TYPE_KEYS[Math.floor(Math.random() * TYPE_KEYS.length)];
      mobs.current.push({ id: seq.current++, type, x: 24 + Math.random() * (W - 48), y: -10, speed: 0.5 + lvl * 0.18 + Math.random() * 0.3 });
    }
    let dmg = 0;
    for (const m of mobs.current) m.y += m.speed * 1.6;
    mobs.current = mobs.current.filter((m) => {
      if (m.y >= coreY) { dmg += 9; return false; }
      return true;
    });
    if (dmg) {
      comboRef.current = 0; setCombo(0);
      integrityRef.current = Math.max(0, integrityRef.current - dmg); setIntegrity(integrityRef.current);
      if (integrityRef.current <= 0) end();
    }
    draw();
    raf.current = requestAnimationFrame(loop);
  }, [draw, end]);

  const start = useCallback(() => {
    mobs.current = []; flash.current = []; defuses.current = 0; lastSpawn.current = 0;
    scoreRef.current = 0; comboRef.current = 0; integrityRef.current = 100;
    setScore(0); setCombo(0); setIntegrity(100); setLevel(1); setLesson(''); setPhase('playing');
    running.current = true; size();
    raf.current && cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(loop);
  }, [loop, size]);

  useEffect(() => () => { running.current = false; raf.current && cancelAnimationFrame(raf.current); }, []);

  const deploy = useCallback((type: ThreatType) => {
    if (!running.current) return;
    // nearest-to-core matching threat
    let target: Mob | null = null;
    for (const m of mobs.current) if (m.type === type && (!target || m.y > target.y)) target = m;
    if (target) {
      flash.current.push({ x: target.x, y: target.y, color: THREATS[type].color, r: 4 });
      mobs.current = mobs.current.filter((m) => m.id !== target!.id);
      defuses.current++;
      comboRef.current += 1; scoreRef.current += 10 * Math.max(1, comboRef.current);
      setCombo(comboRef.current); setScore(scoreRef.current);
      setLevel(Math.floor(defuses.current / 8) + 1);
      setLesson(THREATS[type].lesson);
    } else {
      comboRef.current = 0; setCombo(0); // wrong/empty deploy breaks the combo
    }
  }, []);

  // keyboard 1-5
  useEffect(() => {
    const h = (e: KeyboardEvent) => { const d = DEFENSES.find((x) => x.key === e.key); if (d) deploy(d.id); };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, [deploy]);

  return (
    <div className="space-y-4">
      {/* HUD */}
      <div className="flex flex-wrap items-center gap-3">
        <Hud icon={Trophy} label="Score" value={score} color="#25E8C8" />
        <Hud icon={Zap} label="Combo" value={combo > 0 ? `${combo}×` : '—'} color="#FFB347" />
        <Hud icon={Heart} label="Integrity" value={`${integrity}%`} color={integrity > 50 ? '#36F1A6' : '#FF3D71'} />
        <Hud icon={Play} label="Level" value={level} color="#8B7BFF" />
        <span className="ml-auto text-xs text-white/40">Best: <span className="font-mono tabular-nums text-white/70">{Math.max(best, score)}</span></span>
      </div>

      {/* Arena */}
      <div ref={wrapRef} className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-argus-panel/60">
        <canvas ref={canvasRef} className="block w-full" style={{ height: 380 }} aria-label="Threat Defense game arena" />
        {phase !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-argus-obsidian/70 p-6 text-center backdrop-blur-sm">
            {phase === 'over' && <p className="mb-1 text-sm uppercase tracking-[0.3em] text-argus-threat">Core breached</p>}
            <h3 className="text-2xl font-black tracking-[0.15em] text-white">THREAT DEFENSE</h3>
            <p className="mx-auto mt-2 max-w-sm text-sm text-white/60">
              Threats fall toward your core. Deploy the matching countermeasure (buttons below or keys 1–5) before they hit. Build combos, level up, learn real security.
            </p>
            {phase === 'over' && <p className="mt-3 text-sm text-white/80">Score <span className="font-bold text-argus-teal">{score}</span> · Level {level}</p>}
            <button onClick={start} className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-argus-teal to-argus-violet px-7 py-3 text-sm font-bold text-argus-obsidian transition-transform hover:scale-[1.03]">
              {phase === 'over' ? <RotateCcw className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
              {phase === 'over' ? 'Play again' : 'Start'}
            </button>
          </div>
        )}
      </div>

      {/* Defense controls */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {DEFENSES.map((d) => {
          const t = THREATS[d.id];
          return (
            <button key={d.id} onClick={() => deploy(d.id)} disabled={phase !== 'playing'}
              aria-label={`Deploy ${d.label} (counters ${t.label})`}
              className="flex flex-col items-center gap-1 rounded-xl border bg-white/[0.02] px-2 py-2.5 text-center transition-colors disabled:opacity-40"
              style={{ borderColor: `${t.color}33` }}>
              <span className="text-lg" style={{ color: t.color }} aria-hidden="true">{t.glyph}</span>
              <span className="text-xs font-semibold text-white">{d.label}</span>
              <span className="text-[0.6rem] uppercase tracking-wide text-white/40">{t.label} · {d.key}</span>
            </button>
          );
        })}
      </div>

      {/* Micro-lesson */}
      <div className="min-h-[3rem] rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-sm text-white/70" role="status" aria-live="polite">
        {lesson || 'Tip: match each threat to the control that stops it in real life — that’s the whole game.'}
      </div>
    </div>
  );
}

function Hud({ icon: Icon, label, value, color }: { icon: React.ComponentType<{ className?: string }>; label: string; value: number | string; color: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-argus-panel/60 px-3 py-2">
      <Icon className="h-4 w-4" />
      <div><div className="text-[0.6rem] uppercase tracking-wide text-white/40">{label}</div><div className="text-sm font-bold tabular-nums" style={{ color }}>{value}</div></div>
    </div>
  );
}
