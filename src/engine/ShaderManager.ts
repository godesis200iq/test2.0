import * as THREE from 'three';

export interface ShaderUniforms {
  [key: string]: THREE.IUniform<unknown>;
}

export class ShaderManager {
  private shaderCache: Map<string, { vertex: string; fragment: string }> = new Map();
  private uniformValues: ShaderUniforms = {};

  registerShader(name: string, vertex: string, fragment: string): void {
    this.shaderCache.set(name, { vertex, fragment });
  }

  getShader(name: string): { vertex: string; fragment: string } | null {
    return this.shaderCache.get(name) || null;
  }

  createShaderMaterial(
    name: string,
    uniforms: ShaderUniforms,
    options: Partial<THREE.ShaderMaterialParameters> = {}
  ): THREE.ShaderMaterial {
    const shader = this.getShader(name);
    if (!shader) {
      throw new Error(`Shader ${name} not found`);
    }

    return new THREE.ShaderMaterial({
      vertexShader: shader.vertex,
      fragmentShader: shader.fragment,
      uniforms,
      side: THREE.DoubleSide,
      ...options,
    });
  }

  updateUniform(name: string, value: unknown): void {
    if (this.uniformValues[name]) {
      this.uniformValues[name].value = value;
    }
  }

  registerDefaultShaders(): void {
    this.registerShader('basic', this.getBasicVertexShader(), this.getBasicFragmentShader());
  }

  private getBasicVertexShader(): string {
    return `
      precision highp float;

      uniform mat4 modelMatrix;
      uniform mat4 viewMatrix;
      uniform mat4 projectionMatrix;

      attribute vec3 position;
      attribute vec3 normal;
      attribute vec2 uv;

      varying vec3 vNormal;
      varying vec2 vUv;
      varying vec3 vPosition;

      void main() {
        vNormal = normalize(normalMatrix * normal);
        vUv = uv;
        vPosition = vec3(modelMatrix * vec4(position, 1.0));

        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      }
    `;
  }

  private getBasicFragmentShader(): string {
    return `
      precision mediump float;

      varying vec3 vNormal;
      varying vec2 vUv;
      varying vec3 vPosition;

      uniform sampler2D map;

      void main() {
        vec3 normal = normalize(vNormal);
        vec3 light = normalize(vec3(1.0, 1.0, 1.0));
        float diffuse = max(dot(normal, light), 0.0);

        vec3 color = vec3(1.0);
        gl_FragColor = vec4(color * (0.5 + diffuse * 0.5), 1.0);
      }
    `;
  }
}
