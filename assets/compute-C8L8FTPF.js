import{Dr as e,Nn as t}from"./three.core-BkCwB-2w.js";import{Zn as n}from"./three.webgpu-JlT9n-Db.js";import{c as r,o as i,r as a,s as o}from"./solver-CdQ8DWnJ.js";import{r as s}from"./waves-Mmq_sgS3.js";import{t as c}from"./dialect-CoKnqA30.js";var l=e=>c(Math.fround(e),10);function u({nx:e,nz:t,cell:n,rate:i,level:a,friction:o,laminar:s,foamLife:c,strandLife:u,breaking:d,stir:f,vmax:p,chartStride:m,roller:h,settle:g},{runout:_=!1}={}){let v=1/i,y=1/n,ee=_?`@group(0) @binding(9) var runoutOut: texture_storage_2d<rgba16float, write>;`:`@group(0) @binding(9) var flowOut: texture_storage_2d<rgba16float, write>;
@group(0) @binding(10) var memoryOut: texture_storage_2d<rgba16float, write>;
@group(0) @binding(11) var coordsOut: texture_storage_2d<rgba16float, write>;`;return`
const NX: u32 = ${e}u;
const NZ: u32 = ${t}u;
const STRIDE: u32 = ${m}u;
const G: f32 = ${l(9.81)};
const DRY: f32 = ${l(1e-4)};
const WET: f32 = ${l(6e-4)};
const DT: f32 = ${l(v)};
const INV: f32 = ${l(y)};
const K0: f32 = ${l(v*y)};
const FRICTION: f32 = ${l(o)};
const LAMINAR: f32 = ${l(s)};
const VMAX: f32 = ${l(p)};
const BREAKING: f32 = ${l(d)};
const STIR: f32 = ${l(f)};
const SPREADING: f32 = ${l(h*v*y)};
const SETTLE: f32 = ${l(g)};
const DECAY_WET: f32 = ${l(Math.exp(-v/c))};
const DECAY_DRY: f32 = ${l(Math.exp(-v/u))};
const CHART_SPAN: f32 = ${l(v*m)};
const CHART_K: f32 = ${l(v*m*y)};
const MEMORY_SPAN: f32 = ${l(2*v)};
const WETTING: f32 = ${l(r)};
const LEVEL: f32 = ${l(a)};

struct Cell {
  flow: vec4f,
  film: vec4f,
  chart: vec4f,
  // Depth (x, y) and foam (z, w) after one and two low passes. y and w are drawn.
  view: vec4f,
}

@group(0) @binding(0) var<storage, read> terrain: array<vec4f>;
@group(0) @binding(1) var<storage, read> drying: array<vec2f>;
@group(0) @binding(2) var<storage, read> previous: array<Cell>;
@group(0) @binding(3) var<storage, read_write> nextState: array<Cell>;
@group(0) @binding(4) var<storage, read> incoming: array<vec2f>;
@group(0) @binding(5) var<storage, read_write> raw: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> limiter: array<f32>;
@group(0) @binding(7) var<storage, read_write> mid: array<vec4f>;
@group(0) @binding(8) var<uniform> stepInfo: vec4u;
${ee}

// Old west-face u at face column i (0..NX) and south-face w at face row j
// (0..NZ). Closed edges and wrapped u32 indices read as zero.
fn uFace(i: u32, j: u32) -> f32 {
  if (i >= NX || j >= NZ) { return 0.0; }
  return previous[j * NX + i].flow.y;
}

fn wFace(i: u32, j: u32) -> f32 {
  if (i >= NX || j >= NZ) { return 0.0; }
  return previous[j * NX + i].flow.z;
}

// Quadratic bed friction and the thin-film (laminar) drag, implicit in the
// new velocity, then the speed cap.
fn drag(v0: f32, side: f32, hf: f32) -> f32 {
  let speed = sqrt(v0 * v0 + side * side);
  let v = v0 / (1.0 + DT * (FRICTION * speed / hf + LAMINAR / (hf * hf)));
  return clamp(v, -VMAX, VMAX);
}

// Spread of a bore by the turbulence of its roller, see eddy() in solver.js.
fn eddy(v: f32, behind: f32, beyond: f32, wetBack: bool, wetOn: bool) -> f32 {
  let back = select(v, behind, wetBack);
  let on = select(v, beyond, wetOn);
  return min(0.2, SPREADING * max(0.0, back - on)) * (back - 2.0 * v + on);
}

// Interior west face of cell (i,j), i > 0. Returns (u, face depth).
fn xFace(i: u32, j: u32) -> vec2f {
  let kR = j * NX + i;
  let kL = kR - 1u;
  let bL = terrain[kL].x;
  let bR = terrain[kR].x;
  let eL = bL + previous[kL].flow.x;
  let eR = bR + previous[kR].flow.x;
  // Upwind face depth: highest surface over highest bed (wetting/drying).
  let hf = max(eL, eR) - max(bL, bR);
  if (hf <= DRY) { return vec2f(0.0); }
  let uf = previous[kR].flow.y;
  var adv: f32;
  if (uf > 0.0) { adv = uf * (uf - uFace(i - 1u, j)); } else { adv = uf * (uFace(i + 1u, j) - uf); }
  let wa = 0.25 * (wFace(i - 1u, j) + wFace(i, j) + wFace(i - 1u, j + 1u) + wFace(i, j + 1u));
  if (wa > 0.0) {
    if (j > 0u) { adv += wa * (uf - uFace(i, j - 1u)); }
  } else if (j < NZ - 1u) {
    adv += wa * (uFace(i, j + 1u) - uf);
  }
  let v = uf - K0 * (G * (eR - eL) + adv)
    + eddy(uf, uFace(i - 1u, j), uFace(i + 1u, j), previous[kL].flow.x > DRY && i > 1u, previous[kR].flow.x > DRY && i < NX - 1u);
  return vec2f(drag(v, wa, hf), hf);
}

// Interior south face of cell (i,j), j > 0. Returns (w, face depth).
fn zFace(i: u32, j: u32) -> vec2f {
  let kN = j * NX + i;
  let kS = kN - NX;
  let bS = terrain[kS].x;
  let bN = terrain[kN].x;
  let eS = bS + previous[kS].flow.x;
  let eN = bN + previous[kN].flow.x;
  let hf = max(eS, eN) - max(bS, bN);
  if (hf <= DRY) { return vec2f(0.0); }
  let wf = previous[kN].flow.z;
  var adv: f32;
  if (wf > 0.0) { adv = wf * (wf - wFace(i, j - 1u)); } else { adv = wf * (wFace(i, j + 1u) - wf); }
  let ua = 0.25 * (uFace(i, j - 1u) + uFace(i + 1u, j - 1u) + uFace(i, j) + uFace(i + 1u, j));
  if (ua > 0.0) {
    if (i > 0u) { adv += ua * (wf - wFace(i - 1u, j)); }
  } else if (i < NX - 1u) {
    adv += ua * (wFace(i + 1u, j) - wf);
  }
  let v = wf - K0 * (G * (eN - eS) + adv)
    + eddy(wf, wFace(i, j - 1u), wFace(i, j + 1u), previous[kS].flow.x > DRY, previous[kN].flow.x > DRY && j < NZ - 1u);
  return vec2f(drag(v, ua, hf), hf);
}

// Offshore Flather edge: the outgoing Riemann invariant leaves freely while
// the incoming wave enters with twice its elevation. Shallow edges are closed.
fn edgeFace(i: u32) -> vec2f {
  let bed = terrain[i].x;
  if (bed > -0.03) { return vec2f(0.0); }
  let d0 = -bed;
  let c = sqrt(G * d0);
  let wave = incoming[stepInfo.y + i].x;
  let e0 = bed + previous[i].flow.x;
  let v = c / d0 * (2.0 * wave - e0);
  return vec2f(clamp(v, -VMAX, VMAX), max(0.0, d0 + 0.5 * (wave + e0)));
}

fn inflowFoam(i: u32) -> f32 {
  if (terrain[i].x > -0.03) { return 0.0; }
  return incoming[stepInfo.y + i].y;
}

@compute @workgroup_size(8, 8)
fn momentum(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  let j = id.y;
  if (i >= NX || j >= NZ) { return; }
  var xf = vec2f(0.0);
  if (i > 0u) { xf = xFace(i, j); }
  var zf: vec2f;
  if (j > 0u) { zf = zFace(i, j); } else { zf = edgeFace(i); }
  // Volume flux = new face velocity × face depth.
  raw[j * NX + i] = vec4f(xf.x, zf.x, xf.y * xf.x, zf.y * zf.x);
}

// Raw volume fluxes through west (i) and south (j) faces; closed edges zero.
fn huAt(i: u32, j: u32) -> f32 {
  if (i >= NX) { return 0.0; }
  return raw[j * NX + i].z;
}

fn hwAt(i: u32, j: u32) -> f32 {
  if (j >= NZ) { return 0.0; }
  return raw[j * NX + i].w;
}

// Outgoing volume over one step, from face fluxes/velocities (l,r,d,t).
fn outgoing(l: f32, r: f32, d: f32, t: f32) -> f32 {
  return K0 * (max(r, 0.0) - min(l, 0.0) + max(t, 0.0) - min(d, 0.0));
}

@compute @workgroup_size(8, 8)
fn limitFlux(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  let j = id.y;
  if (i >= NX || j >= NZ) { return; }
  let k = j * NX + i;
  // Scale outflow so a cell can never drain below zero depth.
  let outflow = outgoing(huAt(i, j), huAt(i + 1u, j), hwAt(i, j), hwAt(i, j + 1u));
  let h = previous[k].flow.x;
  var s = 1.0;
  if (outflow > h) { s = h / outflow; }
  limiter[k] = s;
}

// Limited west face of (i,j): (u, flux). The donor (upwind) cell's limiter
// applies; the west edge and the face beyond the east edge are zero.
fn limitedX(i: u32, j: u32) -> vec2f {
  if (i == 0u || i >= NX) { return vec2f(0.0); }
  let k = j * NX + i;
  let f = raw[k];
  var s: f32;
  if (f.z > 0.0) { s = limiter[k - 1u]; } else { s = limiter[k]; }
  return vec2f(f.x, f.z) * s;
}

// Limited south face of (i,j): (w, flux). Inflow over the offshore edge has
// no donor cell and is not limited; the face beyond the north edge is zero.
fn limitedZ(i: u32, j: u32) -> vec2f {
  if (j >= NZ) { return vec2f(0.0); }
  let k = j * NX + i;
  let f = raw[k];
  var s = 1.0;
  if (f.w > 0.0) {
    if (j > 0u) { s = limiter[k - NX]; }
  } else {
    s = limiter[k];
  }
  return vec2f(f.y, f.w) * s;
}

@compute @workgroup_size(8, 8)
fn continuity(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  let j = id.y;
  if (i >= NX || j >= NZ) { return; }
  let k = j * NX + i;
  let west = limitedX(i, j);
  let east = limitedX(i + 1u, j);
  let south = limitedZ(i, j);
  let north = limitedZ(i, j + 1u);
  // Conservative depth update, then infiltration into unsaturated sand.
  var d = previous[k].flow.x + K0 * (west.y - east.y + south.y - north.y);
  if (d > 0.0) {
    d -= DT * terrain[k].z;
    if (d < 1e-5) { d = 0.0; }
  } else {
    d = 0.0;
  }
  // Foam outflow fraction limited to the cell content (foam stays >= 0).
  let foamOut = outgoing(west.x, east.x, south.x, north.x);
  var s = 1.0;
  if (foamOut > 1.0) { s = 1.0 / foamOut; }
  mid[k] = vec4f(d, west.x, south.x, s);
}

// Foam leaving cell k per unit outflow velocity (density × outflow limiter).
fn carried(k: u32) -> f32 {
  return previous[k].flow.w * mid[k].w;
}

// Depth of a neighbour; the grid edge counts as given.
fn depthAt(i: u32, j: u32, outside: f32) -> f32 {
  if (i >= NX || j >= NZ) { return outside; }
  return mid[j * NX + i].x;
}

// The closed face towards dry sand must not halve the speed of a front.
fn carry(a: f32, b: f32, before: f32, after: f32) -> f32 {
  if (before <= DRY) { return b; }
  if (after <= DRY) { return a; }
  return 0.5 * (a + b);
}

fn chartAt(i: u32, j: u32) -> vec4f {
  if (i >= NX || j >= NZ) { return vec4f(0.0); }
  return previous[j * NX + i].chart;
}

fn resetCharts(value: vec4f) -> vec4f {
  var p = value;
  let tick = stepInfo.x;
  let period = stepInfo.z;
  if (tick % period == 0u) { p.x = 0.0; p.y = 0.0; }
  if ((tick + period / 2u) % period == 0u) { p.z = 0.0; p.w = 0.0; }
  return p;
}

// Foam on a bore rides at the speed of the jump, see rollerSpeed() in solver.js.
fn rollerSpeed(i: u32, j: u32, own: f32) -> f32 {
  if (SPREADING <= 0.0 || j < 2u || j + 2u >= NZ) { return own; }
  let k = j * NX + i;
  let S = k - 2u * NX;
  let N = k + 2u * NX;
  let hS = mid[S].x;
  let hN = mid[N].x;
  let wS = 0.5 * (mid[S].z + mid[S + NX].z);
  var top = 0.0;
  if (j + 3u < NZ) { top = mid[N + NX].z; }
  let wN = 0.5 * (mid[N].z + top);
  let jump = select(terrain[k].x, terrain[S].x + hS, hS > DRY) - select(terrain[k].x, terrain[N].x + hN, hN > DRY);
  let side = select(1.0, -1.0, jump < 0.0);
  let behind = select(wN, wS, jump > 0.0);
  let ahead = select(wS, wN, jump > 0.0);
  let share = smoothstep(0.012, 0.04, jump * side) * smoothstep(0.12, 0.45, side * (behind - ahead));
  if (share <= 0.0) { return own; }
  let least = side * behind;
  let c = max(least, min(least + 1.4 * side * (behind - ahead), (hS * wS - hN * wN) / jump * side));
  return own + (c * side - own) * share;
}

// Semi-Lagrangian step of both material charts; a chart resets to zero on
// its own phase of the period so stretching stays bounded.
fn advectCharts(i: u32, j: u32, l: f32, r: f32, d: f32, t: f32) -> vec4f {
  // Dry sand borrows the material of the sheet beside it, so a newly
  // wetted cell continues the pattern. Nothing shows it before.
  if (mid[j * NX + i].x <= DRY) {
    let side = vec4f(depthAt(i + 1u, j, 0.0), depthAt(i - 1u, j, 0.0), depthAt(i, j + 1u, 0.0), depthAt(i, j - 1u, 0.0));
    let sum = side.x + side.y + side.z + side.w;
    if (sum > DRY) {
      return resetCharts((chartAt(i + 1u, j) * side.x + chartAt(i - 1u, j) * side.y
        + chartAt(i, j + 1u) * side.z + chartAt(i, j - 1u) * side.w) / sum);
    }
  }
  let uc = carry(l, r, depthAt(i - 1u, j, 1.0), depthAt(i + 1u, j, 1.0));
  let wc = rollerSpeed(i, j, carry(d, t, depthAt(i, j - 1u, 1.0), depthAt(i, j + 1u, 1.0)));
  let px = clamp(f32(i) - uc * CHART_K, 0.0, f32(NX - 1u));
  let pz = clamp(f32(j) - wc * CHART_K, 0.0, f32(NZ - 1u));
  let a = min(NX - 2u, u32(floor(px)));
  let c = min(NZ - 2u, u32(floor(pz)));
  let fx = px - f32(a);
  let fz = pz - f32(c);
  let q = c * NX + a;
  let dx = uc * CHART_SPAN;
  let dz = wc * CHART_SPAN;
  return resetCharts(previous[q].chart * ((1.0 - fx) * (1.0 - fz)) + previous[q + 1u].chart * (fx * (1.0 - fz))
    + previous[q + NX].chart * ((1.0 - fx) * fz) + previous[q + NX + 1u].chart * (fx * fz) - vec4f(dx, dz, dx, dz));
}

// Wet/dry memory: wetness, sheen, crest (relative to level) and dry age.
fn remember(k: u32, h: f32, film: vec4f) -> vec4f {
  let bed = terrain[k].x;
  if (h > WET) { return vec4f(1.0 - (1.0 - film.x) * WETTING, 1.0, max(film.z, bed + h), 0.0); }
  let age = film.w + MEMORY_SPAN;
  let dry = drying[k];
  var sheen = 0.0;
  if (age < 6.0) { sheen = exp(-age / 0.85); }
  return vec4f(max(dry.x, exp(-age / dry.y)), sheen, max(bed, film.z - 0.02 * MEMORY_SPAN), age);
}

@compute @workgroup_size(8, 8)
fn evolve(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  let j = id.y;
  if (i >= NX || j >= NZ) { return; }
  let k = j * NX + i;
  let m = mid[k];
  let h = m.x;
  let l = m.y;
  let d = m.z;
  var r = 0.0;
  if (i + 1u < NX) { r = mid[k + 1u].y; }
  var t = 0.0;
  if (j + 1u < NZ) { t = mid[k + NX].z; }
  let old = previous[k];
  // Foam as an areal density in flux form, donor-cell upwind.
  var next = old.flow.w;
  if (l != 0.0 || r != 0.0 || d != 0.0 || t != 0.0) {
    let outflow = outgoing(l, r, d, t) * m.w;
    var gain = 0.0;
    if (l > 0.0 && i > 0u) { gain += l * carried(k - 1u); }
    if (r < 0.0 && i + 1u < NX) { gain -= r * carried(k + 1u); }
    if (d > 0.0) {
      if (j > 0u) { gain += d * carried(k - NX); } else { gain += d * inflowFoam(i); }
    }
    if (t < 0.0 && j + 1u < NZ) { gain -= t * carried(k + NX); }
    next = old.flow.w * (1.0 - outflow) + K0 * gain;
    // Breaking: strong convergence in a deep enough sheet entrains air;
    // fast flow past stones stirs it up as well.
    let div = (r - l + t - d) * INV;
    let speed = abs(l + r) + abs(d + t);
    var source = 0.0;
    if (h > 0.004) { source += BREAKING * max(0.0, -div - 0.55) * min(1.0, h / 0.03); }
    source += STIR * terrain[k].w * max(0.0, 0.5 * speed - 0.3);
    next += DT * source * (1.9 - next);
  }
  // Decay: slower in moving water than for stranded foam; bursting of dense foam.
  if (h > WET) { next *= DECAY_WET; } else { next *= DECAY_DRY; }
  next -= DT * 0.06 * next * next;
  let tick = stepInfo.x;
  var chart = old.chart;
  if (tick % STRIDE == 0u) { chart = advectCharts(i, j, l, r, d, t); }
  next = clamp(next, 0.0, 1.9);
  // Low passes over about one cell crossing even out the steps of a front.
  var view = old.view;
  view.x += SETTLE * (h - view.x);
  view.y += SETTLE * (view.x - view.y);
  view.z += SETTLE * (next - view.z);
  view.w += SETTLE * (view.z - view.w);
  var film = old.film;
  if (tick % 2u == 0u) { film = remember(k, view.y, old.film); }
  nextState[k] = Cell(vec4f(h, l, d, next), film, chart, view);
}

// After the final ping-pong swap, nextState is the preceding tick.
// Interpolate only the published textures. Physics never reads them.
fn displayFlow(k: u32, fraction: f32) -> vec4f {
  let flow = mix(nextState[k].flow, previous[k].flow, fraction);
  let view = mix(nextState[k].view, previous[k].view, fraction);
  return vec4f(view.y, flow.y, flow.z, view.w);
}

${_?`
// Runout uses two (NZ+2)-tall tiles (flow/wetness and both material
// charts) with 1-texel duplicated top/bottom rows to prevent bilinear bleed.
@compute @workgroup_size(8, 8)
fn pack(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  let j = id.y;
  if (i >= NX || j >= NZ) { return; }
  let k = j * NX + i;
  let c = previous[k];
  let fraction = f32(stepInfo.w)/65535.0;
  let state = displayFlow(k, fraction);
  let chart = mix(nextState[k].chart, c.chart, fraction);
  let d = state.x;
  let dry = max(0.0, 1.0 - d/0.003);
  let surface = terrain[k].x + d - 0.003*dry*dry;
  var top = 0.0;
  if (j+1u < NZ) { top = displayFlow(k+NX, fraction).z; }
  let flow = vec4f(surface, state.w, c.film.x, 0.5 * (state.z + top));
  let tile = i32(NZ) + 2;
  let x = i32(i);
  let y = i32(j) + 1;
  textureStore(runoutOut, vec2i(x, y), flow);
  textureStore(runoutOut, vec2i(x, y + tile), chart);
  if (j == 0u) {
    textureStore(runoutOut, vec2i(x, 0), flow);
    textureStore(runoutOut, vec2i(x, tile), chart);
  }
  if (j == NZ - 1u) {
    textureStore(runoutOut, vec2i(x, tile - 1), flow);
    textureStore(runoutOut, vec2i(x, 2 * tile - 1), chart);
  }
}`:`
@compute @workgroup_size(8, 8)
fn pack(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  let j = id.y;
  if (i >= NX || j >= NZ) { return; }
  let k = j * NX + i;
  let c = previous[k];
  let ground = terrain[k];
  let fraction = f32(stepInfo.w)/65535.0;
  let state = displayFlow(k, fraction);
  let d = state.x;
  let dry = max(0.0, 1.0 - d/0.003);
  var surface = ground.x + d;
  if (ground.x > ground.y + 0.0001) {
    var support = 2.0*d;
    if (i > 0u) { support = max(support,displayFlow(k-1u, fraction).x); }
    if (i+1u < NX) { support = max(support,displayFlow(k+1u, fraction).x); }
    if (j > 0u) { support = max(support,displayFlow(k-NX, fraction).x); }
    if (j+1u < NZ) { support = max(support,displayFlow(k+NX, fraction).x); }
    surface = min(surface,ground.y+support);
  }
  surface -= 0.003*dry*dry;
  var right = 0.0;
  var top = 0.0;
  if (i+1u < NX) { right = displayFlow(k+1u, fraction).y; }
  if (j+1u < NZ) { top = displayFlow(k+NX, fraction).z; }
  let at = vec2i(i32(i), i32(j));
  let flow = vec4f(surface + LEVEL, d, 0.5 * (state.y + right), 0.5 * (state.z + top));
  textureStore(flowOut, at, flow);
  textureStore(memoryOut, at, vec4f(state.w, c.film.x, c.film.y, c.film.z + LEVEL));
  textureStore(coordsOut, at, mix(nextState[k].chart, c.chart, fraction));
}`}
`}async function d(r,c,l,{runout:d=!1}={}){let{nx:f,nz:p,n:m,level:h,cell:g,minX:_,minZ:v,maxX:y,maxZ:ee,dt:b,rate:x,warmTicks:S,warm:C,period:w,waves:T,cx:E,shore:te}=c,{device:D}=r.backend,{limits:O,queue:k}=D,A=d?2*(p+2):p;if(Math.max(f,A)>O.maxTextureDimension2D)throw RangeError(`Swash grid too large for device`);let j=Math.min(128,Math.floor(262144/f)),M=Math.max(16,O.minUniformBufferOffsetAlignment),ne=Uint32Array.from({length:j},(e,t)=>t*M),N=new Uint32Array(j*M/4),P=new Float32Array(j*f*2),re=s(T,Float64Array.from({length:f},(e,t)=>E(t))),F=`WateryJS swash `,I=[],L=[],R=0,ie=0,z=0,B=0,ae=0,V=0,H=!1,U=1,W=GPUBufferUsage;function G(e,t,n=W.STORAGE){let r=D.createBuffer({label:F+e,size:t,usage:n});return I.push(r),V+=t,r}function oe(){if(!H){H=!0;for(let e of I)e.destroy();for(let e of L)e.dispose()}}function K(){if(H)throw Error(`Swash simulation disposed`)}try{let s=D.createShaderModule({label:F+`solver`,code:u(c,{runout:d})}),T=GPUShaderStage.COMPUTE,E=Array.from({length:8},(e,t)=>({binding:t,visibility:T,buffer:{type:[0,1,2,4].includes(t)?`read-only-storage`:`storage`}}));E.push({binding:8,visibility:T,buffer:{type:`uniform`,hasDynamicOffset:!0,minBindingSize:16}});let O=d?[`runout`]:[`flow`,`memory`,`material`];for(let e=0;e<O.length;e++)E.push({binding:9+e,visibility:T,storageTexture:{format:`rgba16float`,access:`write-only`}});let I=D.createBindGroupLayout({entries:E}),se=D.createPipelineLayout({bindGroupLayouts:[I]}),ce=await Promise.all([`momentum`,`limitFlux`,`continuity`,`evolve`,`pack`].map(e=>D.createComputePipelineAsync({label:F+e,layout:se,compute:{module:s,entryPoint:e}})));l?.throwIfAborted();let le=O.map(i=>{let a=new n(f,A);return L.push(a),a.name=F+i,a.type=t,a.minFilter=a.magFilter=e,a.generateMipmaps=a.flipY=!1,a.needsUpdate=!0,r.initTexture(a),V+=f*A*8,r.backend.get(a).texture.createView()}),q=W.STORAGE|W.COPY_DST,ue=G(`terrain`,16*m,q),de=G(`drying`,8*m,q),J=[0,1].map(e=>G(`cells `+e,64*m,q|W.COPY_SRC)),fe=G(`warm state`,64*m,W.COPY_DST|W.COPY_SRC),pe=G(`boundary`,P.byteLength,q),me=G(`flux`,16*m),he=G(`limit`,4*m),ge=G(`intermediate`,16*m),Y=G(`time`,N.byteLength,W.UNIFORM|W.COPY_DST),_e=J.map((e,t)=>{let n=[ue,de,e,J[1-t],pe,me,he,ge].map((e,t)=>({binding:t,resource:{buffer:e}}));return n.push({binding:8,resource:{buffer:Y,size:16}}),le.forEach((e,t)=>n.push({binding:9+t,resource:e})),D.createBindGroup({layout:I,entries:n})}),X=new Float32Array(m*4),Z=new Float32Array(m*2),Q=new Float32Array(m*16);for(let e=0;e<m;e++){let t=c.b[e]-h,n=Math.max(0,-t);X[4*e]=t,X[4*e+1]=c.sand[e]-h,X[4*e+2]=c.sink[e],X[4*e+3]=c.near[e],Z[2*e]=c.damp[e],Z[2*e+1]=c.life[e],Q[16*e]=n,Q[16*e+12]=Q[16*e+13]=n,Q[16*e+4]=n>0?1:c.damp[e],Q[16*e+6]=t+n,Q[16*e+7]=n>0?0:600}k.writeBuffer(ue,0,X),k.writeBuffer(de,0,Z);let ve=Math.ceil(f/8),ye=Math.ceil(p/8);function be(e){e.setBindGroup(0,_e[B],ne,0,1),e.setPipeline(ce[4]),e.dispatchWorkgroups(ve,ye),ae++}function xe(e,t){for(;R<e;){let n=Math.min(j,e-R);for(let e=0;e<n;e++){let t=z+(R+e)*b,n=e*M/4;N[n]=(R+e+1)%w,N[n+1]=e*f,N[n+2]=w,re(t,P,2*e*f)}N[3]=Math.round(65535*U),k.writeBuffer(pe,0,P,0,2*n*f),k.writeBuffer(Y,0,N,0,n*M/4);let r=D.createCommandEncoder({label:F+`advance`}),i=r.beginComputePass({label:F+`batch`,timestampWrites:R+n===e?t:void 0});for(let e=0;e<n;e++){i.setBindGroup(0,_e[B],ne,e,1);for(let e=0;e<4;e++)i.setPipeline(ce[e]),i.dispatchWorkgroups(ve,ye);B=1-B}R+=n,ie+=n,R===e&&be(i),i.end(),k.submit([r.finish()])}}function $(e){N[3]=Math.round(65535*U),k.writeBuffer(Y,12,N,3,1);let t=e.beginComputePass({label:F+`publish`});be(t),t.end()}function Se(){K(),z=0,R=S,B=0,U=1;let e=D.createCommandEncoder();e.copyBufferToBuffer(fe,0,J[0],0,m*64),$(e),k.submit([e.finish()])}function Ce(e){if(K(),z=o(e,x)/x,R=0,B=0,U=1,k.writeBuffer(J[0],0,Q),S)xe(S);else{let e=D.createCommandEncoder();$(e),k.submit([e.finish()])}return R}function we(e,t){K();let n=i(e,x,z,S,R);n.reset&&Se();let r=U;if(U=a(e,x,z,S,n.target),n.target!==R)xe(n.target,t);else if(r!==U){let e=D.createCommandEncoder();$(e),k.submit([e.finish()])}return R}Ce(0);let Te=D.createCommandEncoder();Te.copyBufferToBuffer(J[B],0,fe,0,m*64),k.submit([Te.finish()]),l?.throwIfAborted();async function Ee(){K();let e=z+R*b-C,t=D.createBuffer({size:64*m,usage:W.COPY_DST|W.MAP_READ});try{let n=D.createCommandEncoder();n.copyBufferToBuffer(J[B],0,t,0,m*64),k.submit([n.finish()]),await t.mapAsync(GPUMapMode.READ);let r=new Float32Array(t.getMappedRange()),i=new Float32Array(m),a=new Float32Array(m),o=new Float32Array((f+1)*p),s=new Float32Array(f*(p+1)),c=new Float32Array(m),l=new Float32Array(m),u=new Float32Array(m),d=new Float32Array(m),g=new Float32Array(m),_=new Float32Array(m*2),v=new Float32Array(m*2);for(let e=0,t=0;e<p;e++)for(let n=0;n<f;n++,t++){let n=16*t;i[t]=r[n],o[t+e]=r[n+1],s[t]=r[n+2],a[t]=r[n+3],c[t]=r[n+4],l[t]=r[n+5],u[t]=r[n+6]+h,d[t]=r[n+13],g[t]=r[n+15],_[2*t]=r[n+8],_[2*t+1]=r[n+9],v[2*t]=r[n+10],v[2*t+1]=r[n+11]}return{depth:i,u:o,w:s,foam:a,wet:c,sheen:l,crest:u,offset:_,secondOffset:v,drawnDepth:d,drawnFoam:g,time:e}}finally{t.destroy()}}async function De(e){let{depth:t,foam:n,u:r,w:i,time:a}=await Ee();return c.measure(t,n,r,i,a,e)}return{backend:`webgpu`,renderer:r,maps:L,bytes:V,nx:f,nz:p,cell:g,minX:_,minZ:v,maxX:y,maxZ:ee,rate:x,warm:C,level:h,shore:te,bed:c.b,glide:c.glide,advance:we,primeAt:Ce,reset:Se,readState:Ee,measure:De,dispose:oe,get revision(){return ae},get disposed(){return H},get blend(){return .5-.5*Math.cos(2*Math.PI*(R%w)/w)},get displayClock(){return z+(R-1+U)*b},get displayBlend(){return .5-.5*Math.cos(2*Math.PI*((R-1+U)%w)/w)},get time(){return z+R*b-C},get clock(){return z+R*b},get tick(){return R},get steps(){return ie}}}catch(e){throw oe(),e}}export{d as createGpuSwash};