"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Group } from "three";

/**
 * Placeholder doré « AK-47 » assemblé à partir de primitives.
 * 👉 Pour brancher ton vrai modèle généré par IA : dépose `ak47.glb` dans `web/public/`
 *    et remplace <Rifle/> par un composant qui fait `useGLTF("/ak47.glb")` (drei).
 */
const GOLD = {
  color: "#d4af37",
  metalness: 0.9,
  roughness: 0.3,
  emissive: "#2a1f00",
  emissiveIntensity: 0.25,
} as const;

function Rifle() {
  const group = useRef<Group>(null);
  const scroll = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      scroll.current = window.scrollY / Math.max(1, window.innerHeight);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    // Rotation idle + scrubbing piloté par le scroll.
    g.rotation.y = state.clock.elapsedTime * 0.15 + scroll.current * Math.PI * 1.6;
    g.rotation.x = -0.08 + Math.min(scroll.current, 1.5) * 0.25;
  });

  return (
    <group ref={group} scale={0.85} position={[0, 0.2, 0]}>
      {/* corps / receiver */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[3, 0.5, 0.4]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      {/* canon */}
      <mesh position={[2.2, 0.12, 0]}>
        <boxGeometry args={[2, 0.13, 0.13]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      {/* tube de gaz */}
      <mesh position={[1.3, 0.32, 0]}>
        <boxGeometry args={[1.2, 0.16, 0.18]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      {/* guidon */}
      <mesh position={[3.0, 0.35, 0]}>
        <boxGeometry args={[0.12, 0.35, 0.18]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      {/* chargeur (deux boîtes inclinées pour la courbe) */}
      <mesh position={[0.25, -0.7, 0]} rotation={[0, 0, 0.18]}>
        <boxGeometry args={[0.55, 1.0, 0.34]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <mesh position={[0.05, -1.25, 0]} rotation={[0, 0, 0.5]}>
        <boxGeometry args={[0.5, 0.7, 0.33]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      {/* poignée */}
      <mesh position={[-0.7, -0.7, 0]} rotation={[0, 0, 0.35]}>
        <boxGeometry args={[0.32, 0.85, 0.32]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      {/* crosse */}
      <mesh position={[-2.2, -0.12, 0]} rotation={[0, 0, 0.05]}>
        <boxGeometry args={[1.5, 0.42, 0.34]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <mesh position={[-1.45, -0.05, 0]}>
        <boxGeometry args={[0.5, 0.3, 0.3]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
    </group>
  );
}

export default function GoldModel() {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 7], fov: 42 }} gl={{ antialias: true }}>
      <color attach="background" args={["#0b0e11"]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[6, 6, 6]} intensity={2.2} color="#fff2cc" />
      <directionalLight position={[-6, 2, -4]} intensity={1.2} color="#ffb347" />
      <pointLight position={[0, -4, 4]} intensity={1.0} color="#ffd700" />
      <Rifle />
    </Canvas>
  );
}
