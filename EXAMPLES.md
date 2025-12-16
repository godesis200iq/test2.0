# Examples – cto.new WebGL Engine

## Basic Setup

Initialize the rendering engine in your React component:

```typescript
import { useEffect, useRef } from 'react';
import { RenderEngine, AnimationController, SceneManager } from '@engine';

export function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<RenderEngine | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Create engine
    const engine = new RenderEngine(containerRef.current);
    const sceneManager = new SceneManager(engine.getScene());
    const animationController = new AnimationController(engine, sceneManager);

    engineRef.current = engine;

    // Cleanup on unmount
    return () => {
      engine.dispose();
    };
  }, []);

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />;
}
```

## Adding Geometry

### Using Factory Methods

```typescript
import { MeshFactory } from '@engine';

const scene = engine.getScene();

// Create instanced mesh
const spheres = MeshFactory.createInstancedSphere(100, 0.5);
scene.add(spheres);

// Create skybox
const skybox = MeshFactory.createSkybox();
scene.add(skybox);
```

### Updating Instances

```typescript
import * as THREE from 'three';

const position = new THREE.Vector3(5, 5, 5);
const scale = 1.5;

const dummy = new THREE.Object3D();
dummy.position.copy(position);
dummy.scale.set(scale, scale, scale);
dummy.updateMatrix();

// Update instance 0
spheres.setMatrixAt(0, dummy.matrix);
spheres.instanceMatrix.needsUpdate = true;
```

## Animations with GSAP

### Create a Timeline

```typescript
import { AnimationController } from '@engine';

const timeline = animationController.createTimeline('heroAnimation');

// Animate camera position
const camera = engine.getCamera();
timeline.to(camera.position, {
  x: 10,
  y: 10,
  z: 15,
  duration: 3,
  ease: 'power3.inOut',
});

// Animate in parallel
timeline.to(
  { rotation: 0 },
  {
    rotation: Math.PI * 2,
    duration: 3,
    ease: 'power1.inOut',
    onUpdate: function () {
      // Update scene rotation or other properties
    },
  },
  0 // Start at same time as camera animation
);

// Play the animation
animationController.playTimeline('heroAnimation');
```

### Scroll-Driven Animations

```typescript
// Create a simple animation
const timeline = animationController.createTimeline('scrollAnimation');
timeline.to(
  { progress: 0 },
  {
    progress: 1,
    duration: 1,
  }
);

// Attach to scroll trigger
const trigger = animationController.createScrollTriggerAnimation(
  '#hero-section',
  {
    timeline,
    scrub: 1, // Smooth scrubbing
    anticipatePin: 1,
    invalidateOnRefresh: true,
  }
);
```

## Loading Assets

### Preload Models

```typescript
import { AssetLoader } from '@engine';

const loader = new AssetLoader();

// Load a model
const heroModel = await loader.loadModel('/assets/hero.glb');
engine.getScene().add(heroModel);
```

### Preload Multiple Assets

```typescript
// Preload in parallel
const assetUrls = [
  '/assets/hero.glb',
  '/assets/texture-diffuse.ktx2',
  '/assets/texture-normal.ktx2',
];

await loader.preloadAssets(assetUrls);
```

### Load with Error Handling

```typescript
try {
  const model = await loader.loadModel('/assets/hero.glb');
  scene.add(model);
} catch (error) {
  console.error('Failed to load model:', error);
  // Fallback to simple geometry
  const fallback = MeshFactory.createInstancedBox(1);
  scene.add(fallback);
}
```

## Custom Shaders

### Register a Shader

```typescript
import { ShaderManager } from '@engine';

const shaderManager = new ShaderManager();

const vertexShader = `
  precision highp float;

  varying vec2 vUv;
  varying vec3 vNormal;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  precision mediump float;

  uniform float uTime;
  uniform sampler2D uTexture;

  varying vec2 vUv;
  varying vec3 vNormal;

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 light = normalize(vec3(1.0, 1.0, 1.0));
    float diffuse = max(dot(normal, light), 0.0);

    vec3 texColor = texture2D(uTexture, vUv).rgb;
    vec3 final = texColor * (0.5 + diffuse * 0.5);

    gl_FragColor = vec4(final, 1.0);
  }
`;

shaderManager.registerShader('heroMaterial', vertexShader, fragmentShader);
```

### Create Material from Shader

```typescript
import * as THREE from 'three';

const uniforms = {
  uTime: { value: 0 },
  uTexture: { value: new THREE.Texture() },
};

const material = shaderManager.createShaderMaterial('heroMaterial', uniforms);

// Apply to geometry
const geometry = new THREE.BoxGeometry(1, 1, 1);
const mesh = new THREE.Mesh(geometry, material);
scene.add(mesh);

// Update uniforms over time
const timeline = animationController.createTimeline('shaderTime');
timeline.to(uniforms.uTime, {
  value: 6.28, // 2π
  duration: 3,
  repeat: -1,
});
```

## Scene Management

### Register Scenes

```typescript
import { SceneManager, HeroScene } from '@engine';

const sceneManager = new SceneManager(engine.getScene());

// Create and register scenes
const heroScene = new HeroScene(engine);
heroScene.initialize();

sceneManager.registerScene({ name: 'hero', enabled: true });
sceneManager.registerScene({ name: 'secondary', enabled: false });
```

### Activate/Deactivate Scenes

```typescript
// Activate a scene
sceneManager.activateScene('secondary');

// Deactivate
sceneManager.deactivateScene('secondary');

// Check status
if (sceneManager.isSceneActive('hero')) {
  console.log('Hero scene is active');
}
```

## Performance Monitoring

### Check Frame Time

```typescript
const monitor = engine.getPerformanceMonitor();

setInterval(() => {
  const fps = monitor.getFPS();
  const avgFrameTime = monitor.getAverageFrameTime();
  const is60FPS = monitor.isMaintaining60FPS();

  console.log(`FPS: ${fps.toFixed(1)}`);
  console.log(`Avg Frame Time: ${avgFrameTime.toFixed(2)}ms`);
  console.log(`60 FPS maintained: ${is60FPS}`);
}, 1000);
```

### Optimize Based on Performance

```typescript
import { FeatureFlags, DefaultFeatureFlags } from '@utils';

const monitor = engine.getPerformanceMonitor();
const flags = new FeatureFlags(DefaultFeatureFlags);

// Disable expensive effects if FPS drops
setInterval(() => {
  if (!monitor.isMaintaining60FPS()) {
    flags.disable('enableBloom');
    flags.disable('enableParticles');
    console.warn('Disabling effects due to frame time');
  }
}, 2000);
```

## Event Handling

### Throttle Resize Events

```typescript
import { EventThrottler } from '@utils';

const resizeThrottler = new EventThrottler(100); // Max once per 100ms

window.addEventListener('resize', () => {
  resizeThrottler.throttle(() => {
    const size = engine.getSize();
    console.log(`Resized to ${size.width}x${size.height}`);
  });
});
```

### Debounce Scroll Events

```typescript
import { EventDebouncer } from '@utils';

const scrollDebouncer = new EventDebouncer(200); // Trigger after 200ms of no scroll

window.addEventListener('scroll', () => {
  scrollDebouncer.debounce(() => {
    console.log('Scroll ended');
  });
});
```

## Camera Paths

### Create a Spline Path

```typescript
import { CameraPath } from '@utils';
import * as THREE from 'three';

const camera = engine.getCamera();

const path = new CameraPath([
  new THREE.Vector3(0, 0, 5),
  new THREE.Vector3(10, 5, 15),
  new THREE.Vector3(5, 10, 5),
  new THREE.Vector3(-10, 5, 10),
]);

// Animate camera along path
const timeline = animationController.createTimeline('cameraPath');
timeline.to(
  { t: 0 },
  {
    t: 1,
    duration: 10,
    onUpdate: function () {
      const position = path.getPositionAt(this.targets()[0].t);
      camera.position.copy(position);
      camera.lookAt(0, 0, 0);
    },
  }
);
```

## Feature Flags

### Control Effects Dynamically

```typescript
import { FeatureFlags, DefaultFeatureFlags } from '@utils';

const flags = new FeatureFlags({
  ...DefaultFeatureFlags,
  enableBloom: true,
  enableParticles: true,
  enablePostProcessing: false,
});

if (flags.isEnabled('enableBloom')) {
  // Apply bloom effect
}

if (flags.isEnabled('enableParticles')) {
  // Add particle system
}
```

### Toggle Features at Runtime

```typescript
// Check feature status
console.log(flags.getAll());

// Enable feature
flags.enable('enablePostProcessing');

// Disable feature
flags.disable('enablePostProcessing');

// Toggle
flags.toggle('enableBloom');
```

## Complete Example: Animated Scene

```typescript
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  RenderEngine,
  AnimationController,
  SceneManager,
  MeshFactory,
} from '@engine';

export function AnimatedScene() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Initialize
    const engine = new RenderEngine(containerRef.current);
    const sceneManager = new SceneManager(engine.getScene());
    const animationController = new AnimationController(engine, sceneManager);

    const scene = engine.getScene();
    const camera = engine.getCamera();

    // Add geometry
    const spheres = MeshFactory.createInstancedSphere(50, 0.3);
    scene.add(spheres);

    // Create animation
    const timeline = animationController.createTimeline('intro');

    // Camera animation
    timeline.to(
      camera.position,
      {
        x: 0,
        y: 0,
        z: 10,
        duration: 3,
        ease: 'power3.inOut',
      },
      0
    );

    // Rotation animation
    timeline.to(
      { rotation: 0 },
      {
        rotation: Math.PI * 2,
        duration: 3,
        onUpdate: function () {
          scene.rotation.z = this.targets()[0].rotation;
        },
      },
      0
    );

    // Play animation
    timeline.play();

    // Monitor performance
    setInterval(() => {
      const monitor = engine.getPerformanceMonitor();
      console.log(`FPS: ${monitor.getFPS().toFixed(1)}`);
    }, 1000);

    return () => {
      engine.dispose();
    };
  }, []);

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />;
}
```

## Tips & Best Practices

### ✅ Do

- Use factory methods for common geometries
- Cache animations in timeline cache
- Precompute camera paths
- Monitor frame time regularly
- Throttle/debounce event handlers
- Dispose resources on cleanup

### ❌ Don't

- Create geometries per frame
- Use implicit `any` types
- Block the RAF loop
- Forget to update instance matrix
- Create multiple RAF loops
- Store unused references (memory leak)

## Troubleshooting

**Animation not playing**
- Check timeline is created and stored
- Verify `playTimeline()` is called
- Check console for errors

**Low FPS**
- Check frame time in performance monitor
- Reduce instance count
- Disable expensive effects
- Profile with DevTools

**Memory leak**
- Always call `dispose()` on cleanup
- Check for circular references
- Use DevTools memory profiler

**Shader not updating**
- Set `material.needsUpdate = true`
- Verify uniforms are passed correctly
- Check shader syntax with GLSL validator
