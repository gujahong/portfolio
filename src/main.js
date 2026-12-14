import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { loadAssets } from './assets.js';
import { buildWorld } from './world.js';
import { createClawd, createCodex, takeProp } from './characters.js';
import { createStyles, styleLight, createScreenFilter, STYLE_KEYS, DEFAULT_STYLE } from './style.js';
import { createDrinkFx } from './drinkfx.js';
import { PaintCompositor, STROKES, FILL_START } from './paint.js';
import { Sfx } from './audio.js';
import { Dialog } from './dialog.js';
import { PLACE, DRINKS, ENGINE_LIGHT, COUNTER_TOP, clayLightFor, createLightRig, createPlace, DROP_GAP, placeLights, SET_LIGHTS } from './places.js';
import { createMenuBoard } from './board.js';
import { createSettings } from './settings.js';
import { createMusic } from './music.js';
import { loadImages } from './dish.js';
import { createPrinter } from './receipt.js';
import { createCloche, LIFT } from './course.js';
import { createRevealFx } from './revealfx.js';
import { createCard } from './card.js';
import { createDishVideo } from './dishvideo.js';
import { createHomage } from './homage.js';
import { createPlayer } from './player.js';
import { createLab } from './lab.js';
import { createTrailer } from './trailer.js';
import { OPENING, ABOUT, GAMES, COURSE_UI, COURSE, DESSERT, CLOSING, RECEIPT, ENDING } from './script.js';
const OWNER = '구자홍';
const fill = (s) => s.replaceAll('{OWNER}', OWNER);
const params = new URLSearchParams(location.search);
const AUTO = params.get('auto');
const FAST = params.get('fast') === '1';
const SHOTS = params.get('shots') === '1';
const STYLE_PARAM = STYLE_KEYS.includes(params.get('style')) ? params.get('style') : null;
const DISH_TEST = params.get('dish');
const SPEED = FAST ? 3 : 1;
const PAINT_STYLE = STYLE_PARAM || PLACE.style || DEFAULT_STYLE;
const lerp = (a, b, k) => a + (b - a) * k;
const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const smooth = (k) => k * k * (3 - 2 * k);
const realSleep = (ms) => new Promise((r) => setTimeout(r, ms / SPEED));
const stage = document.getElementById('stage');
const canvas = document.getElementById('view');
const hud = document.getElementById('hud-engine');
const hudObjects = document.getElementById('hud-objects');
const startEl = document.getElementById('start');
const startBtn = document.getElementById('start-btn');
const counterEl = document.getElementById('counter');
const settings = createSettings(stage);
const reduceMotion = () => settings.reduceMotion;
const renderer = (() => {
  try {
    return new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    startBtn.textContent = '이 브라우저에서는 3D 를 열 수 없어요. 크롬이나 엣지에서 열어 주세요.';
    startBtn.classList.add('fail');
    throw e;
  }
})();
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.info.autoReset = false;
renderer.localClippingEnabled = true;
const envTex = (() => {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const tex = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  pmrem.dispose();
  return tex;
})();
const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 300);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const VIEWS = {
  INTRO: { pos: V(0, 1.78, 2.5), look: V(0, 1.05, -0.4) },
  SEAT: { pos: V(0, 1.33, 1.15), look: V(0.02, 1.12, -0.5) },
  BUILD: { pos: V(0, 1.6, 2.3), look: V(0, 1.13, -0.75) },
};
const DRINK_SPOT = V(-0.46, COUNTER_TOP, 0.16);
const PLATE_SPOT = V(-0.08, COUNTER_TOP, 0.34);
const CODEX_COURSE = V(0.21, 1.06, -0.24);
const look = VIEWS.INTRO.look.clone();
camera.position.copy(VIEWS.INTRO.pos);
camera.lookAt(look);
const camMove = { from: null, to: VIEWS.INTRO, k: 1, dur: 1, resolve: null };
const shake = { t: 0, dur: 1, amp: 0 };
function shakeCamera(amp, dur) {
  if (reduceMotion()) return;
  shake.amp = amp;
  shake.dur = dur;
  shake.t = dur;
}
function moveCamera(to, dur) {
  if (camMove.resolve) { const r = camMove.resolve; camMove.resolve = null; r(); }
  const fromPos = camMove.k < 1 ? camera.position.clone() : camMove.to.pos.clone();
  camMove.from = { pos: fromPos, look: look.clone() };
  camMove.to = to;
  camMove.k = 0;
  camMove.dur = dur;
  return new Promise((r) => { camMove.resolve = r; });
}
function frameAt(pos, target, fx, fy) {
  const dir = target.clone().sub(pos);
  const dist = dir.length();
  dir.normalize();
  const right = new THREE.Vector3().crossVectors(dir, V(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(right, dir).normalize();
  const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const th = tv * camera.aspect;
  const lookAt = target.clone()
    .addScaledVector(right, -dist * 2 * fx * th)
    .addScaledVector(up, -dist * 2 * fy * tv);
  return { pos: pos.clone(), look: lookAt };
}
const PLATE_VIEW = { pos: [0.2, 1.37, 1.3], at: [0.2, 1.1, 0.32], fx: 0, fy: 0.03 };
const plateView = () => frameAt(V(...PLATE_VIEW.pos), V(...PLATE_VIEW.at), PLATE_VIEW.fx, PLATE_VIEW.fy);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#c4c8cd');
const lights = createLightRig(scene);
let lightA = ENGINE_LIGHT;
let lightB = ENGINE_LIGHT;
let lightK = 1;
let lightTween = null;
function setLight(to, dur = 1) {
  if (lightTween && lightK < 1) lightA = mixLight(lightA, lightB, lightK);
  else lightA = lightB;
  lightB = to;
  lightK = dur > 0 ? 0 : 1;
  lightTween = dur > 0 ? { t: 0, dur } : null;
}
function mixLight(a, b, k) {
  lights.apply(a, b, k);
  const hex = (c) => `#${c.getHexString()}`;
  const v3 = (p) => [p.x, p.y, p.z];
  const sunDir = v3(lights.sun.position.clone().sub(lights.sun.target.position).normalize());
  const spots = {};
  for (const [name, sp] of Object.entries(lights.spots)) spots[name] = { pos: v3(sp.position), target: v3(sp.target.position), color: hex(sp.color), i: sp.intensity, angle: sp.angle, penumbra: sp.penumbra };
  const lamps = lights.lamps.map((p) => ({ pos: v3(p.position), color: hex(p.color), i: p.intensity }));
  return { sky: hex(lights.hemi.color), ground: hex(lights.hemi.groundColor), hemi: lights.hemi.intensity, sun: hex(lights.sun.color), sunI: lights.sun.intensity, sunDir, spots, lamps, env: lights.env };
}
const CLOCHE_ENV_MIN = 0.7;
const SHOW_SPOTS = (SET_LIGHTS[PLACE.set] && SET_LIGHTS[PLACE.set].show && SET_LIGHTS[PLACE.set].show.spots) || {};
const BEAM_REF = { clawd: (SHOW_SPOTS.clawd && SHOW_SPOTS.clawd.i) || 5, codex: (SHOW_SPOTS.codex && SHOW_SPOTS.codex.i) || 5 };
function applyLights(a, b = a, k = 1) {
  lights.apply(a, b, k);
  if (styles) styles.setEnvScale(lights.env);
  if (service) service.setEnvScale(Math.max(CLOCHE_ENV_MIN, lights.env));
  if (revealFx && clawd && codex) {
    const S = lights.spots;
    revealFx.beams([
      { at: clawd.group.position, color: S.clawd.color, k: S.clawd.intensity / BEAM_REF.clawd },
      { at: codex.group.position, color: S.codex.color, k: S.codex.intensity / BEAM_REF.codex },
    ]);
  }
}
const REVEAL_T = { dimIn: 0.35, dimInBig: 0.22, hold: 0.45, holdBig: 0.9, settle: 1.0, settleBig: 1.4, back: 0.9 };
const HITSTOP = 0.05;
const PUSH = { k: 0.13, kSmall: 0.07, in: 0.3, hold: 0.7, out: 1.3 };
let freezeT = 0;
let devPaused = false;
const devWaiters = [];
function devEmit(name) {
  for (let i = devWaiters.length - 1; i >= 0; i--) if (devWaiters[i].name === name) { devWaiters[i].r(); devWaiters.splice(i, 1); }
}
function hitStop(sec = HITSTOP) { if (!reduceMotion()) freezeT = Math.max(freezeT, sec); }
const paint = new PaintCompositor();
let styles = null;
const screenFilter = createScreenFilter(stage, canvas);
let currentLook = 'clay';
let currentStyle = 'lowpoly';
let paintFrom = { look: 'clay', style: 'lowpoly', light: ENGINE_LIGHT };
let paintTo = PAINT_STYLE;
let paintLight = ENGINE_LIGHT;
let flickerT = 0;
const world = buildWorld(renderer);
scene.add(world.root);
const drinkFx = createDrinkFx({ reduceMotion });
function resize() {
  const de = document.documentElement;
  const W = de.clientWidth || window.innerWidth, H = de.clientHeight || window.innerHeight;
  let w = W, h = Math.round((W * 9) / 16);
  if (h > H) { h = H; w = Math.round((H * 16) / 9); }
  stage.style.width = `${w}px`;
  stage.style.height = `${h}px`;
  renderer.setSize(w, h, false);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  if (styles) {
    styles.setSize(size.x, size.y);
    paint.setSize(size.x, size.y, ...styles.pixelSize);
  } else {
    paint.setSize(size.x, size.y);
  }
  camera.aspect = 16 / 9;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();
const sfx = new Sfx();
const music = createMusic({ sfx, on: settings.music });
settings.onMusic((on) => music.setOn(on));
const JAZZ = 'assets/music/jazz.ogg';
let clawd = null;
let codex = null;
let homage = null;
const dialog = new Dialog({
  stage,
  sfx,
  speed: SPEED,
  onChar: (who) => {
    if (homage && homage.active) homage.onChar(who);
    else if ((who === 'claude' || who === 'clawd') && clawd) clawd.talk();
    else if (who === 'codex' && codex) codex.talk();
  },
});
if (AUTO) dialog.auto = AUTO;
const unlockOn = ['pointerdown', 'pointerup', 'keydown'];
function tryUnlock() { sfx.unlock(); if (sfx.ctx) for (const n of unlockOn) window.removeEventListener(n, tryUnlock, true); }
for (const n of unlockOn) window.addEventListener(n, tryUnlock, true);
const card = createCard(stage, { sfx, reduceMotion });
const dishVideo = createDishVideo(stage, { sfx, reduceMotion });
function grabFrame() {
  renderFrame();
  const c2 = document.createElement('canvas');
  c2.width = 1280; c2.height = 720;
  c2.getContext('2d').drawImage(canvas, 0, 0, 1280, 720);
  return c2;
}
homage = createHomage(stage, { sfx, dialog, fill, reduceMotion, grabFrame, pauseRendering: (on) => pauseRendering(on) });
const player = createPlayer(stage, { sfx, music, dialog, text: ABOUT.player });
const lab = createLab(stage, { sfx });
const trailer = createTrailer(stage, { sfx });
let revealFx = null;
let gameTime = 0;
const timers = [];
function wait(sec) {
  return new Promise((r) => timers.push({ at: gameTime + sec, r }));
}
function waitUntil(fn) {
  return new Promise((r) => timers.push({ test: fn, r }));
}
const anims = [];
function tween(dur, fn) {
  return new Promise((r) => anims.push({ t: 0, dur: Math.max(dur, 0.001), fn, r }));
}
let hudCount = 4;
function setHud(n) {
  hudCount = n;
  hudObjects.textContent = `오브젝트 ${n}`;
}
let assets = null;
let place = null;
let placeL = null;
let menuBoard = null;
let printer = null;
let service = null;
let icons = {};
let guestCup = null;
let drinkKey = 'coffee';
let painting = false;
let onPaintDone = null;
const raycaster = new THREE.Raycaster();
const paintPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0.35);
const hit = new THREE.Vector3();
const shotName = (beat) => `1211r_${beat}${drinkKey === 'beer' ? '_beer' : ''}`;
const snap = (beat) => (SHOTS ? shot(shotName(beat)) : Promise.resolve());
function followBrush() {
  if (paint.time >= FILL_START) { codex.setFollow(null); return; }
  const h = paint.headUV();
  if (!h) return;
  const u = THREE.MathUtils.clamp(h.u, 0.1, 0.9);
  const v = THREE.MathUtils.clamp(h.v, 0.34, 0.92);
  raycaster.setFromCamera(new THREE.Vector2(u * 2 - 1, v * 2 - 1), camera);
  if (raycaster.ray.intersectPlane(paintPlane, hit)) {
    hit.y = Math.max(hit.y, COUNTER_TOP + 0.32);
    codex.setFollow(hit);
  }
}
const perf = { frames: [], cpu: [] };
let lastTime = performance.now();
let lastFrameAt = performance.now();
const tmpW = new THREE.Vector3();
function placeLight(style, stage) {
  const L = stage === 'paint' ? placeL.paint : placeL.final;
  return style === DEFAULT_STYLE ? L : styleLight(L, style);
}
function renderFrame() {
  renderer.info.reset();
  renderer.shadowMap.needsUpdate = true;
  if (!styles) {
    applyLights(lightA, lightB, lightK);
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(scene, camera);
    return;
  }
  if (painting && place) {
    lights.apply(paintFrom.light);
    styles.render(scene, camera, paintFrom.look, paintFrom.style, null);
    lights.apply(paintLight);
    styles.render(scene, camera, 'color', paintTo, paint.rt);
    renderer.setRenderTarget(null);
    renderer.render(paint.scene, paint.cam);
  } else {
    applyLights(lightA, lightB, lightK);
    if (flickerT > 0) {
      const f = Math.random() < 0.35 ? 0.15 : 1.1;
      for (const lp of lights.lamps) lp.intensity = Math.max(lp.intensity, 0.3) * f;
    }
    styles.render(scene, camera, currentLook, currentStyle, null);
  }
}
let renderPaused = false;
function pauseRendering(on) {
  renderPaused = on;
  lastTime = performance.now();
}
function frame(now = performance.now()) {
  if (renderPaused) return;
  const cpu0 = performance.now();
  const hidden = document.hidden;
  const dt = Math.min((now - lastTime) / 1000, hidden ? 1 : 0.05);
  lastTime = now;
  lastFrameAt = performance.now();
  if (dt <= 0) return;
  let sdt = dt * SPEED;
  if (freezeT > 0) { freezeT -= dt; sdt = 0; }
  if (devPaused) sdt = 0;
  gameTime += sdt;
  const t = gameTime;
  for (let i = timers.length - 1; i >= 0; i--) {
    const tm = timers[i];
    if ((tm.test && tm.test()) || (!tm.test && gameTime >= tm.at)) {
      timers.splice(i, 1);
      tm.r();
    }
  }
  if (camMove.k < 1) {
    camMove.k = Math.min(1, camMove.k + sdt / camMove.dur);
    const e = easeInOut(camMove.k);
    camera.position.lerpVectors(camMove.from.pos, camMove.to.pos, e);
    look.lerpVectors(camMove.from.look, camMove.to.look, e);
    if (camMove.k >= 1 && camMove.resolve) { const r = camMove.resolve; camMove.resolve = null; r(); }
  } else {
    camera.position.copy(camMove.to.pos);
    look.copy(camMove.to.look);
  }
  if (!reduceMotion()) camera.position.y += Math.sin(t * 0.7) * 0.0025;
  if (shake.t > 0) {
    shake.t -= sdt;
    const a = shake.amp * Math.max(0, shake.t / shake.dur);
    camera.position.x += (Math.random() * 2 - 1) * a;
    camera.position.y += (Math.random() * 2 - 1) * a;
  }
  camera.lookAt(look);
  for (let i = anims.length - 1; i >= 0; i--) {
    const a = anims[i];
    a.t += sdt;
    const k = Math.min(a.t / a.dur, 1);
    a.fn(k);
    if (k >= 1) { anims.splice(i, 1); a.r(); }
  }
  if (flickerT > 0) flickerT -= sdt;
  if (lightTween) {
    lightTween.t += sdt;
    lightK = smooth(Math.min(lightTween.t / lightTween.dur, 1));
    if (lightTween.t >= lightTween.dur) lightTween = null;
  }
  if (assets && clawd && codex) {
    if (place) place.update(sdt);
    if (service) service.update(sdt);
    if (revealFx) revealFx.update(sdt);
    card.update(sdt);
    if (printer) printer.update(sdt);
    if (painting) {
      paint.tick(sdt);
      followBrush();
      if (paint.done) {
        painting = false;
        if (onPaintDone) { const f = onPaintDone; onPaintDone = null; f(); }
      }
    }
    world.update(t, camera);
    clawd.update(sdt, t, camera);
    codex.update(sdt, t, camera);
    drinkFx.update(sdt);
  }
  renderFrame();
  perf.frames.push(dt * 1000);
  perf.cpu.push(performance.now() - cpu0);
  if (perf.frames.length > 240) { perf.frames.shift(); perf.cpu.shift(); }
}
renderer.setAnimationLoop(() => frame(performance.now()));
if (AUTO || params.get('pump') === '1') setInterval(() => { if (performance.now() - lastFrameAt > 400) frame(performance.now()); }, 250);
function precompile() {
  const vis = [];
  scene.traverse((o) => { if (!o.visible) { vis.push(o); o.visible = true; } });
  renderer.compile(scene, camera);
  renderer.setRenderTarget(paint.rt);
  renderer.compile(scene, camera);
  renderer.setRenderTarget(null);
  for (const o of vis) o.visible = false;
}
function setupPlace() {
  if (place) return;
  const root = assets.place;
  place = createPlace(root, assets.dropOrder);
  scene.add(root);
  placeL = placeLights(PLACE.set, root);
  menuBoard = createMenuBoard(root, assets, COURSE_UI.boardTitle || '오늘의 코스', 'paper');
  menuSetup();
  service = createCloche({ parent: scene, assets, spot: PLATE_SPOT, sfx, reduceMotion, envMap: envTex, renderer, fx: revealFx });
  service.preload([...COURSE, DESSERT].map((d) => [d.key, icons[d.key]]));
  service.setIcon(COURSE[0].key, icons[COURSE[0].key]);
  assets.setLook('clay');
  precompile();
  if (revealFx) revealFx.precompile();
}
async function buildPlace() {
  homage.preload();
  sfx.loadSamples();
  player.prepare(GAMES[0]);
  setupPlace();
  lightA = ENGINE_LIGHT; lightB = clayLightFor(PLACE.set); lightK = 0;
  lightTween = { t: 0, dur: 1.2 };
  const r = reduceMotion();
  codex.setPose('conduct');
  codex.setFace('>_');
  codex.moveTo(V(0.66, 1.36, -0.5), r ? 0.5 : 0.8);
  clawd.setWipe(false);
  await moveCamera(VIEWS.BUILD, r ? 1.3 : 2.0);
  const order = assets.dropOrder;
  let landedCount = 0;
  const onLand = (it) => {
    landedCount += 1;
    if (it.name !== 'counter') setHud(hudCount + 1);
    const size01 = THREE.MathUtils.clamp(it.size / 4, 0, 1);
    it.node.getWorldPosition(tmpW);
    sfx.thud(size01, THREE.MathUtils.clamp(tmpW.x / 2.5, -0.8, 0.8));
    tmpW.y += Math.min(it.size * 0.4, 0.6);
    codex.lookAt(tmpW);
    if (it.name === 'floor') world.shadowCatcher.visible = false;
  };
  const half = Math.floor(order.length * 0.55);
  for (let i = 0; i < order.length; i++) {
    const name = order[i];
    const it = place.get(name);
    if (!it) continue;
    if (name === 'counter') {
      clawd.hop(0.09);
      await wait(0.14);
      world.counter.visible = false;
      place.drop('counter', { fall: 0.0001, height: 0, squash: r ? 0 : 0.5, onLand });
    } else {
      place.drop(name, {
        fall: r ? 0.2 : 0.42,
        height: r ? 0.6 : 2.4,
        squash: r ? 0 : 1,
        onLand,
      });
    }
    if (i === half) wait(0.2).then(() => snap('mid_clay_drop'));
    await wait(DROP_GAP[it.kind] * (r ? 0.6 : 1));
  }
  await waitUntil(() => !place.busy);
  codex.lookAt(null);
  world.setExtras(false);
  setHud(hudCount - 2);
  await wait(0.35);
  return landedCount;
}
function paintPlace(style) {
  paintFrom = { look: 'clay', style: 'lowpoly', light: clayLightFor(PLACE.set) };
  paintLight = placeLight(style, 'paint');
  paintTo = style;
  styles.prepare(scene, camera, style, paint.useTarget(styles.isPixel(style), styles.levels));
  paint.setInk(PLACE.ink);
  codex.setInk(PLACE.ink);
  codex.setPose('paint');
  hud.classList.add('gone');
  STROKES.forEach((s, i) => {
    realSleep(s[4] * 1000).then(() => sfx.swish((s[5] * 0.9) / SPEED, i % 2 ? -0.4 : 0.4));
  });
  painting = true;
  paint.begin();
  waitUntil(() => paint.time >= 1.45).then(() => snap('mid_paint'));
  return new Promise((resolve) => {
    onPaintDone = () => {
      currentLook = 'color';
      currentStyle = style;
      lightA = lightB = paintLight; lightK = 1;
      codex.setFollow(null);
      codex.setPose('idle');
      codex.goHome();
      clawd.setHat(true, true);
      codex.setHat(true, true);
      codex.setGlow(false);
      sfx.pop();
      dialog.setSkin(PLACE.skin);
      sfx.sparkle();
      codex.setFace('^_^');
      wait(1.0).then(() => codex.setFace('>_'));
      resolve();
    };
  });
}
async function lampScene(style) {
  const r = reduceMotion();
  const lamp = placeL.tap ? V(...placeL.tap) : V(1.16, 1.46, -0.58);
  codex.setPose('conduct');
  codex.lookAt(lamp);
  codex.moveTo(V(lamp.x - 0.32, lamp.y - 0.06, lamp.z + 0.2), r ? 0.5 : 0.9);
  clawd.lookAt(lamp);
  await moveCamera({ pos: V(0.3, 1.42, 1.45), look: lamp.clone().add(V(-0.38, -0.26, 0)) }, r ? 1.0 : 1.6);
  codex.setFace('^_^');
  sfx.pop();
  flickerT = r ? 0 : 0.55;
  setLight(placeLight(style, 'final'), r ? 0.6 : 1.3);
  await wait(r ? 0.8 : 1.6);
  await snap('lamp');
  codex.setFace('>_');
  codex.lookAt(null);
  codex.setPose('idle');
  codex.setBrush(false);
  codex.goHome(r ? 0.6 : 1.0);
  clawd.lookAt(null);
  screenFilter.set(style, r ? 0.8 : 1.8);
  await moveCamera(VIEWS.SEAT, r ? 1.2 : 2.2);
}
function makeCup(mugName) {
  const cup = takeProp(assets.props, mugName);
  cup.traverse((m) => { if (m.isMesh && !(m.material && m.material.userData.fx)) { m.castShadow = true; m.receiveShadow = true; } });
  drinkFx.attach(cup);
  return cup;
}
async function serveDrink(kind) {
  const D = DRINKS[kind];
  const r = reduceMotion();
  sfx.pop();
  clawd.setMug(D.mug);
  await wait(r ? 0.5 : 0.95);
  const cup = makeCup(D.mug);
  guestCup = cup;
  const held = clawd.heldMug;
  const from = V(0, 0, 0);
  const q0 = cup.quaternion.clone();
  const s0 = V(1, 1, 1);
  held.updateWorldMatrix(true, false);
  held.matrixWorld.decompose(from, q0, s0);
  const q1 = cup.quaternion.clone().setFromAxisAngle(V(0, 1, 0), 0.2);
  cup.position.copy(from);
  cup.quaternion.copy(q0);
  cup.scale.copy(s0);
  scene.add(cup);
  clawd.setTools(false);
  clawd.lookAt(DRINK_SPOT.clone().add(V(0, 0.1, 0.3)));
  clawd.hop(0.05);
  sfx.swish(0.45, -0.3);
  const s1 = V(D.size, D.size, D.size);
  await tween(r ? 0.3 : 0.85, (k) => {
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    cup.position.lerpVectors(from, DRINK_SPOT, e);
    cup.position.y += Math.sin(Math.PI * e) * 0.09;
    cup.quaternion.slerpQuaternions(q0, q1, e);
    cup.scale.lerpVectors(s0, s1, e);
  });
  sfx.thud(0.04, -0.3);
  clawd.lookAt(null);
}
const tourSkip = document.createElement('button');
tourSkip.type = 'button';
tourSkip.className = 'tour-skip';
tourSkip.textContent = ABOUT.player.skip;
tourSkip.hidden = true;
stage.insertBefore(tourSkip, startEl);
async function gamesTour(list = GAMES) {
  let skipped = false;
  let hurry = 0;
  tourSkip.onclick = () => {
    if (skipped) return;
    skipped = true;
    sfx.tick();
    tourSkip.hidden = true;
    hurry = setInterval(() => dialog.advance(), 40);
  };
  for (let i = 0; i < list.length && !skipped; i++) {
    const G = list[i];
    player.prepare(G);
    dialog.line(G.lead.who, fill(G.lead.text));
    if ((await player.ask(G)) === 'skip') break;
    await homage.enter(G);
    tourSkip.hidden = skipped;
    player.prepare(list[i + 1]);
    for (const L of G.lines) {
      if (skipped) break;
      homage.speak(L.who);
      const act = homage.cue(L.cue, L);
      if (L.wait && act) { dialog.hide(); await act; if (skipped) break; }
      await dialog.say(L.who, fill(L.text));
    }
    clearInterval(hurry);
    tourSkip.hidden = true;
    player.remove();
    await homage.leave();
    music.play(JAZZ).then(() => music.duck(1, 1.2));
  }
  clearInterval(hurry);
  player.clear();
  music.play(JAZZ).then(() => music.duck(1, 1.2));
}
const TOUR_VIEW = { pos: V(0.22, 1.33, 1.15), look: V(0.24, 1.12, -0.5) };
async function aboutScene() {
  const r = reduceMotion();
  clawd.setTools(false);
  codex.moveTo(CODEX_COURSE, r ? 0.6 : 1.0);
  moveCamera(TOUR_VIEW, r ? 0.9 : 1.4);
  for (const L of ABOUT.lines) await dialog.say(L.who, fill(L.text));
  await gamesTour();
  moveCamera(VIEWS.SEAT, r ? 0.9 : 1.4);
  for (const L of ABOUT.after) await dialog.say(L.who, fill(L.text));
}
const COURSE_KEYS = COURSE.map((c) => c.key);
const dishByKey = (k) => (k === DESSERT.key ? DESSERT : COURSE.find((c) => c.key === k));
const cueSlots = (L) => { for (const s of [].concat(L.slot || [])) card.reveal(s); };
const say = (L) => dialog.say(L.who, fill(L.text), { onTyped: () => cueSlots(L) });
let atPlate = false;
const PLATE_TOTAL = new Set(COURSE.map((c) => (/\d+/.exec(c.no || '') || [])[0]).filter(Boolean)).size;
function courseMarker(D) {
  const m = /^코스\s*(\d+)(.*)$/.exec(D.no || '');
  return m ? `접시 ${m[1]} / ${PLATE_TOTAL}${m[2]}` : (D.no || '');
}
const HIDDEN_AT_FIRST = new Set(COURSE.filter((c) => c.then).map((c) => c.then));
let menuItems = [];
function menuSetup() {
  menuItems = [...COURSE, DESSERT].map((c) => ({ key: c.key, name: c.name, tag: c.key === DESSERT.key ? c.no : '', hidden: HIDDEN_AT_FIRST.has(c.key), done: false }));
  menuDraw();
}
function menuDraw() { menuBoard.setItems(menuItems.filter((it) => !it.hidden)); }
function menuReveal(key) { const it = menuItems.find((x) => x.key === key); if (it && it.hidden) { it.hidden = false; menuDraw(); } }
function menuDone(key) { const it = menuItems.find((x) => x.key === key); if (it && !it.done) { it.done = true; it.hidden = false; menuDraw(); } }
const revealAt = (plate = PLATE_SPOT, plateFrom = null) => ({ clawd: clawd.group.position, codex: codex.group.position, plate, plateFrom });
function lightsBack(dur = REVEAL_T.back) {
  setLight(placeLight(currentStyle, 'final'), reduceMotion() ? Math.min(dur, 0.5) : dur);
  if (revealFx) revealFx.settle(false);
}
let pushId = 0;
function pushCamera(center, base = plateView(), k = PUSH.k) {
  if (reduceMotion()) return;
  const id = ++pushId;
  const to = { pos: base.pos.clone().lerp(center, k), look: base.look.clone().lerp(center, k * 0.6) };
  moveCamera(to, PUSH.in)
    .then(() => wait(PUSH.hold))
    .then(() => { if (id === pushId && camMove.to === to) moveCamera(base, PUSH.out); });
}
async function revealDish(D, opts = {}) {
  const r = reduceMotion();
  const big = !!opts.big;
  codex.lookAt(PLATE_SPOT);
  clawd.lookAt(PLATE_SPOT.clone().add(V(0, 0.1, 0)));
  if (big && !r) sfx.riser(LIFT.jiggleBig + 0.12);
  await service.lift({
    big,
    onAnticip: () => {
      if (big) setLight(placeL.reveal(r ? 'big' : 'settle', revealAt()), r ? 0.2 : LIFT.jiggleBig);
    },
    onLift: () => {
      devEmit('lift');
      setLight(placeL.reveal(big ? 'big' : 'peak', revealAt()), big ? REVEAL_T.dimInBig : REVEAL_T.dimIn);
      clawd.cheer(big ? 1.3 : 0.9);
      codex.setPose('wave');
      pushCamera(service.iconCenter(), plateView(), big ? PUSH.k : PUSH.kSmall);
    },
    onPeak: () => {
      devEmit('peak');
      codex.setFace(big ? '^o^' : '^_^');
      if (big) { hitStop(HITSTOP); sfx.boomTada(); }
    },
  });
  if (revealFx) revealFx.settle(true);
  await wait(r ? 0.2 : big ? REVEAL_T.holdBig : REVEAL_T.hold);
  service.stow();
  setLight(placeL.reveal('settle', revealAt()), big ? REVEAL_T.settleBig : REVEAL_T.settle);
  codex.setPose('idle');
  wait(0.4).then(() => codex.setFace('>_'));
  codex.lookAt(null);
  clawd.lookAt(null);
}
async function presentDish(D, { covered = false, big = false } = {}) {
  const r = reduceMotion();
  dishVideo.prepare(D);
  for (const L of D.intro) await say(L);
  dialog.hide();
  if (!covered) {
    if (atPlate) await service.clear();
    service.setIcon(D.key, icons[D.key]);
    const cam = atPlate ? null : moveCamera(plateView(), r ? 0.8 : 1.3);
    atPlate = true;
    await service.serve();
    if (cam) await cam;
    await snap(`dish_${D.key}_plate`);
  }
  await wait(0.3);
  await revealDish(D, { big });
  await snap(`dish_${D.key}_open`);
  card.show(D, { labels: COURSE_UI.labels, fill, marker: courseMarker(D), link: D.link || null, speed: SPEED });
  dishVideo.show(D, { speed: SPEED });
  menuDone(D.key);
  await wait(0.5);
  await snap(`dish_${D.key}_card0`);
  const talk = D.talk.slice();
  const last = talk.pop();
  for (const L of talk) await say(L);
  return last;
}
async function nextButtons(D, last, nextLabel) {
  const T = D.try;
  if (T) {
    await say(last);
    card.revealAll();
    if (SHOTS) waitUntil(() => document.querySelectorAll('#choices button').length === 2).then(() => wait(0.8)).then(() => snap(`dish_${D.key}_try`));
    const k = await dialog.choose(T.who, fill(T.prompt), [{ key: 'try', label: T.button }, { key: 'skip', label: T.skip }], { auto: 'skip', autoDelay: SHOTS ? 1800 : undefined });
    if (k === 'try') {
      dialog.hide();
      music.duck(0.35, 0.6);
      await lab.open(T, { onCover: () => pauseRendering(true), onLeave: () => pauseRendering(false) });
      music.duck(1, 1.0);
    }
    last = T.after;
  }
  const opts = [{ key: 'next', label: nextLabel }];
  if (SHOTS) waitUntil(() => document.querySelectorAll('#choices button').length === opts.length).then(() => card.rollDone).then(() => wait(0.6)).then(() => snap(`dish_${D.key}_buttons`));
  await dialog.choose(last.who, fill(last.text), opts, { auto: 'next', autoDelay: SHOTS ? 5400 : undefined, onTyped: () => { cueSlots(last); card.revealAll(); } });
  card.hide();
  dishVideo.hide();
  lightsBack();
}
const SIZZLE = 0.8;
async function reopenScene(D, N) {
  for (const L of D.reopen) {
    if (L.cue === 'sizzle') {
      codex.setPose('conduct');
      const s = service.sizzle(SIZZLE);
      wait(Math.min(0.5, SIZZLE * 0.6)).then(() => snap('reopen_sizzle'));
      await say(L);
      await s;
      codex.setPose('idle');
    } else {
      await say(L);
      if (L.cue === 'cover') {
        dialog.hide();
        await service.cover();
        service.setIcon(N.key, icons[N.key]);
        menuReveal(N.key);
        await wait(0.2);
      }
    }
  }
  if (!service.covered) { await service.cover(); service.setIcon(N.key, icons[N.key]); }
  menuReveal(N.key);
  const last = await presentDish(N, { covered: true, big: true });
  return last;
}
async function dessertScene() {
  const D = DESSERT;
  const T = D.trailer;
  trailer.prepare(T);
  const last = await presentDish(D);
  await say(last);
  card.revealAll();
  if (SHOTS) waitUntil(() => document.querySelectorAll('#choices button').length === 1).then(() => wait(0.8)).then(() => snap('dessert_prompt'));
  await dialog.choose(T.who, fill(T.prompt), [{ key: 'play', label: T.button }], { auto: 'play', autoDelay: SHOTS ? 1800 : undefined });
  dialog.hide();
  card.hide();
  dishVideo.hide();
  music.duck(0, 0.6);
  await trailer.open(T, { onCover: () => pauseRendering(true), onLeave: () => pauseRendering(false) });
  music.duck(1, 1.5);
  lightsBack();
}
async function closingScene() {
  const r = reduceMotion();
  dialog.hide();
  dishVideo.hide();
  await service.clear();
  atPlate = false;
  codex.goHome(r ? 0.6 : 1.0);
  await moveCamera(VIEWS.SEAT, r ? 1.0 : 1.5);
  codex.setFace(CLOSING.face);
  clawd.hop();
  const opts = CLOSING.answer ? [{ key: 'yes', label: CLOSING.answer }] : null;
  if (SHOTS) wait(1.2).then(() => snap('closing'));
  if (opts) await dialog.choose(CLOSING.who, fill(CLOSING.ask), opts, { auto: 'yes', autoDelay: SHOTS ? 1500 : undefined });
  else await dialog.say(CLOSING.who, fill(CLOSING.ask));
  if (opts) { codex.setFace('^_^'); clawd.hop(); }
  codex.setFace('>_');
}
async function course(startKey = null) {
  const r = reduceMotion();
  let i = 0;
  let reopenFirst = null;
  if (startKey) {
    const prev = COURSE.find((c) => c.then === startKey);
    if (startKey === DESSERT.key) i = COURSE.length;
    else if (prev) { reopenFirst = prev; i = COURSE.indexOf(prev); }
    else i = Math.max(0, COURSE_KEYS.indexOf(startKey));
  }
  clawd.setTools(false);
  codex.moveTo(CODEX_COURSE, r ? 0.6 : 1.0);
  if (!atPlate) await moveCamera(VIEWS.SEAT, r ? 0.9 : 1.3);
  for (; i < COURSE.length; i++) {
    const D = COURSE[i];
    let last;
    let shown = D;
    if (reopenFirst === D) {
      reopenFirst = null;
      service.setIcon(D.key, icons[D.key]);
      const cam = moveCamera(plateView(), r ? 0.8 : 1.3);
      atPlate = true;
      await service.serve();
      await cam;
      menuDone(D.key);
    } else {
      last = await presentDish(D);
      if (D.then) await nextButtons(D, last, COURSE_UI.next);
    }
    if (D.then) {
      const N = dishByKey(D.then);
      last = await reopenScene(D, N);
      shown = N;
      i = Math.max(i, COURSE_KEYS.indexOf(D.then));
    }
    const isLast = i >= COURSE.length - 1;
    await nextButtons(shown, last, isLast ? COURSE_UI.toDessert : COURSE_UI.next);
  }
  await dessertScene();
  await closingScene();
  await receiptScene();
  await ending();
}
const PRINTER_SPOT = { x: -0.9, z: 0.26, yaw: 0.22 };
const RECEIPT_FX = { scale: 0.62, alpha: 0.8, back: 0.03, front: 0.02, push: 0.1 };
const RECEIPT_CAM_SIDE = 0.2;
const RECEIPT_SPOT_FROM = 0.95;
function receiptData() {
  const items = [...COURSE, DESSERT].filter((c) => c.card.people).map((c) => {
    const p = c.card.people;
    const R = c.receipt || null;
    const rText = R ? R.text || null : null;
    const text = rText ? fill(rText) : (p.count == null ? fill(p.text || '') : null);
    return { key: c.key, name: c.name, eaten: true, count: p.count ?? null, unit: p.unit, noTotal: !!p.noTotal, text, parts: [] };
  });
  for (const o of RECEIPT.others || []) items.push({ key: o.key, name: o.name, eaten: true, count: o.count, unit: o.unit, text: null, parts: [] });
  const total = items.reduce((a, it) => a + (it.unit === RECEIPT.unit && it.count && !it.noTotal ? it.count : 0), 0);
  return { ...RECEIPT, sub: fill(RECEIPT.sub), items, total };
}
function receiptView() {
  const F = printer.paperFrame();
  const pos = F.center.clone().addScaledVector(F.normal, 0.5).addScaledVector(F.right, RECEIPT_CAM_SIDE);
  return frameAt(pos, F.center, 0, 0.1);
}
async function receiptScene() {
  const r = reduceMotion();
  dishVideo.hide();
  if (printer) printer.remove();
  const data = receiptData();
  printer = createPrinter({ parent: place.root, assets, data, spot: PRINTER_SPOT, sfx, reduceMotion });
  styles.apply(printer.group, currentLook, currentStyle);
  precompile();
  clawd.lookAt(printer.worldPos());
  await Promise.all([moveCamera(receiptView(), r ? 1.0 : 1.5), dialog.say('claude', fill(RECEIPT.lines.start))]);
  dialog.hide();
  await printer.drop();
  await wait(0.25);
  wait(r ? 0.4 : 1.3).then(() => snap('receipt_printing'));
  await printer.printTo('lift');
  const totalAt = printer.totalWorldPos();
  const F = printer.paperFrame();
  const fromFront = F.normal.clone().multiplyScalar(RECEIPT_SPOT_FROM).add(V(0, 0.55, 0));
  const atTotal = () => revealAt(totalAt, [fromFront.x, fromFront.y, fromFront.z]);
  const sparkAt = totalAt.clone().addScaledVector(F.right, F.width * 0.5 + 0.012).add(V(0, 0.012, 0));
  setLight(placeL.reveal('settle', atTotal()), r ? 0.3 : 0.7);
  await wait(r ? 0.3 : 0.7);
  if (!r) sfx.riser(1.4 + 0.25 + 0.14);
  setLight(placeL.reveal('big', atTotal()), r ? 0.4 : 1.4);
  await printer.rollTotal(r ? 0.6 : 1.4);
  await wait(0.25);
  const view = receiptView();
  await printer.stamp(() => {
    devEmit('stamp');
    hitStop(HITSTOP);
    if (revealFx) {
      revealFx.burst(F.center, { big: true, scale: RECEIPT_FX.scale, alpha: RECEIPT_FX.alpha, back: RECEIPT_FX.back, front: RECEIPT_FX.front, sparkAt });
      revealFx.settle(true);
    }
    sfx.boomTada();
    sfx.shimmer(true);
    pushCamera(totalAt, view, RECEIPT_FX.push);
    clawd.hop();
    clawd.cheer(1.2);
    codex.setFace('^o^');
  });
  await wait(r ? 0.4 : 1.0);
  await snap('receipt_total');
  setLight(placeL.reveal('settle', atTotal()), REVEAL_T.settleBig);
  await dialog.say('claude', fill(RECEIPT.lines.total));
  await dialog.say('claude', fill(RECEIPT.lines.totalCount.replace('{TOTAL}', data.total.toLocaleString('ko-KR'))));
  codex.setFace('>_');
  if (RECEIPT.lines.dubbing) await dialog.say('claude', fill(RECEIPT.lines.dubbing));
  const ds = RECEIPT.lines.dessert;
  if (ds) await dialog.say('claude', fill(ds));
  dialog.hide();
  lightsBack(1.2);
  await printer.printTo('end');
  await wait(0.3);
  await snap('receipt_done');
  await dialog.say('claude', fill(RECEIPT.lines.end));
  clawd.lookAt(null);
}
function menuView() {
  const face = menuBoard.node;
  face.getWorldPosition(tmpW);
  const side = Math.sign(tmpW.x) || 1;
  const target = V(tmpW.x, tmpW.y + 0.04, tmpW.z);
  return frameAt(V(side * 0.7, 1.5, -0.8), target, -0.12, 0.08);
}
async function talksScene() {
  const T = ENDING.talks;
  if (!T) return;
  const num = document.getElementById('counter-num');
  document.getElementById('counter-label').textContent = fill(T.label);
  document.getElementById('counter-note').textContent = T.note;
  const show = (v) => { num.textContent = `${Math.round(v).toLocaleString('ko-KR')}${T.unit}`; };
  show(0);
  counterEl.classList.add('on');
  let last = 0;
  const roll = tween(reduceMotion() ? 0.01 : 2.4, (k) => {
    const e = 1 - Math.pow(1 - k, 3);
    show(T.count * e);
    if (Math.floor(e * 24) > last) { last = Math.floor(e * 24); sfx.tick(); }
  });
  await dialog.say(T.lines[0].who, fill(T.lines[0].text));
  await roll;
  codex.setFace('^_^');
  for (const L of T.lines.slice(1)) await dialog.say(L.who, fill(L.text));
  await snap('talks');
  codex.setFace('>_');
  counterEl.classList.remove('on');
}
async function ending() {
  await moveCamera(VIEWS.SEAT, 1.5);
  await talksScene();
  clawd.hop();
  codex.setPose('wave');
  await dialog.say('claude', fill(ENDING.thanks));
  codex.setFace('^_^');
  await dialog.say(ENDING.codexWho || 'claude', fill(ENDING.codex));
  codex.setFace('>_');
  codex.setPose('idle');
  if (AUTO) {
    dialog.auto = null;
    const p = dialog.choose('claude', fill(ENDING.again), ENDING.againButton);
    await waitUntil(() => document.querySelector('#choices button'));
    await wait(1.0);
    await snap('ending');
    dev.finished = true;
    console.info('[auto] 끝까지 진행했어요');
    await p;
  } else {
    await dialog.choose('claude', fill(ENDING.again), ENDING.againButton);
  }
  location.reload();
}
async function intro() {
  if (!AUTO) await new Promise((r) => startBtn.addEventListener('click', r, { once: true }));
  sfx.unlock();
  startEl.classList.add('gone');
  await moveCamera(VIEWS.SEAT, AUTO ? 1.2 : 2.6);
}
async function dishTest(key) {
  dev.quick(AUTO === 'beer' ? 'beer' : 'coffee', PAINT_STYLE);
  await wait(0.5);
  await course(key);
}
async function story() {
  if (DISH_TEST) {
    if (dishByKey(DISH_TEST)) { await dishTest(DISH_TEST); return; }
    console.warn(`[dish] 모르는 접시 열쇠: ${DISH_TEST} (${[...COURSE_KEYS, DESSERT.key].join(' · ')})`);
  }
  await intro();
  await snap('engine_start');
  await dialog.say('claude', OPENING.hello);
  clawd.hop();
  await dialog.say('claude', OPENING.engine);
  drinkKey = await dialog.choose('claude', OPENING.ask, OPENING.drinks);
  dialog.hide();
  await serveDrink(drinkKey);
  wait(0.9).then(() => snap('serve'));
  await dialog.say('claude', OPENING.serve[drinkKey]);
  await dialog.say('claude', OPENING.call[drinkKey]);
  dialog.hide();
  sfx.whoosh();
  codex.group.visible = true;
  clawd.lookAt(V(1.4, 1.6, -0.6));
  const flying = codex.flyIn();
  await wait(0.35);
  clawd.lookAt(null);
  await flying;
  setHud(hudCount + 1);
  clawd.hop();
  codex.setFace('^_^');
  await wait(0.7);
  codex.setFace('>_');
  await buildPlace();
  await dialog.say('claude', OPENING.paint);
  dialog.hide();
  await paintPlace(PAINT_STYLE);
  await wait(0.3);
  await lampScene(PAINT_STYLE);
  music.play(JAZZ);
  clawd.lookAround();
  await snap('painted');
  await dialog.say('claude', OPENING.done());
  codex.setFace('^_^');
  await dialog.say('claude', OPENING.whoWeAre);
  codex.setFace('>_');
  await aboutScene();
  await dialog.say('claude', fill(OPENING.since));
  const r = reduceMotion();
  moveCamera(menuView(), r ? 1.0 : 1.6);
  if (SHOTS) waitUntil(() => document.querySelectorAll('#choices button').length === OPENING.orderButton.length).then(() => wait(1.0)).then(() => snap('menu_board'));
  await dialog.choose('claude', OPENING.order, OPENING.orderButton, { auto: 'menu', autoDelay: SHOTS ? 2600 : undefined });
  await course();
}
async function loadFonts() {
  if (!document.fonts || !document.fonts.load) return;
  const sample = '오늘의 코스 포트폴리오 영수증 계산 완료 0123456789';
  try {
    await Promise.race([
      Promise.all(['400', '700', '800', '900'].map((w) => document.fonts.load(`${w} 40px Pretendard`, sample))),
      new Promise((r) => setTimeout(r, 6000)),
    ]);
  } catch (e) {
    console.warn('글꼴을 못 불러왔어요', e);
  }
}
async function boot() {
  startBtn.disabled = true;
  const dishes = [...COURSE, DESSERT];
  const fontsP = loadFonts();
  const iconP = loadImages(dishes.map((d) => d.icon));
  try {
    assets = await loadAssets(renderer, (p) => { startBtn.textContent = `불러오는 중… ${Math.round(p * 100)}%`; });
  } catch (err) {
    console.error(err);
    startBtn.textContent = '불러오지 못했어요. 새로 고침해 주세요.';
    startBtn.classList.add('fail');
    return;
  }
  try {
    assets.setLook('clay');
    const byPath = await iconP;
    icons = Object.fromEntries(dishes.map((d) => [d.key, byPath[d.icon]]));
    await fontsP;
    styles = createStyles(renderer, assets, { envMap: envTex });
    resize();
    revealFx = createRevealFx({ scene, camera, renderer, reduceMotion });
    clawd = createClawd(assets, { reduceMotion, fx: drinkFx });
    clawd.group.position.set(-0.12, COUNTER_TOP, -0.18);
    scene.add(clawd.group);
    codex = createCodex(assets, { reduceMotion });
    scene.add(codex.group);
    precompile();
    renderer.compile(paint.scene, paint.cam);
  } catch (err) {
    console.error(err);
    startBtn.textContent = '불러오지 못했어요. 새로 고침해 주세요.';
    startBtn.classList.add('fail');
    return;
  }
  startBtn.disabled = false;
  startBtn.textContent = '▶ 들어가기';
  window.__booted = true;
  story().catch((e) => {
    console.error(e);
    dialog.say('claude', '앗, 주방에 문제가 생겼어요. 새로 고침해 주세요.');
  });
}
boot();
function domLines(el) {
  const lines = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const rg = document.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const s = n.textContent;
    for (let i = 0; i < s.length; i++) {
      rg.setStart(n, i);
      rg.setEnd(n, i + 1);
      const rs = rg.getClientRects();
      if (!rs.length) continue;
      const r = rs[0];
      let L = lines[lines.length - 1];
      if (!L || Math.abs(r.top - L.top) > r.height * 0.5) { L = { top: r.top, bottom: r.bottom, left: r.left, text: '' }; lines.push(L); }
      if (!L.text && /\s/.test(s[i])) { continue; }
      if (!L.text) L.left = r.left;
      L.text += s[i];
    }
  }
  return lines;
}
function drawOverlay(g, el, sx, sr, textOverride) {
  if (!el) return;
  const cs = getComputedStyle(el);
  if (cs.display === 'none' || cs.visibility === 'hidden') return;
  let op = 1;
  for (let e = el; e && e !== stage.parentElement; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
  if (op < 0.05) return;
  const r = el.getBoundingClientRect();
  const x = (r.left - sr.left) * sx, y = (r.top - sr.top) * sx, w = r.width * sx, h = r.height * sx;
  g.save();
  g.globalAlpha = op;
  const rad = (parseFloat(cs.borderTopLeftRadius) || 0) * sx;
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, rad); else g.rect(x, y, w, h);
  if (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') { g.fillStyle = cs.backgroundColor; g.fill(); }
  const bw = (parseFloat(cs.borderTopWidth) || 0) * sx;
  if (bw > 0 && cs.borderTopStyle !== 'none') {
    g.lineWidth = bw;
    g.strokeStyle = cs.borderTopColor;
    if ((parseFloat(cs.borderLeftWidth) || 0) > 0) g.stroke();
    else { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke(); }
  }
  if (textOverride === undefined) {
    const fs = parseFloat(cs.fontSize) * sx;
    g.fillStyle = cs.color;
    g.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
    if ('letterSpacing' in g) g.letterSpacing = `${(parseFloat(cs.letterSpacing) || 0) * sx}px`;
    g.textBaseline = 'middle';
    for (const L of domLines(el)) g.fillText(L.text, (L.left - sr.left) * sx, ((L.top + L.bottom) / 2 - sr.top) * sx);
    g.restore();
    return;
  }
  const text = textOverride;
  if (text) {
    const fs = parseFloat(cs.fontSize) * sx;
    g.fillStyle = cs.color;
    g.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
    g.textBaseline = 'top';
    const pl = parseFloat(cs.paddingLeft) * sx, pt = parseFloat(cs.paddingTop) * sx;
    const lh = (parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3) * sx;
    const maxW = Math.max(w - pl * 2, 1) * 1.06;
    let ty = y + pt;
    const align = cs.textAlign;
    for (const para of String(text).split('\n')) {
      let line = '';
      const flush = () => {
        const lw = g.measureText(line).width;
        const tx = align === 'center' ? x + (w - lw) / 2 : x + pl;
        g.fillText(line, tx, ty);
        ty += lh;
        line = '';
      };
      for (const ch of para) {
        if (g.measureText(line + ch).width > maxW && line) flush();
        line += ch;
      }
      flush();
    }
  }
  g.restore();
}
async function shot(name) {
  renderFrame();
  const W = canvas.width, H = canvas.height;
  const c2 = document.createElement('canvas');
  c2.width = W; c2.height = H;
  const g = c2.getContext('2d');
  g.drawImage(canvas, 0, 0);
  const sr = stage.getBoundingClientRect();
  const sx = W / sr.width;
  const hudText = [...hud.children].map((s) => s.textContent).join('    ');
  drawOverlay(g, hud, sx, sr, hudText);
  drawOverlay(g, counterEl, sx, sr, '');
  for (const id of ['counter-label', 'counter-num', 'counter-note']) drawOverlay(g, document.getElementById(id), sx, sr);
  for (const el of [card.el, ...card.el.querySelectorAll('*')]) drawOverlay(g, el, sx, sr, el.children.length ? '' : undefined);
  const dv = dishVideo.el;
  drawOverlay(g, dv, sx, sr, '');
  drawOverlay(g, dv.querySelector('.dv-inner'), sx, sr, '');
  drawOverlay(g, dv.querySelector('.dv-label'), sx, sr);
  const scr = dv.querySelector('.dv-screen');
  drawOverlay(g, scr, sx, sr, '');
  const dvs = getComputedStyle(dv);
  let dvOp = 1;
  for (let e = dv; e && e !== stage.parentElement; e = e.parentElement) dvOp *= parseFloat(getComputedStyle(e).opacity);
  if (dvs.visibility !== 'hidden' && dvs.display !== 'none' && dvOp >= 0.05) {
    const r = scr.getBoundingClientRect();
    const x = (r.left - sr.left) * sx, y = (r.top - sr.top) * sx, w = r.width * sx, h = r.height * sx;
    g.save();
    g.globalAlpha = dvOp;
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, (parseFloat(getComputedStyle(scr).borderTopLeftRadius) || 0) * sx); else g.rect(x, y, w, h);
    g.clip();
    dishVideo.drawTo(g, x, y, w, h);
    g.restore();
  }
  drawOverlay(g, dv.querySelector('.dv-play'), sx, sr);
  for (const b of document.querySelectorAll('#choices button')) drawOverlay(g, b, sx, sr);
  drawOverlay(g, document.getElementById('dialog'), sx, sr, '');
  drawOverlay(g, document.getElementById('dialog-name'), sx, sr);
  drawOverlay(g, document.getElementById('dialog-text'), sx, sr);
  drawOverlay(g, document.getElementById('dialog-log-btn'), sx, sr);
  for (const el of document.querySelectorAll('#dialog-log .log-name, #dialog-log .log-text, #dialog-log .log-empty')) drawOverlay(g, el, sx, sr);
  if (!startEl.classList.contains('gone')) {
    drawOverlay(g, startEl, sx, sr, '');
    drawOverlay(g, startEl.querySelector('.start-kicker'), sx, sr);
    drawOverlay(g, startBtn, sx, sr);
  }
  const url = c2.toDataURL('image/png');
  try {
    const r = await fetch(`/__save?name=${encodeURIComponent(name)}.png`, { method: 'POST', body: url });
    return r.status;
  } catch (e) {
    console.warn('그림 저장 실패', e);
    return 0;
  }
}
function stats(arr) {
  if (!arr.length) return { avg: 0, p95: 0, max: 0 };
  const s = [...arr].sort((a, b) => a - b);
  const avg = s.reduce((a, b) => a + b, 0) / s.length;
  return { avg: +avg.toFixed(2), p95: +s[Math.floor(s.length * 0.95)].toFixed(2), max: +s[s.length - 1].toFixed(2) };
}
const DEV_ON = !!(AUTO || SHOTS || DISH_TEST || params.has('pump') || params.has('dev'));
const dev = {
  finished: false,
  shot,
  get light() { return lights; },
  get placeLights() { return placeL; },
  setLight,
  saveShot: (name = 'shot') => shot(name.replace(/\.png$/, '')),
  perf() {
    const f = stats(perf.frames);
    return {
      frameMs: f,
      fps: f.avg ? +(1000 / f.avg).toFixed(1) : 0,
      cpuMs: stats(perf.cpu),
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      programs: renderer.info.programs ? renderer.info.programs.length : 0,
      painting,
      pixelRatio: renderer.getPixelRatio(),
      drawingBuffer: renderer.getDrawingBufferSize(new THREE.Vector2()).toArray(),
      assetTriangles: assets ? assets.triangles : 0,
    };
  },
  state() {
    return {
      gameTime: +gameTime.toFixed(2),
      painting,
      paintTime: paint.time,
      place: PLACE.key,
      drink: drinkKey,
      style: currentStyle,
      look: currentLook,
      hud: hudCount,
      codex: codex ? codex.group.position.toArray().map((v) => +v.toFixed(3)) : null,
      cam: camera.position.toArray().map((v) => +v.toFixed(3)),
      finished: dev.finished,
    };
  },
  bench(n = 60, withPaint = false) {
    const gl = renderer.getContext();
    const px = new Uint8Array(4);
    const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const was = painting, look0 = assets.look, u = paint.mat.uniforms;
    const keep = [u.uTime.value, u.uFill.value];
    if (withPaint && place) { painting = true; u.uTime.value = 1.2; u.uFill.value = 0; }
    renderFrame(); sync();
    const t0 = performance.now();
    for (let i = 0; i < n; i++) { renderFrame(); sync(); }
    const ms = (performance.now() - t0) / n;
    const out = { msPerFrame: +ms.toFixed(2), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, painting };
    painting = was;
    [u.uTime.value, u.uFill.value] = keep;
    assets.setLook(look0);
    return out;
  },
  quick(drink = 'coffee', style = PAINT_STYLE) {
    drinkKey = DRINKS[drink] ? drink : 'coffee';
    const D = DRINKS[drinkKey];
    setupPlace();
    place.placeAll();
    world.counter.visible = false;
    world.shadowCatcher.visible = false;
    world.setExtras(false);
    codex.group.visible = true;
    codex.group.position.copy(codex.HOME);
    codex.goHome(0.01);
    if (guestCup) { drinkFx.detach(guestCup); if (guestCup.parent) guestCup.parent.remove(guestCup); guestCup = null; }
    const cup = makeCup(D.mug);
    cup.position.copy(DRINK_SPOT);
    cup.rotation.y = 0.2;
    cup.scale.setScalar(D.size);
    scene.add(cup);
    guestCup = cup;
    currentLook = 'color';
    currentStyle = style;
    styles.prepare(scene, camera, style, paint.useTarget(styles.isPixel(style), styles.levels));
    lightA = lightB = placeLight(style, 'final');
    lightK = 1;
    lightTween = null;
    clawd.setMug(D.mug);
    clawd.setTools(false);
    clawd.setHat(true);
    codex.setHat(true);
    codex.setGlow(false);
    codex.setBrush(false);
    dialog.setSkin(PLACE.skin);
    screenFilter.set(style, 0);
    camMove.to = VIEWS.SEAT;
    camMove.k = 1;
    startEl.classList.add('gone');
    hud.classList.add('gone');
    dialog.hide();
    music.play(JAZZ);
    return this.state();
  },
  course(key = null) { return course(key); },
  dish(key = 'trampoline') { const D = dishByKey(key); return D ? presentDish(D) : null; },
  tour(...keys) { sfx.loadSamples(); if (keys.length) { clawd.setTools(false); codex.moveTo(CODEX_COURSE, 0.5); moveCamera(TOUR_VIEW, 0.5); } return keys.length ? gamesTour(GAMES.filter((g) => keys.includes(g.key))) : aboutScene(); },
  get homage() { return homage; },
  get player() { return player; },
  get lab() { return lab; },
  receipt() { return receiptScene(); },
  receiptData,
  get trailer() { return trailer; },
  get printer() { return printer; },
  get music() { return music; },
  get sfx() { return sfx; },
  get service() { return service; },
  get cloche() { return service; },
  get card() { return card; },
  get video() { return dishVideo; },
  get fx() { return revealFx; },
  async revealTest(big = false, key = 'trampoline') {
    const D = dishByKey(key) || COURSE[0];
    clawd.setTools(false);
    if (!service.root.visible) { service.setIcon(D.key, icons[D.key]); await service.serve(); } else { lightsBack(0.01); await service.cover(); service.setIcon(D.key, icons[D.key]); }
    await wait(0.3);
    await revealDish(D, { big });
    return 'done';
  },
  when(name, after = 0) {
    return new Promise((r) => devWaiters.push({ name, r })).then(() => this.pauseAt(after));
  },
  pauseAt(sec = 0) { return new Promise((r) => { const at = gameTime + sec; timers.push({ test: () => gameTime >= at, r: () => { devPaused = true; r(gameTime); } }); }); },
  resume() { devPaused = false; },
  lightsBack,
  revealAt: () => revealAt(),
  autoDialog(on = true) { dialog.auto = on ? 'auto' : null; },
  pump(on = true) {
    clearInterval(this._pump);
    let last = performance.now();
    this._pump = on ? setInterval(() => {
      const now = performance.now();
      for (const a of document.getAnimations()) {
        if (a.playState === 'finished') continue;
        if (a.playState !== 'paused') a.pause();
        const t = (a.currentTime || 0) + (now - last);
        const end = a.effect ? a.effect.getComputedTiming().endTime : Infinity;
        if (t >= end) a.finish(); else a.currentTime = t;
      }
      last = now;
      frame(now);
      homage.step(now);
    }, 1000 / 60) : null;
  },
  look(pos, at, fx = 0, fy = 0) { camMove.to = frameAt(V(...pos), V(...at), fx, fy); camMove.k = 1; camMove.resolve = null; return camMove.to; },
  view(name) { camMove.to = name === 'PLATE' ? plateView() : name === 'MENU' ? menuView() : VIEWS[name]; camMove.k = 1; camMove.resolve = null; return camMove.to; },
  PLATE_VIEW,
  CODEX_COURSE,
  get guestCup() { return guestCup; },
  get renderer() { return renderer; },
  get scene() { return scene; },
  get camera() { return camera; },
  get assets() { return assets; },
  get styles() { return styles; },
  get clawd() { return clawd; },
  get codex() { return codex; },
};
if (DEV_ON) window.__dev = dev;
if (params.get('pump') === '1') dev.pump(true);
