import * as THREE from 'three';
import { RenderEngine } from '../RenderEngine';

export class IntroScene {
  private scene: THREE.Scene;
  private material: THREE.ShaderMaterial | null = null;
  private mesh: THREE.Mesh | null = null;

  constructor(engine: RenderEngine) {
    this.scene = engine.getScene();
  }

  initialize(): void {
    this.createIntroGeometry();
  }

  private createIntroGeometry(): void {
    const geometry = new THREE.PlaneGeometry(2, 2);

    const uniforms = {
      uTime: { value: 0 },
      uProgress: { value: 0 },
    };

    const vertexShader = `
      varying vec2 vUv;

      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;

    const fragmentShader = `
      precision mediump float;

      uniform float uTime;
      uniform float uProgress;

      varying vec2 vUv;

      void main() {
        vec3 color = mix(
          vec3(0.04, 0.06, 0.15),
          vec3(0.1, 0.15, 0.3),
          sin(vUv.y * 3.14159 + uTime) * 0.5 + 0.5
        );

        float alpha = 1.0 - uProgress;
        gl_FragColor = vec4(color, alpha);
      }
    `;

    this.material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.position.z = 100;
    this.scene.add(this.mesh);
  }

  updateProgress(progress: number): void {
    if (this.material) {
      (this.material.uniforms.uProgress as THREE.IUniform<number>).value = progress;
    }
  }

  updateTime(time: number): void {
    if (this.material) {
      (this.material.uniforms.uTime as THREE.IUniform<number>).value = time;
    }
  }

  dispose(): void {
    if (this.mesh) {
      this.scene.remove(this.mesh);
    }
    if (this.material) {
      this.material.dispose();
    }
  }
}
