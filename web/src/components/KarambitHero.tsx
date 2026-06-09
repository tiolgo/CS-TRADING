"use client";

import { Suspense, useEffect, useLayoutEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF, Environment } from "@react-three/drei";
import * as THREE from "three";

function Knife() {
  const { scene } = useGLTF("/hero/karambit.glb");
  const group = useRef<THREE.Group>(null);
  const mouse = useRef({ x: 0, y: 0 });

  // Normalise : centre + met à l'échelle, booste un peu le métal pour les reflets.
  useLayoutEffect(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const s = 2.7 / maxDim;
    scene.scale.setScalar(s);
    scene.position.set(-center.x * s, -center.y * s, -center.z * s);
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      const m = mesh.material as THREE.MeshStandardMaterial | undefined;
      if (m && "metalness" in m) {
        m.metalness = Math.min(1, (m.metalness ?? 0.5) + 0.2);
        m.roughness = Math.max(0.05, (m.roughness ?? 0.5) - 0.1);
        m.envMapIntensity = 1.3;
      }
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
    const g = group.current;
    if (!g) return;
    g.rotation.y += delta * 0.35; // rotation lente continue
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, -mouse.current.y * 0.25, 0.06);
    g.position.x = THREE.MathUtils.lerp(g.position.x, mouse.current.x * 0.25, 0.06);
  });

  return (
    <group ref={group}>
      <primitive object={scene} />
    </group>
  );
}

export default function KarambitHero() {
  return (
    <Canvas camera={{ position: [0, 0, 5], fov: 32 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.4} />
      <directionalLight position={[6, 6, 6]} intensity={3} />
      <directionalLight position={[-6, 3, -4]} intensity={2} />
      <directionalLight position={[0, -5, 2]} intensity={0.8} />
      <Suspense fallback={null}>
        <Knife />
        <Environment preset="city" />
      </Suspense>
    </Canvas>
  );
}

useGLTF.preload("/hero/karambit.glb");
