import * as THREE from 'three';
import { RenderEngine } from '../RenderEngine';
import { MeshFactory } from '../MeshFactory';

export class HeroScene {
  private scene: THREE.Scene;
  private instancedMesh: THREE.InstancedMesh | null = null;

  constructor(engine: RenderEngine) {
    this.scene = engine.getScene();
  }

  initialize(): void {
    this.createHeroGeometry();
  }

  private createHeroGeometry(): void {
    const count = 100;
    this.instancedMesh = MeshFactory.createInstancedBox(count, 0.5);
    this.scene.add(this.instancedMesh);
  }

  updateInstance(index: number, position: THREE.Vector3, scale: number = 1): void {
    if (!this.instancedMesh) return;

    const dummy = new THREE.Object3D();
    dummy.position.copy(position);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();

    this.instancedMesh.setMatrixAt(index, dummy.matrix);
    this.instancedMesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    if (this.instancedMesh) {
      this.instancedMesh.geometry.dispose();
      (this.instancedMesh.material as THREE.Material).dispose();
      this.scene.remove(this.instancedMesh);
    }
  }
}
