import * as combatMath from './combatMath';
import { Astra3DRenderer, bakePortraitDataUrl, CameraMode3D } from './renderer3d';
import { musicEngine, AstraMusicEngine } from './music3d';

export interface Astra3DApi {
  create: (canvas: HTMLCanvasElement) => Astra3DRenderer;
  bakePortrait: typeof bakePortraitDataUrl;
  modes: readonly CameraMode3D[];
}

declare global {
  interface Window {
    ASTRA_MATH?: typeof combatMath;
    ASTRA_3D?: Astra3DApi;
    ASTRA_MUSIC?: AstraMusicEngine;
    ASTRA_BRIDGE_READY?: boolean;
  }
}

window.ASTRA_MATH = combatMath;
window.ASTRA_3D = {
  create: (canvas: HTMLCanvasElement) => new Astra3DRenderer(canvas),
  bakePortrait: bakePortraitDataUrl,
  modes: ['dynamic', 'classic', 'hero'] as const
};
window.ASTRA_MUSIC = musicEngine;
window.ASTRA_BRIDGE_READY = true;
window.dispatchEvent(new Event('astra:bridge-ready'));
