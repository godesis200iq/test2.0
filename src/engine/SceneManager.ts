import * as THREE from 'three';

export interface SceneConfig {
  name: string;
  enabled: boolean;
}

export class SceneManager {
  private scene: THREE.Scene;
  private sceneConfigs: Map<string, SceneConfig> = new Map();
  private activeScenes: Set<string> = new Set();
  private viewportSize: { width: number; height: number } = {
    width: window.innerWidth,
    height: window.innerHeight,
  };

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  registerScene(config: SceneConfig): void {
    this.sceneConfigs.set(config.name, config);
  }

  activateScene(name: string): void {
    const config = this.sceneConfigs.get(name);
    if (!config) {
      console.warn(`Scene ${name} not registered`);
      return;
    }

    config.enabled = true;
    this.activeScenes.add(name);
  }

  deactivateScene(name: string): void {
    const config = this.sceneConfigs.get(name);
    if (config) {
      config.enabled = false;
      this.activeScenes.delete(name);
    }
  }

  isSceneActive(name: string): boolean {
    return this.activeScenes.has(name);
  }

  updateViewport(size: { width: number; height: number }): void {
    this.viewportSize = size;
  }

  getViewportSize(): { width: number; height: number } {
    return this.viewportSize;
  }

  getScene(): THREE.Scene {
    return this.scene;
  }

  createGeometryBatch(): THREE.BufferGeometry {
    return new THREE.BufferGeometry();
  }

  createInstancedMesh(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    count: number
  ): THREE.InstancedMesh {
    return new THREE.InstancedMesh(geometry, material, count);
  }
}
