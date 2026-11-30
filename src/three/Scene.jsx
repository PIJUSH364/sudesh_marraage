import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { flapTexture, letterTexture, pocketTexture, sealTexture, stampTexture } from './textures.js';
import { aim, aimOf, startTilt } from './tilt.js';
import { bengaliFlowers } from './flowers.js';

/* ---------- maths ---------- */
const DIST = 9;
const FOV = 35;
const VIS_H = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * DIST; // world height visible at z = 0
const clamp01 = t => Math.min(1, Math.max(0, t));
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeBack = t => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2);
const lerp = THREE.MathUtils.lerp;
const MARIGOLD = ['#E8650F', '#F28C1B', '#FFA42B', '#FFBE3D'];

function useFontsReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    const loads = [
      document.fonts.load('64px "Tiro Bangla"', 'শুভ প্রীতিভোজ সু-রি'),
      document.fonts.load('150px "Great Vibes"', 'Sudesh & Rini'),
      document.fonts.load('40px "Special Elite"', 'SUN'),
      document.fonts.load('italic 34px "Cormorant Garamond"', 'Amantran'),
    ];
    Promise.race([Promise.all(loads), new Promise(r => setTimeout(r, 3000))]).then(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, []);
  return ready;
}

/* ---------- camera: fly-in on load, then follows page scroll with pointer parallax ---------- */
function Rig({ reduce }) {
  const { camera, size } = useThree();
  const born = useRef(null);
  const off = useRef({ x: 0, y: 0 });
  useFrame(state => {
    // timed on the clock (not per frame) so slow devices still finish the fly-in on time
    if (born.current === null) born.current = state.clock.elapsedTime;
    const e = reduce ? 1 : easeOut(clamp01((state.clock.elapsedTime - born.current) / 2.6));
    const lookY = -window.scrollY * (VIS_H / size.height);
    const a = aimOf(state);
    off.current.x = lerp(off.current.x, reduce ? 0 : a.x * 0.45, 0.05);
    off.current.y = lerp(off.current.y, reduce ? 0 : a.y * 0.3, 0.05);
    camera.position.set(off.current.x - (1 - e) * 4, lookY + off.current.y + (1 - e) * 3, DIST + (1 - e) * 8);
    camera.lookAt(0, lookY, 0);
    camera.userData.lookY = lookY;
  });
  return null;
}

function Lights() {
  return (
    <>
      <ambientLight intensity={1.3} color="#fff6ea" />
      <hemisphereLight args={['#fffaf0', '#c9a46e', 0.6]} />
      <directionalLight
        position={[-2.5, 3.5, 10]}
        intensity={2.2}
        color="#fff0d8"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
    </>
  );
}

/* ---------- helpers that bring props to life ---------- */
/** Pops its children in with a spin after `delay` seconds, then lets them bob in the air. */
function Alive({ position, rotation = [0, 0, 0], delay = 0, amp = 0.09, speed = 1, spin = 0, clear = false, open = false, reduce, children }) {
  const ref = useRef();
  const inner = useRef();
  const phase = useMemo(() => Math.random() * 10, []);
  const born = useRef(null);
  const openedAt = useRef(null);
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    if (born.current === null) born.current = t;
    if (open && openedAt.current === null) openedAt.current = t;
    const k = reduce ? 1 : clamp01((t - born.current - delay) / 0.9);
    // `clear` props shrink away when the letter comes out, so it has the stage
    const gone = clear && openedAt.current !== null ? (reduce ? 1 : easeOut(clamp01((t - openedAt.current - 0.3) / 0.7))) : 0;
    inner.current.scale.setScalar(Math.max(0.0001, (k === 0 ? 0 : easeBack(k)) * (1 - gone)));
    inner.current.rotation.y = (1 - easeOut(k)) * -Math.PI * 1.5;
    if (spin && !reduce) inner.current.rotation.z += spin * Math.min(dt, 0.05);
    const w = reduce ? 0 : t * speed + phase;
    ref.current.position.set(position[0], position[1] + Math.sin(w) * amp, position[2]);
    ref.current.rotation.set(rotation[0] + Math.cos(w * 0.6) * 0.1, rotation[1] + Math.sin(w * 0.5) * 0.12, rotation[2] + Math.sin(w * 0.8) * 0.07);
  });
  return (
    <group ref={ref} position={position} rotation={rotation}>
      <group ref={inner} scale={reduce ? 1 : 0.0001}>
        {children}
      </group>
    </group>
  );
}

/* ---------- the props ---------- */
const RINGS = [
  { n: 20, r: 0.4, h: 0, tilt: 0.25, s: [0.13, 0.075, 0.035] },
  { n: 16, r: 0.31, h: 0.07, tilt: 0.55, s: [0.12, 0.07, 0.035] },
  { n: 12, r: 0.21, h: 0.13, tilt: 0.85, s: [0.1, 0.065, 0.03] },
  { n: 8, r: 0.11, h: 0.18, tilt: 1.1, s: [0.08, 0.055, 0.03] },
];
const PETALS_PER_MARIGOLD = RINGS.reduce((a, r) => a + r.n, 0);

/** A marigold: four rings of ellipsoid petals forming a dome that faces the viewer. */
function Marigold({ size = 1 }) {
  const ref = useRef();
  const geo = useMemo(() => new THREE.SphereGeometry(1, 10, 8), []);
  useLayoutEffect(() => {
    const d = new THREE.Object3D();
    const col = new THREE.Color();
    let i = 0;
    RINGS.forEach((ring, k) => {
      for (let j = 0; j < ring.n; j++) {
        const a = (j / ring.n) * Math.PI * 2 + k * 0.3;
        d.position.set(Math.cos(a) * ring.r, Math.sin(a) * ring.r, ring.h);
        d.rotation.set(0, 0, a);
        d.rotateY(-ring.tilt);
        d.scale.set(...ring.s);
        d.updateMatrix();
        ref.current.setMatrixAt(i, d.matrix);
        ref.current.setColorAt(i, col.set(MARIGOLD[k]).offsetHSL(0, 0, (Math.random() - 0.5) * 0.06));
        i++;
      }
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceColor.needsUpdate = true;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <group scale={size}>
      <instancedMesh ref={ref} args={[geo, undefined, PETALS_PER_MARIGOLD]} castShadow>
        <meshStandardMaterial roughness={0.6} />
      </instancedMesh>
      <mesh position-z={0.2} scale={[0.07, 0.07, 0.04]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color="#C24E0A" roughness={0.7} />
      </mesh>
    </group>
  );
}

/** A Kolkata yellow cab. Length 1.5 along +x; wheels spin when `driving`. */
function Taxi({ wheelSpeed = 0 }) {
  const wheels = useRef([]);
  useFrame((_, dt) => wheels.current.forEach(w => w && (w.rotation.y -= wheelSpeed * Math.min(dt, 0.05))));
  const Y = '#F2B705';
  const K = '#2A1C10';
  const glass = '#BFD7E0';
  return (
    <group>
      <mesh castShadow position={[0, 0.22, 0]}>
        <boxGeometry args={[1.5, 0.32, 0.66]} />
        <meshStandardMaterial color={Y} roughness={0.4} />
      </mesh>
      <mesh castShadow position={[0.02, 0.48, 0]}>
        <boxGeometry args={[0.84, 0.24, 0.6]} />
        <meshStandardMaterial color={Y} roughness={0.4} />
      </mesh>
      {[0.301, -0.301].map(z => (
        <mesh key={z} position={[0.02, 0.49, z]}>
          <boxGeometry args={[0.72, 0.16, 0.01]} />
          <meshStandardMaterial color={glass} roughness={0.15} />
        </mesh>
      ))}
      {[0.425, -0.385].map(x => (
        <mesh key={x} position={[x, 0.49, 0]}>
          <boxGeometry args={[0.01, 0.16, 0.5]} />
          <meshStandardMaterial color={glass} roughness={0.15} />
        </mesh>
      ))}
      {[0.331, -0.331].map(z => (
        <mesh key={z} position={[0, 0.22, z]}>
          <boxGeometry args={[1.5, 0.05, 0.005]} />
          <meshStandardMaterial color={K} />
        </mesh>
      ))}
      <mesh position={[0.02, 0.64, 0]}>
        <boxGeometry args={[0.24, 0.08, 0.14]} />
        <meshStandardMaterial color={K} />
      </mesh>
      {[0.2, -0.2].map(z => (
        <mesh key={z} position={[0.75, 0.25, z]}>
          <sphereGeometry args={[0.05, 10, 8]} />
          <meshStandardMaterial color="#FFF6D0" emissive="#FFE9A0" emissiveIntensity={0.6} />
        </mesh>
      ))}
      {[
        [0.5, 0.33],
        [-0.5, 0.33],
        [0.5, -0.33],
        [-0.5, -0.33],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0.08, z]} rotation-x={Math.PI / 2}>
          <group ref={el => (wheels.current[i] = el)}>
            <mesh castShadow>
              <cylinderGeometry args={[0.14, 0.14, 0.1, 18]} />
              <meshStandardMaterial color={K} roughness={0.8} />
            </mesh>
            <mesh position-y={0.051}>
              <boxGeometry args={[0.16, 0.005, 0.04]} />
              <meshStandardMaterial color="#BBBBBB" />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

/** The taxi drives across the desk below the envelope, over and over. */
function DrivingTaxi({ y, z, scale, visW, reduce }) {
  const ref = useRef();
  const span = visW + 3;
  useFrame(state => {
    const t = state.clock.elapsedTime;
    const x = reduce ? -visW * 0.32 : -span / 2 + ((t * 0.55 + 1.5) % span);
    ref.current.position.set(x, y + (reduce ? 0 : Math.abs(Math.sin(t * 9)) * 0.015), z);
  });
  return (
    <group ref={ref}>
      <group rotation={[0.25, -0.5, 0]} scale={scale}>
        <Taxi wheelSpeed={reduce ? 0 : 7} />
      </group>
    </group>
  );
}

function Stamp({ tex, w = 0.5 }) {
  return (
    <mesh castShadow>
      <planeGeometry args={[w, w * 1.19]} />
      <meshStandardMaterial map={tex} alphaTest={0.5} side={THREE.DoubleSide} roughness={0.85} />
    </mesh>
  );
}

/** A string of jasmine flowers. */
function Jasmine({ count = 9 }) {
  const petals = useRef();
  const hearts = useRef();
  const geo = useMemo(() => new THREE.SphereGeometry(1, 8, 6), []);
  useLayoutEffect(() => {
    const d = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const cx = -0.6 + i * 0.15;
      const cy = Math.sin(i) * 0.05;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        d.position.set(cx + Math.cos(a) * 0.035, cy + Math.sin(a) * 0.035, 0);
        d.rotation.set(0, 0, a);
        d.scale.set(0.035, 0.02, 0.012);
        d.updateMatrix();
        petals.current.setMatrixAt(i * 5 + k, d.matrix);
      }
      d.position.set(cx, cy, 0.01);
      d.rotation.set(0, 0, 0);
      d.scale.setScalar(0.014);
      d.updateMatrix();
      hearts.current.setMatrixAt(i, d.matrix);
    }
    petals.current.instanceMatrix.needsUpdate = true;
    hearts.current.instanceMatrix.needsUpdate = true;
  }, [count]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <group>
      <instancedMesh ref={petals} args={[geo, undefined, count * 5]} castShadow>
        <meshStandardMaterial color="#FFFDF5" roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={hearts} args={[geo, undefined, count]}>
        <meshStandardMaterial color="#F1C24B" roughness={0.5} />
      </instancedMesh>
    </group>
  );
}

/* ---------- the envelope ---------- */
function Envelope({ tex, open, onOpen, reduce }) {
  const root = useRef();
  const tilt = useRef();
  const flap = useRef();
  const letter = useRef();
  const sealG = useRef();
  const sealL = useRef();
  const sealR = useRef();
  const born = useRef(null);
  const openedAt = useRef(null);
  const hover = useRef(false);

  const geo = useMemo(() => {
    const pocket = new THREE.Shape();
    pocket.moveTo(-1.6, 1.05);
    pocket.lineTo(0, -0.105);
    pocket.lineTo(1.6, 1.05);
    pocket.lineTo(1.6, -1.05);
    pocket.lineTo(-1.6, -1.05);
    pocket.closePath();
    const flapShape = new THREE.Shape();
    flapShape.moveTo(-1.6, 0);
    flapShape.lineTo(1.6, 0);
    flapShape.lineTo(0, -1.2);
    flapShape.closePath();
    return {
      back: new THREE.BoxGeometry(3.2, 2.1, 0.04),
      letter: new THREE.PlaneGeometry(2.8, 1.85),
      pocket: new THREE.ShapeGeometry(pocket),
      flap: new THREE.ShapeGeometry(flapShape),
      sealR: new THREE.CylinderGeometry(0.34, 0.34, 0.09, 40, 1, false, 0, Math.PI),
      sealL: new THREE.CylinderGeometry(0.34, 0.34, 0.09, 40, 1, false, Math.PI, Math.PI),
      faceR: new THREE.CircleGeometry(0.3, 40, -Math.PI / 2, Math.PI),
      faceL: new THREE.CircleGeometry(0.3, 40, Math.PI / 2, Math.PI),
    };
  }, []);
  useEffect(() => () => Object.values(geo).forEach(g => g.dispose()), [geo]);

  useFrame(state => {
    const t = state.clock.elapsedTime;
    if (born.current === null) born.current = t;
    if (open && openedAt.current === null) openedAt.current = t;
    const ei = reduce ? 1 : easeOut(clamp01((t - born.current) / 1.8));
    const k = openedAt.current === null ? 0 : reduce ? 1 : clamp01((t - openedAt.current) / 2.6);

    // drops in from above with a twist, floats, lifts toward you on hover, settles lower when open
    const bob = reduce ? 0 : Math.sin(t * 1.1) * 0.05;
    const lift = lerp(root.current.position.z, hover.current && !open ? 0.3 : 0, 0.1);
    root.current.position.set(0, (1 - ei) * 4 + bob - ease(clamp01((k - 0.45) / 0.55)) * 0.6, lift);
    root.current.rotation.set((1 - ei) * -1.3, (1 - ei) * 0.9, (1 - ei) * 0.4);

    // leans toward the pointer
    const p = aimOf(state);
    tilt.current.rotation.x = lerp(tilt.current.rotation.x, (open ? -0.04 : -0.2) - p.y * 0.12, 0.06);
    tilt.current.rotation.y = lerp(tilt.current.rotation.y, p.x * 0.18, 0.06);
    tilt.current.rotation.z = lerp(tilt.current.rotation.z, open ? 0 : -0.035, 0.06);

    // the seal breathes, then cracks in two and tumbles away
    const pS = clamp01(k / 0.3);
    const eS = pS * pS;
    const breathe = open || reduce ? 1 : 1 + Math.sin(t * 2.4) * 0.04 + (hover.current ? 0.1 : 0);
    sealG.current.scale.setScalar(breathe * (1 - pS * 0.5));
    sealG.current.visible = pS < 1;
    sealR.current.position.set(eS * 0.9, -eS * 1.7, eS * 0.7);
    sealR.current.rotation.set(eS * 1.3, 0, -eS * 2.2);
    sealL.current.position.set(-eS * 0.9, -eS * 1.5, eS * 0.7);
    sealL.current.rotation.set(eS * 1.1, 0, eS * 2.2);

    // flap swings open (and tucks behind the letter once past upright)
    const pF = ease(clamp01((k - 0.12) / 0.42));
    flap.current.rotation.x = -pF * Math.PI;
    flap.current.position.z = pF > 0.5 ? -0.03 : 0.08;

    // the letter slides up out of the pocket
    letter.current.position.y = ease(clamp01((k - 0.42) / 0.58)) * 1.55;
  });

  return (
    <group ref={root}>
      <group
        ref={tilt}
        onClick={e => {
          e.stopPropagation();
          onOpen();
        }}
        onPointerOver={() => {
          hover.current = true;
          if (!open) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          hover.current = false;
          document.body.style.cursor = '';
        }}
      >
        <mesh geometry={geo.back} castShadow receiveShadow>
          <meshStandardMaterial color="#E9D2A8" roughness={0.9} />
        </mesh>
        <mesh ref={letter} geometry={geo.letter} position={[0, 0, 0.03]} receiveShadow>
          <meshStandardMaterial map={tex.letter} roughness={0.85} />
        </mesh>
        <mesh geometry={geo.pocket} position={[0, 0, 0.06]} castShadow receiveShadow>
          <meshStandardMaterial map={tex.pocket} roughness={0.9} />
        </mesh>
        <group ref={flap} position={[0, 1.05, 0.08]}>
          <mesh geometry={geo.flap} castShadow receiveShadow>
            <meshStandardMaterial map={tex.flap} roughness={0.9} side={THREE.FrontSide} />
          </mesh>
          <mesh geometry={geo.flap}>
            <meshStandardMaterial color="#E4C892" emissive="#5a4020" emissiveIntensity={0.3} roughness={0.9} side={THREE.BackSide} />
          </mesh>
        </group>
        <group ref={sealG} position={[0, -0.168, 0.13]}>
          {[
            [sealR, geo.sealR, geo.faceR],
            [sealL, geo.sealL, geo.faceL],
          ].map(([ref, body, face], i) => (
            <group key={i} ref={ref}>
              <mesh geometry={body} rotation-x={Math.PI / 2} castShadow>
                <meshStandardMaterial color="#8E1616" roughness={0.35} side={THREE.DoubleSide} />
              </mesh>
              <mesh geometry={face} position-z={0.046}>
                <meshStandardMaterial map={tex.seal} roughness={0.4} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

/* ---------- Bengali flowers ---------- */
// Particles are dealt round-robin across the flower types; each type is one instanced mesh.
function useFlowerMeshes(geos, count) {
  const refs = useRef([]);
  const slots = useMemo(() => {
    const perType = geos.map(() => 0);
    const slot = Array.from({ length: count }, (_, i) => {
      const type = i % geos.length;
      return { type, index: perType[type]++ };
    });
    return { slot, perType };
  }, [geos, count]);
  const meshes = geos.map((g, k) => (
    <instancedMesh key={k} ref={el => (refs.current[k] = el)} args={[g, undefined, Math.max(1, slots.perType[k])]} frustumCulled={false} castShadow={false}>
      <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.55} />
    </instancedMesh>
  ));
  return { refs, slots: slots.slot, meshes };
}

/** A shower of flowers that bursts out of the envelope when the seal breaks. */
function Burst({ active, reduce, geos, count = 70 }) {
  const group = useRef();
  const start = useRef(null);
  const { refs, slots, meshes } = useFlowerMeshes(geos, count);
  const parts = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        vx: (Math.random() - 0.5) * 6,
        vy: 2 + Math.random() * 4,
        vz: 0.8 + Math.random() * 3,
        s: 0.9 + Math.random() * 0.8,
        rx: Math.random() * 6,
        ry: Math.random() * 6,
        w: 2 + Math.random() * 5,
      })),
    [count]
  );
  const d = useMemo(() => new THREE.Object3D(), []);
  useFrame(state => {
    if (!active || reduce) {
      group.current.visible = false;
      return;
    }
    if (start.current === null) start.current = state.clock.elapsedTime;
    const t = state.clock.elapsedTime - start.current - 0.3;
    if (t < 0 || t > 3.6) {
      group.current.visible = false;
      return;
    }
    group.current.visible = true;
    const fade = t > 2.8 ? Math.max(0, 1 - (t - 2.8) / 0.8) : 1;
    parts.forEach((p, i) => {
      d.position.set(p.vx * t, p.vy * t - 2.4 * t * t, p.vz * t);
      d.rotation.set(p.rx + t * p.w * 0.5, p.ry + t * p.w * 0.35, t * p.w);
      d.scale.setScalar(p.s * fade);
      d.updateMatrix();
      const { type, index } = slots[i];
      refs.current[type]?.setMatrixAt(index, d.matrix);
    });
    refs.current.forEach(m => m && (m.instanceMatrix.needsUpdate = true));
  });
  return (
    <group ref={group} visible={false}>
      {meshes}
    </group>
  );
}

/** Flowers drifting down through the whole page, spinning as they fall, always around the camera. */
function FallingFlowers({ geos, count, reduce }) {
  const { size } = useThree();
  const range = VIS_H * 1.5;
  const { refs, slots, meshes } = useFlowerMeshes(geos, count);
  const parts = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        fx: Math.random() - 0.5,
        y: (Math.random() - 0.5) * range,
        z: -0.5 + Math.random() * 4,
        s: 0.8 + Math.random() * 0.6,
        v: 0.22 + Math.random() * 0.3,
        rz: Math.random() * 6,
        w: 0.6 + Math.random() * 1.2,
        ph: Math.random() * 6,
      })),
    [count, range]
  );
  const d = useMemo(() => new THREE.Object3D(), []);
  useFrame((state, delta) => {
    const dt = reduce ? 0 : Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const lookY = state.camera.userData.lookY ?? 0;
    const visW = VIS_H * (size.width / size.height);
    parts.forEach((p, i) => {
      p.y -= p.v * dt;
      const rel = p.y - lookY;
      if (rel < -range / 2) p.y += range;
      else if (rel > range / 2) p.y -= range;
      const persp = (DIST - p.z) / DIST;
      d.position.set(p.fx * visW * 1.15 * persp + Math.sin(t * p.w + p.ph) * 0.18, p.y, p.z);
      // flowers twirl like a helicopter as they fall and rock gently
      d.rotation.set(0.5 * Math.sin(t * p.w + p.ph), 0.5 * Math.cos(t * p.w * 0.8 + p.ph), p.rz + t * p.w);
      d.scale.setScalar(p.s);
      d.updateMatrix();
      const { type, index } = slots[i];
      refs.current[type]?.setMatrixAt(index, d.matrix);
    });
    refs.current.forEach(m => m && (m.instanceMatrix.needsUpdate = true));
  });
  return <group>{meshes}</group>;
}

/* ---------- the desk ---------- */
// Screen positions are fractions of the viewport (x from left, y from top). Phones get their
// own composition: props sit above and below the envelope, clear of the countdown and the text.
const PHONE = {
  envY: 0.04,
  envW: 0.88,
  marigolds: [
    { f: [0.15, 0.2], z: 0.8, px: 76, spin: -0.3, delay: 0.6, clear: true },
    { f: [0.82, 0.66], z: 1.4, px: 88, spin: 0.25, delay: 0.75 },
  ],
  stamps: [{ f: [0.42, 0.14], z: 0.4, px: 52, rot: -0.2, delay: 0.9, clear: true }],
  jasmine: null,
  taxiY: 0.8,
  flowers: 21,
};
const WIDE = {
  envY: 0.02,
  envW: 0.86,
  marigolds: [
    { f: [0.1, 0.27], z: 0.8, px: 76, spin: -0.3, delay: 0.6 },
    { f: [0.84, 0.67], z: 1.6, px: 104, spin: 0.25, delay: 0.75 },
    { f: [0.9, 0.44], z: 1.3, px: 58, spin: 0.35, delay: 0.9 },
  ],
  stamps: [
    { f: [0.84, 0.3], z: 0.5, px: 72, rot: 0.21, delay: 1.0 },
    { f: [0.17, 0.14], z: 0.4, px: 56, rot: -0.24, delay: 1.1 },
  ],
  jasmine: { f: [0.36, 0.12], z: 0.9, px: 140, delay: 1.2, clear: true },
  taxiY: 0.79,
  flowers: 33,
};

function Desk({ open, onOpen, reduce, fontsReady }) {
  const { size } = useThree();
  const aspect = size.width / size.height;
  const visW = VIS_H * aspect;
  const upp = VIS_H / size.height; // world units per CSS pixel at z = 0
  const L = aspect < 0.8 ? PHONE : WIDE;
  // place a prop by its screen position, corrected for its depth
  const at = ([fx, fy], z) => {
    const k = (DIST - z) / DIST;
    return [(fx - 0.5) * visW * k, (0.5 - fy) * VIS_H * k, z];
  };
  const envScale = Math.min(2.9, visW * L.envW) / 3.2;

  const tex = useMemo(
    () => ({ letter: letterTexture(), pocket: pocketTexture(), flap: flapTexture(), seal: sealTexture(), stamp: stampTexture() }),
    [fontsReady] // eslint-disable-line react-hooks/exhaustive-deps
  );
  useEffect(() => () => Object.values(tex).forEach(t => t.dispose()), [tex]);
  const flowers = useMemo(bengaliFlowers, []);
  useEffect(() => () => flowers.forEach(g => g.dispose()), [flowers]);

  return (
    <>
      {/* catches the soft shadows of everything floating above the desk */}
      <mesh position={[0, 0, -0.3]} receiveShadow>
        <planeGeometry args={[visW * 2, VIS_H * 2]} />
        <shadowMaterial opacity={0.1} />
      </mesh>

      <group position={[0, VIS_H * L.envY, 0]} scale={envScale}>
        <Envelope tex={tex} open={open} onOpen={onOpen} reduce={reduce} />
        <group position={[0, 0.3, 0.3]}>
          <Burst active={open} reduce={reduce} geos={flowers} />
        </group>
      </group>

      {L.marigolds.map((m, i) => (
        <Alive key={'m' + i} position={at(m.f, m.z)} delay={m.delay} spin={m.spin} clear={m.clear} open={open} reduce={reduce}>
          <Marigold size={(m.px * upp) / 1.06} />
        </Alive>
      ))}
      {L.stamps.map((st, i) => (
        <Alive key={'s' + i} position={at(st.f, st.z)} rotation={[0, 0, st.rot]} delay={st.delay} clear={st.clear} open={open} reduce={reduce}>
          <Stamp tex={tex.stamp} w={st.px * upp} />
        </Alive>
      ))}
      {L.jasmine && (
        <Alive position={at(L.jasmine.f, L.jasmine.z)} rotation={[0.2, 0, 0.1]} delay={L.jasmine.delay} amp={0.06} clear={L.jasmine.clear} open={open} reduce={reduce}>
          <group scale={(L.jasmine.px * upp) / 1.2}>
            <Jasmine />
          </group>
        </Alive>
      )}
      <DrivingTaxi y={at([0.5, L.taxiY], 0.9)[1]} z={0.9} scale={(150 * upp) / 1.5} visW={visW} reduce={reduce} />

      <FallingFlowers geos={flowers} count={L.flowers} reduce={reduce} />
    </>
  );
}

/** Full-screen 3D layer behind the page. Pointer events come from #root so the HTML stays on top. */
export default function Scene({ open, onOpen, reduce }) {
  const [ready, setReady] = useState(false);
  const fontsReady = useFontsReady();
  useEffect(() => (reduce ? undefined : startTilt()), [reduce]);
  return (
    <div className={ready ? 'stage3d ready' : 'stage3d'} aria-hidden="true">
      <Canvas
        eventSource={document.getElementById('root')}
        eventPrefix="client"
        shadows
        flat
        dpr={[1, aim.touch ? 1.5 : 1.75]}
        camera={{ fov: FOV, position: [0, 0, DIST + 8], near: 0.1, far: 80 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={() => setReady(true)}
      >
        <Lights />
        <Rig reduce={reduce} />
        <Desk open={open} onOpen={onOpen} reduce={reduce} fontsReady={fontsReady} />
      </Canvas>
    </div>
  );
}
