# Development Guide – cto.new

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Setup

```bash
# Clone the repository
git clone <repo-url>
cd cto-new-webgl

# Install dependencies
npm install

# Start development server
npm run dev

# Open http://localhost:5173 in your browser
```

## Development Workflow

### 1. Running the Dev Server

```bash
npm run dev
```

The dev server runs on `http://localhost:5173` with hot module reload (HMR).

### 2. Type Checking

```bash
npm run type-check
```

Runs TypeScript compiler in check-only mode. All code must pass strict type checking.

### 3. Linting

```bash
npm run lint          # Check for issues
npm run lint:fix      # Automatically fix issues
```

All code must pass ESLint checks before committing.

### 4. Code Formatting

```bash
npm run format
```

Formats all code with Prettier. **Always run before committing.**

### 5. Building for Production

```bash
npm run build
npm run preview       # Preview the build locally
```

Output is in `dist/` directory.

## Code Style & Conventions

### TypeScript

**Strict mode is enabled**. This means:

- ✅ All types must be explicit
- ✅ No implicit `any`
- ✅ Unused variables cause errors
- ✅ Always handle null/undefined

```typescript
// ✅ Good
function getValue(obj: { value: number }): number {
  return obj.value;
}

// ❌ Bad
function getValue(obj: any) {
  return obj.value;
}
```

### Naming Conventions

| Pattern | Example | Usage |
|---------|---------|-------|
| `PascalCase` | `RenderEngine`, `AssetLoader` | Classes, types, components |
| `camelCase` | `createInstance`, `getSize` | Methods, variables, parameters |
| `UPPER_SNAKE_CASE` | `MAX_INSTANCES`, `TARGET_FPS` | Constants |
| `_prefix` | `_private` | Private class members (convention) |

### File Organization

```
src/
├── engine/
│   ├── RenderEngine.ts          # Main rendering class
│   ├── AnimationController.ts   # GSAP timeline management
│   ├── SceneManager.ts          # Scene composition
│   ├── MeshFactory.ts           # GPU-optimized mesh creation
│   ├── ShaderManager.ts         # Custom shader pipeline
│   ├── AssetLoader.ts           # Async asset loading
│   ├── performance/
│   │   └── PerformanceMonitor.ts
│   ├── scenes/
│   │   ├── HeroScene.ts
│   │   └── IntroScene.ts
│   └── index.ts                 # Barrel export
├── ui/
│   └── components/
├── config/
│   ├── performance.config.ts
│   └── index.ts
├── utils/
│   ├── EventThrottler.ts
│   ├── CameraPath.ts
│   ├── FeatureFlags.ts
│   └── index.ts
├── styles/
│   ├── globals.css
│   └── variables.css
└── main.tsx
```

### Comments

Comments explain **WHY**, not WHAT:

```typescript
// ✅ Good: explains the reasoning
// Precompute camera paths to avoid per-frame math spikes
private initializeCameraPaths(): void {
  // ...
}

// ❌ Bad: just describes what the code does
// Create a camera path
private initializeCameraPaths(): void {
  // ...
}
```

## Module Boundaries

**Golden Rule**: Render layer never imports UI layer, UI layer can import render layer.

```
Allowed imports:
├── @ui → @engine ✅
├── @ui → @config ✅
├── @ui → @utils ✅
├── @engine → @config ✅
├── @engine → @utils ✅
├── @engine → @engine ✅
└── @engine → @ui ❌ (not allowed)
```

## Performance Guidelines

### Monitoring Frame Time

Always check the frame budget:

```typescript
const monitor = engine.getPerformanceMonitor();

setInterval(() => {
  const avgTime = monitor.getAverageFrameTime();
  const fps = monitor.getFPS();
  
  if (avgTime > 16.6) {
    console.warn(`Frame time exceeded: ${avgTime.toFixed(2)}ms`);
  }
}, 1000);
```

### Allocation Tracking

Use browser DevTools to track memory allocations:

1. Open DevTools → Performance tab
2. Record a 5-second session
3. Look for steady memory growth (leak) or spikes (allocations)

**Goal**: Flat memory line = no allocations per frame.

### Common Performance Mistakes

| Mistake | Impact | Fix |
|---------|--------|-----|
| Creating geometries per frame | 60x allocation/sec | Create once, reuse |
| Changing materials per frame | Shader compilation | Use uniforms instead |
| forEach in render loop | Allocation per frame | Use cached arrays |
| Cloning objects per frame | Memory leak | Reuse objects via pools |
| setTimeout in RAF | Frame blocking | Use RAF exclusively |

### Optimization Checklist

Before committing:

- [ ] Frame time ≤ 16.6ms at 60 FPS
- [ ] No console errors
- [ ] Memory flat (no leaks)
- [ ] FPS stable (no drops)
- [ ] Readable source (self-documenting)

## Testing

### Manual Testing

1. **Desktop**: Chrome on Windows/Mac/Linux
2. **Mobile**: iOS Safari, Android Chrome
3. **Performance**: M1 MacBook Air (reference machine)

### Automated Testing

```bash
# Type checking
npm run type-check

# Linting
npm run lint

# Formatting
npm run format
```

### Visual Testing

For shader changes, use screenshot diffing:

```bash
# Take reference screenshot
npm run test:screenshot -- --update

# Run tests
npm run test:screenshot
```

## Debugging

### Enable Debug Mode

In `src/App.tsx`:

```typescript
const flags = new FeatureFlags({
  ...DefaultFeatureFlags,
  enableDebugMode: true,
});
```

### Console Logging

Use appropriate log levels:

```typescript
// Info
console.log('Scene initialized');

// Warning
console.warn('Frame time exceeded budget');

// Error
console.error('Failed to load asset:', error);
```

### Browser DevTools

**Performance Profiler**:
- Record a short session (3–5 seconds)
- Look for red bars (long frames)
- Identify bottleneck (CPU or GPU)

**Memory Profiler**:
- Take heap snapshot
- Compare before/after interaction
- Look for detached DOM nodes or leaked objects

**WebGL Inspector** (optional):
- Logs all GL calls
- Shows texture/geometry memory usage
- Helps identify render calls

## Git Workflow

### Branches

```bash
# Feature branches
git checkout -b feature/my-optimization

# Bug fix branches
git checkout -b fix/performance-regression

# Always branch from main
git checkout main
git pull origin main
git checkout -b <branch>
```

### Commit Messages

Follow conventional commits:

```
feat: add bloom post-processing effect
fix: correct frame time calculation
perf: optimize geometry merging
refactor: simplify animation controller
docs: update performance guide
```

### Before Committing

```bash
# 1. Format code
npm run format

# 2. Lint
npm run lint:fix

# 3. Type check
npm run type-check

# 4. Verify locally
npm run build
npm run preview

# 5. Commit
git add .
git commit -m "feat: describe the change"
```

## Common Tasks

### Adding a New Scene

1. Create `src/engine/scenes/MyScene.ts`

```typescript
import * as THREE from 'three';
import { RenderEngine } from '../RenderEngine';

export class MyScene {
  constructor(private engine: RenderEngine) {}

  initialize(): void {
    // Setup geometry, lighting, animations
  }

  dispose(): void {
    // Cleanup resources
  }
}
```

2. Register in `SceneManager`:

```typescript
const scene = new MyScene(engine);
scene.initialize();
sceneManager.registerScene({ name: 'myScene', enabled: true });
```

### Adding a Custom Shader

1. Create the shader in `ShaderManager`:

```typescript
const vertexShader = `...`;
const fragmentShader = `...`;

shaderManager.registerShader('myEffect', vertexShader, fragmentShader);
```

2. Create a material:

```typescript
const uniforms = {
  uProgress: { value: 0 },
};

const material = shaderManager.createShaderMaterial('myEffect', uniforms);
```

3. Update via GSAP:

```typescript
const timeline = animationController.createTimeline('myEffect');
timeline.to(uniforms.uProgress, { value: 1, duration: 1 });
```

### Optimizing a Bottleneck

1. **Identify**: Use Performance profiler
2. **Measure**: Record baseline frame time
3. **Optimize**: Apply change
4. **Verify**: Confirm improvement

```typescript
const before = monitor.getAverageFrameTime();
// ... apply optimization ...
const after = monitor.getAverageFrameTime();

const improvement = ((before - after) / before * 100).toFixed(1);
console.log(`Optimization: ${improvement}% faster`);
```

## Deployment

### Build

```bash
npm run build
```

Output in `dist/` is production-ready.

### Environment Variables

Create `.env.local`:

```
VITE_API_URL=https://api.example.com
VITE_ENABLE_ANALYTICS=true
```

Access in code:

```typescript
const apiUrl = import.meta.env.VITE_API_URL;
```

### CI/CD

The project includes GitHub Actions workflows:

- `lint.yml` – ESLint + Prettier checks
- `build.yml` – TypeScript build verification
- `test.yml` – Performance tests

## Troubleshooting

### "Module not found" error

```
Check import paths are absolute (@engine, @utils, etc.)
Not relative (../../)
```

### HMR not working

```bash
# Restart dev server
npm run dev
```

### Memory leak after scene switch

```typescript
// Always dispose of resources
scene.dispose();
```

### Low FPS during interaction

Use Performance profiler:
1. Record while interacting
2. Identify which task takes longest
3. Apply optimization from checklist

## Resources

- [Three.js Docs](https://threejs.org/docs/)
- [GSAP Docs](https://greensock.com/docs/)
- [WebGL 2.0 Spec](https://www.khronos.org/webgl/wiki/Main_Page)
- [Chrome DevTools Guide](https://developer.chrome.com/docs/devtools/)

## Support

For questions:
1. Check ARCHITECTURE.md
2. Search existing code for similar patterns
3. Ask team lead or submit issue
