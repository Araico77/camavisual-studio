import type {
  AudioMetrics,
  HandMetrics,
  Layer,
  Scene,
  TransitionType,
} from '../types/visuals';
import type { GlobalAudioReactivityConfig } from '../types/audioReactivity';
import { DEFAULT_GLOBAL_AUDIO_CONFIG } from '../data/audioReactivityPresets';
import {
  sharedAudioReactivityEvaluator,
  type EvaluatedLayerAudioMod,
} from './audioReactivityEvaluator';
import { BLEND_MODES, EFFECTS_MAP, GENERATOR_MAP, createDefaultFlagConfig } from '../data/catalogs';
import { evaluateModulation, hexToRgbNorm } from '../utils/formatters';
import { assetUrl } from '../utils/assetUrl';
import { computeWebGLInverseHomography, isIdentityQuad } from '../utils/homography';
import {
  COLOR_MODE_INDEX,
  isBorderSupportedForGeometry,
  normalizeApariencia,
  parseColorToRgbNorm,
} from '../utils/apariencia';
import { SHADER_PACK_MAP, type ShaderPackItem } from '../data/shaderPacks';
import { renderPolygonToCanvas } from './polygonRenderer';
import { createDefaultObject3DConfig, renderObject3DToCanvas } from './mesh3dRenderer';
import {
  createFlagMeshVertices,
  FLAG_FRAGMENT_SHADER,
  FLAG_VERTEX_SHADER,
  POST_FX_CORE_FRAGMENT_SHADER,
  POST_FX_EXT_FRAGMENT_SHADER,
} from './postFxShaders';
import {
  BACKGROUND_FRAGMENT_SHADER,
  BLEND_FRAGMENT_SHADER,
  buildCustomGlslFragmentShader,
  buildPackFragmentShader,
  FULLSCREEN_VERTEX_SHADER,
  GENERATOR_FRAGMENT_SHADER,
  GENERATOR_INDEX,
  TRANSITION_FRAGMENT_SHADER,
  TRANSITION_INDEX,
} from './shaders';

interface FboTarget {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  width: number;
  height: number;
}

export interface CompositorRenderOptions {
  timeSec: number;
  bpm: number;
  audio: AudioMetrics;
  audioReactivity: number;
  globalAudioConfig?: GlobalAudioReactivityConfig;
  hand: HandMetrics;
  midiCC: Record<number, number>;
  masterOpacity: number;
  blackout: boolean;
  sceneA: Scene;
  sceneB?: Scene | null;
  transitionProgress?: number; // 1 = sceneA only, 0..1 = A -> B
  transitionType?: TransitionType;
  mediaResolver?: (layer: Layer) => TexImageSource | null;
  onShaderError?: (layerId: string, error: string | null) => void;
}

const BLEND_INDEX: Record<string, number> = Object.fromEntries(
  BLEND_MODES.map((m) => [m.id, m.index]),
);

export class WebGLCompositor {
  private canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext | WebGL2RenderingContext;
  private quadBuffer: WebGLBuffer;
  private flagMeshBuffer: WebGLBuffer;
  private flagVertexCount: number;
  private bgProgram: WebGLProgram;
  private genProgram: WebGLProgram;
  private fxProgram: WebGLProgram;
  private fxExtProgram: WebGLProgram;
  private flagProgram: WebGLProgram;
  private blendProgram: WebGLProgram;
  private transitionProgram: WebGLProgram;

  private fboLayer: FboTarget | null = null;
  private fboFxPing: FboTarget | null = null;
  private fboFxPong: FboTarget | null = null;
  private fboSceneA: FboTarget | null = null;
  private fboSceneB: FboTarget | null = null;
  private fboTemp: FboTarget | null = null;
  private feedbackFBOs = new Map<string, FboTarget>();

  private audioTex: WebGLTexture;
  private audioData = new Uint8Array(128 * 2);
  private mediaTex: WebGLTexture;
  private textCanvas: HTMLCanvasElement;
  private textCtx: CanvasRenderingContext2D | null;
  private customPrograms = new Map<string, { source: string; program: WebGLProgram | null; error: string | null }>();
  private packPrograms = new Map<string, WebGLProgram | null>();
  private packLogoTextures = new Map<
    string,
    { tex: WebGLTexture; width: number; height: number; ready: boolean }
  >();
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx =
      canvas.getContext('webgl2', { preserveDrawingBuffer: true, alpha: false, antialias: false }) ??
      canvas.getContext('webgl', { preserveDrawingBuffer: true, alpha: false, antialias: false });
    if (!ctx) {
      throw new Error('WebGL no disponible en este navegador.');
    }
    this.gl = ctx;

    const buf = this.gl.createBuffer();
    if (!buf) throw new Error('Error creando buffer WebGL.');
    this.quadBuffer = buf;
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.quadBuffer);
    this.gl.bufferData(
      this.gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      this.gl.STATIC_DRAW,
    );

    const flagVerts = createFlagMeshVertices(48, 28);
    this.flagVertexCount = flagVerts.length / 2;
    const fBuf = this.gl.createBuffer();
    if (!fBuf) throw new Error('Error creando malla de bandera WebGL.');
    this.flagMeshBuffer = fBuf;
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.flagMeshBuffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, flagVerts, this.gl.STATIC_DRAW);

    this.bgProgram = this.compileProgram(FULLSCREEN_VERTEX_SHADER, BACKGROUND_FRAGMENT_SHADER);
    this.genProgram = this.compileProgram(FULLSCREEN_VERTEX_SHADER, GENERATOR_FRAGMENT_SHADER);
    this.fxProgram = this.compileProgram(FULLSCREEN_VERTEX_SHADER, POST_FX_CORE_FRAGMENT_SHADER);
    this.fxExtProgram = this.compileProgram(FULLSCREEN_VERTEX_SHADER, POST_FX_EXT_FRAGMENT_SHADER);
    this.flagProgram = this.compileProgram(FLAG_VERTEX_SHADER, FLAG_FRAGMENT_SHADER);
    this.blendProgram = this.compileProgram(FULLSCREEN_VERTEX_SHADER, BLEND_FRAGMENT_SHADER);
    this.transitionProgram = this.compileProgram(FULLSCREEN_VERTEX_SHADER, TRANSITION_FRAGMENT_SHADER);

    this.audioTex = this.createLinearTexture();
    this.mediaTex = this.createLinearTexture();

    this.textCanvas = document.createElement('canvas');
    this.textCanvas.width = 1024;
    this.textCanvas.height = 576;
    this.textCtx = this.textCanvas.getContext('2d');
  }

  private compileShader(type: number, source: string): WebGLShader {
    const shader = this.gl.createShader(type);
    if (!shader) throw new Error('No se pudo crear shader WebGL.');
    this.gl.shaderSource(shader, source);
    this.gl.compileShader(shader);
    if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
      const log = this.gl.getShaderInfoLog(shader) || 'Error de compilación GLSL';
      this.gl.deleteShader(shader);
      throw new Error(`[WebGL Shader Error: ${log.trim()}]`);
    }
    return shader;
  }

  private compileProgram(vsSrc: string, fsSrc: string): WebGLProgram {
    const vs = this.compileShader(this.gl.VERTEX_SHADER, vsSrc);
    const fs = this.compileShader(this.gl.FRAGMENT_SHADER, fsSrc);
    const prog = this.gl.createProgram();
    if (!prog) throw new Error('No se pudo crear programa WebGL.');
    this.gl.attachShader(prog, vs);
    this.gl.attachShader(prog, fs);
    this.gl.linkProgram(prog);
    this.gl.deleteShader(vs);
    this.gl.deleteShader(fs);
    if (!this.gl.getProgramParameter(prog, this.gl.LINK_STATUS)) {
      const log = this.gl.getProgramInfoLog(prog) || 'Error enlazando shader';
      this.gl.deleteProgram(prog);
      throw new Error(`[WebGL Shader Error: ${log.trim()}]`);
    }
    return prog;
  }

  private createLinearTexture(): WebGLTexture {
    const gl = this.gl;
    const tex = gl.createTexture();
    if (!tex) throw new Error('No se pudo crear textura WebGL.');
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  private createFbo(width: number, height: number): FboTarget {
    const gl = this.gl;
    const tex = this.createLinearTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

    const fbo = gl.createFramebuffer();
    if (!fbo) throw new Error('No se pudo crear framebuffer.');
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fbo, tex, width, height };
  }

  private deleteFbo(target: FboTarget | null): void {
    if (!target) return;
    this.gl.deleteFramebuffer(target.fbo);
    this.gl.deleteTexture(target.tex);
  }

  private ensureFbos(width: number, height: number): void {
    if (this.fboSceneA && this.fboSceneA.width === width && this.fboSceneA.height === height) {
      return;
    }
    this.deleteFbo(this.fboLayer);
    this.deleteFbo(this.fboFxPing);
    this.deleteFbo(this.fboFxPong);
    this.deleteFbo(this.fboSceneA);
    this.deleteFbo(this.fboSceneB);
    this.deleteFbo(this.fboTemp);
    for (const fb of this.feedbackFBOs.values()) {
      this.deleteFbo(fb);
    }
    this.feedbackFBOs.clear();

    this.fboLayer = this.createFbo(width, height);
    this.fboFxPing = this.createFbo(width, height);
    this.fboFxPong = this.createFbo(width, height);
    this.fboSceneA = this.createFbo(width, height);
    this.fboSceneB = this.createFbo(width, height);
    this.fboTemp = this.createFbo(width, height);
  }

  private bindQuad(program: WebGLProgram): void {
    const gl = this.gl;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    const loc = gl.getAttribLocation(program, 'a_pos');
    if (loc >= 0) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    }
  }

  private uploadAudioTexture(audio: AudioMetrics): void {
    const gl = this.gl;
    for (let i = 0; i < 128; i++) {
      this.audioData[i] = audio.bins[i] ?? 0;
      this.audioData[128 + i] = audio.waveform[i] ?? 128;
    }
    gl.bindTexture(gl.TEXTURE_2D, this.audioTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 128, 2, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, this.audioData);
  }

  private renderTextToCanvas(layer: Layer, width: number, height: number): HTMLCanvasElement {
    if (this.textCanvas.width !== width || this.textCanvas.height !== height) {
      this.textCanvas.width = Math.max(256, width);
      this.textCanvas.height = Math.max(256, height);
    }
    const ctx = this.textCtx;
    if (!ctx) return this.textCanvas;
    ctx.clearRect(0, 0, this.textCanvas.width, this.textCanvas.height);

    const cfg = layer.textConfig;
    if (!cfg || !cfg.content.trim()) return this.textCanvas;

    const scaledSize = Math.round((cfg.fontSize / 1080) * this.textCanvas.height);
    const weight = cfg.bold ? '900' : '400';
    const style = cfg.italic ? 'italic' : 'normal';
    ctx.font = `${style} ${weight} ${Math.max(14, scaledSize)}px ${cfg.fontFamily}`;
    ctx.textAlign = cfg.align;
    ctx.textBaseline = 'middle';

    const lines = cfg.content.split('\n');
    const lineHeight = Math.max(18, scaledSize * 1.15);
    const totalH = lines.length * lineHeight;
    const x =
      cfg.align === 'left'
        ? this.textCanvas.width * 0.08
        : cfg.align === 'right'
          ? this.textCanvas.width * 0.92
          : this.textCanvas.width * 0.5;
    const startY = this.textCanvas.height * 0.5 - totalH * 0.5 + lineHeight * 0.5;

    lines.forEach((line, idx) => {
      const y = startY + idx * lineHeight;
      if (cfg.strokeWidth > 0) {
        ctx.strokeStyle = cfg.strokeColor;
        ctx.lineWidth = cfg.strokeWidth;
        ctx.strokeText(line, x, y);
      }
      ctx.fillStyle = cfg.color;
      ctx.fillText(line, x, y);
    });
    return this.textCanvas;
  }

  private getOrCompileCustomProgram(layer: Layer, onShaderError?: (layerId: string, error: string | null) => void): WebGLProgram | null {
    const src = layer.customGlsl ?? '';
    const cached = this.customPrograms.get(layer.id);
    if (cached && cached.source === src) {
      return cached.program;
    }
    if (cached?.program) {
      this.gl.deleteProgram(cached.program);
    }
    try {
      const prog = this.compileProgram(FULLSCREEN_VERTEX_SHADER, buildCustomGlslFragmentShader(src));
      this.customPrograms.set(layer.id, { source: src, program: prog, error: null });
      onShaderError?.(layer.id, null);
      return prog;
    } catch (err) {
      const msg = err instanceof Error ? err.message : '[WebGL Shader Error: Error compilando GLSL]';
      this.customPrograms.set(layer.id, { source: src, program: null, error: msg });
      onShaderError?.(layer.id, msg);
      return null;
    }
  }

  private renderSceneToFbo(
    scene: Scene,
    target: FboTarget,
    opts: CompositorRenderOptions,
    width: number,
    height: number,
  ): void {
    const gl = this.gl;
    if (!this.fboLayer || !this.fboFxPing || !this.fboFxPong || !this.fboTemp) return;

    // 1. Background pass into target
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    gl.viewport(0, 0, width, height);
    this.bindQuad(this.bgProgram);
    const bgMode = scene.background.mode === 'linear' ? 1 : scene.background.mode === 'radial' ? 2 : 0;
    gl.uniform1i(gl.getUniformLocation(this.bgProgram, 'u_mode'), bgMode);
    gl.uniform3fv(gl.getUniformLocation(this.bgProgram, 'u_color1'), hexToRgbNorm(scene.background.color1));
    gl.uniform3fv(gl.getUniformLocation(this.bgProgram, 'u_color2'), hexToRgbNorm(scene.background.color2));
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // 2. Render layers bottom-to-top (layers[0] is foreground top, matching "arriba = primer plano")
    const visibleLayers = [...scene.layers].reverse().filter((l) => l.visible);

    const globalAudioCfg = opts.globalAudioConfig ?? DEFAULT_GLOBAL_AUDIO_CONFIG;

    for (const layer of visibleLayers) {
      const arMod: EvaluatedLayerAudioMod = sharedAudioReactivityEvaluator.evaluateLayer(
        layer,
        opts.audio,
        globalAudioCfg,
        opts.timeSec,
        opts.bpm,
      );
      // STRICT RULE: If master is OFF, NO layer reacts to audio; per-layer reactivity only applies when enabled
      const audioOn =
        globalAudioCfg.masterEnabled &&
        scene.audioEnabled &&
        layer.audioEnabled &&
        Boolean(layer.audioReactivity?.enabled);

      const evalP = (key: keyof Layer['params'], min: number, max: number) =>
        evaluateModulation(
          layer.params[key],
          min,
          max,
          layer.modulations[key],
          opts.timeSec,
          opts.bpm,
          opts.audio,
          audioOn,
          opts.audioReactivity,
          opts.hand,
          opts.midiCC,
        );

      const baseSpeed = evalP('speed', 0, 3);
      const baseScale = evalP('scale', 0.2, 4);
      const baseDensity = evalP('density', 0.1, 2);
      const baseIntensity = evalP('intensity', 0, 2);
      const baseDistortion = evalP('distortion', 0, 2);
      const baseColorShift = evalP('colorShift', 0, 1);

      const speed = Math.max(0, Math.min(4, baseSpeed + arMod.speed * 1.6 + arMod.frequency * 0.8));
      const scale = Math.max(0.15, Math.min(4.5, baseScale + arMod.zoom * 0.8 + arMod.particleSize * 0.6));
      const density = Math.max(0.1, Math.min(3, baseDensity + arMod.density * 0.9 + arMod.particles * 0.9));
      const intensity = Math.max(
        0,
        Math.min(
          2.4,
          baseIntensity +
            arMod.brightness * 0.9 +
            arMod.emission * 0.9 +
            arMod.contrast * 0.4 +
            arMod.glow * 0.6 +
            arMod.pulse * 0.45,
        ),
      );
      const distortion = Math.max(
        0,
        Math.min(
          2.4,
          baseDistortion +
            arMod.distortion * 1.1 +
            arMod.noise * 0.7 +
            arMod.turbulence * 0.8 +
            arMod.refraction * 0.7 +
            arMod.wireframe * 0.9 +
            arMod.blur * 0.4,
        ),
      );
      const colorShift =
        (baseColorShift + arMod.hue * 0.8 + arMod.dispersion * 0.5 + arMod.phase * 0.35 + arMod.saturation * 0.15) %
        1;

      const shakeX = arMod.shake > 0.001 ? Math.sin(opts.timeSec * 47.0) * arMod.shake * 0.08 : 0;
      const shakeY = arMod.shake > 0.001 ? Math.cos(opts.timeSec * 53.0) * arMod.shake * 0.08 : 0;
      const orbitX = arMod.orbit > 0.001 ? Math.cos(opts.timeSec * 2.2) * arMod.orbit * 0.28 : 0;
      const orbitY = arMod.orbit > 0.001 ? Math.sin(opts.timeSec * 2.2) * arMod.orbit * 0.28 : 0;
      const driftX = arMod.drift > 0.001 ? Math.sin(opts.timeSec * 0.9) * arMod.drift * 0.22 : 0;
      const driftY = arMod.drift > 0.001 ? Math.cos(opts.timeSec * 0.7) * arMod.drift * 0.16 : 0;

      const effOffsetX =
        layer.transform.x + arMod.posX * 0.55 + arMod.displacement * 0.35 + arMod.uvOffset * 0.35 + shakeX + orbitX + driftX;
      const effOffsetY =
        layer.transform.y + arMod.posY * 0.55 + arMod.uvOffset * 0.2 + shakeY + orbitY + driftY;
      const effLayerScale = Math.max(
        0.08,
        layer.transform.layerScale * (1 + arMod.scale * 0.5 + arMod.pulse * 0.32 + arMod.amplitude * 0.25),
      );
      const effContentScale = Math.max(0.08, layer.transform.contentScale * (1 + arMod.zoom * 0.55));
      const effRotation = layer.transform.rotation + arMod.rotation * 120;
      const effBoxW = Math.max(0.1, (layer.transform.width ?? 1) * (1 + arMod.scaleX * 0.55));
      const effBoxH = Math.max(0.1, (layer.transform.height ?? 1) * (1 + arMod.scaleY * 0.55));
      const effSkewX = (layer.transform.skewX ?? 0) + arMod.skewX * 32 + arMod.cornerDeform * 24;
      const effSkewY = (layer.transform.skewY ?? 0) + arMod.skewY * 32 - arMod.cornerDeform * 18;
      const effTiltX = layer.perspective.tiltX + arMod.perspective * 28;
      const effTiltY = layer.perspective.tiltY + arMod.perspective * 18;
      const effDepth = Math.min(1, layer.perspective.depth + arMod.perspective * 0.5);
      const effOpacity = Math.max(
        0,
        Math.min(1, layer.perspective.opacity * (arMod.opacity > 0 ? Math.min(1, 0.25 + arMod.opacity) : 1) * (1 + arMod.blendMix * 0.3)),
      );
      const effTime = opts.timeSec + arMod.phase * 2.5 + arMod.force * 0.4;

      const cA = hexToRgbNorm(layer.palette[0] ?? '#00f5ff');
      const cB = hexToRgbNorm(layer.palette[1] ?? '#7c3aed');
      const cC = hexToRgbNorm(layer.palette[2] ?? '#ff0080');
      const cD = hexToRgbNorm(layer.palette[3] ?? '#06b6d4');

      // Adjustment layer applies its FX + global apariencia directly to the accumulated scene target
      if (layer.generator === 'adjustment') {
        let srcFbo = target;
        let dstFbo = this.fboFxPing;
        const apAdj = normalizeApariencia(
          layer.apariencia,
          layer.generator,
          GENERATOR_MAP[layer.generator]?.category ?? 'Cámaras, Media y Custom',
          layer.name,
        );
        const adjNeedsApariencia =
          apAdj.modoColor !== 'original' ||
          Math.abs(apAdj.intensidadColor - 1) > 0.001 ||
          (apAdj.borde.soportado && apAdj.borde.activo && apAdj.borde.grosor > 0);
        if (adjNeedsApariencia) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, dstFbo.fbo);
          gl.viewport(0, 0, width, height);
          this.bindQuad(this.genProgram);
          gl.uniform1i(gl.getUniformLocation(this.genProgram, 'u_genId'), 44);
          gl.uniform2f(gl.getUniformLocation(this.genProgram, 'u_resolution'), width, height);
          gl.uniform1f(gl.getUniformLocation(this.genProgram, 'u_time'), opts.timeSec);
          gl.uniform2f(gl.getUniformLocation(this.genProgram, 'u_offset'), 0, 0);
          gl.uniform1f(gl.getUniformLocation(this.genProgram, 'u_layerScale'), 1);
          gl.uniform1f(gl.getUniformLocation(this.genProgram, 'u_contentScale'), 1);
          gl.uniform1f(gl.getUniformLocation(this.genProgram, 'u_rotation'), 0);
          gl.uniform2f(gl.getUniformLocation(this.genProgram, 'u_boxScale'), 1, 1);
          gl.uniform2f(gl.getUniformLocation(this.genProgram, 'u_skew'), 0, 0);
          gl.uniform1i(gl.getUniformLocation(this.genProgram, 'u_useQuad'), 0);
          gl.uniformMatrix3fv(
            gl.getUniformLocation(this.genProgram, 'u_invHomography'),
            false,
            new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]),
          );
          gl.uniform3f(gl.getUniformLocation(this.genProgram, 'u_perspective'), 0, 0, 0);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, srcFbo.tex);
          gl.uniform1i(gl.getUniformLocation(this.genProgram, 'u_mediaTex'), 1);
          gl.uniform1i(gl.getUniformLocation(this.genProgram, 'u_hasMedia'), 1);
          this.bindAparienciaUniforms(this.genProgram, layer, arMod);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
          srcFbo = dstFbo;
          dstFbo = this.fboFxPong;
        }
        for (const fx of layer.fx.filter((f) => f.enabled)) {
          this.applyPostFx(srcFbo, dstFbo, layer.id, fx, opts, audioOn, width, height);
          const swap = srcFbo === target ? this.fboFxPong : srcFbo;
          srcFbo = dstFbo;
          dstFbo = swap;
        }
        if (srcFbo !== target) {
          this.blendTargets(target, srcFbo, this.fboTemp, 0, layer.perspective.opacity, width, height);
          this.copyTarget(this.fboTemp, target, width, height);
        }
        continue;
      }

      // Render layer generator into fboLayer
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboLayer.fbo);
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const packItem: ShaderPackItem | undefined = SHADER_PACK_MAP[layer.generator];
      if (layer.generator === 'custom') {
        const customProg = this.getOrCompileCustomProgram(layer, opts.onShaderError);
        if (customProg) {
          this.bindQuad(customProg);
          gl.uniform1f(gl.getUniformLocation(customProg, 'u_time'), opts.timeSec);
          gl.uniform2f(gl.getUniformLocation(customProg, 'u_resolution'), width, height);
          gl.uniform4f(
            gl.getUniformLocation(customProg, 'u_audio'),
            audioOn ? opts.audio.volume * opts.audioReactivity : 0,
            audioOn ? opts.audio.bass * opts.audioReactivity : 0,
            audioOn ? opts.audio.mid * opts.audioReactivity : 0,
            audioOn ? opts.audio.treble * opts.audioReactivity : 0,
          );
          gl.uniform1f(gl.getUniformLocation(customProg, 'u_beat'), audioOn ? opts.audio.beat * opts.audioReactivity : 0);
          gl.uniform1f(gl.getUniformLocation(customProg, 'u_speed'), speed);
          gl.uniform1f(gl.getUniformLocation(customProg, 'u_scale'), scale);
          gl.uniform1f(gl.getUniformLocation(customProg, 'u_density'), density);
          gl.uniform1f(gl.getUniformLocation(customProg, 'u_intensity'), intensity);
          gl.uniform1f(gl.getUniformLocation(customProg, 'u_distortion'), distortion);
          gl.uniform3fv(gl.getUniformLocation(customProg, 'u_colorA'), cA);
          gl.uniform3fv(gl.getUniformLocation(customProg, 'u_colorB'), cB);
          gl.uniform3fv(gl.getUniformLocation(customProg, 'u_colorC'), cC);
          this.bindAparienciaUniforms(customProg, layer);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
      } else if (packItem) {
        const packProg = this.getOrCompilePackProgram(packItem);
        if (packProg) {
          this.bindQuad(packProg);
          // Studio free-transform & homography uniforms
          gl.uniform2f(gl.getUniformLocation(packProg, '_pk_res'), width, height);
          gl.uniform2f(gl.getUniformLocation(packProg, '_pk_offset'), effOffsetX, effOffsetY);
          gl.uniform1f(gl.getUniformLocation(packProg, '_pk_layerScale'), effLayerScale);
          gl.uniform1f(gl.getUniformLocation(packProg, '_pk_contentScale'), effContentScale);
          gl.uniform1f(gl.getUniformLocation(packProg, '_pk_rotation'), (effRotation * Math.PI) / 180);
          gl.uniform2f(gl.getUniformLocation(packProg, '_pk_boxScale'), effBoxW, effBoxH);
          gl.uniform2f(
            gl.getUniformLocation(packProg, '_pk_skew'),
            Math.tan((effSkewX * Math.PI) / 180),
            Math.tan((effSkewY * Math.PI) / 180),
          );
          const useQuad = layer.transform.quad && !isIdentityQuad(layer.transform.quad);
          gl.uniform1i(gl.getUniformLocation(packProg, '_pk_useQuad'), useQuad ? 1 : 0);
          gl.uniformMatrix3fv(
            gl.getUniformLocation(packProg, '_pk_invHomography'),
            false,
            useQuad && layer.transform.quad
              ? computeWebGLInverseHomography(layer.transform.quad)
              : new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]),
          );
          gl.uniform3f(
            gl.getUniformLocation(packProg, '_pk_perspective'),
            effTiltX,
            effTiltY,
            effDepth,
          );
          const uIntLoc = gl.getUniformLocation(packProg, 'uIntensity');
          const uSpdLoc = gl.getUniformLocation(packProg, 'uSpeed');
          const uWireLoc = gl.getUniformLocation(packProg, 'uWireframe');
          const packTime = uSpdLoc ? effTime : effTime * Math.max(0.05, speed);
          gl.uniform1f(gl.getUniformLocation(packProg, 'uTime'), packTime);
          gl.uniform2f(gl.getUniformLocation(packProg, 'uResolution'), width, height);
          if (uSpdLoc) gl.uniform1f(uSpdLoc, Math.max(0.05, speed));
          if (uWireLoc) gl.uniform1f(uWireLoc, distortion > 0.65 || arMod.wireframe > 0.3 ? 1.0 : 0.0);
          if (uIntLoc) {
            gl.uniform1f(uIntLoc, Math.max(0.05, intensity));
            gl.uniform1f(gl.getUniformLocation(packProg, '_pk_intensity'), 1.0);
          } else {
            gl.uniform1f(gl.getUniformLocation(packProg, '_pk_intensity'), Math.max(0.05, intensity));
          }
          if (packItem.logoPath) {
            const logoRec = this.getOrLoadPackLogoTexture(packItem.logoPath);
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, logoRec.tex);
            gl.uniform1i(gl.getUniformLocation(packProg, 'uLogo'), 1);
            gl.uniform2f(
              gl.getUniformLocation(packProg, 'uLogoSize'),
              logoRec.ready ? logoRec.width : 512,
              logoRec.ready ? logoRec.height : 512,
            );
          }
          gl.uniform1f(gl.getUniformLocation(packProg, '_pk_colorShift'), colorShift);
          gl.uniform1i(gl.getUniformLocation(packProg, '_pk_dynamicColor'), layer.dynamicColor ? 1 : 0);
          gl.uniform1f(gl.getUniformLocation(packProg, '_pk_rawTime'), opts.timeSec);
          this.bindAparienciaUniforms(packProg, layer, arMod);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
      } else {
        this.bindQuad(this.genProgram);
        gl.uniform1i(gl.getUniformLocation(this.genProgram, 'u_genId'), GENERATOR_INDEX[layer.generator] ?? 0);
        gl.uniform1f(gl.getUniformLocation(this.genProgram, 'u_time'), effTime);
        gl.uniform2f(gl.getUniformLocation(this.genProgram, 'u_resolution'), width, height);
        gl.uniform4f(
          gl.getUniformLocation(this.genProgram, 'u_audio'),
          audioOn ? opts.audio.volume * opts.audioReactivity : 0,
          audioOn ? opts.audio.bass * opts.audioReactivity : 0,
          audioOn ? opts.audio.mid * opts.audioReactivity : 0,
          audioOn ? opts.audio.treble * opts.audioReactivity : 0,
        );
        gl.uniform1f(gl.getUniformLocation(this.genProgram, 'u_beat'), audioOn ? opts.audio.beat * opts.audioReactivity : 0);
        gl.uniform1f(gl.getUniformLocation(this.genProgram, 'u_speed'), speed);
        gl.uniform1f(gl.getUniformLocation(this.genProgram, 'u_scale'), scale);
        gl.uniform1f(gl.getUniformLocation(this.genProgram, 'u_density'), density);
        gl.uniform1f(gl.getUniformLocation(this.genProgram, 'u_intensity'), intensity);
        gl.uniform1f(gl.getUniformLocation(this.genProgram, 'u_distortion'), distortion);
        gl.uniform1f(gl.getUniformLocation(this.genProgram, 'u_colorShift'), colorShift);
        gl.uniform3fv(gl.getUniformLocation(this.genProgram, 'u_colorA'), cA);
        gl.uniform3fv(gl.getUniformLocation(this.genProgram, 'u_colorB'), cB);
        gl.uniform3fv(gl.getUniformLocation(this.genProgram, 'u_colorC'), cC);
        gl.uniform3fv(gl.getUniformLocation(this.genProgram, 'u_colorD'), cD);
        gl.uniform1i(gl.getUniformLocation(this.genProgram, 'u_dynamicColor'), layer.dynamicColor ? 1 : 0);
        gl.uniform2f(gl.getUniformLocation(this.genProgram, 'u_offset'), effOffsetX, effOffsetY);
        gl.uniform1f(gl.getUniformLocation(this.genProgram, 'u_layerScale'), effLayerScale);
        gl.uniform1f(gl.getUniformLocation(this.genProgram, 'u_contentScale'), effContentScale);
        gl.uniform1f(gl.getUniformLocation(this.genProgram, 'u_rotation'), (effRotation * Math.PI) / 180);
        gl.uniform2f(gl.getUniformLocation(this.genProgram, 'u_boxScale'), effBoxW, effBoxH);
        gl.uniform2f(
          gl.getUniformLocation(this.genProgram, 'u_skew'),
          Math.tan((effSkewX * Math.PI) / 180),
          Math.tan((effSkewY * Math.PI) / 180),
        );
        const useQuad = layer.transform.quad && !isIdentityQuad(layer.transform.quad);
        gl.uniform1i(gl.getUniformLocation(this.genProgram, 'u_useQuad'), useQuad ? 1 : 0);
        if (useQuad && layer.transform.quad) {
          gl.uniformMatrix3fv(
            gl.getUniformLocation(this.genProgram, 'u_invHomography'),
            false,
            computeWebGLInverseHomography(layer.transform.quad),
          );
        } else {
          gl.uniformMatrix3fv(
            gl.getUniformLocation(this.genProgram, 'u_invHomography'),
            false,
            new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]),
          );
        }
        gl.uniform3f(
          gl.getUniformLocation(this.genProgram, 'u_perspective'),
          effTiltX,
          effTiltY,
          effDepth,
        );

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.audioTex);
        gl.uniform1i(gl.getUniformLocation(this.genProgram, 'u_audioTex'), 0);

        let hasMedia = 0;
        let mediaAspect = 0;
        if (layer.generator === 'text') {
          const textSource = this.renderTextToCanvas(layer, width, height);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, this.mediaTex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textSource);
          hasMedia = 1;
        } else if (layer.generator === 'polygon' && layer.polygonConfig) {
          const w2 = Math.max(256, Math.min(1280, width));
          const h2 = Math.max(144, Math.min(720, height));
          if (this.textCanvas.width !== w2 || this.textCanvas.height !== h2) {
            this.textCanvas.width = w2;
            this.textCanvas.height = h2;
          }
          renderPolygonToCanvas(
            this.textCanvas,
            layer.polygonConfig,
            opts.timeSec * Math.max(0.05, speed),
            audioOn ? opts.audio.beat * opts.audioReactivity : 0,
          );
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, this.mediaTex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.textCanvas);
          hasMedia = 1;
        } else if (layer.generator === 'object3d') {
          const w2 = Math.max(256, Math.min(1280, width));
          const h2 = Math.max(144, Math.min(720, height));
          if (this.textCanvas.width !== w2 || this.textCanvas.height !== h2) {
            this.textCanvas.width = w2;
            this.textCanvas.height = h2;
          }
          renderObject3DToCanvas(
            this.textCanvas,
            layer.object3dConfig ?? createDefaultObject3DConfig(),
            opts.timeSec * Math.max(0.05, speed),
            audioOn ? opts.audio.beat * opts.audioReactivity : 0,
          );
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, this.mediaTex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.textCanvas);
          hasMedia = 1;
        } else if (
          layer.generator === 'image' ||
          layer.generator === 'video' ||
          layer.generator === 'webcam' ||
          layer.generator === 'screenCapture' ||
          layer.generator === 'audienceCam'
        ) {
          const source = opts.mediaResolver?.(layer) ?? null;
          if (source) {
            try {
              if (source instanceof HTMLVideoElement && source.videoWidth > 0 && source.videoHeight > 0) {
                mediaAspect = source.videoWidth / source.videoHeight;
              } else if (source instanceof HTMLImageElement && source.naturalWidth > 0 && source.naturalHeight > 0) {
                mediaAspect = source.naturalWidth / source.naturalHeight;
              } else if (source instanceof HTMLCanvasElement && source.width > 0 && source.height > 0) {
                mediaAspect = source.width / source.height;
              } else if (typeof ImageBitmap !== 'undefined' && source instanceof ImageBitmap && source.width > 0 && source.height > 0) {
                mediaAspect = source.width / source.height;
              }
              gl.activeTexture(gl.TEXTURE1);
              gl.bindTexture(gl.TEXTURE_2D, this.mediaTex);
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
              hasMedia = 1;
            } catch {
              hasMedia = 0;
            }
          }
        }
        gl.uniform1i(gl.getUniformLocation(this.genProgram, 'u_mediaTex'), 1);
        gl.uniform1i(gl.getUniformLocation(this.genProgram, 'u_hasMedia'), hasMedia);
        gl.uniform1f(gl.getUniformLocation(this.genProgram, 'u_mediaAspect'), mediaAspect);
        gl.uniform1i(gl.getUniformLocation(this.genProgram, 'u_mediaFitMode'), layer.mediaFit === 'cover' ? 1 : 0);
        this.bindAparienciaUniforms(this.genProgram, layer, arMod);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }

      // Post-FX ping-pong chain for layer
      let layerOutput = this.fboLayer;
      let ping = this.fboFxPing;
      let pong = this.fboFxPong;
      for (const fx of layer.fx.filter((f) => f.enabled)) {
        this.applyPostFx(layerOutput, ping, layer.id, fx, opts, audioOn, width, height);
        layerOutput = ping;
        const nextPing = pong;
        pong = ping;
        ping = nextPing;
      }

      // Blend layerOutput onto scene target via fboTemp
      const blendIdx = BLEND_INDEX[layer.blendMode] ?? 0;
      this.blendTargets(target, layerOutput, this.fboTemp, blendIdx, effOpacity, width, height);
      this.copyTarget(this.fboTemp, target, width, height);
    }
  }

  private applyPostFx(
    src: FboTarget,
    dst: FboTarget,
    layerId: string,
    fx: Layer['fx'][number],
    opts: CompositorRenderOptions,
    audioOn: boolean,
    width: number,
    height: number,
  ): void {
    const gl = this.gl;
    const meta = EFFECTS_MAP[fx.type];
    if (!meta) {
      // Safe fallback for unknown/unsupported FX types
      this.copyTarget(src, dst, width, height);
      return;
    }

    // Dedicated single-mesh 3D cloth Flag Wave pass (ZERO ghost/double image!)
    if (meta.shaderGroup === 'flag') {
      const cfg = { ...createDefaultFlagConfig(), ...(fx.flagConfig ?? {}) };
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(this.flagProgram);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.flagMeshBuffer);
      const uvLoc = gl.getAttribLocation(this.flagProgram, 'a_uv');
      if (uvLoc >= 0) {
        gl.enableVertexAttribArray(uvLoc);
        gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 0, 0);
      }

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src.tex);
      gl.uniform1i(gl.getUniformLocation(this.flagProgram, 'u_tex'), 0);
      gl.uniform1f(gl.getUniformLocation(this.flagProgram, 'u_time'), opts.timeSec);
      gl.uniform1f(gl.getUniformLocation(this.flagProgram, 'u_windStrength'), cfg.windStrength);
      gl.uniform1f(
        gl.getUniformLocation(this.flagProgram, 'u_windDirRad'),
        (cfg.windDirection * Math.PI) / 180,
      );
      gl.uniform1f(gl.getUniformLocation(this.flagProgram, 'u_speed'), cfg.speed * (fx.speed ?? 1));
      gl.uniform1f(gl.getUniformLocation(this.flagProgram, 'u_turbulence'), cfg.turbulence);
      gl.uniform1f(gl.getUniformLocation(this.flagProgram, 'u_stiffness'), cfg.stiffness);
      gl.uniform1f(gl.getUniformLocation(this.flagProgram, 'u_amplitude'), cfg.amplitude);
      gl.uniform1f(gl.getUniformLocation(this.flagProgram, 'u_frequency'), cfg.frequency);
      gl.uniform1f(gl.getUniformLocation(this.flagProgram, 'u_damping'), cfg.damping);
      gl.uniform1f(gl.getUniformLocation(this.flagProgram, 'u_folds'), cfg.folds);
      gl.uniform1f(gl.getUniformLocation(this.flagProgram, 'u_amount'), fx.amount);

      gl.drawArrays(gl.TRIANGLES, 0, this.flagVertexCount);
      return;
    }

    const usesFeedback =
      fx.type === 'trails' ||
      fx.type === 'fx_time_slow_motion' ||
      fx.type === 'fx_time_freeze_frame' ||
      fx.type === 'fx_time_reverse' ||
      fx.type === 'fx_time_loop' ||
      fx.type === 'fx_time_stutter';

    let feedbackTarget = this.feedbackFBOs.get(layerId);
    if (usesFeedback && !feedbackTarget) {
      feedbackTarget = this.createFbo(width, height);
      this.feedbackFBOs.set(layerId, feedbackTarget);
    }

    const prog = meta.shaderGroup === 'ext' ? this.fxExtProgram : this.fxProgram;

    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
    gl.viewport(0, 0, width, height);
    this.bindQuad(prog);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(gl.getUniformLocation(prog, 'u_tex'), 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, feedbackTarget ? feedbackTarget.tex : src.tex);
    gl.uniform1i(gl.getUniformLocation(prog, 'u_feedbackTex'), 1);

    gl.uniform1i(gl.getUniformLocation(prog, 'u_fxId'), meta.shaderIndex);
    gl.uniform1f(gl.getUniformLocation(prog, 'u_amount'), fx.amount);
    gl.uniform1f(gl.getUniformLocation(prog, 'u_paramA'), fx.paramA);
    gl.uniform1f(gl.getUniformLocation(prog, 'u_paramB'), fx.paramB);
    gl.uniform1f(gl.getUniformLocation(prog, 'u_time'), opts.timeSec);
    gl.uniform1f(gl.getUniformLocation(prog, 'u_speed'), fx.speed ?? 1);
    gl.uniform1i(gl.getUniformLocation(prog, 'u_blendMode'), BLEND_INDEX[fx.blendMode ?? 'normal'] ?? 0);
    gl.uniform2f(gl.getUniformLocation(prog, 'u_resolution'), width, height);
    gl.uniform4f(
      gl.getUniformLocation(prog, 'u_audio'),
      audioOn ? opts.audio.volume * opts.audioReactivity : 0,
      audioOn ? opts.audio.bass * opts.audioReactivity : 0,
      audioOn ? opts.audio.mid * opts.audioReactivity : 0,
      audioOn ? opts.audio.treble * opts.audioReactivity : 0,
    );
    gl.uniform1f(gl.getUniformLocation(prog, 'u_beat'), audioOn ? opts.audio.beat * opts.audioReactivity : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    if (usesFeedback && feedbackTarget) {
      this.copyTarget(dst, feedbackTarget, width, height);
    }
  }

  private blendTargets(
    base: FboTarget,
    top: FboTarget,
    dst: FboTarget,
    blendModeIdx: number,
    opacity: number,
    width: number,
    height: number,
  ): void {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
    gl.viewport(0, 0, width, height);
    this.bindQuad(this.blendProgram);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, base.tex);
    gl.uniform1i(gl.getUniformLocation(this.blendProgram, 'u_base'), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, top.tex);
    gl.uniform1i(gl.getUniformLocation(this.blendProgram, 'u_top'), 1);
    gl.uniform1i(gl.getUniformLocation(this.blendProgram, 'u_blendMode'), blendModeIdx);
    gl.uniform1f(gl.getUniformLocation(this.blendProgram, 'u_opacity'), opacity);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  private copyTarget(src: FboTarget, dst: FboTarget, width: number, height: number): void {
    this.blendTargets(src, src, dst, 0, 1, width, height);
  }

  public isContextLost(): boolean {
    return this.disposed || this.gl.isContextLost();
  }

  public render(opts: CompositorRenderOptions): void {
    if (this.disposed || this.gl.isContextLost()) return;
    const width = Math.max(64, this.canvas.width);
    const height = Math.max(64, this.canvas.height);
    this.ensureFbos(width, height);
    this.uploadAudioTexture(opts.audio);

    if (!this.fboSceneA || !this.fboSceneB) return;

    const inTransition =
      opts.sceneB !== null &&
      opts.sceneB !== undefined &&
      opts.transitionProgress !== undefined &&
      opts.transitionProgress < 0.999;

    if (inTransition && opts.sceneB) {
      this.renderSceneToFbo(opts.sceneA, this.fboSceneA, opts, width, height);
      this.renderSceneToFbo(opts.sceneB, this.fboSceneB, opts, width, height);
    } else {
      this.renderSceneToFbo(opts.sceneA, this.fboSceneB, opts, width, height);
    }

    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    this.bindQuad(this.transitionProgram);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, inTransition ? this.fboSceneA.tex : this.fboSceneB.tex);
    gl.uniform1i(gl.getUniformLocation(this.transitionProgram, 'u_sceneA'), 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.fboSceneB.tex);
    gl.uniform1i(gl.getUniformLocation(this.transitionProgram, 'u_sceneB'), 1);

    const activeImpactScene = inTransition && opts.sceneB ? opts.sceneB : opts.sceneA;
    gl.uniform1i(
      gl.getUniformLocation(this.transitionProgram, 'u_transitionType'),
      TRANSITION_INDEX[opts.transitionType ?? 'crossfade'] ?? 0,
    );
    gl.uniform1f(gl.getUniformLocation(this.transitionProgram, 'u_progress'), inTransition ? (opts.transitionProgress ?? 1) : 1);
    gl.uniform1f(gl.getUniformLocation(this.transitionProgram, 'u_masterOpacity'), opts.masterOpacity);
    gl.uniform1i(gl.getUniformLocation(this.transitionProgram, 'u_blackout'), opts.blackout ? 1 : 0);
    gl.uniform3f(
      gl.getUniformLocation(this.transitionProgram, 'u_impact'),
      activeImpactScene.impact.bloom,
      activeImpactScene.impact.flash,
      activeImpactScene.impact.punch,
    );
    gl.uniform1f(gl.getUniformLocation(this.transitionProgram, 'u_beat'), opts.audio.beat * opts.audioReactivity);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  private bindAparienciaUniforms(
    program: WebGLProgram,
    layer: Layer,
    arMod?: EvaluatedLayerAudioMod,
  ): void {
    const gl = this.gl;
    const meta = GENERATOR_MAP[layer.generator];
    const ap = normalizeApariencia(
      layer.apariencia,
      layer.generator,
      meta?.category ?? 'Geometría y Líneas',
      meta?.label ?? layer.name,
    );
    const colA = parseColorToRgbNorm(ap.colorA, [1, 1, 1]);
    const colB = parseColorToRgbNorm(ap.colorB, [1, 1, 1]);
    const bordeCol = parseColorToRgbNorm(ap.borde.color, [1, 1, 1]);
    const dynBorderThick = ap.borde.grosor + (arMod?.lineThickness ?? 0) * 14;
    const dynBorderGlow = Math.min(1, ap.borde.brillo + (arMod?.glow ?? 0) * 0.7);
    const allowBorder =
      isBorderSupportedForGeometry(ap.geometria) &&
      ap.borde.soportado &&
      ap.borde.activo &&
      dynBorderThick > 0;

    const dynMezcla = Math.max(0, Math.min(1, ap.mezclaDegradado + (arMod?.colorMix ?? 0) * 0.75));
    const dynInt = Math.max(
      0,
      Math.min(
        2.5,
        ap.intensidadColor +
          (arMod?.brightness ?? 0) * 0.65 +
          (arMod?.emission ?? 0) * 0.55 +
          (arMod?.glow ?? 0) * 0.35,
      ),
    );

    const uColorALoc = gl.getUniformLocation(program, 'uColorA');
    const uColorBLoc = gl.getUniformLocation(program, 'uColorB');
    const uModoLoc = gl.getUniformLocation(program, 'uModoColor');
    const uAngLoc = gl.getUniformLocation(program, 'uAnguloDegradado');
    const uMezclaLoc = gl.getUniformLocation(program, 'uMezclaDegradado');
    const uIntLoc = gl.getUniformLocation(program, 'uIntensidadColor');
    const uBordeActLoc = gl.getUniformLocation(program, 'uBordeActivo');
    const uBordeColLoc = gl.getUniformLocation(program, 'uBordeColor');
    const uBordeGroLoc = gl.getUniformLocation(program, 'uBordeGrosor');
    const uBordeBriLoc = gl.getUniformLocation(program, 'uBordeBrillo');
    const uBordeRadLoc = gl.getUniformLocation(program, 'uBordeRadio');
    const uBordeSuaLoc = gl.getUniformLocation(program, 'uBordeSuavizado');
    const uBordeOpaLoc = gl.getUniformLocation(program, 'uBordeOpacidad');
    const uBordeRectLoc = gl.getUniformLocation(program, 'uBordeRect');

    if (uColorALoc) gl.uniform3f(uColorALoc, colA[0], colA[1], colA[2]);
    if (uColorBLoc) gl.uniform3f(uColorBLoc, colB[0], colB[1], colB[2]);
    if (uModoLoc) gl.uniform1i(uModoLoc, COLOR_MODE_INDEX[ap.modoColor] ?? 0);
    if (uAngLoc) gl.uniform1f(uAngLoc, (ap.anguloDegradado + (arMod?.hue ?? 0) * 180) % 360);
    if (uMezclaLoc) gl.uniform1f(uMezclaLoc, dynMezcla);
    if (uIntLoc) gl.uniform1f(uIntLoc, dynInt);

    if (uBordeActLoc) gl.uniform1i(uBordeActLoc, allowBorder ? 1 : 0);
    if (uBordeColLoc) gl.uniform3f(uBordeColLoc, bordeCol[0], bordeCol[1], bordeCol[2]);
    if (uBordeGroLoc) gl.uniform1f(uBordeGroLoc, allowBorder ? dynBorderThick : 0);
    if (uBordeBriLoc) gl.uniform1f(uBordeBriLoc, allowBorder ? dynBorderGlow : 0);
    if (uBordeRadLoc) gl.uniform1f(uBordeRadLoc, allowBorder ? ap.borde.radio : 0);
    if (uBordeSuaLoc) gl.uniform1f(uBordeSuaLoc, Math.max(0.5, ap.borde.suavizado));
    if (uBordeOpaLoc) gl.uniform1f(uBordeOpaLoc, ap.borde.opacidad);
    if (uBordeRectLoc) {
      // Inset perimeter slightly so border glow stays visible inside normalized [0..1] quad
      const half = ap.geometria === 'cuadrada' ? 0.42 : 0.46;
      gl.uniform4f(uBordeRectLoc, 0.5, 0.5, half, half);
    }
  }

  private getOrCompilePackProgram(pack: ShaderPackItem): WebGLProgram | null {
    if (this.gl.isContextLost()) {
      return null;
    }
    if (this.packPrograms.has(pack.id)) {
      return this.packPrograms.get(pack.id) ?? null;
    }
    try {
      const wrapped = buildPackFragmentShader(pack.fragmentSource, pack.premultiplied);
      const prog = this.compileProgram(FULLSCREEN_VERTEX_SHADER, wrapped);
      this.packPrograms.set(pack.id, prog);
      return prog;
    } catch (err) {
      // Never permanently poison the cache if the WebGL context was lost mid-compile
      if (!this.gl.isContextLost()) {
        console.error(`[Wow! Studio] Error compilando shader pack "${pack.id}":`, err);
        this.packPrograms.set(pack.id, null);
      }
      return null;
    }
  }

  private getOrLoadPackLogoTexture(logoPath: string) {
    const existing = this.packLogoTextures.get(logoPath);
    if (existing) return existing;
    const gl = this.gl;
    const tex = this.createLinearTexture();
    // Initialize 1x1 transparent pixel until PNG finishes loading
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    const rec = { tex, width: 512, height: 512, ready: false };
    this.packLogoTextures.set(logoPath, rec);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (this.disposed) return;
      rec.width = img.naturalWidth || 512;
      rec.height = img.naturalHeight || 512;
      gl.bindTexture(gl.TEXTURE_2D, rec.tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      rec.ready = true;
    };
    img.src = assetUrl(logoPath);
    return rec;
  }

  public dispose(releaseContext = false): void {
    if (this.disposed) return;
    this.disposed = true;
    const gl = this.gl;
    if (!gl.isContextLost()) {
      this.deleteFbo(this.fboLayer);
      this.deleteFbo(this.fboFxPing);
      this.deleteFbo(this.fboFxPong);
      this.deleteFbo(this.fboSceneA);
      this.deleteFbo(this.fboSceneB);
      this.deleteFbo(this.fboTemp);
      for (const fb of this.feedbackFBOs.values()) this.deleteFbo(fb);
      this.feedbackFBOs.clear();
      for (const entry of this.customPrograms.values()) {
        if (entry.program) gl.deleteProgram(entry.program);
      }
      this.customPrograms.clear();
      for (const prog of this.packPrograms.values()) {
        if (prog) gl.deleteProgram(prog);
      }
      this.packPrograms.clear();
      for (const logo of this.packLogoTextures.values()) {
        gl.deleteTexture(logo.tex);
      }
      this.packLogoTextures.clear();
      gl.deleteTexture(this.audioTex);
      gl.deleteTexture(this.mediaTex);
      gl.deleteBuffer(this.quadBuffer);
      gl.deleteBuffer(this.flagMeshBuffer);
      gl.deleteProgram(this.bgProgram);
      gl.deleteProgram(this.genProgram);
      gl.deleteProgram(this.fxProgram);
      gl.deleteProgram(this.fxExtProgram);
      gl.deleteProgram(this.flagProgram);
      gl.deleteProgram(this.blendProgram);
      gl.deleteProgram(this.transitionProgram);
      if (releaseContext) {
        try {
          gl.getExtension('WEBGL_lose_context')?.loseContext();
        } catch {
          // Ignore unsupported lose_context
        }
      }
    }
  }
}
