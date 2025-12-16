export interface FeatureFlagConfig {
  [key: string]: boolean;
}

export class FeatureFlags {
  private flags: FeatureFlagConfig;

  constructor(config: FeatureFlagConfig) {
    this.flags = config;
  }

  isEnabled(feature: string): boolean {
    return this.flags[feature] ?? false;
  }

  enable(feature: string): void {
    this.flags[feature] = true;
  }

  disable(feature: string): void {
    this.flags[feature] = false;
  }

  toggle(feature: string): void {
    this.flags[feature] = !this.flags[feature];
  }

  getAll(): Readonly<FeatureFlagConfig> {
    return Object.freeze({ ...this.flags });
  }
}

export const DefaultFeatureFlags: FeatureFlagConfig = {
  enablePostProcessing: false,
  enableBloom: false,
  enableParticles: false,
  enableSSAO: false,
  lazyLoadSecondaryScenes: true,
  enableDebugMode: false,
};
