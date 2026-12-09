/* SanderSax r32 — Five original visual worlds in image, color, and light */
(() => {
  'use strict';

  const SINGLES = [
    { slug: 'through-the-time', title: 'Through the Time', date: '10 November 2026', iso: '2026-11-10', slit: 0.44, accent: [0.92, 0.18, 0.08] },
    { slug: 'breadcrumbs',      title: 'Breadcrumbs',      date: '30 October 2026',  iso: '2026-10-30', slit: 0.36, accent: [0.68, 0.62, 0.44] },
    { slug: 'on-sound',         title: 'On Sound',         date: '29 October 2026',  iso: '2026-10-29', slit: 0.50, accent: [0.82, 0.34, 0.42] },
    { slug: 'fantasy',          title: 'Fantasy',          date: '14 October 2026',  iso: '2026-10-14', slit: 0.235, accent: [0.24, 0.38, 0.86] },
    { slug: 'my-dose',          title: 'My Dose',          date: '9 October 2026',   iso: '2026-10-09', slit: 0.48,  accent: [0.64, 0.68, 0.72] },
    { slug: 'panned-out',       title: 'Panned Out',       date: '5 October 2026',   iso: '2026-10-05', slit: 0.60, accent: [0.88, 0.68, 0.24] }
  ];

  const ALBUMS = [
    { slug: 'holdat',           title: 'HOLDAT!',                                          date: '2 October 2026',   iso: '2026-10-02' },
    { slug: 'red-sun-bushehir', title: 'Red Sun: Bushehir',                                date: '20 August 2026',   iso: '2026-08-20' },
    { slug: 'magic-worn-off',   title: 'Magic Worn Off',                                   date: '19 August 2026',   iso: '2026-08-19' },
    { slug: 'full-extension',   title: 'FULL EXTENSION',                                   date: '23 February 2026', iso: '2026-02-23' },
    { slug: 'face',             title: 'i look. at YOUR! FACE! and i FUCKING! feel nothing.', date: '6 January 2026', iso: '2026-01-06' }
  ];

  /* Preserve clean circular capital O in Lineal when ss01 is enabled */
  const fixO = s => s.replace(/O/g, '<span class="o">O</span>');

  const WAYS = [
    { id: 1, name: 'Photo-Finish', kind: 'gl', ground: [0.051, 0.043, 0.039] },
    { id: 2, name: 'Light Table',  kind: '2d', ground: [0.922, 0.902, 0.867] },
    { id: 3, name: 'Split-Flap',   kind: '2d', ground: [0.043, 0.051, 0.071] },
    { id: 4, name: 'Sleeve Stack', kind: 'gl', ground: [0.090, 0.082, 0.078] },
    { id: 5, name: 'Stage Apron',  kind: 'gl', ground: [0.067, 0.059, 0.059] }
  ];

  /* =========================================================================
     SHARED GLSL PREAMBLE (Ways 1, 4, 5)
     ========================================================================= */
  const GL_PRE = `precision highp float;
uniform vec2 uRes;
uniform vec2 uOff;
uniform float uT;
uniform float uDpr;
uniform vec2 uTouch;
uniform float uTA;
uniform sampler2D uTex;
uniform vec4 uCov;
uniform vec3 uAcc;
uniform float uSlit;

float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 sat(vec3 c, float k) { return mix(vec3(luma(c)), c, k); }
vec3 clampLuma(vec3 c, float maxL) {
  float l = luma(c);
  if (l > maxL) c *= maxL / max(l, 0.0001);
  return c;
}
vec3 wallRaw(float idx, vec2 uv) {
  float u = (mod(floor(idx + 0.001), 11.0) + clamp(uv.x, 0.004, 0.996)) / 11.0;
  float v = clamp(1.0 - uv.y, 0.004, 0.996);
  return texture2D(uTex, vec2(u, v)).rgb;
}
vec3 wallCont(vec2 q) {
  return texture2D(uTex, vec2(fract(q.x / 11.0), clamp(1.0 - q.y, 0.004, 0.996))).rgb;
}
vec3 wallContB(vec2 q, float b) {
  return texture2D(uTex, vec2(fract(q.x / 11.0), clamp(1.0 - q.y, 0.004, 0.996)), b).rgb;
}
vec3 cov(vec2 uv) {
  return texture2D(uTex, vec2(clamp(uv.x, 0.004, 0.996), clamp(1.0 - uv.y, 0.004, 0.996))).rgb;
}
vec3 covB(vec2 uv, float b) {
  return texture2D(uTex, vec2(clamp(uv.x, 0.004, 0.996), clamp(1.0 - uv.y, 0.004, 0.996)), b).rgb;
}
float wmBandScrim(vec2 p, float a, float strength) {
  float cx = abs(p.x - a * 0.5) / max(a * 0.45, 0.2);
  float cy = abs(p.y - 0.50) / 0.22;
  float band = exp(-(cx * cx * 0.45 + cy * cy * 1.65));
  return 1.0 - strength * band;
}
float sideMargin(vec2 p, float a) {
  float u = p.x / max(a, 0.01);
  float edge = uRes.x > 640.0 ? 0.045 : 0.015;
  return smoothstep(0.0, edge, u) * smoothstep(1.0, 1.0 - edge, u);
}
`;

  /* =========================================================================
     WAY 1: PHOTO-FINISH — Optical streak camera & moving photographic read-head
     ========================================================================= */
  const H1 = GL_PRE + `
const vec3 G = vec3(0.051, 0.043, 0.039);
void main() {
  vec2 P = (gl_FragCoord.xy - uOff) / uDpr;
  float a = uRes.x / uRes.y;
  vec2 p = P / uRes.y;
  float px = 1.0 / uRes.y;

  /* Asymmetric auto read-head glide; touch/hover drags the slit directly */
  float autoSlit = a * (0.54 + 0.24 * sin(uT * 0.26));
  float slitX = mix(autoSlit, clamp(uTouch.x, a * 0.14, a * 0.80), uTA);
  float apW = clamp(a * 0.22, 0.46, 0.88);
  float feed = uT * 0.14;

  vec3 col = G;
  float vCrop = clamp(0.06 + p.y * 0.88, 0.01, 0.99);

  if (p.x < slitX) {
    /* Left of the optical slit: horizontal photo-finish streaks pulled from the moving covers */
    float dist = slitX - p.x;
    float qx = feed - dist * 0.11;
    vec3 streak = wallCont(vec2(qx, vCrop));
    streak = sat(pow(max(streak, 0.0), vec3(1.06)), 1.24);
    float decay = 0.86 * exp(-dist * 0.28) + 0.14;
    col = mix(G, streak * 0.82, decay);
  } else if (p.x <= slitX + apW) {
    /* Inside the crisp photographic aperture window: unstretched real cover image */
    float localX = p.x - slitX;
    vec3 crisp = wallCont(vec2(feed + localX * 0.92, vCrop));
    crisp = sat(pow(max(crisp, 0.0), vec3(1.04)), 1.12);
    col = crisp * 0.86;
  } else {
    /* Right of aperture: dim incoming pre-exposure strip */
    float localX = p.x - slitX;
    vec3 pre = wallCont(vec2(feed + localX * 0.92, vCrop));
    pre = mix(vec3(luma(pre)), pre, 0.38);
    float fadeR = exp(-(p.x - (slitX + apW)) * 0.55);
    col = mix(G, pre * 0.26, 0.35 + 0.65 * fadeR);
  }

  /* Crisp 1px optical read-head line on the slit leading edge + subtle aperture right rule */
  float headLine = 1.0 - smoothstep(0.0, px * 1.4, abs(p.x - slitX));
  float tailLine = 1.0 - smoothstep(0.0, px * 1.2, abs(p.x - (slitX + apW)));
  col += vec3(0.92, 0.87, 0.80) * headLine * 0.32;
  col += vec3(0.92, 0.87, 0.80) * tailLine * 0.12;

  float tb = smoothstep(0.0, 0.06, p.y) * smoothstep(1.0, 0.94, p.y);
  col = mix(G, col * wmBandScrim(p, a, 0.36), tb * sideMargin(p, a));
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

  const R1 = GL_PRE + `
const vec3 G = vec3(0.051, 0.043, 0.039);
void main() {
  vec2 P = (gl_FragCoord.xy - uOff) / uDpr;
  float covRight = uCov.x + uCov.z;
  float covBot = uCov.y - uCov.z;
  float covSize = uCov.z * 2.0;

  vec3 col = G;
  float v = (P.y - covBot) / max(covSize, 1.0);
  if (P.x >= covRight && v >= 0.0 && v <= 1.0) {
    float span = max(uRes.x - covRight - 16.0, 1.0);
    float uRow = clamp((P.x - covRight) / span, 0.0, 1.0);

    /* Sample razor-sharp horizontal optical strata aligned 1:1 vertically with the cover */
    float sampleU = clamp(uSlit + uRow * 0.10, 0.02, 0.98);
    vec3 raw = cov(vec2(sampleU, clamp(v, 0.01, 0.99)));
    vec3 vivid = sat(pow(max(raw, 0.0), vec3(1.12)), 1.32);

    /* Lift very dark covers slightly while keeping text legibility strictly capped */
    float lm = luma(vivid);
    float boost = mix(1.35, 0.72, smoothstep(0.08, 0.55, lm));
    vec3 strata = vivid * boost * 0.44;

    /* Calm luminance ceiling across the text area, tapering smoothly to ground on the right */
    float fade = (1.0 - smoothstep(0.14, 0.98, uRow)) * smoothstep(0.0, 4.0, P.x - covRight);
    float yEdge = smoothstep(0.0, 1.5, P.y - covBot) * smoothstep(0.0, 1.5, (covBot + covSize) - P.y);
    strata = clampLuma(strata, 0.155);
    col = mix(G, G + strata, fade * yEdge);

    /* Crisp 1px vertical optical-slit seam right beside the cover */
    float seam = 1.0 - smoothstep(0.0, 1.5, abs(P.x - (covRight + 1.0)));
    col += (vivid * 0.35 + vec3(0.12)) * seam * 0.42 * yEdge;
  }

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

  /* =========================================================================
     WAY 4: SLEEVE STACK — Asymmetric stepped vertical cover plates & sleeve tabs
     ========================================================================= */
  const H4 = GL_PRE + `
const vec3 G = vec3(0.090, 0.082, 0.078);
void main() {
  vec2 P = (gl_FragCoord.xy - uOff) / uDpr;
  float a = uRes.x / uRes.y;
  vec2 p = P / uRes.y;
  float u = p.x / max(a, 0.01);
  float px = 1.0 / uRes.y;

  /* Five asymmetric vertical plate boundaries */
  float b0 = 0.00, b1 = 0.17, b2 = 0.42, b3 = 0.64, b4 = 0.84, b5 = 1.00;
  float gap = 3.0 / max(uRes.x, 1.0);

  int idx = 0;
  float x0 = b0, x1 = b1, insetY = 0.09;
  if (u < b1) { idx = 0; x0 = b0; x1 = b1; insetY = 0.10; }
  else if (u < b2) { idx = 1; x0 = b1; x1 = b2; insetY = 0.03; }
  else if (u < b3) { idx = 2; x0 = b2; x1 = b3; insetY = 0.07; }
  else if (u < b4) { idx = 3; x0 = b3; x1 = b4; insetY = 0.12; }
  else { idx = 4; x0 = b4; x1 = b5; insetY = 0.05; }

  /* Determine active front sleeve (stepped beat every 2.4s, or pointer focus) */
  float stepTime = floor(uT / 2.4);
  float autoActive = mod(stepTime, 5.0);
  float touchIdx = 0.0;
  float tu = uTouch.x / max(a, 0.01);
  if (tu < b1) touchIdx = 0.0;
  else if (tu < b2) touchIdx = 1.0;
  else if (tu < b3) touchIdx = 2.0;
  else if (tu < b4) touchIdx = 3.0;
  else touchIdx = 4.0;
  float activeF = uTA > 0.25 ? touchIdx : autoActive;

  float fIdx = float(idx);
  float dist = abs(fIdx - activeF);
  float isFront = 1.0 - smoothstep(0.0, 0.6, dist);
  float lift = isFront * 0.035;

  float inX = step(x0 + gap, u) * step(u, x1 - gap);
  float yLow = max(0.02, insetY - lift);
  float yHigh = min(0.98, 1.0 - insetY * 0.72 + lift * 0.5);
  float inY = step(yLow, p.y) * step(p.y, yHigh);

  vec3 col = G;
  if (inX > 0.5 && inY > 0.5) {
    /* Each plate holds a distinct real cover from the 11-record catalog, advancing smoothly by slot */
    float cycle = floor((stepTime + (4.0 - fIdx)) / 5.0);
    float coverNum = mod(fIdx * 2.0 + cycle * 3.0, 11.0);

    float plateW = (x1 - x0) * a;
    float plateH = yHigh - yLow;
    float localU = (p.x - x0 * a) / max(plateW, 0.01);
    float localV = (p.y - yLow) / max(plateH, 0.01);

    /* Aspect-preserving cover crop centered cleanly per sleeve */
    float aspect = plateW / max(plateH, 0.01);
    vec2 cropUV = vec2(0.5 + (localU - 0.5) * min(aspect, 1.0), 0.5 + (localV - 0.5) * min(1.0 / max(aspect, 0.01), 1.0));
    vec3 img = wallRaw(coverNum, cropUV);
    img = sat(pow(max(img, 0.0), vec3(1.06)), mix(0.76, 1.18, isFront));

    /* Discrete studio key-light exposure tiers (zero blur, crisp depth planes) */
    float tier = dist < 0.5 ? 0.78 : (dist < 1.5 ? 0.44 : (dist < 2.5 ? 0.26 : 0.17));
    col = mix(G, img * tier, 0.94);

    /* Crisp 1px top & leading-edge studio rim catch */
    float leftEdge = 1.0 - smoothstep(0.0, px * 1.4 / max(plateW, 0.01), localU);
    float topEdge = 1.0 - smoothstep(0.0, px * 1.4 / max(plateH, 0.01), 1.0 - localV);
    vec3 rimCol = mix(vec3(0.90, 0.86, 0.80), img * 1.5 + 0.15, 0.45);
    col += rimCol * (leftEdge * 0.24 + topEdge * 0.28) * mix(0.32, 1.0, isFront);
  }

  col = mix(G, col * wmBandScrim(p, a, 0.44), sideMargin(p, a));
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

  const R4 = GL_PRE + `
const vec3 G = vec3(0.090, 0.082, 0.078);
void main() {
  vec2 P = (gl_FragCoord.xy - uOff) / uDpr;
  float covRight = uCov.x + uCov.z;
  float covBot = uCov.y - uCov.z;
  float covSize = uCov.z * 2.0;

  vec3 col = G;
  if (P.x >= covRight) {
    float dx = P.x - covRight;
    float scaleX = uRes.x > 640.0 ? 1.85 : 1.0;
    float w1 = 44.0 * scaleX;
    float w2 = 34.0 * scaleX;
    float w3 = 26.0 * scaleX;

    /* Three nested sleeve-crop tabs stepping outward from behind the cover */
    int tab = 0;
    float tLeft = 0.0, tW = 1.0, yPad = 0.0, uOffCrop = 0.0, expo = 0.0;
    if (dx < w1) {
      tab = 1; tLeft = 0.0; tW = w1; yPad = 4.0; uOffCrop = 0.24; expo = 0.26;
    } else if (dx < w1 + w2) {
      tab = 2; tLeft = w1; tW = w2; yPad = 8.0; uOffCrop = 0.52; expo = 0.16;
    } else if (dx < w1 + w2 + w3) {
      tab = 3; tLeft = w1 + w2; tW = w3; yPad = 12.0; uOffCrop = 0.74; expo = 0.09;
    }

    if (tab > 0) {
      float localH = max(covSize - yPad * 2.0, 1.0);
      float v = (P.y - (covBot + yPad)) / localH;
      if (v >= 0.0 && v <= 1.0) {
        float lx = (dx - tLeft) / max(tW, 1.0);
        vec2 uv = vec2(clamp(uOffCrop + lx * 0.22, 0.02, 0.98), clamp(v, 0.02, 0.98));
        vec3 img = sat(cov(uv), 1.15) * expo;
        img = clampLuma(img, 0.135);
        col = G + img;

        /* Crisp 1px sleeve right-spine & top/bottom jacket edge */
        float rEdge = 1.0 - smoothstep(0.0, 1.35 / max(tW, 1.0), 1.0 - lx);
        float tbEdge = (1.0 - smoothstep(0.0, 1.2 / localH, v)) + (1.0 - smoothstep(0.0, 1.2 / localH, 1.0 - v));
        float edgeStr = tab == 1 ? 0.38 : (tab == 2 ? 0.26 : 0.16);
        col += (uAcc * 0.48 + vec3(0.34)) * rEdge * edgeStr;
        col += vec3(0.26) * tbEdge * edgeStr * 0.50;
      }
    }
  }

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

  /* =========================================================================
     WAY 5: STAGE APRON — Asymmetric cyclorama projection & matte stage floor
     ========================================================================= */
  const H5 = GL_PRE + `
const vec3 WALL = vec3(0.067, 0.059, 0.059);
const vec3 FLOOR = vec3(0.088, 0.080, 0.078);
void main() {
  vec2 P = (gl_FragCoord.xy - uOff) / uDpr;
  float a = uRes.x / uRes.y;
  vec2 p = P / uRes.y;
  float px = 1.0 / uRes.y;

  float horizon = 0.34;
  /* Single asymmetric architectural projection window on the dark back wall */
  float projW = clamp(a * 0.56, 0.95, 1.55);
  float autoCenter = a * (0.56 + 0.12 * sin(uT * 0.22));
  float center = mix(autoCenter, clamp(uTouch.x, projW * 0.42, a - projW * 0.42), uTA);
  float x0 = center - projW * 0.5;
  float x1 = center + projW * 0.5;

  /* Crisp theatrical shutter dip between covers every 3.4s — zero ghostly double exposure */
  float cycle = uT / 3.4;
  float cA = floor(cycle);
  float fc = fract(cycle);
  float shutter = smoothstep(0.0, 0.08, fc) * (1.0 - smoothstep(0.92, 1.0, fc));

  float inProjX = smoothstep(x0 - px * 6.0, x0 + px * 6.0, p.x) * (1.0 - smoothstep(x1 - px * 6.0, x1 + px * 6.0, p.x));
  float projU = clamp((p.x - x0) / max(projW, 0.01), 0.0, 1.0);

  vec3 col = WALL;
  if (p.y >= horizon) {
    float hy = (p.y - horizon) / (1.0 - horizon);
    vec2 uv = vec2(projU, clamp(0.10 + hy * 0.80, 0.02, 0.98));
    vec3 img = wallRaw(cA, uv);
    img = sat(pow(max(img, 0.0), vec3(1.08)), 1.15);

    float topMask = smoothstep(1.0, 0.84, p.y);
    col = mix(WALL, img * 0.80, inProjX * topMask * shutter);
  } else {
    /* Matte dark stage floor: clean vertical downward bounce light, zero water ripples */
    float depth = (horizon - p.y) / horizon;
    float bounceV = clamp(0.12 + depth * 0.48, 0.02, 0.96);
    vec2 uv = vec2(projU, bounceV);
    vec3 bounce = sat(wallRaw(cA, uv), 1.26);

    float falloff = pow(1.0 - depth, 1.70) * 0.56 * shutter;
    /* Floor reflection widens softly at shallow grazing angles */
    float wideMask = smoothstep(x0 - 0.14 * depth - px * 10.0, x0 + px * 10.0, p.x)
                   * (1.0 - smoothstep(x1 - px * 10.0, x1 + 0.14 * depth + px * 10.0, p.x));
    vec3 floorBase = mix(FLOOR, WALL, smoothstep(0.0, 0.95, depth));
    col = mix(floorBase, bounce * 0.72, falloff * wideMask);
  }

  /* Subtle physical wall-to-floor meeting seam lit strictly where projection touches floor */
  float seam = exp(-pow((p.y - horizon) / (px * 1.15), 2.0));
  vec3 seamCol = wallRaw(cA, vec2(projU, 0.14));
  col += (seamCol * 0.36 + vec3(0.08)) * seam * (0.18 + 0.82 * inProjX * shutter);

  col = mix(WALL, col * wmBandScrim(p, a, 0.36), sideMargin(p, a));
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

  const R5 = GL_PRE + `
const vec3 WALL = vec3(0.067, 0.059, 0.059);
const vec3 FLOOR = vec3(0.086, 0.078, 0.076);
void main() {
  vec2 P = (gl_FragCoord.xy - uOff) / uDpr;
  float covRight = uCov.x + uCov.z;
  float covBot = uCov.y - uCov.z;
  float horizonY = covBot + 18.0;
  float span = max(uRes.x - covRight - 16.0, 1.0);
  float uRow = clamp((P.x - covRight) / span, 0.0, 1.0);

  vec3 col = WALL;
  if (P.x >= covRight - 2.0) {
    float fadeX = smoothstep(covRight - 2.0, covRight + 6.0, P.x) * (1.0 - smoothstep(0.18, 0.98, uRow));

    if (P.y < horizonY && P.y >= covBot - 2.0) {
      float depth = clamp((horizonY - P.y) / max(horizonY - covBot, 1.0), 0.0, 1.0);
      vec3 botSample = sat(covB(vec2(clamp(uRow, 0.04, 0.96), clamp(0.14 + depth * 0.34, 0.04, 0.72)), 1.6), 1.32);
      vec3 bounceCol = max(botSample, uAcc * 0.32);
      float atten = pow(1.0 - depth, 1.35) * 0.54 * fadeX;
      vec3 baseF = mix(FLOOR, WALL, depth * 0.75);
      col = mix(baseF, bounceCol * 0.62, clamp(atten * 1.45, 0.0, 0.88));
    }

    /* Quiet 1px architectural floor seam strictly below the text baseline */
    float seam = exp(-pow((P.y - horizonY) / 1.0, 2.0));
    vec3 seamSample = sat(covB(vec2(clamp(uRow, 0.04, 0.96), 0.22), 2.2), 1.30);
    col += (seamSample * 0.30 + uAcc * 0.16 + vec3(0.06)) * seam * fadeX * 0.78;
  }

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

  const GL_SHADERS = {
    1: { H: H1, R: R1 },
    4: { H: H4, R: R4 },
    5: { H: H5, R: R5 }
  };

  /* =========================================================================
     ASSET LOADING & ONE-TIME PIXEL ANALYSIS (Zero getImageData in loops!)
     ========================================================================= */
  function loadImage(url) {
    return new Promise(resolve => {
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = url;
    });
  }

  function makeGrayscaleCanvas(img) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || img.width;
    c.height = img.naturalHeight || img.height;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    const id = x.getImageData(0, 0, c.width, c.height);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const g = Math.round((0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) * 0.52);
      d[i] = Math.round(g * 0.97);
      d[i + 1] = Math.round(g * 0.98);
      d[i + 2] = Math.min(255, Math.round(g * 1.02));
    }
    x.putImageData(id, 0, 0);
    return c;
  }

  /* Extract 3 vertical-band pigment averages for Way 2 (Light Table) */
  function extractCoverBands(img) {
    const sz = 24;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, sz, sz);
    const d = x.getImageData(0, 0, sz, sz).data;
    const bands = [[0, 8], [8, 16], [16, 24]].map(([y0, y1]) => {
      let r = 0, g = 0, b = 0, n = 0;
      for (let y = y0; y < y1; y++) {
        for (let xi = 2; xi < sz - 2; xi++) {
          const i = (y * sz + xi) * 4;
          r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
        }
      }
      return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
    });
    return bands;
  }

  /* Pre-sample each of the 11 covers into a compact 48x24 RGBA array for Way 3 (Split-Flap) */
  function sampleStripGrids(stripImg, wCells, hCells) {
    const grids = [];
    const c = document.createElement('canvas');
    c.width = wCells;
    c.height = hCells;
    const x = c.getContext('2d', { willReadFrequently: true });
    const cw = (stripImg.naturalWidth || stripImg.width) / 11;
    const ch = stripImg.naturalHeight || stripImg.height;
    for (let k = 0; k < 11; k++) {
      x.clearRect(0, 0, wCells, hCells);
      /* Wide balanced crop from the cover center band */
      x.drawImage(stripImg, k * cw, ch * 0.14, cw, ch * 0.72, 0, 0, wCells, hCells);
      const data = x.getImageData(0, 0, wCells, hCells).data;
      const cells = new Array(wCells * hCells);
      for (let i = 0; i < wCells * hCells; i++) {
        const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
        const lm = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        cells[i] = { r, g, b, lm };
      }
      grids.push(cells);
    }
    return { w: wCells, h: hCells, grids };
  }

  function sampleCoverGrid(img, wCells, hCells) {
    const c = document.createElement('canvas');
    c.width = wCells;
    c.height = hCells;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, wCells, hCells);
    const data = x.getImageData(0, 0, wCells, hCells).data;
    const cells = new Array(wCells * hCells);
    for (let i = 0; i < wCells * hCells; i++) {
      const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
      const lm = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      cells[i] = { r, g, b, lm };
    }
    return { w: wCells, h: hCells, cells };
  }

  function loadAssets() {
    const assets = { strip: null, stripGray: null, covers: {}, bands: {}, stripSample: null, coverSamples: {} };
    const tasks = [
      loadImage('r32/baked/covers-strip.webp').then(m => {
        if (!m) return;
        assets.strip = m;
        assets.stripGray = makeGrayscaleCanvas(m);
        assets.stripSample = sampleStripGrids(m, 64, 24);
      })
    ];
    SINGLES.forEach(s => {
      tasks.push(loadImage('r32/baked/c-' + s.slug + '.webp').then(m => {
        if (!m) return;
        assets.covers[s.slug] = m;
        assets.bands[s.slug] = extractCoverBands(m);
        assets.coverSamples[s.slug] = sampleCoverGrid(m, 32, 12);
      }));
    });
    if (document.fonts && document.fonts.load) {
      tasks.push(document.fonts.load('800 48px "Syne"').catch(() => {}));
      tasks.push(document.fonts.load('500 20px "Lineal"').catch(() => {}));
      tasks.push(document.fonts.load('400 16px "Lineal"').catch(() => {}));
    }
    return Promise.all(tasks).then(() => assets);
  }

  /* =========================================================================
     WORDMARK SIZING (Exact Syne 800 fit)
     ========================================================================= */
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  function sizeWordmark(topEl, wmEl) {
    if (!topEl || !wmEl) return;
    const w = topEl.clientWidth;
    const pad = w < 600 ? 16 : 48;
    const avail = Math.max(120, w - pad * 2);
    measureCtx.font = '800 100px "Syne", sans-serif';
    const unit = measureCtx.measureText('SanderSax').width || 870;
    const cap = w < 600 ? 0.96 : 0.84;
    const fs = Math.max(24, Math.min(124, (avail * cap / unit) * 100));
    wmEl.style.fontSize = fs.toFixed(1) + 'px';
  }

  /* =========================================================================
     WEBGL1 CONTROLLER (Ways 1, 4, 5)
     ========================================================================= */
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}';

  function compileProgram(gl, fs) {
    const p = gl.createProgram();
    const list = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]];
    for (let i = 0; i < list.length; i++) {
      const s = gl.createShader(list[i][0]);
      gl.shaderSource(s, list[i][1]);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.error('Shader error:', gl.getShaderInfoLog(s));
        return null;
      }
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'a');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error('Link error:', gl.getProgramInfoLog(p));
      return null;
    }
    const U = {};
    ['uRes', 'uOff', 'uT', 'uDpr', 'uTouch', 'uTA', 'uTex', 'uCov', 'uAcc', 'uSlit'].forEach(n => {
      U[n] = gl.getUniformLocation(p, n);
    });
    return { p, U };
  }

  function createTex(gl, img, repeatS) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeatS ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }

  function createGLController(opts) {
    const { container, way, topEl, wmEl, rowEls, assets } = opts;
    const shaderPair = GL_SHADERS[way.id];
    const state = {
      container,
      way,
      topEl: topEl || null,
      wmEl: wmEl || null,
      rowEls: rowEls || [],
      glState: null,
      touch: [1.1, 0.5],
      ta: 0,
      tt: 0
    };

    bindPointer(state, topEl);

    function mount() {
      if (state.glState) return true;
      const cv = document.createElement('canvas');
      cv.className = 'stage-canvas';
      cv.setAttribute('aria-hidden', 'true');
      container.prepend(cv);

      const gl = cv.getContext('webgl', {
        antialias: false,
        alpha: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance'
      });
      if (!gl) { cv.remove(); return false; }

      const H = topEl ? compileProgram(gl, shaderPair.H) : null;
      const R = state.rowEls.length ? compileProgram(gl, shaderPair.R) : null;
      if ((topEl && !H) || (state.rowEls.length && !R)) { cv.remove(); return false; }

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      const stripTex = topEl && assets.strip ? createTex(gl, assets.strip, true) : null;
      const covTex = state.rowEls.map((el, idx) => {
        const slug = el.dataset.s || SINGLES[idx].slug;
        return assets.covers[slug] ? createTex(gl, assets.covers[slug], false) : null;
      });

      gl.enable(gl.SCISSOR_TEST);
      state.glState = { cv, gl, H, R, stripTex, covTex };
      requestAnimationFrame(() => cv.classList.add('on'));
      return true;
    }

    function unmount() {
      if (!state.glState) return;
      const { gl, cv } = state.glState;
      const ext = gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
      cv.remove();
      state.glState = null;
    }

    function draw(t) {
      const g = state.glState;
      if (!g) return;
      const { gl, cv } = g;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const f = container.getBoundingClientRect();
      if (f.width < 2 || f.height < 2) return;

      const W = Math.round(f.width * dpr);
      const Hh = Math.round(f.height * dpr);
      if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; }

      gl.viewport(0, 0, W, Hh);
      gl.scissor(0, 0, W, Hh);
      gl.clearColor(way.ground[0], way.ground[1], way.ground[2], 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      state.ta += (state.tt - state.ta) * 0.10;

      const drawRegion = (el, prog, tex, covRect, acc, slit) => {
        if (!prog || !tex) return;
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return;
        const x = Math.round((r.left - f.left) * dpr);
        const y = Math.round((f.bottom - r.bottom) * dpr);
        const w = Math.round(r.width * dpr);
        const h = Math.round(r.height * dpr);
        gl.viewport(x, y, w, h);
        gl.scissor(x, y, w, h);
        gl.useProgram(prog.p);
        const U = prog.U;
        gl.uniform2f(U.uRes, r.width, r.height);
        gl.uniform2f(U.uOff, x, y);
        gl.uniform1f(U.uT, t);
        gl.uniform1f(U.uDpr, dpr);
        gl.uniform2f(U.uTouch, state.touch[0], state.touch[1]);
        gl.uniform1f(U.uTA, state.ta);
        gl.uniform4f(U.uCov, covRect[0], covRect[1], covRect[2], covRect[3]);
        gl.uniform3f(U.uAcc, acc[0], acc[1], acc[2]);
        gl.uniform1f(U.uSlit, slit);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(U.uTex, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };

      if (topEl && g.H && g.stripTex) {
        drawRegion(topEl, g.H, g.stripTex, [0, 0, 0, 0], [0.9, 0.5, 0.3], 0.5);
      }

      for (let i = 0; i < state.rowEls.length; i++) {
        const a = state.rowEls[i];
        const imEl = a.querySelector('img');
        if (!imEl || !g.covTex[i]) continue;
        const r = a.getBoundingClientRect();
        const ir = imEl.getBoundingClientRect();
        const cx = ir.left - r.left + ir.width * 0.5;
        const cy = r.bottom - (ir.top + ir.height * 0.5);
        const half = ir.width * 0.5;
        const sData = SINGLES[i] || SINGLES[0];
        drawRegion(a, g.R, g.covTex[i], [cx, cy, half, i], sData.accent, sData.slit);
      }
    }

    return { state, mount, unmount, draw, size: () => sizeWordmark(topEl, wmEl) };
  }

  /* =========================================================================
     WAY 2: LIGHT TABLE (Canvas 2D — Warm Daylight Stone #ebe6dd)
     ========================================================================= */
  function mixRGB(base, col, amt) {
    const r = Math.round(base[0] * (1 - amt) + col[0] * amt);
    const g = Math.round(base[1] * (1 - amt) + col[1] * amt);
    const b = Math.round(base[2] * (1 - amt) + col[2] * amt);
    return `rgb(${r},${g},${b})`;
  }

  function createLightTableController(opts) {
    const { container, way, topEl, wmEl, rowEls, assets } = opts;
    const state = {
      container, way, topEl: topEl || null, wmEl: wmEl || null, rowEls: rowEls || [],
      cv: null, ctx: null, touch: [0.5, 0.5], ta: 0, tt: 0, rowsDirty: true, lastStep: -1
    };

    bindPointer(state, topEl, true);

    function mount() {
      if (state.cv) return true;
      const cv = document.createElement('canvas');
      cv.className = 'stage-canvas';
      cv.setAttribute('aria-hidden', 'true');
      container.prepend(cv);
      state.cv = cv;
      state.ctx = cv.getContext('2d');
      state.rowsDirty = true;
      requestAnimationFrame(() => cv.classList.add('on'));
      return true;
    }

    function unmount() {
      if (!state.cv) return;
      state.cv.remove();
      state.cv = null;
      state.ctx = null;
    }

    function drawRows(ctx, f) {
      const stone = [235, 230, 221];
      ctx.fillStyle = '#ebe6dd';
      const topBottom = topEl ? (topEl.getBoundingClientRect().bottom - f.top) : 0;
      ctx.fillRect(0, topBottom, f.width, f.height - topBottom);

      for (let i = 0; i < state.rowEls.length; i++) {
        const a = state.rowEls[i];
        const slug = a.dataset.s || SINGLES[i].slug;
        const img = assets.covers[slug];
        const bands = assets.bands[slug];
        const imEl = a.querySelector('img');
        if (!img || !bands || !imEl) continue;

        const r = a.getBoundingClientRect();
        const ir = imEl.getBoundingClientRect();
        const rx = r.left - f.left;
        const ry = ir.top - f.top;
        const rh = ir.height;
        const padRight = f.width >= 600 ? 24 : 16;
        const covRight = ir.right - f.left;
        const sliverW = f.width >= 640 ? 52 : 26;
        const chipW = 6;
        const gap = 4;

        const matX = covRight + 8;
        const rightLimit = rx + r.width - padRight;
        const sliverX = rightLimit - sliverW;
        const chipX = sliverX - gap - chipW;
        const matW = Math.max(40, chipX - gap - matX);

        /* Three unequal-height matte daylight pigment plates (100% flat, zero blur) */
        const h1 = Math.round(rh * 0.36);
        const h2 = Math.round(rh * 0.34);
        const h3 = rh - h1 - h2;

        ctx.fillStyle = mixRGB(stone, bands[0], 0.17);
        ctx.fillRect(matX, ry, matW, h1);
        ctx.fillStyle = mixRGB(stone, bands[1], 0.21);
        ctx.fillRect(matX, ry + h1, matW, h2);
        ctx.fillStyle = mixRGB(stone, bands[2], 0.19);
        ctx.fillRect(matX, ry + h1 + h2, matW, h3);

        /* Three crisp solid color-calibration chips beside the contact proof sliver */
        ctx.fillStyle = `rgb(${bands[0][0]},${bands[0][1]},${bands[0][2]})`;
        ctx.fillRect(chipX, ry, chipW, h1 - 1);
        ctx.fillStyle = `rgb(${bands[1][0]},${bands[1][1]},${bands[1][2]})`;
        ctx.fillRect(chipX, ry + h1, chipW, h2 - 1);
        ctx.fillStyle = `rgb(${bands[2][0]},${bands[2][1]},${bands[2][2]})`;
        ctx.fillRect(chipX, ry + h1 + h2, chipW, h3);

        /* Far-right crisp photographic contact-proof sliver (aspect-correct vertical slice) */
        const srcW = Math.min(img.width, Math.round(img.height * (sliverW / rh)));
        const srcX = Math.round((img.width - srcW) * (SINGLES[i] ? SINGLES[i].slit : 0.45));
        ctx.save();
        ctx.globalAlpha = 0.90;
        ctx.drawImage(img, srcX, 0, srcW, img.height, sliverX, ry, sliverW, rh);
        ctx.restore();
        ctx.strokeStyle = 'rgba(24, 22, 20, 0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(sliverX + 0.5, ry + 0.5, sliverW - 1, rh - 1);
      }
    }

    function drawTop(ctx, f, t) {
      if (!topEl || !assets.strip || !assets.stripGray) return;
      const tr = topEl.getBoundingClientRect();
      const tx = tr.left - f.left;
      const ty = tr.top - f.top;
      const tw = tr.width;
      const th = tr.height;

      /* Dark recessed matte contact lightbox behind the chrome wordmark — flush to y=0 */
      ctx.fillStyle = '#141210';
      ctx.fillRect(0, 0, f.width, Math.ceil(ty + th));

      const cw = (assets.strip.naturalWidth || assets.strip.width) / 11;
      const ch = assets.strip.naturalHeight || assets.strip.height;

      /* Stepped mechanical film advance every 2.8s with crisp 180ms ease-out settle */
      const period = 2.8;
      const stepIdx = Math.floor(t / period);
      const frac = (t % period) / 0.18;
      const ease = frac >= 1 ? 1 : 1 - Math.pow(1 - frac, 3);

      /* Asymmetric 3-panel triptych widths */
      const padX = tw >= 600 ? 24 : 12;
      const padY = 12;
      const mullion = 8;
      const availW = tw - padX * 2 - mullion * 2;
      const widths = [
        Math.round(availW * 0.28),
        Math.round(availW * 0.46),
        availW - Math.round(availW * 0.28) - Math.round(availW * 0.46)
      ];
      const panelH = th - padY * 2;

      /* Active optical loupe panel (auto steps across 0, 1, 2 or follows pointer/touch) */
      let loupePanel = stepIdx % 3;
      if (state.ta > 0.2) {
        const px = state.touch[0] * tw;
        if (px < padX + widths[0] + mullion * 0.5) loupePanel = 0;
        else if (px < padX + widths[0] + mullion + widths[1] + mullion * 0.5) loupePanel = 1;
        else loupePanel = 2;
      }

      let curX = tx + padX;
      for (let k = 0; k < 3; k++) {
        const pw = widths[k];
        const isLit = k === loupePanel;
        const coverNow = (stepIdx + k * 2) % 11;
        const coverPrev = (stepIdx - 1 + k * 2 + 11) % 11;
        const srcImg = isLit ? assets.strip : assets.stripGray;

        ctx.save();
        ctx.beginPath();
        ctx.rect(curX, ty + padY, pw, panelH);
        ctx.clip();

        /* Aspect-preserving cover draw helper */
        const drawCover = (cIdx, offsetY) => {
          const panelAspect = pw / panelH;
          let sx = cIdx * cw, sy = 0, sw = cw, sh = ch;
          if (panelAspect > 1) {
            sh = cw / panelAspect;
            sy = (ch - sh) * 0.45;
          } else {
            sw = ch * panelAspect;
            sx = cIdx * cw + (cw - sw) * 0.5;
          }
          ctx.drawImage(srcImg, sx, sy, sw, sh, curX, ty + padY + offsetY, pw, panelH);
        };

        if (ease < 1) {
          const shift = (1 - ease) * panelH * 0.22;
          ctx.globalAlpha = 1 - ease;
          drawCover(coverPrev, -shift);
          ctx.globalAlpha = ease;
          drawCover(coverNow, shift);
        } else {
          drawCover(coverNow, 0);
        }

        /* Subtle dark exposure control across the center band where SanderSax sits */
        const grad = ctx.createLinearGradient(0, ty + padY, 0, ty + padY + panelH);
        grad.addColorStop(0.0, 'rgba(20,18,16,0.18)');
        grad.addColorStop(0.5, isLit ? 'rgba(20,18,16,0.44)' : 'rgba(20,18,16,0.24)');
        grad.addColorStop(1.0, 'rgba(20,18,16,0.22)');
        ctx.fillStyle = grad;
        ctx.fillRect(curX, ty + padY, pw, panelH);
        ctx.restore();

        /* Crisp rectangular optical loupe frame on the illuminated proof */
        ctx.strokeStyle = isLit ? 'rgba(242, 235, 224, 0.42)' : 'rgba(242, 235, 224, 0.08)';
        ctx.lineWidth = 1;
        ctx.strokeRect(curX + 0.5, ty + padY + 0.5, pw - 1, panelH - 1);

        if (isLit) {
          /* Minimal crop-registration ticks on top and bottom of active loupe bezel */
          ctx.fillStyle = 'rgba(242, 235, 224, 0.62)';
          const midX = Math.round(curX + pw * 0.5);
          ctx.fillRect(midX - 8, ty + 5, 16, 2);
          ctx.fillRect(midX - 8, ty + th - 7, 16, 2);
        }

        curX += pw + mullion;
      }

      /* Clean 1px architectural divider where dark lightbox meets warm stone table */
      ctx.fillStyle = 'rgba(24, 22, 20, 0.22)';
      ctx.fillRect(tx, ty + th - 1, tw, 1);
    }

    function draw(t) {
      if (!state.cv || !state.ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const f = container.getBoundingClientRect();
      if (f.width < 2 || f.height < 2) return;
      const W = Math.round(f.width * dpr);
      const Hh = Math.round(f.height * dpr);
      if (state.cv.width !== W || state.cv.height !== Hh) {
        state.cv.width = W;
        state.cv.height = Hh;
        state.rowsDirty = true;
      }
      state.ta += (state.tt - state.ta) * 0.14;

      const ctx = state.ctx;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (state.rowsDirty) {
        drawRows(ctx, f);
        state.rowsDirty = false;
      }
      drawTop(ctx, f, t);
    }

    return {
      state, mount, unmount, draw,
      size: () => { sizeWordmark(topEl, wmEl); state.rowsDirty = true; }
    };
  }

  /* =========================================================================
     WAY 3: SPLIT-FLAP (Canvas 2D — Pre-baked Lineal Glyph Atlas on #0b0d12)
     ========================================================================= */
  const GLYPHS = [' ', '·', '-', ':', '+', '/', '='];

  function buildGlyphAtlas(cell) {
    const atlas = document.createElement('canvas');
    atlas.width = cell * GLYPHS.length;
    atlas.height = cell;
    const pen = atlas.getContext('2d');
    pen.font = `500 ${cell + 1}px "Lineal", sans-serif`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillStyle = '#ffffff';
    for (let i = 0; i < GLYPHS.length; i++) {
      pen.fillText(GLYPHS[i], i * cell + cell * 0.5, cell * 0.54);
    }
    return atlas;
  }

  function createSplitFlapController(opts) {
    const { container, way, topEl, wmEl, rowEls, assets } = opts;
    const state = {
      container, way, topEl: topEl || null, wmEl: wmEl || null, rowEls: rowEls || [],
      cv: null, ctx: null, touch: [0.5, 0.5], ta: 0, tt: 0,
      rowsDirty: true, lastTick: -1, atlasTop: null, atlasRow: null,
      cellTop: 0, cellRow: 0, stamp: null, stampCtx: null
    };

    bindPointer(state, topEl, true);

    function ensureAtlases(width) {
      const cTop = width >= 640 ? 10 : 8;
      const cRow = width >= 640 ? 9 : 8;
      if (state.cellTop !== cTop) {
        state.cellTop = cTop;
        state.atlasTop = buildGlyphAtlas(cTop);
      }
      if (state.cellRow !== cRow) {
        state.cellRow = cRow;
        state.atlasRow = buildGlyphAtlas(cRow);
      }
      if (!state.stamp) {
        state.stamp = document.createElement('canvas');
        state.stamp.width = 12;
        state.stamp.height = 12;
        state.stampCtx = state.stamp.getContext('2d');
      }
    }

    function stampGlyph(ctx, atlas, cell, glyphIdx, r, g, b, alpha, x, y) {
      if (glyphIdx <= 0 || alpha <= 0.02) return;
      const sc = state.stampCtx;
      sc.globalCompositeOperation = 'copy';
      sc.clearRect(0, 0, cell, cell);
      sc.drawImage(atlas, glyphIdx * cell, 0, cell, cell, 0, 0, cell, cell);
      sc.globalCompositeOperation = 'source-in';
      sc.fillStyle = `rgb(${r},${g},${b})`;
      sc.fillRect(0, 0, cell, cell);
      ctx.globalAlpha = alpha;
      ctx.drawImage(state.stamp, 0, 0, cell, cell, x, y, cell, cell);
    }

    function mount() {
      if (state.cv) return true;
      const cv = document.createElement('canvas');
      cv.className = 'stage-canvas';
      cv.setAttribute('aria-hidden', 'true');
      container.prepend(cv);
      state.cv = cv;
      state.ctx = cv.getContext('2d');
      state.rowsDirty = true;
      state.lastTick = -1;
      requestAnimationFrame(() => cv.classList.add('on'));
      return true;
    }

    function unmount() {
      if (!state.cv) return;
      state.cv.remove();
      state.cv = null;
      state.ctx = null;
    }

    function drawRows(ctx, f) {
      const topBottom = topEl ? (topEl.getBoundingClientRect().bottom - f.top) : 0;
      ctx.fillStyle = '#0b0d12';
      ctx.fillRect(0, topBottom, f.width, f.height - topBottom);

      const cell = state.cellRow;
      const atlas = state.atlasRow;

      for (let i = 0; i < state.rowEls.length; i++) {
        const a = state.rowEls[i];
        const slug = a.dataset.s || SINGLES[i].slug;
        const sample = assets.coverSamples[slug];
        const imEl = a.querySelector('img');
        if (!sample || !imEl) continue;

        const r = a.getBoundingClientRect();
        const ir = imEl.getBoundingClientRect();
        const ry = ir.top - f.top;
        const rh = ir.height;
        const covRight = ir.right - f.left;
        const padRight = f.width >= 600 ? 24 : 16;
        const endX = (r.right - f.left) - padRight;

        /* Leave generous calm dark space directly behind title & date; ramp glyph raster cleanly across the right */
        const zoneStart = covRight + (f.width >= 640 ? 184 : 108);
        const startX = Math.max(covRight + 24, zoneStart);
        const zoneW = endX - startX;
        if (zoneW < cell * 3) continue;

        const cols = Math.floor(zoneW / cell);
        const rows = Math.floor(rh / cell);
        const offY = ry + Math.round((rh - rows * cell) * 0.5);

        ctx.save();
        for (let gy = 0; gy < rows; gy++) {
          const sv = Math.min(sample.h - 1, Math.floor((gy / rows) * sample.h));
          for (let gx = 0; gx < cols; gx++) {
            const u = gx / Math.max(cols - 1, 1);
            const su = Math.min(sample.w - 1, Math.floor(u * sample.w));
            const px = sample.cells[sv * sample.w + su];
            /* Boost dim cover tones gently so dark covers like Breadcrumbs/My Dose still read */
            const boostLm = Math.min(1, px.lm * 1.18 + 0.08);
            const gIdx = Math.min(GLYPHS.length - 1, Math.max(1, Math.floor(boostLm * (GLYPHS.length - 1))));
            /* Smooth left-to-right entrance so title never collides with glyphs */
            const ramp = Math.min(1, Math.max(0, (u - 0.04) / 0.36));
            const brightCap = boostLm > 0.72 ? 0.74 : 1.0;
            const alpha = (0.14 + 0.44 * ramp) * (0.52 + 0.48 * boostLm) * brightCap;
            const rr = Math.min(255, Math.round(px.r * 1.25 + 18));
            const gg = Math.min(255, Math.round(px.g * 1.25 + 18));
            const bb = Math.min(255, Math.round(px.b * 1.25 + 22));
            stampGlyph(ctx, atlas, cell, gIdx, rr, gg, bb, alpha, startX + gx * cell, offY + gy * cell);
          }
        }
        ctx.restore();
      }
    }

    function drawTop(ctx, f, t) {
      if (!topEl || !assets.stripSample) return;
      const tr = topEl.getBoundingClientRect();
      const tx = tr.left - f.left;
      const ty = tr.top - f.top;
      const tw = tr.width;
      const th = tr.height;

      ctx.fillStyle = '#0b0d12';
      ctx.fillRect(tx, ty, tw, th);

      const cell = state.cellTop;
      const atlas = state.atlasTop;
      const padX = tw >= 640 ? 24 : 12;
      const padY = 8;
      const cols = Math.floor((tw - padX * 2) / cell);
      const rows = Math.floor((th - padY * 2) / cell);
      const ox = tx + Math.round((tw - cols * cell) * 0.5);
      const oy = ty + Math.round((th - rows * cell) * 0.5);

      const S = assets.stripSample;
      /* Stepped cover transitions every 3.6s with a crisp 0.9s cell-threshold flip wave */
      const period = 3.6;
      const idxA = Math.floor(t / period) % 11;
      const idxB = (idxA + 1) % 11;
      const localT = t % period;
      const wave = localT > (period - 0.9) ? (localT - (period - 0.9)) / 0.9 : 0;

      const touchCol = state.touch[0] * cols;
      const touchRow = state.touch[1] * rows;

      ctx.save();
      for (let gy = 0; gy < rows; gy++) {
        const vNorm = gy / Math.max(rows - 1, 1);
        const sv = Math.min(S.h - 1, Math.floor(vNorm * S.h));
        /* Calm attenuated central horizontal band directly behind the chrome SanderSax wordmark */
        const dyCenter = Math.abs(vNorm - 0.50);
        const wmDip = dyCenter < 0.26 ? (0.20 + 0.80 * (dyCenter / 0.26)) : 1.0;

        for (let gx = 0; gx < cols; gx++) {
          const uNorm = gx / Math.max(cols - 1, 1);
          const su = Math.min(S.w - 1, Math.floor(uNorm * S.w));
          const cA = S.grids[idxA][sv * S.w + su];
          const cB = S.grids[idxB][sv * S.w + su];

          /* Threshold flip wave */
          const thresh = uNorm * 0.68 + cA.lm * 0.32;
          const flipping = wave > 0 && Math.abs(wave * 1.12 - thresh) < 0.08;
          const useB = wave > 0 && (wave * 1.12) > thresh;
          const px = useB ? cB : cA;

          /* Pointer/touch local resolution wake */
          const dtx = (gx - touchCol) / Math.max(cols * 0.14, 1);
          const dty = (gy - touchRow) / Math.max(rows * 0.32, 1);
          const wake = state.ta * Math.exp(-(dtx * dtx + dty * dty) * 1.8);

          const lm = Math.min(1, px.lm * 1.18 + 0.06 + wake * 0.24);
          let gIdx = Math.min(GLYPHS.length - 1, Math.floor(lm * GLYPHS.length));
          if (flipping) gIdx = 4; /* crisp silver '+' flap turn */

          let rr = Math.min(255, Math.round(px.r * (1.18 + wake * 0.35) + 14));
          let gg = Math.min(255, Math.round(px.g * (1.18 + wake * 0.35) + 14));
          let bb = Math.min(255, Math.round(px.b * (1.18 + wake * 0.35) + 18));
          if (flipping) { rr = 216; gg = 222; bb = 236; }

          const sideFade = Math.min(1, uNorm * 10, (1 - uNorm) * 10);
          const alpha = Math.min(0.80, (0.24 + 0.60 * lm) * wmDip * sideFade);
          stampGlyph(ctx, atlas, cell, gIdx, rr, gg, bb, alpha, ox + gx * cell, oy + gy * cell);
        }
      }
      ctx.restore();
    }

    function draw(t) {
      if (!state.cv || !state.ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const f = container.getBoundingClientRect();
      if (f.width < 2 || f.height < 2) return;
      ensureAtlases(f.width);

      const W = Math.round(f.width * dpr);
      const Hh = Math.round(f.height * dpr);
      if (state.cv.width !== W || state.cv.height !== Hh) {
        state.cv.width = W;
        state.cv.height = Hh;
        state.rowsDirty = true;
      }
      state.ta += (state.tt - state.ta) * 0.18;

      /* Stepped 10fps hardware clock for top display (never burns GPU at 60fps) */
      const stepClock = Math.floor(t * 10);
      if (!state.rowsDirty && stepClock === state.lastTick && state.ta < 0.02) return;
      state.lastTick = stepClock;

      const ctx = state.ctx;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (state.rowsDirty) {
        drawRows(ctx, f);
        state.rowsDirty = false;
      }
      drawTop(ctx, f, stepClock / 10);
    }

    return {
      state, mount, unmount, draw,
      size: () => { sizeWordmark(topEl, wmEl); state.rowsDirty = true; }
    };
  }

  /* =========================================================================
     SHARED POINTER TRACKING & LOOP
     ========================================================================= */
  function bindPointer(state, topEl, normalized) {
    if (!topEl) return;
    const update = e => {
      const r = topEl.getBoundingClientRect();
      if (!r.height || !r.width) return false;
      if (normalized) {
        state.touch = [
          Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
          Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))
        ];
      } else {
        state.touch = [
          (e.clientX - r.left) / r.height,
          (r.bottom - e.clientY) / r.height
        ];
      }
      return true;
    };
    topEl.addEventListener('pointerdown', e => { if (update(e)) state.tt = 1; });
    topEl.addEventListener('pointermove', e => {
      if (update(e) && (e.pointerType === 'mouse' || e.buttons > 0)) state.tt = 1;
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => {
      topEl.addEventListener(ev, () => { state.tt = 0; });
    });
  }

  function createController(opts) {
    const way = WAYS.find(w => w.id === opts.wayId) || WAYS[0];
    const fullOpts = { ...opts, way };
    if (way.id === 2) return createLightTableController(fullOpts);
    if (way.id === 3) return createSplitFlapController(fullOpts);
    return createGLController(fullOpts);
  }

  function startLoop(controllers) {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const live = new Set();

    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const ctrl = controllers.find(c => c.state.container === entry.target);
        if (!ctrl) return;
        const isGL = ctrl.state.way.kind === 'gl';
        if (entry.isIntersecting) {
          if (ctrl.mount()) {
            live.add(ctrl);
            if (still) ctrl.draw(11.4);
          }
        } else {
          live.delete(ctrl);
          if (isGL) ctrl.unmount();
        }
      });
    }, { rootMargin: '320px 0px' });

    controllers.forEach(c => {
      c.size();
      if (c.state.way.kind === '2d') {
        if (c.mount()) c.draw(11.4);
      }
      io.observe(c.state.container);
    });

    let rz = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rz);
      rz = setTimeout(() => {
        controllers.forEach(c => c.size());
        if (still) live.forEach(c => c.draw(11.4));
      }, 100);
    });

    if (still) return;

    const t0 = performance.now();
    let rafId = 0;
    const tick = now => {
      rafId = 0;
      if (document.hidden) return;
      const t = (now - t0) / 1000 + 6.4;
      live.forEach(c => c.draw(t));
      rafId = requestAnimationFrame(tick);
    };

    const kick = () => {
      if (!document.hidden && !rafId) rafId = requestAnimationFrame(tick);
    };
    document.addEventListener('visibilitychange', kick);
    kick();
  }

  /* =========================================================================
     BOARD & HUB ENTRYPOINTS
     ========================================================================= */
  function initBoard() {
    const params = new URLSearchParams(window.location.search);
    const only = parseInt(params.get('w'), 10) || 0;
    const isSingle = only >= 1 && only <= WAYS.length;
    if (isSingle) document.body.classList.add('single-mode');

    const nav = document.getElementById('board-nav');
    if (nav) {
      const links = [`<a href="r32.html"${!isSingle ? ' class="active"' : ''}>All</a>`];
      WAYS.forEach(w => {
        links.push(`<a href="r32.html?w=${w.id}"${only === w.id ? ' class="active"' : ''}>${w.id}</a>`);
      });
      nav.innerHTML = links.join('');
    }

    const root = document.getElementById('ways');
    const selected = isSingle ? WAYS.filter(w => w.id === only) : WAYS;
    const entries = [];

    selected.forEach(w => {
      const sec = document.createElement('section');
      sec.className = `way way-${w.id}`;
      sec.id = 'w' + w.id;
      const rowsHtml = SINGLES.map(s => (
        `<li><a href="${s.slug}/" data-s="${s.slug}">` +
          `<img src="r32/baked/c-${s.slug}.webp" width="256" height="256" alt="" decoding="async">` +
          `<span class="tx"><span class="t">${fixO(s.title)}</span><time class="dt" datetime="${s.iso}">${fixO(s.date)}</time></span>` +
        `</a></li>`
      )).join('');

      sec.innerHTML =
        `<div class="cap">` +
          `<div class="cap-left"><span class="n">${w.id}</span><span class="nm">${fixO(w.name)}</span></div>` +
          (isSingle
            ? `<a class="solo-link" href="r32.html">All ways</a>`
            : `<a class="solo-link" href="r32.html?w=${w.id}">Solo</a>`) +
        `</div>` +
        `<div class="frame">` +
          `<div class="top"><p class="wordmark">SanderSax</p></div>` +
          `<ul class="singles">${rowsHtml}</ul>` +
        `</div>`;

      root.appendChild(sec);
      entries.push({
        wayId: w.id,
        container: sec.querySelector('.frame'),
        topEl: sec.querySelector('.top'),
        wmEl: sec.querySelector('.wordmark'),
        rowEls: Array.from(sec.querySelectorAll('.singles a'))
      });
    });

    loadAssets().then(assets => {
      const controllers = entries.map(e => createController({ ...e, assets }));
      startLoop(controllers);
    });
  }

  function initHub(wayId, singlesWayId) {
    const activeWay = wayId || 1;
    document.body.classList.add('hub-body', `way-${activeWay}`);

    const topStage = document.getElementById('hub-top-stage');
    const topEl = topStage ? topStage.querySelector('.top') : null;
    const wmEl = topStage ? topStage.querySelector('.wordmark') : null;
    const singlesStage = document.getElementById('hub-singles-stage');
    const rowEls = singlesStage ? Array.from(singlesStage.querySelectorAll('.singles a')) : [];

    loadAssets().then(assets => {
      const controllers = [];
      if (topStage && topEl) {
        controllers.push(createController({
          container: topStage,
          wayId: activeWay,
          topEl,
          wmEl,
          rowEls: [],
          assets
        }));
      }
      if (singlesStage && rowEls.length) {
        controllers.push(createController({
          container: singlesStage,
          wayId: singlesWayId || activeWay,
          topEl: null,
          wmEl: null,
          rowEls,
          assets
        }));
      }
      startLoop(controllers);
    });
  }

  window.R32 = { SINGLES, ALBUMS, WAYS, initBoard, initHub };
})();
