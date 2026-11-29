import '@react-three/fiber';
import { useFrame, useThree } from '@react-three/fiber';
import { useRef, type RefObject } from 'react';
import { Vector3 } from 'three';
import type {
  OrbitControlVector,
  UniverseNavigationMode,
  UniversePointerVector,
} from '@/context/UniverseNavigationContext';
import type { SectionId } from '@/data/sections';
import {
  getPlanetDefinition,
  getPlanetWorldPosition,
  type PlanetId,
} from '@/three/universeConfig';
import type { QualityTierConfig } from '@/three/useQualityTier';

export interface CosmicCameraRigProps {
  activeSection: SectionId;
  navigationMode: UniverseNavigationMode;
  selectedPlanet: PlanetId | null;
  hoveredPlanet: PlanetId | null;
  hoveredBodyRef?: RefObject<PlanetId | null>;
  orbitScale: number;
  viewportAspect?: number;
  prefersReducedMotion: boolean;
  qualityTier: QualityTierConfig;
  pointerRef: RefObject<UniversePointerVector>;
  orbitControlRef: RefObject<OrbitControlVector>;
  isGyroActiveRef?: RefObject<boolean>;
  elapsedTimeRef: RefObject<number>;
  scrollVelocityRef?: RefObject<number>;
  planetPulseRef?: RefObject<Record<PlanetId, number>>;
}

/**
 * Single authoritative damped camera controller reconciling free exploration
 * (Hero solar-system overview + user drag orbit) and guided scrolling per section.
 */
export function CosmicCameraRig({
  activeSection,
  navigationMode,
  selectedPlanet,
  hoveredPlanet,
  hoveredBodyRef,
  orbitScale,
  viewportAspect = 1.6,
  prefersReducedMotion,
  qualityTier,
  pointerRef,
  orbitControlRef,
  isGyroActiveRef,
  elapsedTimeRef,
  scrollVelocityRef,
  planetPulseRef,
}: CosmicCameraRigProps) {
  const { camera } = useThree();
  const targetLookAtRef = useRef<Vector3>(new Vector3(0, 0, 0));
  const currentLookAtRef = useRef<Vector3>(new Vector3(0, 0, 0));
  const targetCamPosRef = useRef<Vector3>(new Vector3(-1.5, 4.8, 15.8));
  const frozenPtrRef = useRef<UniversePointerVector>({ x: 0, y: 0 });
  const initializedRef = useRef<boolean>(false);
  const lastFocusRef = useRef<string>('hero');
  const isTransitioningRef = useRef<boolean>(false);

  useFrame((_, delta) => {
    const isBodyHovered = (hoveredBodyRef?.current ?? hoveredPlanet) !== null;
    const dt = prefersReducedMotion ? 1 : Math.min(delta, 0.05);
    const t = elapsedTimeRef.current ?? 0;
    const isExploreOverview =
      navigationMode === 'explore' && activeSection === 'hero';
    const focusKey = isExploreOverview
      ? 'hero'
      : activeSection !== 'hero'
        ? activeSection
        : selectedPlanet && selectedPlanet !== 'sun'
          ? selectedPlanet
          : 'about';
    if (lastFocusRef.current !== focusKey) {
      lastFocusRef.current = focusKey;
      isTransitioningRef.current = true;
    }

    const parallaxActive =
      !prefersReducedMotion &&
      (qualityTier.enablePointerParallax || Boolean(isGyroActiveRef?.current));
    const rawPtr = parallaxActive
      ? pointerRef.current ?? { x: 0, y: 0 }
      : { x: 0, y: 0 };
    if (!isBodyHovered) {
      frozenPtrRef.current = { x: rawPtr.x, y: rawPtr.y };
    }
    const ptr = frozenPtrRef.current;

    const rawVel = prefersReducedMotion ? 0 : (scrollVelocityRef?.current ?? 0);
    const scrollVel = Math.max(-2.6, Math.min(2.6, rawVel));
    const readPulse = (planetId: PlanetId): number => {
      if (prefersReducedMotion) return 0;
      const stamped = planetPulseRef?.current?.[planetId] ?? 0;
      if (stamped <= 0) return 0;
      const ageMs = performance.now() - stamped;
      if (ageMs > 2600) return 0;
      return ageMs <= 0 ? 1.15 : Math.exp(-ageMs / 420);
    };

    const isPortrait = viewportAspect < 0.85;

    if (isExploreOverview) {
      const orbit = orbitControlRef.current ?? { yaw: 0, pitch: 0, zoom: 1 };
      const isDesktop = qualityTier.tier === 'desktop-high';
      const pulse = readPulse('sun');
      // Center the solar core symmetrically behind Austin's Hero silhouette so planets frame cleanly on both desktop & mobile
      const heroLookX = 0;
      const baseRadius =
        ((isPortrait ? 21.4 : isDesktop ? 17.6 : 19.6) * (1 - pulse * 0.04)) /
        Math.max(0.75, Math.min(1.4, orbit.zoom));
      const yaw = orbit.yaw + ptr.x * 0.16;
      const pitch = (isPortrait ? 0.38 : 0.34) + orbit.pitch - ptr.y * 0.08 - scrollVel * 0.025;

      const camX = heroLookX + Math.sin(yaw) * baseRadius;
      const camY = Math.sin(pitch) * baseRadius * 0.72 + (isPortrait ? 1.65 : 1.1);
      const camZ = Math.cos(yaw) * Math.cos(pitch) * baseRadius - scrollVel * 0.52;

      targetCamPosRef.current.set(camX, camY, camZ);
      targetLookAtRef.current.set(heroLookX, isPortrait ? 0.45 : isDesktop ? -0.35 : -0.1, 0);
    } else {
      const focusSection =
        activeSection !== 'hero'
          ? activeSection
          : selectedPlanet && selectedPlanet !== 'sun'
            ? selectedPlanet
            : 'about';

      const planet = getPlanetDefinition(focusSection);
      const [px, py, pz] = getPlanetWorldPosition(planet, t, orbitScale);
      const pulse = readPulse(planet.id);

      // Approach each planet tangentially from slightly sunward so the central Sun stays
      // behind/aside the camera rather than flaring behind UI headings, illuminating a rich crescent
      const radialLen = Math.hypot(px, pz) || 1;
      const rx = px / radialLen;
      const rz = pz / radialLen;
      const tx = -rz;
      const tz = rx;

      const isDesktop = qualityTier.tier === 'desktop-high';
      const maxSunClearDist = Math.max(2.9, planet.orbitRadius * orbitScale * 0.88);
      const preferredDist = planet.hasRing
        ? Math.max(5.2, planet.radius * 8.4)
        : Math.max(4.4, planet.radius * 7.0);
      const scrollDolly = 1 - Math.sign(scrollVel) * Math.min(0.08, Math.abs(scrollVel) * 0.032);
      const camDist =
        Math.min(maxSunClearDist, isDesktop ? preferredDist : preferredDist * (isPortrait ? 1.12 : 1.08)) *
        (1 - pulse * 0.085) *
        scrollDolly;
      const sideBias = isDesktop ? 1.65 : isPortrait ? 0.12 : 0.95;

      // Nearly sunward + slight tangent keeps the central Sun behind the camera shoulder
      // Plus subtle directional scroll chase response down & up
      const offsetVecX = tx * (0.28 + scrollVel * 0.06) - rx * 0.96;
      const offsetVecZ = tz * (0.28 + scrollVel * 0.06) - rz * 0.96;

      const camX = px + offsetVecX * camDist + ptr.x * 0.35;
      const camY = py + (isDesktop ? 1.05 : isPortrait ? 1.25 : 1.35) - ptr.y * 0.22 - scrollVel * 0.14;
      const camZ = pz + offsetVecZ * camDist;

      // Project planet toward right flank on wide desktop, and centered-high in mobile portrait
      const dirX = px - camX;
      const dirZ = pz - camZ;
      const dirLen = Math.hypot(dirX, dirZ) || 1;
      const screenLeftX = dirZ / dirLen;
      const screenLeftZ = -dirX / dirLen;

      targetCamPosRef.current.set(camX, camY, camZ);
      targetLookAtRef.current.set(
        px + screenLeftX * sideBias,
        py - (isDesktop ? 0.12 : isPortrait ? 0.18 : 0.55),
        pz + screenLeftZ * sideBias,
      );
    }

    if (!initializedRef.current) {
      initializedRef.current = true;
      isTransitioningRef.current = false;
      camera.position.copy(targetCamPosRef.current);
      currentLookAtRef.current.copy(targetLookAtRef.current);
      camera.lookAt(currentLookAtRef.current);
      return;
    }

    const isActivelyScrolling = Math.abs(scrollVel) >= 0.06;
    const hoverLocked =
      !isTransitioningRef.current &&
      !isActivelyScrolling &&
      (hoveredBodyRef?.current !== undefined
        ? hoveredBodyRef.current !== null
        : hoveredPlanet !== null);
    if (hoverLocked) {
      return;
    }

    const alpha = prefersReducedMotion ? 1 : 1 - Math.exp(-dt * 5.6);
    camera.position.lerp(targetCamPosRef.current, alpha);
    currentLookAtRef.current.lerp(targetLookAtRef.current, alpha);
    camera.lookAt(currentLookAtRef.current);

    if (
      isTransitioningRef.current &&
      camera.position.distanceTo(targetCamPosRef.current) < 0.35
    ) {
      isTransitioningRef.current = false;
    }
  });

  return null;
}
