/**
 * Wow! Studio · Real-time Post-FX Shaders (GLSL ES 1.00 / WebGL1 & WebGL2)
 * - Dedicated 3D Subdivided Cloth Mesh Flag FX (zero ghost/double image!)
 * - Core Post-FX shader (IDs 0..59): Legacy 22 + Básicos, Luz, Cámara, Color, Retro, Glitch, Distorsión
 * - Extended Post-FX shader (IDs 0..60): Partículas, Naturaleza, Texturas, Transiciones, Desenfoque,
 *   Movimiento, Superposiciones, Tiempo, Estilizados, Reactivos al audio
 */

export function createFlagMeshVertices(cols = 48, rows = 28): Float32Array {
  const verts = new Float32Array(cols * rows * 6 * 2);
  let ptr = 0;
  for (let y = 0; y < rows; y++) {
    const v0 = y / rows;
    const v1 = (y + 1) / rows;
    for (let x = 0; x < cols; x++) {
      const u0 = x / cols;
      const u1 = (x + 1) / cols;
      // Tri 1
      verts[ptr++] = u0; verts[ptr++] = v0;
      verts[ptr++] = u1; verts[ptr++] = v0;
      verts[ptr++] = u0; verts[ptr++] = v1;
      // Tri 2
      verts[ptr++] = u0; verts[ptr++] = v1;
      verts[ptr++] = u1; verts[ptr++] = v0;
      verts[ptr++] = u1; verts[ptr++] = v1;
    }
  }
  return verts;
}

export const FLAG_VERTEX_SHADER = `
precision highp float;
attribute vec2 a_uv;
varying vec2 v_uv;
varying vec3 v_normal;
varying float v_fold;
varying float v_pin;

uniform float u_time;
uniform float u_windStrength;
uniform float u_windDirRad;
uniform float u_speed;
uniform float u_turbulence;
uniform float u_stiffness;
uniform float u_amplitude;
uniform float u_frequency;
uniform float u_damping;
uniform float u_folds;
uniform float u_amount;

float hash2(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash2(i);
  float b = hash2(i + vec2(1.0, 0.0));
  float c = hash2(i + vec2(0.0, 1.0));
  float d = hash2(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

vec3 evalFlagPos(vec2 uv) {
  // Wind direction rotates the wave propagation axis; default 0 rad = left edge (u=0) pinned, wind blows left -> right
  vec2 wDir = vec2(cos(u_windDirRad), sin(u_windDirRad));
  vec2 wPerp = vec2(-wDir.y, wDir.x);

  // Project cloth coordinates onto wind axis in [0..1] (0 = pinned hoist edge, 1 = free fly edge)
  vec2 centered = uv - 0.5;
  float along = clamp(dot(centered, wDir) + 0.5, 0.0, 1.0);
  float across = dot(centered, wPerp) + 0.5;

  // Smooth anchoring envelope: strictly 0 at pinned edge, grows realistically toward free trailing edge
  float stiffExp = mix(1.05, 2.55, clamp(u_stiffness, 0.0, 1.0));
  float pin = pow(along, stiffExp);

  // Damping attenuates oscillation amplitude smoothly
  float damp = exp(-along * clamp(u_damping, 0.0, 1.0) * 1.15);

  float t = u_time * max(0.05, u_speed);
  float strength = clamp(u_windStrength, 0.0, 2.0) * clamp(u_amount, 0.0, 1.0);
  float amp = clamp(u_amplitude, 0.0, 1.0) * strength * 0.24 * damp;
  float k = max(0.5, u_frequency) * max(1.0, u_folds) * 3.14159265;

  // Primary traveling wind wave + secondary diagonal cloth ripple + low-freq gust noise
  float wave1 = sin(along * k - t * 3.4);
  float wave2 = sin((along * 1.55 + across * 0.55) * k * 0.78 - t * 4.65) * 0.36;
  float wave3 = sin((along * 2.35 - across * 0.45) * k * 0.52 - t * 6.1) * 0.16;

  float n1 = vnoise(vec2(along * 2.8 - t * 0.85, across * 1.9 + t * 0.25)) * 2.0 - 1.0;
  float n2 = vnoise(vec2(along * 6.2 - t * 1.7, across * 4.1 - t * 0.4)) * 2.0 - 1.0;
  float turb = (n1 * 0.65 + n2 * 0.35) * clamp(u_turbulence, 0.0, 1.0);

  float dispZ = (wave1 + wave2 + wave3 + turb * 1.15) * amp * pin;
  float dispY = (cos(along * k * 0.75 - t * 3.2) * 0.35 + turb * 0.45) * amp * pin;

  // Natural gravity droop when wind is gentle, lifted when wind is strong
  float sag = -0.045 * pin * pin * clamp(1.0 - strength * 0.38, 0.15, 1.0);

  // Length conservation: fabric pulls slightly inward along wind axis as it billows out in Z
  float pull = -abs(dispZ) * 0.22 * pin;

  // Map cloth uv into NDC with slight inset margin so trailing edge stays visible in frame
  vec2 baseXY = (uv * 2.0 - 1.0) * vec2(0.88, 0.86);
  vec2 offsetXY = wDir * pull + wPerp * (dispY + sag);
  return vec3(baseXY + offsetXY, dispZ);
}

void main() {
  v_uv = a_uv;
  vec3 pos = evalFlagPos(a_uv);
  float eps = 0.015;
  vec3 pU = evalFlagPos(min(a_uv + vec2(eps, 0.0), vec2(1.0)));
  vec3 pV = evalFlagPos(min(a_uv + vec2(0.0, eps), vec2(1.0)));
  vec3 tangentU = pU - pos;
  vec3 tangentV = pV - pos;
  vec3 n = normalize(cross(tangentU, tangentV) + vec3(0.0, 0.0, 0.0001));

  v_normal = n;
  v_fold = pos.z;

  vec2 wDir = vec2(cos(u_windDirRad), sin(u_windDirRad));
  v_pin = clamp(dot(a_uv - 0.5, wDir) + 0.5, 0.0, 1.0);

  // Subtle 3D perspective depth without clipping
  float persp = 1.0 - clamp(pos.z, -0.45, 0.45) * 0.34;
  gl_Position = vec4(pos.xy, -pos.z * 0.15, persp);
}
`;

export const FLAG_FRAGMENT_SHADER = `
precision highp float;
varying vec2 v_uv;
varying vec3 v_normal;
varying float v_fold;
varying float v_pin;

uniform sampler2D u_tex;
uniform float u_windStrength;
uniform float u_amount;

void main() {
  if (v_uv.x < 0.0 || v_uv.x > 1.0 || v_uv.y < 0.0 || v_uv.y > 1.0) {
    gl_FragColor = vec4(0.0);
    return;
  }
  vec4 tex = texture2D(u_tex, v_uv);
  if (tex.a <= 0.001) {
    gl_FragColor = vec4(0.0);
    return;
  }

  // Double-sided surface normal
  vec3 n = normalize(gl_FrontFacing ? v_normal : -v_normal);

  // Key front light + warm rim / cloth backlight
  vec3 keyDir = normalize(vec3(-0.35, 0.45, 0.82));
  vec3 backDir = normalize(vec3(0.42, -0.22, -0.78));

  float ndl = max(dot(n, keyDir), 0.0);
  float backLight = pow(max(dot(-n, backDir), 0.0), 2.2) * 0.24;

  // Soft fold shading & subtle fabric crease occlusion
  float foldShade = clamp(0.86 + v_fold * 0.95, 0.62, 1.18);
  float spec = pow(max(dot(n, normalize(keyDir + vec3(0.0, 0.0, 1.0))), 0.0), 18.0) * 0.14;

  float shadeMix = clamp(u_amount * (0.45 + u_windStrength * 0.35), 0.0, 1.0);
  vec3 lit = tex.rgb * (0.68 + 0.44 * ndl) * foldShade + tex.rgb * backLight + vec3(spec) * tex.a;
  vec3 finalRgb = mix(tex.rgb, clamp(lit, 0.0, 1.0), shadeMix);

  gl_FragColor = vec4(finalRgb, tex.a);
}
`;

const SHARED_FX_UTILS = `
const float PI = 3.14159265359;
const float TAU = 6.28318530718;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = p * 2.04 + vec2(13.1, 7.7);
    a *= 0.5;
  }
  return v;
}

vec3 hueShiftRgb(vec3 c, float shift) {
  float a = shift * TAU;
  float cosA = cos(a), sinA = sin(a);
  vec3 k = vec3(0.57735);
  return c * cosA + cross(k, c) * sinA + k * dot(k, c) * (1.0 - cosA);
}

vec3 fxBlend(vec3 b, vec3 t, int mode) {
  if (mode == 1) return min(b + t, 1.0);
  if (mode == 2) return 1.0 - (1.0 - b) * (1.0 - t);
  if (mode == 3) return b * t;
  if (mode == 4) return abs(b - t);
  if (mode == 5) return mix(2.0 * b * t, 1.0 - 2.0 * (1.0 - b) * (1.0 - t), step(0.5, b));
  if (mode == 6) return (1.0 - 2.0 * t) * b * b + 2.0 * t * b;
  if (mode == 7) return mix(2.0 * b * t, 1.0 - 2.0 * (1.0 - b) * (1.0 - t), step(0.5, t));
  if (mode == 8) return max(b, t);
  if (mode == 9) return min(b, t);
  if (mode == 10) return b + t - 2.0 * b * t;
  if (mode == 11) return min(b / max(1.0 - t, 0.01), 1.0);
  return t;
}
`;

export const POST_FX_CORE_FRAGMENT_SHADER = `
precision highp float;
varying vec2 v_uv;

uniform sampler2D u_tex;
uniform sampler2D u_feedbackTex;
uniform int u_fxId;
uniform float u_amount;
uniform float u_paramA;
uniform float u_paramB;
uniform float u_time;
uniform float u_speed;
uniform int u_blendMode;
uniform vec2 u_resolution;
uniform vec4 u_audio;
uniform float u_beat;

${SHARED_FX_UTILS}

void main() {
  vec2 uv = v_uv;
  vec4 src = texture2D(u_tex, uv);
  vec4 outCol = src;
  float t = u_time * max(0.05, u_speed);
  vec2 px = 1.0 / max(u_resolution, vec2(1.0));
  float luma = dot(src.rgb, vec3(0.299, 0.587, 0.114));

  // --- Legacy 0..21 ---
  if (u_fxId == 0) {
    float r = mix(0.15, 0.72, u_paramA);
    float soft = max(0.01, u_paramB * 0.25);
    float mask = smoothstep(r + soft, r - soft, length(uv - 0.5));
    outCol = vec4(src.rgb * mask, src.a * mask);
  } else if (u_fxId == 1) {
    vec2 p = uv - 0.5;
    float segs = max(2.0, floor(2.0 + u_paramA * 10.0));
    float a = atan(p.y, p.x) + u_paramB * TAU;
    float r = length(p);
    float slice = TAU / segs;
    a = abs(mod(a, slice) - slice * 0.5);
    outCol = texture2D(u_tex, clamp(vec2(cos(a), sin(a)) * r + 0.5, 0.0, 1.0));
  } else if (u_fxId == 2) {
    float slice = floor(uv.y * (18.0 + u_paramB * 40.0));
    float jitter = (hash(vec2(slice, floor(t * 12.0))) - 0.5) * 0.08 * u_amount;
    float shift = 0.014 * u_paramA * u_amount;
    float r = texture2D(u_tex, clamp(uv + vec2(jitter + shift, 0.0), 0.0, 1.0)).r;
    float g = texture2D(u_tex, clamp(uv + vec2(jitter, 0.0), 0.0, 1.0)).g;
    float b = texture2D(u_tex, clamp(uv + vec2(jitter - shift, 0.0), 0.0, 1.0)).b;
    outCol = vec4(r, g, b, src.a);
  } else if (u_fxId == 3) {
    vec3 shifted = hueShiftRgb(src.rgb, u_paramA);
    float l = dot(shifted, vec3(0.299, 0.587, 0.114));
    outCol = vec4(clamp(mix(vec3(l), shifted, 0.5 + u_paramB * 1.4), 0.0, 1.0), src.a);
  } else if (u_fxId == 4) {
    float cells = mix(180.0, 16.0, u_paramA);
    vec4 pCol = texture2D(u_tex, floor(uv * cells) / cells);
    float steps = max(2.0, floor(2.0 + (1.0 - u_paramB) * 14.0));
    outCol = vec4(floor(pCol.rgb * steps) / steps, pCol.a);
  } else if (u_fxId == 5) {
    vec2 muv = uv;
    if (u_paramA < 0.66) muv.x = abs(muv.x - 0.5) * 2.0;
    if (u_paramA > 0.33) muv.y = abs(muv.y - 0.5) * 2.0;
    outCol = texture2D(u_tex, clamp(muv, 0.0, 1.0));
  } else if (u_fxId == 6) {
    float d = length(uv - 0.5);
    float vig = smoothstep(0.95, 0.22, d * (0.7 + u_paramA * 0.85));
    outCol = vec4(src.rgb * (1.0 + u_paramB * 0.6) * vig, src.a);
  } else if (u_fxId == 7) {
    // Fallback if flagWave ever runs here directly (normally uses 3D cloth mesh flagProgram)
    float pin = pow(uv.x, 1.5);
    vec2 wuv = vec2(uv.x, uv.y + sin(uv.x * (6.0 + u_paramB * 10.0) - t * 3.4) * 0.06 * u_paramA * pin);
    outCol = texture2D(u_tex, clamp(wuv, 0.0, 1.0));
  } else if (u_fxId == 8) {
    vec2 fuv = (uv - 0.5) * (1.0 - (u_paramB - 0.5) * 0.04) + 0.5;
    vec4 prev = texture2D(u_feedbackTex, clamp(fuv, 0.0, 1.0));
    outCol = max(src, prev * (0.55 + u_paramA * 0.4));
  } else if (u_fxId == 9) {
    float grain = (hash(uv * u_resolution + fract(t) * 100.0) - 0.5) * 0.16 * u_paramA;
    vec3 c = (src.rgb - 0.5) * (1.0 + u_paramB * 0.6) + 0.5 + grain;
    outCol = vec4(clamp(c * vec3(1.04, 1.0, 0.94), 0.0, 1.0), src.a);
  } else if (u_fxId == 10) {
    vec2 r = (1.5 + u_paramB * 6.0) * px;
    vec3 blur = (
      texture2D(u_tex, uv + vec2(r.x, 0.0)).rgb +
      texture2D(u_tex, uv - vec2(r.x, 0.0)).rgb +
      texture2D(u_tex, uv + vec2(0.0, r.y)).rgb +
      texture2D(u_tex, uv - vec2(0.0, r.y)).rgb
    ) * 0.25;
    vec3 bright = max(blur - vec3(u_paramA * 0.55), 0.0);
    outCol = vec4(clamp(src.rgb + bright * 1.45, 0.0, 1.0), src.a);
  } else if (u_fxId == 11) {
    vec3 warm = vec3(1.0 + (u_paramA - 0.5) * 0.5, 1.0, 1.0 - (u_paramA - 0.5) * 0.5);
    vec3 tint = vec3(1.0, 1.0 + (u_paramB - 0.5) * 0.4, 1.0);
    outCol = vec4(clamp(src.rgb * warm * tint, 0.0, 1.0), src.a);
  } else if (u_fxId == 12) {
    vec2 dir = (uv - 0.5) * 0.045 * u_paramA;
    vec4 acc = src;
    for (int i = 1; i <= 5; i++) {
      acc += texture2D(u_tex, clamp(uv - dir * float(i), 0.0, 1.0));
    }
    outCol = acc / 6.0;
  } else if (u_fxId == 13) {
    float mask = smoothstep(u_paramA * 0.5, u_paramA * 0.5 + 0.12 + u_paramB * 0.1, luma);
    outCol = vec4(src.rgb, src.a * mask);
  } else if (u_fxId == 14) {
    float f = step(0.5, fract(t * (2.0 + u_paramA * 14.0)));
    outCol = vec4(mix(src.rgb, vec3(1.0), f * u_paramB * 0.8), src.a);
  } else if (u_fxId == 15) {
    vec2 p = uv - 0.5;
    float r = length(p);
    float k = 1.0 + (u_paramA - 0.5) * 2.2 * r * r;
    outCol = texture2D(u_tex, clamp(p * k + 0.5, 0.0, 1.0));
  } else if (u_fxId == 16) {
    vec2 p = uv - 0.5;
    float r = length(p);
    float ang = (u_paramA - 0.5) * 6.0 * smoothstep(0.65 + u_paramB * 0.2, 0.0, r);
    float c = cos(ang), s = sin(ang);
    outCol = texture2D(u_tex, clamp(mat2(c, -s, s, c) * p + 0.5, 0.0, 1.0));
  } else if (u_fxId == 17) {
    float l = clamp(luma * (0.8 + u_paramA) + u_paramB * 0.2, 0.0, 1.0);
    vec3 th = mix(vec3(0.05, 0.05, 0.35), vec3(0.95, 0.15, 0.35), smoothstep(0.0, 0.55, l));
    th = mix(th, vec3(1.0, 0.96, 0.55), smoothstep(0.55, 1.0, l));
    outCol = vec4(th, src.a);
  } else if (u_fxId == 18) {
    vec2 stepPx = (1.0 + u_paramA * 2.5) * px;
    vec3 dx = texture2D(u_tex, uv + vec2(stepPx.x, 0.0)).rgb - texture2D(u_tex, uv - vec2(stepPx.x, 0.0)).rgb;
    vec3 dy = texture2D(u_tex, uv + vec2(0.0, stepPx.y)).rgb - texture2D(u_tex, uv - vec2(0.0, stepPx.y)).rgb;
    float edge = length(dx) + length(dy);
    outCol = vec4(clamp(vec3(1.0, 0.2, 0.14) * edge * (2.0 + u_paramB * 4.0), 0.0, 1.0), max(src.a, clamp(edge * 2.0, 0.0, 1.0)));
  } else if (u_fxId == 19) {
    float sc = 30.0 + u_paramA * 70.0;
    vec2 cell = fract(uv * sc) - 0.5;
    float dotMask = smoothstep(luma * 0.65 + 0.05, luma * 0.65 - 0.05, length(cell));
    outCol = vec4(src.rgb * dotMask, src.a);
  } else if (u_fxId == 20) {
    float scan = 0.85 + 0.15 * sin(uv.y * u_resolution.y * 1.4);
    float n = (hash(vec2(uv.y * 200.0, t * 30.0)) - 0.5) * 0.14 * u_paramB;
    float r = texture2D(u_tex, clamp(uv + vec2(0.005 * u_paramA, 0.0), 0.0, 1.0)).r;
    float b = texture2D(u_tex, clamp(uv - vec2(0.005 * u_paramA, 0.0), 0.0, 1.0)).b;
    outCol = vec4(clamp(vec3(r, src.g, b) * scan + n, 0.0, 1.0), src.a);
  } else if (u_fxId == 21) {
    vec3 inv = mix(src.rgb, 1.0 - src.rgb, u_paramB);
    outCol = vec4(mix(inv, vec3(step(u_paramA, luma)), 0.5), src.a);
  }
  // --- 1. Básicos (22..27) ---
  else if (u_fxId == 22) {
    outCol = vec4(clamp(src.rgb + (u_paramA - 0.5) * 0.9 + (u_paramB - 0.5) * 0.25, 0.0, 1.0), src.a);
  } else if (u_fxId == 23) {
    float c = 0.4 + u_paramA * 1.8;
    outCol = vec4(clamp((src.rgb - u_paramB) * c + u_paramB, 0.0, 1.0), src.a);
  } else if (u_fxId == 24) {
    float sat = u_paramA * 2.2;
    vec3 s = mix(vec3(luma), src.rgb, sat);
    outCol = vec4(clamp(s * (0.85 + u_paramB * 0.35), 0.0, 1.0), src.a);
  } else if (u_fxId == 25) {
    float ev = pow(2.0, (u_paramA - 0.5) * 3.0);
    float g = mix(0.6, 1.6, u_paramB);
    outCol = vec4(clamp(pow(max(src.rgb * ev, 0.0), vec3(1.0 / g)), 0.0, 1.0), src.a);
  } else if (u_fxId == 26) {
    outCol = vec4(src.rgb, src.a * clamp(u_paramA, 0.0, 1.0));
  } else if (u_fxId == 27) {
    vec3 enhanced = 1.0 - (1.0 - src.rgb) * (1.0 - src.rgb * (0.5 + u_paramB));
    outCol = vec4(clamp(mix(src.rgb, enhanced, u_paramA), 0.0, 1.0), src.a);
  }
  // --- 2. Luz (28..33) ---
  else if (u_fxId == 28) {
    float pos = u_paramB;
    float leak = exp(-length((uv - vec2(pos, 0.5 + 0.2 * sin(t * 0.7))) * vec2(1.4, 0.9)) * 2.8);
    vec3 leakCol = mix(vec3(1.0, 0.25, 0.1), vec3(1.0, 0.72, 0.25), u_paramA);
    outCol = vec4(clamp(src.rgb + leakCol * leak * 0.85, 0.0, 1.0), max(src.a, leak * 0.55));
  } else if (u_fxId == 29) {
    vec2 c = vec2(u_paramA, 0.5 + 0.1 * sin(t * 0.6));
    float core = exp(-length(uv - c) * 9.0);
    float streak = exp(-abs(uv.y - c.y) * (36.0 - u_paramB * 22.0)) * exp(-abs(uv.x - c.x) * 2.2);
    vec3 fl = vec3(1.0, 0.35, 0.2) * streak * 0.9 + vec3(1.0, 0.92, 0.82) * core;
    outCol = vec4(clamp(src.rgb + fl, 0.0, 1.0), max(src.a, clamp((core + streak) * 0.65, 0.0, 1.0)));
  } else if (u_fxId == 30) {
    vec2 r = (2.0 + u_paramB * 8.0) * px;
    vec3 blur = (
      texture2D(u_tex, uv + vec2(r.x, 0.0)).rgb +
      texture2D(u_tex, uv - vec2(r.x, 0.0)).rgb +
      texture2D(u_tex, uv + vec2(0.0, r.y)).rgb +
      texture2D(u_tex, uv - vec2(0.0, r.y)).rgb
    ) * 0.25;
    float hi = smoothstep(0.35 + u_paramA * 0.4, 1.0, dot(blur, vec3(0.33)));
    outCol = vec4(clamp(src.rgb + vec3(1.0, 0.18, 0.1) * hi * 0.95, 0.0, 1.0), src.a);
  } else if (u_fxId == 31) {
    vec2 p = uv - 0.5;
    float a = atan(p.y, p.x) + t * 0.4;
    float spikes = pow(abs(cos(a * floor(2.0 + u_paramA * 4.0))), 16.0);
    float star = spikes * exp(-length(p) * 5.0) * smoothstep(u_paramB * 0.6, 1.0, luma + 0.35);
    outCol = vec4(clamp(src.rgb + vec3(1.0, 0.95, 0.88) * star * 1.3, 0.0, 1.0), max(src.a, star * 0.6));
  } else if (u_fxId == 32) {
    float ang = (u_paramA - 0.5) * 1.4;
    vec2 p = uv - vec2(0.5 + sin(ang) * 0.4, 1.05);
    float rays = pow(0.5 + 0.5 * sin(atan(p.y, p.x) * (10.0 + u_paramB * 24.0) + t * 0.6), 4.0);
    float fade = smoothstep(1.3, 0.0, length(p));
    outCol = vec4(clamp(src.rgb + vec3(1.0, 0.85, 0.72) * rays * fade * 0.55, 0.0, 1.0), max(src.a, rays * fade * 0.35));
  } else if (u_fxId == 33) {
    float flk = 1.0 - (0.5 + 0.5 * sin(t * (4.0 + u_paramA * 18.0))) * u_paramB * 0.45;
    outCol = vec4(src.rgb * flk, src.a);
  }
  // --- 3. Cámara (34..38) ---
  else if (u_fxId == 34) {
    float f = 6.0 + u_paramB * 22.0;
    vec2 off = vec2(sin(t * f) * cos(t * f * 0.7), cos(t * f * 1.13)) * 0.035 * u_paramA;
    outCol = texture2D(u_tex, clamp(uv + off, 0.0, 1.0));
  } else if (u_fxId == 35) {
    float z = 1.0 + (0.5 + 0.5 * sin(t * 0.6)) * 0.45 * u_paramA;
    vec2 c = vec2(0.5, mix(0.25, 0.75, u_paramB));
    outCol = texture2D(u_tex, clamp((uv - c) / z + c, 0.0, 1.0));
  } else if (u_fxId == 36) {
    float d = sin(t * 0.9) * 0.25 * u_paramA;
    vec2 p = (uv - 0.5) / max(0.35, 1.0 + d + (uv.y - 0.5) * u_paramB * 0.4) + 0.5;
    outCol = texture2D(u_tex, clamp(p, 0.0, 1.0));
  } else if (u_fxId == 37) {
    float bar = u_paramA * 0.18;
    float inside = step(bar, uv.y) * step(uv.y, 1.0 - bar);
    float edge = step(abs(uv.y - bar), 0.004) + step(abs(uv.y - (1.0 - bar)), 0.004);
    vec3 col = mix(vec3(0.02), src.rgb, inside) + vec3(1.0, 0.165, 0.102) * edge * u_paramB;
    outCol = vec4(clamp(col, 0.0, 1.0), max(src.a, 1.0 - inside));
  } else if (u_fxId == 38) {
    vec2 drift = vec2(sin(t * 1.7) + 0.5 * sin(t * 4.3), cos(t * 1.3) + 0.5 * cos(t * 3.7)) * 0.018 * u_paramA;
    float a = sin(t * 1.4) * 0.04 * u_paramB;
    vec2 p = mat2(cos(a), -sin(a), sin(a), cos(a)) * (uv - 0.5) + 0.5 + drift;
    outCol = texture2D(u_tex, clamp(p, 0.0, 1.0));
  }
  // --- 4. Color (39..45) ---
  else if (u_fxId == 39) {
    vec3 c1 = hueShiftRgb(vec3(0.12, 0.04, 0.22), u_paramA);
    vec3 c2 = hueShiftRgb(vec3(1.0, 0.22, 0.14), u_paramB);
    outCol = vec4(mix(c1, c2, smoothstep(0.05, 0.95, luma)), src.a);
  } else if (u_fxId == 40) {
    vec3 c1 = hueShiftRgb(vec3(0.08, 0.04, 0.18), u_paramA);
    vec3 c2 = hueShiftRgb(vec3(1.0, 0.16, 0.1), u_paramA + 0.33 * u_paramB);
    vec3 c3 = hueShiftRgb(vec3(0.95, 0.92, 0.85), u_paramA + 0.66 * u_paramB);
    vec3 tri = luma < 0.5 ? mix(c1, c2, luma * 2.0) : mix(c2, c3, (luma - 0.5) * 2.0);
    outCol = vec4(tri, src.a);
  } else if (u_fxId == 41) {
    vec3 sCurve = src.rgb * src.rgb * (3.0 - 2.0 * src.rgb);
    vec3 tealOrange = mix(vec3(0.08, 0.22, 0.28), vec3(1.0, 0.72, 0.45), luma);
    vec3 lut = mix(mix(src.rgb, sCurve, u_paramB), sCurve * (0.65 + 0.65 * tealOrange), u_paramA);
    outCol = vec4(clamp(lut, 0.0, 1.0), src.a);
  } else if (u_fxId == 42) {
    float temp = (u_paramA - 0.5) * 0.6;
    float tint = (u_paramB - 0.5) * 0.4;
    outCol = vec4(clamp(src.rgb + vec3(temp, tint, -temp), 0.0, 1.0), src.a);
  } else if (u_fxId == 43) {
    vec3 tc = hueShiftRgb(vec3(1.0, 0.2, 0.15), u_paramA);
    outCol = vec4(clamp(mix(src.rgb, tc * (0.25 + luma * 1.1), 0.4 + u_paramB * 0.55), 0.0, 1.0), src.a);
  } else if (u_fxId == 44) {
    float bw = mix(luma, src.r * 0.65 + src.g * 0.25 + src.b * 0.1, u_paramB);
    bw = clamp((bw - 0.5) * (0.8 + u_paramA * 1.4) + 0.5, 0.0, 1.0);
    outCol = vec4(vec3(bw), src.a);
  } else if (u_fxId == 45) {
    float lv = max(2.0, floor(2.0 + (1.0 - u_paramA) * 10.0));
    vec3 q = floor(src.rgb * lv + 0.5 * u_paramB) / lv;
    outCol = vec4(clamp(q, 0.0, 1.0), src.a);
  }
  // --- 5. Retro (46..50) ---
  else if (u_fxId == 46) {
    float flk = 0.88 + 0.12 * sin(t * 24.0) * u_paramB;
    float g = (hash(uv * u_resolution + floor(t * 18.0)) - 0.5) * 0.15;
    float rad = length((uv - 0.5) * vec2(1.0, 1.2));
    float vig = smoothstep(0.85, 0.32, rad * (0.7 + u_paramA * 0.6));
    vec3 c = (src.rgb * vec3(1.08, 0.98, 0.82) + g) * flk * vig;
    outCol = vec4(clamp(c, 0.0, 1.0), src.a);
  } else if (u_fxId == 47) {
    float dens = 120.0 + u_paramA * 320.0;
    float sl = 1.0 - (0.5 + 0.5 * sin(uv.y * dens)) * (0.25 + u_paramB * 0.55);
    outCol = vec4(src.rgb * sl, src.a);
  } else if (u_fxId == 48) {
    vec2 dir = (uv - 0.5) * (0.008 + u_paramA * 0.025) * (0.5 + u_paramB);
    float r = texture2D(u_tex, clamp(uv + dir, 0.0, 1.0)).r;
    float g = src.g;
    float b = texture2D(u_tex, clamp(uv - dir, 0.0, 1.0)).b;
    outCol = vec4(r, g, b, src.a);
  } else if (u_fxId == 49) {
    float jump = step(0.82 - u_paramB * 0.35, hash(vec2(floor(t * 10.0), 3.1)));
    float yOff = jump * (hash(vec2(floor(t * 10.0), 7.7)) - 0.5) * 0.25 * u_paramA;
    outCol = texture2D(u_tex, vec2(uv.x, fract(uv.y + yOff)));
  } else if (u_fxId == 50) {
    float n = fbm(uv * 10.0);
    vec3 sepia = vec3(luma * 1.08, luma * 0.92, luma * 0.72);
    vec3 aged = mix(src.rgb, sepia, u_paramA) * (0.8 + 0.3 * n * u_paramB);
    outCol = vec4(clamp(aged, 0.0, 1.0), src.a);
  }
  // --- 6. Glitch (51..56) ---
  else if (u_fxId == 51) {
    float ang = u_paramB * TAU;
    vec2 off = vec2(cos(ang), sin(ang)) * 0.025 * u_paramA;
    float r = texture2D(u_tex, clamp(uv + off, 0.0, 1.0)).r;
    float b = texture2D(u_tex, clamp(uv - off, 0.0, 1.0)).b;
    outCol = vec4(r, src.g, b, src.a);
  } else if (u_fxId == 52) {
    vec2 blk = floor(uv * mix(40.0, 8.0, u_paramA));
    float on = step(0.85 - u_paramB * 0.45, hash(blk + floor(t * 8.0)));
    vec2 off = (vec2(hash(blk), hash(blk + 9.2)) - 0.5) * 0.14 * on;
    outCol = texture2D(u_tex, clamp(uv + off, 0.0, 1.0));
  } else if (u_fxId == 53) {
    float band = floor(uv.y * (12.0 + u_paramB * 36.0));
    float h = hash(vec2(band, floor(t * 12.0)));
    float on = step(0.75 - u_paramA * 0.4, h);
    vec4 shifted = texture2D(u_tex, vec2(fract(uv.x + (h - 0.5) * 0.25 * on), uv.y));
    outCol = vec4(mix(shifted.rgb, shifted.brg, on * 0.65), shifted.a);
  } else if (u_fxId == 54) {
    float row = floor(uv.y * (10.0 + u_paramB * 40.0));
    float shift = (hash(vec2(row, floor(t * 9.0))) - 0.5) * 0.18 * u_paramA;
    outCol = texture2D(u_tex, clamp(uv + vec2(shift, 0.0), 0.0, 1.0));
  } else if (u_fxId == 55) {
    float sortMask = step(u_paramA * 0.85, luma);
    vec4 streak = texture2D(u_tex, clamp(uv + vec2(0.0, sortMask * (0.04 + u_paramB * 0.14)), 0.0, 1.0));
    outCol = mix(src, streak, sortMask);
  } else if (u_fxId == 56) {
    vec2 cell = floor(uv * 90.0);
    float n = hash(cell + floor(t * 24.0));
    vec3 col = mix(vec3(n), vec3(hash(cell + 1.0), hash(cell + 2.0), hash(cell + 3.0)), u_paramB);
    outCol = vec4(mix(src.rgb, col, step(0.82 - u_paramA * 0.4, n) * 0.75), src.a);
  }
  // --- 7. Distorsión (57..59) ---
  else if (u_fxId == 57) {
    float f = 6.0 + u_paramB * 20.0;
    vec2 wuv = uv + vec2(sin(uv.y * f + t * 3.0), cos(uv.x * f - t * 2.4)) * 0.035 * u_paramA;
    outCol = texture2D(u_tex, clamp(wuv, 0.0, 1.0));
  } else if (u_fxId == 58) {
    vec2 p = uv - 0.5;
    float r = length(p);
    float rad = 0.25 + u_paramB * 0.45;
    float f = smoothstep(rad, 0.0, r);
    vec2 buv = p * (1.0 - f * (u_paramA - 0.2) * 0.9) + 0.5;
    outCol = texture2D(u_tex, clamp(buv, 0.0, 1.0));
  } else if (u_fxId == 59) {
    float sc = 4.0 + u_paramB * 14.0;
    vec2 disp = vec2(fbm(uv * sc + t * 0.4) - 0.5, fbm(uv * sc + 9.2 - t * 0.35) - 0.5) * 0.12 * u_paramA;
    outCol = texture2D(u_tex, clamp(uv + disp, 0.0, 1.0));
  }

  vec3 blended = fxBlend(src.rgb, outCol.rgb, u_blendMode);
  gl_FragColor = mix(src, vec4(clamp(blended, 0.0, 1.0), outCol.a), clamp(u_amount, 0.0, 1.0));
}
`;

export const POST_FX_EXT_FRAGMENT_SHADER = `
precision highp float;
varying vec2 v_uv;

uniform sampler2D u_tex;
uniform sampler2D u_feedbackTex;
uniform int u_fxId;
uniform float u_amount;
uniform float u_paramA;
uniform float u_paramB;
uniform float u_time;
uniform float u_speed;
uniform int u_blendMode;
uniform vec2 u_resolution;
uniform vec4 u_audio;
uniform float u_beat;

${SHARED_FX_UTILS}

void main() {
  vec2 uv = v_uv;
  vec4 src = texture2D(u_tex, uv);
  vec4 outCol = src;
  float t = u_time * max(0.05, u_speed);
  vec2 px = 1.0 / max(u_resolution, vec2(1.0));
  float luma = dot(src.rgb, vec3(0.299, 0.587, 0.114));

  // --- 8. Partículas (0..6) ---
  if (u_fxId == 0) {
    // Polvo
    vec2 g = uv * (18.0 + u_paramA * 32.0) + vec2(t * 0.35, -t * 0.18);
    float h = hash(floor(g));
    float d = smoothstep(0.18 + u_paramB * 0.15, 0.02, length(fract(g) - 0.5)) * step(0.75, h);
    outCol = vec4(clamp(src.rgb + vec3(0.95, 0.92, 0.88) * d * 0.85, 0.0, 1.0), max(src.a, d * 0.6));
  } else if (u_fxId == 1) {
    // Chispas
    vec2 g = uv * (14.0 + u_paramA * 24.0) - vec2(sin(t) * 0.4, t * 2.2);
    float h = hash(floor(g));
    float sp = smoothstep(0.14, 0.0, length((fract(g) - 0.5) * vec2(1.0, 0.35))) * step(0.82, h);
    vec3 col = mix(vec3(1.0, 0.4, 0.08), vec3(1.0, 0.95, 0.65), u_paramB);
    outCol = vec4(clamp(src.rgb + col * sp * 1.4, 0.0, 1.0), max(src.a, sp * 0.85));
  } else if (u_fxId == 2) {
    // Confeti
    vec2 g = uv * (10.0 + u_paramA * 18.0) + vec2(sin(uv.y * 5.0 + t) * 0.3, t * 1.6);
    vec2 id = floor(g);
    float h = hash(id);
    vec2 f = fract(g) - 0.5;
    float chip = step(max(abs(f.x), abs(f.y) * 1.8), 0.16) * step(0.72, h);
    vec3 c = hueShiftRgb(vec3(1.0, 0.25, 0.2), h * (0.4 + u_paramB));
    outCol = vec4(mix(src.rgb, c, chip), max(src.a, chip));
  } else if (u_fxId == 3) {
    // Bokeh
    vec2 g = uv * (6.0 + u_paramB * 10.0) + vec2(t * 0.12, t * 0.08);
    float h = hash(floor(g));
    float r = 0.16 + u_paramA * 0.22;
    float b = smoothstep(r, r * 0.55, length(fract(g) - 0.5)) * step(0.62, h);
    outCol = vec4(clamp(src.rgb + vec3(1.0, 0.32, 0.24) * b * 0.55, 0.0, 1.0), max(src.a, b * 0.35));
  } else if (u_fxId == 4) {
    // Brasas
    vec2 g = uv * vec2(16.0, 10.0) - vec2(sin(t * 0.8 + uv.y * 4.0) * 0.5, t * (0.8 + u_paramA * 1.8));
    float h = hash(floor(g));
    float e = smoothstep(0.18, 0.02, length(fract(g) - 0.5)) * step(0.76, h);
    outCol = vec4(clamp(src.rgb + mix(vec3(1.0, 0.16, 0.04), vec3(1.0, 0.65, 0.1), u_paramB) * e * 1.2, 0.0, 1.0), max(src.a, e * 0.8));
  } else if (u_fxId == 5) {
    // Nieve
    vec2 g = uv * (14.0 + u_paramA * 22.0) + vec2(t * (u_paramB - 0.5) * 1.8, t * 1.3);
    float h = hash(floor(g));
    float flake = smoothstep(0.16, 0.03, length(fract(g) - 0.5)) * step(0.72, h);
    outCol = vec4(clamp(src.rgb + vec3(0.95, 0.98, 1.0) * flake * 0.95, 0.0, 1.0), max(src.a, flake * 0.8));
  } else if (u_fxId == 6) {
    // Lluvia
    vec2 ruv = vec2(uv.x + uv.y * (u_paramB - 0.5) * 0.4, uv.y);
    vec2 g = ruv * vec2(42.0 + u_paramA * 38.0, 8.0) + vec2(0.0, t * 8.0);
    float h = hash(floor(g));
    vec2 f = fract(g) - 0.5;
    float drop = smoothstep(0.08, 0.0, abs(f.x)) * smoothstep(0.45, 0.0, abs(f.y)) * step(0.74, h);
    outCol = vec4(clamp(src.rgb + vec3(0.75, 0.88, 1.0) * drop * 0.85, 0.0, 1.0), max(src.a, drop * 0.65));
  }
  // --- 9. Naturaleza (7..13) ---
  else if (u_fxId == 7) {
    float sm = fbm(uv * (3.0 + u_paramB * 4.0) - vec2(0.0, t * 0.45));
    float m = smoothstep(0.35, 0.85, sm) * u_paramA;
    outCol = vec4(mix(src.rgb, vec3(0.78, 0.8, 0.84), m * 0.7), max(src.a, m * 0.45));
  } else if (u_fxId == 8) {
    float fog = fbm(uv * 2.6 + vec2(t * 0.15, 0.0)) * smoothstep(u_paramB + 0.35, 0.0, uv.y) * u_paramA;
    outCol = vec4(mix(src.rgb, vec3(0.86, 0.88, 0.92), clamp(fog, 0.0, 0.85)), max(src.a, fog * 0.5));
  } else if (u_fxId == 9) {
    float cl = smoothstep(0.65 - u_paramA * 0.4, 0.88, fbm(uv * (2.5 + u_paramB * 3.0) + vec2(t * 0.12, 0.0)));
    outCol = vec4(mix(src.rgb, vec3(0.95, 0.96, 0.98), cl * 0.65), max(src.a, cl * 0.45));
  } else if (u_fxId == 10) {
    float fl = fbm(vec2(uv.x * (5.0 + u_paramB * 5.0), uv.y * 4.0 - t * 2.2));
    float flame = smoothstep(0.25, 0.85, fl + (1.0 - uv.y) * (0.4 + u_paramA * 0.55) - 0.45);
    vec3 fc = mix(vec3(0.95, 0.14, 0.04), vec3(1.0, 0.85, 0.25), flame);
    outCol = vec4(clamp(src.rgb + fc * flame * 0.95, 0.0, 1.0), max(src.a, flame * 0.8));
  } else if (u_fxId == 11) {
    vec2 wuv = uv + vec2(sin(uv.y * 18.0 + t * 2.5), cos(uv.x * 16.0 - t * 2.0)) * 0.014 * u_paramA;
    vec4 w = texture2D(u_tex, clamp(wuv, 0.0, 1.0));
    float caust = pow(vnoise(uv * 12.0 + t * 0.8), 3.0) * u_paramB * 0.55;
    outCol = vec4(clamp(w.rgb + vec3(0.2, 0.65, 0.95) * caust, 0.0, 1.0), w.a);
  } else if (u_fxId == 12) {
    vec2 g = uv * (8.0 + u_paramA * 10.0) + vec2(sin(uv.y * 4.0 + t) * u_paramB, t * 0.9);
    float h = hash(floor(g));
    vec2 f = fract(g) - 0.5;
    float leaf = smoothstep(0.22, 0.08, length(f * vec2(1.0, 1.8))) * step(0.78, h);
    outCol = vec4(mix(src.rgb, vec3(0.85, 0.42, 0.12), leaf), max(src.a, leaf * 0.9));
  } else if (u_fxId == 13) {
    float dust = fbm(uv * (6.0 + u_paramB * 8.0) - vec2(t * 2.4, t * 0.3)) * u_paramA;
    outCol = vec4(mix(src.rgb, vec3(0.84, 0.68, 0.45), clamp(dust * 0.75, 0.0, 0.8)), max(src.a, dust * 0.4));
  }
  // --- 10. Texturas (14..19) ---
  else if (u_fxId == 14) {
    float p = fbm(uv * (18.0 + u_paramA * 24.0));
    outCol = vec4(clamp(src.rgb * (0.82 + 0.36 * mix(0.5, p, u_paramB)), 0.0, 1.0), src.a);
  } else if (u_fxId == 15) {
    float pl = fbm(uv * (10.0 + u_paramA * 18.0));
    float crack = smoothstep(0.03, 0.0, abs(pl - 0.5)) * u_paramB;
    outCol = vec4(clamp(src.rgb * (0.85 + 0.25 * pl) - crack * 0.35, 0.0, 1.0), src.a);
  } else if (u_fxId == 16) {
    float brush = vnoise(vec2(uv.x * (6.0 + u_paramA * 14.0), uv.y * 140.0));
    float spec = pow(0.5 + 0.5 * sin(uv.x * 6.0 + uv.y * 3.0 + t * 0.8), 6.0) * u_paramB;
    outCol = vec4(clamp(src.rgb * (0.78 + 0.42 * brush) + vec3(spec * 0.35), 0.0, 1.0), src.a);
  } else if (u_fxId == 17) {
    vec2 cell = floor(uv * (10.0 + u_paramA * 24.0)) / (10.0 + u_paramA * 24.0);
    vec2 off = (vec2(hash(cell), hash(cell + 4.1)) - 0.5) * 0.045 * u_paramB;
    outCol = texture2D(u_tex, clamp(uv + off, 0.0, 1.0));
  } else if (u_fxId == 18) {
    float weave = (sin(uv.x * (120.0 + u_paramA * 160.0)) * sin(uv.y * (120.0 + u_paramA * 160.0))) * 0.5 + 0.5;
    outCol = vec4(clamp(src.rgb * (0.8 + 0.35 * mix(0.5, weave, u_paramB)), 0.0, 1.0), src.a);
  } else if (u_fxId == 19) {
    float org = fbm(uv * (6.0 + u_paramA * 18.0) + t * 0.12);
    outCol = vec4(clamp(src.rgb * (0.75 + 0.5 * mix(0.5, org, u_paramB)), 0.0, 1.0), src.a);
  }
  // --- 11. Transiciones (20..26) ---
  else if (u_fxId == 20) {
    float p = 0.5 + 0.5 * sin(t * 2.0 + u_paramA * TAU);
    outCol = vec4(src.rgb * p, src.a * p);
  } else if (u_fxId == 21) {
    float w = fract(t * 0.5 + u_paramA);
    float m = smoothstep(w - 0.02 - u_paramB * 0.1, w + 0.02 + u_paramB * 0.1, uv.x);
    outCol = vec4(src.rgb * m, src.a * m);
  } else if (u_fxId == 22) {
    float z = 1.0 + fract(t * 0.6) * 0.9 * u_paramA;
    outCol = texture2D(u_tex, clamp((uv - 0.5) / z + 0.5, 0.0, 1.0));
  } else if (u_fxId == 23) {
    float s = floor(uv.y * (14.0 + u_paramB * 30.0));
    float j = (hash(vec2(s, floor(t * 14.0))) - 0.5) * 0.25 * u_paramA;
    outCol = texture2D(u_tex, clamp(uv + vec2(j, 0.0), 0.0, 1.0));
  } else if (u_fxId == 24) {
    float p = pow(0.5 + 0.5 * sin(t * 2.2), 3.0);
    vec3 lc = hueShiftRgb(vec3(1.0, 0.3, 0.12), u_paramB);
    outCol = vec4(clamp(src.rgb + lc * p * u_paramA * 1.2, 0.0, 1.0), src.a);
  } else if (u_fxId == 25) {
    float bands = 4.0 + floor(u_paramA * 12.0);
    float m = step(0.5 + 0.45 * sin(t * 2.0), fract(uv.x * bands + uv.y * u_paramB));
    outCol = vec4(src.rgb * m, src.a * m);
  } else if (u_fxId == 26) {
    float fl = pow(0.5 + 0.5 * sin(t * (3.0 + u_paramB * 8.0)), 8.0) * u_paramA;
    outCol = vec4(clamp(src.rgb + vec3(fl), 0.0, 1.0), src.a);
  }
  // --- 12. Desenfoque (27..30) ---
  else if (u_fxId == 27) {
    vec2 r = (1.5 + u_paramA * 8.0) * px;
    vec4 acc = src * 0.24;
    acc += texture2D(u_tex, clamp(uv + vec2(r.x, 0.0), 0.0, 1.0)) * 0.12;
    acc += texture2D(u_tex, clamp(uv - vec2(r.x, 0.0), 0.0, 1.0)) * 0.12;
    acc += texture2D(u_tex, clamp(uv + vec2(0.0, r.y), 0.0, 1.0)) * 0.12;
    acc += texture2D(u_tex, clamp(uv - vec2(0.0, r.y), 0.0, 1.0)) * 0.12;
    acc += texture2D(u_tex, clamp(uv + r, 0.0, 1.0)) * 0.07;
    acc += texture2D(u_tex, clamp(uv - r, 0.0, 1.0)) * 0.07;
    acc += texture2D(u_tex, clamp(uv + vec2(r.x, -r.y), 0.0, 1.0)) * 0.07;
    acc += texture2D(u_tex, clamp(uv + vec2(-r.x, r.y), 0.0, 1.0)) * 0.07;
    outCol = acc;
  } else if (u_fxId == 28) {
    float ang = u_paramB * TAU;
    vec2 dir = vec2(cos(ang), sin(ang)) * (0.004 + u_paramA * 0.025);
    vec4 acc = src;
    for (int i = 1; i <= 6; i++) {
      acc += texture2D(u_tex, clamp(uv + dir * (float(i) / 6.0 - 0.5), 0.0, 1.0));
    }
    outCol = acc / 7.0;
  } else if (u_fxId == 29) {
    float band = smoothstep(0.08 + u_paramA * 0.18, 0.45, abs(uv.y - u_paramB));
    vec2 r = px * (1.0 + band * 10.0);
    vec4 b = (
      texture2D(u_tex, clamp(uv + vec2(r.x, 0.0), 0.0, 1.0)) +
      texture2D(u_tex, clamp(uv - vec2(r.x, 0.0), 0.0, 1.0)) +
      texture2D(u_tex, clamp(uv + vec2(0.0, r.y), 0.0, 1.0)) +
      texture2D(u_tex, clamp(uv - vec2(0.0, r.y), 0.0, 1.0))
    ) * 0.25;
    outCol = mix(src, b, band);
  } else if (u_fxId == 30) {
    float rad = (2.0 + u_paramA * 9.0) * px.x;
    vec4 acc = vec4(0.0);
    for (int i = 0; i < 8; i++) {
      float a = float(i) * (TAU / 8.0);
      vec4 s = texture2D(u_tex, clamp(uv + vec2(cos(a), sin(a)) * rad, 0.0, 1.0));
      acc += s + max(s - 0.65, 0.0) * u_paramB * 0.6;
    }
    outCol = clamp(acc / 8.0, 0.0, 1.0);
  }
  // --- 13. Movimiento (31..36) ---
  else if (u_fxId == 31) {
    float z = 1.0 + sin(t * 3.2) * 0.18 * u_paramA;
    outCol = texture2D(u_tex, clamp((uv - 0.5) / z + 0.5, 0.0, 1.0));
  } else if (u_fxId == 32) {
    float a = u_paramB > 0.5 ? t * u_paramA * 1.6 : sin(t * 1.5) * u_paramA * 1.4;
    vec2 p = mat2(cos(a), -sin(a), sin(a), cos(a)) * (uv - 0.5) + 0.5;
    outCol = texture2D(u_tex, clamp(p, 0.0, 1.0));
  } else if (u_fxId == 33) {
    vec2 off = vec2(sin(t * 2.2) * 0.08 * u_paramA, cos(t * 1.8) * 0.08 * u_paramB);
    outCol = texture2D(u_tex, clamp(uv + off, 0.0, 1.0));
  } else if (u_fxId == 34) {
    vec2 duv = fract(uv + vec2(t * 0.18 * (u_paramA - 0.5), t * 0.18 * (u_paramB - 0.5)));
    outCol = texture2D(u_tex, duv);
  } else if (u_fxId == 35) {
    vec2 off = vec2(cos(t * 1.8), sin(t * 1.8) * (0.4 + u_paramB * 0.6)) * 0.1 * u_paramA;
    outCol = texture2D(u_tex, clamp(uv + off, 0.0, 1.0));
  } else if (u_fxId == 36) {
    float b = abs(sin(t * 3.0)) * 0.14 * u_paramA;
    outCol = texture2D(u_tex, clamp(uv + vec2(0.0, -b), 0.0, 1.0));
  }
  // --- 14. Superposiciones (37..43) ---
  else if (u_fxId == 37) {
    float g = (hash(floor(uv * u_resolution / (1.0 + u_paramA * 2.0)) + floor(t * 24.0)) - 0.5) * (0.12 + u_paramB * 0.25);
    outCol = vec4(clamp(src.rgb + g, 0.0, 1.0), src.a);
  } else if (u_fxId == 38) {
    vec2 g = uv * (22.0 + u_paramA * 24.0);
    float d = smoothstep(0.12, 0.02, length(fract(g) - 0.5)) * step(0.84, hash(floor(g) + floor(t * 4.0)));
    outCol = vec4(clamp(src.rgb + vec3(d * (0.5 + u_paramB * 0.5)), 0.0, 1.0), src.a);
  } else if (u_fxId == 39) {
    float x = floor(uv.x * (60.0 + u_paramA * 80.0));
    float sc = step(0.96, hash(vec2(x, floor(t * (6.0 + u_paramB * 14.0)))));
    outCol = vec4(clamp(src.rgb + vec3(0.95, 0.9, 0.85) * sc * 0.55, 0.0, 1.0), src.a);
  } else if (u_fxId == 40) {
    float w = exp(-length((uv - vec2(0.5 + 0.35 * sin(t * 0.7), 0.5)) * vec2(1.1, 1.5)) * (3.0 - u_paramB * 1.5));
    vec3 lc = hueShiftRgb(vec3(1.0, 0.24, 0.12), u_paramA);
    outCol = vec4(clamp(src.rgb + lc * w * 0.85, 0.0, 1.0), max(src.a, w * 0.45));
  } else if (u_fxId == 41) {
    float v = smoothstep(0.98, 0.2 + u_paramB * 0.3, length(uv - 0.5) * (0.8 + u_paramA * 0.9));
    outCol = vec4(src.rgb * v, src.a);
  } else if (u_fxId == 42) {
    vec2 g = uv * (5.0 + u_paramA * 8.0) + vec2(t * 0.08, -t * 0.05);
    float h = hash(floor(g));
    float b = smoothstep(0.32, 0.14, length(fract(g) - 0.5)) * step(0.6, h);
    vec3 bc = mix(vec3(1.0, 0.65, 0.3), vec3(0.35, 0.78, 1.0), u_paramB);
    outCol = vec4(clamp(src.rgb + bc * b * 0.5, 0.0, 1.0), max(src.a, b * 0.3));
  } else if (u_fxId == 43) {
    float dirt = smoothstep(0.55, 0.9, fbm(uv * (6.0 + u_paramA * 8.0)));
    outCol = vec4(clamp(src.rgb + vec3(0.9, 0.85, 0.78) * dirt * (0.25 + luma * u_paramB), 0.0, 1.0), src.a);
  }
  // --- 15. Tiempo (44..49) ---
  else if (u_fxId == 44) {
    vec4 prev = texture2D(u_feedbackTex, uv);
    outCol = mix(src, prev, 0.55 + u_paramA * 0.4);
  } else if (u_fxId == 45) {
    float ramp = 0.5 + 0.5 * sin(t * (1.2 + u_paramA * 4.0));
    vec2 dir = (uv - 0.5) * 0.04 * ramp * u_paramB;
    outCol = (src + texture2D(u_tex, clamp(uv - dir, 0.0, 1.0)) + texture2D(u_tex, clamp(uv - dir * 2.0, 0.0, 1.0))) / 3.0;
  } else if (u_fxId == 46) {
    vec4 prev = texture2D(u_feedbackTex, uv);
    float hold = u_paramB > 0.4 ? 0.985 : (0.75 + u_paramA * 0.22);
    outCol = prev.a > 0.01 ? mix(src, prev, hold) : src;
  } else if (u_fxId == 47) {
    vec4 prev = texture2D(u_feedbackTex, vec2(1.0 - uv.x, uv.y));
    outCol = mix(src, prev, 0.45 + u_paramA * 0.4);
  } else if (u_fxId == 48) {
    float pulse = fract(t * (0.6 + u_paramB * 2.0));
    vec4 prev = texture2D(u_feedbackTex, clamp((uv - 0.5) * (1.0 - pulse * 0.05) + 0.5, 0.0, 1.0));
    outCol = mix(src, prev, 0.45 + u_paramA * 0.45);
  } else if (u_fxId == 49) {
    float hold = step(0.45, fract(t * (2.0 + u_paramA * 10.0)));
    vec4 prev = texture2D(u_feedbackTex, uv);
    outCol = prev.a > 0.01 ? mix(src, prev, hold * (0.6 + u_paramB * 0.38)) : src;
  }
  // --- 16. Estilizados (50..55) ---
  else if (u_fxId == 50) {
    float bands = max(2.0, floor(3.0 + (1.0 - u_paramB) * 6.0));
    vec3 q = floor(src.rgb * bands + 0.5) / bands;
    vec3 dx = texture2D(u_tex, uv + vec2(px.x * 2.0, 0.0)).rgb - texture2D(u_tex, uv - vec2(px.x * 2.0, 0.0)).rgb;
    vec3 dy = texture2D(u_tex, uv + vec2(0.0, px.y * 2.0)).rgb - texture2D(u_tex, uv - vec2(0.0, px.y * 2.0)).rgb;
    float ink = smoothstep(0.2, 0.55, length(dx) + length(dy)) * u_paramA;
    outCol = vec4(q * (1.0 - ink), src.a);
  } else if (u_fxId == 51) {
    vec3 dx = texture2D(u_tex, uv + vec2(px.x * 1.8, 0.0)).rgb - texture2D(u_tex, uv - vec2(px.x * 1.8, 0.0)).rgb;
    vec3 dy = texture2D(u_tex, uv + vec2(0.0, px.y * 1.8)).rgb - texture2D(u_tex, uv - vec2(0.0, px.y * 1.8)).rgb;
    float edge = clamp((length(dx) + length(dy)) * (2.0 + u_paramA * 4.0), 0.0, 1.0);
    vec3 paper = mix(vec3(0.95, 0.93, 0.88), vec3(0.12, 0.12, 0.14), u_paramB);
    vec3 ink = mix(vec3(0.08), vec3(0.96, 0.94, 0.9), u_paramB);
    outCol = vec4(mix(paper, ink, edge), src.a);
  } else if (u_fxId == 52) {
    float cells = mix(90.0, 28.0, u_paramA);
    vec2 cellUv = floor(uv * cells) / cells;
    vec2 sub = fract(uv * cells);
    vec4 c = texture2D(u_tex, cellUv);
    float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
    float glyph = step(abs(sub.x - 0.5), 0.12 + l * 0.32) * step(abs(sub.y - 0.5), 0.12 + l * 0.34);
    outCol = vec4(c.rgb * (0.3 + glyph * (0.9 + u_paramB * 0.6)), c.a);
  } else if (u_fxId == 53) {
    vec3 dx = texture2D(u_tex, uv + vec2(px.x * 2.0, 0.0)).rgb - texture2D(u_tex, uv - vec2(px.x * 2.0, 0.0)).rgb;
    vec3 dy = texture2D(u_tex, uv + vec2(0.0, px.y * 2.0)).rgb - texture2D(u_tex, uv - vec2(0.0, px.y * 2.0)).rgb;
    float e = smoothstep(u_paramB * 0.3, u_paramB * 0.3 + 0.25, length(dx) + length(dy));
    vec3 nc = normalize(src.rgb + vec3(0.25, 0.08, 0.08)) * e * (1.2 + u_paramA * 1.4);
    outCol = vec4(clamp(src.rgb * 0.25 + nc, 0.0, 1.0), max(src.a, e));
  } else if (u_fxId == 54) {
    vec2 off = vec2(fbm(uv * 8.0) - 0.5, fbm(uv * 8.0 + 5.2) - 0.5) * 0.015 * u_paramA;
    vec4 wc = texture2D(u_tex, clamp(uv + off, 0.0, 1.0));
    vec3 pig = floor(wc.rgb * 6.0) / 6.0;
    outCol = vec4(mix(wc.rgb, pig, 0.35 + u_paramB * 0.4), wc.a);
  } else if (u_fxId == 55) {
    float grid = mix(140.0, 24.0, u_paramA);
    vec4 p = texture2D(u_tex, floor(uv * grid) / grid);
    float pal = max(3.0, floor(4.0 + (1.0 - u_paramB) * 10.0));
    outCol = vec4(floor(p.rgb * pal + 0.5) / pal, p.a);
  }
  // --- 17. Reactivos al audio (56..60) ---
  else if (u_fxId == 56) {
    float bass = max(u_audio.y, 0.2 + 0.2 * sin(t * 4.0));
    float z = 1.0 + bass * 0.25 * u_paramA;
    vec4 p = texture2D(u_tex, clamp((uv - 0.5) / z + 0.5, 0.0, 1.0));
    float halo = smoothstep(0.35, 0.85, length(uv - 0.5)) * bass * u_paramB;
    outCol = vec4(clamp(p.rgb + vec3(1.0, 0.165, 0.102) * halo, 0.0, 1.0), p.a);
  } else if (u_fxId == 57) {
    float mid = max(u_audio.z, 0.25 + 0.2 * sin(t * 3.0));
    vec2 wuv = uv + vec2(0.0, sin(uv.x * (10.0 + u_paramB * 24.0) + t * 5.0) * 0.045 * mid * u_paramA);
    outCol = texture2D(u_tex, clamp(wuv, 0.0, 1.0));
  } else if (u_fxId == 58) {
    float bt = max(u_beat, pow(0.5 + 0.5 * sin(t * 5.0), 6.0));
    vec3 fc = hueShiftRgb(vec3(1.0, 0.25, 0.15), u_paramB);
    outCol = vec4(clamp(src.rgb + fc * bt * 0.8 * u_paramA, 0.0, 1.0), src.a);
  } else if (u_fxId == 59) {
    float vol = max(u_audio.x, 0.2 + 0.15 * sin(t * 3.5));
    float sc = 1.0 + vol * 0.35 * u_paramA;
    outCol = texture2D(u_tex, clamp((uv - 0.5) / sc + 0.5, 0.0, 1.0));
  } else if (u_fxId == 60) {
    float energy = max(u_audio.x + u_audio.w * 0.5, 0.25 + 0.2 * sin(t * 2.5));
    vec3 rot = hueShiftRgb(src.rgb, energy * u_paramA);
    outCol = vec4(clamp(mix(vec3(luma), rot, 0.8 + u_paramB * 0.9), 0.0, 1.0), src.a);
  }

  vec3 blended = fxBlend(src.rgb, outCol.rgb, u_blendMode);
  gl_FragColor = mix(src, vec4(clamp(blended, 0.0, 1.0), outCol.a), clamp(u_amount, 0.0, 1.0));
}
`;
