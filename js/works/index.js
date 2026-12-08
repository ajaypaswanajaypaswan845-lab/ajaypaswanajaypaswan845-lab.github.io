// Visual Works Registry — Drop a new work file in js/works/ and register it here
import { CURL_WORK_META, createHeroSculpture } from './curl-sculpture.js';
import { NEBULA_WORK_META, createSculptureSpace } from './thought-nebula.js';
import { WARP_WORK_META, createDomainWarpStudy } from './domain-warp.js';
import { FATIGUE_WORK_META, createFatigueRigWork } from './fatigue-rig.js';

export const BUILTIN_WORKS = [
  CURL_WORK_META,
  NEBULA_WORK_META,
  WARP_WORK_META,
  FATIGUE_WORK_META
];

export {
  createHeroSculpture,
  createSculptureSpace,
  createDomainWarpStudy,
  createFatigueRigWork
};
