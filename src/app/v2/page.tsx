'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Eye, Radar, ShieldAlert, Wrench, Gamepad2, ArrowRight, ChevronDown } from 'lucide-react';
import type { ArgusMode } from '@/components/three/ArgusCore';

// 3D is client-only — Three.js touches `window`.
const ArgusCore = dynamic(() => import('@/components/three/ArgusCore'), { ssr: false, loading: () => null });

type Beat = { mode: ArgusMode; kicker: string; title: string; body: string };

const BEATS: Beat[] = [
  { mode: 'idle', kicker: 'System Online', title: 'ARGUS is awake', body: 'An autonomous intelligence watching every device on your network — so you don’t have to.' },
  { mode: 'scan', kicker: 'Continuous Monitoring', title: 'Always watching', body: 'Live telemetry from every endpoint — CPU, memory, services, Windows event logs — streamed in real time.' },
  { mode: 'threat', kicker: 'Threat Detection', title: 'Threats, intercepted', body: 'ARGUS spots anomalies and attacks the instant they appear — before they spread.' },
  { mode: 'heal', kicker: 'Autonomous Remediation', title: 'Devices, healed', body: 'One-touch and autonomous fixes that repair issues at the source — always with your consent.' },
];

const STORY = [
  { icon: Radar, tag: 'WATCH', title: 'A thousand eyes on every endpoint', body: 'A lightweight agent streams real-time health and Event-Viewer signals from each device into ARGUS — continuously, securely, per-device authenticated.', color: '#25E8C8' },
  { icon: ShieldAlert, tag: 'DETECT', title: 'Sees the threat before you do', body: 'Behavioral analysis surfaces anomalies, failing services, and attack patterns — ranked by real business impact, not noise.', color: '#FFB347' },
  { icon: Wrench, tag: 'DEFEND', title: 'Heals itself — with your consent', body: 'A fixed, audited allow-list of remediations runs on the device behind a two-layer consent gate. No arbitrary code, ever.', color: '#36F1A6' },
  { icon: Gamepad2, tag: 'LEARN', title: 'Master cyber-defense by playing', body: 'A built-in arcade turns real security concepts into an addictive game. Defend the core, earn XP, climb the ranks — and actually learn.', color: '#8B7BFF' },
];

export default function ArgusLanding() {
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setI((p) => (p + 1) % BEATS.length), 4200);
    return () => clearInterval(id);
  }, [reduced]);

  const beat = BEATS[i];

  return (
    <main className="relative bg-argus-obsidian text-white">
      {/* Top brand bar */}
      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between px-5 py-4 sm:px-8">
        <span className="text-sm font-black tracking-[0.35em] text-white">ARGUS</span>
        <Link href="/login" className="text-[0.7rem] uppercase tracking-[0.25em] text-white/70 transition-colors hover:text-argus-teal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-argus-teal/60 rounded">
          Sign in
        </Link>
      </header>

      {/* ============================= HERO ============================= */}
      <section className="relative h-[100dvh] overflow-hidden">
        {/* faint cyber grid */}
        <div className="pointer-events-none absolute inset-0" style={{
          backgroundImage: 'linear-gradient(rgba(37,232,200,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(37,232,200,0.05) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          WebkitMaskImage: 'radial-gradient(circle at 50% 45%, black, transparent 72%)',
          maskImage: 'radial-gradient(circle at 50% 45%, black, transparent 72%)',
        }} />
        {/* 3D core (or reduced-motion fallback) */}
        <div className="absolute inset-0">
          {reduced ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="h-72 w-72 rounded-full blur-2xl" style={{ background: 'radial-gradient(circle, rgba(37,232,200,0.55), transparent 70%)' }} />
            </div>
          ) : (
            <Suspense fallback={null}><ArgusCore mode={beat.mode} /></Suspense>
          )}
        </div>
        <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(120% 90% at 50% 50%, transparent 35%, rgba(5,6,10,0.9) 100%)' }} />

        {/* Hero content */}
        <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={beat.kicker}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.5 }}
              className="mb-3 flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.5em] text-argus-teal/80"
            >
              <span className="h-px w-8 bg-argus-teal/50" />{beat.kicker}<span className="h-px w-8 bg-argus-teal/50" />
            </motion.div>
          </AnimatePresence>

          <h1 className="text-6xl font-black tracking-[0.18em] sm:text-8xl">
            <span style={{ background: 'linear-gradient(180deg,#fff 0%,#25E8C8 60%,#0E5247 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>ARGUS</span>
          </h1>

          <div className="mt-5 h-24 max-w-xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={beat.title}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.5 }}
              >
                <h2 className="text-xl font-semibold text-white sm:text-2xl">{beat.title}</h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-white/65 sm:text-base">{beat.body}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* beat progress */}
          <div className="mt-6 flex items-center gap-2">
            {BEATS.map((b, idx) => (
              <button key={b.kicker} onClick={() => setI(idx)} aria-label={`Show ${b.kicker}`}
                className="h-1.5 rounded-full transition-all"
                style={{ width: idx === i ? 28 : 8, background: idx === i ? '#25E8C8' : 'rgba(255,255,255,0.25)' }} />
            ))}
          </div>

          <Link href="/login"
            className="group mt-10 inline-flex items-center gap-2 rounded-full border border-argus-teal/40 bg-argus-teal/10 px-6 py-3 text-sm font-semibold text-argus-teal transition-colors hover:bg-argus-teal/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-argus-teal/60">
            Enter ARGUS
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>

        {/* scroll hint */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/40">
          <motion.div animate={reduced ? {} : { y: [0, 6, 0] }} transition={{ duration: 1.8, repeat: Infinity }} className="flex flex-col items-center gap-1">
            <span className="text-[0.6rem] uppercase tracking-[0.3em]">Explore</span>
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </motion.div>
        </div>
      </section>

      {/* ============================ STORY ============================ */}
      <section className="relative mx-auto max-w-5xl px-6 py-24 sm:py-32">
        <div className="mb-16 text-center">
          <p className="text-xs uppercase tracking-[0.4em] text-argus-teal/70">How ARGUS works</p>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl" style={{ textWrap: 'balance' } as React.CSSProperties}>
            Watch. Detect. Defend. <span className="text-argus-teal">Learn.</span>
          </h2>
        </div>

        <div className="space-y-10">
          {STORY.map((s, idx) => {
            const Icon = s.icon;
            return (
              <motion.div
                key={s.tag}
                initial={reduced ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.55, delay: (idx % 2) * 0.05 }}
                className="flex flex-col gap-5 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6 backdrop-blur-sm sm:flex-row sm:items-center sm:gap-8 sm:p-8"
              >
                <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl border"
                  style={{ color: s.color, background: `${s.color}1a`, borderColor: `${s.color}33` }}>
                  <Icon className="h-7 w-7" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.35em]" style={{ color: s.color }}>{s.tag}</p>
                  <h3 className="mt-1.5 text-xl font-bold sm:text-2xl" style={{ textWrap: 'balance' } as React.CSSProperties}>{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/65 sm:text-base">{s.body}</p>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Closing CTA */}
        <div className="mt-20 flex flex-col items-center gap-4 text-center">
          <Eye className="h-8 w-8 text-argus-teal" aria-hidden="true" />
          <h2 className="text-2xl font-bold sm:text-3xl">The network, always watched.</h2>
          <p className="max-w-md text-sm text-white/60">Autonomous device intelligence &amp; cyber-defense — with a game that makes your team better at security.</p>
          <Link href="/login"
            className="mt-3 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-argus-teal to-argus-violet px-7 py-3 text-sm font-bold text-argus-obsidian transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-argus-teal/60">
            Enter ARGUS <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <p className="mt-10 text-[0.65rem] uppercase tracking-[0.4em] text-white/30">V2.0 preview · Phase 1</p>
        </div>
      </section>
    </main>
  );
}
