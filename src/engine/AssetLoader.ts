import * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';

interface LoadedAsset {
  loaded: boolean;
  data?: THREE.Group | THREE.Texture;
  error?: Error;
}

export class AssetLoader {
  private gltfLoader: GLTFLoader;
  private textureLoader: THREE.TextureLoader;
  private cache: Map<string, LoadedAsset> = new Map();
  private pendingLoads: Map<string, Promise<THREE.Group | THREE.Texture>> = new Map();

  constructor() {
    this.gltfLoader = new GLTFLoader();
    this.textureLoader = new THREE.TextureLoader();
  }

  async loadModel(url: string): Promise<THREE.Group> {
    if (this.cache.has(url)) {
      const cached = this.cache.get(url);
      if (cached?.loaded) return cached.data;
      if (cached?.error) throw cached.error;
    }

    if (this.pendingLoads.has(url)) {
      return this.pendingLoads.get(url)!;
    }

    const promise = new Promise<THREE.Group>((resolve, reject) => {
      this.gltfLoader.load(
        url,
        (gltf) => {
          this.cache.set(url, { loaded: true, data: gltf.scene });
          this.pendingLoads.delete(url);
          resolve(gltf.scene);
        },
        undefined,
        (error: ErrorEvent | ProgressEvent) => {
          const err = new Error(
            error instanceof ProgressEvent ? 'Failed to load model' : error.message
          );
          this.cache.set(url, { loaded: false, error: err });
          this.pendingLoads.delete(url);
          reject(err);
        }
      );
    });

    this.pendingLoads.set(url, promise);
    return promise;
  }

  async loadTexture(url: string): Promise<THREE.Texture> {
    if (this.cache.has(url)) {
      const cached = this.cache.get(url);
      if (cached?.loaded) return cached.data;
      if (cached?.error) throw cached.error;
    }

    if (this.pendingLoads.has(url)) {
      return this.pendingLoads.get(url)!;
    }

    const promise = new Promise<THREE.Texture>((resolve, reject) => {
      this.textureLoader.load(
        url,
        (texture: THREE.Texture) => {
          texture.colorSpace = THREE.SRGBColorSpace;
          this.cache.set(url, { loaded: true, data: texture });
          this.pendingLoads.delete(url);
          resolve(texture);
        },
        undefined,
        (error: ErrorEvent | ProgressEvent) => {
          const err = new Error(
            error instanceof ProgressEvent ? 'Failed to load texture' : error.message
          );
          this.cache.set(url, { loaded: false, error: err });
          this.pendingLoads.delete(url);
          reject(err);
        }
      );
    });

    this.pendingLoads.set(url, promise);
    return promise;
  }

  preloadAssets(urls: string[]): Promise<void[]> {
    return Promise.all(
      urls.map((url) => {
        if (url.endsWith('.glb') || url.endsWith('.gltf')) {
          return this.loadModel(url).catch(() => null);
        } else {
          return this.loadTexture(url).catch(() => null);
        }
      })
    );
  }

  clearCache(): void {
    this.cache.forEach((asset) => {
      if (asset.data?.dispose) {
        asset.data.dispose();
      }
    });
    this.cache.clear();
  }
}
