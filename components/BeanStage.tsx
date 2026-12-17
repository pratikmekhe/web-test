"use client";

import { useEffect, useRef, useState } from "react";
import BeanStill from "@/components/BeanStill";

// One 3D moment: a roasted coffee bean built in code with Three.js.
// Three.js loads only when this section is near the screen, and never on small
// screens or with reduced motion. Any failure leaves the still image in place.
export default function BeanStage() {
  const wrap = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.matchMedia("(max-width: 767px)").matches;
    if (reduced || small) return;

    let cleanup: (() => void) | undefined;
    let cancelled = false;

    const io = new IntersectionObserver(
      async (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        try {
          const THREE = await import("three");
          if (cancelled) return;

          const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
          renderer.toneMapping = THREE.ACESFilmicToneMapping;
          const scene = new THREE.Scene();
          const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
          camera.position.set(0, 0, 6);

          // Bean: an ellipsoid, flattened on its back, with a crease down the flat side.
          const geo = new THREE.SphereGeometry(1, 96, 64);
          const pos = geo.attributes.position;
          const v = new THREE.Vector3();
          for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i);
            v.x *= 0.78;
            v.y *= 1.08;
            v.z *= v.z < 0 ? 0.42 : 0.62;
            if (v.z < 0) v.z += 0.16 * Math.exp(-(v.x * v.x) / 0.012) * Math.cos(v.y * 1.4);
            pos.setXYZ(i, v.x, v.y, v.z);
          }
          geo.computeVertexNormals();
          const mat = new THREE.MeshStandardMaterial({ color: "#4a2c1a", roughness: 0.42, metalness: 0.05 });
          const bean = new THREE.Mesh(geo, mat);
          bean.rotation.set(0.35, -0.6, -0.45);
          scene.add(bean);

          scene.add(new THREE.HemisphereLight("#fff3e6", "#3b2a20", 1.1));
          const key = new THREE.DirectionalLight("#ffe9d2", 2.4);
          key.position.set(-3, 3, 4);
          scene.add(key);
          const rim = new THREE.DirectionalLight("#ffb27a", 1.2);
          rim.position.set(3, -1, -3);
          scene.add(rim);

          const canvas = renderer.domElement;
          canvas.setAttribute("aria-hidden", "true");
          canvas.className = "absolute inset-0 h-full w-full";
          el.appendChild(canvas);

          const resize = () => {
            const { width, height } = el.getBoundingClientRect();
            renderer.setSize(width, height, false);
            camera.aspect = width / Math.max(height, 1);
            camera.updateProjectionMatrix();
          };
          const ro = new ResizeObserver(resize);
          ro.observe(el);
          resize();

          // Only animate while visible.
          let visible = true;
          const vis = new IntersectionObserver((es) => (visible = es.some((e) => e.isIntersecting)));
          vis.observe(el);

          let raf = 0;
          const clock = new THREE.Clock();
          const tick = () => {
            raf = requestAnimationFrame(tick);
            if (!visible) return;
            const t = clock.getElapsedTime();
            const r = el.getBoundingClientRect();
            const progress = 1 - (r.top + r.height / 2) / window.innerHeight; // ~0..1 across the screen
            bean.rotation.y = -0.6 + t * 0.25;
            bean.rotation.x = 0.35 + progress * 0.35;
            renderer.render(scene, camera);
          };
          tick();
          setLive(true);

          cleanup = () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            vis.disconnect();
            geo.dispose();
            mat.dispose();
            renderer.dispose();
            canvas.remove();
          };
        } catch {
          setLive(false); // keep the still image
        }
      },
      { rootMargin: "200px" },
    );
    io.observe(el);

    return () => {
      cancelled = true;
      io.disconnect();
      cleanup?.();
    };
  }, []);

  return (
    <div ref={wrap} className="relative aspect-square w-full max-w-sm">
      <div className={`absolute inset-0 transition-opacity duration-500 ${live ? "opacity-0" : "opacity-100"}`}>
        <BeanStill />
      </div>
    </div>
  );
}
