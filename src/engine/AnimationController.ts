import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { RenderEngine } from './RenderEngine';
import { SceneManager } from './SceneManager';

gsap.registerPlugin(ScrollTrigger);

interface TimelineCache {
  [key: string]: gsap.core.Timeline;
}

export class AnimationController {
  private timelineCache: TimelineCache = {};
  private activeTimelines: Set<gsap.core.Timeline> = new Set();

  constructor(_engine: RenderEngine, _sceneManager: SceneManager) {
    this.initializeScrollTrigger();
  }

  private initializeScrollTrigger(): void {
    ScrollTrigger.defaults({
      toggleActions: 'play pause play pause',
    });
  }

  createTimeline(name: string): gsap.core.Timeline {
    if (this.timelineCache[name]) {
      return this.timelineCache[name];
    }

    const timeline = gsap.timeline({ paused: true });
    this.timelineCache[name] = timeline;

    return timeline;
  }

  getTimeline(name: string): gsap.core.Timeline | null {
    return this.timelineCache[name] || null;
  }

  playTimeline(name: string): void {
    const timeline = this.getTimeline(name);
    if (timeline !== null) {
      timeline.play();
      this.activeTimelines.add(timeline);
    }
  }

  pauseTimeline(name: string): void {
    const timeline = this.getTimeline(name);
    if (timeline !== null) {
      timeline.pause();
      this.activeTimelines.delete(timeline);
    }
  }

  killTimeline(name: string): void {
    const timeline = this.getTimeline(name);
    if (timeline !== null) {
      timeline.kill();
      delete this.timelineCache[name];
      this.activeTimelines.delete(timeline);
    }
  }

  createScrollTriggerAnimation(
    element: string | HTMLElement,
    animationConfig: {
      timeline: gsap.core.Timeline;
      trigger?: string | HTMLElement;
      start?: string;
      end?: string;
      scrub?: number | boolean;
      markers?: boolean;
      anticipatePin?: number;
      invalidateOnRefresh?: boolean;
    }
  ): ScrollTrigger {
    return ScrollTrigger.create({
      trigger: animationConfig.trigger || element,
      animation: animationConfig.timeline,
      start: animationConfig.start || 'top center',
      end: animationConfig.end || 'bottom center',
      scrub: animationConfig.scrub !== undefined ? animationConfig.scrub : 1,
      markers: animationConfig.markers || false,
      anticipatePin: animationConfig.anticipatePin || 1,
      invalidateOnRefresh: animationConfig.invalidateOnRefresh !== false,
    });
  }

  disposeAllTimelines(): void {
    Object.values(this.timelineCache).forEach((timeline) => {
      timeline.kill();
    });
    this.timelineCache = {};
    this.activeTimelines.clear();
  }
}
