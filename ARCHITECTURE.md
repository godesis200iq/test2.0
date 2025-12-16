# Architecture Guide – cto.new WebGL Engine

## Design Philosophy

This architecture emphasizes:

1. **Clear Separation of Concerns** – Rendering, animation, and UI layers are isolated
2. **Performance-First Design** – Every optimization decision is intentional
3. **Scalability** – Modular structure supports growing complexity
4. **Readability** – Code explains WHY, not WHAT

## Core Layers

### Rendering Layer (Pure Three.js)

**Location**: `src/engine/`

The rendering layer is completely framework-agnostic and handles all WebGL operations:

```
RenderEngine
├── Manages scene, camera, renderer
├── Single RAF loop (frame time tracking)
├── Handles window resize events
├── Exposes lifecycle hooks
└── Returns performance metrics
```

**Key Files**:
- `RenderEngine.ts` – Main renderer wrapper
- `PerformanceMonitor.ts` – Tracks FPS and frame time
- `MeshFactory.ts` – GPU-optimized mesh creation
- `ShaderManager.ts` – Custom shader pipeline
- `AssetLoader.ts` – Async asset management with caching

**Performance Characteristics**:
- Single RAF loop – no frame drops from missed ticks
- Pre-allocated geometry buffers – no per-frame allocations
- InstancedMesh support – up to 10K instances per mesh
- Shader-based fog and transitions – minimize overdraw

### Animation Layer (GSAP + ScrollTrigger)

**Location**: `src/engine/AnimationController.ts`

Animation is managed independently of the render loop. GSAP timelines update uniforms and object properties, which are then consumed by the renderer:

```
AnimationController
├── Memoized timeline cache (no per-frame recreation)
├── ScrollTrigger integration
├── Timeline playback control
└── Event listener cleanup
```

**Key Patterns**:

```typescript
const timeline = animationController.createTimeline('heroAnimation');
timeline.to(uniformData, {
  uProgress: 1,
  duration: 2,
  ease: 'power3.inOut',
});
```

**Why GSAP?**
- Battle-tested timeline system
- Minimal memory allocation
- ScrollTrigger for scroll-driven animations
- Extensive plugin ecosystem

### Scene Management (Composition)

**Location**: `src/engine/SceneManager.ts`

Scenes are registered and activated via feature flags:

```typescript
sceneManager.registerScene({ name: 'hero', enabled: true });
sceneManager.registerScene({ name: 'particles', enabled: false });

// Later, based on user interaction or feature flags:
sceneManager.activateScene('particles');
```

This allows:
- Lazy loading of expensive scenes
- A/B testing via flags
- Memory-efficient toggling of effects

### UI Layer (React)

**Location**: `src/` (components)

React handles only lifecycle and user interaction. It never directly manipulates WebGL:

```typescript
export function App() {
  const engineRef = useRef<RenderEngine | null>(null);
  
  useEffect(() => {
    // Initialize engine once
    const engine = new RenderEngine(containerRef.current);
    // ...
  }, []);

  // Never:
  // - Call engine methods in render
  // - Modify uniforms per-render
  // - Create geometries in handlers
}
```

**React's Role**:
- ✅ Initialize rendering engine (once, in useEffect)
- ✅ Handle window resize
- ✅ Trigger animation playback via ref
- ❌ Never directly render to canvas
- ❌ Never create/destroy objects per-render

## Performance Optimization Strategies

### GPU Optimizations

#### 1. Instancing
For repeated geometry (particles, trees, buildings):

```typescript
const mesh = MeshFactory.createInstancedSphere(count: 1000);
// Updates via setMatrixAt() are efficient
mesh.setMatrixAt(i, matrix);
mesh.instanceMatrix.needsUpdate = true;
```

**Impact**: 1000 spheres = 1 draw call (vs. 1000 draw calls)

#### 2. Geometry Merging
For static objects:

```typescript
const merged = MeshFactory.mergeMeshes([mesh1, mesh2, mesh3]);
// 3 draw calls → 1 draw call
```

#### 3. Precision Qualifiers
In shaders:

```glsl
precision highp float;   // For positions, complex math
precision mediump float; // For colors, normals
```

Reduces memory bandwidth and power consumption on mobile.

#### 4. Shadow Optimization
- Shadow map size: 2048x2048 (quality vs. bandwidth tradeoff)
- Single directional light (sufficient for cinematic lighting)
- PCF sampling (perceptual quality without performance cost)

### CPU Optimizations

#### 1. Single RAF Loop
All rendering happens in one `requestAnimationFrame`:

```typescript
private start = (): void => {
  const render = (currentTime: number): void => {
    // Frame time tracking
    const deltaTime = currentTime - this.lastFrameTime;
    this.performanceMonitor.recordFrameTime(deltaTime);
    
    // Render
    this.renderer.render(this.scene, this.camera);
    
    // Next frame
    this.animationFrameId = requestAnimationFrame(render);
  };
  
  this.animationFrameId = requestAnimationFrame(render);
};
```

**Why?** Avoids:
- Tearing (multiple render calls per frame)
- Frame jank (missed RAF schedules)
- CPU stalls (from blocking operations)

#### 2. Memoized GSAP Timelines
Timelines are created once and cached:

```typescript
// First call: creates timeline
const timeline = animationController.createTimeline('heroAnimation');
timeline.to(obj, { x: 100, duration: 1 });

// Subsequent calls: returns cached timeline
const same = animationController.getTimeline('heroAnimation');
```

**Impact**: No allocation on every animation trigger.

#### 3. Event Throttling
Resize and scroll events are expensive:

```typescript
import { EventThrottler } from '@utils/EventThrottler';

const resizeThrottler = new EventThrottler(100); // Max once per 100ms
window.addEventListener('resize', () => {
  resizeThrottler.throttle(() => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  });
});
```

#### 4. Precomputed Animation Paths
Camera paths use precomputed splines:

```typescript
const path = new CameraPath([
  new THREE.Vector3(0, 0, 5),
  new THREE.Vector3(10, 5, 15),
  // ...
]);

// Lookup is O(1) – no runtime curve calculation
const position = path.getPositionAt(0.5);
```

### Memory & Loading

#### Asset Caching
Assets are cached after first load:

```typescript
const loader = new AssetLoader();

// First call: loads from network
const model = await loader.loadModel('/assets/hero.glb');

// Second call: returns cached copy
const same = await loader.loadModel('/assets/hero.glb');
```

#### Lazy Loading
Non-critical assets are loaded in the background:

```
Initial Load (critical path):
├── Scene geometry (hero assets)
├── Camera & lighting
└── Intro transition shader
  ~200KB (compresses to ~50KB)

Lazy Load (background):
├── Secondary scenes
├── Particle systems
├── Post-processing passes
  ~500KB additional
```

**UX**: No visible loading screen—shader-based intro transition masks loading.

#### Memory Cleanup
On unmount:

```typescript
useEffect(() => {
  const engine = new RenderEngine(container);
  return () => {
    engine.dispose(); // Releases all WebGL resources
  };
}, []);
```

## Data Flow

```
User Interaction
    ↓
React Handler → AnimationController.playTimeline()
    ↓
GSAP Timeline updates uniforms/properties
    ↓
RenderEngine.render() reads updated values
    ↓
WebGL draws to canvas
    ↓
PerformanceMonitor tracks frame time
    ↓
Feedback: FPS, frame time metrics
```

**Key**: Animations don't block rendering. GSAP updates values; rendering consumes them.

## Feature Flags

Control experimental features without rebuilding:

```typescript
import { FeatureFlags, DefaultFeatureFlags } from '@utils/FeatureFlags';

const flags = new FeatureFlags({
  ...DefaultFeatureFlags,
  enableBloom: true,
  enableParticles: false,
});

if (flags.isEnabled('enableBloom')) {
  // Conditionally apply expensive effect
}
```

Enables:
- A/B testing
- Performance degradation on low-end devices
- Gradual feature rollout

## Shader Organization

Custom shaders are registered in `ShaderManager`:

```typescript
const shaderManager = new ShaderManager();

shaderManager.registerShader('heroTransition', 
  vertexSource,
  fragmentSource
);

const material = shaderManager.createShaderMaterial('heroTransition', uniforms);
```

**Benefits**:
- Centralized shader pipeline
- Easy shader swapping for effects
- Uniform management in one place

## Extending the Engine

### Adding a New Scene

```typescript
// 1. Create scene class
export class MyScene {
  constructor(engine: RenderEngine) {
    this.scene = engine.getScene();
  }

  initialize(): void {
    // Add geometry, setup animations
  }

  dispose(): void {
    // Cleanup resources
  }
}

// 2. Register in SceneManager
sceneManager.registerScene({ name: 'myScene', enabled: false });

// 3. Load when needed
sceneManager.activateScene('myScene');
```

### Adding a Custom Shader

```typescript
// 1. Create shader
const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// 2. Register
shaderManager.registerShader('custom', vertexShader, fragmentShader);

// 3. Use
const material = shaderManager.createShaderMaterial('custom', uniforms);
```

### Adding a Performance Optimization

Always measure before and after:

```typescript
const before = monitor.getAverageFrameTime();
// ... make optimization ...
const after = monitor.getAverageFrameTime();
console.log(`Saved ${before - after}ms per frame`);
```

## Debugging

### Enable Debug Mode

```typescript
const flags = new FeatureFlags({
  ...DefaultFeatureFlags,
  enableDebugMode: true,
});
```

### Monitor Performance

```typescript
const monitor = engine.getPerformanceMonitor();
setInterval(() => {
  console.log(`FPS: ${monitor.getFPS()}`);
  console.log(`Frame Time: ${monitor.getAverageFrameTime()}ms`);
}, 1000);
```

### Check Resource Usage

```typescript
console.log(renderer.info);
// Logs: render calls, geometries, textures, memory
```

## Testing Strategy

Focus on performance and architecture:

1. **Performance Tests** – Ensure 60 FPS target
2. **Memory Tests** – No memory leaks on cleanup
3. **Integration Tests** – Animation → rendering pipeline
4. **Visual Tests** – Screenshot diffs for shader changes

## Troubleshooting

### Janky Scrolling

**Symptom**: Scroll is not smooth  
**Cause**: Event handlers blocking render loop  
**Fix**: Use `EventThrottler` for scroll/resize handlers

### Memory Leak on Scene Switch

**Symptom**: Memory increases over time  
**Cause**: Assets not disposed  
**Fix**: Call `dispose()` on all scenes before switching

### Low FPS on Resize

**Symptom**: FPS drops when window resizes  
**Cause**: Recreating textures/geometries  
**Fix**: Reuse geometries, only update size/aspect

### Shaders Not Updating

**Symptom**: Uniform changes not visible  
**Cause**: Forgot `material.needsUpdate = true`  
**Fix**: Always set `needsUpdate` after shader changes
