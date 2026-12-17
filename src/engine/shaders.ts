import type { GeneratorId, PostFxId, TransitionType } from '../types/visuals';
import { EFFECTS_CATALOG } from '../data/effectsCatalog';

export const GENERATOR_INDEX: Partial<Record<GeneratorId, number>> = {
  parallelLines: 0,
  moireLines: 1,
  geoTessellation: 2,
  bauhausArcs: 3,
  bricks3d: 4,
  radialBeams: 5,
  polygon: 6,
  glowGrid: 7,
  laserGrid: 8,
  cyberRings: 9,
  mandala: 10,
  lissajous: 11,
  fractalKifs: 12,
  fractalJulia: 13,
  spectrum: 14,
  waveform: 15,
  ripples: 16,
  lightning: 17,
  neonSnake: 18,
  tunnel: 19,
  floresta: 20,
  floresta2: 21,
  koiFish: 22,
  waterBubbles: 23,
  botanicalVine: 24,
  ferrofluid: 25,
  reaction: 26,
  curlFlow: 27,
  dunesMesh: 28,
  beads3d: 29,
  droplet: 30,
  fog: 31,
  caustics: 32,
  bokeh: 33,
  aurora: 34,
  plasma: 35,
  metaballs: 36,
  celestial: 37,
  starfield: 38,
  terrain: 39,
  background: 40,
  audienceCam: 41,
  webcam: 42,
  screenCapture: 43,
  adjustment: 44,
  image: 45,
  video: 46,
  text: 47,
  custom: 48,
  ikasPentagonos: 49,
  ikasDiagonales: 50,
  ikasOndasEmision: 51,
  ikasCintaOnda: 52,
  ikasEcualizador: 53,
  ikasTecladoSintetizador: 54,
  ikasDialSintonizador: 55,
  ikasRejillaMicrofono: 56,
  ikasSurcosVinilo: 57,
  ikasRejillaFrecuencia: 58,
  swHiperespacio: 59,
  swCampoEstrellas: 60,
  swDisparosLaser: 61,
  swImpactoBlaster: 62,
  swRejillaLaser: 63,
  swPanelesPared: 64,
  swPasilloEstelar: 65,
  swFranjasPeligro: 66,
  swModulosTecnicos: 67,
  swEscudoEnergia: 68,
  swBatallaEspacial: 69,
  swReactorCentral: 70,
  swHologramaTactico: 71,
  swTunelHiperespacio: 72,
  swEstructuraHexagonal: 73,
  swTerminalDatos: 74,
  swSaltoHiperespacio: 75,
  swEstrellasWarp: 76,
  swLaserCruzado: 77,
  swTurbolaser: 78,
  swImpactoEnergia: 79,
  swExplosionAnillo: 80,
  swMotoresImpulso: 81,
  swEscudoOndulante: 82,
  swReactorPulso: 83,
  swRayoTractor: 84,
  swDynBatallaEspacial: 85,
  swAsteroides: 86,
  swRadarSweep: 87,
  swHologramaGlitch: 88,
  swPanelesLuz: 89,
  swHangarLuces: 90,
  swReticulaObjetivo: 91,
  swAlarmaEstroboscopica: 92,
  swCanonIonico: 93,
  swTunelWarp: 94,
  object3d: 95,
};

export const POST_FX_INDEX: Record<PostFxId, number> = Object.fromEntries(
  EFFECTS_CATALOG.map((fx) => [fx.id, fx.shaderIndex]),
) as Record<PostFxId, number>;

export const TRANSITION_INDEX: Record<TransitionType, number> = {
  crossfade: 0,
  fadeBlack: 1,
  cut: 2,
  wipeLeft: 3,
  wipeRight: 4,
  wipeUp: 5,
  zoom: 6,
  iris: 7,
  glitch: 8,
  pixelDissolve: 9,
  lumaWipe: 10,
  radialWipe: 11,
};

export const FULLSCREEN_VERTEX_SHADER = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

export const BACKGROUND_FRAGMENT_SHADER = `
precision highp float;
varying vec2 v_uv;
uniform int u_mode;
uniform vec3 u_color1;
uniform vec3 u_color2;

void main() {
  vec3 col = u_color1;
  if (u_mode == 1) {
    col = mix(u_color1, u_color2, v_uv.y);
  } else if (u_mode == 2) {
    float d = length(v_uv - 0.5) * 1.45;
    col = mix(u_color1, u_color2, clamp(d, 0.0, 1.0));
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

export const GENERATOR_FRAGMENT_SHADER = `
precision highp float;
varying vec2 v_uv;

uniform int u_genId;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec4 u_audio; // x=vol, y=bass, z=mid, w=treble
uniform float u_beat;
uniform float u_speed;
uniform float u_scale;
uniform float u_density;
uniform float u_intensity;
uniform float u_distortion;
uniform float u_colorShift;
uniform vec3 u_colorA;
uniform vec3 u_colorB;
uniform vec3 u_colorC;
uniform vec3 u_colorD;
uniform int u_dynamicColor;
uniform vec2 u_offset;
uniform float u_layerScale;
uniform float u_contentScale;
uniform float u_rotation;
uniform vec2 u_boxScale;
uniform vec2 u_skew;
uniform int u_useQuad;
uniform mat3 u_invHomography;
uniform vec3 u_perspective; // x=tiltX, y=tiltY, z=depth
uniform sampler2D u_audioTex;
uniform sampler2D u_mediaTex;
uniform int u_hasMedia;
uniform float u_mediaAspect;
uniform int u_mediaFitMode; // 0 = contain, 1 = cover

// Global Appearance & Rectangular SDF Border Uniforms
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform int uModoColor;
uniform float uAnguloDegradado;
uniform float uMezclaDegradado;
uniform float uIntensidadColor;
uniform bool uBordeActivo;
uniform vec3 uBordeColor;
uniform float uBordeGrosor;
uniform float uBordeBrillo;
uniform float uBordeRadio;
uniform float uBordeSuavizado;
uniform float uBordeOpacidad;
uniform vec4 uBordeRect;

const float PI = 3.14159265359;
const float TAU = 6.28318530718;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = m * p * 2.02;
    a *= 0.5;
  }
  return v;
}

mat2 rot(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

vec3 hueRotate(vec3 c, float shift) {
  float a = shift * TAU;
  float cosA = cos(a), sinA = sin(a);
  vec3 k = vec3(0.57735);
  return c * cosA + cross(k, c) * sinA + k * dot(k, c) * (1.0 - cosA);
}

vec3 paletteColor(float t) {
  float p = fract(t + u_colorShift + (u_dynamicColor == 1 ? u_time * 0.06 : 0.0));
  vec3 col;
  if (p < 0.33) col = mix(u_colorA, u_colorB, p * 3.0);
  else if (p < 0.66) col = mix(u_colorB, u_colorC, (p - 0.33) * 3.0);
  else col = mix(u_colorC, u_colorD, (p - 0.66) * 3.0);
  return u_colorShift > 0.001 ? clamp(hueRotate(col, u_colorShift), 0.0, 1.0) : col;
}

vec2 transformUv(vec2 uv) {
  if (u_useQuad == 1) {
    vec3 h = u_invHomography * vec3(uv, 1.0);
    if (abs(h.z) < 0.0001) return vec2(-10.0);
    vec2 quv = h.xy / h.z;
    quv = (quv - 0.5) / max(0.08, u_contentScale) + 0.5;
    return quv;
  }
  vec2 p = uv - 0.5 - u_offset * 0.5;
  // Perspective warp
  float px = u_perspective.x * 0.012;
  float py = u_perspective.y * 0.012;
  float denom = max(0.35, 1.0 + p.x * px + p.y * py);
  p /= denom;
  p *= rot(-u_rotation);
  p = vec2(p.x - p.y * u_skew.x, p.y - p.x * u_skew.y);
  p /= max(vec2(0.08), u_boxScale * u_layerScale * u_contentScale);
  return p + 0.5;
}

float sdPentagon(vec2 q, float r) {
  float a = atan(q.y, q.x);
  float seg = 2.0 * PI / 5.0;
  float d = cos(seg * 0.5) / cos(mod(a + seg * 0.5, seg) - seg * 0.5);
  return length(q) - r * d;
}

float hexDist(vec2 q) {
  q = abs(q);
  return max(q.x * 0.866025 + q.y * 0.5, q.y);
}

float swOutline(float d, float w) {
  return 1.0 - smoothstep(w, w + 0.006, abs(d));
}

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

/**
 * Aplica el sistema global de color (original, sólido, degradado lineal, radial o tinte)
 * conservando la luminancia, contraste y transparencia alfa de la capa original.
 */
vec3 aplicarColorCapa(vec3 colorOriginal, vec2 uv) {
  if (uModoColor == 0) {
    return clamp(colorOriginal * uIntensidadColor, 0.0, 1.0);
  }
  float luma = dot(colorOriginal, vec3(0.299, 0.587, 0.114));
  float maxC = max(colorOriginal.r, max(colorOriginal.g, colorOriginal.b));
  float energy = mix(luma, maxC, 0.65);
  vec3 target = colorOriginal;

  if (uModoColor == 1) {
    // Sólido: sustituye matiz conservando luminancia y contraste
    target = uColorA * max(energy, 0.0) * 1.15;
  } else if (uModoColor == 2) {
    // Degradado lineal según ángulo y mezcla
    float rad = radians(uAnguloDegradado);
    vec2 dir = vec2(cos(rad), sin(rad));
    float proj = clamp(dot(uv - 0.5, dir) + 0.5, 0.0, 1.0);
    float shifted = clamp(0.5 + (proj - 0.5) / max(0.25, 1.15 - uMezclaDegradado * 0.8), 0.0, 1.0);
    float tGrad = mix(proj, shifted, 0.5 + 0.5 * clamp(uMezclaDegradado, 0.0, 1.0));
    target = mix(uColorA, uColorB, tGrad) * max(energy, 0.0) * 1.15;
  } else if (uModoColor == 3) {
    // Degradado radial con foco orientado por ángulo
    float rad = radians(uAnguloDegradado);
    vec2 focus = vec2(0.5) + vec2(cos(rad), sin(rad)) * (0.18 * clamp(uMezclaDegradado, 0.0, 1.0));
    float dist = clamp(length(uv - focus) * 1.65, 0.0, 1.0);
    target = mix(uColorA, uColorB, smoothstep(0.0, 1.0, dist)) * max(energy, 0.0) * 1.15;
  } else {
    // Tinte de luminancia: preserva núcleos, halos y zonas oscuras
    float gammaExp = mix(1.35, 0.65, clamp(uMezclaDegradado, 0.0, 1.0));
    float tLuma = pow(clamp(luma, 0.0, 1.0), gammaExp);
    target = mix(uColorA, uColorB, tLuma) * max(energy, 0.0) * 1.15;
  }

  return clamp(target * uIntensidadColor, 0.0, 1.0);
}

vec4 aplicarAparienciaYBorde(vec4 fragCol, vec2 uv, vec2 res) {
  if (fragCol.a > 0.0001) {
    fragCol.rgb = aplicarColorCapa(fragCol.rgb, uv);
  }
  if (uBordeActivo && uBordeGrosor > 0.0) {
    vec2 px = uv * res;
    vec2 centerPx = uBordeRect.xy * res;
    vec2 halfPx = max(vec2(2.0), uBordeRect.zw * res);
    float r = min(max(0.0, uBordeRadio), min(halfPx.x, halfPx.y) - 1.0);
    float d = sdBox(px - centerPx, halfPx - vec2(r)) - r;
    float aa = max(0.75, uBordeSuavizado);
    float halfThick = uBordeGrosor * 0.5;
    float core = 1.0 - smoothstep(max(0.0, halfThick - aa * 0.5), halfThick + aa * 0.5, abs(d));
    float outDist = max(0.0, d - halfThick);
    float haloSigma = max(3.0, (8.0 + uBordeGrosor * 1.4) * (0.4 + uBordeBrillo * 1.6));
    float glow = uBordeBrillo > 0.001
      ? exp(-(outDist * outDist) / (2.0 * haloSigma * haloSigma)) * uBordeBrillo * 0.85
      : 0.0;
    float borderAlpha = clamp((core + glow * (1.0 - core)) * clamp(uBordeOpacidad, 0.0, 1.0), 0.0, 1.0);
    vec3 borderRgb = uBordeColor * (1.0 + uBordeBrillo * 0.45 * core);
    float outA = clamp(fragCol.a + borderAlpha * (1.0 - fragCol.a), 0.0, 1.0);
    vec3 outRgb = mix(fragCol.rgb, borderRgb, borderAlpha) + uBordeColor * glow * uBordeOpacidad * 0.35;
    fragCol = vec4(clamp(outRgb, 0.0, 1.0), outA);
  }
  return fragCol;
}

void main() {
  vec2 tuv = transformUv(v_uv);
  if (u_useQuad == 1 && (tuv.x < 0.0 || tuv.x > 1.0 || tuv.y < 0.0 || tuv.y > 1.0)) {
    gl_FragColor = vec4(0.0);
    return;
  }
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = (tuv - 0.5) * 2.0;
  p.x *= aspect;
  p /= max(0.15, u_scale);

  float t = u_time * max(0.05, u_speed);
  float bass = u_audio.y;
  float mid = u_audio.z;
  float treble = u_audio.w;
  float vol = u_audio.x;
  float dens = max(0.2, u_density);
  float dist = u_distortion;
  float inten = max(0.05, u_intensity);

  // Media-backed layers (41..47), 3D Object (95), and Advanced Polygon (6 with mediaTex)
  if ((u_genId >= 41 && u_genId <= 47) || u_genId == 95 || (u_genId == 6 && u_hasMedia == 1)) {
    if (u_genId == 44) {
      // adjustment layer: sample accumulated scene texture (already WebGL Y-up) and apply apariencia/border
      if (u_hasMedia == 1) {
        vec4 src = texture2D(u_mediaTex, clamp(tuv, 0.0, 1.0));
        gl_FragColor = aplicarAparienciaYBorde(src, tuv, u_resolution);
        return;
      }
      gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
      return;
    }
    if (tuv.x < 0.0 || tuv.x > 1.0 || tuv.y < 0.0 || tuv.y > 1.0) {
      gl_FragColor = vec4(0.0);
      return;
    }
    if (u_hasMedia == 1) {
      vec2 muv = vec2(tuv.x, 1.0 - tuv.y);
      // Preserve natural aspect ratio for images, SVGs & videos (0 = contain, 1 = cover)
      if (u_mediaAspect > 0.01 && (u_genId == 45 || u_genId == 46 || u_genId == 41 || u_genId == 42 || u_genId == 43)) {
        float canvasAspect = u_resolution.x / max(u_resolution.y, 1.0);
        float ratio = canvasAspect / u_mediaAspect;
        vec2 centered = muv - 0.5;
        if (u_mediaFitMode == 1) {
          // cover
          if (ratio > 1.0) centered.y /= ratio;
          else centered.x *= ratio;
        } else {
          // contain
          if (ratio > 1.0) centered.x *= ratio;
          else centered.y /= ratio;
        }
        muv = centered + 0.5;
        if (muv.x < 0.0 || muv.x > 1.0 || muv.y < 0.0 || muv.y > 1.0) {
          gl_FragColor = aplicarAparienciaYBorde(vec4(0.0), tuv, u_resolution);
          return;
        }
      }
      vec4 tex = texture2D(u_mediaTex, muv);
      gl_FragColor = aplicarAparienciaYBorde(vec4(tex.rgb * inten, tex.a), tuv, u_resolution);
      return;
    }
    // Standby studio pattern when camera/media not yet connected
    float grid = smoothstep(0.95, 0.99, abs(sin(p.x * 8.0))) + smoothstep(0.95, 0.99, abs(sin(p.y * 8.0)));
    float pulse = 0.25 + 0.15 * sin(t * 2.5);
    vec3 col = paletteColor(0.2 + 0.1 * sin(t)) * (0.14 + grid * 0.22 + pulse * 0.15);
    gl_FragColor = aplicarAparienciaYBorde(vec4(col, 0.45), tuv, u_resolution);
    return;
  }

  vec3 col = vec3(0.0);
  float alpha = 1.0;

  if (u_genId == 0) {
    // parallelLines
    float wave = sin(p.y * (10.0 * dens) + sin(p.x * 3.0 + t) * dist * 4.0 + t * 2.0);
    float band = smoothstep(0.2, 0.95, abs(wave));
    col = paletteColor(p.y * 0.4 + t * 0.08) * (1.0 - band) * inten * (1.0 + bass * 0.6);
    alpha = clamp(1.0 - band * 0.85, 0.0, 1.0);
  } else if (u_genId == 1) {
    // moireLines
    vec2 p1 = rot(t * 0.25) * p;
    vec2 p2 = rot(-t * 0.21 + dist) * (p + vec2(0.18 * sin(t), 0.12 * cos(t)));
    float m = sin(length(p1) * 26.0 * dens) * sin(length(p2) * 26.0 * dens);
    float v = smoothstep(-0.2, 0.85, m);
    col = paletteColor(v * 0.7 + length(p) * 0.2) * v * inten;
    alpha = clamp(v, 0.0, 1.0);
  } else if (u_genId == 2) {
    // geoTessellation
    vec2 g = p * (3.2 * dens);
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5;
    float r = hash21(id);
    f *= rot(floor(r * 4.0) * PI * 0.5 + t * 0.4 * (r - 0.5));
    float d = min(abs(f.x + f.y), abs(f.x - f.y));
    float line = smoothstep(0.12 + bass * 0.08, 0.02, d);
    col = paletteColor(r + t * 0.05) * line * inten;
    alpha = line;
  } else if (u_genId == 3) {
    // bauhausArcs
    vec2 g = p * (2.2 * dens);
    vec2 id = floor(g);
    vec2 f = fract(g);
    float r = hash21(id);
    if (r > 0.5) f.x = 1.0 - f.x;
    float d1 = abs(length(f) - 0.5);
    float d2 = abs(length(f - 1.0) - 0.5);
    float arc = smoothstep(0.18, 0.04, min(d1, d2));
    col = paletteColor(r * 1.3 + sin(t * 0.4 + r * 6.0) * 0.2) * arc * inten;
    alpha = arc;
  } else if (u_genId == 4) {
    // bricks3d
    vec2 g = p * (3.5 * dens);
    g.x += mod(floor(g.y), 2.0) * 0.5 + t * 0.5;
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5;
    float h = 0.5 + 0.5 * sin(id.x * 0.7 + id.y * 1.1 + t * 2.0 + bass * 3.0);
    float box = smoothstep(0.46, 0.36, max(abs(f.x), abs(f.y)));
    float shade = (0.4 + 0.6 * h) * (0.7 + 0.3 * (f.y + 0.5));
    col = paletteColor(h * 0.8) * box * shade * inten;
    alpha = box;
  } else if (u_genId == 5) {
    // radialBeams
    float ang = atan(p.y, p.x);
    float r = length(p);
    float beams = pow(0.5 + 0.5 * sin(ang * floor(8.0 * dens) + t * 1.6 + sin(r * 4.0) * dist * 2.0), 3.0);
    float falloff = smoothstep(1.8, 0.05, r);
    col = paletteColor(ang / TAU + r * 0.2) * beams * falloff * inten * (1.0 + u_beat * 0.6);
    alpha = clamp(beams * falloff, 0.0, 1.0);
  } else if (u_genId == 6) {
    // polygon
    vec2 q = rot(t * 0.35) * p;
    float sides = max(3.0, floor(4.0 + dens * 3.0));
    float a = atan(q.y, q.x) + PI;
    float rSlice = TAU / sides;
    float d = cos(floor(0.5 + a / rSlice) * rSlice - a) * length(q);
    float echo = abs(sin(d * 14.0 - t * 3.0 - bass * 4.0));
    float glow = 0.07 / max(echo, 0.03) * smoothstep(1.5, 0.05, d);
    col = paletteColor(d * 0.6 + t * 0.1) * glow * inten;
    alpha = clamp(glow, 0.0, 1.0);
  } else if (u_genId == 7) {
    // glowGrid
    vec2 g = abs(fract(p * (3.5 * dens) + vec2(0.0, t * 0.5)) - 0.5);
    float line = 0.03 / max(min(g.x, g.y), 0.015);
    float pulse = 0.6 + 0.4 * sin(length(p) * 5.0 - t * 3.0);
    col = paletteColor(length(p) * 0.35) * line * pulse * 0.35 * inten * (1.0 + bass * 0.5);
    alpha = clamp(line * 0.35, 0.0, 1.0);
  } else if (u_genId == 8) {
    // laserGrid
    float horizon = 0.15;
    float y = p.y - horizon;
    if (y < 0.0) {
      float z = 0.5 / max(-y, 0.03);
      float gx = abs(fract(p.x * z * 0.8 * dens) - 0.5);
      float gz = abs(fract(z * 0.6 + t * 1.8) - 0.5);
      float line = (0.025 / max(gx, 0.012) + 0.025 / max(gz, 0.012)) * smoothstep(0.0, 0.35, -y);
      col = paletteColor(z * 0.08) * line * 0.45 * inten;
      alpha = clamp(line * 0.45, 0.0, 1.0);
    } else {
      float sun = smoothstep(0.45, 0.42, length(p - vec2(0.0, 0.42)));
      float stripes = step(0.15, fract(p.y * 16.0 - t * 0.8));
      col = mix(u_colorA, u_colorC, p.y) * sun * stripes * inten;
      alpha = sun * stripes;
    }
  } else if (u_genId == 9) {
    // cyberRings
    float d = length(p);
    float ring = smoothstep(0.04, 0.0, abs(fract(d * 3.0 * dens - t * 0.8) - 0.5) - 0.04 - bass * 0.06);
    float seg = step(0.25, sin(atan(p.y, p.x) * 8.0 + floor(d * 6.0) * 1.7 + t));
    col = paletteColor(d * 0.5) * ring * (0.45 + 0.55 * seg) * inten;
    alpha = ring;
  } else if (u_genId == 10) {
    // mandala
    float r = length(p);
    float a = atan(p.y, p.x);
    float petals = floor(6.0 + dens * 6.0);
    float fold = abs(mod(a, TAU / petals) - PI / petals);
    vec2 q = vec2(cos(fold), sin(fold)) * r;
    float pat = sin(q.x * 16.0 - t * 2.0) * cos(q.y * 16.0 + t * 1.4);
    float glow = smoothstep(0.1, 0.9, abs(pat)) * smoothstep(1.5, 0.05, r);
    col = paletteColor(r * 0.7 + fold) * glow * inten;
    alpha = glow;
  } else if (u_genId == 11) {
    // lissajous
    float glow = 0.0;
    for (int i = 0; i < 24; i++) {
      float fi = float(i) / 24.0 * TAU;
      vec2 pt = vec2(sin(fi * (2.0 + floor(dens)) + t), sin(fi * 3.0 + t * 1.3 + dist * 2.0)) * 0.85;
      glow += 0.008 / max(length(p - pt), 0.015);
    }
    col = paletteColor(glow * 0.25 + t * 0.08) * glow * 0.45 * inten;
    alpha = clamp(glow * 0.45, 0.0, 1.0);
  } else if (u_genId == 12) {
    // fractalKifs
    vec2 q = p;
    float acc = 0.0;
    for (int i = 0; i < 6; i++) {
      q = abs(q) - vec2(0.45 + dist * 0.2, 0.35);
      q *= rot(0.45 + t * 0.22 + bass * 0.3);
      q *= 1.32;
      acc += exp(-length(q) * 2.2);
    }
    col = paletteColor(acc * 0.25) * acc * 0.35 * inten;
    alpha = clamp(acc * 0.4, 0.0, 1.0);
  } else if (u_genId == 13) {
    // fractalJulia
    vec2 z = p * 1.1;
    vec2 c = vec2(0.355 * cos(t * 0.35), 0.355 * sin(t * 0.41)) + vec2(dist * 0.12);
    float iter = 0.0;
    for (int i = 0; i < 32; i++) {
      z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
      if (dot(z, z) > 4.0) break;
      iter += 1.0;
    }
    float v = iter / 32.0;
    col = paletteColor(v * 1.4 + t * 0.05) * smoothstep(0.05, 0.95, v) * inten;
    alpha = smoothstep(0.04, 0.2, v);
  } else if (u_genId == 14) {
    // spectrum (Radial Audio Spectrum matching CamaVisual Scene 01!)
    float r = length(p);
    float ang = atan(p.y, p.x);
    float normAng = (ang + PI) / TAU;
    float segCount = floor(36.0 + dens * 24.0);
    float segIdx = floor(normAng * segCount) / segCount;
    float bin = texture2D(u_audioTex, vec2(fract(segIdx * 2.0), 0.25)).r;
    float synthBin = 0.16 + 0.14 * sin(segIdx * TAU * 4.0 + t * 2.5) + bass * 0.25;
    float amp = max(bin * 0.55, synthBin * 0.45) * (0.7 + vol * 0.9);
    float innerR = 0.38;
    float outerR = innerR + 0.14 + amp * 0.45;
    float radialBar = smoothstep(innerR - 0.012, innerR + 0.008, r) * smoothstep(outerR + 0.015, outerR - 0.008, r);
    float gap = smoothstep(0.08, 0.22, abs(fract(normAng * segCount) - 0.5));
    float bar = radialBar * (1.0 - gap * 0.92);
    float halo = 0.035 / max(abs(r - (innerR + 0.08)), 0.025) * 0.35;
    col = paletteColor(segIdx * 0.8 + r * 0.3) * (bar * 1.35 + halo) * inten;
    alpha = clamp(bar + halo * 0.5, 0.0, 1.0);
  } else if (u_genId == 15) {
    // waveform
    float u = clamp(tuv.x, 0.0, 1.0);
    float sampleVal = texture2D(u_audioTex, vec2(u, 0.75)).r * 2.0 - 1.0;
    float synthWave = sin(p.x * (6.0 * dens) + t * 4.0) * (0.22 + bass * 0.35) + cos(p.x * 15.0 - t * 7.0) * 0.08 * dist;
    float targetY = sampleVal * 0.65 + synthWave;
    float d = abs(p.y - targetY);
    float ribbon = 0.025 / max(d, 0.008);
    col = paletteColor(u + t * 0.1) * ribbon * 0.55 * inten;
    alpha = clamp(ribbon * 0.5, 0.0, 1.0);
  } else if (u_genId == 16) {
    // ripples
    float r = length(p);
    float rip = sin(r * (18.0 * dens) - t * 5.0 - u_beat * 4.0) * exp(-r * 1.2);
    float v = smoothstep(0.1, 0.9, abs(rip));
    col = paletteColor(r * 0.6 + rip * 0.2) * v * inten;
    alpha = v;
  } else if (u_genId == 17) {
    // lightning
    float yOff = (fbm(vec2(p.x * 3.5 * dens + t * 2.5, t * 1.2)) - 0.5) * (0.9 + dist);
    float bolt = 0.02 / max(abs(p.y - yOff), 0.006);
    float yOff2 = (fbm(vec2(p.x * 5.5 - t * 3.0, t * 2.1 + 4.0)) - 0.5) * (0.7 + dist);
    bolt += 0.012 / max(abs(p.y - yOff2), 0.006);
    col = paletteColor(p.x * 0.4 + 0.2) * bolt * 0.55 * inten * (1.0 + treble * 0.8);
    alpha = clamp(bolt * 0.5, 0.0, 1.0);
  } else if (u_genId == 18) {
    // neonSnake
    float glow = 0.0;
    for (int i = 0; i < 20; i++) {
      float k = float(i) * 0.14;
      vec2 sp = vec2(sin(t * 1.4 - k) * 0.85, cos(t * 1.9 - k * 1.3) * 0.58);
      glow += (0.015 * (1.0 - float(i) / 22.0)) / max(length(p - sp), 0.02);
    }
    col = paletteColor(glow * 0.3 + t * 0.15) * glow * 0.7 * inten;
    alpha = clamp(glow * 0.6, 0.0, 1.0);
  } else if (u_genId == 19) {
    // tunnel
    float r = max(length(p), 0.04);
    float a = atan(p.y, p.x);
    float z = 0.65 / r + t * 1.5;
    float rings = smoothstep(0.4, 0.95, sin(z * 6.0 * dens));
    float spokes = smoothstep(0.3, 0.95, sin(a * 8.0 + z * dist));
    float v = (rings * 0.7 + spokes * 0.3) * smoothstep(0.04, 0.5, r);
    col = paletteColor(z * 0.15 + a / TAU) * v * inten;
    alpha = clamp(v, 0.0, 1.0);
  } else if (u_genId >= 20 && u_genId <= 24) {
    // Organic botanical / aquatic family (floresta, floresta2, koiFish, waterBubbles, botanicalVine)
    float seed = float(u_genId - 19);
    vec2 q = p;
    q.x += sin(q.y * 3.0 + t * 0.9 + seed) * (0.15 + dist * 0.3);
    float n = fbm(q * (2.2 * dens) + vec2(t * 0.25, -t * 0.3 * (seed == 4.0 ? 2.0 : 1.0)));
    float pat = u_genId == 23
      ? smoothstep(0.68, 0.88, noise(p * 6.0 * dens - vec2(0.0, t * 1.4)))
      : smoothstep(0.32, 0.78, sin(n * 9.0 + q.y * 4.0 + seed));
    col = paletteColor(n + seed * 0.17) * pat * inten;
    alpha = clamp(pat, 0.0, 1.0);
  } else if (u_genId >= 25 && u_genId <= 33) {
    // Fluid / physics / atmosphere family (ferrofluid, reaction, curlFlow, dunesMesh, beads3d, droplet, fog, caustics, bokeh)
    float seed = float(u_genId - 24);
    vec2 q = p * (1.8 * dens);
    float n1 = fbm(q + vec2(t * 0.35, -t * 0.25));
    float n2 = fbm(q + vec2(n1 * (1.4 + dist * 2.0), t * 0.3 + seed));
    float v = u_genId == 32
      ? pow(1.0 - abs(n1 - n2) * 2.5, 3.0)
      : u_genId == 33
        ? smoothstep(0.72, 0.95, noise(p * 4.5 * dens + vec2(sin(t * 0.3), t * 0.2)))
        : smoothstep(0.25, 0.85, n2);
    col = paletteColor(n2 + n1 * 0.4 + seed * 0.11) * clamp(v, 0.0, 1.4) * inten;
    alpha = clamp(v, 0.0, 1.0);
  } else if (u_genId == 34) {
    // aurora
    float ribbon = sin(p.x * (2.2 * dens) + t * 0.7 + fbm(vec2(p.x * 1.5, t * 0.25)) * 3.0);
    float band = exp(-abs(p.y - ribbon * 0.38) * 4.5);
    float curtain = smoothstep(-0.8, 0.8, p.y) * band;
    col = paletteColor(p.x * 0.25 + p.y * 0.35 + t * 0.05) * curtain * 1.35 * inten;
    alpha = clamp(curtain, 0.0, 1.0);
  } else if (u_genId == 35) {
    // plasma
    float v = sin(p.x * 3.5 * dens + t) + sin(p.y * 3.5 * dens - t * 1.1) + sin((p.x + p.y) * 3.0 + t * 0.7);
    v += sin(length(p) * 5.0 - t * 1.4);
    float norm = 0.5 + 0.5 * sin(v * 0.8);
    col = paletteColor(norm + t * 0.05) * (0.4 + 0.6 * norm) * inten;
    alpha = 0.9;
  } else if (u_genId == 36) {
    // metaballs
    float field = 0.0;
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      vec2 bp = vec2(sin(t * (0.7 + fi * 0.13) + fi * 2.1), cos(t * (0.6 + fi * 0.17) + fi * 1.4)) * 0.62;
      field += (0.055 + bass * 0.03) / max(dot(p - bp, p - bp), 0.01);
    }
    float blob = smoothstep(0.85, 1.25, field);
    col = paletteColor(field * 0.25) * blob * inten;
    alpha = blob;
  } else if (u_genId == 37) {
    // celestial
    float d = length(p);
    float core = smoothstep(0.45, 0.41, d);
    float corona = 0.12 / max(abs(d - 0.44), 0.03) * (0.6 + 0.4 * fbm(p * 4.0 + t * 0.4));
    col = paletteColor(d * 0.7 + 0.15) * (core + corona * 0.55) * inten;
    alpha = clamp(core + corona * 0.45, 0.0, 1.0);
  } else if (u_genId == 38) {
    // starfield (Hyperspace Stars matching Scene 01!)
    vec3 stars = vec3(0.0);
    for (int layer = 0; layer < 3; layer++) {
      float fl = float(layer) + 1.0;
      float z = fract(fl * 0.33 - t * 0.18);
      float sc = mix(12.0, 2.0, z) * dens;
      vec2 gv = fract(p * sc) - 0.5;
      vec2 id = floor(p * sc);
      float rnd = hash21(id + fl * 17.3);
      vec2 off = (vec2(rnd, fract(rnd * 34.1)) - 0.5) * 0.65;
      float d = length(gv - off);
      float star = smoothstep(0.09, 0.01, d) * smoothstep(0.0, 0.25, z) * smoothstep(1.0, 0.7, z);
      stars += paletteColor(rnd) * star * (0.6 + 0.4 * sin(t * 4.0 + rnd * 20.0));
    }
    col = stars * inten;
    alpha = clamp(length(stars), 0.0, 1.0);
  } else if (u_genId == 39) {
    // terrain
    float h = fbm(p * (2.5 * dens) + vec2(0.0, t * 0.5));
    float contour = smoothstep(0.08, 0.015, abs(fract(h * 10.0) - 0.5));
    col = paletteColor(h) * (contour * 0.9 + h * 0.25) * inten;
    alpha = clamp(contour + 0.25, 0.0, 1.0);
  } else if (u_genId >= 49 && u_genId <= 58) {
    // ikasNOVA Red Signal WebGL layers (transparent alpha)
    vec3 rsRed = u_colorShift > 0.001
      ? clamp(hueRotate(vec3(1.0, 0.165, 0.102), u_colorShift), 0.0, 1.0)
      : vec3(1.0, 0.165, 0.102);
    vec3 rsDeep = u_colorShift > 0.001
      ? clamp(hueRotate(vec3(0.659, 0.051, 0.071), u_colorShift), 0.0, 1.0)
      : vec3(0.659, 0.051, 0.071);
    vec2 iuv = (tuv - 0.5) / max(0.15, u_scale) + 0.5;
    vec2 ip = (tuv - 0.5) * vec2(aspect, 1.0) / max(0.15, u_scale);

    if (u_genId == 49) {
      // 01_pentagonos_concentricos
      float a = 0.0;
      for (int i = 0; i < 6; i++) {
        float r = 0.42 - float(i) * (0.06 / max(0.4, dens));
        float d = abs(sdPentagon(ip, r));
        a = max(a, 1.0 - smoothstep(0.0015, 0.006, d));
      }
      col = mix(rsDeep, rsRed, 0.78) * inten;
      alpha = a * 0.95;
    } else if (u_genId == 50) {
      // 02_lineas_diagonales
      float x = (iuv.x + iuv.y * 0.55) * (46.0 * dens);
      float f = abs(fract(x) - 0.5);
      float line = 1.0 - smoothstep(0.015, 0.055, f);
      vec2 q = iuv - 0.5;
      float vignette = smoothstep(0.78, 0.18, length(q));
      col = mix(rsDeep, rsRed, 0.7) * inten;
      alpha = line * vignette * 0.42;
    } else if (u_genId == 51) {
      // 03_ondas_de_emision
      vec2 ep = (iuv - vec2(0.5, 0.14)) * vec2(aspect, 1.0);
      float r = length(ep);
      float rings = abs(sin(r * (84.0 * dens) - t * 0.35));
      float line = 1.0 - smoothstep(0.025, 0.09, rings);
      float mask = step(0.0, ep.y);
      float fade = smoothstep(0.0, 0.08, r) * smoothstep(0.92, 0.3, r);
      col = rsRed * inten;
      alpha = line * mask * fade * 0.75;
    } else if (u_genId == 52) {
      // 04_cinta_de_onda
      float a = 0.0;
      for (int i = 0; i < 3; i++) {
        float fi = float(i);
        float y = 0.5 + (fi - 1.0) * 0.13
          + (0.075 + bass * 0.035) * sin(iuv.x * (14.0 * dens) + t * 0.45 + fi)
          + 0.022 * sin(iuv.x * 53.0 + fi * 1.7);
        float d = abs(iuv.y - y);
        float l = 1.0 - smoothstep(0.0015, 0.0065, d);
        a = max(a, l * (0.95 - fi * 0.22));
      }
      col = rsRed * inten;
      alpha = a;
    } else if (u_genId == 53) {
      // 05_ecualizador
      float n = floor(max(8.0, 48.0 * dens));
      float idx = floor(iuv.x * n);
      float fx = fract(iuv.x * n);
      float bar = step(0.18, fx) * step(fx, 0.82);
      float h = 0.18 + (0.46 + bass * 0.22) * abs(sin(idx * 0.63 + t * 0.3)) * abs(cos(idx * 0.21));
      float fill = step(iuv.y, h) * step(0.06, iuv.y);
      float cap = 1.0 - smoothstep(0.0, 0.012, abs(iuv.y - h));
      col = mix(rsDeep, rsRed, smoothstep(0.05, 0.55, iuv.y)) * inten;
      alpha = (fill * 0.55 + cap * 0.85) * bar;
    } else if (u_genId == 54) {
      // 06_teclado_sintetizador
      float n = floor(max(6.0, 14.0 * dens));
      float fx = fract(iuv.x * n);
      float key = step(0.06, fx) * step(fx, 0.94);
      float white = key * step(0.16, iuv.y) * step(iuv.y, 0.84);
      float blackMask = step(0.52, fract(iuv.x * n + 0.5));
      float black = blackMask * step(0.48, iuv.y) * step(iuv.y, 0.84)
        * step(0.52, fx) * step(fx, 0.86);
      float edges = 1.0 - smoothstep(0.0, 0.012, min(abs(fx - 0.06), abs(fx - 0.94)));
      col = mix(rsRed, rsDeep, black) * inten;
      alpha = white * 0.12 + black * 0.55 + edges * key * 0.6;
    } else if (u_genId == 55) {
      // 07_dial_sintonizador
      float r = length(ip);
      float a = atan(ip.y, ip.x);
      float tick = abs(sin(a * (30.0 * dens)));
      float ticks = (1.0 - smoothstep(0.0, 0.12, tick)) * step(0.30, r) * step(r, 0.42);
      float ring = 1.0 - smoothstep(0.001, 0.006, abs(r - 0.28));
      float needleAngle = radians(-42.0) + sin(t * 0.4) * dist * 0.6;
      vec2 dir = vec2(cos(needleAngle), sin(needleAngle));
      float proj = dot(ip, dir);
      float perp = abs(dot(ip, vec2(-dir.y, dir.x)));
      float needle = step(0.0, proj) * step(proj, 0.31) * (1.0 - smoothstep(0.002, 0.008, perp));
      col = rsRed * inten;
      alpha = ticks * 0.55 + ring * 0.5 + needle * 0.95;
    } else if (u_genId == 56) {
      // 08_rejilla_de_microfono
      vec2 cell = fract(iuv * vec2(28.0, 40.0) * dens) - 0.5;
      float dotMask = 1.0 - smoothstep(0.06, 0.16, length(cell));
      vec2 mp = iuv - 0.5;
      float oval = length(mp * vec2(2.7, 1.3));
      float inside = 1.0 - smoothstep(0.52, 0.55, oval);
      float border = 1.0 - smoothstep(0.0, 0.008, abs(oval - 0.54));
      col = mix(rsDeep, rsRed, dotMask) * inten;
      alpha = dotMask * inside * 0.55 + border * 0.65;
    } else if (u_genId == 57) {
      // 09_surcos_de_vinilo
      float r = length(ip);
      float grooves = abs(sin(r * (210.0 * dens)));
      float line = 1.0 - smoothstep(0.0, 0.16, grooves);
      float mask = step(0.055, r) * step(r, 0.43);
      float edge = 1.0 - smoothstep(0.0, 0.004, abs(r - 0.43));
      col = mix(rsDeep, rsRed, line) * inten;
      alpha = line * mask * 0.42 + edge * 0.7;
    } else {
      // 10_rejilla_de_frecuencia (58)
      float gx = abs(fract(iuv.x * (24.0 * dens)) - 0.5);
      float gy = abs(fract(iuv.y * (14.0 * dens)) - 0.5);
      float grid = (1.0 - smoothstep(0.0, 0.03, gx)) + (1.0 - smoothstep(0.0, 0.03, gy));
      float a = grid * 0.16;
      for (int i = 0; i < 4; i++) {
        float fi = float(i);
        float y = 0.5 + (fi - 1.5) * 0.09
          + (0.035 + bass * 0.02) * sin(iuv.x * 11.0 + t * 0.35 + fi * 1.4)
          + 0.012 * sin(iuv.x * 37.0 + fi);
        float l = 1.0 - smoothstep(0.0015, 0.0055, abs(iuv.y - y));
        a = max(a, l * (0.85 - fi * 0.1));
      }
      col = rsRed * inten;
      alpha = a;
    }
  } else if (u_genId >= 59 && u_genId <= 74) {
    // starwars Space Opera WebGL layers (transparent alpha)
    vec3 swRed = u_colorShift > 0.001
      ? clamp(hueRotate(vec3(1.0, 0.10, 0.045), u_colorShift), 0.0, 1.0)
      : vec3(1.0, 0.10, 0.045);
    vec3 swDeep = u_colorShift > 0.001
      ? clamp(hueRotate(vec3(0.55, 0.025, 0.035), u_colorShift), 0.0, 1.0)
      : vec3(0.55, 0.025, 0.035);
    vec3 swAmber = u_colorShift > 0.001
      ? clamp(hueRotate(vec3(1.0, 0.48, 0.10), u_colorShift), 0.0, 1.0)
      : vec3(1.0, 0.48, 0.10);
    vec3 swWhite = vec3(0.96, 0.94, 0.90);
    vec3 swSteel = vec3(0.28, 0.30, 0.34);
    vec2 suv = (tuv - 0.5) / max(0.15, u_scale) + 0.5;
    vec2 sp = (tuv - 0.5) * vec2(aspect, 1.0) / max(0.15, u_scale);

    if (u_genId == 59) {
      // 01_hiperespacio
      float r = length(sp);
      float a = atan(sp.y, sp.x);
      float rays = abs(sin(a * (52.0 * dens) + sin(r * 8.0) * 0.4));
      float streak = 1.0 - smoothstep(0.02, 0.12, rays);
      float spd = fract(r * 4.0 - t * 1.8);
      float dash = smoothstep(0.0, 0.18, spd) * smoothstep(0.9, 0.35, spd);
      col = mix(swDeep, swWhite, dash * 0.55) * inten;
      alpha = streak * dash * smoothstep(0.04, 0.25, r) * 0.85;
    } else if (u_genId == 60) {
      // 02_campo_de_estrellas
      vec2 ep = suv * vec2(aspect, 1.0) * (70.0 * dens);
      vec2 cell = floor(ep);
      vec2 f = fract(ep) - 0.5;
      float h = hash21(cell);
      float star = (1.0 - smoothstep(0.0, 0.05 + h * 0.08, length(f))) * step(0.76, h);
      float twinkle = 0.55 + 0.45 * sin(t * 0.8 + h * 40.0);
      col = mix(swWhite, swRed, h * 0.3) * inten;
      alpha = star * twinkle * 0.75;
    } else if (u_genId == 61) {
      // 03_disparos_laser
      float a = 0.0;
      for (int i = 0; i < 8; i++) {
        float fi = float(i);
        float off = mod(fi * 0.173, 1.0);
        float lt = fract(t * (0.12 + off * 0.06) + off);
        float x = mix(-0.2, 1.2, lt);
        float y = 0.18 + off * 0.7;
        vec2 d = suv - vec2(x, y);
        float bolt = 1.0 - smoothstep(0.0, 0.008, abs(d.y));
        float head = 1.0 - smoothstep(0.0, 0.06, length(d));
        float tail = smoothstep(-0.18, 0.0, d.x) * smoothstep(0.0, -0.12, d.x);
        a = max(a, bolt * tail * 0.85 + head * 0.9);
      }
      col = mix(swRed, swWhite, 0.35) * inten;
      alpha = a;
    } else if (u_genId == 62) {
      // 04_impacto_blaster
      float r = length(sp);
      float flash = exp(-r * 9.0);
      float ring = 1.0 - smoothstep(0.0, 0.008, abs(r - fract(t * 0.35) * 0.55));
      float rays = pow(abs(sin(atan(sp.y, sp.x) * (24.0 * dens))), 30.0) * exp(-r * 4.0);
      col = mix(swAmber, swWhite, flash) * inten;
      alpha = flash * 0.9 + ring * 0.55 + rays * 0.5;
    } else if (u_genId == 63) {
      // 05_rejilla_laser
      float perspective = 1.0 / max(0.08, suv.y);
      float gx = abs(fract((suv.x - 0.5) * (12.0 * dens) * perspective) - 0.5);
      float gy = abs(fract(perspective * (7.0 * dens) - t * 0.2) - 0.5);
      float grid = (1.0 - smoothstep(0.0, 0.04, gx)) + (1.0 - smoothstep(0.0, 0.04, gy));
      float horizon = smoothstep(0.42, 0.08, suv.y);
      col = swRed * inten;
      alpha = grid * horizon * 0.45;
    } else if (u_genId == 64) {
      // 06_paneles_de_pared
      vec2 wp = suv * vec2(14.0, 8.0) * dens;
      vec2 cell = floor(wp);
      vec2 f = fract(wp);
      float h = hash21(cell);
      float border = 1.0 - smoothstep(0.0, 0.025, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
      float inset = step(0.12, f.x) * step(f.x, 0.88) * step(0.12, f.y) * step(f.y, 0.88);
      float detail = step(0.45, h) * (1.0 - smoothstep(0.0, 0.04, abs(f.y - 0.22)));
      col = mix(swSteel, swRed, h * 0.55) * inten;
      alpha = border * 0.22 + detail * inset * 0.35;
    } else if (u_genId == 65) {
      // 07_pasillo_estelar
      vec2 cp = (suv - vec2(0.5, 0.52)) * vec2(aspect, 1.0);
      float z = 1.0 / max(0.08, abs(cp.y));
      float x = cp.x * z;
      float ribs = abs(fract(z * (9.0 * dens) - t * 0.12) - 0.5);
      float line = 1.0 - smoothstep(0.0, 0.035, ribs);
      float side = smoothstep(0.0, 0.06, abs(x) - 1.0);
      col = mix(swSteel, swRed, 0.35) * inten;
      alpha = line * (0.28 + side * 0.35) * smoothstep(0.0, 0.2, abs(cp.y));
    } else if (u_genId == 66) {
      // 08_franjas_de_peligro
      float stripe = abs(fract((suv.x + suv.y) * (18.0 * dens)) - 0.5);
      float line = 1.0 - smoothstep(0.20, 0.24, stripe);
      float frame = step(0.08, suv.x) * step(suv.x, 0.92) * step(0.15, suv.y) * step(suv.y, 0.85);
      float edge = 1.0 - smoothstep(0.0, 0.007, min(min(abs(suv.x - 0.08), abs(suv.x - 0.92)), min(abs(suv.y - 0.15), abs(suv.y - 0.85))));
      col = mix(swAmber, swRed, line) * inten;
      alpha = line * frame * 0.35 + edge * 0.75;
    } else if (u_genId == 67) {
      // 09_modulos_tecnicos
      vec2 mp = suv * vec2(10.0, 6.0) * dens;
      vec2 cell = floor(mp);
      vec2 f = fract(mp);
      float h = hash21(cell);
      float frame = 1.0 - smoothstep(0.0, 0.03, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
      float bar = step(0.16, f.y) * step(f.y, 0.24) * step(0.18, f.x) * step(f.x, 0.82);
      float vent = step(0.72, f.y) * step(f.y, 0.78) * step(0.2, f.x) * step(f.x, 0.8) * step(0.5, h);
      col = mix(swSteel, swRed, h * 0.4) * inten;
      alpha = frame * 0.2 + bar * 0.35 + vent * 0.3;
    } else if (u_genId == 68) {
      // 10_escudo_de_energia
      float r = length(sp);
      float arcs = abs(sin(atan(sp.y, sp.x) * (12.0 * dens) + r * 30.0));
      float arc = 1.0 - smoothstep(0.0, 0.10, arcs);
      float ring = 1.0 - smoothstep(0.0, 0.008, abs(r - 0.42));
      float flicker = 0.8 + 0.2 * sin(t * 12.0);
      col = mix(swRed, swWhite, arc * 0.4) * inten;
      alpha = (arc * 0.25 + ring * 0.65) * flicker;
    } else if (u_genId == 69) {
      // 11_batalla_espacial
      float a = 0.0;
      for (int i = 0; i < 6; i++) {
        float fi = float(i);
        float y = 0.15 + fi * 0.14;
        float dir = mod(fi, 2.0) * 2.0 - 1.0;
        float x = fract(t * (0.08 + fi * 0.012) + fi * 0.17) * 1.4 - 0.2;
        float d = abs(suv.y - y - (suv.x - x) * 0.22 * dir);
        float laser = 1.0 - smoothstep(0.0, 0.004, d);
        float segment = smoothstep(0.0, 0.12, suv.x) * smoothstep(1.0, 0.88, suv.x);
        a = max(a, laser * segment * 0.7);
      }
      col = swRed * inten;
      alpha = a;
    } else if (u_genId == 70) {
      // 12_reactor_central
      float r = length(sp);
      float core = exp(-r * 10.0);
      float rings = abs(sin(r * (55.0 * dens) - t * 2.0));
      float ringLine = 1.0 - smoothstep(0.0, 0.09, rings);
      float mask = smoothstep(0.02, 0.14, r) * smoothstep(0.5, 0.28, r);
      col = mix(swAmber, swWhite, core) * inten;
      alpha = core + ringLine * mask * 0.55;
    } else if (u_genId == 71) {
      // 13_holograma_tactico
      float gx = abs(fract(suv.x * (28.0 * dens)) - 0.5);
      float gy = abs(fract(suv.y * (18.0 * dens)) - 0.5);
      float grid = (1.0 - smoothstep(0.0, 0.03, gx)) + (1.0 - smoothstep(0.0, 0.03, gy));
      float scan = 0.5 + 0.5 * sin(suv.y * 300.0 - t * 4.0);
      float flicker = 0.88 + 0.12 * sin(t * 17.0);
      col = mix(swRed, swWhite, scan * 0.2) * inten;
      alpha = grid * 0.18 * scan * flicker;
    } else if (u_genId == 72) {
      // 14_tunel_hiperespacio
      float r = length(sp);
      float a = atan(sp.y, sp.x);
      float rings = abs(fract(r * (14.0 * dens) - t * 1.2) - 0.5);
      float ring = 1.0 - smoothstep(0.0, 0.055, rings);
      float spokes = pow(abs(sin(a * 20.0)), 12.0) * smoothstep(0.04, 0.3, r);
      float vignette = smoothstep(0.72, 0.16, r);
      col = mix(swDeep, swWhite, ring * 0.6) * inten;
      alpha = (ring * 0.45 + spokes * 0.45) * vignette;
    } else if (u_genId == 73) {
      // 15_estructura_hexagonal
      vec2 hp = sp * (18.0 * dens);
      vec2 r = vec2(1.0, 1.732);
      vec2 h = r * 0.5;
      vec2 a = mod(hp, r) - h;
      vec2 b = mod(hp - h, r) - h;
      vec2 gv = dot(a, a) < dot(b, b) ? a : b;
      float edge = abs(hexDist(gv) - 0.47);
      float line = 1.0 - smoothstep(0.0, 0.035, edge);
      float h2 = hash21(floor(hp));
      col = mix(swSteel, swRed, h2 * 0.55) * inten;
      alpha = line * 0.35 + step(0.82, h2) * 0.15;
    } else {
      // 16_terminal_de_datos (74)
      float cols = floor(max(6.0, 22.0 * dens));
      float ix = floor(suv.x * cols);
      float fx = fract(suv.x * cols);
      float rows = floor(max(4.0, 12.0 * dens));
      float iy = floor(suv.y * rows);
      float fy = fract(suv.y * rows);
      float h = hash21(vec2(ix, iy));
      float block = step(0.18, fx) * step(fx, 0.78) * step(0.28, fy) * step(fy, 0.68) * step(0.55, h);
      float scan = 0.5 + 0.5 * sin(suv.y * 260.0 + t * 3.0);
      float a = block * 0.55 + (1.0 - smoothstep(0.0, 0.006, abs(fract(suv.y * 30.0) - 0.5))) * 0.08;
      col = mix(swRed, swWhite, block * 0.3) * inten;
      alpha = a * scan;
    }
  } else if (u_genId >= 75 && u_genId <= 94) {
    // starwars Dynamic Space Opera WebGL layers (transparent alpha)
    vec3 swRed = u_colorShift > 0.001
      ? clamp(hueRotate(vec3(1.0, 0.08, 0.035), u_colorShift), 0.0, 1.0)
      : vec3(1.0, 0.08, 0.035);
    vec3 swDeep = u_colorShift > 0.001
      ? clamp(hueRotate(vec3(0.55, 0.02, 0.03), u_colorShift), 0.0, 1.0)
      : vec3(0.55, 0.02, 0.03);
    vec3 swAmber = u_colorShift > 0.001
      ? clamp(hueRotate(vec3(1.0, 0.48, 0.08), u_colorShift), 0.0, 1.0)
      : vec3(1.0, 0.48, 0.08);
    vec3 swWhite = vec3(0.97, 0.95, 0.91);
    vec3 swSteel = vec3(0.28, 0.31, 0.36);
    vec3 swBlue = u_colorShift > 0.001
      ? clamp(hueRotate(vec3(0.10, 0.45, 1.0), u_colorShift), 0.0, 1.0)
      : vec3(0.10, 0.45, 1.0);
    vec2 suv = (tuv - 0.5) / max(0.15, u_scale) + 0.5;
    vec2 sp = (tuv - 0.5) * vec2(aspect, 1.0) / max(0.15, u_scale);

    if (u_genId == 75) {
      // 01_salto_hiperespacio
      float r = length(sp);
      float a = atan(sp.y, sp.x);
      float rays = abs(sin(a * (64.0 * dens) + sin(r * 6.0) * 0.3));
      float streak = 1.0 - smoothstep(0.02, 0.12, rays);
      float spd = fract(r * 5.0 - t * 3.5);
      float dash = smoothstep(0.0, 0.15, spd) * smoothstep(0.85, 0.25, spd);
      float core = exp(-r * 14.0) * (0.7 + 0.3 * sin(t * 5.0));
      col = mix(swRed, swWhite, dash * 0.5 + core) * inten;
      alpha = streak * dash * smoothstep(0.02, 0.2, r) * 0.9 + core;
    } else if (u_genId == 76) {
      // 02_estrellas_warp
      float r = length(sp);
      float a = atan(sp.y, sp.x);
      float lanes = floor(a * (90.0 * dens) / PI);
      float h = hash21(vec2(lanes, 2.0));
      float wt = fract(r * (2.0 + h * 3.0) - t * (1.0 + h));
      float star = smoothstep(0.0, 0.03, wt) * smoothstep(0.12, 0.02, wt);
      col = mix(swWhite, swRed, h * 0.25) * inten;
      alpha = star * smoothstep(0.0, 0.08, r) * 0.9;
    } else if (u_genId == 77) {
      // 03_laser_cruzado
      float a = 0.0;
      for (int i = 0; i < 10; i++) {
        float fi = float(i);
        float y = 0.10 + fract(fi * 0.173) * 0.8;
        float dir = mod(fi, 2.0) * 2.0 - 1.0;
        float x = fract(t * (0.10 + fi * 0.012) + fi * 0.137) * 1.5 - 0.25;
        float d = abs(suv.y - y - (suv.x - x) * 0.18 * dir);
        float beam = 1.0 - smoothstep(0.0, 0.005, d);
        float body = smoothstep(0.0, 0.10, suv.x) * smoothstep(1.0, 0.90, suv.x);
        a = max(a, beam * body * 0.75);
      }
      col = mix(swRed, swWhite, 0.25) * inten;
      alpha = a;
    } else if (u_genId == 78) {
      // 04_turbolaser
      float a = 0.0;
      for (int i = 0; i < 5; i++) {
        float fi = float(i);
        float x = 0.16 + fi * 0.17;
        float lt = fract(t * (0.35 + fi * 0.05) + fi * 0.2);
        float y = mix(1.1, -0.1, lt);
        vec2 d = suv - vec2(x, y);
        float core = 1.0 - smoothstep(0.0, 0.012, abs(d.x));
        float tail = smoothstep(0.0, 0.14, d.y) * smoothstep(0.03, 0.0, d.y);
        a = max(a, core * tail * 0.85);
      }
      col = mix(swRed, swWhite, 0.35) * inten;
      alpha = a;
    } else if (u_genId == 79) {
      // 05_impacto_energia
      float cycle = fract(t * 0.55);
      vec2 c = vec2(sin(t * 0.7) * 0.22, cos(t * 0.5) * 0.16);
      vec2 q = sp - c;
      float r = length(q);
      float core = exp(-r * 14.0) * (1.0 - cycle);
      float ring = 1.0 - smoothstep(0.0, 0.012, abs(r - cycle * 0.55));
      float rays = pow(abs(sin(atan(q.y, q.x) * (18.0 * dens) + t * 3.0)), 24.0) * exp(-r * 6.0);
      col = mix(swAmber, swWhite, core) * inten;
      alpha = core + ring * (1.0 - cycle) * 0.7 + rays * (1.0 - cycle) * 0.5;
    } else if (u_genId == 80) {
      // 06_explosion_anillo
      float r = length(sp);
      float et = fract(t * 0.45);
      float ring = 1.0 - smoothstep(0.0, 0.018, abs(r - et * 0.65));
      float secondary = 1.0 - smoothstep(0.0, 0.010, abs(r - et * 0.42));
      float debris = pow(abs(sin(atan(sp.y, sp.x) * (28.0 * dens) + r * 40.0)), 18.0) * smoothstep(0.08, 0.4, r) * (1.0 - et);
      float core = exp(-r * 12.0) * (1.0 - et);
      col = mix(swRed, swWhite, core + debris * 0.3) * inten;
      alpha = ring * (1.0 - et) * 0.8 + secondary * 0.4 + debris * 0.55 + core;
    } else if (u_genId == 81) {
      // 07_motores_impulso
      vec2 mp = (suv - vec2(0.5, 0.1)) * vec2(aspect, 1.0);
      float a = 0.0;
      for (int i = 0; i < 7; i++) {
        float fi = float(i);
        float x = (fi - 3.0) * 0.055;
        float flicker = 0.55 + 0.45 * sin(t * 18.0 + fi * 3.0);
        float jet = exp(-abs(mp.x - x) * 60.0) * smoothstep(0.0, 0.08, mp.y) * smoothstep(0.55 + flicker * 0.15, 0.05, mp.y);
        a = max(a, jet * flicker);
      }
      col = mix(swRed, swWhite, 0.35) * inten;
      alpha = a * 0.8;
    } else if (u_genId == 82) {
      // 08_escudo_ondulante
      float r = length(sp);
      float a = atan(sp.y, sp.x);
      float ripple = sin(r * (60.0 * dens) - t * 7.0 + sin(a * 12.0) * 2.0) * 0.5 + 0.5;
      float shell = smoothstep(0.0, 0.06, 0.44 - r) * smoothstep(0.0, 0.03, r - 0.28);
      float line = 1.0 - smoothstep(0.0, 0.10, ripple);
      float edge = 1.0 - smoothstep(0.0, 0.008, abs(r - 0.46));
      col = mix(swRed, swWhite, line * 0.3) * inten;
      alpha = line * shell * 0.45 + edge * 0.7;
    } else if (u_genId == 83) {
      // 09_reactor_pulso
      float r = length(sp);
      float rt = fract(t * 0.8);
      float core = exp(-r * 11.0) * (0.7 + 0.3 * sin(t * 5.0));
      float rings = abs(sin(r * (55.0 * dens) - t * 5.0));
      float ringLine = 1.0 - smoothstep(0.0, 0.08, rings);
      float mask = smoothstep(0.02, 0.15, r) * smoothstep(0.52, 0.28, r);
      float pulse = 1.0 - smoothstep(0.0, 0.02, abs(r - rt * 0.55));
      col = mix(swAmber, swWhite, core) * inten;
      alpha = core + ringLine * mask * 0.55 + pulse * (1.0 - rt) * 0.35;
    } else if (u_genId == 84) {
      // 10_rayo_tractor
      vec2 tp = (suv - vec2(0.5, 0.0)) * vec2(aspect, 1.0);
      float cone = smoothstep(0.02, 0.08, tp.y) * smoothstep(0.55, 0.12, abs(tp.x) / max(0.10, tp.y * 0.5));
      float scan = 0.5 + 0.5 * sin(tp.y * (90.0 * dens) - t * 8.0);
      float bands = smoothstep(0.2, 0.8, scan);
      float edge = smoothstep(0.0, 0.01, abs(abs(tp.x) - tp.y * 0.5));
      col = mix(swBlue, swWhite, bands * 0.5) * inten;
      alpha = cone * bands * 0.38 + edge * cone * 0.5;
    } else if (u_genId == 85) {
      // 11_batalla_espacial (dinámica)
      float a = 0.0;
      for (int i = 0; i < 8; i++) {
        float fi = float(i);
        float y = 0.08 + fract(fi * 0.13) * 0.84;
        float dir = mod(fi, 2.0) * 2.0 - 1.0;
        float x = fract(t * (0.08 + fi * 0.015) + fi * 0.21) * 1.6 - 0.3;
        float d = abs(suv.y - y - (suv.x - x) * 0.16 * dir);
        float beam = 1.0 - smoothstep(0.0, 0.004, d);
        a = max(a, beam * 0.65);
      }
      for (int j = 0; j < 4; j++) {
        float fj = float(j);
        vec2 c = vec2(0.15 + fj * 0.23, 0.2 + 0.18 * sin(t * 0.5 + fj * 2.0));
        float r = length(suv - c);
        a = max(a, exp(-r * 20.0) * (0.5 + 0.5 * sin(t * 6.0 + fj)));
      }
      col = swRed * inten;
      alpha = a;
    } else if (u_genId == 86) {
      // 12_asteroides
      vec2 ap = suv * vec2(9.0, 6.0) * dens;
      ap.x += t * 0.08;
      vec2 cell = floor(ap);
      vec2 f = fract(ap) - 0.5;
      float h = hash21(cell);
      float size = 0.10 + h * 0.14;
      float d = length(f * (1.0 + 0.25 * sin(atan(f.y, f.x) * 5.0 + h * 10.0)));
      float rock = 1.0 - smoothstep(size - 0.02, size, d);
      float edge = swOutline(d - size, 0.008);
      col = mix(swSteel, swRed, edge * 0.35) * inten;
      alpha = (rock * 0.22 + edge * 0.55) * step(0.55, h);
    } else if (u_genId == 87) {
      // 13_radar_sweep
      float r = length(sp);
      float a = atan(sp.y, sp.x);
      float sweep = fract((a + PI) / (2.0 * PI) - t * 0.25);
      float beam = smoothstep(0.96, 1.0, sweep) * smoothstep(0.45, 0.0, r);
      float rings = 0.0;
      for (int i = 1; i <= 4; i++) {
        rings += swOutline(r - float(i) * 0.10, 0.0015) * 0.28;
      }
      float crossLine = swOutline(sp.x, 0.0015) + swOutline(sp.y, 0.0015);
      float blip = exp(-length(sp - vec2(0.14, -0.08)) * 30.0) * (0.5 + 0.5 * sin(t * 5.0));
      col = mix(swRed, swWhite, beam + blip) * inten;
      alpha = beam * 0.55 + rings + crossLine * 0.18 + blip;
    } else if (u_genId == 88) {
      // 14_holograma_glitch
      vec2 gp = suv;
      float glitch = step(0.93, hash21(vec2(floor(t * 8.0), floor(gp.y * 20.0))));
      gp.x += glitch * 0.012;
      float gx = abs(fract(gp.x * (30.0 * dens)) - 0.5);
      float gy = abs(fract(gp.y * (18.0 * dens)) - 0.5);
      float grid = (1.0 - smoothstep(0.0, 0.025, gx)) + (1.0 - smoothstep(0.0, 0.025, gy));
      float scan = 0.5 + 0.5 * sin(gp.y * 280.0 - t * 6.0);
      float flicker = 0.8 + 0.2 * sin(t * 23.0);
      col = mix(swRed, swWhite, glitch) * inten;
      alpha = grid * 0.16 * scan * flicker + glitch * 0.045;
    } else if (u_genId == 89) {
      // 15_paneles_luz
      vec2 pp = suv * vec2(14.0, 8.0) * dens;
      vec2 cell = floor(pp);
      vec2 f = fract(pp);
      float h = hash21(cell);
      float border = 1.0 - smoothstep(0.0, 0.025, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
      float glint = exp(-pow((suv.x - fract(t * 0.15)) * 18.0, 2.0)) * border;
      col = mix(swSteel, swRed, h * 0.5) * inten;
      alpha = border * 0.18 + glint * (0.4 + h * 0.4);
    } else if (u_genId == 90) {
      // 16_hangar_luces
      float a = 0.0;
      for (int i = 0; i < 10; i++) {
        float fi = float(i);
        float x = 0.08 + fi * 0.09;
        float phase = fract(t * 0.8 - fi * 0.08);
        float light = smoothstep(0.0, 0.04, phase) * smoothstep(0.25, 0.05, phase);
        vec2 d = vec2(suv.x - x, suv.y - 0.18);
        a = max(a, (1.0 - smoothstep(0.0, 0.015, length(d))) * light);
      }
      float rail = 1.0 - smoothstep(0.0, 0.008, abs(suv.y - 0.18));
      a += rail * 0.25;
      col = mix(swRed, swWhite, a * 0.5) * inten;
      alpha = a;
    } else if (u_genId == 91) {
      // 17_reticula_objetivo
      float r = length(sp);
      float a = atan(sp.y, sp.x);
      float ring = swOutline(r - 0.20, 0.0022) + swOutline(r - 0.27, 0.0015) * 0.6;
      float ticks = pow(abs(sin(a * (24.0 * dens) + t * 0.8)), 60.0) * step(0.20, r) * step(r, 0.26);
      float crossLine = (1.0 - smoothstep(0.0, 0.002, abs(sp.x))) * step(r, 0.33) + (1.0 - smoothstep(0.0, 0.002, abs(sp.y))) * step(r, 0.33);
      float lock = step(0.92, fract(t * 1.2)) * swOutline(r - 0.14, 0.002);
      col = mix(swRed, swWhite, lock) * inten;
      alpha = clamp(ring + ticks * 0.7 + crossLine * 0.35 + lock, 0.0, 1.0) * 0.9;
    } else if (u_genId == 92) {
      // 18_alarma_estroboscopica
      float pulse = pow(abs(sin(t * 5.0)), 6.0);
      float stripe = abs(fract((suv.x + suv.y) * (16.0 * dens)) - 0.5);
      float line = 1.0 - smoothstep(0.16, 0.24, stripe);
      float vignette = smoothstep(0.85, 0.15, length(suv - 0.5));
      col = mix(swRed, swAmber, pulse) * inten;
      alpha = line * vignette * 0.18 + pulse * vignette * 0.22;
    } else if (u_genId == 93) {
      // 19_canon_ionico
      float r = length(sp);
      float a = atan(sp.y, sp.x);
      float it = fract(t * 0.7);
      float ring1 = 1.0 - smoothstep(0.0, 0.012, abs(r - it * 0.62));
      float ring2 = 1.0 - smoothstep(0.0, 0.008, abs(r - fract(it + 0.35) * 0.62));
      float arcs = pow(abs(sin(a * (16.0 * dens) + r * 30.0 + t * 4.0)), 26.0) * smoothstep(0.05, 0.3, r);
      float core = exp(-r * 15.0) * (0.6 + 0.4 * sin(t * 9.0));
      col = mix(swBlue, swWhite, core + arcs * 0.4) * inten;
      alpha = ring1 * (1.0 - it) * 0.75 + ring2 * 0.35 + arcs * 0.5 + core;
    } else {
      // 20_tunel_warp (94)
      float r = length(sp);
      float a = atan(sp.y, sp.x);
      float rings = abs(fract(r * (18.0 * dens) - t * 2.2) - 0.5);
      float ring = 1.0 - smoothstep(0.0, 0.06, rings);
      float spokes = pow(abs(sin(a * (24.0 * dens) + t * 0.5)), 14.0) * smoothstep(0.03, 0.3, r);
      float spd = smoothstep(0.0, 0.05, r) * smoothstep(0.85, 0.2, r);
      col = mix(swDeep, swWhite, ring * 0.65) * inten;
      alpha = (ring * 0.5 + spokes * 0.45) * spd;
    }
  } else {
    // 40: background gradient layer
    col = mix(u_colorA, u_colorB, clamp(tuv.y + sin(t * 0.3) * 0.15, 0.0, 1.0)) * inten;
    alpha = 1.0;
  }

  gl_FragColor = aplicarAparienciaYBorde(vec4(col, clamp(alpha, 0.0, 1.0)), tuv, u_resolution);
}
`;

export function buildPackFragmentShader(rawSource: string, premultiplied = false): string {
  // Strip any leading precision blocks so our precision header stays at the very top (GLSL ES 1.00 requirement)
  let body = rawSource
    .replace(/#ifdef\s+GL_FRAGMENT_PRECISION_HIGH[\s\S]*?#endif/g, '')
    .replace(/precision\s+(highp|mediump|lowp)\s+float\s*;/g, '')
    .replace(/\bgl_FragCoord\.xy\b/g, '_pk_fragCoord')
    .replace(/\bgl_FragCoord\.x\b/g, '_pk_fragCoord.x')
    .replace(/\bgl_FragCoord\.y\b/g, '_pk_fragCoord.y')
    .replace(/void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/, 'void _pk_main() {');

  const isPremul = premultiplied || /vec4\([^)]*\*[^,)]*a(?:lpha)?\s*,/.test(rawSource);
  const unpremultiply = isPremul
    ? `
  if (gl_FragColor.a > 0.001) {
    gl_FragColor.rgb = clamp(gl_FragColor.rgb / gl_FragColor.a, 0.0, 1.0);
  }`
    : '';

  return `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_uv;
uniform vec2 _pk_res;
uniform vec2 _pk_offset;
uniform float _pk_layerScale;
uniform float _pk_contentScale;
uniform float _pk_rotation;
uniform vec2 _pk_boxScale;
uniform vec2 _pk_skew;
uniform int _pk_useQuad;
uniform mat3 _pk_invHomography;
uniform vec3 _pk_perspective;
uniform float _pk_intensity;
uniform float _pk_colorShift;
uniform int _pk_dynamicColor;
uniform float _pk_rawTime;
vec2 _pk_fragCoord;

// Global Appearance & Rectangular SDF Border Uniforms
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform int uModoColor;
uniform float uAnguloDegradado;
uniform float uMezclaDegradado;
uniform float uIntensidadColor;
uniform bool uBordeActivo;
uniform vec3 uBordeColor;
uniform float uBordeGrosor;
uniform float uBordeBrillo;
uniform float uBordeRadio;
uniform float uBordeSuavizado;
uniform float uBordeOpacidad;
uniform vec4 uBordeRect;

mat2 _pk_rot(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float _pk_sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

vec3 _pk_hueRotate(vec3 c, float shift) {
  float a = shift * 6.28318530718;
  float cosA = cos(a), sinA = sin(a);
  vec3 k = vec3(0.57735);
  return c * cosA + cross(k, c) * sinA + k * dot(k, c) * (1.0 - cosA);
}

vec3 aplicarColorCapa(vec3 colorOriginal, vec2 uv) {
  float dynShift = _pk_colorShift + (_pk_dynamicColor == 1 ? fract(_pk_rawTime * 0.06) : 0.0);
  if (uModoColor == 0) {
    vec3 outOrig = dynShift > 0.001 ? clamp(_pk_hueRotate(colorOriginal, dynShift), 0.0, 1.0) : colorOriginal;
    return clamp(outOrig * uIntensidadColor, 0.0, 1.0);
  }
  float luma = dot(colorOriginal, vec3(0.299, 0.587, 0.114));
  float maxC = max(colorOriginal.r, max(colorOriginal.g, colorOriginal.b));
  float energy = mix(luma, maxC, 0.65);
  vec3 cA = dynShift > 0.001 ? clamp(_pk_hueRotate(uColorA, dynShift), 0.0, 1.0) : uColorA;
  vec3 cB = dynShift > 0.001 ? clamp(_pk_hueRotate(uColorB, dynShift), 0.0, 1.0) : uColorB;
  vec3 target = colorOriginal;
  if (uModoColor == 1) {
    target = cA * max(energy, 0.0) * 1.15;
  } else if (uModoColor == 2) {
    float rad = radians(uAnguloDegradado);
    vec2 dir = vec2(cos(rad), sin(rad));
    float proj = clamp(dot(uv - 0.5, dir) + 0.5, 0.0, 1.0);
    float shifted = clamp(0.5 + (proj - 0.5) / max(0.25, 1.15 - uMezclaDegradado * 0.8), 0.0, 1.0);
    float tGrad = mix(proj, shifted, 0.5 + 0.5 * clamp(uMezclaDegradado, 0.0, 1.0));
    target = mix(cA, cB, tGrad) * max(energy, 0.0) * 1.15;
  } else if (uModoColor == 3) {
    float rad = radians(uAnguloDegradado);
    vec2 focus = vec2(0.5) + vec2(cos(rad), sin(rad)) * (0.18 * clamp(uMezclaDegradado, 0.0, 1.0));
    float dist = clamp(length(uv - focus) * 1.65, 0.0, 1.0);
    target = mix(cA, cB, smoothstep(0.0, 1.0, dist)) * max(energy, 0.0) * 1.15;
  } else {
    float gammaExp = mix(1.35, 0.65, clamp(uMezclaDegradado, 0.0, 1.0));
    float tLuma = pow(clamp(luma, 0.0, 1.0), gammaExp);
    target = mix(cA, cB, tLuma) * max(energy, 0.0) * 1.15;
  }
  return clamp(target * uIntensidadColor, 0.0, 1.0);
}

vec4 _pk_aplicarAparienciaYBorde(vec4 fragCol, vec2 uv, vec2 res) {
  if (fragCol.a > 0.0001) {
    fragCol.rgb = aplicarColorCapa(fragCol.rgb, uv);
  }
  if (uBordeActivo && uBordeGrosor > 0.0) {
    vec2 px = uv * res;
    vec2 centerPx = uBordeRect.xy * res;
    vec2 halfPx = max(vec2(2.0), uBordeRect.zw * res);
    float r = min(max(0.0, uBordeRadio), min(halfPx.x, halfPx.y) - 1.0);
    float d = _pk_sdBox(px - centerPx, halfPx - vec2(r)) - r;
    float aa = max(0.75, uBordeSuavizado);
    float halfThick = uBordeGrosor * 0.5;
    float core = 1.0 - smoothstep(max(0.0, halfThick - aa * 0.5), halfThick + aa * 0.5, abs(d));
    float outDist = max(0.0, d - halfThick);
    float haloSigma = max(3.0, (8.0 + uBordeGrosor * 1.4) * (0.4 + uBordeBrillo * 1.6));
    float glow = uBordeBrillo > 0.001
      ? exp(-(outDist * outDist) / (2.0 * haloSigma * haloSigma)) * uBordeBrillo * 0.85
      : 0.0;
    float borderAlpha = clamp((core + glow * (1.0 - core)) * clamp(uBordeOpacidad, 0.0, 1.0), 0.0, 1.0);
    vec3 borderRgb = uBordeColor * (1.0 + uBordeBrillo * 0.45 * core);
    float outA = clamp(fragCol.a + borderAlpha * (1.0 - fragCol.a), 0.0, 1.0);
    vec3 outRgb = mix(fragCol.rgb, borderRgb, borderAlpha) + uBordeColor * glow * uBordeOpacidad * 0.35;
    fragCol = vec4(clamp(outRgb, 0.0, 1.0), outA);
  }
  return fragCol;
}

vec2 _pk_transformUv(vec2 uv) {
  if (_pk_useQuad == 1) {
    vec3 h = _pk_invHomography * vec3(uv, 1.0);
    if (abs(h.z) < 0.0001) return vec2(-10.0);
    vec2 quv = h.xy / h.z;
    quv = (quv - 0.5) / max(0.08, _pk_contentScale) + 0.5;
    return quv;
  }
  vec2 p = uv - 0.5 - _pk_offset * 0.5;
  float px = _pk_perspective.x * 0.012;
  float py = _pk_perspective.y * 0.012;
  float denom = max(0.35, 1.0 + p.x * px + p.y * py);
  p /= denom;
  p *= _pk_rot(-_pk_rotation);
  p = vec2(p.x - p.y * _pk_skew.x, p.y - p.x * _pk_skew.y);
  p /= max(vec2(0.08), _pk_boxScale * _pk_layerScale * _pk_contentScale);
  return p + 0.5;
}

${body}

void main() {
  vec2 tuv = _pk_transformUv(v_uv);
  if (_pk_useQuad == 1 && (tuv.x < 0.0 || tuv.x > 1.0 || tuv.y < 0.0 || tuv.y > 1.0)) {
    gl_FragColor = vec4(0.0);
    return;
  }
  _pk_fragCoord = tuv * _pk_res;
  _pk_main();${unpremultiply}
  vec4 baseCol = vec4(clamp(gl_FragColor.rgb * _pk_intensity, 0.0, 1.0), clamp(gl_FragColor.a, 0.0, 1.0));
  gl_FragColor = _pk_aplicarAparienciaYBorde(baseCol, tuv, _pk_res);
}
`;
}

export function buildCustomGlslFragmentShader(customBody: string): string {
  return `
precision highp float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec4 u_audio;
uniform float u_beat;
uniform float u_speed;
uniform float u_scale;
uniform float u_density;
uniform float u_intensity;
uniform float u_distortion;
uniform vec3 u_colorA;
uniform vec3 u_colorB;
uniform vec3 u_colorC;

// Global Appearance & Rectangular SDF Border Uniforms
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform int uModoColor;
uniform float uAnguloDegradado;
uniform float uMezclaDegradado;
uniform float uIntensidadColor;
uniform bool uBordeActivo;
uniform vec3 uBordeColor;
uniform float uBordeGrosor;
uniform float uBordeBrillo;
uniform float uBordeRadio;
uniform float uBordeSuavizado;
uniform float uBordeOpacidad;
uniform vec4 uBordeRect;

float _cu_sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

vec3 aplicarColorCapa(vec3 colorOriginal, vec2 uv) {
  if (uModoColor == 0) {
    return clamp(colorOriginal * uIntensidadColor, 0.0, 1.0);
  }
  float luma = dot(colorOriginal, vec3(0.299, 0.587, 0.114));
  float maxC = max(colorOriginal.r, max(colorOriginal.g, colorOriginal.b));
  float energy = mix(luma, maxC, 0.65);
  vec3 target = colorOriginal;
  if (uModoColor == 1) {
    target = uColorA * max(energy, 0.0) * 1.15;
  } else if (uModoColor == 2) {
    float rad = radians(uAnguloDegradado);
    vec2 dir = vec2(cos(rad), sin(rad));
    float proj = clamp(dot(uv - 0.5, dir) + 0.5, 0.0, 1.0);
    float shifted = clamp(0.5 + (proj - 0.5) / max(0.25, 1.15 - uMezclaDegradado * 0.8), 0.0, 1.0);
    float tGrad = mix(proj, shifted, 0.5 + 0.5 * clamp(uMezclaDegradado, 0.0, 1.0));
    target = mix(uColorA, uColorB, tGrad) * max(energy, 0.0) * 1.15;
  } else if (uModoColor == 3) {
    float rad = radians(uAnguloDegradado);
    vec2 focus = vec2(0.5) + vec2(cos(rad), sin(rad)) * (0.18 * clamp(uMezclaDegradado, 0.0, 1.0));
    float dist = clamp(length(uv - focus) * 1.65, 0.0, 1.0);
    target = mix(uColorA, uColorB, smoothstep(0.0, 1.0, dist)) * max(energy, 0.0) * 1.15;
  } else {
    float gammaExp = mix(1.35, 0.65, clamp(uMezclaDegradado, 0.0, 1.0));
    float tLuma = pow(clamp(luma, 0.0, 1.0), gammaExp);
    target = mix(uColorA, uColorB, tLuma) * max(energy, 0.0) * 1.15;
  }
  return clamp(target * uIntensidadColor, 0.0, 1.0);
}

vec4 _cu_aplicarAparienciaYBorde(vec4 fragCol, vec2 uv, vec2 res) {
  if (fragCol.a > 0.0001) {
    fragCol.rgb = aplicarColorCapa(fragCol.rgb, uv);
  }
  if (uBordeActivo && uBordeGrosor > 0.0) {
    vec2 px = uv * res;
    vec2 centerPx = uBordeRect.xy * res;
    vec2 halfPx = max(vec2(2.0), uBordeRect.zw * res);
    float r = min(max(0.0, uBordeRadio), min(halfPx.x, halfPx.y) - 1.0);
    float d = _cu_sdBox(px - centerPx, halfPx - vec2(r)) - r;
    float aa = max(0.75, uBordeSuavizado);
    float halfThick = uBordeGrosor * 0.5;
    float core = 1.0 - smoothstep(max(0.0, halfThick - aa * 0.5), halfThick + aa * 0.5, abs(d));
    float outDist = max(0.0, d - halfThick);
    float haloSigma = max(3.0, (8.0 + uBordeGrosor * 1.4) * (0.4 + uBordeBrillo * 1.6));
    float glow = uBordeBrillo > 0.001
      ? exp(-(outDist * outDist) / (2.0 * haloSigma * haloSigma)) * uBordeBrillo * 0.85
      : 0.0;
    float borderAlpha = clamp((core + glow * (1.0 - core)) * clamp(uBordeOpacidad, 0.0, 1.0), 0.0, 1.0);
    vec3 borderRgb = uBordeColor * (1.0 + uBordeBrillo * 0.45 * core);
    float outA = clamp(fragCol.a + borderAlpha * (1.0 - fragCol.a), 0.0, 1.0);
    vec3 outRgb = mix(fragCol.rgb, borderRgb, borderAlpha) + uBordeColor * glow * uBordeOpacidad * 0.35;
    fragCol = vec4(clamp(outRgb, 0.0, 1.0), outA);
  }
  return fragCol;
}

${customBody}

void main() {
  vec4 baseCol = renderCustom(v_uv, u_time * max(0.05, u_speed));
  gl_FragColor = _cu_aplicarAparienciaYBorde(baseCol, v_uv, u_resolution);
}
`;
}

export const POST_FX_FRAGMENT_SHADER = `
precision highp float;
varying vec2 v_uv;

uniform sampler2D u_tex;
uniform sampler2D u_feedbackTex;
uniform int u_fxId;
uniform float u_amount;
uniform float u_paramA;
uniform float u_paramB;
uniform float u_time;
uniform vec2 u_resolution;

const float PI = 3.14159265359;
const float TAU = 6.28318530718;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

vec3 hueShiftRgb(vec3 c, float shift) {
  float a = shift * TAU;
  float cosA = cos(a), sinA = sin(a);
  vec3 k = vec3(0.57735);
  return c * cosA + cross(k, c) * sinA + k * dot(k, c) * (1.0 - cosA);
}

void main() {
  vec2 uv = v_uv;
  vec4 src = texture2D(u_tex, uv);
  vec4 outCol = src;

  if (u_fxId == 0) {
    // shapeMask
    float r = mix(0.15, 0.72, u_paramA);
    float soft = max(0.01, u_paramB * 0.25);
    float d = length(uv - 0.5);
    float mask = smoothstep(r + soft, r - soft, d);
    outCol = vec4(src.rgb * mask, src.a * mask);
  } else if (u_fxId == 1) {
    // kaleidoscope
    vec2 p = uv - 0.5;
    float segs = max(2.0, floor(2.0 + u_paramA * 10.0));
    float a = atan(p.y, p.x) + u_paramB * TAU;
    float r = length(p);
    float slice = TAU / segs;
    a = abs(mod(a, slice) - slice * 0.5);
    vec2 kuv = vec2(cos(a), sin(a)) * r + 0.5;
    outCol = texture2D(u_tex, clamp(kuv, 0.0, 1.0));
  } else if (u_fxId == 2) {
    // glitch
    float slice = floor(uv.y * (18.0 + u_paramB * 40.0));
    float jitter = (hash(vec2(slice, floor(u_time * 12.0))) - 0.5) * 0.08 * u_amount;
    float shift = 0.012 * u_paramA * u_amount;
    float r = texture2D(u_tex, clamp(uv + vec2(jitter + shift, 0.0), 0.0, 1.0)).r;
    float g = texture2D(u_tex, clamp(uv + vec2(jitter, 0.0), 0.0, 1.0)).g;
    float b = texture2D(u_tex, clamp(uv + vec2(jitter - shift, 0.0), 0.0, 1.0)).b;
    outCol = vec4(r, g, b, src.a);
  } else if (u_fxId == 3) {
    // hueShift
    vec3 shifted = hueShiftRgb(src.rgb, u_paramA);
    float luma = dot(shifted, vec3(0.299, 0.587, 0.114));
    shifted = mix(vec3(luma), shifted, 0.5 + u_paramB * 1.4);
    outCol = vec4(clamp(shifted, 0.0, 1.0), src.a);
  } else if (u_fxId == 4) {
    // pixelate
    float cells = mix(180.0, 16.0, u_paramA);
    vec2 puv = floor(uv * cells) / cells;
    vec4 px = texture2D(u_tex, puv);
    float steps = max(2.0, floor(2.0 + (1.0 - u_paramB) * 14.0));
    outCol = vec4(floor(px.rgb * steps) / steps, px.a);
  } else if (u_fxId == 5) {
    // mirror
    vec2 muv = uv;
    if (u_paramA < 0.66) muv.x = abs(muv.x - 0.5) * 2.0;
    if (u_paramA > 0.33) muv.y = abs(muv.y - 0.5) * 2.0;
    outCol = texture2D(u_tex, clamp(muv, 0.0, 1.0));
  } else if (u_fxId == 6) {
    // vignetteGlow
    float d = length(uv - 0.5);
    float vig = smoothstep(0.92, 0.25, d * (0.7 + u_paramA * 0.8));
    vec3 glow = src.rgb * (1.0 + u_paramB * 0.65);
    outCol = vec4(glow * vig, src.a);
  } else if (u_fxId == 7) {
    // flagWave
    vec2 wuv = uv;
    wuv.y += sin(uv.x * (6.0 + u_paramB * 14.0) + u_time * 3.0) * 0.06 * u_paramA;
    outCol = texture2D(u_tex, clamp(wuv, 0.0, 1.0));
  } else if (u_fxId == 8) {
    // trails (feedback blend)
    vec2 fuv = (uv - 0.5) * (1.0 - (u_paramB - 0.5) * 0.04) + 0.5;
    vec4 prev = texture2D(u_feedbackTex, clamp(fuv, 0.0, 1.0));
    float decay = 0.55 + u_paramA * 0.4;
    outCol = max(src, prev * decay);
  } else if (u_fxId == 9) {
    // filmLook
    float grain = (hash(uv * u_resolution + fract(u_time) * 100.0) - 0.5) * 0.14 * u_paramA;
    vec3 c = (src.rgb - 0.5) * (1.0 + u_paramB * 0.6) + 0.5 + grain;
    c *= vec3(1.04, 1.0, 0.94);
    outCol = vec4(clamp(c, 0.0, 1.0), src.a);
  } else if (u_fxId == 10) {
    // bloom
    vec2 px = (1.5 + u_paramB * 5.0) / max(u_resolution, vec2(1.0));
    vec3 blur = (
      texture2D(u_tex, uv + vec2(px.x, 0.0)).rgb +
      texture2D(u_tex, uv - vec2(px.x, 0.0)).rgb +
      texture2D(u_tex, uv + vec2(0.0, px.y)).rgb +
      texture2D(u_tex, uv - vec2(0.0, px.y)).rgb
    ) * 0.25;
    vec3 bright = max(blur - vec3(u_paramA * 0.6), 0.0);
    outCol = vec4(src.rgb + bright * 1.4, src.a);
  } else if (u_fxId == 11) {
    // colorGrade
    vec3 warm = vec3(1.0 + (u_paramA - 0.5) * 0.5, 1.0, 1.0 - (u_paramA - 0.5) * 0.5);
    vec3 tint = vec3(1.0, 1.0 + (u_paramB - 0.5) * 0.4, 1.0);
    outCol = vec4(clamp(src.rgb * warm * tint, 0.0, 1.0), src.a);
  } else if (u_fxId == 12) {
    // radialBlur
    vec2 dir = (uv - 0.5) * 0.04 * u_paramA;
    vec4 acc = src;
    for (int i = 1; i <= 5; i++) {
      acc += texture2D(u_tex, clamp(uv - dir * float(i), 0.0, 1.0));
    }
    outCol = acc / 6.0;
  } else if (u_fxId == 13) {
    // chromaKey (removes dark/green key)
    float luma = dot(src.rgb, vec3(0.299, 0.587, 0.114));
    float mask = smoothstep(u_paramA * 0.5, u_paramA * 0.5 + 0.12 + u_paramB * 0.1, luma);
    outCol = vec4(src.rgb, src.a * mask);
  } else if (u_fxId == 14) {
    // strobe
    float f = step(0.5, fract(u_time * (2.0 + u_paramA * 14.0)));
    outCol = vec4(mix(src.rgb, vec3(1.0), f * u_paramB * 0.8), src.a);
  } else if (u_fxId == 15) {
    // fisheye
    vec2 p = uv - 0.5;
    float r = length(p);
    float k = 1.0 + (u_paramA - 0.5) * 2.2 * r * r;
    outCol = texture2D(u_tex, clamp(p * k + 0.5, 0.0, 1.0));
  } else if (u_fxId == 16) {
    // twist
    vec2 p = uv - 0.5;
    float r = length(p);
    float ang = (u_paramA - 0.5) * 6.0 * smoothstep(0.65, 0.0, r);
    float c = cos(ang), s = sin(ang);
    vec2 tuv = mat2(c, -s, s, c) * p + 0.5;
    outCol = texture2D(u_tex, clamp(tuv, 0.0, 1.0));
  } else if (u_fxId == 17) {
    // thermal
    float l = clamp(dot(src.rgb, vec3(0.299, 0.587, 0.114)) * (0.8 + u_paramA) + u_paramB * 0.2, 0.0, 1.0);
    vec3 th = mix(vec3(0.05, 0.05, 0.35), vec3(0.95, 0.15, 0.35), smoothstep(0.0, 0.55, l));
    th = mix(th, vec3(1.0, 0.96, 0.55), smoothstep(0.55, 1.0, l));
    outCol = vec4(th, src.a);
  } else if (u_fxId == 18) {
    // sobelGlow
    vec2 px = (1.0 + u_paramA * 2.5) / max(u_resolution, vec2(1.0));
    vec3 dx = texture2D(u_tex, uv + vec2(px.x, 0.0)).rgb - texture2D(u_tex, uv - vec2(px.x, 0.0)).rgb;
    vec3 dy = texture2D(u_tex, uv + vec2(0.0, px.y)).rgb - texture2D(u_tex, uv - vec2(0.0, px.y)).rgb;
    float edge = length(dx) + length(dy);
    outCol = vec4(clamp(vec3(0.2, 0.85, 1.0) * edge * (2.0 + u_paramB * 4.0), 0.0, 1.0), max(src.a, clamp(edge * 2.0, 0.0, 1.0)));
  } else if (u_fxId == 19) {
    // halftone
    float scale = 30.0 + u_paramA * 70.0;
    vec2 cell = fract(uv * scale) - 0.5;
    float luma = dot(src.rgb, vec3(0.299, 0.587, 0.114));
    float dotMask = smoothstep(luma * 0.65 + 0.05, luma * 0.65 - 0.05, length(cell));
    outCol = vec4(src.rgb * dotMask, src.a);
  } else if (u_fxId == 20) {
    // vhs
    float scan = 0.85 + 0.15 * sin(uv.y * u_resolution.y * 1.4);
    float noiseVal = (hash(vec2(uv.y * 200.0, u_time * 30.0)) - 0.5) * 0.14 * u_paramB;
    float r = texture2D(u_tex, clamp(uv + vec2(0.004 * u_paramA, 0.0), 0.0, 1.0)).r;
    float b = texture2D(u_tex, clamp(uv - vec2(0.004 * u_paramA, 0.0), 0.0, 1.0)).b;
    outCol = vec4(clamp(vec3(r, src.g, b) * scan + noiseVal, 0.0, 1.0), src.a);
  } else if (u_fxId == 21) {
    // invertThreshold
    float luma = dot(src.rgb, vec3(0.299, 0.587, 0.114));
    vec3 inv = mix(src.rgb, 1.0 - src.rgb, u_paramB);
    vec3 thr = mix(inv, vec3(step(u_paramA, luma)), 0.5);
    outCol = vec4(thr, src.a);
  }

  gl_FragColor = mix(src, outCol, clamp(u_amount, 0.0, 1.0));
}
`;

export const BLEND_FRAGMENT_SHADER = `
precision highp float;
varying vec2 v_uv;

uniform sampler2D u_base;
uniform sampler2D u_top;
uniform int u_blendMode;
uniform float u_opacity;

vec3 blendChannel(vec3 b, vec3 t, int mode) {
  if (mode == 1) return min(b + t, 1.0); // add
  if (mode == 2) return 1.0 - (1.0 - b) * (1.0 - t); // screen
  if (mode == 3) return b * t; // multiply
  if (mode == 4) return abs(b - t); // difference
  if (mode == 5) { // overlay
    return mix(2.0 * b * t, 1.0 - 2.0 * (1.0 - b) * (1.0 - t), step(0.5, b));
  }
  if (mode == 6) { // softLight
    return (1.0 - 2.0 * t) * b * b + 2.0 * t * b;
  }
  if (mode == 7) { // hardLight
    return mix(2.0 * b * t, 1.0 - 2.0 * (1.0 - b) * (1.0 - t), step(0.5, t));
  }
  if (mode == 8) return max(b, t); // lighten
  if (mode == 9) return min(b, t); // darken
  if (mode == 10) return b + t - 2.0 * b * t; // exclusion
  if (mode == 11) return min(b / max(1.0 - t, 0.01), 1.0); // colorDodge
  return t; // normal (0)
}

void main() {
  vec4 base = texture2D(u_base, v_uv);
  vec4 top = texture2D(u_top, v_uv);
  float a = clamp(top.a * u_opacity, 0.0, 1.0);
  vec3 blended = blendChannel(base.rgb, top.rgb, u_blendMode);
  vec3 outRgb = mix(base.rgb, blended, a);
  gl_FragColor = vec4(outRgb, 1.0);
}
`;

export const TRANSITION_FRAGMENT_SHADER = `
precision highp float;
varying vec2 v_uv;

uniform sampler2D u_sceneA;
uniform sampler2D u_sceneB;
uniform int u_transitionType;
uniform float u_progress; // 0 = A, 1 = B
uniform float u_masterOpacity;
uniform int u_blackout;
uniform vec3 u_impact; // x=bloom, y=flash, z=punch
uniform float u_beat;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  if (u_blackout == 1) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  vec2 uv = v_uv;
  // Punch zoom impact on beat
  float punch = 1.0 - u_impact.z * u_beat * 0.14;
  uv = (uv - 0.5) * punch + 0.5;

  float p = clamp(u_progress, 0.0, 1.0);
  vec4 a = texture2D(u_sceneA, uv);
  vec4 b = texture2D(u_sceneB, uv);
  vec4 res = b;

  if (p < 0.999) {
    if (u_transitionType == 0) {
      res = mix(a, b, p);
    } else if (u_transitionType == 1) {
      // fadeBlack
      res = p < 0.5 ? a * (1.0 - p * 2.0) : b * ((p - 0.5) * 2.0);
    } else if (u_transitionType == 2) {
      // cut
      res = p >= 0.5 ? b : a;
    } else if (u_transitionType == 3) {
      // wipeLeft
      res = mix(a, b, smoothstep(p - 0.04, p + 0.04, uv.x));
    } else if (u_transitionType == 4) {
      // wipeRight
      res = mix(a, b, smoothstep(1.0 - p - 0.04, 1.0 - p + 0.04, 1.0 - uv.x));
    } else if (u_transitionType == 5) {
      // wipeUp
      res = mix(a, b, smoothstep(p - 0.04, p + 0.04, uv.y));
    } else if (u_transitionType == 6) {
      // zoom
      vec2 auv = (uv - 0.5) * (1.0 - p * 0.45) + 0.5;
      vec2 buv = (uv - 0.5) * (1.45 - p * 0.45) + 0.5;
      res = mix(texture2D(u_sceneA, clamp(auv, 0.0, 1.0)), texture2D(u_sceneB, clamp(buv, 0.0, 1.0)), p);
    } else if (u_transitionType == 7) {
      // iris
      float d = length(uv - 0.5) * 1.45;
      res = mix(a, b, smoothstep(p + 0.06, p - 0.06, d));
    } else if (u_transitionType == 8) {
      // glitch
      float j = (hash(vec2(floor(uv.y * 24.0), floor(p * 18.0))) - 0.5) * 0.12 * sin(p * 3.14159);
      res = mix(texture2D(u_sceneA, clamp(uv + vec2(j, 0.0), 0.0, 1.0)), texture2D(u_sceneB, clamp(uv - vec2(j, 0.0), 0.0, 1.0)), p);
    } else if (u_transitionType == 9) {
      // pixelDissolve
      float rnd = hash(floor(uv * 48.0));
      res = mix(a, b, step(rnd, p));
    } else if (u_transitionType == 10) {
      // lumaWipe
      float luma = dot(a.rgb, vec3(0.299, 0.587, 0.114));
      res = mix(a, b, smoothstep(p - 0.08, p + 0.08, luma));
    } else if (u_transitionType == 11) {
      // radialWipe
      float ang = (atan(uv.y - 0.5, uv.x - 0.5) + 3.14159265) / 6.2831853;
      res = mix(a, b, smoothstep(p + 0.03, p - 0.03, ang));
    }
  }

  // Global Impact: Bloom & Beat Flash
  vec3 finalRgb = res.rgb;
  if (u_impact.x > 0.001) {
    finalRgb += max(finalRgb - 0.45, 0.0) * u_impact.x * 1.1;
  }
  if (u_impact.y > 0.001) {
    finalRgb += vec3(u_impact.y * u_beat * 0.55);
  }
  finalRgb *= clamp(u_masterOpacity, 0.0, 1.0);

  gl_FragColor = vec4(clamp(finalRgb, 0.0, 1.0), 1.0);
}
`;
