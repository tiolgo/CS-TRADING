"use client";

import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF, Stage, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";

const MODEL = "/hero/ak47.glb";
// DA Summit : acier sombre, neige accumulée sur les faces orientées vers le haut.
const GUNMETAL = new THREE.Color("#2c3138");

function Model() {
  const { scene } = useGLTF(MODEL);
  const ref = useRef<THREE.Group>(null);
  const mouse = useRef({ x: 0, y: 0 });

  // Métal froid + neige procédurale : le facteur neige dépend de la composante Y
  // de la normale monde (stable pendant la rotation Y), avec un léger bruit pour
  // casser la frontière. Injecté dans le shader standard via onBeforeCompile.
  useLayoutEffect(() => {
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat || !("metalness" in mat)) return;
      mat.map = null;
      mat.metalnessMap = null;
      mat.roughnessMap = null;
      mat.color = GUNMETAL;
      mat.metalness = 0.85;
      mat.roughness = 0.4;
      mat.envMapIntensity = 1.1;
      mat.onBeforeCompile = (shader) => {
        shader.vertexShader =
          "varying float vSnow;\n" +
          shader.vertexShader.replace(
            "#include <beginnormal_vertex>",
            `#include <beginnormal_vertex>
            vec3 snowN = normalize(mat3(modelMatrix) * objectNormal);
            vSnow = smoothstep(0.22, 0.6, snowN.y + 0.07 * sin(position.x * 45.0) * sin(position.y * 38.0));`,
          );
        shader.fragmentShader =
          "varying float vSnow;\n" +
          shader.fragmentShader
            .replace(
              "#include <color_fragment>",
              `#include <color_fragment>
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.96, 0.99), vSnow);`,
            )
            .replace(
              "#include <roughnessmap_fragment>",
              `#include <roughnessmap_fragment>
              roughnessFactor = mix(roughnessFactor, 0.92, vSnow);`,
            )
            .replace(
              "#include <metalnessmap_fragment>",
              `#include <metalnessmap_fragment>
              metalnessFactor = mix(metalnessFactor, 0.0, vSnow);`,
            );
      };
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
      <ambientLight intensity={0.4} color="#dfeef5" />
      <directionalLight position={[5, 8, 6]} intensity={1.7} color="#f2faff" />
      <Suspense fallback={null}>
        <Stage environment={null} intensity={0.1} adjustCamera={mobile ? 1.15 : 0.7} shadows={false}>
          <Model />
        </Stage>
        {/* Reflets procéduraux glacials (pas de HDRI distant => fiable sur mobile) */}
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={4} position={[0, 4, 3]} scale={[8, 4, 1]} color="#eaf6fa" />
          <Lightformer form="rect" intensity={2.5} position={[-5, 1, -1]} scale={[5, 5, 1]} color="#ffffff" />
          <Lightformer form="ring" intensity={3} position={[5, 2, 2]} scale={3} color="#9fdfeb" />
          <Lightformer form="rect" intensity={1.5} position={[0, -4, 2]} scale={[8, 3, 1]} color="#dff1f6" />
        </Environment>
      </Suspense>
    </Canvas>
  );
}

useGLTF.preload(MODEL);
