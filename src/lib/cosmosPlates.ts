import webSrc from '../assets/cosmos/web.jpg?inline';
import dawnSrc from '../assets/cosmos/dawn.jpg?inline';
import deepfieldSrc from '../assets/cosmos/deepfield.jpg?inline';
import solarBirthSrc from '../assets/cosmos/solar-birth.jpg?inline';
import milkywaySrc from '../assets/cosmos/milkyway.jpg?inline';

export interface CosmosPlateSet {
  web: HTMLImageElement;
  dawn: HTMLImageElement;
  deepfield: HTMLImageElement;
  solarBirth: HTMLImageElement;
  milkyway: HTMLImageElement;
}

function loadImg(src: string): HTMLImageElement {
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  return img;
}

let cachedPlates: CosmosPlateSet | null = null;

export function getCosmosPlates(): CosmosPlateSet {
  if (cachedPlates) return cachedPlates;
  cachedPlates = {
    web: loadImg(webSrc),
    dawn: loadImg(dawnSrc),
    deepfield: loadImg(deepfieldSrc),
    solarBirth: loadImg(solarBirthSrc),
    milkyway: loadImg(milkywaySrc),
  };
  return cachedPlates;
}
