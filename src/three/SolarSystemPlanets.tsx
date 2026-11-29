import '@react-three/fiber';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import {
  AdditiveBlending,
  BackSide,
  Color,
  DoubleSide,
  ShaderMaterial,
  type CanvasTexture,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
  type MeshStandardMaterial,
} from 'three';
import {
  createMoonTextures,
  createPlanetTextures,
  createSolarTexture,
} from '@/three/planetTextures';
import {
  COSMIC_PALETTE,
  getPlanetWorldPosition,
  SOLAR_SYSTEM_PLANETS,
  type PlanetDefinition,
  type PlanetId,
} from '@/three/universeConfig';
import type { QualityTierConfig } from '@/three/useQualityTier';

export interface SolarSystemPlanetsProps {
  qualityTier: QualityTierConfig;
  prefersReducedMotion: boolean;
  hoveredPlanet: PlanetId | null;
  selectedPlanet: PlanetId | null;
  orbitScale: number;
  onHoverPlanet: (id: PlanetId | null) => void;
  onSelectPlanet: (id: PlanetId) => void;
  elapsedTimeRef: RefObject<number>;
  planetPulseRef?: RefObject<Record<PlanetId, number>>;
}

/**
 * Physically inspired BackSide Rayleigh atmospheric limb shader.
 * Couples zero-edge Fresnel falloff with world-space solar phase scatter so the sunlit
 * planetary horizon glows crisply while the night hemisphere blends smoothly into deep space.
 */
function createAtmosphericHaloMaterial(
  hexColor: string,
  shellRatio: number,
  initialIntensity: number,
  phaseBias = 0.42,
): ShaderMaterial {
  const cosAtInnerLimb = Math.sqrt(
    Math.max(0.05, 1 - 1 / (shellRatio * shellRatio)),
  );
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: BackSide,
    uniforms: {
      uColor: { value: new Color(hexColor) },
      uIntensity: { value: initialIntensity },
      uMaxCos: { value: cosAtInnerLimb },
      uPhaseBias: { value: phaseBias },
    },
    vertexShader: `
      varying vec3 vViewNormal;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPosition.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vec4 mvPosition = viewMatrix * worldPosition;
        vViewNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uMaxCos;
      uniform float uPhaseBias;
      varying vec3 vViewNormal;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        float rimCos = clamp(-dot(normalize(vViewNormal), normalize(vViewDir)), 0.0, 1.0);
        float normRim = clamp(rimCos / max(uMaxCos, 0.001), 0.0, 1.0);
        vec3 toSun = normalize(-vWorldPos + vec3(0.0001));
        float sunScatter = clamp(dot(normalize(vWorldNormal), toSun) * 0.5 + 0.5, 0.0, 1.0);
        float phaseMod = mix(uPhaseBias, 1.12, pow(sunScatter, 1.25));
        float alpha = pow(normRim, 2.6) * smoothstep(0.0, 0.24, normRim) * uIntensity * phaseMod;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}

/**
 * Radial GLSL planetary ring shader computing exact polar distance in ring-local XY coordinates
 * with anti-aliased Cassini & Encke gaps, fine optical dust density bands, solar lighting,
 * and genuine planet night-side shadow projection across the rear arc of the ring.
 */
function createPlanetaryRingShaderMaterial(
  primaryHex: string,
  rimHex: string,
  innerRadius: number,
  outerRadius: number,
  planetRadius: number,
): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: {
      uPrimary: { value: new Color(primaryHex) },
      uRim: { value: new Color(rimHex) },
      uInnerR: { value: innerRadius },
      uOuterR: { value: outerRadius },
      uPlanetR: { value: planetRadius },
      uOpacity: { value: 0.78 },
    },
    vertexShader: `
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      varying vec3 vPlanetCenter;
      void main() {
        vLocalPos = position;
        vPlanetCenter = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uPrimary;
      uniform vec3 uRim;
      uniform float uInnerR;
      uniform float uOuterR;
      uniform float uPlanetR;
      uniform float uOpacity;
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      varying vec3 vPlanetCenter;

      void main() {
        float dist = length(vLocalPos.xy);
        float r = clamp((dist - uInnerR) / max(uOuterR - uInnerR, 0.001), 0.0, 1.0);

        float innerFade = smoothstep(0.01, 0.14, r);
        float outerFade = 1.0 - smoothstep(0.86, 0.99, r);

        // Concentric Saturnian Cassini + Encke gaps & silky optical density wavelets
        float cassini = mix(0.08, 1.0, smoothstep(0.018, 0.048, abs(r - 0.61)));
        float encke = mix(0.22, 1.0, smoothstep(0.008, 0.022, abs(r - 0.84)));
        float macroBands = 0.68 + 0.32 * sin(r * 26.0) * cos(r * 11.0);
        float fineDust = 0.84 + 0.16 * sin(r * 86.0 + 0.6);

        vec3 rel = vWorldPos - vPlanetCenter;
        vec3 sunDir = normalize(-vPlanetCenter + vec3(0.0001));
        float alongSun = dot(rel, sunDir);
        vec3 perpToSun = rel - sunDir * alongSun;
        float cylDist = length(perpToSun);
        // Planet casts soft umbra/penumbra shadow on ring regions behind planet away from Sun
        float shadowFactor = alongSun < 0.0
          ? smoothstep(uPlanetR * 0.86, uPlanetR * 1.12, cylDist)
          : 1.0;

        vec3 iceTint = mix(uPrimary, vec3(0.88, 0.90, 0.94), 0.42);
        vec3 ridgeTint = mix(uRim, vec3(0.96, 0.97, 0.99), 0.52);
        vec3 color = mix(iceTint, ridgeTint, smoothstep(0.45, 0.95, macroBands)) * mix(0.24, 1.05, shadowFactor);

        float alpha = clamp(innerFade * outerFade * cassini * encke * macroBands * fineDust * uOpacity, 0.0, 0.92);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(color, alpha);
      }
    `,
  });
}

function OrbitingPlanet({
  planet,
  orbitScale,
  qualityTier,
  prefersReducedMotion,
  isHovered,
  isSelected,
  onHoverPlanet,
  onSelectPlanet,
  elapsedTimeRef,
  planetPulseRef,
  moonTexture,
}: {
  planet: PlanetDefinition;
  orbitScale: number;
  qualityTier: QualityTierConfig;
  prefersReducedMotion: boolean;
  isHovered: boolean;
  isSelected: boolean;
  onHoverPlanet: (id: PlanetId | null) => void;
  onSelectPlanet: (id: PlanetId) => void;
  elapsedTimeRef: RefObject<number>;
  planetPulseRef?: RefObject<Record<PlanetId, number>>;
  moonTexture: { map: CanvasTexture; bumpMap: CanvasTexture };
}) {
  const groupRef = useRef<Group>(null);
  const sphereRef = useRef<Mesh>(null);
  const cloudRef = useRef<Mesh>(null);
  const haloMeshRef = useRef<Mesh>(null);
  const matRef = useRef<MeshStandardMaterial>(null);
  const reticleRef = useRef<Mesh>(null);
  const reticleMatRef = useRef<MeshBasicMaterial>(null);
  const ringRef = useRef<Mesh>(null);
  const moonGroupRef = useRef<Group>(null);
  const hoverDepthRef = useRef(0);

  const planetTextures = useMemo(
    () => createPlanetTextures(planet),
    [planet],
  );
  const ringMaterial = useMemo(
    () =>
      planet.hasRing
        ? createPlanetaryRingShaderMaterial(
            planet.color,
            planet.rimColor,
            planet.radius * 1.38,
            planet.radius * 2.22,
            planet.radius,
          )
        : null,
    [planet.hasRing, planet.color, planet.rimColor, planet.radius],
  );
  const atmosphereMaterial = useMemo(
    () => createAtmosphericHaloMaterial(planet.rimColor, 1.2, 0.34, 0.34),
    [planet.rimColor],
  );

  useEffect(() => {
    return () => {
      planetTextures.map.dispose();
      planetTextures.bumpMap.dispose();
      planetTextures.roughnessMap?.dispose();
      planetTextures.cloudMap?.dispose();
      ringMaterial?.dispose();
      atmosphereMaterial.dispose();
      if (typeof document !== 'undefined') document.body.style.cursor = 'auto';
    };
  }, [planetTextures, ringMaterial, atmosphereMaterial]);

  const isHighlighted = isHovered || isSelected;

  useFrame((_, delta) => {
    const dt = prefersReducedMotion ? 0 : Math.min(delta, 0.05);
    const t = elapsedTimeRef.current ?? 0;
    const stamped = planetPulseRef?.current?.[planet.id] ?? 0;
    const ageMs = stamped > 0 ? performance.now() - stamped : Infinity;
    const rawPulse =
      prefersReducedMotion || stamped <= 0 || ageMs > 2600
        ? 0
        : ageMs <= 0
          ? 1.15
          : Math.exp(-ageMs / 420);

    if (groupRef.current) {
      const [x, y, z] = getPlanetWorldPosition(planet, t, orbitScale);
      groupRef.current.position.set(x, y, z);

      const targetScale =
        (isHovered ? 1.1 : isSelected ? 1.045 : 1.0) + rawPulse * 0.05;
      const curScale = groupRef.current.scale.x;
      const nextScale =
        curScale + (targetScale - curScale) * (prefersReducedMotion ? 1 : 0.14);
      groupRef.current.scale.setScalar(nextScale);
    }

    if (sphereRef.current && !prefersReducedMotion) {
      sphereRef.current.rotation.y +=
        dt * (isHovered ? 0.36 : 0.16 + rawPulse * 0.28);
    }

    if (cloudRef.current && !prefersReducedMotion) {
      cloudRef.current.rotation.y +=
        dt * (isHovered ? 0.44 : 0.21 + rawPulse * 0.32);
    }

    if (moonGroupRef.current && !prefersReducedMotion) {
      moonGroupRef.current.rotation.y += dt * (isHighlighted ? 0.62 : 0.44);
    }

    if (ringRef.current && !prefersReducedMotion) {
      ringRef.current.rotation.z += dt * (0.06 + rawPulse * 0.08);
    }

    if (reticleRef.current && !prefersReducedMotion) {
      reticleRef.current.rotation.z -= dt * (0.28 + rawPulse * 0.5);
    }

    if (reticleMatRef.current) {
      const targetReticleOpacity = isHovered
        ? 0.72
        : Math.min(0.68, (isSelected ? 0.24 : 0) + rawPulse * 0.56);
      reticleMatRef.current.opacity +=
        (targetReticleOpacity - reticleMatRef.current.opacity) *
        (prefersReducedMotion ? 1 : 0.16);
    }

    const haloMat = haloMeshRef.current?.material as ShaderMaterial | undefined;
    const haloUniform = haloMat?.uniforms?.uIntensity;
    if (haloUniform) {
      const targetHalo =
        (isHovered ? 0.56 : isSelected ? 0.4 : 0.27) + rawPulse * 0.26;
      haloUniform.value +=
        (targetHalo - haloUniform.value) * (prefersReducedMotion ? 1 : 0.16);
    }

    const rMat = ringRef.current?.material as ShaderMaterial | undefined;
    const rOpacity = rMat?.uniforms?.uOpacity;
    if (rOpacity) {
      const targetRingOp = isHighlighted ? 0.92 : 0.74;
      rOpacity.value += (targetRingOp - rOpacity.value) * (prefersReducedMotion ? 1 : 0.16);
    }

    if (matRef.current) {
      const targetEmissive =
        (isHovered ? 0.18 : isSelected ? 0.11 : 0.045) + rawPulse * 0.18;
      matRef.current.emissiveIntensity +=
        (targetEmissive - matRef.current.emissiveIntensity) *
        (prefersReducedMotion ? 1 : 0.16);
    }
  });

  const isGasGiant =
    planet.bandStyle === 'jovian' ||
    planet.bandStyle === 'sovereign' ||
    planet.bandStyle === 'molecular';
  const r = planet.radius;
  const orbitR = planet.orbitRadius * orbitScale;
  const sphereSegs = qualityTier.tier === 'desktop-high' ? 48 : 38;
  const bumpScale = isGasGiant ? 0.018 : 0.052;
  const roughness =
    planet.bandStyle === 'oceanic' ? 0.94 : isGasGiant ? 0.64 : 0.9;
  const axialTilt = (planet.inclination || 0.06) * 1.45 + 0.09;

  // Render moons & inclined lunar orbits across ALL viewport tiers (desktop, tablet, mobile)
  const moons = useMemo(() => {
    return Array.from({ length: planet.moonCount }, (_, idx) => ({
      id: `${planet.id}-moon-${idx}`,
      orbit: r * (1.72 + idx * 0.48),
      size: Math.max(0.06, r * (0.145 - idx * 0.03)),
      angle: idx * 2.2 + planet.initialAngle,
      tilt: idx === 0 ? 0.2 : -0.26,
    }));
  }, [planet.id, planet.moonCount, planet.initialAngle, r]);

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hoverDepthRef.current += 1;
    onHoverPlanet(planet.id);
    if (typeof document !== 'undefined') document.body.style.cursor = 'pointer';
  };

  const handleOut = () => {
    hoverDepthRef.current = Math.max(0, hoverDepthRef.current - 1);
    if (hoverDepthRef.current === 0) {
      onHoverPlanet(null);
      if (typeof document !== 'undefined') document.body.style.cursor = 'auto';
    }
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 16) return;
    hoverDepthRef.current = 0;
    onHoverPlanet(null);
    if (typeof document !== 'undefined') document.body.style.cursor = 'auto';
    onSelectPlanet(planet.id);
  };

  return (
    <>
      {/* Delicate celestial orbit path track */}
      <mesh rotation={[Math.PI / 2 - planet.inclination, 0, 0]}>
        <torusGeometry args={[orbitR, isHighlighted ? 0.01 : 0.006, 8, 128]} />
        <meshBasicMaterial
          color={isHighlighted ? planet.color : COSMIC_PALETTE.orbitTrack}
          transparent
          opacity={isHighlighted ? 0.44 : 0.16}
          depthWrite={false}
        />
      </mesh>

      {/* Orbiting Celestial Body */}
      <group ref={groupRef}>
        <group rotation={[axialTilt, 0, axialTilt * 0.35]}>
          <mesh ref={sphereRef}>
            <sphereGeometry args={[r, sphereSegs, sphereSegs]} />
            <meshStandardMaterial
              ref={matRef}
              map={planetTextures.map}
              bumpMap={planetTextures.bumpMap}
              bumpScale={bumpScale}
              roughnessMap={planetTextures.roughnessMap}
              roughness={roughness}
              metalness={planet.bandStyle === 'orbital' ? 0.12 : 0.04}
              emissive={new Color(planet.color)}
              emissiveIntensity={0.03}
            />
          </mesh>

          {/* Drifting concentric cloud atmosphere shell */}
          {planetTextures.cloudMap && (
            <mesh ref={cloudRef} scale={1.032}>
              <sphereGeometry args={[r, sphereSegs, sphereSegs]} />
              <meshStandardMaterial
                map={planetTextures.cloudMap}
                transparent
                opacity={isHovered ? 0.88 : 0.72}
                roughness={0.86}
                metalness={0}
                depthWrite={false}
              />
            </mesh>
          )}

          {/* Saturnian / Jovian multi-band planetary rings with concentric gaps & planet shadow */}
          {ringMaterial && (
            <mesh
              ref={ringRef}
              rotation={[Math.PI / 2.35, 0.26, 0]}
              onPointerOver={handleOver}
              onPointerOut={handleOut}
              onClick={handleClick}
              material={ringMaterial}
            >
              <ringGeometry args={[r * 1.38, r * 2.22, 96]} />
            </mesh>
          )}

          {/* Interactive Equatorial Orbital Lock / Pulse Reticle */}
          <mesh ref={reticleRef} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[r * (planet.hasRing ? 2.34 : 1.46), 0.011, 8, 96]} />
            <meshBasicMaterial
              ref={reticleMatRef}
              color={planet.rimColor}
              transparent
              opacity={0}
              depthWrite={false}
            />
          </mesh>
        </group>

        {/* Generous invisible pointer collider so hovering/clicking a planet pauses and redirects reliably */}
        <mesh
          onPointerOver={handleOver}
          onPointerOut={handleOut}
          onClick={handleClick}
        >
          <sphereGeometry args={[Math.max(r * 1.78, 0.78), 20, 20]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* Soft seamless Fresnel Rayleigh atmospheric limb glow */}
        <mesh ref={haloMeshRef} scale={1.2} material={atmosphereMaterial}>
          <sphereGeometry args={[r, sphereSegs, sphereSegs]} />
        </mesh>

        {/* Orbiting cratered rocky satellites with inclined orbital hairlines */}
        {moons.length > 0 && (
          <group ref={moonGroupRef}>
            {moons.map((moon, mIdx) => (
              <group key={moon.id} rotation={[moon.tilt, 0, mIdx * 0.28]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[moon.orbit, 0.0045, 8, 72]} />
                  <meshBasicMaterial
                    color={isHighlighted ? planet.rimColor : COSMIC_PALETTE.orbitTrack}
                    transparent
                    opacity={isHighlighted ? 0.42 : 0.18}
                    depthWrite={false}
                  />
                </mesh>
                <mesh
                  position={[
                    Math.cos(moon.angle) * moon.orbit,
                    0,
                    Math.sin(moon.angle) * moon.orbit,
                  ]}
                >
                  <sphereGeometry args={[moon.size, 22, 22]} />
                  <meshStandardMaterial
                    map={moonTexture.map}
                    bumpMap={moonTexture.bumpMap}
                    bumpScale={0.024}
                    color={mIdx % 2 === 0 ? '#E2E8F2' : '#B8C4D8'}
                    roughness={0.88}
                    metalness={0.04}
                  />
                </mesh>
              </group>
            ))}
          </group>
        )}
      </group>
    </>
  );
}

export function SolarSystemPlanets({
  qualityTier,
  prefersReducedMotion,
  hoveredPlanet,
  selectedPlanet,
  orbitScale,
  onHoverPlanet,
  onSelectPlanet,
  elapsedTimeRef,
  planetPulseRef,
}: SolarSystemPlanetsProps) {
  const sunRef = useRef<Mesh>(null);
  const sunHaloRef = useRef<Mesh>(null);
  const sunOuterHaloRef = useRef<Mesh>(null);
  const sunTexture = useMemo(() => createSolarTexture(), []);
  const sharedMoonTexture = useMemo(() => createMoonTextures(29), []);
  const sunCoronaMaterial = useMemo(
    () => createAtmosphericHaloMaterial('#FFCC70', 1.24, 0.72, 1.0),
    [],
  );
  const sunOuterCoronaMaterial = useMemo(
    () => createAtmosphericHaloMaterial(COSMIC_PALETTE.sunCorona, 1.62, 0.34, 1.0),
    [],
  );

  useEffect(() => {
    return () => {
      sunTexture.dispose();
      sharedMoonTexture.map.dispose();
      sharedMoonTexture.bumpMap.dispose();
      sunCoronaMaterial.dispose();
      sunOuterCoronaMaterial.dispose();
    };
  }, [sunTexture, sharedMoonTexture, sunCoronaMaterial, sunOuterCoronaMaterial]);

  const isSunActive = hoveredPlanet === 'sun' || selectedPlanet === 'sun';

  useFrame((_, delta) => {
    const dt = prefersReducedMotion ? 0 : Math.min(delta, 0.05);
    const stamped = planetPulseRef?.current?.sun ?? 0;
    const ageMs = stamped > 0 ? performance.now() - stamped : Infinity;
    const sunPulse =
      prefersReducedMotion || stamped <= 0 || ageMs > 2600
        ? 0
        : ageMs <= 0
          ? 1.15
          : Math.exp(-ageMs / 420);
    if (sunRef.current && !prefersReducedMotion) {
      sunRef.current.rotation.y += dt * (0.08 + sunPulse * 0.16);
    }
    const haloMat = sunHaloRef.current?.material as ShaderMaterial | undefined;
    const haloUniform = haloMat?.uniforms?.uIntensity;
    if (haloUniform) {
      const targetIntensity = (isSunActive ? 0.84 : 0.68) + sunPulse * 0.24;
      haloUniform.value += (targetIntensity - haloUniform.value) * (prefersReducedMotion ? 1 : 0.12);
    }
    const outerMat = sunOuterHaloRef.current?.material as ShaderMaterial | undefined;
    const outerUniform = outerMat?.uniforms?.uIntensity;
    if (outerUniform) {
      const targetOuter = (isSunActive ? 0.44 : 0.3) + sunPulse * 0.16;
      outerUniform.value += (targetOuter - outerUniform.value) * (prefersReducedMotion ? 1 : 0.12);
    }
  });

  const handleSunOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHoverPlanet('sun');
    if (typeof document !== 'undefined') document.body.style.cursor = 'pointer';
  };

  const handleSunOut = () => {
    onHoverPlanet(null);
    if (typeof document !== 'undefined') document.body.style.cursor = 'auto';
  };

  const handleSunClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 16) return;
    onHoverPlanet(null);
    if (typeof document !== 'undefined') document.body.style.cursor = 'auto';
    onSelectPlanet('sun');
  };

  return (
    <group>
      {/* Central Sun Star Core */}
      <group>
        <mesh ref={sunRef}>
          <sphereGeometry args={[1.15, 48, 48]} />
          <meshStandardMaterial
            map={sunTexture}
            roughness={0.78}
            metalness={0.0}
            emissive={new Color('#FFAE48')}
            emissiveMap={sunTexture}
            emissiveIntensity={isSunActive ? 1.72 : 1.48}
          />
        </mesh>

        {/* Inner hot chromosphere & extended soft solar corona */}
        <mesh ref={sunHaloRef} scale={1.24} material={sunCoronaMaterial}>
          <sphereGeometry args={[1.15, 40, 40]} />
        </mesh>
        <mesh ref={sunOuterHaloRef} scale={1.62} material={sunOuterCoronaMaterial}>
          <sphereGeometry args={[1.15, 40, 40]} />
        </mesh>

        {/* Generous invisible pointer collider matching solar corona so hovering/clicking Sun redirects reliably */}
        <mesh
          onPointerOver={handleSunOver}
          onPointerOut={handleSunOut}
          onClick={handleSunClick}
        >
          <sphereGeometry args={[1.68, 24, 24]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* Physical inverse-square-like solar light illuminating planet terminators */}
        <pointLight
          position={[0, 0, 0]}
          intensity={38}
          distance={58}
          decay={1.15}
          color="#FFE8C2"
        />
      </group>

      {/* Six Portfolio Planet Worlds */}
      {SOLAR_SYSTEM_PLANETS.map((planet) => (
        <OrbitingPlanet
          key={planet.id}
          planet={planet}
          orbitScale={orbitScale}
          qualityTier={qualityTier}
          prefersReducedMotion={prefersReducedMotion}
          isHovered={hoveredPlanet === planet.id}
          isSelected={selectedPlanet === planet.id}
          onHoverPlanet={onHoverPlanet}
          onSelectPlanet={onSelectPlanet}
          elapsedTimeRef={elapsedTimeRef}
          planetPulseRef={planetPulseRef}
          moonTexture={sharedMoonTexture}
        />
      ))}
    </group>
  );
}
