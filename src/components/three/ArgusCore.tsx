'use client';

import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { useRef } from 'react';
import * as THREE from 'three';

export type ArgusMode = 'idle' | 'scan' | 'threat' | 'heal';

const MODE_COLOR: Record<ArgusMode, THREE.Color> = {
  idle: new THREE.Color('#25E8C8'),   // plasma teal
  scan: new THREE.Color('#FFB347'),   // electric amber
  threat: new THREE.Color('#FF3D71'), // threat red
  heal: new THREE.Color('#36F1A6'),   // heal green
};

function CoreRig({ mode }: { mode: ArgusMode }) {
  const rig = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Mesh>(null);
  const shell = useRef<THREE.Mesh>(null);
  const ring1 = useRef<THREE.Mesh>(null);
  const ring2 = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.PointLight>(null);
  const cur = useRef(new THREE.Color('#25E8C8'));

  useFrame((state, dt) => {
    const d = Math.min(1, dt);
    const target = MODE_COLOR[mode] ?? MODE_COLOR.idle;
    cur.current.lerp(target, d * 2.2);
    const t = state.clock.elapsedTime;

    // Gentle parallax — the whole rig leans toward the pointer.
    if (rig.current) {
      rig.current.rotation.y += (state.pointer.x * 0.35 - rig.current.rotation.y) * 0.04;
      rig.current.rotation.x += (-state.pointer.y * 0.25 - rig.current.rotation.x) * 0.04;
    }

    if (inner.current) {
      const m = inner.current.material as THREE.MeshStandardMaterial;
      m.color.copy(cur.current);
      m.emissive.copy(cur.current);
      inner.current.rotation.y += dt * 0.3;
      inner.current.rotation.x += dt * 0.12;
      inner.current.scale.setScalar(1 + Math.sin(t * 2) * 0.04);
    }
    if (shell.current) {
      (shell.current.material as THREE.MeshBasicMaterial).color.copy(cur.current);
      shell.current.rotation.y -= dt * 0.16;
      shell.current.rotation.z += dt * 0.05;
    }
    if (ring1.current) ring1.current.rotation.z += dt * 0.45;
    if (ring2.current) ring2.current.rotation.z -= dt * 0.28;
    if (light.current) light.current.color.copy(cur.current);
  });

  return (
    <group ref={rig}>
      <pointLight ref={light} position={[0, 0, 3]} intensity={3.2} distance={14} />
      <pointLight position={[-4, 2, -3]} intensity={1} color="#8B7BFF" />

      {/* Glowing faceted inner core */}
      <Float speed={1.4} rotationIntensity={0.4} floatIntensity={0.8}>
        <mesh ref={inner}>
          <icosahedronGeometry args={[1.1, 1]} />
          <meshStandardMaterial
            color="#25E8C8" emissive="#25E8C8" emissiveIntensity={0.85}
            roughness={0.2} metalness={0.6} flatShading
          />
        </mesh>
      </Float>

      {/* Counter-rotating wireframe shell */}
      <mesh ref={shell}>
        <icosahedronGeometry args={[1.95, 1]} />
        <meshBasicMaterial color="#25E8C8" wireframe transparent opacity={0.35} />
      </mesh>

      {/* Orbiting rings */}
      <mesh ref={ring1} rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[2.7, 0.012, 16, 140]} />
        <meshBasicMaterial color="#25E8C8" transparent opacity={0.65} />
      </mesh>
      <mesh ref={ring2} rotation={[Math.PI / 2, Math.PI / 4, 0]}>
        <torusGeometry args={[3.25, 0.008, 16, 140]} />
        <meshBasicMaterial color="#8B7BFF" transparent opacity={0.4} />
      </mesh>

      {/* Ambient data particles */}
      <Sparkles count={90} scale={11} size={2.4} speed={0.35} color="#25E8C8" opacity={0.6} />
    </group>
  );
}

/** Full-bleed ARGUS core. Mount via dynamic(import, { ssr:false }). */
export default function ArgusCore({ mode = 'idle' }: { mode?: ArgusMode }) {
  return (
    <Canvas camera={{ position: [0, 0, 6], fov: 50 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.3} />
      <CoreRig mode={mode} />
      <EffectComposer>
        <Bloom intensity={1.35} luminanceThreshold={0.15} luminanceSmoothing={0.9} mipmapBlur />
        <Vignette offset={0.25} darkness={0.85} />
      </EffectComposer>
    </Canvas>
  );
}
