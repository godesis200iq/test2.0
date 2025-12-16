export class PerformanceMonitor {
  private frameTimes: number[] = [];
  private readonly maxSamples = 60;
  private targetFrameTime = 16.6;

  recordFrameTime(deltaTime: number): void {
    this.frameTimes.push(deltaTime);

    if (this.frameTimes.length > this.maxSamples) {
      this.frameTimes.shift();
    }
  }

  getAverageFrameTime(): number {
    if (this.frameTimes.length === 0) return 0;
    return this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
  }

  getFPS(): number {
    const avgFrameTime = this.getAverageFrameTime();
    return avgFrameTime > 0 ? 1000 / avgFrameTime : 0;
  }

  isMaintaining60FPS(): boolean {
    return this.getAverageFrameTime() <= this.targetFrameTime;
  }

  getFrameTimes(): readonly number[] {
    return this.frameTimes;
  }
}
