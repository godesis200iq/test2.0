export const PerformanceConfig = {
  targetFrameTime: 16.6,
  targetFPS: 60,

  renderer: {
    pixelRatio: {
      min: 1,
      max: 2,
      auto: true,
    },
    antialiasing: true,
    precision: 'highp' as const,
    shadowMap: {
      enabled: true,
      type: 'pcf' as const,
      resolution: 2048,
    },
  },

  camera: {
    fov: 75,
    near: 0.1,
    far: 1000,
    position: { x: 0, y: 0, z: 5 },
  },

  lighting: {
    ambient: {
      color: 0xffffff,
      intensity: 0.5,
    },
    directional: {
      color: 0xffffff,
      intensity: 0.8,
      position: { x: 10, y: 10, z: 5 },
      shadow: {
        mapSize: 2048,
        far: 50,
        bounds: {
          left: -50,
          right: 50,
          top: 50,
          bottom: -50,
        },
      },
    },
  },

  scene: {
    background: 0x0a0e27,
    fog: {
      color: 0x0a0e27,
      near: 100,
      far: 1000,
    },
  },

  instancing: {
    enabled: true,
    maxInstancesPerMesh: 10000,
  },

  effects: {
    bloom: {
      enabled: false,
      threshold: 0.8,
      strength: 1.0,
      radius: 0.5,
    },
    postProcessing: {
      enabled: false,
    },
  },
};
