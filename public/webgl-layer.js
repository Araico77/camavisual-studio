/* Wow! Studio · webgl-layer.js
 * Motor WebGL1 (GLSL ES 1.00) con sistema global de apariencia (color, degradado, tinte)
 * y borde rectangular SDF con halo exterior, válido para todas las categorías del catálogo.
 * API coherente para capa individual y renderizador compartido (un único contexto WebGL1).
 */
(function (global) {
  'use strict';

  var VERTEX_SRC = [
    'attribute vec2 aPosition;',
    'varying vec2 v_uv;',
    'void main(){ v_uv = aPosition * 0.5 + 0.5; gl_Position = vec4(aPosition, 0.0, 1.0); }'
  ].join('\n');

  var COLOR_MODES = {
    original: 0,
    solido: 1,
    degradadoLineal: 2,
    degradadoRadial: 3,
    tinte: 4
  };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function parseColorToVec3(input, fallback) {
    var fb = fallback || [1, 1, 1];
    if (Array.isArray(input) && input.length >= 3) {
      return [
        clamp(Number(input[0]) || 0, 0, 1),
        clamp(Number(input[1]) || 0, 0, 1),
        clamp(Number(input[2]) || 0, 0, 1)
      ];
    }
    if (typeof input !== 'string') return fb;
    var clean = input.trim().replace(/^#/, '');
    if (clean.length === 3) {
      var r3 = parseInt(clean[0] + clean[0], 16);
      var g3 = parseInt(clean[1] + clean[1], 16);
      var b3 = parseInt(clean[2] + clean[2], 16);
      if (!isNaN(r3) && !isNaN(g3) && !isNaN(b3)) return [r3 / 255, g3 / 255, b3 / 255];
    } else if (clean.length === 6) {
      var num = parseInt(clean, 16);
      if (!isNaN(num)) return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
    }
    return fb;
  }

  function cloneApariencia(src) {
    var base = src || {};
    var borde = base.borde || {};
    var geo = base.geometria || 'organica';
    var soportado = geo === 'rectangular' || geo === 'cuadrada';
    return {
      modoColor: base.modoColor || 'original',
      colorA: base.colorA || '#ffffff',
      colorB: base.colorB || '#ffffff',
      anguloDegradado: typeof base.anguloDegradado === 'number' ? base.anguloDegradado : 0,
      mezclaDegradado: typeof base.mezclaDegradado === 'number' ? base.mezclaDegradado : 0,
      intensidadColor: typeof base.intensidadColor === 'number' ? base.intensidadColor : 1,
      geometria: geo,
      borde: {
        soportado: soportado,
        activo: soportado ? Boolean(borde.activo) : false,
        grosor: typeof borde.grosor === 'number' ? borde.grosor : 0,
        color: borde.color || base.colorA || '#ffffff',
        brillo: typeof borde.brillo === 'number' ? borde.brillo : 0,
        radio: typeof borde.radio === 'number' ? borde.radio : 0,
        suavizado: typeof borde.suavizado === 'number' ? borde.suavizado : 1,
        opacidad: typeof borde.opacidad === 'number' ? borde.opacidad : 1
      }
    };
  }

  function wrapFragmentShaderWithApariencia(rawSource) {
    var body = String(rawSource || '')
      .replace(/#ifdef\s+GL_FRAGMENT_PRECISION_HIGH[\s\S]*?#endif/g, '')
      .replace(/precision\s+(highp|mediump|lowp)\s+float\s*;/g, '')
      .replace(/void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/, 'void _wl_main() {');

    return [
      '#ifdef GL_FRAGMENT_PRECISION_HIGH',
      'precision highp float;',
      '#else',
      'precision mediump float;',
      '#endif',
      'varying vec2 v_uv;',
      'uniform vec3 uColorA;',
      'uniform vec3 uColorB;',
      'uniform int uModoColor;',
      'uniform float uAnguloDegradado;',
      'uniform float uMezclaDegradado;',
      'uniform float uIntensidadColor;',
      'uniform bool uBordeActivo;',
      'uniform vec3 uBordeColor;',
      'uniform float uBordeGrosor;',
      'uniform float uBordeBrillo;',
      'uniform float uBordeRadio;',
      'uniform float uBordeSuavizado;',
      'uniform float uBordeOpacidad;',
      'uniform vec4 uBordeRect;',
      'float _wl_sdBox(vec2 p, vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.0))+min(max(d.x,d.y),0.0); }',
      'vec3 aplicarColorCapa(vec3 colorOriginal, vec2 uv){',
      '  if(uModoColor==0) return clamp(colorOriginal*uIntensidadColor,0.0,1.0);',
      '  float luma=dot(colorOriginal,vec3(0.299,0.587,0.114));',
      '  float energy=mix(luma,max(colorOriginal.r,max(colorOriginal.g,colorOriginal.b)),0.65);',
      '  vec3 target=colorOriginal;',
      '  if(uModoColor==1){ target=uColorA*max(energy,0.0)*1.15; }',
      '  else if(uModoColor==2){ float rad=radians(uAnguloDegradado); vec2 dir=vec2(cos(rad),sin(rad)); float proj=clamp(dot(uv-0.5,dir)+0.5,0.0,1.0); float sh=clamp(0.5+(proj-0.5)/max(0.25,1.15-uMezclaDegradado*0.8),0.0,1.0); target=mix(uColorA,uColorB,mix(proj,sh,0.5+0.5*clamp(uMezclaDegradado,0.0,1.0)))*max(energy,0.0)*1.15; }',
      '  else if(uModoColor==3){ float rad=radians(uAnguloDegradado); vec2 f=vec2(0.5)+vec2(cos(rad),sin(rad))*(0.18*clamp(uMezclaDegradado,0.0,1.0)); target=mix(uColorA,uColorB,smoothstep(0.0,1.0,clamp(length(uv-f)*1.65,0.0,1.0)))*max(energy,0.0)*1.15; }',
      '  else { float tL=pow(clamp(luma,0.0,1.0),mix(1.35,0.65,clamp(uMezclaDegradado,0.0,1.0))); target=mix(uColorA,uColorB,tL)*max(energy,0.0)*1.15; }',
      '  return clamp(target*uIntensidadColor,0.0,1.0);',
      '}',
      body,
      'void main(){',
      '  _wl_main();',
      '  vec4 c=gl_FragColor;',
      '  if(c.a>0.0001){ c.rgb=aplicarColorCapa(c.rgb,v_uv); }',
      '  if(uBordeActivo && uBordeGrosor>0.0){',
      '    vec2 px=v_uv*uResolution; vec2 cPx=uBordeRect.xy*uResolution; vec2 hPx=max(vec2(2.0),uBordeRect.zw*uResolution);',
      '    float r=min(max(0.0,uBordeRadio),min(hPx.x,hPx.y)-1.0);',
      '    float d=_wl_sdBox(px-cPx,hPx-vec2(r))-r;',
      '    float aa=max(0.75,uBordeSuavizado); float ht=uBordeGrosor*0.5;',
      '    float core=1.0-smoothstep(max(0.0,ht-aa*0.5),ht+aa*0.5,abs(d));',
      '    float od=max(0.0,d-ht); float sig=max(3.0,(8.0+uBordeGrosor*1.4)*(0.4+uBordeBrillo*1.6));',
      '    float glow=uBordeBrillo>0.001?exp(-(od*od)/(2.0*sig*sig))*uBordeBrillo*0.85:0.0;',
      '    float bA=clamp((core+glow*(1.0-core))*clamp(uBordeOpacidad,0.0,1.0),0.0,1.0);',
      '    vec3 bRgb=uBordeColor*(1.0+uBordeBrillo*0.45*core);',
      '    float outA=clamp(c.a+bA*(1.0-c.a),0.0,1.0);',
      '    c=vec4(clamp(mix(c.rgb,bRgb,bA)+uBordeColor*glow*uBordeOpacidad*0.35,0.0,1.0),outA);',
      '  }',
      '  gl_FragColor=c;',
      '}'
    ].join('\n');
  }

  function applyUniformsSafe(gl, program, state, timeSec, width, height) {
    if (!gl || !program) return;
    function set1f(name, v) { var l = gl.getUniformLocation(program, name); if (l) gl.uniform1f(l, v); }
    function set1i(name, v) { var l = gl.getUniformLocation(program, name); if (l) gl.uniform1i(l, v); }
    function set2f(name, a, b) { var l = gl.getUniformLocation(program, name); if (l) gl.uniform2f(l, a, b); }
    function set3f(name, rgb) { var l = gl.getUniformLocation(program, name); if (l) gl.uniform3f(l, rgb[0], rgb[1], rgb[2]); }
    function set4f(name, a, b, c, d) { var l = gl.getUniformLocation(program, name); if (l) gl.uniform4f(l, a, b, c, d); }

    var ap = state.apariencia;
    var allowBorder = ap.borde.soportado && ap.borde.activo && ap.borde.grosor > 0;
    var half = ap.geometria === 'cuadrada' ? 0.42 : 0.46;

    set1f('uTime', timeSec * state.velocidad);
    set2f('uResolution', width, height);
    set1f('uSpeed', state.velocidad);
    set1f('uIntensity', state.intensidad);

    set3f('uColorA', parseColorToVec3(ap.colorA, [1, 1, 1]));
    set3f('uColorB', parseColorToVec3(ap.colorB, [1, 1, 1]));
    set1i('uModoColor', COLOR_MODES[ap.modoColor] || 0);
    set1f('uAnguloDegradado', ap.anguloDegradado);
    set1f('uMezclaDegradado', ap.mezclaDegradado);
    set1f('uIntensidadColor', ap.intensidadColor);

    set1i('uBordeActivo', allowBorder ? 1 : 0);
    set3f('uBordeColor', parseColorToVec3(ap.borde.color, [1, 1, 1]));
    set1f('uBordeGrosor', allowBorder ? ap.borde.grosor : 0);
    set1f('uBordeBrillo', allowBorder ? ap.borde.brillo : 0);
    set1f('uBordeRadio', allowBorder ? ap.borde.radio : 0);
    set1f('uBordeSuavizado', Math.max(0.5, ap.borde.suavizado));
    set1f('uBordeOpacidad', ap.borde.opacidad);
    set4f('uBordeRect', 0.5, 0.5, half, half);
  }

  /**
   * Mixin de API pública coherente para capas individuales y compartidas en todas las categorías.
   */
  function attachLayerApi(instance) {
    instance.setColorA = function (hex) {
      this.apariencia.colorA = hex;
      return this;
    };
    instance.setColorB = function (hex) {
      this.apariencia.colorB = hex;
      return this;
    };
    instance.setModoColor = function (modo) {
      if (Object.prototype.hasOwnProperty.call(COLOR_MODES, modo)) {
        this.apariencia.modoColor = modo;
      }
      return this;
    };
    instance.setDegradado = function (opts) {
      opts = opts || {};
      if (opts.tipo && Object.prototype.hasOwnProperty.call(COLOR_MODES, opts.tipo)) {
        this.apariencia.modoColor = opts.tipo;
      }
      if (typeof opts.angulo === 'number') this.apariencia.anguloDegradado = clamp(opts.angulo, 0, 360);
      if (typeof opts.mezcla === 'number') this.apariencia.mezclaDegradado = clamp(opts.mezcla, 0, 1);
      return this;
    };
    instance.setIntensidadColor = function (valor) {
      this.apariencia.intensidadColor = clamp(Number(valor) || 0, 0, 2);
      return this;
    };
    instance.setBorde = function (opts) {
      opts = opts || {};
      if (!this.apariencia.borde.soportado) return this;
      if (typeof opts.activo === 'boolean') this.apariencia.borde.activo = opts.activo;
      if (typeof opts.grosor === 'number') this.apariencia.borde.grosor = clamp(opts.grosor, 0, 40);
      if (opts.color != null) this.apariencia.borde.color = opts.color;
      if (typeof opts.brillo === 'number') this.apariencia.borde.brillo = clamp(opts.brillo, 0, 1);
      if (typeof opts.radio === 'number') this.apariencia.borde.radio = clamp(opts.radio, 0, 60);
      if (typeof opts.suavizado === 'number') this.apariencia.borde.suavizado = clamp(opts.suavizado, 0, 10);
      if (typeof opts.opacidad === 'number') this.apariencia.borde.opacidad = clamp(opts.opacidad, 0, 1);
      return this;
    };
    instance.getApariencia = function () {
      return cloneApariencia(this.apariencia);
    };
    instance.resetApariencia = function () {
      this.apariencia = cloneApariencia(this._defaultApariencia);
      return this;
    };
    instance.setOpacidad = function (v) {
      this.opacidad = clamp(Number(v) || 0, 0, 1);
      if (this.canvas) this.canvas.style.opacity = String(this.opacidad);
      return this;
    };
    instance.setVelocidad = function (v) {
      this.velocidad = Math.max(0, Number(v) || 0);
      return this;
    };
    instance.setIntensidad = function (v) {
      this.intensidad = Math.max(0, Number(v) || 0);
      return this;
    };
    instance.setBlend = function (mode) {
      this.blend = mode || 'normal';
      return this;
    };
    instance.setTransformacion = function (t) {
      this.transformacion = Object.assign({}, this.transformacion || {}, t || {});
      return this;
    };
    instance.aplicarHandle = function (handle, dx, dy) {
      this.transformacion = this.transformacion || { x: 0, y: 0, scale: 1, rotation: 0 };
      if (handle === 'center') {
        this.transformacion.x += dx;
        this.transformacion.y += dy;
      }
      return this;
    };
    return instance;
  }

  function compileProgram(gl, fsSource) {
    function build(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        var log = gl.getShaderInfoLog(sh) || 'GLSL compile error';
        gl.deleteShader(sh);
        throw new Error(log);
      }
      return sh;
    }
    var vs = build(gl.VERTEX_SHADER, VERTEX_SRC);
    var fs = build(gl.FRAGMENT_SHADER, wrapFragmentShaderWithApariencia(fsSource));
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      var log = gl.getProgramInfoLog(prog) || 'GLSL link error';
      gl.deleteProgram(prog);
      throw new Error(log);
    }
    return prog;
  }

  function WebGLLayer(canvas, definition, fragmentSource) {
    this.canvas = canvas;
    this.definition = definition || {};
    this.velocidad = Number(this.definition.velocidad_recomendada || 1);
    this.intensidad = Number(this.definition.intensidad || 1);
    this.opacidad = 1;
    this.blend = this.definition.blend || 'normal';
    this._defaultApariencia = cloneApariencia(this.definition.apariencia);
    this.apariencia = cloneApariencia(this.definition.apariencia);
    this.transformacion = { x: 0, y: 0, scale: 1, rotation: 0 };
    attachLayerApi(this);

    this.gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false });
    if (!this.gl) throw new Error('WebGL1 no disponible');
    this.program = compileProgram(this.gl, fragmentSource);
    this.buffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.buffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), this.gl.STATIC_DRAW);
  }

  WebGLLayer.prototype.render = function (timeSec) {
    var gl = this.gl;
    if (!gl || !this.program) return;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    var loc = gl.getAttribLocation(this.program, 'aPosition');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    applyUniformsSafe(gl, this.program, this, timeSec || 0, this.canvas.width, this.canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };

  WebGLLayer.prototype.destroy = function () {
    if (this.gl && this.program) this.gl.deleteProgram(this.program);
    if (this.gl && this.buffer) this.gl.deleteBuffer(this.buffer);
    this.program = null;
  };

  /**
   * Renderizador compartido con UN único contexto WebGL1 para múltiples capas sin duplicar contextos.
   */
  function SharedWebGLRenderer(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false });
    if (!this.gl) throw new Error('WebGL1 no disponible');
    this.buffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.buffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), this.gl.STATIC_DRAW);
    this.programs = {};
  }

  SharedWebGLRenderer.prototype.createLayerHandle = function (definition, fragmentSource) {
    var renderer = this;
    var key = definition.id || 'layer';
    if (!renderer.programs[key] && fragmentSource) {
      renderer.programs[key] = compileProgram(renderer.gl, fragmentSource);
    }
    var handle = {
      id: key,
      definition: definition,
      velocidad: Number(definition.velocidad_recomendada || 1),
      intensidad: Number(definition.intensidad || 1),
      opacidad: 1,
      blend: definition.blend || 'normal',
      _defaultApariencia: cloneApariencia(definition.apariencia),
      apariencia: cloneApariencia(definition.apariencia),
      transformacion: { x: 0, y: 0, scale: 1, rotation: 0 },
      render: function (timeSec) {
        var gl = renderer.gl;
        var prog = renderer.programs[key];
        if (!prog) return;
        gl.viewport(0, 0, renderer.canvas.width, renderer.canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, renderer.buffer);
        var loc = gl.getAttribLocation(prog, 'aPosition');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        applyUniformsSafe(gl, prog, handle, timeSec || 0, renderer.canvas.width, renderer.canvas.height);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
    };
    return attachLayerApi(handle);
  };

  global.WowWebGLLayer = WebGLLayer;
  global.WowSharedWebGLRenderer = SharedWebGLRenderer;
})(window);
