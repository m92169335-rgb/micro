// Lo que comparten los archivos que arman un mundo.
import * as THREE from 'three';

export const RUGE = { luz: 0.5, vent: 0.3 };

export const hex = h => new THREE.Color('#' + h);

export const uv = v => ({ value: v });

export const CABEZA = /* glsl */ `uniform highp sampler2DArray tC,tD; vec3 aplT(vec3 nT, vec3 wT, vec3 a, vec3 b, vec3 c){ return normalize(nT+vec3(0.,a.g-.5,a.r-.5)*2.*wT.x+vec3(b.r-.5,0.,b.g-.5)*2.*wT.y+vec3(c.r-.5,c.g-.5,0.)*2.*wT.z); }
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
