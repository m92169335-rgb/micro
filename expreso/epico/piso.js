// Pisos y paredes con textura real: diez capas en una sola imagen (Poly Haven, CC0).
import * as THREE from 'three';
export const CAPA = { pasto: 0, arena: 1, roca: 2, asfalto: 3, losa: 4, espiga: 5, adoquin: 6, granito: 7, pared: 8, madera: 9 };
const vacia = v => { const t = new THREE.DataArrayTexture(new Uint8Array(v), 1, 1, 1); t.needsUpdate = true; return t; };
export const uPiso = { tD: { value: vacia([136, 136, 136, 255]) }, tN: { value: vacia([128, 128, 255, 255]) }, uQ: { value: 1 }, uLosa: { value: CAPA.losa }, uMoj: { value: 0 } };
export const glPiso = `uniform sampler2DArray tD, tN; uniform float uQ, uLosa, uMoj;
vec3 capa(float c, vec2 q){ return pow(texture(tD, vec3(q, c)).rgb, vec3(2.2)) * 4.; }
vec2 rel(float c, vec2 q){ return uQ > .5 ? texture(tN, vec3(q, c)).xy * 2. - 1. : vec2(0.); }\n`;
async function tira(n, tam) { const im = new Image(); im.src = `./tex/${n}.jpg`; await im.decode(); const N = im.width, k = im.height / N, c = document.createElement('canvas'); c.width = tam; c.height = tam * k; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, tam, tam * k); const t = new THREE.DataArrayTexture(new Uint8Array(x.getImageData(0, 0, tam, tam * k).data.buffer), tam, tam, k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; }
export async function cargaPisos(q) { try { const [a, b] = await Promise.all([tira('ep_pisos', 512), tira('ep_pisos_n', q ? 512 : 256)]); uPiso.tD.value = a; uPiso.tN.value = b; } catch (e) { console.warn('pisos', e); } }
