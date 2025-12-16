import { useEffect, useRef } from 'react';
import { RenderEngine } from '@engine/RenderEngine';
import { AnimationController } from '@engine/AnimationController';
import { SceneManager } from '@engine/SceneManager';

export function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<RenderEngine | null>(null);
  const animationControllerRef = useRef<AnimationController | null>(null);
  const sceneManagerRef = useRef<SceneManager | null>(null);

  useEffect(() => {
    if (!containerRef.current) {
      return undefined;
    }

    const engine = new RenderEngine(containerRef.current);
    const sceneManager = new SceneManager(engine.getScene());
    const animationController = new AnimationController(engine, sceneManager);

    engineRef.current = engine;
    sceneManagerRef.current = sceneManager;
    animationControllerRef.current = animationController;

    engine.onResize(() => {
      sceneManager.updateViewport(engine.getSize());
    });

    return () => {
      engine.dispose();
    };
  }, []);

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />;
}
