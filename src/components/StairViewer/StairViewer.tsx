import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Mesh } from '../../stairs/mesh';

interface Props {
  mesh: Mesh;
}

/**
 * Podgląd 3D siatki schodów. Model jest budowany w układzie Z-w-górę (metry),
 * więc grupa obracana jest o −90° wokół X, aby dopasować do konwencji Y-w-górę
 * silnika Three.js.
 */
export function StairViewer({ mesh }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  // Inicjalizacja sceny (jednorazowo).
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf4f3ec);

    const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 1000);
    camera.position.set(4, 3, 5);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controlsRef.current = controls;

    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(5, 8, 6);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 0.4);
    fill.position.set(-6, 4, -4);
    scene.add(fill);

    const grid = new THREE.GridHelper(20, 40, 0xc9c6bd, 0xe0ded6);
    scene.add(grid);

    const group = new THREE.Group();
    group.rotation.x = -Math.PI / 2; // Z-up (model) → Y-up (Three.js)
    scene.add(group);
    groupRef.current = group;

    const resize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight || 420;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Aktualizacja geometrii przy zmianie parametrów.
  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;

    // Usuń poprzednią siatkę.
    for (const child of [...group.children]) {
      group.remove(child);
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        (child.material as THREE.Material).dispose();
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(mesh.positions, 3),
    );
    geom.setIndex(mesh.indices);
    geom.computeVertexNormals();

    // Wycentruj model względem obrotu grupy.
    geom.computeBoundingBox();
    const bb = geom.boundingBox!;
    const cx = (bb.min.x + bb.max.x) / 2;
    const cy = (bb.min.y + bb.max.y) / 2;
    const cz = bb.min.z;
    geom.translate(-cx, -cy, -cz);

    const material = new THREE.MeshStandardMaterial({
      color: 0xc9ccd1,
      roughness: 0.85,
      metalness: 0.0,
      flatShading: false,
    });
    const solid = new THREE.Mesh(geom, material);
    group.add(solid);

    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geom, 25),
      new THREE.LineBasicMaterial({ color: 0x5b5763 }),
    );
    group.add(edges);

    // Dopasuj kamerę do rozmiaru modelu.
    const size = new THREE.Vector3();
    bb.getSize(size);
    const radius = Math.max(size.x, size.y, size.z);
    const cam = cameraRef.current;
    const controls = controlsRef.current;
    if (cam && controls) {
      cam.position.set(radius * 1.3, radius * 1.1, radius * 1.6);
      controls.target.set(0, size.z / 2, 0);
      controls.update();
    }
  }, [mesh]);

  return <div ref={mountRef} style={{ width: '100%', height: 460 }} />;
}
