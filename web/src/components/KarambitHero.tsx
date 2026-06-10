"use client";

import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF, Stage } from "@react-three/drei";
import * as THREE from "three";

const MODEL = "/hero/ak47.glb";
const GOLD = new THREE.Color("#e0b73d");

function Model() {
  const { scene } = useGLTF(MODEL);
  const ref = useRef<THREE.Group>(null);
  const mouse = useRef({ x: 0, y: 0 });

  // Or diffus (sans HDRI) : visible avec de simples lumières, aucun reflet d'environnement.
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
      mat.metalness = 0.35;
      mat.roughness = 0.5;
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
  const [mobile, setMobile] = useState(false);
  useEffect(() => setMobile(window.innerWidth < 768), []);

  return (
    <Canvas
      camera={{ position: [0, 0, 5], fov: 35 }}
      dpr={mobile ? 1 : [1, 1.5]}
      gl={{ antialias: !mobile, alpha: true }}
    >
      <ambientLight intensity={0.9} />
      <directionalLight position={[5, 8, 6]} intensity={3} />
      <directionalLight position={[-6, 3, -4]} intensity={2} />
      <directionalLight position={[0, -4, 3]} intensity={1} />
      <Suspense fallback={null}>
        {/* Pas d'HDRI : centrage/cadrage auto seulement */}
        <Stage environment={null} intensity={0} adjustCamera={mobile ? 0.55 : 0.7} shadows={false}>
          <Model />
        </Stage>
      </Suspense>
    </Canvas>
  );
}

useGLTF.preload(MODEL);
