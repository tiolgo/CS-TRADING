"use client";

import { Suspense, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Pluie de skins : petits modèles 3D d'armes (low-poly, ~190 KB au total) qui
 * tombent lentement avec une légère rotation, teintés dans le gradient de
 * l'aurore boréale (cf. .aurora-curtain dans globals.css).
 */

// Modèles CC-BY 4.0 (auteurs dans CREDITS.md). Les modèles deagle et m79 de la
// version en ligne ne sont pas inclus : leur licence n'est pas documentée.
const MODELS = [
  "/hero/rain/ak.glb",
  "/hero/rain/knife.glb",
  "/hero/rain/sniper.glb",
];

// Gradient aurore : cyan glacial, bleu ciel, vert émeraude, cyan doux.
const AURORA = ["#41c7d6", "#7dd4fc", "#34d399", "#8ee3ec"];

const CAM_Z = 7;
const FOV = 35;
const TAN_HALF_FOV = Math.tan((FOV * Math.PI) / 360);

// Matériaux partagés (un par couleur) : metal froid + émissif léger pour que
// la teinte reste lisible derrière le voile ink du hero.
const materials = AURORA.map(
  (c) =>
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(c),
      metalness: 0.7,
      roughness: 0.32,
      envMapIntensity: 1.3,
      emissive: new THREE.Color(c),
      emissiveIntensity: 0.18,
    }),
);

// Fusion d'une scène GLTF en une seule géométrie centrée et normalisée
// (dimension max = 1). Cache module : survit aux montages/démontages du canvas
// (IntersectionObserver de HeroCanvas) sans refaire le travail.
const mergedCache = new Map<string, THREE.BufferGeometry>();

// KHR_mesh_quantization : positions/normales stockées en entiers normalisés
// ([-1, 1]). applyMatrix4 sur ces attributs clampe toute coordonnée hors plage
// (= modèle "plié sur lui-même") : conversion en float32 avant transformation.
function toFloat32(g: THREE.BufferGeometry, name: string) {
  const a = g.getAttribute(name);
  if (!a) return;
  if (a instanceof THREE.BufferAttribute && a.array instanceof Float32Array && !a.normalized) return;
  const out = new THREE.BufferAttribute(new Float32Array(a.count * a.itemSize), a.itemSize);
  for (let i = 0; i < a.count; i++) {
    for (let c = 0; c < a.itemSize; c++) out.setComponent(i, c, a.getComponent(i, c));
  }
  g.setAttribute(name, out);
}

function mergeScene(scene: THREE.Group): THREE.BufferGeometry {
  scene.updateMatrixWorld(true);
  // Les rips Sketchfab embarquent souvent un socle/fond ("Cube.001", 24 sommets)
  // à côté de l'arme : on ignore les meshes minuscules face au mesh principal.
  const found: THREE.Mesh[] = [];
  scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) found.push(o as THREE.Mesh);
  });
  const maxVerts = Math.max(...found.map((m) => m.geometry.attributes.position.count));
  const parts: THREE.BufferGeometry[] = [];
  for (const mesh of found) {
    if (mesh.geometry.attributes.position.count < maxVerts * 0.01) continue;
    let g = mesh.geometry.clone();
    for (const name of Object.keys(g.attributes)) {
      if (name !== "position" && name !== "normal") g.deleteAttribute(name);
    }
    g.morphAttributes = {};
    toFloat32(g, "position");
    toFloat32(g, "normal");
    if (g.index) g = g.toNonIndexed();
    if (!g.attributes.normal) g.computeVertexNormals();
    // EXT_mesh_gpu_instancing (modèles assemblés de cubes répétés) : il faut
    // dérouler chaque matrice d'instance, sinon on ne fusionne que la
    // géométrie de base (= un seul cube à l'écran).
    const inst = mesh as THREE.InstancedMesh;
    if (inst.isInstancedMesh) {
      const m = new THREE.Matrix4();
      for (let i = 0; i < inst.count; i++) {
        inst.getMatrixAt(i, m);
        const gi = g.clone();
        gi.applyMatrix4(new THREE.Matrix4().multiplyMatrices(mesh.matrixWorld, m));
        parts.push(gi);
      }
      continue;
    }
    g.applyMatrix4(mesh.matrixWorld);
    parts.push(g);
  }
  const merged = mergeGeometries(parts, false) ?? parts[0];
  merged.center();
  merged.computeBoundingBox();
  const size = new THREE.Vector3();
  merged.boundingBox!.getSize(size);
  const s = 1 / Math.max(size.x, size.y, size.z);
  merged.applyMatrix4(new THREE.Matrix4().makeScale(s, s, s));
  return merged;
}

function useWeaponGeometries(): THREE.BufferGeometry[] {
  const gltfs = useGLTF(MODELS);
  return useMemo(
    () =>
      gltfs.map((g, i) => {
        const key = MODELS[i];
        let geo = mergedCache.get(key);
        if (!geo) {
          geo = mergeScene(g.scene);
          mergedCache.set(key, geo);
        }
        return geo;
      }),
    [gltfs],
  );
}

type Drop = {
  model: number;
  material: number;
  z: number;
  scale: number;
  fall: number; // unités/s
  spin: [number, number, number]; // rad/s
  rot0: [number, number, number]; // orientation initiale
  x0: number; // position horizontale normalisée [-1, 1]
  y0: number; // départ vertical normalisé [0, 1]
};

function makeDrops(count: number): Drop[] {
  return Array.from({ length: count }, (_, i) => ({
    // round-robin sur les modèles pour garantir la variété, le reste au hasard
    model: i % MODELS.length,
    material: Math.floor(Math.random() * materials.length),
    z: -3 + Math.random() * 3.5,
    scale: 0.5 + Math.random() * 0.55,
    fall: 0.35 + Math.random() * 0.45,
    spin: [
      (Math.random() - 0.5) * 0.8,
      (Math.random() - 0.5) * 0.8,
      (Math.random() - 0.5) * 0.5,
    ],
    rot0: [Math.random() * Math.PI * 2, Math.random() * Math.PI * 2, 0],
    x0: Math.random() * 2 - 1,
    y0: Math.random(),
  }));
}

function Rain({ count }: { count: number }) {
  const geometries = useWeaponGeometries();
  const drops = useMemo(() => makeDrops(count), [count]);
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const placed = useRef(false);

  useFrame((state, rawDelta) => {
    // clamp : un onglet inactif ne doit pas téléporter la pluie au réveil
    const delta = Math.min(rawDelta, 0.1);
    const aspect = state.size.width / state.size.height;
    for (let i = 0; i < drops.length; i++) {
      const mesh = refs.current[i];
      if (!mesh) continue;
      const d = drops[i];
      // demi-hauteur/largeur visibles au plan z de la goutte
      const hh = (CAM_Z - d.z) * TAN_HALF_FOV;
      const hw = hh * aspect;
      if (!placed.current) {
        mesh.position.set(d.x0 * (hw - 0.3), -hh + d.y0 * hh * 2, d.z);
      }
      mesh.position.y -= d.fall * delta;
      mesh.rotation.x += d.spin[0] * delta;
      mesh.rotation.y += d.spin[1] * delta;
      mesh.rotation.z += d.spin[2] * delta;
      if (mesh.position.y < -hh - 0.8) {
        mesh.position.y = hh + 0.8 + Math.random();
        mesh.position.x = (Math.random() * 2 - 1) * (hw - 0.3);
      }
    }
    placed.current = true;
  });

  return (
    <>
      {drops.map((d, i) => (
        <mesh
          key={i}
          ref={(m) => {
            refs.current[i] = m;
          }}
          geometry={geometries[d.model]}
          material={materials[d.material]}
          scale={d.scale}
          position={[0, 100, d.z]}
          rotation={d.rot0}
        />
      ))}
    </>
  );
}

export default function WeaponRain() {
  // Densité lue au montage (HeroCanvas est ssr:false) : stable, pas de re-zoom.
  const [mobile] = useState(() => typeof window !== "undefined" && window.innerWidth < 768);

  return (
    <Canvas
      camera={{ position: [0, 0, CAM_Z], fov: FOV }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.45} color="#dfeef5" />
      <directionalLight position={[5, 8, 6]} intensity={1.4} color="#f2faff" />
      <Suspense fallback={null}>
        <Rain count={mobile ? 9 : 16} />
        {/* Reflets procéduraux glacials (pas de HDRI distant => fiable sur mobile) */}
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={3.5} position={[0, 4, 3]} scale={[8, 4, 1]} color="#eaf6fa" />
          <Lightformer form="rect" intensity={2.5} position={[-5, 1, -1]} scale={[5, 5, 1]} color="#ffffff" />
          <Lightformer form="ring" intensity={3} position={[5, 2, 2]} scale={3} color="#9fdfeb" />
          <Lightformer form="rect" intensity={1.5} position={[0, -4, 2]} scale={[8, 3, 1]} color="#dff1f6" />
        </Environment>
      </Suspense>
    </Canvas>
  );
}

for (const m of MODELS) useGLTF.preload(m);
