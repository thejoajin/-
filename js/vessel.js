/* 배경 모션그래픽 — 물레 위에서 형태가 바뀌는 입자 그릇 (WebGL, 외부 라이브러리 없음)
   window.Vessel.init(canvas) → { set(state, dur), morph(name, dur), names }               */
(function () {
  "use strict";

  /* ── 회전체 단면(프로파일): [반지름, 높이] 를 아래에서 위로 ── */
  var PROFILES = {
    moon: [[0, -.93], [.34, -.93], [.4, -.88], [.72, -.56], [.97, -.06], [.9, .4], [.6, .76], [.37, .88], [.37, .95], [.43, 1]],
    lump: [[0, -.5], [.72, -.5], [.88, -.3], [.8, 0], [.56, .24], [.26, .38], [0, .42]],
    vase: [[0, -1], [.3, -1], [.34, -.95], [.56, -.6], [.62, -.2], [.45, .25], [.22, .6], [.2, .8], [.31, .97], [.36, 1]],
    bowl: [[0, -.45], [.3, -.45], [.33, -.4], [.7, -.1], [1, .3], [1.08, .46], [1.02, .44], [.66, -.02], [.3, -.3], [0, -.33]]
  };

  function rng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* Catmull-Rom 으로 부드럽게 만든 단면에서, 표면적에 비례해 점을 뽑는 표본기 */
  function sampler(pts) {
    var poly = [], n = pts.length, i, k;
    for (i = 0; i < n - 1; i++) {
      var p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, n - 1)];
      for (k = 0; k < 40; k++) {
        var t = k / 40, t2 = t * t, t3 = t2 * t;
        poly.push([
          .5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          .5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
        ]);
      }
    }
    poly.push(pts[n - 1]);
    var cdf = [0];
    for (i = 1; i < poly.length; i++) {
      var dx = poly[i][0] - poly[i - 1][0], dy = poly[i][1] - poly[i - 1][1];
      cdf.push(cdf[i - 1] + Math.sqrt(dx * dx + dy * dy) * (Math.max(poly[i][0], 0) + .06));
    }
    var total = cdf[cdf.length - 1];
    return function (u) {            // u ∈ [0,1] → [r, y]
      var target = u * total, lo = 0, hi = cdf.length - 1;
      while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (cdf[mid] < target) lo = mid; else hi = mid; }
      var f = (target - cdf[lo]) / Math.max(cdf[hi] - cdf[lo], 1e-9);
      return [Math.max(poly[lo][0] + (poly[hi][0] - poly[lo][0]) * f, 0), poly[lo][1] + (poly[hi][1] - poly[lo][1]) * f];
    };
  }

  /* 회전체: 물레 자국처럼 보이도록 점의 2/3 는 가로 고리 위에 놓습니다 */
  function revolve(name, N, seed, rings) {
    var s = sampler(PROFILES[name]), R = rng(seed), out = new Float32Array(N * 3);
    for (var i = 0; i < N; i++) {
      var u = R() < .68 ? (Math.floor(R() * rings) + .5) / rings : R();
      var ry = s(u), a = R() * Math.PI * 2, j = (R() - .5) * .006;
      out[i * 3] = Math.cos(a) * (ry[0] + j); out[i * 3 + 1] = ry[1]; out[i * 3 + 2] = Math.sin(a) * (ry[0] + j);
    }
    return out;
  }
  /* 여러 개의 작은 그릇 — 한 사람의 손에서 여러 사람의 손으로 */
  function many(N, seed) {
    var base = revolve("moon", N, seed, 26), K = 7, sc = .27, out = new Float32Array(N * 3);
    for (var i = 0; i < N; i++) {
      var k = i % K, a = k / K * Math.PI * 2, r = .95, y = (k % 2 ? .16 : -.16);
      out[i * 3] = base[i * 3] * sc + Math.cos(a) * r; out[i * 3 + 1] = base[i * 3 + 1] * sc + y; out[i * 3 + 2] = base[i * 3 + 2] * sc + Math.sin(a) * r;
    }
    return out;
  }
  /* 궤도와 별무리 — 넓어진 경험 */
  function orbit(N, seed) {
    var R = rng(seed), out = new Float32Array(N * 3), rings = [[.55, .2, .1], [.8, -.5, .3], [1.02, .9, -.2], [1.22, -.15, .75], [1.36, .45, -.6]];
    for (var i = 0; i < N; i++) {
      var x, y, z;
      if (R() < .72) {
        var g = rings[i % rings.length], a = R() * Math.PI * 2, rr = g[0] + (R() - .5) * .025;
        x = Math.cos(a) * rr; y = (R() - .5) * .02; z = Math.sin(a) * rr;
        var c = Math.cos(g[1]), s = Math.sin(g[1]), y1 = y * c - z * s, z1 = y * s + z * c; y = y1; z = z1;   // x축 기울임
        c = Math.cos(g[2]); s = Math.sin(g[2]); var x1 = x * c - y * s; y1 = x * s + y * c; x = x1; y = y1;   // z축 기울임
      } else {
        var th = R() * Math.PI * 2, ph = Math.acos(2 * R() - 1), rad = R() < .25 ? .16 * Math.cbrt(R()) : .5 + R() * .95;
        x = Math.sin(ph) * Math.cos(th) * rad; y = Math.cos(ph) * rad * .8; z = Math.sin(ph) * Math.sin(th) * rad;
      }
      out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
    }
    return out;
  }

  var VS = [
    "attribute vec3 aA,aB; attribute vec4 aR;",
    "uniform float uMix,uTime,uExplode,uScale,uAspect,uPx,uAlpha,uSpin; uniform vec2 uCenter,uMouse;",
    "varying float vShade,vAlpha;",
    "mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}",
    "void main(){",
    "  float m=clamp(uMix*1.45-aR.x*.45,0.,1.); m=m*m*(3.-2.*m);",
    "  vec3 p=mix(aA,aB,m); float k=sin(m*3.14159);",
    "  p.xz=rot(k*(1.2+aR.y*2.4))*p.xz; p+=k*(aR.yzw-.5)*.55;",
    "  p+=.007*vec3(sin(uTime*1.3+aR.x*40.),cos(uTime*1.1+aR.y*40.),sin(uTime*.9+aR.z*40.));",
    "  vec3 d=normalize(aR.yzw-.5+1e-4); float e=uExplode*(1.+aR.x*2.6);",
    "  p+=d*e; p.y+=sin(uTime*.35+aR.z*6.283)*.12*uExplode;",
    "  p.xz=rot(uSpin+uMouse.x*.5)*p.xz;",
    "  vec3 nr=normalize(vec3(p.x,.25*p.y,p.z)+1e-4);",
    "  p.yz=rot(-.3+uMouse.y*.22)*p.yz;",
    "  float l=max(dot(nr,normalize(vec3(-.55,.45,.7))),0.);",
    "  vShade=.14+.95*pow(l,1.6)+.25*pow(max(nr.x*.9-nr.z*.2,0.),3.);",
    "  float z=max(p.z+3.4,1.3); vec2 s=p.xy*(2.3/z)*uScale; s.x/=uAspect;",
    "  gl_Position=vec4(s+uCenter,0.,1.);",
    "  gl_PointSize=min(uPx*(.7+aR.w*1.6)*(3.4/z)*mix(uScale,1.,.5),uPx*4.5);",
    "  vAlpha=uAlpha*(.3+.7*aR.z)*(1.-.55*smoothstep(0.,1.,uExplode));",
    "}"
  ].join("\n");
  var FS = [
    "precision mediump float; varying float vShade,vAlpha; uniform vec3 uC1,uC2;",
    "void main(){ float r=length(gl_PointCoord-.5); float a=smoothstep(.5,.12,r);",
    "  vec3 c=mix(uC1,uC2,clamp(vShade,0.,1.)); gl_FragColor=vec4(c*a*vAlpha*(.35+vShade),0.); }"
  ].join("\n");

  function init(canvas) {
    var gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
    if (!gl) return null;
    var small = Math.min(innerWidth, innerHeight) < 700;
    var N = small ? 14000 : 36000, dpr = Math.min(devicePixelRatio || 1, 2);

    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s; }
    var prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    var U = {}; ["uMix", "uTime", "uExplode", "uScale", "uAspect", "uPx", "uAlpha", "uSpin", "uCenter", "uMouse", "uC1", "uC2"].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    var locA = gl.getAttribLocation(prog, "aA"), locB = gl.getAttribLocation(prog, "aB"), locR = gl.getAttribLocation(prog, "aR");

    var shapes = { moon: revolve("moon", N, 11, 78), lump: revolve("lump", N, 12, 46), vase: revolve("vase", N, 13, 84), bowl: revolve("bowl", N, 14, 70), many: many(N, 15), orbit: orbit(N, 16) };
    var buf = {}; Object.keys(shapes).forEach(function (k) { buf[k] = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf[k]); gl.bufferData(gl.ARRAY_BUFFER, shapes[k], gl.STATIC_DRAW); });
    var R = rng(99), rnd = new Float32Array(N * 4); for (var i = 0; i < N * 4; i++) rnd[i] = R();
    var rb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, rb); gl.bufferData(gl.ARRAY_BUFFER, rnd, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(locR); gl.vertexAttribPointer(locR, 4, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(locA); gl.enableVertexAttribArray(locB);

    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);
    gl.uniform3f(U.uC1, .82, .33, .13); gl.uniform3f(U.uC2, 1, .93, .82);

    var st = { x: 0, y: 0, scale: 1, alpha: 0, explode: 0, mix: 1 }, from = "moon", to = "moon", mouse = { x: 0, y: 0, tx: 0, ty: 0 }, spin = 0, last = 0, W = 0, H = 0;
    function bind() {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf[from]); gl.vertexAttribPointer(locA, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf[to]); gl.vertexAttribPointer(locB, 3, gl.FLOAT, false, 0, 0);
    }
    bind();
    function resize() {
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); gl.viewport(0, 0, canvas.width, canvas.height);
    }
    resize(); addEventListener("resize", resize);
    addEventListener("pointermove", function (e) { mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });

    var cleared = false;
    function frame(t) {
      requestAnimationFrame(frame);
      var dt = Math.min((t - last) / 1000, .05); last = t;
      if (st.alpha < .004 || document.hidden) { if (!cleared) { gl.clear(gl.COLOR_BUFFER_BIT); cleared = true; } return; }
      cleared = false;
      mouse.x += (mouse.tx - mouse.x) * .05; mouse.y += (mouse.ty - mouse.y) * .05;
      spin += dt * (.22 + Math.sin(st.mix * Math.PI) * 1.6);          // 형태가 바뀔 때 물레가 빨라집니다
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(U.uMix, st.mix); gl.uniform1f(U.uTime, t / 1000); gl.uniform1f(U.uExplode, st.explode);
      gl.uniform1f(U.uScale, st.scale * Math.min(1, W / H * 1.2)); gl.uniform1f(U.uAspect, W / H); gl.uniform1f(U.uPx, 1.55 * dpr);
      gl.uniform1f(U.uAlpha, st.alpha); gl.uniform1f(U.uSpin, spin);
      gl.uniform2f(U.uCenter, st.x, st.y); gl.uniform2f(U.uMouse, mouse.x, mouse.y);
      gl.drawArrays(gl.POINTS, 0, N);
    }
    requestAnimationFrame(frame);

    var g = window.gsap;
    return {
      names: Object.keys(shapes),
      state: st,
      set: function (o, dur) {
        if (!g || dur === 0) { for (var k in o) st[k] = o[k]; return; }
        g.to(st, Object.assign({ duration: dur || 1.4, ease: "power3.inOut", overwrite: "auto" }, o));
      },
      morph: function (name, dur) {
        if (!buf[name] || name === to) return;
        if (st.mix >= .5) from = to;       // 진행 중이던 변형은 가까운 쪽에서 이어받습니다
        to = name; bind(); st.mix = 0;
        if (g) { g.killTweensOf(st, "mix"); g.to(st, { mix: 1, duration: dur || 2.2, ease: "power2.inOut" }); } else st.mix = 1;
      }
    };
  }
  window.Vessel = { init: init };
})();
