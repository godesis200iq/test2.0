export class EventThrottler {
  private lastCallTime = 0;
  private timeoutId: number | null = null;

  constructor(private delay: number) {}

  throttle(callback: () => void): void {
    const now = Date.now();

    if (now - this.lastCallTime >= this.delay) {
      this.lastCallTime = now;
      callback();
    } else {
      if (this.timeoutId !== null) {
        clearTimeout(this.timeoutId);
      }

      this.timeoutId = window.setTimeout(
        () => {
          this.lastCallTime = Date.now();
          callback();
          this.timeoutId = null;
        },
        this.delay - (now - this.lastCallTime)
      );
    }
  }

  clear(): void {
    if (this.timeoutId !== null) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }
}

export class EventDebouncer {
  private timeoutId: number | null = null;

  constructor(private delay: number) {}

  debounce(callback: () => void): void {
    if (this.timeoutId !== null) {
      clearTimeout(this.timeoutId);
    }

    this.timeoutId = window.setTimeout(() => {
      callback();
      this.timeoutId = null;
    }, this.delay);
  }

  cancel(): void {
    if (this.timeoutId !== null) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }
}
