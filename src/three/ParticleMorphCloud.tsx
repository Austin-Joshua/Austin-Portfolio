import '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  ShaderMaterial,
  type Points,
} from 'three';
import type { SectionId } from '@/data/sections';
import {
  getPlanetDefinition,
  getPlanetWorldPosition,
  SOLAR_SYSTEM_PLANETS,
} from '@/three/universeConfig';
import type { QualityTierConfig } from '@/three/useQualityTier';

export interface ParticleMorphCloudProps {
  activeSection: SectionId;
  orbitScale: number;
  qualityTier: QualityTierConfig;
  prefersReducedMotion: boolean;
  elapsedTimeRef: RefObject<number>;
}

const SECTION_SHAPES: Record<SectionId, number> = {
  hero: 0,
  about: 1,
  skills: 2,
  projects: 3,
  experience: 4,
  achievements: 5,
  contact: 6,
};

function computeFormationOffset(
  sectionIdx: number,
  i: number,
  total: number,
): [number, number, number] {
  const frac = i / Math.max(1, total);
  const angle = frac * Math.PI * 2;
  switch (sectionIdx) {
    case 1: {
      const strand = i % 2 === 0 ? 1 : -1;
      const r = 1.05;
      return [
        Math.cos(angle * 2) * r,
        Math.sin(angle * 4) * 0.42 * strand,
        Math.sin(angle * 2) * r,
      ];
    }
    case 2: {
      const tier = (i % 3) - 1;
      const hex = Math.round(angle / (Math.PI / 3)) * (Math.PI / 3);
      const r = 1.15 + (i % 4) * 0.14;
      return [Math.cos(hex) * r, tier * 0.48, Math.sin(hex) * r];
    }
    case 3: {
      const row = ((i % 3) - 1) * 0.45;
      const r = 1.48;
      return [Math.cos(angle) * r, row + Math.sin(angle) * 0.18, Math.sin(angle) * r];
    }
    case 4: {
      const spread = (frac - 0.5) * 3.1;
      return [spread, Math.sin(frac * Math.PI * 3) * 0.46, Math.cos(frac * Math.PI * 2) * 0.55];
    }
    case 5: {
      const starR = 1.1 + (i % 2 === 0 ? 0.42 : -0.18);
      return [
        Math.cos(angle * 5) * starR * 0.55 + Math.cos(angle) * 0.9,
        Math.sin(angle * 5) * 0.35,
        Math.sin(angle * 5) * starR * 0.55 + Math.sin(angle) * 0.9,
      ];
    }
    case 6: {
      const ring = 0.85 + (i % 3) * 0.32;
      return [Math.cos(angle) * ring, Math.sin(angle * 2) * 0.18, Math.sin(angle) * ring];
    }
    default: {
      const r = 1.9 + (i % 5) * 0.18;
      return [Math.cos(angle) * r, ((i % 7) - 3) * 0.08, Math.sin(angle) * r];
    }
  }
}

const MORPH_PARTICLE_VERTEX = /* glsl */ `
  uniform float uPixelRatio;
  uniform float uSize;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float distScale = 22.0 / max(1.6, -mvPosition.z);
    gl_PointSize = clamp(uSize * uPixelRatio * distScale, 1.5, 9.5);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const MORPH_PARTICLE_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.04, d);
    float alpha = pow(core, 2.2) * uOpacity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

/**
 * Controlled GPU-light particle system performing ballistic disintegration on
 * section transitions followed by smooth orbital reconstruction around the active world.
 */
export function ParticleMorphCloud({
  activeSection,
  orbitScale,
  qualityTier,
  prefersReducedMotion,
  elapsedTimeRef,
}: ParticleMorphCloudProps) {
  const pointsRef = useRef<Points>(null);
  const count = qualityTier.tier === 'mobile-conserving' ? 160 : 260;
  const prevSectionRef = useRef<SectionId>(activeSection);
  const burstRef = useRef<number>(0);

  const anchorsRef = useRef<Float32Array>(new Float32Array(count * 3));
  const velocitiesRef = useRef<Float32Array>(new Float32Array(count * 3));

  const geometry = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const [ox, oy, oz] = computeFormationOffset(0, i, count);
      pos[i * 3] = ox;
      pos[i * 3 + 1] = oy;
      pos[i * 3 + 2] = oz;
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(pos, 3));
    return geo;
  }, [count]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: MORPH_PARTICLE_VERTEX,
        fragmentShader: MORPH_PARTICLE_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: {
          uPixelRatio: { value: qualityTier.dpr[1] },
          uSize: { value: qualityTier.tier === 'mobile-conserving' ? 1.8 : 1.65 },
          uColor: { value: new Color('#FFB347') },
          uOpacity: { value: 0.42 },
        },
      }),
    [qualityTier.dpr, qualityTier.tier],
  );

  useEffect(() => {
    const anchorArr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const [ox, oy, oz] = computeFormationOffset(SECTION_SHAPES[activeSection] ?? 0, i, count);
      anchorArr[i * 3] = ox;
      anchorArr[i * 3 + 1] = oy;
      anchorArr[i * 3 + 2] = oz;
    }
    anchorsRef.current = anchorArr;
    velocitiesRef.current = new Float32Array(count * 3);
    // Initial geometry population already reflects formation 0
  }, [count, activeSection]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useEffect(() => {
    if (prevSectionRef.current === activeSection) return;
    prevSectionRef.current = activeSection;

    const sectionIdx = SECTION_SHAPES[activeSection] ?? 0;
    const anchors = anchorsRef.current;
    const velocities = velocitiesRef.current;

    for (let i = 0; i < count; i++) {
      const [tx, ty, tz] = computeFormationOffset(sectionIdx, i, count);
      anchors[i * 3] = tx;
      anchors[i * 3 + 1] = ty;
      anchors[i * 3 + 2] = tz;

      if (!prefersReducedMotion) {
        const radial = Math.hypot(tx, tz) || 1;
        velocities[i * 3] = (tx / radial) * 2.4 + Math.sin(i * 1.7) * 0.7;
        velocities[i * 3 + 1] = ((i % 5) - 2) * 0.45;
        velocities[i * 3 + 2] = (tz / radial) * 2.4 + Math.cos(i * 1.3) * 0.7;
      }
    }

    burstRef.current = performance.now();

    const targetHex =
      activeSection === 'hero'
        ? '#FFB347'
        : SOLAR_SYSTEM_PLANETS.find((p) => p.sectionId === activeSection)?.color ?? '#DCE4F0';
    const mat = pointsRef.current?.material as ShaderMaterial | undefined;
    if (mat?.uniforms?.uColor) {
      (mat.uniforms.uColor.value as Color).set(targetHex);
    }
  }, [activeSection, count, prefersReducedMotion]);

  useFrame((_, delta) => {
    const pts = pointsRef.current;
    if (!pts) return;

    const t = elapsedTimeRef.current ?? 0;
    if (activeSection === 'hero') {
      pts.position.set(0, 0, 0);
    } else {
      const planet = getPlanetDefinition(activeSection);
      const [px, py, pz] = getPlanetWorldPosition(planet, t, orbitScale);
      pts.position.set(px, py, pz);
    }

    if (prefersReducedMotion) return;

    const dt = Math.min(delta, 0.05);
    pts.rotation.y += dt * 0.14;

    const posAttr = pts.geometry.getAttribute('position') as BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const anchors = anchorsRef.current;
    const velocities = velocitiesRef.current;
    const pull = 1 - Math.exp(-dt * 5.2);
    const drag = Math.exp(-dt * 6.5);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      velocities[i3] *= drag;
      velocities[i3 + 1] *= drag;
      velocities[i3 + 2] *= drag;

      arr[i3] += (anchors[i3] - arr[i3]) * pull + velocities[i3] * dt;
      arr[i3 + 1] += (anchors[i3 + 1] - arr[i3 + 1]) * pull + velocities[i3 + 1] * dt;
      arr[i3 + 2] += (anchors[i3 + 2] - arr[i3 + 2]) * pull + velocities[i3 + 2] * dt;
    }
    posAttr.needsUpdate = true;

    const burstAge = burstRef.current > 0 ? performance.now() - burstRef.current : 9999;
    const mat = pts.material as ShaderMaterial | undefined;
    if (mat?.uniforms?.uOpacity) {
      mat.uniforms.uOpacity.value = burstAge < 650 ? 0.68 : 0.4;
    }
  });

  return <points ref={pointsRef} geometry={geometry} material={material} frustumCulled={false} />;
}
