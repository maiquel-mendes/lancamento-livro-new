import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Pause, Play, RotateCcw } from 'lucide-react';
import { BOOK_ASSETS, BOOK_METADATA } from '../data/bookContent';
import { ResilientImage } from './ResilientImage';

type CameraPresetId = 'hero' | 'front' | 'spine' | 'back';

interface CameraPreset {
  id: CameraPresetId;
  label: string;
  azimuth: number;
  polar: number;
  distance: number;
}

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'hero', label: '3/4', azimuth: 0.52, polar: 1.42, distance: 4.55 },
  { id: 'front', label: 'Capa', azimuth: 0.0, polar: 1.52, distance: 4.25 },
  { id: 'spine', label: 'Lombada', azimuth: -Math.PI / 2, polar: 1.52, distance: 4.2 },
  { id: 'back', label: 'Contracapa', azimuth: Math.PI, polar: 1.52, distance: 4.25 },
];

const _spherical = new THREE.Spherical();
const _targetPos = new THREE.Vector3();
const _origin = new THREE.Vector3(0, 1.42, 0);

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createPagesTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#EAE4D7';
    ctx.fillRect(0, 0, 256, 256);

    for (let x = 0; x < 256; x += 2) {
      const shade = 220 + Math.floor(Math.sin(x * 0.9) * 12 + (x % 4) * 2);
      ctx.fillStyle = `rgb(${shade}, ${shade - 5}, ${shade - 13})`;
      ctx.fillRect(x, 0, 1, 256);
    }

    const edgeGrad = ctx.createLinearGradient(0, 0, 256, 0);
    edgeGrad.addColorStop(0, 'rgba(20, 18, 15, 0.24)');
    edgeGrad.addColorStop(0.09, 'rgba(20, 18, 15, 0)');
    edgeGrad.addColorStop(0.91, 'rgba(20, 18, 15, 0)');
    edgeGrad.addColorStop(1, 'rgba(20, 18, 15, 0.24)');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, 256, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.34)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function Book3DViewer() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('hero');
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const autoRotateRef = useRef(autoRotate);
  const presetTargetRef = useRef<CameraPreset | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    requestRenderRef.current?.();
  }, [autoRotate]);

  const handleSelectPreset = (preset: CameraPreset) => {
    setActivePreset(preset.id);
    setAutoRotate(false);
    presetTargetRef.current = preset;
    requestRenderRef.current?.();
  };

  const handleResetView = () => {
    setActivePreset('hero');
    setAutoRotate(true);
    presetTargetRef.current = CAMERA_PRESETS[0];
    requestRenderRef.current?.();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) {
      setAutoRotate(false);
      autoRotateRef.current = false;
    }

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);

    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const handleContextRestored = () => {
      setWebglUnavailable(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      handleContextRestored
    );

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0F1115');
    scene.fog = new THREE.FogExp2('#0F1115', 0.045);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTexture = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTexture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    const initialPreset = CAMERA_PRESETS[0];
    _spherical.set(
      initialPreset.distance,
      initialPreset.polar,
      initialPreset.azimuth
    );
    camera.position.setFromSpherical(_spherical).add(_origin);
    camera.lookAt(_origin);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(_origin);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.75;
    controls.maxDistance = 6.8;
    controls.minPolarAngle = 0.55;
    controls.maxPolarAngle = Math.PI - 0.55;
    controls.update();

    controls.addEventListener('start', () => {
      presetTargetRef.current = null;
      if (autoRotateRef.current) {
        setAutoRotate(false);
        autoRotateRef.current = false;
      }
    });

    // Balanced 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#C7D2FE', '#1C1917', 0.68);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF5E1', 1.95);
    keyLight.position.set(3.5, 5.2, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -2.5;
    keyLight.shadow.camera.right = 2.5;
    keyLight.shadow.camera.top = 2.5;
    keyLight.shadow.camera.bottom = -2.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#CBD5E1', 0.85);
    fillLight.position.set(-4.0, 2.6, 2.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#F59E0B', 1.15);
    rimLight.position.set(-2.5, 3.8, -4.5);
    scene.add(rimLight);

    // Exact print proportions matching book-front (900x1460 -> 0.6164 aspect ratio)
    const bookGroup = new THREE.Group();
    const bookWidth = 1.68;
    const bookHeight = 2.725;
    const bookDepth = 0.21;
    const boardThickness = 0.022;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const geometriesToDispose: THREE.BufferGeometry[] = [];
    const materialsToDispose: THREE.Material[] = [];
    const texturesToDispose: THREE.Texture[] = [];

    const darkLaminateBaseMat = new THREE.MeshStandardMaterial({
      color: '#101114',
      roughness: 0.55,
      metalness: 0.08,
    });
    const frontMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.42,
      metalness: 0.06,
    });
    const backMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.44,
      metalness: 0.06,
    });
    const spineMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.46,
      metalness: 0.08,
    });
    const pagesTex = createPagesTexture(maxAniso);
    const pagesMat = new THREE.MeshStandardMaterial({
      map: pagesTex,
      roughness: 0.88,
      metalness: 0.0,
    });
    const headbandMat = new THREE.MeshStandardMaterial({
      color: '#B88420',
      roughness: 0.72,
      metalness: 0.18,
    });
    materialsToDispose.push(
      darkLaminateBaseMat,
      frontMat,
      backMat,
      spineMat,
      pagesMat,
      headbandMat
    );
    texturesToDispose.push(pagesTex);

    // Part 1: Front Cover Board (+Z), flush with spine edge at -bookWidth/2
    const frontGeo = new THREE.BoxGeometry(
      bookWidth,
      bookHeight,
      boardThickness
    );
    const frontMesh = new THREE.Mesh(frontGeo, [
      darkLaminateBaseMat,
      darkLaminateBaseMat,
      darkLaminateBaseMat,
      darkLaminateBaseMat,
      frontMat,
      darkLaminateBaseMat,
    ]);
    frontMesh.position.set(
      0,
      bookHeight / 2 + 0.06,
      bookDepth / 2 - boardThickness / 2
    );
    frontMesh.castShadow = true;
    frontMesh.receiveShadow = true;
    bookGroup.add(frontMesh);
    geometriesToDispose.push(frontGeo);

    // Part 2: Back Cover Board (-Z)
    const backGeo = new THREE.BoxGeometry(
      bookWidth,
      bookHeight,
      boardThickness
    );
    const backMesh = new THREE.Mesh(backGeo, [
      darkLaminateBaseMat,
      darkLaminateBaseMat,
      darkLaminateBaseMat,
      darkLaminateBaseMat,
      darkLaminateBaseMat,
      backMat,
    ]);
    backMesh.position.set(
      0,
      bookHeight / 2 + 0.06,
      -(bookDepth / 2 - boardThickness / 2)
    );
    backMesh.castShadow = true;
    backMesh.receiveShadow = true;
    bookGroup.add(backMesh);
    geometriesToDispose.push(backGeo);

    // Part 3: Spine (-X), joining front & back boards cleanly without clipping cover faces
    const innerSpineDepth = bookDepth - boardThickness * 2;
    const spineGeo = new THREE.BoxGeometry(
      boardThickness,
      bookHeight,
      bookDepth
    );
    const spineMesh = new THREE.Mesh(spineGeo, [
      darkLaminateBaseMat,
      spineMat,
      darkLaminateBaseMat,
      darkLaminateBaseMat,
      darkLaminateBaseMat,
      darkLaminateBaseMat,
    ]);
    spineMesh.position.set(
      -bookWidth / 2 - boardThickness / 2 + 0.002,
      bookHeight / 2 + 0.06,
      0
    );
    spineMesh.castShadow = true;
    spineMesh.receiveShadow = true;
    bookGroup.add(spineMesh);
    geometriesToDispose.push(spineGeo);

    // Part 4: Recessed Page Block
    const pageW = bookWidth - 0.045;
    const pageH = bookHeight - 0.06;
    const pageGeo = new THREE.BoxGeometry(pageW, pageH, innerSpineDepth);
    const pageMesh = new THREE.Mesh(pageGeo, pagesMat);
    pageMesh.position.set(0.005, bookHeight / 2 + 0.06, 0);
    pageMesh.castShadow = true;
    pageMesh.receiveShadow = true;
    bookGroup.add(pageMesh);
    geometriesToDispose.push(pageGeo);

    // Parts 5 & 6: Top & Bottom Woven Headbands
    const headbandGeo = new THREE.BoxGeometry(
      0.055,
      0.025,
      innerSpineDepth - 0.01
    );
    const topBand = new THREE.Mesh(headbandGeo, headbandMat);
    topBand.position.set(-bookWidth / 2 + 0.032, bookHeight + 0.03, 0);
    const bottomBand = new THREE.Mesh(headbandGeo, headbandMat);
    bottomBand.position.set(-bookWidth / 2 + 0.032, 0.09, 0);
    bookGroup.add(topBand, bottomBand);
    geometriesToDispose.push(headbandGeo);

    // Part 7: Grounded Contact Shadow & Studio Floor
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(3.8, 3.8);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.01;
    scene.add(shadowPlane);
    geometriesToDispose.push(shadowGeo);
    materialsToDispose.push(shadowMat);
    texturesToDispose.push(shadowTex);

    const floorGeo = new THREE.CircleGeometry(6, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#111318',
      roughness: 0.9,
      metalness: 0.05,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);
    geometriesToDispose.push(floorGeo);
    materialsToDispose.push(floorMat);

    scene.add(bookGroup);

    // Load lightweight pre-sliced WebP cover textures (~263 KB total)
    let disposed = false;
    const manager = new THREE.LoadingManager();
    manager.onLoad = () => {
      if (disposed) return;
      setIsLoaded(true);
      requestRender();
    };

    const loader = new THREE.TextureLoader(manager);
    const configureTex = (tex: THREE.Texture) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      texturesToDispose.push(tex);
      return tex;
    };

    loader.load(BOOK_ASSETS.bookFront, (tex) => {
      if (disposed) return;
      frontMat.map = configureTex(tex);
      frontMat.needsUpdate = true;
    });
    loader.load(BOOK_ASSETS.bookSpine, (tex) => {
      if (disposed) return;
      spineMat.map = configureTex(tex);
      spineMat.needsUpdate = true;
    });
    loader.load(BOOK_ASSETS.bookBack, (tex) => {
      if (disposed) return;
      backMat.map = configureTex(tex);
      backMat.needsUpdate = true;
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let lastTime = performance.now();
    let renderBusy = false;
    let renderDirty = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function stepScene(dt: number) {
      if (presetTargetRef.current) {
        const target = presetTargetRef.current;
        _targetPos.copy(camera.position).sub(controls.target);
        _spherical.setFromVector3(_targetPos);

        let deltaAz = target.azimuth - _spherical.theta;
        while (deltaAz > Math.PI) deltaAz -= Math.PI * 2;
        while (deltaAz < -Math.PI) deltaAz += Math.PI * 2;
        const nextTheta =
          _spherical.theta + deltaAz * (1 - Math.exp(-7 * dt));

        _spherical.theta = nextTheta;
        _spherical.phi = THREE.MathUtils.damp(
          _spherical.phi,
          target.polar,
          7,
          dt
        );
        _spherical.radius = THREE.MathUtils.damp(
          _spherical.radius,
          target.distance,
          7,
          dt
        );

        _targetPos.setFromSpherical(_spherical).add(controls.target);
        camera.position.copy(_targetPos);

        if (
          Math.abs(deltaAz) < 0.006 &&
          Math.abs(_spherical.phi - target.polar) < 0.006 &&
          Math.abs(_spherical.radius - target.distance) < 0.01
        ) {
          presetTargetRef.current = null;
        }
      } else if (autoRotateRef.current && !isSoftwareGl) {
        bookGroup.rotation.y += dt * 0.42;
      }

      controls.update();
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        renderDirty = false;

        stepScene(dt);
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          const needsMore =
            !disposed &&
            (renderDirty ||
              Boolean(presetTargetRef.current) ||
              (autoRotateRef.current && !isSoftwareGl));
          if (needsMore) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    requestRenderRef.current = requestRender;
    controls.addEventListener('change', requestRender);
    requestRender();

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 280);
        const h = Math.max(entry.contentRect.height, 320);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener(
        'webglcontextlost',
        handleContextLost
      );
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        handleContextRestored
      );
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
      envTexture.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div className="relative flex h-[480px] w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#0F1115] p-6 text-center md:h-[540px]">
        <ResilientImage
          src={BOOK_ASSETS.cover3D}
          alt={`Livro ${BOOK_METADATA.title}`}
          className="max-h-[380px] w-auto object-contain"
        />
        <p className="mt-4 text-xs text-neutral-400">
          Visualização 3D indisponível neste dispositivo. Exibindo capa estática.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-[480px] w-full overflow-hidden rounded-xl border border-white/15 bg-[#0F1115] md:h-[540px]">
      <div
        ref={mountRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="Visualizador 3D 360 graus do livro A Ordem no Cárcere"
      />

      <div className="pointer-events-none absolute top-4 left-4 z-10">
        <span className="block text-[11px] font-semibold tracking-wider text-[#E5A93C] uppercase">
          Edição Física · 360°
        </span>
        <span className="mt-0.5 block text-xs text-neutral-300">
          Arraste para girar · Role para aproximar
        </span>
      </div>

      {!isLoaded && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#0F1115]/80 text-xs text-neutral-300">
          Carregando modelo 3D...
        </div>
      )}

      <div className="pointer-events-none absolute right-4 bottom-4 left-4 z-10 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setControlsCollapsed((v) => !v)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#141619]/95 px-2.5 py-1 text-[11px] font-medium text-neutral-300 transition-colors hover:text-white"
        >
          {controlsCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5 text-[#D99B26]" />
              Mostrar controles 3D
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5 text-[#D99B26]" />
              Ocultar controles
            </>
          )}
        </button>

        {!controlsCollapsed && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#141619]/95 p-1.5 shadow-xl">
            {CAMERA_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activePreset === preset.id
                    ? 'bg-[#D99B26] text-[#0B0C0E]'
                    : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            ))}

            <span className="mx-1 h-4 w-px bg-white/10" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                autoRotate
                  ? 'bg-white/10 text-[#FCD34D]'
                  : 'text-neutral-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              {autoRotate ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              Girar 360°
            </button>

            <button
              type="button"
              onClick={handleResetView}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-neutral-400 transition-colors hover:bg-white/5 hover:text-white whitespace-nowrap shrink-0"
              aria-label="Restaurar ângulo inicial"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Book3DViewer;
