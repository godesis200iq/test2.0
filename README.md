# cto.new – Elite WebGL Engineering

A cinematic WebGL experience engineered with production-grade discipline. Built to demonstrate technical excellence in frontend performance, architecture clarity, and scalability.

## Architecture Overview

### Clear Separation of Concerns

**RenderEngine** (`src/engine/RenderEngine.ts`)
- Pure Three.js wrapper managing scene, camera, and renderer
- Single RAF loop with frame time tracking
- Framework-agnostic rendering layer
- Handles resize events and performance monitoring

**AnimationController** (`src/engine/AnimationController.ts`)
- GSAP timeline management with memoization
- ScrollTrigger integration for scroll-driven animations
- Isolated from render loop—animations update uniforms only
- Pre-computed animation paths avoid runtime math spikes

**SceneManager** (`src/engine/SceneManager.ts`)
- Scene composition and asset lifecycle
- Feature flags for conditional rendering
- Viewport-aware asset loading

**UI Layer** (React)
- Lifecycle management only
- No direct WebGL manipulation
- Clear props-based API for triggering animations

### Performance Optimization Strategy

#### GPU Optimizations
- **InstancedMesh** for repeated geometry (MeshFactory.ts)
- **Merged geometries** where practical to reduce draw calls
- **Precision qualifiers** (highp/mediump) applied intentionally
- **Shadow mapping** at appropriate resolution (2048x2048)
- **Minimal overdraw** via frustum culling and LOD transitions

#### CPU Optimizations
- **Single RAF loop** in RenderEngine—no per-frame allocations
- **Memoized GSAP timelines** via AnimationController cache
- **Event throttling/debouncing** (EventThrottler.ts)
- **Precomputed spline curves** (CameraPath.ts) eliminate runtime math
- **Lazy loading** of secondary scenes and effects

#### Asset Management
- **glTF + DRACO compression** (binary .glb only)
- **KTX2 / Basis Universal** for textures (mipmapped)
- **Async asset loading** with caching (AssetLoader.ts)
- **Critical path only** loaded on init; secondary assets lazy-loaded

#### Loading Strategy
1. **Critical Path** (blocks initial render)
   - Initial scene geometry
   - Camera and lighting setup
   - Hero typography shader

2. **Lazy Loading** (background preload)
   - Secondary scenes
   - Particle systems
   - Post-processing passes

3. **UX** (invisible loading)
   - Shader-based intro transition
   - No spinners or progress indicators
   - Target: <2s total load time

### Frame Budget

**Target: 60 FPS (16.6ms per frame)**

- Render: ~12ms
- Animation/Physics: ~2ms
- Overhead: ~2.6ms

Monitored via PerformanceMonitor—tracks 60-frame rolling average.

## Development Setup

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Run type checking
npm run type-check

# Lint code
npm run lint

# Format code
npm run format
```

## Code Quality Standards

### ESLint + Prettier

All code follows strict TypeScript rules:
- No unused variables
- Const by default
- Arrow function callbacks
- Explicit return types preferred

### Comments

Comments explain **WHY**, not WHAT. Example:

```typescript
// Precompute camera path splines to avoid per-frame math
private initializeCameraPaths(): void {
  // ...
}
```

### Module Boundaries

```
src/
├── engine/           # Pure rendering + animation (Three.js, GSAP)
│   ├── RenderEngine.ts
│   ├── AnimationController.ts
│   ├── SceneManager.ts
│   ├── MeshFactory.ts
│   ├── ShaderManager.ts
│   ├── AssetLoader.ts
│   └── performance/
├── ui/              # React components (lifecycle only)
├── config/          # Feature flags, shader configs
├── utils/           # Math, throttling, event helpers
└── styles/          # CSS modules
```

## Performance Metrics

### Key Signals to Monitor

```typescript
const monitor = engine.getPerformanceMonitor();
console.log(monitor.getFPS());              // ~60
console.log(monitor.getAverageFrameTime()); // ~16.6ms
console.log(monitor.isMaintaining60FPS()); // true
```

### Production Checks

- ✅ Runs smoothly on MacBook Air M1
- ✅ No layout shift (stable DOM)
- ✅ No scroll jank
- ✅ Readable source structure
- ✅ Instant visual impact (< 5 seconds)

### Fails If

- ❌ Over-animated for no reason
- ❌ Unclear architecture
- ❌ Bloated dependencies
- ❌ Excessive post-processing

## Feature Flags

Control effects dynamically via `FeatureFlags`:

```typescript
import { FeatureFlags, DefaultFeatureFlags } from '@utils/FeatureFlags';

const flags = new FeatureFlags({
  ...DefaultFeatureFlags,
  enableBloom: true,
  lazyLoadSecondaryScenes: false,
});

if (flags.isEnabled('enableBloom')) {
  // Apply bloom effect
}
```

## Scroll & Interaction Optimization

### ScrollTrigger Configuration

```typescript
const animation = animationController.createScrollTriggerAnimation(element, {
  scrub: 1,                    // Smooth scrub
  anticipatePin: 1,            // Look-ahead for pins
  invalidateOnRefresh: true,   // Recalc on resize
});
```

### Camera Paths

Precomputed spline curves eliminate runtime calculations:

```typescript
const path = new CameraPath([
  new THREE.Vector3(0, 0, 5),
  new THREE.Vector3(5, 5, 10),
  new THREE.Vector3(-5, 10, 5),
]);

const position = path.getPositionAt(0.5); // Smooth interpolation
```

## Visual Restraint

Designed for technical audiences—shows capability without excess:

- **Bloom**: Only on hero moments
- **Particles**: Sparse, depth cues only
- **Fog**: Hides LOD transitions elegantly
- **Negative space**: Respected throughout

## Messaging

### Engineering-First Language

- Performance metrics (e.g., "60 FPS, <2s load")
- Stack transparency ("Three.js, GLSL, GSAP")
- Architecture clarity (scene graphs, render pipelines)

### Tone

Confident, precise, non-salesy. Built by engineers, for engineers.

## Browser Support

- Chrome/Edge 90+
- Safari 14+ (WebGL 2.0)
- Firefox 89+
- Not supported: IE 11

## License

TBD
