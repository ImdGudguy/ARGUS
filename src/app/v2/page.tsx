'use client';

import dynamic from 'next/dynamic';
import { Suspense } from 'react';

// 3D is client-only — Three.js touches `window`, so never SSR it.
const ArgusCore = dynamic(() => import('@/components/three/ArgusCore'), {
  ssr: false,
  loading: () => null,
});

// Phase-0 preview of the ARGUS V2.0 brand + WebGL pipeline. Public route (see
// middleware) so it can be reviewed on the Netlify branch deploy without auth.
export default function ArgusPreview() {
  return (
    <main className="relative min-h-[100dvh] overflow-hidden bg-argus-obsidian text-white">
      {/* 3D core */}
      <div className="absolute inset-0">
        <Suspense fallback={null}>
          <ArgusCore />
        </Suspense>
      </div>

      {/* subtle grid + vignette over the canvas */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 90% at 50% 50%, transparent 40%, rgba(5,6,10,0.85) 100%)',
        }}
      />

      {/* Wordmark + tagline */}
      <div className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center">
        <div className="mb-3 flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.5em] text-argus-teal/80">
          <span className="h-px w-8 bg-argus-teal/50" />
          System Online
          <span className="h-px w-8 bg-argus-teal/50" />
        </div>
        <h1 className="text-6xl font-black tracking-[0.2em] sm:text-8xl">
          <span
            style={{
              background: 'linear-gradient(180deg, #ffffff 0%, #25E8C8 60%, #0E5247 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            ARGUS
          </span>
        </h1>
        <p className="mt-4 max-w-md text-sm text-white/60 sm:text-base">
          The network, always watched. Autonomous device intelligence &amp; cyber-defense.
        </p>
        <p className="mt-10 text-[0.65rem] uppercase tracking-[0.4em] text-white/30">
          V2.0 preview · Phase 0
        </p>
      </div>
    </main>
  );
}
