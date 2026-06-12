"use client";

import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF, Stage, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";

const MODEL = "/hero/ak47.glb";
const GOLD = new THREE.Color("#d4af37");

function Model() {
  const { scene } = useGLTF(MODEL);
  const ref = useRef<THREE.Group>(null);
  const mouse = useRef({ x: 0, y: 0 });

  // Or métallique brillant (reflète l'environnement procédural).
  useLayoutEffect(() => {
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat || !("metalness" in mat)) return;
      mat.map = null;
      mat.metalnessMap = null;
      mat.roughnessMap = null;
      mat.color = GOLD;
      mat.metalness = 1;
      mat.roughness = 0.25;
      mat.envMapIntensity = 1.5;
      mat.needsUpdate = true;
    });
  }, [scene]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    g.rotation.y += delta * 0.3;
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, -mouse.current.y * 0.15, 0.05);
  });

  return (
    <group ref={ref}>
      <primitive object={scene} />
    </group>
  );
}

export default function KarambitHero() {
  // Cadrage déterministe : on lit la largeur AU MONTAGE (HeroCanvas est ssr:false),
  // au lieu de flipper après coup, ce qui faisait "re-zoomer" l'AK aléatoirement.
  const [mobile] = useState(() => typeof window !== "undefined" && window.innerWidth < 768);

  return (
    <Canvas
      camera={{ position: [0, 0, 5], fov: 35 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.25} />
      <directionalLight position={[5, 8, 6]} intensity={1.6} />
      <Suspense fallback={null}>
        <Stage environment={null} intensity={0.1} adjustCamera={mobile ? 1.15 : 0.7} shadows={false}>
          <Model />
        </Stage>
        {/* Reflets procéduraux (pas de HDRI distant => fiable sur mobile) */}
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={4} position={[0, 4, 3]} scale={[8, 4, 1]} color="#fff7e6" />
          <Lightformer form="rect" intensity={2.5} position={[-5, 1, -1]} scale={[5, 5, 1]} color="#ffffff" />
          <Lightformer form="ring" intensity={3} position={[5, 2, 2]} scale={3} color="#ffe8b0" />
          <Lightformer form="rect" intensity={1.5} position={[0, -4, 2]} scale={[8, 3, 1]} color="#ffffff" />
        </Environment>
      </Suspense>
    </Canvas>
  );
}

useGLTF.preload(MODEL);
