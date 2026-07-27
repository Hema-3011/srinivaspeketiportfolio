'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * CinematicLayer
 * A transparent, additive-blended bokeh/particle field that floats slowly
 * behind (or above) the hero video, with soft mouse-parallax on the camera.
 *
 * Design intent: warm ember (#ff8a3d) + soft monitor blue (#3e7cb1) +
 * warm white (#f5f1e8) points, very large & soft, additive blending,
 * slow sine-wave drift — reads as out-of-focus practical lighting
 * rather than "sparkles".
 */
export default function CinematicLayer({ className }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let width = mount.clientWidth;
    let height = mount.clientHeight;

    // ---- Scene / camera / renderer ----------------------------------
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 2000);
    camera.position.z = 600;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: false, // soft blur doesn't need MSAA — saves cost
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    mount.appendChild(renderer.domElement);

    // ---- Soft circular sprite texture (drawn once on a canvas) -------
    const spriteTexture = (() => {
      const size = 128;
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const ctx = c.getContext('2d');
      const gradient = ctx.createRadialGradient(
        size / 2, size / 2, 0,
        size / 2, size / 2, size / 2
      );
      gradient.addColorStop(0, 'rgba(255,255,255,1)');
      gradient.addColorStop(0.25, 'rgba(255,255,255,0.55)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
      const tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    })();

    // ---- Particle field ------------------------------------------------
    const PALETTE = [
      new THREE.Color('#ff8a3d'), // ember orange
      new THREE.Color('#ffb27a'), // soft amber
      new THREE.Color('#f5f1e8'), // warm white
      new THREE.Color('#3e7cb1'), // monitor blue (used sparingly)
    ];
    const WEIGHTS = [0.4, 0.3, 0.22, 0.08];

    const COUNT = 90; // kept low + large/soft rather than many small dots
    const positions = new Float32Array(COUNT * 3);
    const colors = new Float32Array(COUNT * 3);
    const sizes = new Float32Array(COUNT);
    const seeds = new Float32Array(COUNT * 3); // phase, speed, radius per particle

    const pickColor = () => {
      const r = Math.random();
      let acc = 0;
      for (let i = 0; i < WEIGHTS.length; i++) {
        acc += WEIGHTS[i];
        if (r <= acc) return PALETTE[i];
      }
      return PALETTE[0];
    };

    for (let i = 0; i < COUNT; i++) {
      const x = (Math.random() - 0.5) * 1400;
      const y = (Math.random() - 0.5) * 900;
      const z = (Math.random() - 0.5) * 700 - 200;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      const col = pickColor();
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;

      sizes[i] = THREE.MathUtils.randFloat(60, 220);

      seeds[i * 3] = Math.random() * Math.PI * 2; // phase
      seeds[i * 3 + 1] = THREE.MathUtils.randFloat(0.15, 0.4); // speed
      seeds[i * 3 + 2] = THREE.MathUtils.randFloat(8, 26); // drift radius
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.PointsMaterial({
      size: 1,
      map: spriteTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    // sizeAttenuation scales with the "size" uniform baseline; we bake
    // per-particle variance via the geometry's size attribute below by
    // swapping to a ShaderMaterial-free trick: scale via material.size
    // per draw isn't possible per-point in PointsMaterial, so instead we
    // encode size variance into the alpha/scale visually through groups.
    // To keep this simple & performant, we approximate variety using a
    // custom onBeforeCompile hook:
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>\nattribute float size;`
        )
        .replace(
          'gl_PointSize = size;',
          'gl_PointSize = size * ( 300.0 / -mvPosition.z );'
        );
    };

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    // ---- Mouse parallax --------------------------------------------
    const mouse = { x: 0, y: 0 };
    const targetCam = { x: 0, y: 0 };
    const handlePointerMove = (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      mouse.x = nx;
      mouse.y = ny;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    // ---- Resize -------------------------------------------------------
    const handleResize = () => {
      width = mount.clientWidth;
      height = mount.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(mount);

    // ---- Animation loop -------------------------------------------------
    let rafId;
    const clock = new THREE.Clock();
    let visible = true;
    const handleVisibility = () => {
      visible = document.visibilityState === 'visible';
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!visible) return; // pause work on hidden tabs

      const t = clock.getElapsedTime();
      const posAttr = geometry.attributes.position;

      for (let i = 0; i < COUNT; i++) {
        const phase = seeds[i * 3];
        const speed = seeds[i * 3 + 1];
        const radius = seeds[i * 3 + 2];
        const baseX = positions[i * 3];
        const baseY = positions[i * 3 + 1];

        posAttr.array[i * 3] = baseX + Math.sin(t * speed + phase) * radius;
        posAttr.array[i * 3 + 1] =
          baseY + Math.cos(t * speed * 0.8 + phase) * radius * 0.6;
      }
      posAttr.needsUpdate = true;

      // smooth camera parallax (lerp toward mouse target)
      targetCam.x += (mouse.x * 40 - targetCam.x) * 0.02;
      targetCam.y += (-mouse.y * 24 - targetCam.y) * 0.02;
      camera.position.x = targetCam.x;
      camera.position.y = targetCam.y;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };
    animate();

    // ---- Cleanup --------------------------------------------------------
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibility);
      resizeObserver.disconnect();
      geometry.dispose();
      material.dispose();
      spriteTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className={className} aria-hidden="true" />;
}
