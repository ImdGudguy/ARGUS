'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Zap, CheckCircle2, XCircle, ShieldAlert, Loader2 } from 'lucide-react';
import { remediationById } from '@/lib/argus-remediations';

type Phase = 'confirm' | 'running' | 'done';

export default function RemediationModal({ deviceId, deviceName, actionType, onClose, onDone }: {
  deviceId: string; deviceName: string; actionType: string; onClose: () => void; onDone?: () => void;
}) {
  const rem = remediationById(actionType);
  const [phase, setPhase] = useState<Phase>('confirm');
  const [status, setStatus] = useState('');
  const [ok, setOk] = useState(false);

  const run = useCallback(async () => {
    setPhase('running');
    setStatus('Queuing remediation…');
    try {
      const res = await fetch('/api/remediation/execute', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId, actionType }),
      });
      const j = await res.json().catch(() => ({}));
      if (!j?.commandId) { setStatus('Could not queue the fix.'); setPhase('done'); return; }
      const id = j.commandId;
      setStatus(rem?.consent ? 'Waiting for on-device consent…' : 'Running on the device…');

      const deadline = Date.now() + 120_000;
      while (Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 1500));
        let st: any = null;
        try { const r = await fetch(`/api/remediation/status/${id}`, { cache: 'no-store' }); if (!r.ok) continue; st = await r.json(); } catch { continue; }
        if (st.status === 'running') setStatus('Running on the device…');
        else if (st.status === 'completed') { setStatus(st.output || 'Remediation complete.'); setOk(true); setPhase('done'); onDone?.(); return; }
        else if (st.status === 'failed') { setStatus(st.output || 'Fix failed on the device.'); setOk(false); setPhase('done'); onDone?.(); return; }
        else setStatus('Queued — waiting for the agent to pick it up…');
      }
      setStatus('Still running — results will appear in Remediation Activity.'); setPhase('done'); onDone?.();
    } catch { setStatus('Could not reach the server.'); setPhase('done'); }
  }, [deviceId, actionType, rem, onDone]);

  return (
    <AnimatePresence>
      <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={phase !== 'running' ? onClose : undefined} aria-hidden="true" />
        <motion.div role="dialog" aria-modal="true" aria-label="Run remediation"
          initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.92, opacity: 0 }}
          className="relative w-full max-w-md rounded-2xl border border-white/10 bg-argus-panel p-6 text-center">
          {phase !== 'running' && (
            <button onClick={onClose} aria-label="Close" className="absolute right-3 top-3 rounded-lg p-1.5 text-white/50 hover:bg-white/10">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}

          {phase === 'confirm' && (
            <>
              <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-argus-teal/30 bg-argus-teal/10 text-argus-teal">
                <Zap className="h-7 w-7" aria-hidden="true" />
              </span>
              <h3 className="text-lg font-bold text-white">Deploy {rem?.label ?? actionType}?</h3>
              <p className="mx-auto mt-2 max-w-xs text-sm text-white/60">{rem?.desc}</p>
              <p className="mt-2 text-xs text-white/40">Target: <span className="text-white/70">{deviceName}</span></p>
              {rem?.consent && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-argus-amber/20 bg-argus-amber/10 p-3 text-left">
                  <ShieldAlert className="mt-0.5 h-4 w-4 flex-shrink-0 text-argus-amber" aria-hidden="true" />
                  <p className="text-xs text-white/70">The device user will be asked to approve this on their screen before it runs.</p>
                </div>
              )}
              <div className="mt-6 flex gap-3">
                <button onClick={onClose} className="flex-1 rounded-xl border border-white/10 bg-white/5 py-3 text-sm font-medium text-white/70 hover:bg-white/10">Cancel</button>
                <button onClick={run} className="flex-1 rounded-xl bg-gradient-to-r from-argus-teal to-argus-violet py-3 text-sm font-bold text-argus-obsidian hover:scale-[1.02] transition-transform">Deploy</button>
              </div>
            </>
          )}

          {phase === 'running' && (
            <>
              <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-argus-teal/30 bg-argus-teal/10 text-argus-teal">
                <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
              </span>
              <h3 className="text-lg font-bold text-white">Remediation in progress</h3>
              <p className="mx-auto mt-2 min-h-[2.5rem] max-w-xs text-sm text-white/60" role="status" aria-live="polite">{status}</p>
            </>
          )}

          {phase === 'done' && (
            <>
              <span className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border ${ok ? 'border-argus-teal/30 bg-argus-teal/10 text-argus-teal' : 'border-argus-threat/30 bg-argus-threat/10 text-argus-threat'}`}>
                {ok ? <CheckCircle2 className="h-7 w-7" aria-hidden="true" /> : <XCircle className="h-7 w-7" aria-hidden="true" />}
              </span>
              <h3 className="text-lg font-bold text-white">{ok ? 'Done' : 'Finished'}</h3>
              <p className="mx-auto mt-2 max-w-xs text-sm text-white/60">{status}</p>
              <button onClick={onClose} className="mt-6 w-full rounded-xl border border-white/10 bg-white/5 py-3 text-sm font-medium text-white hover:bg-white/10">Close</button>
            </>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
