/* 小楼的画面：把“只有天光”的底和“只有某一组灯”的灯层在线性亮度下相加，再曝光、压高光、加光晕、铺天空和地面影子。
   图由 build/bake.mjs 渲出、build/pack.py 编码，位置在 layers.js。天空跟屏幕走，楼和影子跟镜头走。 */
(function () {
  'use strict';
  /* ================= 四种天色的成片参数 ================= */
  const DAY = [[0, '#96C8CC'], [.2, '#B4D9D4'], [.4, '#DDE9D6'], [.56, '#F3E8C9'], [.7, '#F4DDB2'], [1, '#F4DDB2']];
  // open：掀开看屋里时灯的强度；fade：影子在图里这两个高度之间淡掉，越远越淡；room、floor：灯在这种天色下的强度；sign：招牌平时的微光；pick：天还亮着时只选了一间，别处压暗到几成，灯才显得出来
  const LOOK = [
    { exp: .86, sat: 1.03, con: .1, bloom: .3, halo: .3, bt: 1.05, shadow: .8, spill: .6, fade: [372, 455], room: 2.3, floor: 1.7, open: .5, pick: .85, sign: 0, sky: DAY },
    { exp: .98, sat: 1.02, con: .1, bloom: .42, halo: .45, bt: 1, shadow: .75, spill: .6, fade: [282, 390], room: 1, floor: 1.7, open: .85, pick: .9, sign: 0, sky: [[0, '#A3A0C0'], [.18, '#C9AFC0'], [.36, '#EFC4B2'], [.52, '#F8C79C'], [.7, '#F3C08F'], [1, '#F0BB8B']] },
    { exp: 1.08, sat: 1.03, con: .08, bloom: .55, halo: .6, bt: 1, shadow: .8, spill: .6, fade: [221, 329], room: .7, floor: 1.21, open: 1.35, sign: .3, sky: [[0, '#1F5480'], [.2, '#3A7598'], [.345, '#3F6B81'], [.47, '#5F8C96'], [.56, '#456E7C'], [.68, '#2A4F60'], [.8, '#1F414E'], [1, '#1C3A44']] },
    { exp: 1.06, sat: 1.03, con: .08, bloom: .5, halo: .5, bt: 1, shadow: .8, spill: .35, fade: [199, 306], room: .7, floor: 1, open: 1.25, sign: .3, sky: [[0, '#0B1E2F'], [.25, '#123344'], [.44, '#2E6761'], [.62, '#1C4248'], [.78, '#14323A'], [1, '#122C30']] }];
  // 推近到一间房（报名成功）时换成这一套
  const NEAR = { exp: .82, sat: 1.06, con: .16, bloom: .42, base: .88, haze: .72, dim: .55, blur: 1.25, keep: 1.15 };
  const TIMES = ['day', 'dusk', 'blue', 'night'], ROOMS = ['fe', 'be', 'ui', 'an', 'ai'], OPEN = { 1: [0, 1], 2: [2, 3], 3: [2, 3] };
  const GAIN = { fe: .9, be: .8, ui: 1.25, an: .72, ai: 1.1 }; // 白天各间灯的平衡：灯离墙近的收一点
  const GOLD = [1, .57, .13], CORAL = [1, .34, .19], MINT = [.34, .69, .58], CREAM = [1, .77, .39], PINK = [.92, .47, .37];
  const ROOF = 120, TITLE = 78; // 掀走的楼层往上飘多远（图里坐标）；飘到标题下沿（屏幕上的高度）之前就淡完，不和标题叠在一起

  const lin = (v) => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
  // 两种天色之间直接相加会发灰：白天到傍晚走到一半、傍晚到蓝调走到一半和四分之三时，先经过这几套颜色
  const MID = [[[0, '#9DBFD3'], [.2, '#BFCBD3'], [.38, '#EAD6C4'], [.54, '#F9D9AC'], [.7, '#F6D09E'], [1, '#F3CB98']], [[0, '#4C5C98'], [.2, '#7873AC'], [.36, '#B286A9'], [.5, '#DD9D93'], [.62, '#C98D8C'], [.8, '#93707F'], [1, '#6E5B73']], [[0, '#335A91'], [.2, '#5674AE'], [.36, '#7D7FB0'], [.5, '#9A86AC'], [.62, '#7A719C'], [.8, '#4D5480'], [1, '#384668']]];
  const SN = 256, SKY = [...LOOK.map((q) => q.sky), ...MID].map((sky) => { // 天空：每种天色先铺成 256 级，抹匀转折
    const at = (y) => { let i = 1; while (i < sky.length - 1 && sky[i][0] < y) i++; const [a, b] = [sky[i - 1], sky[i]], t = clamp((y - a[0]) / (b[0] - a[0])), p = hex(a[1]), q = hex(b[1]); return p.map((v, k) => mix(v, q[k], t)); };
    const raw = Array.from({ length: SN }, (_, i) => at((i + .5) / SN)), sg = 14 / 812 * SN;
    return raw.map((_, i) => { let w = 0; const o = [0, 0, 0]; for (let d = -14; d <= 14; d++) { const k = Math.exp(-d * d / (2 * sg * sg)), c = raw[clamp(i + d, 0, SN - 1)]; w += k; for (let j = 0; j < 3; j++) o[j] += c[j] * k; } return o.map((v) => v / w); });
  });

  /* ================= 着色程序 ================= */
  const V = '#version 300 es\nprecision highp float;', LIB = `
float box(vec2 p, vec4 w, float f) { vec4 q = clamp(vec4(p - w.xy, w.xy + w.zw - p) / f, 0., 1.); q = q * q * (3. - 2. * q); return q.x * q.y * q.z * q.w; }
vec4 at(sampler2D t, vec2 p, vec4 w) { vec2 u = (p - w.xy) / w.zw, i = step(vec2(0), u) * step(u, vec2(1)); return texture(t, u) * i.x * i.y; }`;
  const VQ = V + `in vec2 q; uniform vec4 uWin; uniform vec3 uCam; uniform vec2 uView; out vec2 p;
void main() { p = uWin.xy + q * uWin.zw; vec2 s = (uCam.xy + p * uCam.z) / uView; gl_Position = vec4(s.x * 2. - 1., 1. - s.y * 2., 0, 1); }`;
  const VS = V + `in vec2 q; out vec2 uv; void main() { uv = q; gl_Position = vec4(q * 2. - 1., 0, 1); }`; // uv 原点在左下
  const SRC = {
    // 一张图乘系数加进画面。hole：这一块换成了别的图；clip：只画这一块；cut：掀走的楼层后面不画
    layer: [VQ, V + LIB + `in vec2 p; out vec4 o; uniform sampler2D uT, uHouse, uLocal, uLift; uniform vec4 uWin, uHW, uLW, uH1, uH2, uClip; uniform vec2 uE; uniform vec3 uGain, uCut, uK; uniform float uA, uFe, uCl;
void main() { vec3 c = (exp(texture(uT, (p - uWin.xy) / uWin.zw, -.5).rgb * uE.y) - 1.) / uE.x;
 float a = at(uHouse, p, uHW).r; if (uK.z > 0.) a = mix(a, at(uLocal, p, uLW).r, box(p, uLW, 1.));
 float k = (1. - uK.x * box(p, uH1, 8.)) * (1. - uK.y * box(p, uH2, 8.));
 if (uFe > 0.) k *= box(p, uWin, 8.); if (uCl > 0.) k *= box(p, uClip, 8.) * (1. - dot(at(uLift, p, uHW).rgb, uCut));
 o = vec4(c * uGain * a, a * uA) * k; }`],
    // 地面：影子和灯光的倍数（减 1 后相加）
    ground: [VQ, V + LIB + `in vec2 p; out vec4 o; uniform sampler2D uT; uniform vec4 uWin; uniform vec2 uE; uniform vec3 uGain; uniform float uHi;
void main() { vec3 t = texture(uT, (p - uWin.xy) / uWin.zw).rgb, c = uHi > 0. ? t * uHi - 1. : (exp(t * uE.y) - 1.) / uE.x; o = vec4(c * uGain * box(p, uWin, 70.), 0); }`],
    // 掀开：上面的楼层整块往上飘走、淡掉，底下换成剖开的这一层
    open: [VS, V + LIB + `in vec2 uv; out vec4 o; uniform sampler2D uF, uU, uLift; uniform vec4 uHW, uClip, uK; uniform vec3 uCam, uCut; uniform vec2 uView;
void main() { vec2 p = (vec2(uv.x, 1. - uv.y) * uView - uCam.xy) / uCam.z, d = vec2(0, uK.y); vec4 f = texture(uF, uv);
 float m = min(1., dot(at(uLift, p, uHW).rgb, uCut) * 5.), r = box(p, uClip, 8.); vec4 u = texture(uU, uv) + f * (1. - r) * (1. - m); u = mix(f, u, mix(uK.x, uK.w, m));
 vec4 t = texture(uF, uv - vec2(0, uK.y * uCam.z / uView.y)) * dot(at(uLift, p + d, uHW).rgb, uCut) * uK.z * mix(1., smoothstep(${TITLE}., ${TITLE + 70}., (1. - uv.y) * uView.y), min(1., uK.y / 12.)); o = t + u * (1. - t.a); }`],
    // 推近时离得远的地方虚掉
    blur: [VS, V + LIB + `in vec2 uv; out vec4 o; uniform sampler2D uF, uZ, uFZ; uniform vec4 uHW, uFW; uniform vec3 uCam, uD; uniform vec2 uView;
float far(vec2 v) { vec2 p = (vec2(v.x, 1. - v.y) * uView - uCam.xy) / uCam.z, q = clamp((p - uHW.xy) / uHW.zw, 0., 1.), n = (p - uFW.xy) / uFW.zw, i = step(vec2(.01), n) * step(n, vec2(.99)); return uD.x + uD.y * mix(texture(uZ, q).r, texture(uFZ, n).r, i.x * i.y); } // 小人站的那一块用带小人的远近，头发才不会被当成后面的墙
float coc(float d) { return min(7., max(0., abs(d) - ${NEAR.keep}) * uD.z); }
void main() { float d = far(uv); for (int i = 0; i < 8; i++) { float a = float(i) * .785; d += far(uv + vec2(cos(a), sin(a)) * (i % 2 == 0 ? 1.7 : .9) / uView); } d /= 9.; float r = coc(d), w = .3; vec4 s = texture(uF, uv) * w; if (uD.z > .02) for (int i = 1; i < 44; i++) { float t = float(i) / 44., a = float(i) * 2.39996, l = t * 7.; if (l > r && l > 3.5) l = t * max(r, 3.5);
 vec2 v = uv + vec2(cos(a), sin(a)) * l / uView; float e = far(v), c = coc(e); c = mix(c, min(c, r), smoothstep(.1, .9, e - d)); float k = clamp((c - l) * .8 + .5, 0., 1.) * smoothstep(0., .4, c) * t * 2.; s += texture(uF, v) * k; w += k; } o = s / w; }`],
    // 光晕：先取亮处，再逐级抹开
    bright: [VS, V + `in vec2 uv; out vec4 o; uniform sampler2D uF; uniform vec2 uPx, uB; void main() { vec3 c = vec3(0); for (int i = 0; i < 4; i++) c += min(max(texture(uF, uv + (vec2(i & 1, i >> 1) - .5) * uPx).rgb * uB.x - uB.y, 0.), 6.); o = vec4(c * .25, 1); }`],
    gauss: [VS, V + `in vec2 uv; out vec4 o; uniform sampler2D uF; uniform vec2 uStep; void main() { vec3 c = vec3(0); float w = 0.; for (int i = -12; i <= 12; i++) { float x = float(i) / 4.6, k = exp(-.5 * x * x); c += texture(uF, uv + uStep * float(i)).rgb * k; w += k; } o = vec4(c / w, 1); }`],
    // 成片
    final: [VS, V + LIB + `in vec2 uv; out vec4 o; uniform sampler2D uF, uG, uSky, uB1, uB2, uB3, uB4; uniform vec3 uCam; uniform vec2 uView, uPx; uniform float uExp, uSat, uCon, uBloom, uHalo, uNear; uniform vec4 uSh, uFocus, uFl; uniform vec3 uFlC, uFar; uniform vec2 uNk;
vec3 enc(vec3 c) { c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 dec(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 sh(vec3 v) { return mix(v, .62 + .38 * (1. - exp(-(v - .62) / .38)), step(.62, v)); }
vec3 tone(vec3 x) { float m = max(max(x.r, x.g), max(x.b, 1e-5)); return sh(x) * .5 + x * (sh(vec3(m)).r / m) * .5; }
vec3 obj(vec2 d) { return tone(texture(uF, uv + d * uPx).rgb * uExp); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() { vec2 y = vec2(uv.x, 1. - uv.y), c = y * uView, p = (c - uCam.xy) / uCam.z; float g = clamp(y.y * ${SN}. - .5, 0., ${SN - 1}.); int i = int(g);
 vec3 sky = dec(mix(texelFetch(uSky, ivec2(i, 0), 0).rgb, texelFetch(uSky, ivec2(min(i + 1, ${SN - 1}), 0), 0).rgb, fract(g)));
 sky += uFlC * exp(-dot(c - uFl.xy, c - uFl.xy) / (uFl.z * uFl.z)) * uFl.w;
 float mk = 1. - clamp(texture(uF, uv).a, 0., 1.), f = smoothstep(uSh.z, uSh.w, p.y); vec3 q = texture(uG, uv).rgb / uFar; q = 1. + mix(q * uSh.y, q * uSh.x, step(q, vec3(0))) * f;
 vec3 x = obj(vec2(0)), e = sqrt(x), n = (sqrt(obj(vec2(1, 0))) + sqrt(obj(vec2(-1, 0))) + sqrt(obj(vec2(0, 1))) + sqrt(obj(vec2(0, -1)))) * .25; x = pow(max(e + (e - n) * .42 * step(mk, .5), 0.), vec3(2));
 x += mk * clamp(sky * clamp(q, 0., 4.), 0., 1.);
 vec3 b = (texture(uB1, uv).rgb * .45 + texture(uB2, uv).rgb * .6 + texture(uB3, uv).rgb * .6 + texture(uB4, uv).rgb * uHalo) * uBloom; x = 1. - (1. - clamp(x, 0., 1.)) * (1. - clamp(b, 0., 1.));
 if (uNear > 0.) { float t = smoothstep(0., 1., length((p - uFocus.xy) / uFocus.zw) - 1.) * uNk.y * uNear * (1. - mk * .85); x = mix(x, mix(x, vec3(dot(x, vec3(.2126, .7152, .0722))), .2) * vec3(.584, .644, .604), t);
  x = mix(x, sky, smoothstep(0., 1., (150. - c.y) / 150.) * uNk.x * uNear); }
 float l = dot(x, vec3(.2126, .7152, .0722)); x = enc(l + (x - l) * uSat); x += (x * x * (3. - 2. * x) - x) * uCon * (1. - mk);
 o = vec4(clamp(x + (hash(gl_FragCoord.xy) + hash(gl_FragCoord.yx + 71.) - 1.) * .0065, 0., 1.), 1); }`],
    // 烟花的火线、星星和光点：n.x 横向，n.y > 0 时是圆点
    spark: [V + `in vec2 v; in vec2 n; in vec4 c; uniform vec2 uView; out vec2 m; out vec4 k; void main() { m = n; k = c; gl_Position = vec4(v.x / uView.x * 2. - 1., 1. - v.y / uView.y * 2., 0, 1); }`,
      V + `in vec2 m; in vec4 k; out vec4 o; void main() { float a; if (k.a < 0.) { float d = length(m) * 3.; a = smoothstep(1.15, .7, d) + .3 * exp(-d * d * .55) * smoothstep(3., 2., d); } else a = exp(-m.x * m.x * 3.2) * smoothstep(1., .8, abs(m.x)); o = vec4(k.rgb * a, 0); }`]
  };

  function create(canvas, meta) {
    const L = meta.layers || {}, A = meta.anchors, gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
    const none = () => {}, dead = { ready: Promise.resolve(), camera: none, set: (s) => Promise.resolve(s.time), need: () => null, soon: none, fx: { motes: none, fireworks: () => 0, clear: none } };
    if (location.protocol === 'file:') return dead; // 直接双击打开文件时，浏览器不让取本地的图：不画小楼，文字和按钮照常
    if (!gl || !['EXT_color_buffer_float', 'EXT_color_buffer_half_float'].some((e) => gl.getSupportedExtensions().includes(e))) return dead;
    const url = (document.querySelector('script[src*="stage.js"]') || { src: document.baseURI }).src.replace(/[^/]*$/, '') + 'img/';

    /* ================= 显卡资源 ================= */
    let P, quad, vao, skyT, sparkB, sparkV, FB, size = '';
    function setup() {
      gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); // 上下文恢复后要重新打开
      P = {}; for (const [k, [v, f]] of Object.entries(SRC)) {
        const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(k + ' ' + gl.getShaderInfoLog(o)); gl.attachShader(p, o); });
        gl.bindAttribLocation(p, 0, k === 'spark' ? 'v' : 'q'); gl.bindAttribLocation(p, 1, 'n'); gl.bindAttribLocation(p, 2, 'c'); gl.linkProgram(p); gl.useProgram(p);
        const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; let unit = 0;
        for (let i = 0; i < n; i++) { const { name, type } = gl.getActiveUniform(p, i), l = gl.getUniformLocation(p, name); if (type === gl.SAMPLER_2D) { const at = unit++; gl.uniform1i(l, at); u[name] = (t) => { gl.activeTexture(gl.TEXTURE0 + at); gl.bindTexture(gl.TEXTURE_2D, t); }; } else { const m = { [gl.FLOAT]: 'uniform1f', [gl.FLOAT_VEC2]: 'uniform2fv', [gl.FLOAT_VEC3]: 'uniform3fv', [gl.FLOAT_VEC4]: 'uniform4fv' }[type]; u[name] = (x) => gl[m](l, x); } }
        P[k] = { p, u };
      }
      vao = gl.createVertexArray(); gl.bindVertexArray(vao); quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      sparkV = gl.createVertexArray(); gl.bindVertexArray(sparkV); sparkB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sparkB); [[0, 2, 0], [1, 2, 8], [2, 4, 16]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o); });
      skyT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, skyT); filt(gl.NEAREST); FB = {}; size = '';
    }
    const filt = (f, m) => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, m || f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
    function target(n, w, h) { let f = FB[n]; w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); if (f && f.w === w && f.h === h) return f; if (f) { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.f); } f = FB[n] = { w, h, t: gl.createTexture(), f: gl.createFramebuffer() }; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, f.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); filt(gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.t, 0); return f; }
    const into = (f) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f ? f.f : null); gl.viewport(0, 0, f ? f.w : canvas.width, f ? f.h : canvas.height); };
    const wipe = (f) => { into(f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
    function run(k, set) { const { p, u } = P[k]; gl.useProgram(p); for (const n in set) if (u[n]) u[n](set[n]); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

    /* ================= 图：先都取回来放着，快用到时才传进显卡，用过的撤掉（全传进去要 300MB） ================= */
    const T = {}, GREY = /^a-|depth/;
    let urgent = 0, idle = []; // 有画面在等图时，后台取图先停下让路
    const quiet = async () => { while (urgent) await new Promise((r) => idle.push(r)); };
    const entry = (n) => T[n] || (T[n] = { file: null, t: null, job: null });
    function take(n) {
      const e = entry(n); return e.file || (e.file = fetch(url + n + '.webp').then((r) => { if (!r.ok) throw Error(r.status); return r.blob(); }).catch((q) => { e.file = null; throw q; })); // 没取到的不记着，下次用到时再取
    }
    function load(n) {
      const e = entry(n); if (e.t) return Promise.resolve(); if (e.job) return e.job;
      return e.job = take(n).then((f) => createImageBitmap(f, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).then((im) => { if (!gl.isContextLost()) upload(e, n, im); im.close(); })
        .catch((q) => console.warn('小楼的图没取到：' + n + ' ' + q.message)).then(() => { e.job = null; });
    }
    async function hurry(ns) { urgent++; try { await Promise.all(ns.map(load)); } finally { if (!--urgent) idle.splice(0).forEach((f) => f()); } }
    function upload(e, n, im) {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      const g = GREY.test(n); gl.texImage2D(gl.TEXTURE_2D, 0, g ? gl.R8 : gl.RGB8, g ? gl.RED : gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); filt(gl.LINEAR, gl.LINEAR_MIPMAP_LINEAR); e.t = t;
    }
    const tex = (n) => T[n] && T[n].t, got = tex;
    const span = (t) => [0, 1, 2, 3].map((i) => Math.max(0, 1 - Math.abs(clamp(t, 0, 3) - i)));
    function needs(s) {
      const o = ['a-house'], w = span(s.time);
      w.forEach((v, i) => { if (v) o.push('base-' + TIMES[i], 'gnd-' + TIMES[i]); });
      ROOMS.forEach((r) => { if (s.room[r]) o.push(...(s.friend === r ? ['flamp-' + r] : ['lamp-' + r]), 'glamp-' + r); });
      s.floor.forEach((v, i) => { if (v) o.push('lamp-f' + (i + 1), 'glamp-f' + (i + 1)); });
      if (s.roof || w[2] || w[3]) o.push('lamp-sign'); if (s.roof && s.party < 1) o.push('lamp-roof');
      if (s.party) for (const p of [0, 1]) o.push('party-' + p, 'plamp-' + p, 'a-party-' + p, 'glamp-roof');
      if (s.friend) o.push('fbase-' + s.friend, 'fdepth-' + s.friend, 'depth');
      if (s.open) { o.push('lift', 'a-open' + s.open, 'olamp-' + s.open); openTimes(s.open, w).forEach((v, i) => { if (v) o.push(`open${s.open}-${TIMES[i]}`, `gopen${s.open}-${TIMES[i]}`); }); }
      return o;
    }
    // 掀开的图只备了会用到的两种天色；别的天色用最近的一种，按整体明暗换算
    const openTimes = (i, w) => { const [a, b] = OPEN[i], o = [0, 0, 0, 0]; w.forEach((v, t) => { o[clamp(t, a, b)] += v; }); return o; };
    const tint = (w, ref) => [0, 1, 2].map((c) => { let s = 0; w.forEach((v, t) => { if (v) s += v * L['base-' + TIMES[t]].m[c]; }); return s / ref[c]; });

    /* ================= 状态 ================= */
    let want = { time: 0, room: {}, floor: [0, 0, 0], roof: 0, open: 0, friend: null, party: 0 }, turn = 0, shown = null, next = [], fresh = false, tidying = 0; // shown：画面上的样子；next：接下来可能去的几个样子
    const val = {}, tw = {}; // 每个数各走各的，被新目标打断就从当前值接着走
    const get = (k) => val[k] || 0;
    let openIs = 0, openNext = null;
    function go(k, to, ms, now) { const t = tw[k]; if (ms > 0 && t && t.to === to) return; if (!ms || get(k) === to) { val[k] = to; delete tw[k]; return; } tw[k] = { a: get(k), to, t0: now, ms }; }
    function step(now) {
      for (const k in tw) { const t = tw[k], p = clamp((now - t.t0) / t.ms); val[k] = p < 1 ? mix(t.a, t.to, ss(p)) : t.to; if (p >= 1) delete tw[k]; }
      if (openNext && !tw.open && !get('open') && !ROOMS.some((r) => get('f-' + r))) { openIs = openNext[0]; go('open', 1, openNext[1], now); openNext = null; }
      if (!tw.open && !get('open') && !openNext) openIs = 0;
    }
    // 开始走向一个样子，返回真正用上的天色。图没取到的那部分不动：底图没到就留在原来的天色，不会只剩灯光
    function begin(s, ms) {
      const now = performance.now(), all = (...n) => n.every(tex); if (document.hidden) ms = 0; step(now);
      const base = all(...span(s.time).flatMap((v, i) => v ? ['base-' + TIMES[i]] : [])); if (shown && !base) s = { ...s, time: shown.time };
      if (s.friend && !all('fbase-' + s.friend)) s = { ...s, friend: null };
      if (s.party && !all('party-0', 'party-1', 'a-party-0', 'a-party-1')) s = { ...s, party: 0 };
      if (s.open && !all('lift', 'a-open' + s.open, ...openTimes(s.open, span(s.time)).flatMap((v, i) => v ? [`open${s.open}-${TIMES[i]}`] : []))) s = { ...s, open: 0 };
      if (shown || base && all('a-house')) shown = s; fresh = true;
      const near = !s.friend && s.open && ms && ROOMS.some((r) => get('f-' + r)), fm = near ? Math.min(ms, 220) : ms; // 从推近的房间去掀楼层：先对回焦，再掀
      span(s.time).forEach((v, i) => go('t' + i, v, ms, now)); ROOMS.forEach((r) => { go('r-' + r, s.room[r] || 0, ms, now); go('f-' + r, s.friend === r ? 1 : 0, fm, now); });
      s.floor.forEach((v, i) => go('l' + i, v, ms, now)); go('roof', s.roof, ms, now); go('party', s.party, ms, now);
      openNext = null;
      if (!s.open) go('open', 0, ms, now); else if (near && !openIs) openNext = [s.open, ms - 60]; else if (!openIs || openIs === s.open || !ms) { openIs = s.open; go('open', 1, ms, now); } else { go('open', 0, ms / 2, now); openNext = [s.open, ms / 2]; }
      wake(); return s.time;
    }
    // 返回 Promise：真正开始过渡时给出用上的天色；还没等到图就被新的目标盖掉时给 null
    function set(s, ms = 0) {
      want = { ...want, ...s, room: { ...want.room, ...s.room }, floor: (s.floor || want.floor).slice() };
      const id = ++turn, to = want, n = needs(to);
      return n.every(got) ? Promise.resolve(begin(to, ms)) : hurry(n).then(() => id === turn ? begin(to, ms) : null);
    }
    // 这几个样子要的图都在了返回 null，还差就去取，返回 Promise
    function need(list) { next.push(...list); const n = [...new Set(list.flatMap(needs))]; return n.every(got) ? null : hurry(n); }
    // 接下来可能去的样子：等眼前的过场走完，再一张张准备好；别的从显卡里撤掉
    function soon(list) { next = list.slice(); fresh = true; wake(); }
    async function tidy() {
      const id = ++tidying, later = next.flatMap(needs), keep = new Set([...needs(want), ...(shown ? needs(shown) : []), ...later]);
      for (const n in T) if (T[n].t && !keep.has(n)) { gl.deleteTexture(T[n].t); T[n].t = null; }
      for (const n of later) { await quiet(); if (id !== tidying) return; await load(n); }
    }

    // 七套天空各占多少：四种天色，加上三套中间色
    function sky(w) {
      const o = [...w, 0, 0, 0], path = (a, b, stops) => { // stops：从 a 到 b 依次经过 [走到几成, 第几套]
        const n = w[a] + w[b], t = n && w[b] / n; if (!t || t === 1) return; o[a] = o[b] = 0;
        const q = [[0, a], ...stops, [1, b]]; let i = 1; while (t > q[i][0]) i++; const k = (t - q[i - 1][0]) / (q[i][0] - q[i - 1][0]); o[q[i - 1][1]] += n * (1 - k); o[q[i][1]] += n * k;
      };
      if (w[0] && w[1]) path(0, 1, [[.5, 4]]); else if (w[1] && w[2]) path(1, 2, [[.5, 5], [.75, 6]]);
      return o;
    }

    /* ================= 画一帧 ================= */
    let cam = { x: 0, y: 0, s: 1 }, W = 0, H = 0, D = 1;
    const FAR = [0, 0, 1, 1];
    function layer(n, gain, o = {}) {
      const l = L[n], t = tex(n); if (!l || !t) return; const g = typeof gain === 'number' ? [gain, gain, gain] : gain; if (Math.max(...g) < 1e-4) return;
      run('layer', { uT: t, uHouse: tex('a-house'), uLocal: tex(o.cov || 'a-house'), uLift: tex('lift') || tex('a-house'), uWin: l.win, uHW: L['base-day'].win, uLW: o.cov ? meta.cov[o.cov.slice(2)] : FAR, uH1: o.h1 || FAR, uH2: o.h2 || FAR, uClip: o.clip || FAR, uE: [l.A, Math.log1p(l.A * l.R)], uGain: g, uCut: o.cut || [0, 0, 0], uK: [o.k1 || 0, o.k2 || 0, o.cov ? 1 : 0], uA: o.a || 0, uFe: o.edge ? 1 : 0, uCl: o.clip ? 1 : 0 });
    }
    const each = (u) => { for (const k of ['layer', 'ground']) { gl.useProgram(P[k].p); P[k].u.uCam([cam.x, cam.y, cam.s]); P[k].u.uView([W, H]); } };
    function draw() {
      if (gl.isContextLost() || !W || !tex('a-house')) return;
      const w = [0, 1, 2, 3].map((i) => get('t' + i)), sum = (f) => w.reduce((a, v, i) => a + v * f(LOOK[i]), 0), arr = (f, n) => Array.from({ length: n }, (_, j) => sum((q) => f(q)[j]));
      if (!w.some((v, i) => v && tex('base-' + TIMES[i]))) return;
      const fr = ROOMS.map((r) => get('f-' + r)), near = Math.max(...fr), who = ROOMS[fr.indexOf(near)], party = get('party'), pose = fx.pose, ok = get('open'), oi = openIs, flash = fx.flash();
      const view = [W, H], C = [cam.x, cam.y, cam.s], lit = ROOMS.reduce((a, r) => a + get('r-' + r), 0), bg = mix(mix(1, sum((q) => q.pick || 1), clamp(lit) * (1 - clamp(lit - 1))), NEAR.base, near) * (1 + flash.a * .5), HW = L['base-day'].win;
      gl.disable(gl.BLEND); each();
      // 1 楼：底 + 灯
      const F = target('F', W * D, H * D), rg = sum((q) => q.room), fg = sum((q) => q.floor), sign = Math.max(get('roof'), sum((q) => q.sign)), pw = L['party-0'] && L['party-0'].win, fw = near && L['fbase-' + who].win;
      const holes = { h1: pw, k1: pw ? party : 0, h2: fw || FAR, k2: near };
      wipe(F); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      w.forEach((v, i) => { if (v) layer('base-' + TIMES[i], v * bg, { ...holes, a: v }); });
      if (near) layer('fbase-' + who, tint(w, L['base-day'].m).map((v) => v * near * bg), { a: near, edge: 1 });
      if (party) [1 - pose, pose].forEach((v, p) => { if (v) { const t = tint(w, L['base-night'].m); layer('party-' + p, t.map((q) => q * party * v * bg), { cov: 'a-party-' + p, a: party * v, edge: 1 }); } });
      const lamps = (o, rooms, top) => {
        ROOMS.forEach((r, i) => { const v = get('r-' + r) * rg * mix(1, GAIN[r], w[0]); layer('lamp-' + r, v * (1 - fr[i]), { ...o, edge: 1 }); layer('flamp-' + r, get('r-' + r) * fr[i], { ...o, edge: 1 }); });
        for (let i = 0; i < top; i++) layer('lamp-f' + (i + 1), get('l' + i) * fg, { ...o, edge: 1 });
      };
      lamps({}, 1, 3); layer('lamp-sign', sign, { edge: 1 }); layer('lamp-roof', get('roof') * (1 - party), { edge: 1 });
      if (party) [1 - pose, pose].forEach((v, p) => layer('plamp-' + p, party * v, { cov: 'a-party-' + p, edge: 1 }));
      let S = F;
      // 2 掀开的一层
      const cut = [1, 2, 3].map((i) => i === oi ? 1 : 0), kx = ss(ok / .55);
      if (oi && ok && tex('a-open' + oi)) {
        const ow = meta.cov['open' + oi], U = target('U', W * D, H * D), ws = openTimes(oi, w), o = { cov: 'a-open' + oi, clip: ow }; wipe(U);
        ws.forEach((v, i) => { if (!v) return; const n = `open${oi}-${TIMES[i]}`, t = tint(w, [0, 1, 2].map((c) => ws.reduce((a, q, j) => a + (q ? q * L['base-' + TIMES[j]].m[c] : 0), 0))); layer(n, t.map((q) => q * v), { ...o, a: v }); });
        layer('olamp-' + oi, get('l' + (oi - 1)) * sum((q) => q.open), o); lamps({ ...o, cut }, 1, oi - 1);
        gl.disable(gl.BLEND); S = target('S', W * D, H * D); into(S);
        run('open', { uF: F.t, uU: U.t, uLift: tex('lift'), uHW: HW, uClip: ow, uCam: C, uCut: cut, uView: view, uK: [kx, ok * ok * ROOF, 1 - ss((ok - .16) / .56), ss(ok / .08)] });
      }
      // 3 地面的影子和灯光
      const N = target('N', W, H), gs = [0, 1, 2].map((c) => w.reduce((a, v, i) => a + v * meta.gs[i][c], 0)); wipe(N); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      const far = [1, 1, 1], gnd = (n, g) => { const l = L[n], t = tex(n); if (!l || !t || !g) return; if (l.far) for (let c = 0; c < 3; c++) far[c] += l.far[c] * g * gs[c]; run('ground', { uT: t, uWin: l.win, uE: l.A ? [l.A, Math.log1p(l.A * l.R)] : [1, 1], uHi: l.hi || 0, uGain: l.hi ? [g, g, g] : gs.map((v) => v * g) }); };
      w.forEach((v, i) => gnd('gnd-' + TIMES[i], v * (oi ? 1 - kx : 1))); if (oi && ok) openTimes(oi, w).forEach((v, i) => gnd(`gopen${oi}-${TIMES[i]}`, v * kx));
      ROOMS.forEach((r) => gnd('glamp-' + r, get('r-' + r) * rg)); gnd('glamp-roof', party); for (let i = 0; i < 3; i++) gnd('glamp-f' + (i + 1), get('l' + i) * fg * (oi && i >= oi ? 1 - kx : 1));
      gl.disable(gl.BLEND);
      // 4 虚化
      if (near > .01 && tex('depth') && tex('fdepth-' + who)) { const Q = target('Q', W * D, H * D); into(Q); const [a, b] = meta.depth; run('blur', { uF: S.t, uZ: tex('depth'), uFZ: tex('fdepth-' + who), uHW: HW, uFW: fw, uCam: C, uView: view, uD: [a - A.far[who], b - a, NEAR.blur * cam.s * ss(near)] }); S = Q; }
      // 5 星星、烟花、光点
      fx.paint(S, w[3] * w[3] + w[2] * .32, view);
      // 6 光晕
      const ex = mix(sum((q) => q.exp), NEAR.exp, near), B = [target('B1', W, H), target('B2', W / 3, H / 3), target('B3', W / 8, H / 8), target('B4', W / 16, H / 16)];
      gl.disable(gl.BLEND); const X = target('X0', W, H); into(X); run('bright', { uF: S.t, uPx: [1 / (W * D), 1 / (H * D)].map((v) => v * D * .5), uB: [ex, sum((q) => q.bt)] });
      let src = X; [1.6, 5.8, 19, 45.8].forEach((sg, i) => { const b = B[i], h = target('X' + (i + 1), b.w, b.h), d = sg / 4.6; into(h); run('gauss', { uF: src.t, uStep: [d / W, 0] }); into(b); run('gauss', { uF: h.t, uStep: [0, d / H] }); src = b; });
      // 7 成片
      const sk = new Float32Array(SN * 4), sw = sky(w); for (let i = 0; i < SN; i++) for (let c = 0; c < 3; c++) sk[i * 4 + c] = sw.reduce((a, v, t) => a + (v ? v * SKY[t][i][c] : 0), 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, skyT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, SN, 1, 0, gl.RGBA, gl.FLOAT, sk);
      const fd = arr((q) => q.fade, 2), c0 = who && A.rooms[who][0], cen = near ? [0, 1].map((i) => { const h = A.hand[who][i], f = who === 'ui' ? c0.reduce((a, p) => a + p[i], 0) / c0.length : h + [-14, 12][i]; return (h + f) / 2; }) : [0, 0];
      into(null); run('final', { uF: S.t, uG: N.t, uSky: skyT, uB1: B[0].t, uB2: B[1].t, uB3: B[2].t, uB4: B[3].t, uCam: C, uView: view, uPx: [1 / (W * D), 1 / (H * D)], uExp: ex, uSat: mix(sum((q) => q.sat), NEAR.sat, near), uCon: mix(sum((q) => q.con), NEAR.con, near), uBloom: mix(sum((q) => q.bloom), NEAR.bloom, near), uHalo: sum((q) => q.halo), uNear: ss(near), uSh: [sum((q) => q.shadow), sum((q) => q.spill), ...fd], uFocus: [...cen, 60, 54], uNk: [NEAR.haze, NEAR.dim], uFl: [flash.x, flash.y, flash.r || 1, flash.a], uFlC: flash.c, uFar: far });
    }

    /* ================= 烟花、星星、光点 ================= */
    const rnd = (a, b) => a + Math.random() * (b - a);
    const fx = (() => {
      let clock = 0, buf = new Float32Array(1 << 16), n = 0, bursts = [], bits = [], shooting = false, plan = [], from = -1, born = 0, cheer = 0, fade = 0, timer = 0;
      const me = { pose: 0 };
      const need = (k) => { if (n + k > buf.length) { const b = new Float32Array(buf.length * 2); b.set(buf); buf = b; } };
      const vert = (x, y, a, b, c, k, dot) => { buf[n++] = x; buf[n++] = y; buf[n++] = a; buf[n++] = b; buf[n++] = c[0] * k; buf[n++] = c[1] * k; buf[n++] = c[2] * k; buf[n++] = dot ? -1 : 1; };
      const dot = (x, y, r, c, k) => { need(48); const R = r * 3; [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => vert(x + a * R, y + b * R, a, b, c, k, true)); };
      // 一条火线：pts 从头到尾 [x, y, 半宽, 亮度]
      function line(pts, c) {
        need(48 * pts.length); let a = null;
        for (let i = 0; i < pts.length; i++) {
          const p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, [x, y, w, k] = pts[i], ux = -dy / l * w, uy = dx / l * w, b = [x + ux, y + uy, x - ux, y - uy, k];
          if (a) { vert(a[0], a[1], 1, 0, c, a[4]); vert(a[2], a[3], -1, 0, c, a[4]); vert(b[0], b[1], 1, 0, c, k); vert(b[0], b[1], 1, 0, c, k); vert(a[2], a[3], -1, 0, c, a[4]); vert(b[2], b[3], -1, 0, c, k); }
          a = b;
        }
      }
      const scr = (u, v) => [cam.x + u * cam.s, cam.y + v * cam.s];
      const stars = Array.from({ length: 200 }, (_, i) => { const h = (k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }; return { x: .016 + h(1) * .968, y: .01 + h(2) * .36, r: h(3) < .6 ? .45 : h(3) < .9 ? .6 : .85, a: .35 + h(4) * .5, c: h(5) < .5 ? [.72, .83, .79] : [1, .87, .64], k: h(6), p: h(7) * 6.28 }; }).filter((s) => s.k > s.y / .4 && !(s.x > .72 && s.y < .112) && !(s.x < .2 && s.y < .047) && !(s.x > .74 && s.y > .23)).slice(0, 40);

      // 落点 [u, v, 半径, 外圈, 内圈]（图里坐标）
      const SPOTS = [[74, 108, 52, GOLD, CORAL], [318, 86, 31, MINT, CREAM], [231, 56, 24, PINK, CREAM], [128, 60, 30, GOLD, MINT], [286, 66, 36, CORAL, GOLD], [52, 70, 27, MINT, CREAM]];
      const rise = (R) => .62 + R * .004; // 升空要几秒
      function shoot(i, big = 1) {
        const [u, v, R, c1, c2] = SPOTS[i], k = cam.s, right = u > 250; let x = clamp(u + rnd(-7, 7), (34 - cam.x) / cam.s, (W - 30 - cam.x) / cam.s), y = Math.max(v + rnd(-6, 6), (R * cam.s * .8 + 86 - cam.y) / cam.s);
        const top = A.f4[1] - 24 / k - R * big * .95; // 右边的不落到楼层名后面；抬高后让开右上角的胶囊
        if (right && y > top) { y = Math.max(top, (R * big * k + 8 - cam.y) / k); if (cam.y + (y - R * big) * k < 84) x = Math.min(x, (W - 100 - R * big * k * .7 - cam.x) / k); }
        const N = Math.round(mix(30, 58, clamp((R - 22) / 32))), S = [];
        const ring = (m, r, c, w) => { const a0 = rnd(0, 6.28); for (let j = 0; j < m; j++) { const z = 1 - 2 * (j + .5) / m, a = a0 + j * 2.39996, q = Math.sqrt(1 - z * z); const dx = Math.cos(a) * q + rnd(-.07, .07), dy = Math.sin(a) * q + rnd(-.07, .07); if (Math.hypot(dx, dy) < .3) continue; S.push({ dx, dy, r: r * rnd(.88, 1.06), c, w, life: rnd(1.45, 2.05), f: rnd(20, 34), p: rnd(0, 6.28) }); } };
        ring(N, R * big, c1, 1); ring(Math.round(N * .45), R * big * .55, c2, .8);
        bursts.push({ x, y, R: R * big, c: c1, S, t: clock, up: rise(R), sx: x + (187 - x) * (right ? .75 : .22) + rnd(-10, 10), sy: 330, hit: false });
      }
      // 先一阵，再隔三秒左右一朵：左上的大朵金色为主，右上绿色穿插。返回第一朵炸开还要几毫秒，大字和它同一刻出来
      const CYCLE = [0, 1, 3, 0, 4, 5, 0, 1]; let turnAt = 0;
      function fireworks(on) {
        if (!on) { shooting = false; plan = []; return 0; }
        if (shooting) return 0; shooting = true; turnAt = 0; const t = clock;
        plan = [[0, 0], [.38, 1], [.85, 2], [1.5, 4], [1.95, 3], [2.7, 0, 1.12], [2.95, 1, 1.1]].map(([d, i, b]) => [t + d, i, b]); wake(); return rise(SPOTS[0][2]) * 1000;
      }
      // 从这一层的窗边升起
      function spawn() {
        const w = A.win[from], q = Math.random(), i = q < .5 ? 0 : 2, a = w[i], b = w[i + 1], t = Math.random();
        bits.push({ x: mix(a[0], b[0], t), y: mix(a[1], b[1], t) + rnd(-8, 6), t: clock, life: rnd(1.9, 3.3), v: rnd(52, 112), sw: rnd(2, 6), p: rnd(0, 6.28), r: rnd(2.5, 4.7) });
      }
      function motes(i) { from = i; born = clock; fade = 0; if (i >= 0) for (let k = 0; k < 7; k++) spawn(); wake(); }
      function clear() { shooting = false; plan = []; from = -1; if (bursts.length || bits.length) { fade = fade || clock + 1e-3; wake(); } }

      me.tick = (dt) => {
        clock += dt;
        while (plan.length && plan[0][0] <= clock) { const [, i, b] = plan.shift(); shoot(i, b); if (!plan.length && shooting) plan.push([clock + (turnAt ? rnd(2.5, 3.5) : 2.4), CYCLE[turnAt++ % CYCLE.length]]); }
        if (from >= 0) { const r = clock - born < .8 ? 30 : 13; if (Math.random() < r * dt) spawn(); }
        for (const b of bursts) if (!b.hit && clock - b.t > b.up) { b.hit = true; cheer = clock + 1.9; }
        bursts = bursts.filter((b) => clock - b.t < b.up + 2.1); bits = bits.filter((b) => clock - b.t < b.life);
        if (fade && clock - fade > .35) { bursts = []; bits = []; fade = 0; }
        // 楼顶的人：天上开一朵就跳一阵
        const hop = get('party') > .5 && clock < cheer ? (clock % .52 < .26 ? 1 : 0) : 0; me.pose = hop;
      };
      me.busy = () => bursts.length > 0 || bits.length > 0 || from >= 0 || me.pose > 0 || get('party') > .5 && clock < cheer;
      me.next = () => { clearTimeout(timer); if (plan.length && !document.hidden) timer = setTimeout(() => { clock = Math.max(clock, plan.length ? plan[0][0] : 0); wake(); }, Math.max(0, plan[0][0] - clock) * 1000); };
      me.stop = () => clearTimeout(timer);
      me.flash = () => { let o = { x: 0, y: 0, r: 1, a: 0, c: [0, 0, 0] }; for (const b of bursts) { const t = clock - b.t - b.up; if (t < 0) continue; const a = Math.min(1, t / .05) * Math.exp(-t * 2.6) * b.R / 52 * (fade ? 0 : 1); if (a > o.a) { const p = scr(b.x, b.y); o = { x: p[0], y: p[1], r: b.R * cam.s * 2.6, a, c: b.c.map((v) => v * .035) }; } } return o; };
      me.paint = (S, night, view) => {
        n = 0; const s = cam.s, dim = fade ? clamp(1 - (clock - fade) / .35) : 1;
        if (night > .01) for (const q of stars) dot(q.x * W, q.y * H, q.r, q.c, q.a * night * (.78 + .22 * Math.sin(clock * 1.7 + q.p)));
        for (const b of bursts) {
          let t = clock - b.t;
          if (t < b.up + .25) { // 升空：一点亮光，拖着往下掉的火星
            const at = (q) => { const e = 1 - Math.pow(1 - clamp(q), 2.2); return scr(mix(b.sx, b.x, e), mix(b.sy, b.y, e)); }, k = t < b.up ? 1 : 1 - (t - b.up) / .25, P = [];
            for (let j = 0; j < 12; j++) { const q = t / b.up - j * .022, [x, y] = at(q); P.push([x + Math.sin(j * 2.1 + clock * 30) * j * .05, y, 1.5 - j * .09, q > 0 ? 1.5 * k * dim * Math.pow(1 - j / 12, 1.6) : 0]); }
            line(P, CREAM); if (t < b.up) dot(P[0][0], P[0][1], 1.1, [1, .85, .6], 2.6 * dim);
          }
          t -= b.up; if (t < 0) continue;
          const [cx, cy] = scr(b.x, b.y); if (t < .12) dot(cx, cy, 3 + 30 * t, b.c.map((v) => mix(v, 1, .45)), 2.6 * (1 - t / .12) * dim);
          for (const q of b.S) {
            const p = t / q.life; if (p >= 1) continue;
            const R = q.r * s, at = (x) => { x = Math.max(0, x); const e = 1 - Math.exp(-3.1 * x); return [cx + q.dx * R * e, cy + q.dy * R * e + R * (.115 * x * x + .02 * x)]; };
            const late = clamp((p - .55) / .45), tw = late > 0 ? mix(1, .35 + .65 * Math.abs(Math.sin(t * q.f + q.p)), late) : 1, k = (1 - late * late) * tw * dim * q.w * mix(1.9, 1.05, clamp(t * 1.5)) * mix(.3, 1, clamp(t / .2)), P = [], M = 16, tail = mix(1.05, .62, late) * (.35 + .65 * t);
            for (let j = 0; j < M; j++) { const u = j / (M - 1), [x, y] = at(t - Math.pow(u, 1.35) * tail); P.push([x, y, mix(1.2, .55, u) * Math.min(1.25, .75 + s * .25), k * mix(Math.pow(1 - u, .8), Math.pow(1 - u, 1.6), clamp(t))]); }
            const hot = Math.exp(-t * 5), c = q.c.map((v, i) => mix(v, [1, .82, .5][i], hot * .75)); line(P, late > 0 ? c.map((v, i) => v * mix(1, [1, .72, .5][i], late * .6)) : c);
            dot(P[0][0], P[0][1], .95 * mix(1, .7, late), c.map((v) => mix(v, 1, .22)), k * 1.7);
          }
        }
        const back = n / 8;
        for (const b of bits) { const t = clock - b.t, p = t / b.life, u = b.x + Math.sin(t * 1.9 + b.p) * b.sw, v = b.y - b.v * t * (1 - .22 * p), [x, y] = scr(u, v), r = b.r * (1 - .6 * p) * Math.min(1.2, s), k = ss(t / .22) * Math.pow(1 - p, .85) * dim; line([[x, y, r * .5, .55 * k], [x - Math.cos(t * 1.9 + b.p) * b.sw * .3, y + r * 5.5, r * .12, 0]], [1, .57, .17]); dot(x, y, r, [1, .65, .25], 1.7 * k); }
        if (!n) return;
        into(S); gl.useProgram(P.spark.p); P.spark.u.uView(view); gl.bindVertexArray(sparkV); gl.bindBuffer(gl.ARRAY_BUFFER, sparkB); gl.bufferData(gl.ARRAY_BUFFER, buf.subarray(0, n), gl.DYNAMIC_DRAW); gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.ONE_MINUS_DST_ALPHA, gl.ONE, gl.ZERO, gl.ONE); if (back) gl.drawArrays(gl.TRIANGLES, 0, back); // 在楼后面
        gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); if (n / 8 > back) gl.drawArrays(gl.TRIANGLES, back, n / 8 - back); gl.disable(gl.BLEND);
      };
      me.api = { motes, fireworks, clear };
      return me;
    })();

    /* ================= 什么时候重画 =================
       镜头由界面逐帧调，画面紧跟着在同一帧里画，门牌才不会和楼错开；镜头不动时由这里的循环画；都没有就停。 */
    let raf = 0, last = 0, camAt = -1e9, queued = false, stale = false; // stale：有新样子还没画出来
    function paint() { const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now; stale = false; step(now); fx.tick(dt); draw(); }
    const alive = () => Object.keys(tw).length > 0 || !!openNext || fx.busy();
    function loop() { raf = 0; if (document.hidden) return; if (performance.now() - camAt > 40) paint(); if (fresh && turn && !Object.keys(tw).length && !openNext) { fresh = false; tidy(); } if (alive() || queued || stale) raf = requestAnimationFrame(loop); else fx.next(); }
    function wake() { stale = true; if (raf || document.hidden) return; fx.stop(); if (performance.now() - last > 100) last = performance.now(); raf = requestAnimationFrame(loop); }
    function camera({ x, y, s }) {
      if (x === cam.x && y === cam.y && s === cam.s) return; cam = { x, y, s }; if (document.hidden) return;
      camAt = performance.now(); if (queued) return; queued = true; queueMicrotask(() => { queued = false; paint(); }); wake();
    }
    let off = false; // 外框里收起来时没有大小
    function resize() { W = canvas.clientWidth; H = canvas.clientHeight; off = off || !W || !H; if (!W || !H) return; if (off) { off = false; wake(); } D = Math.min(2, window.devicePixelRatio || 1); const w = Math.round(W * D), h = Math.round(H * D); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; paint(); } }
    document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; fx.stop(); for (const k in tw) tw[k].ms = 1; } else wake(); });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; canvas.style.visibility = 'hidden'; }); // 露出底下的天色，免得剩一块白
    canvas.addEventListener('webglcontextrestored', () => { setup(); const had = [...new Set([...Object.keys(T).filter((n) => T[n].t), ...needs(want)])]; had.forEach((n) => { entry(n).t = null; }); Promise.all(had.map(load)).then(() => { canvas.style.visibility = ''; wake(); }); });

    try { setup(); } catch (e) { console.warn('小楼画不出来：' + e.message); return dead; }
    new ResizeObserver(resize).observe(canvas); resize();
    // 首屏先到，其余按流程先后在后台取
    const FIRST = ['a-house', 'base-day', 'gnd-day'], ready = hurry(FIRST).then(async () => {
      let id; do { id = turn; await hurry(needs(want)); } while (id !== turn); // 打开就停在后面某一步时，那一步的图也算首屏
      const rest = [...ROOMS.flatMap((r) => ['lamp-' + r, 'glamp-' + r]), 'depth', 'lift', ...ROOMS.flatMap((r) => ['fbase-' + r, 'fdepth-' + r, 'flamp-' + r]), 'a-open1', 'open1-day', 'gopen1-day', 'olamp-1', 'base-dusk', 'gnd-dusk', 'lamp-f1', 'glamp-f1', 'base-blue', 'gnd-blue', 'lamp-sign', 'lamp-f2', 'glamp-f2', 'a-open2', 'open2-blue', 'gopen2-blue', 'olamp-2'];
      for (const n of Object.keys(L)) if (!rest.includes(n) && !FIRST.includes(n)) rest.push(n); for (const n of Object.keys(meta.cov || {})) if (!rest.includes('a-' + n) && n !== 'house') rest.push('a-' + n);
      const more = async () => { let n; while ((n = rest.shift())) { await quiet(); await take(n).catch(none); } }; for (let i = 0; i < 4; i++) more();
      if (!turn) begin(want, 0); paint();
    });
    return { ready, camera, set, need, soon, fx: fx.api };
  }
  window.HouseStage = { create };
})();
