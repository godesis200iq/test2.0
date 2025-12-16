import * as THREE from 'three';

export class CameraPath {
  private curve: THREE.CatmullRomCurve3;

  constructor(points: THREE.Vector3[]) {
    if (points.length < 2) {
      throw new Error('Camera path requires at least 2 points');
    }

    this.curve = new THREE.CatmullRomCurve3(points);
  }

  getPositionAt(t: number): THREE.Vector3 {
    const clampedT = Math.max(0, Math.min(1, t));
    return this.curve.getPoint(clampedT);
  }

  getTangentAt(t: number): THREE.Vector3 {
    const clampedT = Math.max(0, Math.min(1, t));
    return this.curve.getTangent(clampedT);
  }

  getLength(): number {
    return this.curve.getLength();
  }

  getPointAtDistance(distance: number): THREE.Vector3 {
    const length = this.getLength();
    const t = length > 0 ? distance / length : 0;
    return this.getPositionAt(t);
  }

  static createFromSegments(segments: THREE.Vector3[][]): CameraPath[] {
    return segments.map((segment) => new CameraPath(segment));
  }
}
