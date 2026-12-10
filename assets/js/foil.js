/* Liquid Foil — a crumpled aluminium sheet rendered in a fragment shader.
 * Cursor presses ripples into the foil; `calm` (0..1) irons the creases out (driven by scroll).
 */
(function () {
  const VERT = `
attribute vec2 p;
void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

  const FRAG = `
precision highp float;
uniform vec2  uRes;
uniform float uTime;
uniform vec2  uMouse;      // 0..1
uniform float uPress;      // mouse energy
uniform float uCalm;       // 0 = crumpled, 1 = smooth
uniform float uTint;       // brand tint amount
uniform vec3  uDeep;       // deep colour (navy)
uniform float uSweep;      // position of the travelling light band

float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
}
// cellular creases: distance to nearest cell edge gives sharp folds
vec2 cell(vec2 p){
  vec2 i = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 g = vec2(float(x), float(y));
    vec2 o = vec2(hash(i+g), hash(i+g+17.1));
    o = 0.5 + 0.42*sin(uTime*0.08 + 6.2831*o);
    float d = length(g + o - f);
    if(d < d1){ d2 = d1; d1 = d; } else if(d < d2){ d2 = d; }
  }
  return vec2(d1, d2);
}
float heightF(vec2 p){
  float t = uTime;
  float crumple = 1.0 - uCalm;
  // big soft undulation (the sheet breathing)
  float h = 0.45*sin(p.x*0.7 + t*0.28) * cos(p.y*0.6 - t*0.21);
  h += 0.18*sin((p.x+p.y)*1.3 - t*0.35);
  // creases: large facets + a finer secondary fold layer
  vec2 c = cell(p*0.85);
  h += crumple * 0.95 * (c.y - c.x);
  vec2 c2 = cell(p*2.1 + 7.3);
  h += crumple * 0.22 * (c2.y - c2.x);
  // cursor press: a soft dent with a travelling ripple
  vec2 m = (uMouse - 0.5) * vec2(uRes.x/uRes.y, 1.0) * 4.0;
  float d = length(p - m);
  h += uPress * 0.35 * exp(-d*d*1.2) * sin(d*7.0 - t*4.0);
  h -= uPress * 0.45 * exp(-d*d*2.2);
  return h;
}
vec3 env(vec3 r){
  // studio: dark navy room with long softboxes
  float y = r.y*0.5+0.5;
  vec3 c = mix(uDeep*0.5, vec3(0.55,0.59,0.68), smoothstep(0.05, 1.0, y));
  float box1 = smoothstep(0.80, 0.98, sin(r.x*1.6 + r.y*0.9 + 0.6)*0.5+0.5);
  float box2 = smoothstep(0.88, 0.99, sin(r.x*-1.1 + r.y*2.2 + uTime*0.04)*0.5+0.5);
  c += vec3(1.0)*box1*0.95 + vec3(0.88,0.92,1.0)*box2*0.55;
  // a single warm key (star yellow) and a cool royal fill
  c += uTint * vec3(1.0,0.88,0.3) * pow(max(dot(r, normalize(vec3(0.6,0.5,0.62))),0.0), 60.0) * 0.9;
  c += uTint * vec3(0.26,0.28,0.79) * smoothstep(0.2, 1.0, -r.x) * 0.35;
  return c;
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (uv - 0.5) * vec2(uRes.x/uRes.y, 1.0) * 4.0;
  float e = 0.012;
  float h  = heightF(p);
  float hx = heightF(p + vec2(e, 0.0));
  float hy = heightF(p + vec2(0.0, e));
  vec3 n = normalize(vec3((h-hx)/e*0.34, (h-hy)/e*0.34, 1.0));
  vec3 v = vec3(0.0, 0.0, -1.0);
  vec3 r = reflect(v, n);
  vec3 col = env(r);
  // anisotropic brushed streaks
  col *= 0.95 + 0.05*noise(vec2(p.x*80.0, p.y*1.2));
  // fresnel deepen
  float fr = pow(1.0 - max(n.z, 0.0), 2.0);
  col = mix(col, uDeep*1.6, fr*0.75);
  // vignette into the page colour
  float vig = smoothstep(1.25, 0.25, length((uv-0.5)*vec2(1.25,1.0)));
  col = mix(uDeep, col, vig);
  // a band of light that travels across the sheet every few seconds, catching the facets
  float band = (uv.x*0.85 + uv.y*0.45) - uSweep;
  float catchL = pow(max(dot(r, normalize(vec3(-0.35, 0.25, 1.0))), 0.0), 3.0);
  col += exp(-band*band*90.0) * (0.10 + 0.55*catchL) * vec3(1.0, 0.97, 0.9) * vig;
  // gentle film grain
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.02;
  gl_FragColor = vec4(col, 1.0);
}`;

  function FoilCanvas(canvas, opts) {
    opts = opts || {};
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) { canvas.classList.add('no-webgl'); return { set() {}, destroy() {} }; }

    function sh(type, src) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
      return s;
    }
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ['uRes', 'uTime', 'uMouse', 'uPress', 'uCalm', 'uTint', 'uDeep', 'uSweep'].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));
    const deep = opts.deep || [0.035, 0.043, 0.13];
    gl.uniform3f(U.uDeep, deep[0], deep[1], deep[2]);

    const state = { calm: opts.calm || 0, tint: opts.tint == null ? 1 : opts.tint, mx: 0.62, my: 0.45, tx: 0.62, ty: 0.45, press: 0.25, targetPress: 0.25 };
    let quality = opts.quality || 0.6;
    let dirty = true, frames = 0, slow = 0, lastNow = 0;
    let w = 0, h = 0, raf = 0, visible = true, t0 = performance.now();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2) * quality;
      w = Math.max(2, Math.floor(canvas.clientWidth * dpr));
      h = Math.max(2, Math.floor(canvas.clientHeight * dpr));
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
      dirty = true;
    }
    function onMove(e) {
      const r = canvas.getBoundingClientRect();
      state.tx = (e.clientX - r.left) / r.width;
      state.ty = 1 - (e.clientY - r.top) / r.height;
      state.targetPress = 1;
    }
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!visible) { lastNow = 0; return; }
      // adaptive resolution: if frames run long, render fewer pixels (never below 0.3)
      if (lastNow && !reduce) {
        const dt = now - lastNow;
        if (dt < 200) { frames++; if (dt > 24) slow++; }
        if (frames >= 45) { if (slow > 25 && quality > 0.3) { quality = Math.max(0.3, quality * 0.75); resize(); } frames = slow = 0; }
      }
      lastNow = now;
      if (reduce && !dirty) return; // static frame for reduced motion
      dirty = false;
      const t = reduce ? 8 : (now - t0) / 1000;
      const cycle = 7.5, ph = (t % cycle) / cycle;
      gl.uniform1f(U.uSweep, reduce ? -2.0 : -0.6 + ph * 3.2);
      state.mx += (state.tx - state.mx) * 0.06;
      state.my += (state.ty - state.my) * 0.06;
      state.press += (state.targetPress - state.press) * 0.04;
      state.targetPress += (0.25 - state.targetPress) * 0.02;
      gl.uniform2f(U.uRes, w, h);
      gl.uniform1f(U.uTime, t);
      gl.uniform2f(U.uMouse, state.mx, state.my);
      gl.uniform1f(U.uPress, state.press);
      gl.uniform1f(U.uCalm, state.calm);
      gl.uniform1f(U.uTint, state.tint);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    const io = new IntersectionObserver((es) => (visible = es[0].isIntersecting));
    io.observe(canvas);
    raf = requestAnimationFrame(frame);
    canvas.classList.add('is-live');

    return {
      set(k, v) { state[k] = v; dirty = true; },
      destroy() { cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener('resize', resize); window.removeEventListener('pointermove', onMove); },
    };
  }
  window.FoilCanvas = FoilCanvas;
})();
