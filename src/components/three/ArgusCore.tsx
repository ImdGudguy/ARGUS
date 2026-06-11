'use client';

import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Icosahedron, MeshDistortMaterial } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { useRef } from 'react';
import type { Mesh } from 'three';

// The ARGUS "core" — a living holographic AI entity. Phase-0 seed of the brand
// mark; the landing/boot scenes in Phase 1 build on this.
function Core() {
  const ref = useRef<Mesh>(null);
  useFrame((_, dt) => {
    if (ref.current) {
      ref.current.rotation.y += dt * 0.25;
      ref.current.rotation.x += dt * 0.08;
    }
  });
  return (
    <Float speed={1.6} rotationIntensity={0.5} floatIntensity={1.1}>
      <Icosahedron ref={ref} args={[1.5, 6]}>
        <MeshDistortMaterial
          color="#25E8C8"
          emissive="#0d4a42"
          emissiveIntensity={0.6}
          roughness={0.12}
          metalness={0.9}
          distort={0.32}
          speed={1.8}
        />
      </Icosahedron>
    </Float>
  );
}

/** Full-bleed animated ARGUS core canvas. Mount via dynamic(import, { ssr:false }). */
export default function ArgusCore() {
  return (
    <Canvas camera={{ position: [0, 0, 5], fov: 50 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.35} />
      <pointLight position={[5, 5, 5]} intensity={2.2} color="#25E8C8" />
      <pointLight position={[-5, -3, 2]} intensity={1.6} color="#FFB347" />
      <pointLight position={[0, 3, -4]} intensity={1.2} color="#8B7BFF" />
      <Core />
      <EffectComposer>
        <Bloom intensity={1.25} luminanceThreshold={0.18} luminanceSmoothing={0.9} mipmapBlur />
      </EffectComposer>
    </Canvas>
  );
}
