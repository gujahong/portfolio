import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { loadAssets } from 'app/assets.js';
import { buildWorld } from 'app/world.js';
import { createClawd, createCodex, takeProp } from 'app/characters.js';
import { createStyles, styleLight, createScreenFilter, STYLE_KEYS, DEFAULT_STYLE } from 'app/style.js';
import { createDrinkFx } from 'app/drinkfx.js';
import { PaintCompositor, STROKES, FILL_START } from 'app/paint.js';
import { Sfx } from 'app/audio.js';
import { Dialog } from 'app/dialog.js';
import { PLACE, DRINKS, ENGINE_LIGHT, COUNTER_TOP, clayLightFor, createLightRig, createPlace, DROP_GAP, placeLights, SET_LIGHTS } from 'app/places.js';
import { createMenuBoard } from 'app/board.js';
import { createSettings } from 'app/settings.js';
import { createMusic } from 'app/music.js';
import { loadImages } from 'app/dish.js';
import { createPrinter } from 'app/receipt.js';
import { createCloche, LIFT } from 'app/course.js';
import { createRevealFx } from 'app/revealfx.js';
import { createCard } from 'app/card.js';
import { createDishVideo, mediaUrl } from 'app/dishvideo.js';
import { createHomage } from 'app/homage.js';
import { createPlayer } from 'app/player.js';
import { createLab } from 'app/lab.js';
import { OPENING, ABOUT, GAMES, COURSE_UI, COURSE, DESSERT, CLOSING, RECEIPT, ENDING } from 'app/script.js';
const OWNER = '구자홍';
const fill = (s) => s.replaceAll('{OWNER}', OWNER);
const params = new URLSearchParams(location.search);
const AUTO = params.get('auto');
const FAST = params.get('fast') === '1';
const SHOTS = params.get('shots') === '1';
const STYLE_PARAM = STYLE_KEYS.includes(params.get('style')) ? params.get('style') : null;
const DISH_TEST = ['trampoline','herosquad','heroarmy'].includes(params.get('dish'))?'roblox':params.get('dish');
const SPEED = FAST ? 3 : 1;
const PAINT_STYLE = STYLE_PARAM || PLACE.style || DEFAULT_STYLE;
const lerp = (a, b, k) => a + (b - a) * k;
const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const smooth = (k) => k * k * (3 - 2 * k);
const realSleep = (ms) => new Promise((r) => setTimeout(r, ms / SPEED));
const stage = document.getElementById('stage');
const canvas = document.getElementById('view');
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
let widePlate=false;
const plateView = () => widePlate
  ? frameAt(V(.275,1.533,1.62),V(.275,1.17,.32),.044,.033)
  : frameAt(V(...PLATE_VIEW.pos), V(...PLATE_VIEW.at), PLATE_VIEW.fx, PLATE_VIEW.fy);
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
  speed: SPEED * 1.18,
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
homage = createHomage(stage, { sfx, dialog, fill, reduceMotion, grabFrame, pauseRendering: (on) => pauseRendering(on), three: () => ({ renderer, assets, envTex, resize }) });
const player = createPlayer(stage, { sfx, music, dialog, text: ABOUT.player });
const lab = createLab(stage, { sfx });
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
    if(finaleFrame?.shade)finaleFrame.shade();
    if (flickerT > 0) {
      const f = Math.random() < 0.35 ? 0.15 : 1.1;
      for (const lp of lights.lamps) lp.intensity = Math.max(lp.intensity, 0.3) * f;
    }
    if(finaleFrame?.lens)finaleFrame.lens();
    else styles.render(scene, camera, currentLook, currentStyle, null);
  }
}
let renderPaused = false;
function pauseRendering(on) {
  renderPaused = on;
  lastTime = performance.now();
}
function frame(now = performance.now()) {
  if (renderPaused || document.getElementById('notes').open) { lastTime = now; return; }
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
    if(finaleFrame)finaleFrame.update(t,sdt);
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
  service.preload([...COURSE, DESSERT,...COURSE.flatMap(c=>c.cases||[])].map((d) => [d.key, icons[d.key]]));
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
  await moveCamera(VIEWS.BUILD, r ? .55 : .82);
  const order = assets.dropOrder;
  let landedCount = 0;
  const onLand = (it) => {
    landedCount += 1;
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
    if (i%3===0) await wait(DROP_GAP[it.kind] * .44);
  }
  await waitUntil(() => !place.busy);
  codex.lookAt(null);
  world.setExtras(false);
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
    homage.hurry();
    hurry = setInterval(() => dialog.advance(), 40);
  };
  for (let i = 0; i < list.length && !skipped; i++) {
    const G = list[i];
    player.prepare(G);
    homage.prepare(G);
    dialog.line(G.lead.who, fill(G.lead.text));
    if ((await player.ask(G)) === 'skip') { skipped = true; break; }
    tourSkip.hidden = false;
    await homage.enter(G);
    player.prepare(list[i + 1]);
    homage.prepare(list[i + 1]);
    for (const L of G.lines) {
      if (skipped) break;
      homage.speak(L.who, L);
      const act = homage.cue(L.cue, L);
      if (L.wait && act) { dialog.hide(); await act; if (skipped) break; }
      await homage.say(L);
      if (L.play && !skipped) {
        const end = L.play[await homage.play(L)];
        if (end && !skipped) { homage.speak(end.who, end); await homage.say(end); }
      }
    }
    clearInterval(hurry);
    tourSkip.hidden = true;
    player.remove();
    await homage.leave();
    if (!skipped && i+1<list.length) music.play(JAZZ).then(() => music.duck(1, 1.2));
  }
  clearInterval(hurry);
  homage.drop();
  player.clear();
  dialog.hide();
  music.play(JAZZ).then(() => music.duck(1, 1.2));
  return !skipped;
}
const TOUR_VIEW = { pos: V(0.22, 1.33, 1.15), look: V(0.24, 1.12, -0.5) };
async function aboutScene() {
  const r = reduceMotion();
  clawd.setTools(false);
  codex.moveTo(CODEX_COURSE, r ? 0.6 : 1.0);
  moveCamera(TOUR_VIEW, r ? 0.9 : 1.4);
  for (const L of ABOUT.lines) await dialog.say(L.who, fill(L.text));
  const completed = await gamesTour();
  moveCamera(VIEWS.SEAT, r ? 0.9 : 1.4);
  if (completed) for (const L of ABOUT.after) await dialog.say(L.who, fill(L.text));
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
async function spinToDish(item) {
  const disc=service.icon,base=disc.position.clone(),start=disc.rotation.clone(),size=disc.scale.clone();
  const r=reduceMotion();
  let swapped=false;
  if(!r)sfx.swish(.44,-.14);
  stage.dataset.swap=item.key;
  await tween(r?.12:.62,k=>{
    const up=Math.sin(Math.PI*k);
    if(!r){
      disc.rotation.y=start.y+2*Math.PI*smooth(k);
      disc.rotation.z=start.z-.115*Math.sin(k*2*Math.PI);
      disc.position.y=base.y+.038*up;
      disc.scale.copy(size).multiplyScalar(1+.125*up);
    }
    if(k>=.5&&!swapped){
      swapped=true;
      service.setIcon(item.key,icons[item.key]);
      disc.visible=true;
    }
  });
  disc.rotation.copy(start);disc.position.copy(base);disc.scale.copy(size);
  delete stage.dataset.swap;
  sfx.clink(-.15,.6);
}
function showDishCard(D){
  card.show(D, { labels: COURSE_UI.labels, fill, marker: courseMarker(D), link: D.link || null, speed: SPEED });
}
function showCaseMedia(item,label){
  const panel=dishVideo.el,screen=panel.querySelector('.dv-screen');
  const still=!item.video;
  panel.dataset.work=item.key;
  panel.querySelector('.dv-label').textContent=label;
  panel.classList.toggle('still',still);
  screen.disabled=still;
  screen.style.backgroundImage=still?'url("'+mediaUrl(item.still||item.icon)+'")':'';
  if(still){
    panel.querySelector('video').pause();
    panel.classList.add('on');
  }else dishVideo.show(item,{speed:SPEED});
}
async function presentDish(D, { covered = false, big = false, spin = false } = {}) {
  const r = reduceMotion();
  dishVideo.prepare(D);
  const cleared = !covered && !spin && atPlate ? service.clear() : null;
  for (const L of D.intro) await say(L);
  dialog.hide();
  if (spin) {
    await spinToDish(D);
    setLight(placeL.reveal('settle',revealAt()),.4);
  } else if (!covered) {
    await cleared;
    const iconKey = D.servings?.[0].key ?? D.key;
    service.setIcon(iconKey, icons[iconKey]);
    const wide=['threadbare','blackhole'].includes(D.key);
    const keepCamera=atPlate && widePlate===wide;
    widePlate=wide;
    const cam = keepCamera ? null : moveCamera(plateView(), r ? 0.8 : 1.3);
    atPlate = true;
    await service.serve();
    if (cam) await cam;
    await snap(`dish_${D.key}_plate`);
  }
  if(!spin){
    await wait(0.3);
    await revealDish(D, { big:big || D.key==='blackhole' });
  }
  await snap(`dish_${D.key}_open`);
  showDishCard(D.servings?.[0] ?? D);
  const panel=dishVideo.el, caption=panel.querySelector('.dv-label');
  const dv=panel.querySelector('video');
  const isRobloxCase=dishByKey('roblox').cases.some(c=>c.key===D.key);
  if(D.still){
    showCaseMedia(D,'더빙 프로그램 · 녹음 화면');
  }else if(isRobloxCase || D.cases){
    const item=D.servings?.[0] ?? D;
    showCaseMedia(item,D.cases?item.name:(item.video?'실제 플레이':'게임 대표 이미지'));
  }else{
    dishVideo.show(D,{speed:SPEED});
    panel.dataset.work=D.key;
    panel.classList.remove('still');
    const screen=panel.querySelector('.dv-screen');
    screen.disabled=false;
    screen.style.backgroundImage='';
  }
  if(caption && !isRobloxCase && !D.cases && !D.still){
    caption.textContent=D.key==='blackhole'?'콘셉트 트레일러':'실제 플레이';
    if(['threadbare','blackhole'].includes(D.key)){
      const expand=document.createElement('button');
      expand.type='button';expand.textContent='크게 보기 ↗';
      expand.onclick=()=>openDishNote(D.key,true);
      caption.append(expand);
      if(D.key==='blackhole'&&!r)dv.currentTime=5.53;
    }
  }
  menuDone(D.key);
  await wait(0.5);
  await snap(`dish_${D.key}_card0`);
  if(D.servings){
    for(const [i,item] of D.servings.entries()){
      if(i){
        card.hide();
        dishVideo.hide();
        dialog.hide();
        await spinToDish(item);
        showDishCard(item);
        showCaseMedia(item,item.name);
      }
      card.reveal('what');
      card.reveal('strength');
      for(const line of D.talk[i]) await say(line);
    }
    dialog.hide();
    card.hide();
    dishVideo.hide();
    lightsBack();
    return null;
  }
  const talk = D.talk.slice();
  const last = talk.pop();
  for (const L of talk) {
    if(L.shot && !r && !dv.paused){
      const [start,end]=L.shot;
      if(dv.currentTime<start || dv.currentTime>end)dv.currentTime=start;
    }
    await say(L);
  }
  if(last.shot&&!r&&!dv.paused)dv.currentTime=last.shot[0];
  return last;
}
async function openDishNote(key,play){
  if(journal.open)return;
  selectedNote=key;
  const closed=new Promise(resolve=>journal.addEventListener('close',resolve,{once:true}));
  openNotes(play);
  if(play)entry.querySelector('video')?.play().catch(()=>{});
  await closed;
}
async function nextButtons(D, last, nextLabel) {
  const opts = [{ key: 'next', label: nextLabel }];
  const detail={threadbare:'플레이 영상',blackhole:'예고편 보기'}[D.key]
  if(detail)opts.unshift({key:'show',label:detail})
  if (SHOTS) waitUntil(() => document.querySelectorAll('#choices button').length === opts.length).then(() => card.rollDone).then(() => wait(0.6)).then(() => snap(`dish_${D.key}_buttons`));
  let extra=false
  for(;;){
    const k=await dialog.choose(last.who,fill(extra?'계속 보실까요?':last.text),opts,{auto:'next',autoDelay:SHOTS?5400:undefined,onTyped:()=>{cueSlots(last);card.revealAll()}})
    if(k!=='show')break
    extra=true
    await openDishNote(D.key,true)
  }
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
  await nextButtons(DESSERT,await presentDish(DESSERT),'계산대로');
  card.revealAll();
  dialog.hide();
  card.hide();
  dishVideo.hide();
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
  const startGame = caseList.findIndex(item=>item.key===startKey);
  if (startGame>=0) startKey='roblox';
  if (startKey) {
    const prev = COURSE.find((c) => c.then === startKey);
    if (startKey === DESSERT.key) i = COURSE.length;
    else if (prev) { i = COURSE_KEYS.indexOf(startKey); menuReveal(startKey); }
    else i = Math.max(0, COURSE_KEYS.indexOf(startKey));
  }
  clawd.setTools(false);
  codex.moveTo(CODEX_COURSE, r ? 0.6 : 1.0);
  if (!atPlate) await moveCamera(VIEWS.SEAT, r ? 0.9 : 1.3);
  for (; i < COURSE.length; i++) {
    let D = COURSE[i];
    if(D.servings && startGame>=0){
      D={...D,servings:D.servings.slice(startGame),talk:D.talk.slice(startGame),
         intro:startGame ? [{who:'clawd',text:'이 게임은 자홍 님이 로블록스에서 만든 작품이에요.'},...D.intro.slice(1)] : D.intro};
    }
    if(D.key==='threadbare'){
      await dollCourse(D);
      continue;
    }
    let last;
    let shown = D;
    last = await presentDish(D);
    if (D.servings) continue;
    if (D.then) await nextButtons(D, last, COURSE_UI.next);
    if (D.then) {
      const N = dishByKey(D.then);
      last = await reopenScene(D, N);
      shown = N;
      i = Math.max(i, COURSE_KEYS.indexOf(D.then));
    }
    const isLast = i >= COURSE.length - 1;
    await nextButtons(shown, last, isLast ? COURSE_UI.toDessert : COURSE_UI.next);
  }
  await lostOrder(DESSERT);
  for(const line of ENDING.afterFilm) await say(line);
  await receiptScene();
  await ending();
}
const PRINTER_SPOT = { x: -0.9, z: 0.26, yaw: 0.22 };
const RECEIPT_FX = { scale: 0.62, alpha: 0.8, back: 0.03, front: 0.02, push: 0.1 };
const RECEIPT_CAM_SIDE = 0.2;
const RECEIPT_READ = 0.4;
const RECEIPT_SPOT_FROM = 0.95;
function receiptData() {
  const items = [...COURSE, DESSERT].filter((c) => c.card.people).map((c) => {
    const p = c.card.people;
    const R = c.receipt || null;
    const rText = R ? R.text || null : null;
    const text = rText ? fill(rText) : (p.count == null ? fill(p.text || '') : null);
    return { key: c.key, name: c.name, eaten: true, count: p.count ?? null, unit: p.unit, noTotal: !!p.noTotal, text, parts: [] };
  });
  // Only the printed tally includes the fourth game. Leave the three case studies unchanged.
  const roblox = items.find((item) => item.key === 'roblox');
  if (roblox) {
    roblox.name = RECEIPT.roblox.name;
    roblox.count += RECEIPT.roblox.onebite;
  }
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
  await Promise.all([moveCamera(receiptView(), r ? 1.0 : 1.5), dialog.line('claude', RECEIPT.lines.start)]);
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
  setLight(placeL.reveal('settle', { ...atTotal(), plateK: RECEIPT_READ }), REVEAL_T.settleBig);
  codex.setFace('^_^');
  await printer.printTo('end');
  await snap('receipt_done');
  await dialog.say('codex', RECEIPT.lines.totalCount.replace('{TOTAL}', data.total.toLocaleString('ko-KR')));
  clawd.lookAt(null);
}
function menuView() {
  const face = menuBoard.node;
  face.getWorldPosition(tmpW);
  const side = Math.sign(tmpW.x) || 1;
  const target = V(tmpW.x, tmpW.y + 0.04, tmpW.z);
  return frameAt(V(side * 0.7, 1.5, -0.8), target, -0.12, 0.08);
}
async function ending() {
  dialog.hide();
  lightsBack(.8);
  codex.lookAt(null);
  codex.setFace('^_^');
  await moveCamera(VIEWS.SEAT, reduceMotion() ? .25 : 1.25);
  for(const line of ENDING.farewell) await say(line);
  if(!reduceMotion())clawd.hop();
  if(AUTO) dialog.auto=null;
  for(;;){
    const pending=dialog.choose(ENDING.host, ENDING.thanks, ENDING.againButton);
    if(AUTO){
      await waitUntil(()=>document.querySelector('#choices button'));
      await snap('ending');
      dev.finished=true;
    }
    const action=await pending;
    if(action==='home'){fromReceipt(action);return}
    selectedNote='threadbare';
    const closed=new Promise(resolve=>journal.addEventListener('close',resolve,{once:true}));
    chooseCourse=fromReceipt;
    openNotes();
    await closed;
    chooseCourse=null;
  }
}
async function intro() {
  if (!AUTO) await new Promise(resolve=>{
    chooseCourse=part=>{courseChoice=part;chooseCourse=null;resolve()}
    startBtn.onclick=()=>chooseCourse?.('')
    resumeFromReceipt()
    if(journal.open)showNote(selectedNote)
  })
  if(courseChoice){sfx.unlock();return}
  sfx.unlock();
  startEl.classList.add('gone');
  await moveCamera(VIEWS.SEAT, 1.05);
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
  if(courseChoice){
    dev.quick('coffee', PAINT_STYLE)
    await course(courseChoice)
    return
  }
  await snap('engine_start');
  clawd.hop();
  drinkKey = await dialog.choose('claude', OPENING.ask, OPENING.drinks);
  dialog.hide();
  await serveDrink(drinkKey);
  wait(0.9).then(() => snap('serve'));
  await dialog.say('clawd', OPENING.call);
  dialog.hide();
  sfx.whoosh();
  codex.group.visible = true;
  clawd.lookAt(V(1.4, 1.6, -0.6));
  const flying = codex.flyIn();
  await wait(0.35);
  clawd.lookAt(null);
  await flying;
  clawd.hop();
  codex.setFace('^_^');
  await wait(0.7);
  codex.setFace('>_');
  await buildPlace();
  await paintPlace(PAINT_STYLE);
  await wait(0.3);
  await lampScene(PAINT_STYLE);
  music.play(JAZZ);
  clawd.lookAround();
  await snap('painted');
  await aboutScene();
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
  const dishes = [...COURSE, DESSERT,...COURSE.flatMap(c=>c.cases||[])];
  const fontsP = loadFonts();
  const iconP = loadImages(dishes.map((d) => d.icon));
  try {
    assets = await loadAssets(renderer, (p) => { startBtn.parentElement.style.setProperty('--loaded', Math.round(p*100)+'%'); });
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
  startBtn.textContent = '코스 시작';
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
    for (const el of startEl.querySelectorAll('.start-inner > *')) drawOverlay(g, el, sx, sr);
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
    dialog.hide();
    music.play(JAZZ);
    return this.state();
  },
  course(key = null) { return course(key); },
  dish(key = 'roblox') { const D = dishByKey(key); return D ? presentDish(D) : null; },
  tour(...keys) { sfx.loadSamples(); if (keys.length) { clawd.setTools(false); codex.moveTo(CODEX_COURSE, 0.5); moveCamera(TOUR_VIEW, 0.5); } return keys.length ? gamesTour(GAMES.filter((g) => keys.includes(g.key))) : aboutScene(); },
  async play(key) {
    const G = GAMES.find((g) => g.key === key);
    this.played = null;
    sfx.loadSamples(); homage.prepare(G); await homage.enter(G);
    for (const L of G.lines) {
      homage.speak(L.who, L); await homage.cue(L.cue, L);
      if (L.play) { this.played = await homage.play(L); break; }
    }
    return this.played;
  },
  get homage() { return homage; },
  get player() { return player; },
  get lab() { return lab; },
  receipt() { return receiptScene(); },
  receiptData,
  get printer() { return printer; },
  get music() { return music; },
  get sfx() { return sfx; },
  get service() { return service; },
  get cloche() { return service; },
  get card() { return card; },
  get video() { return dishVideo; },
  get fx() { return revealFx; },
  async revealTest(big = false, key = 'roblox') {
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

// Synthetic foley for the table sequence. Cue offsets and envelopes follow
// the audio clock, so a slow frame cannot bunch up the printer or radio pulses.
function createTableFoley() {
  let active = null, foot = 0, light = 0;
  const noiseByContext = new WeakMap();
  const rnd = (lo, hi) => lo + Math.random() * (hi - lo);
  function white(ctx) {
    if (sfx.noise && sfx.noise.duration > 0) return sfx.noise;
    if (!noiseByContext.has(ctx)) {
      const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 1.83), ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = rnd(-1, 1);
      noiseByContext.set(ctx, b);
    }
    return noiseByContext.get(ctx);
  }
  function bus(ctx) {
    const limit = ctx.createDynamicsCompressor(), gain = ctx.createGain();
    limit.threshold.value = -16;
    limit.knee.value = 9;
    limit.ratio.value = 9;
    limit.attack.value = .003;
    limit.release.value = .12;
    gain.gain.value = .82;
    limit.connect(gain).connect(sfx.out || ctx.destination);
    return { ctx, limit, gain, voices: new Set() };
  }
  function close(b) {
    b.limit.disconnect();
    b.gain.disconnect();
    if (active === b) active = null;
  }
  function stop() {
    const b = active;
    active = null;
    foot = light = 0;
    if (!b) return;
    const t = b.ctx.currentTime;
    b.gain.gain.cancelScheduledValues(t);
    b.gain.gain.setValueAtTime(b.gain.gain.value, t);
    b.gain.gain.linearRampToValueAtTime(0, t + .055);
    for (const v of b.voices) {
      // A later stop must never extend a short, already scheduled sound.
      if (v.end > t + .06) v.src.stop(t + .06);
    }
    if (!b.voices.size || b.ctx.state === 'closed') close(b);
  }
  function play(cue) {
    const ctx = sfx.ctx;
    if (!ctx || ctx.state === 'closed' || !settings.music) { stop(); return; }
    if (active && active.ctx !== ctx) stop();
    const b = active || (active = bus(ctx));
    if (b.voices.size > 60) return;
    const t0 = ctx.currentTime + .007;
    // Each curve is a scalar or a series of equally spaced values.
    function curve(param, values, at, length, log = false) {
      const pts = Array.isArray(values) ? values : [values];
      param.setValueAtTime(pts[0], at);
      for (let i = 1; i < pts.length; i++) {
        const t = at + length * i / (pts.length - 1);
        if (log) param.exponentialRampToValueAtTime(pts[i], t);
        else param.linearRampToValueAtTime(pts[i], t);
      }
    }
    function layer(type, offset, len, pitch, peak, pan, attack, release, q, pattern) {
      const at = t0 + offset, end = at + len, noisy = type === 'noise';
      const src = noisy ? ctx.createBufferSource() : ctx.createOscillator();
      const env = ctx.createGain(), spatial = ctx.createStereoPanner();
      const voice = { src, end };
      let node = src;
      if (noisy) {
        src.buffer = white(ctx);
        src.loop = true;
        const band = ctx.createBiquadFilter();
        band.type = 'bandpass';
        curve(band.frequency, pitch, at, len, true);
        band.Q.value = q;
        node = src.connect(band);
      } else {
        src.type = type;
        curve(src.frequency, pitch, at, len, true);
      }
      if (pattern) {
        const gate = ctx.createGain();
        curve(gate.gain, pattern, at, len);
        node = node.connect(gate);
      }
      curve(spatial.pan, pan, at, len);
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(peak, at + attack);
      env.gain.setValueAtTime(peak, end - release);
      env.gain.exponentialRampToValueAtTime(.00005, end);
      node.connect(env).connect(spatial).connect(b.limit);
      b.voices.add(voice);
      src.onended = () => {
        src.disconnect(); env.disconnect(); spatial.disconnect();
        b.voices.delete(voice);
        if (!b.voices.size) close(b);
      };
      if (noisy) src.start(at, Math.random() * src.buffer.duration);
      else src.start(at);
      src.stop(end);
    }
    const note = (at, len, hz, vol, pan = 0, type = 'sine', a = .002, r = len - a, shape) =>
      layer(type, at, len, hz, vol, pan, a, Math.min(r, len - a), 0, shape);
    const air = (at, len, hz, vol, pan = 0, q = 1, a = .002, r = len - a, shape) =>
      layer('noise', at, len, hz, vol, pan, a, Math.min(r, len - a), q, shape);
    // Free ringing ceramic partials, with a short metallic contact.
    function ring(at, f, vol, side, tail = .25) {
      air(at, .035, 4300, vol * 2, side);
      note(at, tail, f, vol, side);
      note(at, tail * .64, f * 1.509, vol * .55, side);
      note(at, tail * .37, f * 2.724, vol * .31, side);
    }
    switch (cue) {
      case 'rattle':
        ring(0, 932, .087, -.17, .18);
        ring(.069, 1410, .063, .04, .13);
        ring(.163, 919, .096, .13, .28);
        note(.157, .14, [246, 162], .075, .1, 'triangle');
        break;
      case 'pop':
        air(0, .19, [620, 4200], .3, [-.18, .21], .65, .012, .15);
        note(0, .136, [175, 360, 875, 990], .19, -.1, 'triangle', .007, .065);
        ring(.072, 1480, .085, .15, .32);
        note(.112, .23, [1450, 1976], .044, .24);
        break;
      case 'step': {
        const s = ++foot % 2 ? -.19 : .19, f = (s < 0 ? 368 : 425) * rnd(.96, 1.04);
        note(0, .103, [f * 1.33, f * .68, f * .76], .143, s, 'triangle');
        note(.007, .066, f * 2.12, .046, s);
        air(0, .042, 1550, .18, s);
        break;
      }
      case 'zip':
        air(0, .35, [470, 1400, 6200, 1750], .26, [-.73, .69], .94, .075, .095);
        note(.04, .26, [650, 1750, 2430, 940], .037, [-.66, .64], 'sine', .063, .094);
        for (let i = 0; i < 3; i++) note(.254 + i * .051, .081, [885 + i * 225, 403], .06, .48 - i * .14, 'triangle');
        break;
      case 'fall':
        note(0, .255, [770, 705, 355, 132], .126, [.32, .1], 'triangle', .025, .053);
        note(.217, .26, [175, 73, 53], .24, .08);
        air(.218, .18, [1400, 320], .34, .12, .6);
        ring(.245, 802, .079, .2, .24);
        ring(.372, 998, .042, .3, .15);
        break;
      case 'catch':
        // A spool taps the lens housing, then the loose thread rings taut.
        air(0, .048, [4400, 1120], .28, .24, .72);
        note(.003, .102, [512, 163, 138], .18, .22, 'triangle');
        ring(.021, 1659, .061, .25, .193);
        note(.113, .184, [344, 715, 569], .047, .14, 'sine', .027, .12);
        break;
      case 'shut':
        air(0, .072, [1050, 390, 180], .43, 0, .77);
        note(0, .14, [158, 71, 46], .31, 0, 'sine', .004, .084);
        air(.039, .044, [4900, 1480], .27, -.07, .9);
        note(.041, .068, [647, 294], .097, -.07, 'triangle');
        break;
      case 'yank':
        air(0, .765, [260, 525, 1100, 4800, 420], .45, [-.55, .35, .02], .56, .53, .12);
        note(.02, .699, [94, 124, 255, 591, 77], .112, 0, 'triangle', .5, .063);
        note(.65, .13, [155, 41], .215);
        break;
      case 'ticket': {
        const gear = Array.from({length: 163}, (_, i) => i % 2 ? .24 : rnd(.69, 1));
        for (const [t, length] of [[0, .76], [.842, .393]]) {
          const teeth = gear.slice(0, Math.round(length * 196));
          air(t, length, [1540, 2450, 1940], .185, -.18, .95, .012, .029, teeth);
          note(t, length, [185, 293, 291, 290, 292, 186], .073, -.15, 'triangle', .02, .047, teeth);
          note(t, length, [824, 952, 955, 930], .025, -.12, 'sine', .024, .05, teeth);
        }
        air(1.246, .151, [4900, 770], .33, [-.2, .1], .62);
        note(1.255, .13, [491, 131], .15, -.1, 'triangle');
        break;
      }
      case 'static': {
        const signal = Array.from({length: 112}, (_, i) => (i % 29 < 4 ? .06 : rnd(.27, 1)));
        air(0, 3.5, [1520, 3410, 1250, 2210, 1000], .213, -.07, .91, .075, .28, signal);
        air(.1, 3.28, [445, 807, 410, 905], .167, .23, 2.2, .12, .34, signal.slice().reverse());
        for (const [at, len, hz] of [[.38,.19,711],[.677,.145,710],[1.26,.58,937],[2.17,.21,774],[2.72,.56,589]]) {
          note(at, len, [hz, hz + 5, hz - 3, hz * .91], .045, -.15, 'sine', .018, .053);
          note(at, len, hz + 11, .019, .2, 'sine', .024, .07);
        }
        break;
      }
      case 'off': {
        const s = [-.55, .42, -.24, .07][light++ % 4];
        air(0, .065, [3160, 810], .32, s, .78);
        note(0, .104, [415, 157], .123, s, 'triangle');
        note(.026, .069, 785, .043, s);
        break;
      }
      case 'float': {
        const breath = [0, .35, .44, .6, .48, .75, .96, .75, 1];
        note(0, 4.7, [51, 55, 61, 68, 79], .16, 0, 'sine', .67, .42, breath);
        note(0, 4.7, [103, 111, 124, 139, 159], .087, [-.31,.28], 'triangle', 1.04, .6, breath);
        note(.4, 4.19, [158, 174, 204, 241], .056, [.32,-.3], 'sine', 1.35, .64);
        air(.12, 4.53, [387, 728, 970, 1970], .169, [-.35,.2,.42], 1.4, 1.82, .76, breath);
        air(.22, 1.53, [559, 1270, 780], .18, [-.21,-.5], 2.4, .25, .56, [.4,1,.27,.6,.1,.8,.46]);
        note(.45, 1.61, [708, 744, 711, 888], .034, -.36, 'sine', .31, .64);
        note(2.07, 2.55, [370, 438, 563], .036, [-.34,.45], 'sine', 1.4, .58);
        break;
      }
      case 'tink':
        air(0, .135, [1980, 4070], .139, [.25,.49], 1.34, .031, .079);
        ring(.06, 1910 * rnd(.94, 1.06), .066, .44, .43);
        break;
      case 'void':
        air(0, 1.475, [290, 540, 1120, 2600, 180], .48, [-.55,.6,-.52,.36,0], .62, 1.14, .165);
        note(0, 1.45, [72, 82, 114, 245, 37], .193, 0, 'sine', .9, .115);
        note(.22, 1.17, [151, 262, 611, 111], .065, [.34,-.23,0], 'triangle', .76, .112);
        note(1.334, .265, [143, 56, 35], .238);
        break;
      case 'ding':
        ring(0, 987.77, .129, -.12, 1.24);
        note(.027, 1.3, 991.3, .065, .13);
        ring(.111, 1479.98, .064, .16, .87);
        break;
      default:
        if (!b.voices.size) close(b);
    }
  }
  return { play, stop };
}

// THREADBARE • the thread courier. +Y up, +Z forward. All posing is in local space.
function makeTBDoll() {
  const T=THREE, pi=Math.PI, {sin,cos,sqrt,max,min}=Math
  const V=(...p)=>new T.Vector3(...p)
  function joint(name,parent,x=0,y=0,z=0){
    const o=new T.Group()
    o.name=name; o.position.set(x,y,z); parent?.add(o)
    return o
  }
  const group=joint('Threadbare'), hip=joint('Hips',group,0,.4), body=joint('Coat',hip)
  const neck=joint('Collar',body,0,.206), head=joint('Head',neck,0,.035)
  const wool=0x2d4874, navy=0x142443, red=0xc4203f, wine=0x8e1232, cream=0xffe3ae
  const hem=0xf2bf82, gold=0xe89c42, cocoa=0x5d3024, dark=0x27131a, cyan=0x2bf3df
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const c=canvas.getContext('2d')
  c.fillStyle='#777'; c.fillRect(0,0,256,256); c.lineCap='round'
  let seed=23
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let y=-16;y<=256;y+=16)for(let x=0;x<=256;x+=16){
    for(const side of [-1,1]){
      const v=220+rand()*30
      for(const [offset,width,tint] of [[0,8,106],[0,6.5,v-42],[-.5,4,v],[-1.4,1.1,255]]){
        c.strokeStyle='rgb('+tint+','+tint+','+tint+')'
        c.lineWidth=width;c.beginPath();c.moveTo(x+side*5+offset,y-1)
        c.bezierCurveTo(x+side*7+offset,y+7,x+side*3+offset,y+10,x+side+offset,y+15)
        c.stroke()
      }
    }
  }
  for(let i=0;i<1300;i++){
    let x=rand()*256,y=rand()*256;c.beginPath();c.moveTo(x,y)
    c.lineTo(x+rand()*7-3.5,y+rand()*6);c.lineWidth=.88
    c.strokeStyle=i%2?'#ffffff47':'#47373027'; c.stroke()
  }
  const knit=new T.CanvasTexture(canvas)
  knit.wrapS=knit.wrapT=T.RepeatWrapping; knit.anisotropy=4
  // Greyscale linear weave doubles as micro-relief. Use vertex colours to batch each joint.
  const mats=[
    new T.MeshStandardMaterial({vertexColors:true,map:knit,bumpMap:knit,bumpScale:.0013,roughness:.91}),
    new T.MeshStandardMaterial({vertexColors:true,roughness:.73}),
    new T.MeshStandardMaterial({vertexColors:true,roughness:.27,metalness:.39})
  ]
  const bins=new Map()
  function put(parent,g,col,kind=1,x=0,y=0,z=0,u=1,v=1){
    if(!bins.has(parent))bins.set(parent,[[],[],[]])
    const b=bins.get(parent)[kind],color=new T.Color(col)
    g.translate(x,y,z)
    const a=g.attributes
    if(!b.length)b.push([],[],[],[],[])
    const base=b[0].length/3
    for(let i=0;i<a.position.count;i++){
      b[0].push(a.position.getX(i),a.position.getY(i),a.position.getZ(i))
      b[1].push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i))
      b[2].push(a.uv.getX(i)*u,a.uv.getY(i)*v)
      b[3].push(color.r,color.g,color.b)
    }
    if(g.index) for(const j of g.index.array)b[4].push(j+base)
    else for(let j=0;j<a.position.count;j++)b[4].push(j+base)
    g.dispose()
  }
  function oval(j,m,x,y,z,a,b,d,k=0,rz=0,steps=16){
    const g=new T.SphereGeometry(1,steps,Math.max(6,steps>>1)).scale(a,b,d).rotateZ(rz)
    put(j,g,m,k,x,y,z,max(.5,36*a),max(.35,20*b))
  }
  function band(j,m,y,r,h,k=0,x=0,z=0,base=r){
    put(j,new T.CylinderGeometry(r,base,h,20,1),m,k,x,y,z,36*r,7*h)
  }
  function cord(j,m,r,pts,k=1,detail=6){
    const path=new T.CatmullRomCurve3(pts.map(p=>V(...p)))
    const g=new T.TubeGeometry(path,pts.length>2?Math.max(6,pts.length*2):1,r,detail,false)
    put(j,g,m,k,0,0,0,max(.33,7*path.getLength()),max(.25,r*40))
  }
  function hoop(j,m,x,y,z,r,w,k=2,rx=0){
    put(j,new T.TorusGeometry(r,w,7,28).rotateX(rx),m,k,x,y,z,r*39,w*36)
  }
  function cross(j,x,y,z,r,w,m=cream){
    for(const s of [-1,1])cord(j,m,w,[[x-r,y+s*r,z],[x+r,y-s*r,z]])
  }
  function seam(j,points,axis,r=.00145){
    cord(j,hem,r,points)
    for(let i=1;i<points.length;i++){
      const p=points[i],q=p.slice(),a=p.slice()
      q[axis]-=r*3.1;a[axis]+=r*3.1
      cord(j,cream,r*1.17,[q,a])
    }
  }
  function row(n,f){return Array.from({length:n+1},(_,i)=>f(i/n))}
  // Round stuffed head with two full side seams, sewn button rims and knotted smile.
  const eyes=[]
  oval(head,wool,0,.132,0,.153,.146,.14,0,0,36)
  for(const s of [-1,1]){
    seam(head,row(23,t=>[s*.154*sin(pi*t),.132+.147*cos(pi*t),0]),2,.00245)
    const eye=joint('Button',head,s*.068,.136+s*.006,.124)
    const brow=joint('Stitched brow',head,s*.067,.197,.105)
    brow.rotation.y=s*.43
    cord(brow,cream,.0038,[[-.023,0,0],[0,.005,.003],[.023,0,0]])
    eyes.push({s,eye,brow})
    eye.rotation.y=s*.422;eye.rotation.z=s*.14
    oval(eye,dark,0,0,0,.047,.047,.015,2,0,24)
    hoop(eye,cocoa,0,0,.012,.041,.0054)
    hoop(eye,0xb37447,0,0,.014,.037,.00175)
    for(const x of [-1,1])for(const y of [-1,1]){
      oval(eye,0x100c16,x*.016,y*.016,.014,.007,.007,.003,1,0,10)
    }
    cross(eye,0,0,.019,.016,.0046)
    oval(eye,cream,-.024,.031,.017,.004,.002,.002,1,.5,8)
  }
  const smile=t=>[.084*(t-.5),.075+.059*(t-.5)**2,.132-.006*(t-.5)**2]
  cord(head,cream,.0035,row(10,smile))
  for(let i=0;i<5;i++){
    const [x,y,z]=smile(i/4)
    cord(head,cream,.0024,[[x+.002,y-.007,z-.003],[x-.002,y+.007,z+.003]])
  }
  // Three twisted yarn locks with loose ochre tassels.
  const locks=joint('Tassels',head,0,.267)
  oval(locks,hem,0,.002,0,.047,.012,.044)
  for(let i=0;i<3;i++){
    const l=.122+.029*i,z=.044*(i-1),h=.086-.019*i
    for(let a=0;a<2;a++){
      cord(locks,a?wool:navy,.012,row(21,t=>[
        .019*sin(pi*t)-l*t*t,h*sin(2.76*t)+.008*sin(t*19+a*pi),
        z*(.39+t)+.008*cos(t*19+a*pi)]),0)
    }
    const y=h*sin(2.76)
    oval(locks,hem,-l,y,z*1.39,.012,.022,.023,0,.48)
    for(let q=-2;q<=2;q++)cord(locks,hem,.004,[
      [-l,y,z*1.39],[-l-.022,y-.009+q*.005,z*1.45],[-l-.034,y-.031+q*.008,z*1.5+q*.005]])
  }
  oval(body,wool,0,.088,0,.087,.14,.068,0,0,24)
  for(const s of [-1,1]){
    seam(body,row(9,t=>[s*(.042+.006*t),.175*t,.058*sqrt(1-((t-.5)*1.44)**2)]),0)
  }
  // Knitted scarf rolls and two loose cloth tails.
  for(const s of [-1,1]){
    oval(neck,s===1?red:wine,0,.019*s,0,.131,.035,.125,0,s*.085,26)
  }
  cross(neck,.044,-.011,.12,.014,.0038)
  const tails=[]
  for(let i=0;i<2;i++){
    const j=joint('Scarf end',neck,.048+i*.026,0,-.069)
    tails.push(j)
    const h=.184+.062*i
    oval(j,i?red:wine,0,-h*.48,0,.034,h*.61,.013)
    for(const s of [-1,1]){
      oval(j,i?red:wine,s*.012,-h,0,.013,.042,.008,0,s*.34)
      for(let f=0;f<7;f++){
        const y=-h*(.13+f*.122)
        cord(j,hem,.0012,[[s*.023,y,.007],[s*.023,y-.011,.007]])
      }
    }
    cross(j,0,-h*.79,.012,.013,.0025)
  }
  cord(body,gold,.009,[[.065,.2,.023],[.047,.161,.06],[0,.098,.076],[-.069,.044,.059],[-.104,.04,0],[0,.112,-.077],[.069,.186,-.044]],0,8)
  const reel=joint('Brass bobbin',body,-.081,.046,.064)
  hoop(reel,gold,0,-.003,0,.014,.004)
  band(reel,cyan,-.052,.026,.061,2)
  for(let j=0;j<8;j++)hoop(reel,0x0dabb1,0,-.077+j*.007,0,.025,.002,2,pi/2)
  for(const y of [-.021,-.084])band(reel,gold,y,.033,.009,2)
  const limbs=[]
  let hand
  for(const s of [-1,1]){
    const arm=joint('Sleeve',body,s*.074,.159)
    const elbow=joint('Forearm',arm,0,-.119)
    const thigh=joint('Thigh',hip,s*.057)
    const shin=joint('Calf',thigh,0,-.145)
    const shoe=joint('Boot',shin,0,-.145)
    limbs.push({s,arm,elbow,thigh,shin,shoe})
    for(const j of [arm,elbow,thigh,shin]){
      const r=j===arm||j===elbow?.027:.033
      const l=r===.027?.119:.145
      band(j,wool,-l/2,r,l,0,0,0,r*.93)
      oval(j,wool,0,0,0,r,r,r)
      seam(j,row(6,t=>[0,-t*l,r*(1-t*.07)]),0,.0015)
    }
    if(s===1){
      oval(thigh,hem,0,-.121,.031,.027,.034,.005,0,.24)
      for(const x of [-.021,.021])for(let i=0;i<4;i++){
        cord(thigh,cream,.0015,[[x-.006,-.14+i*.013,.035],[x+.006,-.14+i*.013,.035]])
      }
    }
    for(const [j,y,r] of [[elbow,-.104,.041],[shoe,.032,.047]]){
      band(j,cream,y,r,.038)
      for(let i=0;i<14;i++)oval(j,cream,sin(i*pi/7)*r,y,cos(i*pi/7)*r,.005,.021,.005,0,0,8)
    }
    oval(elbow,navy,0,-.155,0,.041,.049,.028)
    for(let i=-1;i<=1;i++){
      oval(elbow,wool,i*.025,-.192+.006*Math.abs(i),0,.014,.033,.016,0,i*.13)
      oval(elbow,cyan,.02*i,-.157,.027,.006,.006,.006,2,0,10)
    }
    oval(elbow,wool,-s*.035,-.168,.011,.014,.032,.015,0,-s*.49)
    if(s===1)hand=joint('Thread origin',elbow,0,-.223,.003)
    band(shoe,red,-.016,.041,.086,0,0,0,.048)
    oval(shoe,red,0,-.059,.025,.053,.047,.083)
    oval(shoe,navy,0,-.071,.077,.051,.033,.038)
    oval(shoe,hem,0,-.096,.032,.055,.014,.088)
    for(let i=0;i<3;i++)cross(shoe,0,.004-i*.018,.043+i*.007,.016,.0027)
    for(let i=-3;i<=3;i++){
      const x=.014*i, z=.033+.083*sqrt(1-(x/.054)**2)
      cord(shoe,cream,.0016,[[x,-.098,z],[x,-.083,z-.003]])
    }
  }
  for(const [j,lists] of bins)lists.forEach((a,k)=>{
    if(!a.length)return
    const geo=new T.BufferGeometry()
    ;['position','normal','uv','color'].forEach((name,i)=>geo.setAttribute(name,new T.Float32BufferAttribute(a[i],i===2?2:3)))
    geo.setIndex(a[4])
    const m=new T.Mesh(geo,mats[k])
    m.castShadow=true;m.receiveShadow=true;j.add(m)
  })

  // Plant both boots on impact. Hip height, torso follow-through and the
  // running splits all come from the same contact and flight curves.
  function pose(t,{air=0,stride=0,load=0,brace=0,cast=0,tug=0,turn=0,
                   gaze=0,pitch=0,cock=0,whip=0,fling=0,blink=0}={}){
    const breath=sin(4.3*t), twist=.23*stride+.21*turn-.44*whip+.25*cast-.47*tug
    hip.position.set(.014*stride-.022*tug,.385-.098*load-.054*air-.018*brace,.021*load-.052*tug)
    body.rotation.set(.022*breath+.40*load+.16*air-.27*tug-.15*whip,twist,.10*turn+.045*stride-.11*tug)
    body.scale.y=1+.016*breath-.057*load
    head.rotation.set(-body.rotation.x*.76+pitch+.017*breath,-twist*.79+gaze,cock-body.rotation.z*.53+.018*breath)
    for(const {s,eye,brow} of eyes){
      eye.scale.y=1-.87*blink
      brow.rotation.z=s*(.17+.38*cast-.38*whip+.06*breath)
      brow.position.y=.196+.011*whip-.008*cast+.012*(s===1?cock:-cock)
    }
    locks.rotation.set(-.28*air+.37*fling,-turn*.3,.4*fling+.15*turn+.045*sin(7*t))
    reel.rotation.z=-.23+.39*stride+.22*fling+.09*breath
    tails.forEach((j,i)=>j.rotation.set(.34+.65*air+.24*fling+.085*sin(8*t+i),-.36-.47*turn,
      .46+.29*i+.21*fling+.17*turn+.11*sin(t*6+i)))
    for(const {s,arm,elbow,thigh,shin,shoe} of limbs){
      const reach=s===1?cast:0
      const swing=s*stride
      arm.rotation.set(lerp(1.04*swing+.52*load-.32-.4*air+s*.39*whip,-1.72+.76*tug,reach),
                       s*.13*air,s*lerp(.28+.81*air+.46*load+.25*brace+.31*whip,.07+.29*tug,reach))
      elbow.rotation.x=lerp(-.37-.48*air-.42*load-.85*whip,-.05-1.25*tug,reach)
      const lift=air*.065+.058*max(0,swing)
      const dy=hip.position.y-.11-lift
      const dz=.122*swing+s*.072*brace-hip.position.z
      const bend=Math.acos(min(1,Math.hypot(dy,dz)/.29))
      thigh.rotation.x=-Math.atan2(dz,dy)-bend
      shin.rotation.x=2*bend
      shoe.rotation.x=-thigh.rotation.x-shin.rotation.x+.43*air-.49*swing
      shoe.rotation.y=s*(.1+.22*brace)
    }
  }
  pose(0)
  return {group,pose,hand,eye:eyes[1].eye,boots:limbs.map(l=>l.shoe)}
}


// Two feature courses. The camera and performers are the restaurant's own rigs.
var finaleFrame=null
const tableSound=createTableFoley()
const sat=n=>Math.max(0,Math.min(1,n))
const beatAt=(t,a,b)=>smooth(sat((t-a)/(b-a)))
function tableMesh(parent,geo,mat,x=0,y=0,z=0){
  const mesh=new THREE.Mesh(geo,mat)
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
}
function offTable(root){
  root.removeFromParent()
  const disposed=new Set()
  root.traverse(o=>{
    for(const item of [o.geometry,o.material?.map,o.material?.alphaMap,o.material]){
      if(!item||disposed.has(item)||!item.dispose)continue
      disposed.add(item);item.dispose()
    }
  })
}
const house=document.createElement('div')
house.id='screenhouse'
house.innerHTML='<div class="hallbars"></div><div class="iris-cut"></div><div class="film-bed" hidden><video playsinline preload="auto" disablepictureinpicture></video><button class="take-play" type="button" hidden>▶ 재생</button><div class="film-name"><b></b><small></small></div></div><button class="take-skip" type="button" hidden>연출 건너뛰기　›</button>'
stage.append(house)
const houseVideo=house.querySelector('video'),movieArea=house.querySelector('.film-bed'),skipCut=house.querySelector('.take-skip'),iris=house.querySelector('.iris-cut')
const tapPlay=house.querySelector('.take-play')
let currentSkip=null
function setCut(label,act){
  currentSkip=act;skipCut.hidden=!act
  if(act){skipCut.textContent=label+'　›';skipCut.blur()}
}
skipCut.onclick=()=>currentSkip?.()
house.addEventListener('pointerdown',e=>e.stopPropagation())
window.addEventListener('keydown',e=>{
  if(!currentSkip||journal.open||!byID('settings').hidden)return
  if(e.key==='Escape'&&!document.fullscreenElement){e.stopImmediatePropagation();e.preventDefault();currentSkip();return}
  if(!movieArea.hidden){
    if(e.code==='Space'&&e.target===document.body){e.preventDefault();if(houseVideo.paused)tapPlay.click();else houseVideo.pause()}
    e.stopImmediatePropagation()
  }
},true)
function veil(alpha,color='#050508'){
  iris.style.background=color;iris.style.opacity=String(sat(alpha))
}
function pullFocus(on){
  house.classList.toggle('cinematic',on)
  stage.classList.toggle('filming',on)
}
function cueSheet(events){
  let next=0
  return t=>{while(next<events.length&&t>=events[next][0]){
    const [,act]=events[next++]
    if(typeof act==='string')tableSound.play(act)
    else act()
  }}
}
function preloadShow(path){
  if(houseVideo.dataset.media===path)return
  houseVideo.dataset.media=path
  houseVideo.src=mediaUrl(path)
  houseVideo.load()
}
function filmBeat(key){
  const tb=key==='threadbare',cast=key==='cast'
  return {title:key==='blackhole'?'SHIPGRAVE':'THREADBARE',
    path:cast?'show/cast.mp4':tb&&window.__EMBED['show/reel.mp4']?'show/reel.mp4':tb?'assets/videos/web/threadbare.mp4':'assets/videos/web/blackhole.mp4',
    desc:cast?'캐릭터 모델링과 동작 연구':tb?'시계탑 마을  /  1인칭 액션  /  개발 중':'1인칭 우주 생존  /  콘셉트 트레일러'}
}
async function projectFilm(key,nextKey=null,playback={muted:false,volume:1}){
  const film=filmBeat(key),v=houseVideo
  preloadShow(film.path)
  if(!v.paused)v.pause()
  // The restaurant music preference is independent of the film's controls.
  v.defaultMuted=false
  v.muted=playback.muted
  v.volume=playback.volume
  v.currentTime=0
  v.controls=true;movieArea.hidden=false;tapPlay.hidden=true
  house.querySelector('.film-name b').textContent=film.title
  house.querySelector('.film-name small').textContent=film.desc
  v.setAttribute('aria-label',film.title+' '+film.desc)
  house.classList.add('projecting')
  music.duck(0,.28);tableSound.stop()
  let resolve
  const ended=new Promise(r=>resolve=r)
  let finished=false
  const done=()=>{if(!finished){finished=true;resolve()}}
  const launch=()=>v.play().catch(()=>{if(!finished)tapPlay.hidden=false})
  tapPlay.onclick=launch
  v.onplaying=()=>{tapPlay.hidden=true}
  v.onended=done
  v.onerror=()=>{tapPlay.hidden=false;tapPlay.textContent='다시 재생';tapPlay.onclick=()=>{v.load();launch()}}
  setCut('영상 건너뛰기',done)
  function update(){
    if(finished)return
    skipCut.style.top=key==='threadbare'&&v.currentTime>=10&&v.currentTime<20.817?'14%':''
    house.classList.toggle('captioning',key!=='cast'&&v.currentTime>.09&&v.currentTime<(key==='blackhole'?2.7:2.35))
    requestAnimationFrame(update)
  }
  update()
  veil(1);iris.style.transition='opacity .32s ease-out'
  requestAnimationFrame(()=>requestAnimationFrame(()=>veil(0)))
  const oldPaused=renderPaused
  pauseRendering(true)
  launch()
  if(AUTO) setTimeout(done,1750)
  await ended
  skipCut.style.top=''
  setCut(null,null)
  v.onended=v.onerror=v.onplaying=null
  if(nextKey){
    const muted=v.muted,level=v.volume
    if(!v.ended){
      for(let i=1;i<=5;i++){v.volume=level*(1-i/5);await realSleep(24)}
    }
    v.pause()
    house.classList.remove('captioning')
    const next=projectFilm(nextKey,null,{muted,volume:level})
    try{await next}finally{pauseRendering(oldPaused)}
    return
  }
  if(document.fullscreenElement===v)await document.exitFullscreen().catch(()=>{})
  const originalVolume=v.volume
  for(let i=1;i<=6;i++){v.volume=originalVolume*(1-i/6);await realSleep(28)}
  v.pause();v.controls=false;v.volume=1
  iris.style.transition='';veil(1)
  movieArea.hidden=true;house.classList.remove('projecting','captioning')
  pauseRendering(oldPaused)
}
async function fadeInTable(d=.55){
  await tween(d,k=>veil(1-smooth(k)))
  veil(0)
}
function shotCamera(p,at,fov=40,roll=0){
  camera.position.copy(p);camera.up.set(0,1,0);camera.lookAt(at)
  if(roll)camera.rotateZ(roll)
  camera.fov=fov;camera.updateProjectionMatrix()
}
function restoreTable(view){
  finaleFrame=null
  camera.fov=40;camera.near=.05;camera.updateProjectionMatrix()
  camMove.to=view;camMove.k=1
  look.copy(view.look);camera.position.copy(view.pos);camera.lookAt(look)
  renderer.toneMappingExposure=1
  clawd.lookAt(null);codex.lookAt(null);codex.setPose('idle')
  codex.group.rotation.set(0,0,0)
  lightsBack(.1)
  setCut(null,null)
}
async function takeSeconds(total,paint,events=[]){
  const start=gameTime,emit=cueSheet(events)
  let skip=false
  setCut('영상으로',()=>{skip=true;veil(1);tableSound.stop()})
  const fx=finaleFrame
  const prev=fx.update
  fx.update=(t,dt)=>{
    const secs=Math.min(total,t-start)
    if(skip)return
    if(prev)prev(t,dt)
    emit(secs);paint(secs,dt)
    stage.dataset.cue=secs.toFixed(3)
  }
  await waitUntil(()=>skip||gameTime-start>=total)
  fx.update=prev||(()=>{})
  setCut(null,null);delete stage.dataset.cue
  veil(1)
  return skip
}
async function dollCourse(D){
  const r=reduceMotion()
  const clear=atPlate?service.clear():null
  await say(D.intro[0]);await clear
  atPlate=true
  const view={pos:V(-.03,1.31,1.06),look:V(-.025,1.135,.08)}
  await Promise.all([moveCamera(view,r?.32:.94),service.serve()])
  preloadShow(filmBeat(D.key).path)
  menuDone(D.key)
  tableSound.play('rattle')
  await say(D.intro[1]);dialog.hide()
  pullFocus(true)
  music.duck(.46,.65)
  if(!r)await runawayToy()
  else {await revealDish(D);await wait(.25);veil(1)}
  await projectFilm(D.key,'cast')
  await service.clear()
  codex.setFace('@_@')
  const home={pos:V(0,1.27,1.06),look:V(0,1.12,-.22)}
  restoreTable(home)
  await fadeInTable(.52);pullFocus(false)
  music.duck(1,.8)
  await dialog.say('clawd','이동 자체가 재미있도록, 실을 놓을 때의 속도를 다음 점프까지 살렸어요.')
  codex.setFace('>_')
  dialog.hide()
  atPlate=false
}
async function lostOrder(D){
  const r=reduceMotion()
  pullFocus(false)
  dialog.hide()
  if(atPlate)await service.clear()
  atPlate=false
  await moveCamera(VIEWS.SEAT,r?.35:.85)
  preloadShow(filmBeat(D.key).path)
  await dialog.line('clawd','마지막은 우주 생존 게임 SHIPGRAVE예요. 그런데…')
  music.duck(.43,.85)
  codex.setFace('..')
  const receipt=makeLostTicket()
  tableSound.play('ticket')
  await receipt.print(r)
  await dialog.say('codex','생존자가 없는 배에서 구조 신호가 와요.')
  dialog.hide();menuDone(D.key)
  pullFocus(true)
  if(!r)await gravityWell(receipt)
  else {music.duck(0,.4);await tween(.55,k=>veil(k));offTable(receipt.root);restoreTable(VIEWS.SEAT)}
  await projectFilm(D.key)
  codex.setFace('···')
  await wait(r?.18:1.05)
  await fadeInTable(r?.33:1.12)
  await wait(r?.14:.93)
  pullFocus(false)
  tableSound.play('ding')
  dialog.hide();codex.setFace('>_');music.play(JAZZ).then(()=>music.duck(1,1.35))
}

// Constant thickness swept tube, with a transported normal to avoid flips at the loops.
function spoolLine(parent,tint,radius,n=88){
  const geo=new THREE.BufferGeometry(),pos=new Float32Array((n+1)*6*3),idx=[]
  const attr=new THREE.BufferAttribute(pos,3)
  attr.setUsage(THREE.DynamicDrawUsage);geo.setAttribute('position',attr)
  for(let i=0;i<n;i++)for(let j=0;j<6;j++){
    const k=6*i+j,l=6*i+(j+1)%6
    idx.push(k,l,k+6,k+6,l,l+6)
  }
  geo.setIndex(idx)
  const m=tableMesh(parent,geo,new THREE.MeshStandardMaterial({color:tint,emissive:tint,emissiveIntensity:.27,side:THREE.DoubleSide,roughness:.7}))
  m.frustumCulled=false;m.castShadow=true
  const axis=V(0,0,1),normal=V(0,1,0),tangent=V(1,0,0),q=V(0,0,0)
  return function(points,thickness=1){
    m.visible=points.length>1
    if(!m.visible)return
    const curve=new THREE.CatmullRomCurve3(points)
    normal.set(0,1,0)
    for(let i=0;i<=n;i++){
      const u=i/n
      curve.getPoint(u,q);curve.getTangent(u,tangent)
      if(Math.abs(tangent.dot(normal))>.999)normal.set(0,0,1)
      axis.crossVectors(normal,tangent).normalize();normal.crossVectors(tangent,axis).normalize()
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3+i*.26
        const h=radius*thickness*Math.cos(a),w=radius*thickness*Math.sin(a)
        attr.setXYZ(i*6+j,q.x+normal.x*h+axis.x*w,q.y+normal.y*h+axis.y*w,q.z+normal.z*h+axis.z*w)
      }
    }
    attr.needsUpdate=true;geo.computeVertexNormals()
  }
}
// Macro lens. Resolve depth from the same render as colour so the line stays
// sharp in front of the kitchen. Use a smaller aperture for the wide chase.
function threadLens(){
  const w=Math.min(1600,Math.round(renderer.domElement.width*1.12)),h=Math.round(w*9/16)
  if(!renderer.extensions.has('EXT_color_buffer_float')||w<480)return null
  const frame=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthTexture:new THREE.DepthTexture(w,h)})
  const pass=new THREE.Scene(),ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1)
  const u={
    sceneColor:{value:frame.texture},sceneDepth:{value:frame.depthTexture},
    clip:{value:new THREE.Vector2(camera.near,camera.far)},focal:{value:1},iris:{value:0}
  }
  const mat=new THREE.ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms:u,
    vertexShader:'varying vec2 tex; void main(){tex=uv; gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 tex;
      uniform sampler2D sceneColor,sceneDepth;
      uniform vec2 clip;
      uniform float focal,iris;
      float distanceAt(vec2 uv){
        return clip.x*clip.y/mix(clip.y,clip.x,texture2D(sceneDepth,uv).r);
      }
      void main(){
        float z=distanceAt(tex);
        float amt=smoothstep(.045,.48,z-focal)*iris;
        vec3 col=texture2D(sceneColor,tex).rgb;
        if(amt>.01){
          float n=1.;
          vec2 delta=vec2(.5625,1.)*amt*.0066;
          vec2 v=vec2(.95,.312);
          for(int i=0;i<10;i++){
            vec2 sampleUV=tex+delta*v*sqrt(float(i+1)*.1);
            float k=smoothstep(.015,.23,distanceAt(sampleUV)-focal);
            col+=texture2D(sceneColor,sampleUV).rgb*k;
            n+=k;
            v=mat2(-.737,.676,-.676,-.737)*v;
          }
          col/=n;
        }
        col*=mix(vec3(1.),vec3(.67,.66,.74),amt);
        col*=1.-.41*iris*smoothstep(.20,.72,length(tex-.5));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const quad=tableMesh(pass,new THREE.PlaneGeometry(2,2),mat)
  return {
    focus(point,aperture){
      u.focal.value=-camera.worldToLocal(point).z
      u.iris.value=aperture
    },
    draw(){
      styles.render(scene,camera,currentLook,currentStyle,frame)
      renderer.setRenderTarget(null);renderer.clear();renderer.render(pass,ortho)
    },
    dispose(){quad.geometry.dispose();mat.dispose();frame.dispose()}
  }
}



// Three camera setups. Keep the lens on the audience's side of the counter.
async function runawayToy(){
  const {group:toy,pose,hand,eye,boots}=makeTBDoll()
  const root=new THREE.Group();scene.add(root);root.add(toy);toy.visible=false
  const {sin,cos,PI:pi}=Math
  const body=assets.service.getObjectByName('icon_disc')
  const wrap=spoolLine(root,0x11b8af,.0029,132)
  const cast=spoolLine(root,0x4bffed,.0024,60)
  wrap([]);cast([])
  const key=new THREE.PointLight(0xffdfbe,1.28,.63,1.6)
  const rim=new THREE.PointLight(0x86eceb,.62,.35,1.55);root.add(key,rim)
  const lens=threadLens()
  const knot=new THREE.Group();root.add(knot)
  const brass=new THREE.MeshStandardMaterial({color:0xe59b42,metalness:.6,roughness:.35,envMap:envTex})
  const string=new THREE.MeshStandardMaterial({color:0x0ca7a2,emissive:0x003f3e})
  tableMesh(knot,new THREE.CylinderGeometry(.0032,.0032,.007,20),string)
  for(const sign of [-1,1]){
    tableMesh(knot,new THREE.CylinderGeometry(.0043,.0043,.00084,24),brass,0,sign*.0036)
    tableMesh(knot,new THREE.CylinderGeometry(.0015,.0015,.00092,16),string,0,sign*.004)
  }
  for(let i=-3;i<=3;i++){
    tableMesh(knot,new THREE.TorusGeometry(.00318,.0003,6,20),string,0,i*.00086).rotation.x=pi*.5+.04
  }
  knot.visible=false
  const crumbs=[]
  const seed=new THREE.IcosahedronGeometry(1,1)
  const yarnColors=[0xfcd492,0xde4f32,0x7fffe4,0xffe8c0].map(color=>new THREE.MeshStandardMaterial({color,roughness:1}))
  for(let i=0;i<25;i++)crumbs.push(tableMesh(root,seed,yarnColors[i%4]))
  // Contact occlusion belongs to each boot, rather than a fixed patch
  // under the actor. Broaden and dissolve it in the air.
  const tile=document.createElement('canvas');tile.width=tile.height=96
  const ctx=tile.getContext('2d'),fog=ctx.createRadialGradient(48,48,0,48,48,48)
  fog.addColorStop(0,'#321728');fog.addColorStop(.45,'#3921378a');fog.addColorStop(1,'#39213700')
  ctx.fillStyle=fog;ctx.fillRect(0,0,96,96)
  const shadeTex=new THREE.CanvasTexture(tile)
  shadeTex.colorSpace=THREE.SRGBColorSpace
  function shadow(){
    const o=tableMesh(root,new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:shadeTex,transparent:true,depthWrite:false}))
    o.rotation.x=-pi/2
    return (x,y,z,w,h,opacity)=>{
      o.visible=opacity>.005
      o.position.set(x,y,z);o.scale.set(w,h,1);o.material.opacity=opacity
    }
  }
  const contact=boots.map(shadow),soft=shadow(),chefShadow=shadow()
  const ct=codex.group.position.clone(),orb=codex.group
  const trace=V(0,0,0),palm=V(0,0,0),tip=V(0,0,0),sole=V(0,0,0)
  const initial={pos:camera.position.clone(),look:look.clone()}
  let opened
  const rising=new Promise(resolve=>opened=resolve)
  const lift=service.lift({big:true,onLift:()=>{opened();tableSound.play('pop')}}).then(()=>service.stow())
  await rising
  clawd.hop();codex.setFace('?!')
  let grading=0
  finaleFrame={
    update(){if(body)body.visible=false},
    lens:lens?.draw,
    shade(){
      lights.hemi.intensity*=1-.36*grading
      lights.sun.intensity*=1-.34*grading
      for(const lamp of lights.lamps)lamp.intensity*=1-.47*grading
      styles.setEnvScale(lights.env*(1-.31*grading))
      renderer.toneMappingExposure=1-.21*grading
    }
  }
  await takeSeconds(6.27,t=>{
    const b=(a,z)=>beatAt(t,a,z)
    const pulse=(a,peak,z)=>b(a,peak)-b(peak,z)
    const arc=(a,z)=>{const u=sat((t-a)/(z-a));return 4*u*(1-u)}
    const ring=(at,hz,loss)=>{const u=Math.max(0,t-at);return sin(u*hz)*Math.exp(-loss*u)}
    // Four ballistic arcs. The feet are planted before compression begins.
    const pop=arc(.06,.74),out=arc(1.14,1.75),cross=arc(2.08,2.82),back=arc(3.02,3.63)
    const path=(a,z)=>lerp(sat((t-a)/(z-a)),b(a,z),.31)
    const x1=path(1.14,1.75),x2=path(2.08,2.82),x3=path(3.02,3.63)
    const air=pop+out+cross+back
    const press=pulse(.74,.82,.99)+pulse(.97,1.06,1.15)+pulse(1.75,1.84,2.08)+pulse(2.82,2.91,3.02)+pulse(3.63,3.73,3.99)
    const snap=ring(.74,23,9)+ring(1.75,23,9)+ring(2.82,23,9)+ring(3.63,23,9)+ring(5.19,27,7)
    const turn=pulse(.87,1.17,1.6)-pulse(1.6,1.95,2.37)+pulse(2.66,2.92,3.43)
    const lookUp=pulse(3.53,3.9,4.28)
    const wind=pulse(4.4,4.88,5.07),throwing=b(4.84,5.05),tug=b(5.31,5.74),brace=b(3.33,3.63)
    const buckle=pulse(5.17,5.28,5.46)+pulse(5.42,5.71,6.1)
    const release=b(5.69,6.18)
    const px=-.08+.414*x1-.59*x2+.358*x3
    const pz=.34-.127*x1-.077*x2+.267*x3-.053*cross
    const floor=1.001+.068*(1-x1),height=.133*pop+.17*out+.158*cross+.198*back
    const yaw=-.115+1.19*b(.96,1.38)-2.23*b(1.62,2.03)+2.20*b(2.76,3.18)-1.01*b(3.28,3.69)
    const size=.225*b(.045,.24)
    toy.visible=size>.001
    toy.scale.setScalar(size)
    toy.position.set(px,floor+height,pz)
    toy.rotation.y=yaw
    pose(t,{
      air,stride:.58*pop+out-cross+.9*back,load:press+.42*buckle+.26*wind,brace,
      cast:throwing+.77*pulse(1.76,2.01,2.5),tug:tug-.62*release,
      turn,gaze:.38*turn+.51*lookUp-.10*throwing-.055,
      pitch:-.44*lookUp-.12*throwing+.085*snap+.19*pop-.06,
      cock:.23*lookUp-.19*pulse(4.08,4.33,4.82)+.07*snap,
      whip:wind,fling:.76*snap-.52*air+.33*turn,
      blink:pulse(.73,.8,.88)+pulse(3.62,3.7,3.79)+pulse(4.89,4.95,5.02)
    })
    trace.copy(toy.position);trace.y+=.13
    grading=b(.04,.5)*(.75+.25*b(3.62,4.2))
    key.position.copy(trace).add(V(-.19,.185,.27))
    rim.position.copy(trace).add(V(.11,.125,-.129))
    hand.getWorldPosition(palm)
    clawd.lookAt(trace);codex.lookAt(trace)
    const onCake=t<1.28,plane=onCake?1.071:1.001
    soft(px,plane,pz,onCake?.103:.175,onCake?.083:.13,(.32-.21*air)*b(.06,.23))
    boots.forEach((foot,i)=>{
      foot.localToWorld(sole.set(0,-.107,.029))
      contact[i](sole.x,plane+.0002,sole.z,.051,.068,sat(1-(sole.y-plane)*18)*.56*b(.06,.28))
    })
    // Give the chef a half beat to notice the thread before it tightens.
    const pulled=b(3.07,3.59),drop=b(3.5,4.02),bounce=arc(4.02,4.25)*.027+arc(4.25,4.39)*.008
    const chase=pulse(1.05,1.72,2.88)
    const roll=-1.55*b(3.24,4.05)+.23*chase-.25*cross+.26*ring(4.02,24,8)
    orb.position.set(ct.x+.066*chase-.185*b(1.97,2.92)+.213*pulled-.089*drop,
      ct.y+.079*b(1.17,1.83)+.046*cross+.054*back-.015*drop+bounce,
      ct.z+.175*b(1.03,2.36)+.122*pulled)
    orb.rotation.z=roll
    chefShadow(orb.position.x+.177*drop,1.001,orb.position.z,.45,.25,.15+.35*drop)
    // One continuous lasso travels from the palm around the chef. Keep the
    // winding local to the chef so it follows the roll without slipping.
    if(t>1.96){
      const fly=b(1.96,2.23),windUp=b(2.20,3.46)
      const pts=[]
      for(let i=0;i<55;i++){
        const u=i/54*windUp,a=u*pi*5+.53
        const radius=.073+.062*u
        const q=V(radius*cos(a),.051+.091*u,radius*sin(a)).applyQuaternion(orb.quaternion).add(orb.position)
        if(fly<1)q.lerp(palm,1-fly)
        pts.push(q)
      }
      const end=pts[54],unwind=b(3.68,4.08)
      const slack=end.clone().lerp(palm,.5)
      slack.y=Math.max(1.013,slack.y-fly*(.057-.045*pulled+.061*unwind))
      pts.push(slack.lerp(end,unwind),palm.clone().lerp(end,unwind))
      wrap(pts)
    }
    // Opening pop, lateral tracking shot, then the doll spots the viewer.
    let cam,at,fov,rollCam=0
    if(t<1.19){
      const inwards=b(0,.48)
      cam=initial.pos.clone().lerp(V(.049,1.225,.919-.043*b(.25,1.15)),inwards)
      at=initial.look.clone().lerp(V(-.064,1.191+.109*pop-.014*snap,.318),inwards)
      fov=40-3*inwards
    }else if(t<4.13){
      const pan=.09*b(1.2,1.92)-.231*b(1.99,2.95)+.213*b(3.12,3.93)
      cam=V(.09+pan*.55,1.33+.103*cross-.085*drop,1.071+.071*cross-.14*drop)
      at=V(.025+pan,1.214+.04*air-.106*drop+.011*ring(4.02,32,13),.164)
      fov=40+3*cross
      rollCam=.029*(out-cross+back)+.023*ring(4.02,28,11)
    }else{
      const move=b(4.13,4.85),slam=release**2
      const kick=ring(5.21,37,12)
      const lock=eye.localToWorld(V(0,0,.022))
      cam=V(.14-.037*move+.009*kick,1.146+.032*move+.005*kick,.85-.062*move+.016*kick)
      at=V(.103-.018*move,1.116+.042*move,.409)
      cam.lerp(lock.clone().add(V(.004,0,.059)),slam)
      at.lerp(lock,slam)
      fov=39-3*move+11*slam
      rollCam=.031*kick+.147*slam
    }
    shotCamera(cam,at,fov,rollCam)
    lens?.focus(eye.localToWorld(V(0,0,.01)),grading*(1-.55*(b(1.04,1.21)-b(3.65,4.10))))
    if(t>4.99){
      const fire=b(4.99,5.21)
      const target=V(.027,-.016,-.088).applyQuaternion(camera.quaternion).add(camera.position)
      tip.copy(palm).lerp(target,fire)
      knot.position.copy(tip);knot.rotation.set(.34*fire,.04*fire,-.59*fire+.35*ring(5.21,32,11));knot.visible=true
      const pts=[]
      for(let i=0;i<=20;i++){
        const u=i/20,q=palm.clone().lerp(tip,u),a=pi*4*u-18*t
        const coil=.028*sin(u*pi)*fire*(1-b(5.1,5.46))
        q.y+=coil*sin(a);q.x+=coil*cos(a);pts.push(q)
      }
      cast(pts,1-.52*fire)
    }
    crumbs.forEach((piece,i)=>{
      const u=(t-.1)/(.78+.22*sin(i*13))
      piece.visible=u>0&&u<1
      if(!piece.visible)return
      const a=i*2.4,w=.32+.189*sin(i*51)
      piece.position.set(-.08+u*w*sin(a),1.08+(.79+.29*sin(i*7))*u*(1-u)-.06*u,.32+u*w*.53*cos(a))
      piece.scale.set(.003,.007,.003).multiplyScalar(1-u*u)
      piece.rotation.set(i+t*6,3*i,5*t)
    })
    if(t>6.12)veil(b(6.12,6.22))
  },[[.74,'step'],[1.14,'zip'],[1.57,()=>{codex.setFace('!!');codex.setPose('wave')}],[1.75,'step'],
    [2.03,'zip'],[2.82,'step'],[3.06,'zip'],[3.51,()=>codex.setFace('X_X')],[3.63,'step'],[3.8,'fall'],
    [4.91,'zip'],[5.21,'catch'],[5.49,'yank'],[6.10,'shut']])
  await lift
  if(body)body.visible=false
  lens?.dispose()
  offTable(root)
  orb.position.copy(ct);restoreTable(VIEWS.SEAT)
}


// The last order.
function makeLostTicket(){
  const root=new THREE.Group()
  scene.add(root);root.position.set(-.79,1,.291);root.rotation.y=.31
  const clay=new THREE.MeshStandardMaterial({color:0xd64d2d,roughness:.38})
  const brass=new THREE.MeshStandardMaterial({color:0xc59c68,metalness:.66,roughness:.31})
  const rubber=new THREE.MeshStandardMaterial({color:0x332125,roughness:.82})
  function box(w,h,d,y,z,mat){
    const a=tableMesh(root,new THREE.BoxGeometry(w,h,d),mat,0,y,z)
    a.castShadow=a.receiveShadow=true
    return a
  }
  box(.208,.017,.143,.011,0,rubber);box(.205,.008,.142,.023,0,brass)
  box(.207,.066,.146,.059,0,clay)
  box(.207,.014,.11,.098,-.017,clay)
  for(const sign of [-1,1]){
    const roll=tableMesh(root,new THREE.CylinderGeometry(.018,.018,.207,22),clay,0,.088,.055*sign)
    roll.rotation.z=Math.PI*.5
  }
  box(.166,.007,.02,.108,.016,rubber)
  const led=tableMesh(root,new THREE.SphereGeometry(.005,14,8),new THREE.MeshBasicMaterial({color:0xffbb54}),.084,.063,.073)
  const page=document.createElement('canvas');page.width=576;page.height=812
  const g=page.getContext('2d')
  g.fillStyle='#fff9e9';g.fillRect(0,0,576,812)
  const ink='#302821',red='#b93622'
  function line(s,y,w,c=ink,weight=740){
    g.fillStyle=c;g.font=weight+' '+w+'px Pretendard, sans-serif';g.textAlign='center';g.fillText(s,288,y)
  }
  function rule(y){g.strokeStyle=ink;g.lineWidth=2;g.setLineDash([11,8]);g.beginPath();g.moveTo(38,y);g.lineTo(538,y);g.stroke()}
  line('K I T C H E N   /   0 7',72,31);rule(100);line('주문 내역 없음',168,43)
  line('0 0  :  0 0  :  0 0',218,25,red)
  rule(252)
  g.fillStyle=ink;g.fillRect(33,290,510,135)
  line('S   O   S',389,91,'#fff9e9',900)
  line('구 조   요 청',507,58,red,810)
  line('07번 도킹구',579,38);rule(617)
  line('생체 신호  0',694,44)
  for(let i=0;i<119;i++)g.fillRect(45+4.1*i,736,(1.98+1.31*Math.cos(i*4.65)),38)
  const tex=new THREE.CanvasTexture(page);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4
  const geo=new THREE.PlaneGeometry(.154,.219,3,48)
  const sheet=tableMesh(root,geo,new THREE.MeshStandardMaterial({map:tex,side:THREE.DoubleSide,roughness:.96}),0,.111,.016)
  const uv=geo.attributes.uv,pts=geo.attributes.position
  function roll(k){
    sheet.visible=k>.01
    for(let i=0;i<pts.count;i++){
      const v=1-Math.floor(i/4)/48,z=v*k*.219
      pts.setY(i,z-.014*v*v*v*k)
      pts.setZ(i,-.032*k*v*v+.038*k*v**6+.0009*Math.sin(v*18+12*k))
      uv.setY(i,1-k+v*k)
    }
    pts.needsUpdate=uv.needsUpdate=true
    geo.computeVertexNormals();geo.computeBoundingSphere()
  }
  roll(0)
  const view={pos:V(-.548,1.263,.76),look:V(-.765,1.181,.289)}
  return {root,sheet,led,async print(reduced){
    const dur=reduced?.39:1.48
    await Promise.all([moveCamera(view,dur),tween(dur,k=>{
      roll(reduced?k:Math.min(1,(Math.floor(k*36)+.25*(k*36%1))/36+.01))
      led.material.color.setHex(Math.floor(k*16)%2?0xff3615:0x641300)
    })])
    roll(1);led.material.color.setHex(0xff3724)
  }}
}
function missingGravity(root){
  const steel=new THREE.MeshStandardMaterial({color:0xd4dfec,roughness:.21,metalness:.7,envMap:envTex,envMapIntensity:.64})
  const enamel=new THREE.MeshStandardMaterial({color:0xfff1d4,roughness:.37,metalness:.09})
  const rim=new THREE.MeshStandardMaterial({color:0xb07736,metalness:.61,roughness:.32,envMap:envTex,envMapIntensity:.5})
  const items=[]
  function prop(x,y,z,id){
    const g=new THREE.Group();root.add(g);g.position.set(x,y,z)
    const start=g.position.clone()
    items.push({g,start,id})
    return g
  }
  for(let i=0;i<6;i++){
    const sign=i%2===0?-1:1
    const g=prop(-.382+sign*(.18+.144*Math.floor(i/2)),1.007,.196+.088*Math.sin(5*i),i)
    const s=new THREE.Group();g.add(s);s.rotation.y=-sign*.21
    const stem=tableMesh(s,new THREE.CapsuleGeometry(.0055,.138,4,8),steel,0,.001,.014)
    stem.rotation.x=Math.PI*.5;stem.scale.z=.52
    const base=tableMesh(s,new THREE.SphereGeometry(1,12,10),rim,0,.001,.074)
    base.scale.set(.009,.003,.021)
    if(i%3!==1){
      const spoon=tableMesh(s,new THREE.SphereGeometry(1,22,12),steel,0,.001,-.077)
      spoon.scale.set(.022,.006,.034)
    }else{
      tableMesh(s,new THREE.BoxGeometry(.033,.004,.029),steel,0,0,-.059)
      for(let j=0;j<4;j++)tableMesh(s,new THREE.BoxGeometry(.0034,.003,.04),steel,.009*(j-1.5),.001,-.09)
    }
  }
  for(let i=0;i<4;i++){
    const g=prop(-.32+(i%2?1:-1)*(.347+.238*Math.floor(i/2)),1.015,-.054-i*.026,6+i)
    const line=[[.001,.002],[.052,.002],[.085,.008],[.106,.017],[.115,.021],[.117,.018],[.113,.013],[.087,.002],[.061,-.004],[.058,-.009],[.052,-.009],[.05,-.005],[.001,-.005]]
    tableMesh(g,new THREE.LatheGeometry(line.map(p=>new THREE.Vector2(...p)),56),enamel)
    const edge=tableMesh(g,new THREE.TorusGeometry(.111,.0016,7,54),rim,0,.02,0)
    edge.rotation.x=Math.PI*.5
  }
  const liquid=new THREE.MeshPhysicalMaterial({color:0x98461c,metalness:.5,roughness:.19,envMap:envTex,clearcoat:1})
  const beads=[]
  for(let j=0;j<42;j++)beads.push(tableMesh(root,new THREE.SphereGeometry(.0031+.002*Math.sin(j*22.4),10,9),liquid))
  return function(t,spot,swallow){
    for(const {g,start,id} of items){
      const a=id*2.3999, u=beatAt(t,1.65+.38*Math.sin(a),4.12+.36*Math.sin(a))
      const grab=beatAt(swallow,.11*(id%4),.74+.075*(id%4))
      const angle=a+t*(.54+id*.009)+grab*1.55
      g.position.copy(start)
      g.position.y+=u*(.25+.101*Math.sin(5.7*id)+.039*Math.sin(angle*2))
      g.position.x+=u*.09*Math.cos(angle)
      g.position.z+=u*(.098*Math.sin(angle)+.038)
      g.position.lerp(spot,grab)
      g.position.x+=.125*Math.sin(grab*Math.PI)*Math.sin(angle*1.96)
      g.position.z+=.14*Math.sin(grab*Math.PI)*Math.cos(angle*1.96)
      g.rotation.set(u*(.6*Math.sin(a)+.59*t)+grab*3.1,u*angle,u*1.3*Math.cos(angle)+grab*4.5)
      g.scale.setScalar(.001+1-grab)
      g.visible=t>=.38&&grab<.98
    }
    beads.forEach((m,j)=>{
      const h=beatAt(t,2.88+j%5*.18,5.1+j%4*.24)*(1-swallow)*(1-beatAt(t,4.8+j%4*.16,6.2+j%4*.19))
      m.visible=h>.01
      const a=t*1.71+2.399*j+j*.009*t
      const R=.036+h*(.048+.044*Math.sin(j*15))+.06*beatAt(t,4.15,5.5)
      m.position.copy(spot).add(V(R*Math.cos(a),h*(.064+.036*Math.sin(1.9*t+j*5.6)),R*Math.sin(a)))
      m.scale.set(.8*h,(1+.38*Math.cos(3*t+j))*h,h)
      m.rotation.z=a
    })
  }
}

// SHIPGRAVE uses a 3D centre and an orbit plane. Trace the light paths once
// per scene in Schwarzschild units, then bend the actual annular meshes.
// At each viewing angle, store impact parameter as a function of ring radius.
function orbitTransfer(rows){
  const turns=512,step=2*Math.PI/turns, stride=rows+1
  const impact=new Float32Array((turns+1)*stride)
  const next=new Int16Array(turns+1)
  // u=1/r, u''=1.5u^2-u. Integrate inward from infinity with velocity Verlet.
  for(let i=1;i<=4200;i++){
    const b=i/400
    let u=0,v=1/b
    for(let j=1;j<=turns;j++){
      v+=.5*step*u*(1.5*u-1)
      u+=step*v
      if(u>1)break
      v+=.5*step*u*(1.5*u-1)
      let k=next[j]
      while(k<=rows && u*(3+6.5*k/rows)<=1)impact[j*stride+k++]=b
      next[j]=k
      if(u<=0)break
    }
  }
  return {turns,stride,impact}
}
function gravityModel(parent){
  const body=new THREE.Group()
  body.name='SHIPGRAVE — black hole'
  parent.add(body)
  const core=tableMesh(body,new THREE.SphereGeometry(2.598,112,72),new THREE.MeshBasicMaterial({color:0x010001}))
  core.name='Event horizon shadow'
  const clock={value:0}
  const around=320,rows=64,table=orbitTransfer(rows)
  // Orbital coordinates stay attached to the gas as the camera changes angle.
  const sheets=[false,true].map(secondary=>{
    const geo=new THREE.RingGeometry(3,9.5,around,rows)
    geo.setAttribute('orbit',geo.attributes.position.clone())
    geo.attributes.position.setUsage(THREE.DynamicDrawUsage)
    const mat=new THREE.ShaderMaterial({
      uniforms:{time:clock,secondary:{value:secondary?1:0},sight:{value:new THREE.Vector3()}},
      side:THREE.DoubleSide,transparent:true,depthWrite:false,
      vertexShader:`
        attribute vec3 orbit;
        varying vec2 source;
        void main(){
          source=orbit.xy;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 source;
        uniform float time,secondary;
        uniform vec3 sight;
        float hash(vec2 p){
          vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
          q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        float noise2(vec2 p){
          vec2 i=floor(p),f=fract(p);
          f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                     mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
        }
        void main(){
          float r=length(source);
          float orbital=.6*pow(3./max(r,3.),1.5);
          float phase=atan(source.y,source.x)-time*orbital;
          vec2 ray=vec2(cos(phase),sin(phase));
          vec2 p=ray*vec2(3.4,2.8)+vec2(2.8,5.2)*r;
          float n=.58*noise2(p)+.29*noise2(p*2.13)+.13*noise2(p*5.1);
          float fine=noise2(p*vec2(3.,14.)+n);
          float w=clamp((r-3.)/6.5,0.,1.);
          float speed=dot(vec2(-source.y,source.x)/r,sight.xz);
          float doppler=1.+.5*speed*sqrt(3./r);
          float filaments=.19+.97*n+.41*fine+.24*sin(49.*r+9.*n);
          float heat=pow(1.-w,2.35)*doppler*doppler;
          vec3 cold=vec3(.53,.046,.009);
          vec3 hot=mix(vec3(1.,.243,.03),vec3(1.,.76,.41),smoothstep(.12,1.35,heat));
          vec3 col=mix(cold,hot,smoothstep(0.,.36,heat))*(.4+4.7*heat)*filaments;
          float a=smoothstep(0.,.032,w)*(1.-smoothstep(.49,1.,w));
          a*=clamp(.30+.70*filaments-.29*w,0.,1.);
          gl_FragColor=vec4(col,a*(1.-.62*secondary));
        }`
    })
    mat.forceSinglePass=true
    const mesh=tableMesh(body,geo,mat)
    mesh.name=secondary?'Lensed underside':'Accretion disk'
    mesh.renderOrder=secondary?2:3
    mesh.frustumCulled=false
    return mesh
  })
  const eye=V(0,0,0)
  return (t,center,radius,tilt)=>{
    body.visible=radius>.0001
    if(!body.visible)return
    clock.value=t
    body.position.copy(center)
    body.rotation.set(tilt,0,-.12,'ZXY')
    body.scale.setScalar(radius/2.598)
    body.updateWorldMatrix(true,false)
    body.worldToLocal(eye.copy(camera.position))
    const distance=eye.length()
    eye.normalize()
    const {turns,stride,impact}=table
    for(let s=0;s<2;s++){
      const mesh=sheets[s],coords=mesh.geometry.attributes.position
      mesh.material.uniforms.sight.value.copy(eye)
      for(let i=0;i<=around;i++){
        const a=i*2*Math.PI/around,x=Math.cos(a),z=Math.sin(a)
        const dot=x*eye.x+z*eye.z
        const angle=Math.acos(Math.max(-1,Math.min(1,dot)))
        const ray=(s?turns:0)+(s?-1:1)*angle*turns/(2*Math.PI)
        const j=Math.min(turns-1,Math.floor(ray)),w=ray-j
        const norm=(s?-1:1)/Math.max(.00001,Math.sin(angle))
        const dx=(x-eye.x*dot)*norm,dy=-eye.y*dot*norm,dz=(z-eye.z*dot)*norm
        for(let k=0;k<=rows;k++){
          const idx=j*stride+k
          const b=impact[idx]*(1-w)+w*impact[idx+stride]
          const depth=s?-.15:dot*(3+6.5*k/rows)
          const r=s?b*(1-depth/distance):b
          coords.setXYZ(i+k*(around+1),dx*r+eye.x*depth,dy*r+eye.y*depth,dz*r+eye.z*depth)
        }
      }
      coords.needsUpdate=true
    }
  }
}
// Refract the live restaurant around the model. The disk and its shadow
// are world-space meshes already present in the scene colour buffer.
function tableLens(){
  const proc=new THREE.Scene(),ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1)
  const buf=new THREE.WebGLRenderTarget(1280,720,{depthBuffer:true,type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter})
  const uniforms={
    frame:{value:buf.texture},center:{value:new THREE.Vector2(.5,.5)},
    power:{value:0},shadow:{value:0},dim:{value:1},radius:{value:0}
  }
  const shader=new THREE.ShaderMaterial({
    uniforms,depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 tex;
      uniform sampler2D frame;
      uniform vec2 center;
      uniform float power,shadow,dim,radius;
      vec3 hot(vec2 uv){
        vec3 light=texture2D(frame,uv).rgb;
        return light*max(0.,min(1.,light.r-light.b-.18));
      }
      void main(){
        vec2 ar=vec2(1.777778,1.),p=(tex-center)*ar;
        float r=length(p),v=clamp(shadow,0.,1.);
        float b=max(radius,.0001),zone=r/b;
        float bend=power*smoothstep(1.3,3.9,zone)*min(1.,13.*b*b/(r*r+.00001));
        float c=cos(bend*.5),s=sin(bend*.5);
        vec2 uv=center+mat2(c,-s,s,c)*p*(1.-.19*bend)/ar;
        vec3 col=texture2D(frame,uv).rgb;
        float disk=clamp(col.r-col.b,0.,1.);
        col*=mix(vec3(1.),vec3(.42,.65,.99),v*(1.-disk))*dim;
        if(radius>.001){
          vec3 glow=vec3(0.);
          vec2 d=vec2(.0009,0.);
          for(int i=0;i<12;i++){
            d=mat2(-.7374,.6755,-.6755,-.7374)*d*1.355;
            glow+=hot(uv+d/ar)+hot(uv-d/ar);
          }
          col+=glow*.018;
          float rim=exp(-abs(zone-1.012)*32.);
          col+=vec3(1.,.43,.087)*(.83*rim+.057*exp(-abs(zone-1.)*4.1))*smoothstep(0.,.018,b);
        }
        col*=1.-smoothstep(.26,.88,length((tex-.5)*vec2(1.14,1.)))*(.13+.62*v);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const quad=tableMesh(proc,new THREE.PlaneGeometry(2,2),shader)
  return {u:uniforms,draw(){
    styles.render(scene,camera,currentLook,currentStyle,buf)
    renderer.setRenderTarget(null);renderer.clear();renderer.render(proc,ortho)
  },dispose(){quad.geometry.dispose();shader.dispose();buf.dispose()}}
}
function liquidSkin(){
  return new THREE.ShaderMaterial({
    uniforms:{clock:{value:0},wake:{value:0}},
    vertexShader:'varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec2 tex;
      uniform float clock,wake;
      void main(){
        vec2 p=tex*2.-1.;
        float r=length(p),a=atan(p.y,p.x)+clock*(1.8-r)+9.*r;
        float spiral=.45+.19*sin(3.*a)+.12*sin(7.*a+2.*sin(3.*a))+.24*cos(a+r*23.);
        vec3 c=mix(vec3(.044,.013,.003),vec3(.92,.43,.102),pow(max(0.,spiral),2.1)*(.17+r*.65));
        c*=1.-wake*(1.-smoothstep(.4,.98,r));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
}
async function gravityWell(order){
  const root=new THREE.Group();scene.add(root)
  const orbit=gravityModel(root)
  camera.near=.012
  const cup=guestCup,beer=drinkKey==='beer',spot=V(0,0,0),ndc=V(0,0,0)
  const resting=cup.position.clone(),home=cup.quaternion.clone(),size=cup.scale.clone()
  const inside=V(beer?-.0355:-.00256,beer?.213:.163,0)
  const foam=[]
  cup.traverse(o=>{if(o.name?.match(/foam|steam|bubble/i))foam.push([o,o.visible])})
  const surface=tableMesh(root,new THREE.CircleGeometry((beer?.082:.0677)*size.x,64),liquidSkin())
  surface.rotation.x=-Math.PI/2
  const lamp=new THREE.PointLight(0xff9542,0,1.6,1.72);root.add(lamp)
  const signal=new THREE.PointLight(0xff3414,0,.86,1.6)
  signal.position.set(-.725,1.27,.414);root.add(signal)
  const flow=missingGravity(root),warp=tableLens(),u=warp.u
  const from={pos:camera.position.clone(),look:look.clone()}
  const debris=[]
  const material=new THREE.MeshBasicMaterial({color:0xffc57f,transparent:true,opacity:.68})
  const dust=new THREE.TetrahedronGeometry(.0013)
  for(let i=0;i<153;i++)debris.push(tableMesh(root,dust,material))
  const pullObjects=[]
  const keep=(obj,strength=1)=>{if(!obj)return;pullObjects.push([obj,obj.position.clone(),obj.quaternion.clone(),obj.scale.clone(),strength])}
  keep(clawd.group);keep(codex.group);keep(order.root,.94)
  for(const item of assets.place.children){
    if(!/counter$|floor|wall|ceiling|roof|room|lamp|front/.test(item.name))keep(item,.89)
  }
  let night=0,blink=0
  finaleFrame={
    shade(){
      lights.hemi.intensity*=1-night*.9;lights.sun.intensity*=1-night*.97
      const damp=1-night*.975
      for(const sp of Object.values(lights.spots))sp.intensity*=damp
      for(const lp of lights.lamps)lp.intensity*=damp
      styles.setEnvScale(lights.env*(1-.94*night))
      renderer.toneMappingExposure=1-.17*night
    },lens:warp.draw,update(){}
  }
  music.rate(.34,2.08);music.duck(0,2.12)
  clawd.lookAt(DRINK_SPOT);codex.lookAt(DRINK_SPOT);codex.setFace('…')
  await takeSeconds(10.05,(t)=>{
    const b=(a,z)=>beatAt(t,a,z),pi=Math.PI
    const dark=.30*b(.46,.57)+.34*b(.93,1.03)+.36*b(1.52,1.64)
    const draw=b(2.22,5.44),rev=b(4.6,7.6),surge=b(7.98,9.84)
    night=dark;blink=.5+.5*Math.cos(4.7*t)
    order.led.material.color.setHex(blink>.65?0xf32111:0x491504)
    signal.intensity=.094*blink*dark*(1-draw)
    lamp.intensity=.017*night+.092*draw+.128*rev+.087*surge
    const lift=b(2.51,5.07)
    cup.position.copy(resting).add(V(.17*lift+.02*lift*Math.sin(t*1.75),lift*(.145+.013*Math.sin(t*2.43)),.136*lift))
    cup.rotation.set(.15*lift*(1-draw),.2+.44*lift,.019*lift*Math.sin(t))
    cup.updateWorldMatrix(true,true);spot.copy(inside).applyMatrix4(cup.matrixWorld)
    foam.forEach(([m])=>m.visible=false)
    surface.position.copy(spot);surface.material.uniforms.clock.value=t
    surface.material.uniforms.wake.value=b(3.64,5.5)
    // The seed lifts out of the drink. Back away to see the disk edge on.
    const seed=b(4.01,5.44),grow=b(5.5,7.67)
    const coreRadius=.015*seed+.118*grow+.039*surge
    spot.y+=.024*seed+.186*grow
    lamp.position.copy(spot);lamp.position.y+=.048
    const w=V(-.288,1.32,1.23),dest=V(-.304,1.142,.01)
    const first=b(0,1.53)
    const pos=from.pos.clone().lerp(w,first),at=from.look.clone().lerp(dest,first)
    const tilt=b(1.41,2.95)
    pos.lerp(V(.104,1.204,.897),tilt)
    at.lerp(spot.clone().add(V(.046,.039,0)),tilt)
    const over=b(2.86,5.65)
    pos.lerp(spot.clone().add(V(-.014,.254,.091)),over)
    at.lerp(spot,over)
    const back=b(5.55,7.82)
    pos.lerp(spot.clone().add(V(-.25+.46*b(6.1,8.64),.093,1.2)),back)
    at.lerp(spot,back)
    const rush=b(7.98,9.93)
    pos.lerp(spot.clone().add(V(.024,.047,.245)),rush)
    at.lerp(spot,rush)
    const roll=-.116*tilt+.23*over-.165*back+.67*rush
    shotCamera(pos,at,40+5*lift-11*over+11*back+11*rush,roll)
    camera.updateMatrixWorld()
    ndc.copy(spot).project(camera)
    orbit(t,spot,coreRadius,.044*grow)
    const distance=pos.distanceTo(spot)
    u.radius.value=coreRadius/(2*Math.tan(camera.fov*Math.PI/360)*Math.sqrt(Math.max(.0001,distance*distance-coreRadius*coreRadius)))
    u.power.value=.017*draw+.32*rev+.56*surge
    u.center.value.set(.5+.5*ndc.x,.5+.5*ndc.y)
    u.shadow.value=night
    u.dim.value=1-.32*dark+.27*draw
    flow(t,spot,surge)
    debris.forEach((o,i)=>{
      const a=i*2.4+t*.97+rev*1.49+surge*2.1
      const rad=(.075+.51*((i*.75488)%1))*(1-.94*surge)
      o.visible=t>2.7
      o.position.copy(spot).add(V(Math.cos(a)*rad,.14*Math.sin(i+t*.68)+.15*Math.sin(a)*rad,Math.sin(a)*rad))
      o.scale.setScalar((1+.68*Math.cos(i+t*5))*b(2.7,5.6));o.scale.z*=1+surge*19
    })
    pullObjects.forEach(([o,p,q,s,k],j)=>{
      const u=b(7.4+.18*Math.sin(j),9.71)*k
      const a=j*1.827+u*4.2
      const hover=j<3?.095*b(5.85,7.69):.16*b(6.97,8.26)
      o.position.copy(p);o.position.y+=hover*(.86+.38*Math.sin(t*2.3+j*4))
      o.position.lerp(spot,u).add(V(Math.sin(a),Math.cos(a),.22*Math.sin(2*a)).multiplyScalar(.232*Math.sin(pi*u)))
      o.quaternion.copy(q);o.rotateZ(hover*Math.cos(a)+u*(j%2?-2.7:2.5));o.rotateY(u*1.9)
      o.scale.copy(s).multiplyScalar(1-.98*u)
    })
    if(t>9.45)veil(b(9.45,9.91))
  },[[0,'static'],[.46,'off'],[.93,'off'],[1.52,'off'],[1.89,'tink'],[2.49,'float'],[3.2,'tink'],[6.5,()=>codex.setFace('!!')],[7.86,'void']])
  cup.position.copy(resting);cup.quaternion.copy(home);cup.scale.copy(size)
  foam.forEach(([m,vis])=>m.visible=vis)
  for(const [o,p,q,s] of pullObjects){o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s)}
  music.rate(1,.15)
  restoreTable(VIEWS.SEAT)
  warp.dispose();offTable(root);offTable(order.root)
}

// Case notes are shared by the title, settings and receipt. No network assets.
const planningRecords={
 threadbare:{
  title:'그런데 이 그림으로 무슨 게임을 만들지?',
  steps:[
   ['어떤 털이 어울릴까?','처음 그림에서 마음에 들었던 건 가오리의 모양도 모양이지만 털의 질감이었어요. 같은 가오리를 두고 한쪽은 양모처럼 복슬복슬하게, 다른 쪽은 코바늘로 뜬 것처럼 만들어서 비교해 봤어요.'],
   ['혼자서도 만들 수 있게','혼자서 넓은 세상을 다 만들기는 어려웠어요. 대신 한 곳에서 여러 번 싸워도 매번 다른 재미가 나면 좋겠다고 생각했죠. 리스크 오브 레인을 참고해서, 쓰러뜨린 인형의 부위를 모아 내 인형에 붙이고 그 조합에 따라 싸우는 방식이 달라지는 게임을 구상했어요.'],
   ['봉제 인형이니까, 실을 쓰자','빠르게 움직이며 싸우는 1인칭 슈팅 게임을 만들고 싶었어요. 위아래로도 마음껏 움직일 수 있으면 이동만 해도 재미있을 것 같았죠. 그래서 공중에서 한 번 더 뛰고, 손목에서 실을 뽑아 기둥에 걸고 날아다니게 했어요.'],
   ['실을 놓는 순간','실을 놓자마자 속도가 뚝 떨어지면 날아가는 맛이 사라지잖아요. 그래서 그 속도 그대로 다음 점프까지 이어지게 했어요. 영상에서 왼손이 툭 당겨지는 순간이 실이 팽팽해졌다는 신호예요. 지금은 이 이동과 전투를 직접 해 볼 수 있고, 부위를 모아 조합하는 부분은 아직 구상 중이에요.']
  ],
  visual:'weave'
 },
 trampoline:{
  title:'바로 뛰게 했더니 더 빨리 나갔어요',
  steps:[
   ['두 가지로 시작해 봤어요','저라면 설명부터 듣기보다는 일단 뛰어 볼 것 같았어요. 실제로도 그런지 궁금해서 11월 15일에 처음 온 148명을 무작위로 두 그룹으로 나눴어요. 한쪽은 광장에서 바로 뛰고, 다른 쪽은 짧은 영상을 본 뒤 작은 탑에서 점프를 연습했어요.'],
   ['예상과 달랐어요','연습을 거친 분들이 평균 3분 넘게 더 오래 놀았어요. 첫 1분 안에 떠나는 분도 훨씬 적었고요. 성장 한도를 높여 다시 도전하는 걸 게임에서는 ‘환생’이라고 해요. 처음으로 환생까지 해 본 분도 연습한 쪽에 더 많았어요.'],
   ['지금은 왜 광장에서 시작하나요?','포트폴리오를 보고 오신 분들께 딱 한 번만 보여 드린다면, 타이밍이 맞아서 벽을 뚫고 솟구치는 그 순간을 보여 드리고 싶었어요. 그래서 12월 9일에 시작 지점을 잠시 광장으로 바꿨어요. 첫 판을 마치면 보상으로 점프력과 공격력도 바로 올라가요.'],
   ['기억에 남은 손님들','한 번 뛰어 본 분들이 친구까지 데려오더라고요. ‘같이 하면 더 재미있겠다 싶었나?’ 하는 생각이 들었어요. 제가 만든 게임을 누군가 기억했다가 친구와 함께 찾아온다는 게 정말 신기하고 벅찼어요.']
  ],
  visual:'tower'
 },
 herosquad:{
  title:'자동 편성은 어떻게 세 팀을 고를까?',
  test:['후보 45팀 · 모의 전투 169판 · 1.6초','120스테이지에서 영웅 34명을 보유한 조건으로 PC에서 한 번 측정한 결과예요. 보유 영웅과 실행 환경에 따라 판수와 시간은 달라져요.'],
  steps:[
   ['실제 전투 규칙으로 모의 전투를 반복해요','영웅 39명 중 플레이어가 보유한 영웅으로 네 명씩 팀을 짜요. 각 팀이 보스 한 명을 상대할 때, 일반 적이 몰려올 때, 지금 도전 중인 지역에서 싸울 때를 각각 시험해요. 화면을 그리는 과정은 생략하고 실제 게임과 같은 규칙으로 전투 결과를 계산해서 짧은 시간에 많은 조합을 비교할 수 있게 했어요.'],
   ['목적에 따라 최적의 조합을 찾아요','적을 쓰러뜨리는 데 걸린 시간, 전투 중 평균 체력, 팀원이 쓰러져 있던 시간을 비교해요. 성적이 좋은 조합은 한 번 더 검증한 뒤, 공격·균형·방어에 가장 잘 맞는 팀을 하나씩 추천해요. 제가 테스트했을 때는 버튼을 누른 순간부터 세 팀이 화면에 뜨기까지 1~2초 정도 걸렸어요.'],
   ['초록색 숫자만 보이더라고요','처음엔 팀을 바꾸면 1초에 주는 피해가 얼마나 늘어나는지도 표시했어요. 막상 제가 해 보니 자꾸 초록색 숫자가 가장 큰 팀만 고르게 되더라고요. 상황에 맞춰 세 팀을 골라 줘도 결국 공격력 하나만 보고 있었죠. 그래서 그 숫자를 뺐어요.'],
   ['정작 팀을 짜 보기도 전에','11월 12일에 처음 온 186명 중 97명만 팀을 짜는 단계까지 갔어요. 열 명 중 일곱 명은 3분 안에 떠났고요. 제가 좋아하는 조합의 재미를 느끼려면 처음부터 배워야 할 게 너무 많았던 거예요. 다음 게임에선 첫 싸움부터 동료가 생기게 해 보기로 했어요.']
  ],
  visual:'recommend'
 },
 heroarmy:{
  title:'첫 싸움은 잘 끝냈는데, 왜 다음 지역으로 못 갈까?',
  steps:[
   ['남겨 둔 건 세 가지였어요','용병 사냥단에서 화면 디자인과 캐릭터 모델, 기술을 쓸 때 나오는 효과만 가져왔어요. 나머지는 싸우는 법부터 동료를 모으고 키우는 법까지 새로 만들었어요. 두 게임에서 첫 동료를 만나는 과정을 나란히 놓으면 차이가 보여요.'],
   ['제가 너무 익숙했어요','로블록스에서 성장 게임을 하다 보면 허수아비나 러닝머신으로 훈련하는 경우가 많아요. 제 게임에선 허수아비 옆에 서 있으면 전투력이 올라가요. 허수아비 자체를 한 단계 올리면 같은 시간에 더 강해질 수 있고요. 저는 이걸 다들 금방 알아차릴 줄 알았어요.'],
   ['기록을 열어 봤더니','첫 지역에서 멈춘 81명 중 76명이 허수아비를 한 번도 강화하지 않았더라고요. 가만히 서서 훈련하는 것과 허수아비를 더 좋게 만드는 건 서로 다른 행동이었는데, 저는 그 차이를 놓치고 있었어요.'],
   ['직접 눌러 보게 했어요','그래서 게임을 처음 배울 때 ‘허수아비 강화’ 버튼을 직접 눌러 보게 했어요. 안내를 바꾸기 전엔 100명 중 23명 정도가 강화해 봤는데, 바꾼 뒤엔 57명 정도가 해 봤어요. 다음 지역까지 간 분들도 늘었고요.']
  ],
  visual:'army'
 },
 dubbing:{
  title:'녹음은 끝났는데, 영상을 어떻게 가져가지?',
  steps:[
   ['내 차례를 어떻게 알지?','먼저 AI로 애니메이션에서 원래 목소리만 지우고 배경 음악과 효과음은 남겨 뒀어요. 그런데 영상을 보면서 대사를 딱 맞춰 읽는 게 쉽지 않잖아요. 그래서 3, 2, 1을 세고 나면 노래방처럼 읽을 글자에 색이 차오르게 했어요. 틀려도 그 한 줄만 다시 녹음하면 돼요.'],
   ['학교 와이파이에서 막혔어요','수업이 끝나면 학생들이 자기 목소리가 들어간 영상을 가져갔으면 했어요. 휴대폰으로 QR 코드를 찍어 제 컴퓨터에서 바로 받게 해 뒀는데, 학교 와이파이에서는 제 컴퓨터와 학생들 휴대폰이 서로 연결되지 않았어요.'],
   ['이번엔 재생만 됐어요','그래서 잠깐 쓸 수 있는 인터넷 링크를 만들어서 QR 코드로 열게 했어요. 이번엔 영상이 재생되는데 어디를 눌러야 저장되는지 찾기가 어려웠어요. 결국 화면에 ‘휴대폰에 저장’ 버튼 하나만 남겼어요.'],
   ['다 같이 영상을 보던 순간','11월 26일부터 12월 2일까지 수업에서 완성한 영상만 12편이에요. 화면 속 캐릭터가 자기 목소리로 말하니까 학생들이 정말 좋아하더라고요. AI가 우리 생활을 바꿀 수 있다는 걸 제가 수업하면서 직접 느꼈어요.']
  ],
  visual:'classroom'
 },
 blackhole:{
  title:'저 배 안에는 뭐가 있을까?',
  steps:[
   ['내 배부터 고쳐야 해요','시작하자마자 내 우주선의 전원이 나가요. 캄캄한 배 안에서 소리를 따라가 고장 난 곳을 고치고, 조종석에 앉아 구조 신호가 온 배까지 직접 날아가요. 두 배의 출입구를 맞춰 붙이는 걸 ‘도킹’이라고 해요. 지금은 이 첫 도킹까지 직접 플레이할 수 있어요.'],
   ['배 한 척이 새로운 지역이에요','다음에 어디를 탐험할지 조종석 창밖을 보며 정하면 재미있을 것 같았어요. 멀리서 봤던 배에 다가가 문을 열고 들어가면 그 안이 통째로 새로운 탐험 장소가 되는 거죠.'],
   ['문을 열면 뭐가 기다릴까?','영상에선 사람이 사라진 배에 식물이 가득 자라 있어요. 들어서는 순간 식물이 일제히 이쪽을 바라봐요. 다른 배에선 주인도 없는 기계들이 여전히 일하고 있고요. 배마다 무슨 일이 있었는지 직접 알아가는 재미를 주고 싶었어요.'],
   ['다시 내 배로 돌아오면','탐험하며 주워 온 부품으로 새 장비를 만들고, 전에는 다가갈 수 없었던 블랙홀 안쪽의 배까지 가는 모습을 그리고 있어요. 도킹 이후의 탐험과 장비 제작은 앞으로 만들 부분이에요.']
  ],
  visual:'ships'
 }
}

const threadStories={
 reel:{
  title:'달리던 고슴도치가 갑자기 멈춘다면?',
  intro:'고슴도치가 저한테 달려오다가 쓰러지는 순간을 생각해 봤어요. 한창 달리던 녀석이 그 자리에 뚝 멈추면 어색하잖아요. 그래서 가만히 있을 땐 제자리에 주저앉고, 달리던 중에는 바닥을 미끄러져 지나가게 했어요.',
  detail:'영상 끝에 두 장면을 절반 속도로 나란히 붙여 봤어요. 앞부분의 마을은 Unity에서 카메라를 움직여 찍었고, 이동과 전투는 제가 직접 플레이한 장면이에요.'
 },
 cast:{
  title:'이불을 둘둘 말면 곰이 돼요',
  role:'인형과 소품 제작 · Blender · 개발 중',
  intro:'봉제 인형들이 사는 세상이라면 주변에서 흔히 보는 물건도 캐릭터가 될 수 있겠다 싶었어요. 단추로 거미를 만들고, 둘둘 말린 이불로 곰을 만든 이유예요.',
  detail:'제가 Blender에서 찍은 영상이에요. 앞에서는 토끼가 왼손으로 실을 뽑고, 토끼나방이 날개를 펴요. 마지막에 이불곰을 옆에서 보면 어깨에 이불이 돌돌 말려 있는 게 보여요.'
 }
}

// Real assets are unchanged. The two contact sheets are framed in the page.
function recordPhoto(file,caption,type=''){
 const src=mediaUrl(file.includes('/')?file:'record/'+file)
 return '<figure class="proof"><div class="frame '+type+'"><img src="'+src+'" alt="'+caption+'"></div><figcaption>'+caption+'</figcaption></figure>'
}
function projectMedia(key){
 if(key==='herosquad')return recordPhoto('team.png','처음 만들었던 추천 화면이에요. 왼쪽 팀 아래에 초록색 숫자가 보여요.','team')
 if(key==='dubbing')return recordPhoto('class.png','오른쪽엔 친구들 대본이, 아래엔 지금 읽을 대사가 나와요.')
 return ''
}
const recordPlot=(label,values,max,unit)=>'<figure class="record-plot"><figcaption>'+label+'</figcaption>'+values.map(([name,count])=>'<div><span>'+name+'</span><i><u style="width:'+100*count/max+'%"></u></i><b>'+count+unit+'</b></div>').join('')+'</figure>'
function recordFigure(mode){
 const photo=recordPhoto
 const compare=(a,b)=>'<div class="path-compare">'+[a,b].map(([label,...parts])=>'<div><b>'+label+'</b>'+parts.map(t=>'<span>'+t+'</span>').join('')+'</div>').join('')+'</div>'
 switch(mode){
 case 'weave':return '<div class="proofs">'+photo('manta.png','처음 마음에 든 AI 그림 20번','manta')+photo('wool.jpg','복슬복슬한 양모로 만든 3D 가오리')+photo('knit.jpg','코바늘로 짠 듯한 3D 가오리')+'</div>'
 case 'tower':return '<div class="paired-plots">'+recordPlot('1분 안에 떠난 사람',[['광장',27],['연습 탑',6]],30,'%')+recordPlot('첫 환생까지 해 본 사람',[['광장',5],['연습 탑',13]],30,'%')+'</div>'
 case 'recommend':return '<div class="target-teams">'+[['공격','보스를 빨리 잡고 싶을 때'],['균형','버티면서 공격하고 싶을 때'],['방어','오래 살아남고 싶을 때']].map(([type,goal])=>'<div><b>'+type+'</b>'+goal+'</div>').join('')+'</div>'
 case 'army':return compare(['용병 사냥단','영웅 뽑기','팀 짜기','함께 싸우기'],['용병 군대 키우기','혼자 싸우기','이긴 상대가 내 편','함께 싸우기'])
 case 'classroom':return compare(['녹음','배역 선택','한 줄씩 녹음','장면 완성'],['가져가기','QR 코드 스캔','저장 버튼','휴대폰에 영상 저장'])
 case 'ships':return '<div class="proofs">'+photo('shots/bh-repair','직접 플레이 · 내 배 고치기')+photo('shots/bh-dock','직접 플레이 · 첫 도킹')+photo('shots/bh-flora','앞으로 만들 장면 · 식물에 잠긴 배')+'</div>'
 }
}
function mountRecord(key){
 if(journal.classList.contains('at-table'))return
 const info=planningRecords[key]
 const section=document.createElement('section')
 section.className='process'
 section.tabIndex=-1
 section.setAttribute('aria-labelledby','process-title')
 const step=([title,copy])=>'<div class="paper-step"><h6>'+title+'</h6><p>'+copy+'</p></div>'
 const after=[recordFigure(info.visual),'','','']
 if(key==='trampoline'){
   after[1]=after[0]
   after[0]=resultsTable(key)
 }
 if(key==='heroarmy')after[3]=resultsTable(key)
 if(key==='herosquad'){
   after[1]=after[0]
   after[0]='<aside class="estimate"><b>'+info.test[0]+'</b>'+info.test[1]+'</aside>'
   after[3]='<div class="intake">'+recordPlot('11월 12일 처음 온 186명 중 여기까지 해 본 사람',[['걷기',117],['영웅 10번 뽑기',104],['팀 짜기',97],['첫 안내 끝내기',53]],186,'명')+'</div>'
 }
 if(key==='dubbing')after[3]='<aside class="estimate"><b>참여 학생 약 300명</b>11월 17일부터 12월 11일까지 평일 19일 동안 하루 16명씩 수업한 걸로 계산한 인원이에요.</aside>'
 const idx=projectKeys.indexOf(key)
 const next=noteWorks[idx+1]
 section.innerHTML='<div class="byline">구자홍의 기획 기록　/　0'+(idx+1)+'</div>'+
  '<h5 id="process-title">'+info.title+'</h5>'+
  info.steps.map((s,i)=>step(s)+after[i]).join('')+
  '<div class="paper-nav"><button type="button" data-up>↑ 맨 위로</button>'+
  (next?'<button type="button" data-forward>다음 기록　'+next[1]+' →</button>':'')+'</div>'
 entry.append(section)
 const jump=journal.querySelector('[data-process]')
 const header=journal.querySelector('header')
 const atRecord=()=>section.getBoundingClientRect().top<=header.getBoundingClientRect().bottom+3 || journal.scrollTop>0 && journal.scrollHeight-journal.scrollTop-journal.clientHeight<2
 const goUp=()=>{journal.scrollTop=0;jump.focus({preventScroll:true})}
 jump.onclick=()=>{
   if(atRecord()){goUp();return}
   entry.querySelector('video')?.pause()
   journal.scrollTop+=section.getBoundingClientRect().top-header.getBoundingClientRect().bottom
   section.focus({preventScroll:true})
 }
 journal.onscroll=()=>{jump.textContent=atRecord()?'작품 소개 ↑':'기획 기록 ↓'}
 jump.textContent='기획 기록 ↓'
 section.querySelector('[data-up]').onclick=goUp
 if(next)section.querySelector('[data-forward]').onclick=()=>{showNote(next[0]);jump.focus({preventScroll:true})}
}

// A small, optional index. The game itself keeps the original title, kitchen and course sequence.
const byID=id=>document.getElementById(id)
const journal=byID('notes'), entry=byID('entry'),contents=byID('contents'),sample=byID('sample')
const dishes=[...COURSE,DESSERT]
// This is the project index in both the opening and the receipt.
const noteWorks=[
 ['threadbare','THREADBARE','시작은 가오리 한 마리였어요','1인칭 슈팅 게임 · 이동과 전투 기획 · Unity · 개발 중',
 'AI로 이런저런 콘셉트 아트를 뽑다가 이 가오리가 너무 예뻐서 AI한테 물어봤어요. “혹시 너 이거 만들 수 있어?”',
 'AI가 3D로 만들어 준 가오리를 보니 제가 좋아했던 그 느낌이 그대로 살아 있더라고요. 그때 ‘이런 인형들이 사는 세상을 게임으로 만들면 되겠다’는 확신이 들어서 개발을 시작했어요.'],
 ['trampoline','트램펄린 타워','설명 없이도 바로 해 볼 수 있는 게임','점프 규칙 기획 · 두 가지 시작 방식 비교 · 운영',
 '로블록스에서 인기 있는 게임을 정말 많이 해 봤어요. 해외 커뮤니티까지 찾아다니며 사람들이 어떤 순간에 재미를 느끼는지도 살펴봤죠.',
 '제가 눈여겨본 건 긴 설명 없이도 바로 따라 할 수 있는 게임들이었어요. 트램펄린만 봐도 한 번 뛰어 보고 싶잖아요. 거기에 착지할 때 타이밍을 맞추면 벽까지 뚫고 올라가는 재미를 더했어요.', 'bounce','점프 체험','착지할 때 노란 불에 맞춰 눌러 보세요. 점프하는 느낌을 짧게 체험할 수 있어요.'],
 ['herosquad','용병 사냥단','왜 좋은 조합은 늘 게임 밖에서 배울까?','영웅 조합 기획 · 자동 편성 기능 제작 · 이용 기록 분석',
 '‘방금 뽑은 영웅을 누구랑 같이 써야 하지?’ 제가 좋아하던 수집형 게임에선 게임 안의 정보만으로 답을 찾기가 어려웠어요. 결국 하던 게임을 잠깐 멈추고 커뮤니티에 올라온 공략을 찾아보곤 했죠.',
 '자동 편성을 눌러도 공격력이 높은 순서대로 영웅을 골라 주는 경우가 많았어요. 그 숫자만으론 서로의 기술이 얼마나 잘 맞는지 알기 어렵잖아요. 그래서 용병 사냥단에선 버튼 한 번으로 내 영웅들을 여러 팀으로 조합해 미리 싸워 보고, 그 결과로 팀을 추천하도록 만들었어요.'],
 ['heroarmy','용병 군대 키우기','방금 싸운 적이 내 편이 된다면?','전투와 성장 방식 기획 · 첫 플레이 안내 개선',
 '제가 먼저 만든 용병 사냥단에서는 영웅을 뽑고 팀을 짠 뒤에야 함께 싸울 수 있었어요. 저는 이 정도는 다들 쉽게 익히실 거라고 생각했는데, 첫 팀도 못 짜 보고 떠나는 분들이 많았죠.',
 '그래서 순서를 바꿨어요. 이번엔 게임을 시작하자마자 직접 싸워요. 첫 싸움에서 이기면 방금까지 나를 공격하던 영웅이 내 옆에 서서 다음 적을 같이 잡아 줘요.'],
 ['dubbing','교실 더빙 프로그램','마이크 하나로 반 전체가 연기할 수 있을까?','연기 수업 기획 · 더빙 프로그램 제작 · Godot',
 '저는 뮤지컬을 전공했고, 진로교육원에서 학생들에게 연기와 노래를 가르쳤어요. 수업 시간에 다 같이 연기를 해 보고 싶었는데 교실에 쓸 만한 장비가 컴퓨터 한 대와 마이크 하나뿐이었어요.',
 '애니메이션 한 장면을 골라 배역을 나누면 어떨까 싶었어요. 한 사람씩 마이크 앞에서 자기 대사를 녹음하고, 마지막에 다 같이 우리가 연기한 장면을 보는 거죠. 그걸 수업 시간 안에 할 수 있게 직접 프로그램을 만들었어요.'],
 ['blackhole','SHIPGRAVE','우주에서 가장 강렬한 첫인상은 뭘까?','우주 생존 게임 · Unity · 첫 도킹까지 구현',
 '우주를 배경으로 정하고 나서 제일 먼저 생각한 건 게임을 켰을 때 보일 첫 장면이었어요. 우주에서 블랙홀만큼 강렬한 게 또 있을까 싶었죠.',
 '블랙홀에 끌려온 우주선들이 잔뜩 떠 있고, 그중 한 척에서 구조 신호가 와요. 그런데 배 안에 살아 있는 사람은 한 명도 없어요. 대체 누가 신호를 보낸 걸까요?','ship','전원 복구 체험','스위치를 눌러 꺼진 전원 세 개를 켜 보세요.']
]
const projectKeys=noteWorks.map(row=>row[0])
const playResults={
 trampoline:[['시작한 곳','처음 온 사람','평균 플레이 시간'],['광장','77명','3.1분'],['연습 탑','71명','6.4분']],
 heroarmy:[['해 본 사람의 비율','바꾸기 전','바꾼 뒤'],['허수아비 강화','23%','57%'],['다음 지역 도착','24.5%','33%']]
}
function resultsTable(key){
 const rows=playResults[key]
 if(!rows)return ''
 return '<table class="comparison"><caption>'+(key==='trampoline'?'11월 15일에 처음 온 분들은 얼마나 오래 놀았을까요?':'처음에 허수아비를 강화해 보도록 안내한 뒤의 변화')+'</caption>'+
   rows.map((row,i)=>'<tr>'+row.map((text,j)=>i&&j?'<td>'+text+'</td>':'<th scope="'+(i?'row':'col')+'">'+text+'</th>').join('')+'</tr>').join('')+'</table>'
}
const notesGames=gamesForNotes()
let selectedNote='threadbare',leaveMini=null,courseChoice='',chooseCourse=null
function noteFX(freq,len=.2,type='sine',v=.05){
 const c=sfx.ctx
 if(!c||!settings.music)return
 const o=c.createOscillator(),g=c.createGain()
 o.type=type;o.frequency.value=freq;g.gain.value=v
 g.gain.exponentialRampToValueAtTime(.001,c.currentTime+len)
 o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+len)
}
function beginNow(part){
 if(!chooseCourse)return
 sfx.unlock()
 chooseCourse(part)
 journal.close()
}
const caseList=COURSE.find(d=>d.key==='roblox').cases
const allRows=[...dishes,...caseList]
const filmKeys=['blackhole','threadbare']
const sceneIndex={
 reel:{kind:'마을과 전투',duration:'0:24',cuts:[
   [0,'시계탑 마을','tb-roof'],[3.4,'실로 날기','tb-hook'],[16.82,'고슴도치의 반응','tb-skid']]},
 cast:{kind:'모델과 동작',duration:'0:20',cuts:[
   [4.5,'토끼나방','tb-moth'],[12.25,'단추거미','tb-spider'],[15.25,'이불곰','tb-bear']]},
 blackhole:{kind:'콘셉트 트레일러',duration:'1:30',cuts:[
   [22.2,'내 배 고치기','bh-repair'],[30,'첫 도킹','bh-dock'],[42,'식물에 잠긴 배','bh-flora']]},
 threadbare:{kind:'개발 중인 게임 플레이',duration:'0:13',cuts:[
   [3.7,'실로 날기','tb-hook'],[7.7,'적에게 다가가기','tb-dash'],[10,'돌진 직전','tb-line']]}
}
let resumePlate=null
function showFilm(key,label,role,headline,d,a,b,go,act){
 const info=sceneIndex[d.variant||key]
 const time=t=>'0:'+String(Math.floor(t)).padStart(2,'0')
 entry.innerHTML='<div class="film-title"><h3>'+label+'</h3><span>'+role+'</span></div>'+
   '<div class="screening"><video playsinline preload="metadata" aria-label="'+label+' '+info.kind+'"></video>'+
   '<button type="button" class="curtain" aria-label="'+label+' '+info.kind+' 재생"><span>'+info.kind+' <small>'+info.duration+'</small></span></button></div>'+
   '<div class="scene-cuts" role="group" aria-label="원하는 장면부터 재생">'+info.cuts.map(([t,title,img])=>
   '<button type="button" data-cue="'+t+'" aria-label="'+title+'부터 재생"><img alt="" src="'+mediaUrl('shots/'+img)+'"><span>'+title+'</span><small>'+time(t)+'</small></button>').join('')+'</div>'+
   '<div class="film-story"><h4>'+headline+'</h4>'+
   (key==='threadbare'&&!d.variant?'<div class="first-sketch"><img src="'+mediaUrl('record/manta.png')+'" alt="AI로 그린 20번 원화 속 남색 털실 가오리"></div>':'')+
   '<p>'+a+'</p><p>'+b+'</p></div>'+
   '<footer>'+(go?'<button class="begin" data-jump="'+key+'">이 접시부터 보기</button>':'')+
   (act?'<button data-play>'+act+'</button>':'')+'</footer>'
 const movie=entry.querySelector('video'),curtain=entry.querySelector('.curtain')
 curtain.style.backgroundImage='linear-gradient(0deg,#000b 0%,transparent 33%),url("'+mediaUrl(d.poster)+'")'
 const cuts=Array.from(entry.querySelectorAll('[data-cue]'))
 const start=t=>{
   if(!movie.isConnected)return
   movie.currentTime=t
   movie.play().catch(()=>{if(movie.paused)curtain.hidden=false})
 }
 curtain.onclick=()=>start(0)
 movie.addEventListener('play',()=>{movie.controls=true;curtain.hidden=true})
 movie.addEventListener('ended',()=>{
   if(d.variant==='reel'&&journal.open&&movie.isConnected){
     const volume=movie.volume,muted=movie.muted
     showNote('threadbare','cast')
     const next=entry.querySelector('video')
     next.volume=volume;next.muted=muted
     next.play().catch(()=>{})
   }else{movie.controls=false;curtain.hidden=false}
 })
 movie.ontimeupdate=()=>{
   const t=movie.currentTime
   cuts.forEach((btn,i)=>btn.classList.toggle('watching',!movie.ended&&t>=Number(btn.dataset.cue)&&t<(i+1<cuts.length?Number(cuts[i+1].dataset.cue):(key==='blackhole'?49.8:movie.duration))))
 }
 for(const btn of cuts)btn.onclick=()=>start(Number(btn.dataset.cue))
 if(key==='threadbare'){
   const nav=document.createElement('nav')
   nav.className='tb-takes'
   nav.setAttribute('aria-label','THREADBARE 영상 선택')
   for(const [k,caption] of [['threadbare','실로 날기'],['reel','마을과 전투'],['cast','인형과 동작']]){
     const bt=document.createElement('button')
     bt.type='button';bt.textContent=caption;bt.dataset.take=k
     bt.setAttribute('aria-pressed',String((d.variant||key)===k))
     bt.onclick=()=>{
       if(k!==(d.variant||key)){
         showNote('threadbare',k)
         entry.querySelector('[data-take="'+k+'"]').focus({preventScroll:true})
       }
       entry.querySelector('video')?.play().catch(()=>{})
     }
     nav.append(bt)
   }
   entry.querySelector('.film-title').append(nav)
 }
}
let quietForVideo=false
function restoreDining(){
 if(quietForVideo){quietForVideo=false;music.setOn(settings.music)}
}
function stopNote(){
 const movie=entry.querySelector('video')
 if(movie){movie.onplay=movie.onpause=movie.onvolumechange=movie.onended=null;movie.pause()}
 restoreDining()
}
function showNote(key,variant=''){
 const grouped=caseList.some(d=>d.key===key)
 const film=filmKeys.includes(key)
 selectedNote=key
 for(const b of contents.querySelectorAll('button'))b.setAttribute('aria-current',String(b.dataset.part===key))
 stopNote()
 let [id,label,headline,role,a,b,mini,act,hint]=noteWorks.find(r=>r[0]===key)
 let d=allRows.find(o=>o.key===id)
 if(key==='threadbare'&&['reel','cast'].includes(variant)){
  d={...d,variant,poster:'show/'+variant+'.webp',video:'show/'+variant+'.mp4'}
  const take=threadStories[variant]
  headline=take.title
  role=take.role||role
  a=take.intro
  b=take.detail
 }
 const go=!!chooseCourse
 journal.classList.toggle('cinema',film)
 if(film){
   showFilm(key,label,role,headline,d,a,b,go,act)
 }else{
   const counts=grouped?'<span class="note-visits">누적 방문 '+d.card.people.count.toLocaleString('ko-KR')+'회 · 12월 14일 기준</span>':''
   entry.innerHTML='<div class="work-heading"><h3>'+label+'</h3>'+counts+'</div><span class="minor">'+role+'</span>'+
     '<div class="work-body">'+(d.video?'<video playsinline loop controls aria-label="'+label+' 영상"></video>':projectMedia(key))+
     '<div class="work-copy"><h4>'+headline+'</h4><p>'+a+'</p><p>'+b+'</p></div></div><footer>'+
     (go?'<button class="begin" data-jump="'+key+'">'+(grouped?'이 게임부터 보기':'이 접시부터 보기')+'</button>':'')+
     (mini?'<button data-play>'+act+'</button>':'')+
     (d.link?'<a rel="noopener noreferrer" target="_blank" href="'+d.link.href+'">로블록스에서 열기 ↗</a>':'')+'</footer>'
 }
 mountRecord(key)
 const v=entry.querySelector('video')
 if(v){
   if(!film)v.poster=mediaUrl(d.poster)
   // The two silent Roblox loops leave the restaurant soundtrack alone.
   v.defaultMuted=!film
   v.muted=!film
   v.volume=1
   v.src=mediaUrl(d.video)
   v.onplay=v.onvolumechange=()=>{if(film&&!v.paused&&!v.muted&&v.volume>0){quietForVideo=true;music.setOn(false)}else restoreDining()}
   v.onpause=restoreDining
   v.addEventListener('ended',restoreDining)
   if(!film&&!reduceMotion())v.play().catch(()=>{})
 }
  if(mini)entry.querySelector('[data-play]').onclick=()=>{
   sfx.unlock();v?.pause()
   byID('mini-title').textContent=act
   byID('mini-helper').textContent=hint
   sample.showModal()
   leaveMini=notesGames[mini](byID('mini-view'),noteFX,()=>{})
  }
 journal.scrollTop=0
}
function openNotes(atTable=false){
 if(journal.open)return
 const tableFilm=atTable===true&&filmKeys.includes(selectedNote)
 journal.classList.toggle('at-table',tableFilm)
 byID('notes-label').textContent=tableFilm?(selectedNote==='threadbare'?'THREADBARE　·　플레이 영상':'SHIPGRAVE　·　콘셉트 트레일러'):'구자홍의 작업 노트'
 const closeButton=journal.querySelector('[data-dismiss]')
 closeButton.textContent=tableFilm?'식탁으로　×':'닫기　×'
 closeButton.setAttribute('aria-label',tableFilm?'식탁으로 돌아가기':'작업 노트 닫기')
 const playing=dishVideo.el.querySelector('video')
 resumePlate=dishVideo.shown&&playing&&!playing.paused?playing:null
 resumePlate?.pause()
 byID('settings').hidden=true;byID('gear').classList.remove('open')
 if(!contents.children.length){
  for(const key of projectKeys){
   const d=allRows.find(row=>row.key===key)
   const b=document.createElement('button')
   b.dataset.part=key
   const icon=document.createElement('img')
   icon.alt='';icon.src=window.__EMBED[d.icon]
   b.append(icon,d.name)
   contents.append(b)
   b.onclick=()=>showNote(key)
  }
  const p=document.createElement('p')
  p.textContent='어떤 재미를 줄지, 그걸 어떤 규칙으로 만들지 직접 정하고 플레이해 봤어요. 코드를 짜고 그림을 그릴 때는 Claude와 ChatGPT의 도움을 받았어요.'
  contents.append(p)
 }
 showNote(selectedNote);journal.showModal()
}
sample.onclose=()=>{leaveMini?.();leaveMini=null;byID('mini-view').replaceChildren()}
function leaveJournal(){
 journal.onscroll=null
 journal.querySelector('[data-process]').onclick=null
 stopNote();entry.replaceChildren()
 if(resumePlate&&dishVideo.shown&&!reduceMotion())resumePlate.play().catch(()=>{})
 resumePlate=null
}
journal.onclose=()=>{if(!journal.open)leaveJournal()}
function dismissNote(el){
 if(el===journal)leaveJournal()
 el.close()
}
for(const el of [journal,sample]){
 el.addEventListener('pointerdown',e=>e.stopPropagation())
 el.addEventListener('keydown',e=>e.stopPropagation())
 el.querySelector('[data-dismiss]').onclick=()=>dismissNote(el)
 el.onclick=e=>{
  if(e.target===el){const r=el.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismissNote(el)}
  else if(e.target.closest('[data-jump]'))beginNow(e.target.closest('[data-jump]').dataset.jump)
 }
}
byID('work-index').onclick=openNotes
byID('mid-notes').onclick=openNotes
const titleWatcher=new MutationObserver(()=>{
 if(startEl.classList.contains('gone')){
  startEl.inert=true
  byID('landtip').hidden=false
  titleWatcher.disconnect()
 }
})
titleWatcher.observe(startEl,{attributes:true,attributeFilter:['class']})

function gamesForNotes(){
function bounce(root,fx,done){
  const cv=document.createElement("canvas"), g=cv.getContext("2d",{alpha:false});
  cv.width=384;cv.height=216;cv.tabIndex=0;
  cv.setAttribute("role","button");
  cv.setAttribute("aria-label","쿠키 세 층 깨기. 누르거나 스페이스 키로 시작하세요.");
  cv.style.cssText="width:100%;height:100%;display:block;image-rendering:pixelated;cursor:pointer;touch-action:none;outline-offset:-4px;user-select:none;-webkit-tap-highlight-color:transparent";
  root.append(cv);
  const W=384,H=216,X=192,Y=164,L=111,period=1.32;
  const ink="#19283f",white="#fff7da",gold="#ffce4e",teal="#288493",dark="#34516c";
  const round=Math.round, sin=Math.sin, pi=Math.PI,clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=t=>(t=clamp(t),t*t*(3-2*t));
  function rect(x,y,w,h,c){
    g.fillStyle=c; g.fillRect(round(x),round(y),round(w),round(h));
  }
  function box(x,y,w,h,c,b=2){
    rect(x+b,y,w-2*b,h,c);rect(x,y+b,w,h-2*b,c);
  }
  function text(s,x,y,size,c=white){
    g.font=size+'px NeoDunggeunmo, monospace';g.fillStyle=c;
    g.textBaseline="middle";g.textAlign="center";g.fillText(s,round(x),round(y));
  }
  function sparkle(x,y,r,c){
    rect(x-r,y,r*2+1,1,c);rect(x,y-r,1,r*2+1,c);
    if(r>2)rect(x-1,y-1,3,3,c);
  }
  let seed=5689;
  const random=()=>((seed=(seed*16807)%2147483647)/2147483647);
  const blocks=Array.from({length:3},(_,j)=>{
    let list=[];
    for(let x=-4;x<=W;){
      const w=12+Math.floor(random()*19)+j*6,y=round(115+j*28+random()*42-14*Math.abs(x-X)/X);
      const windows=[];
      for(let i=3;i<w-3;i+=5)for(let k=4;k<120;k+=7)if(random()<.37)windows.push([i,k,random()<.25]);
      list.push({x,w,y,windows,a:random()});x+=w+1;
    }
    return list;
  });
  const stars=Array.from({length:48},()=>[random()*W,random()*118,random()*pi*2]);
  function sky(up){
    let c=g.createLinearGradient(0,0,0,174);
    c.addColorStop(0,"#246d99");c.addColorStop(.42,"#52c4c9");c.addColorStop(.77,"#ffda93");c.addColorStop(1,"#ff947b");
    rect(0,0,W,H,c);
    for(const [x,y,p] of stars){
      let v=sin(clock*2+p);
      if(v>.76)sparkle(x,y,2,"#fefbcc");
      else if(v>.08)rect(x,y,1,1,"#c7f6dc");
    }
    let sy=100+up*.095;
    for(let h=-30;h<=30;h+=2){
      const a=round(Math.sqrt(900-h*h));
      if(h>12&&h%6===0)continue;
      rect(309-a,sy+h,2*a,2,h>12?"#ffe0a0":"#ffefb4");
    }
    for(let i=0;i<7;i++){
      const x=round((560+85*i-clock*(2+i*.41))%560)-80,y=36+i*13+up*.086;
      box(x+4,y,69,5,"#fbe9be");box(x+19,y-6,32,9,"#fbe9be");
      box(x+27,y-10,16,6,"#fff6cd");rect(x,y+3,73,2,"#efb895");
      rect(x+34,y+8,52,2,"#ffe4b0");
    }
    for(let j=0;j<3;j++){
      const col=["#7e9dac","#517d92","#31566f"][j];
      const shade=["#728a9e","#496784","#243c5a"][j];
      for(const b of blocks[j]){
        const {x,w,a}=b, y=b.y+up*(j+1)*.037;
        if(a>.6){
          rect(x+4,y-6,w/3,7,col);rect(x+6,y-15,1,10,col);
          rect(x+5,y-16,3,2,sin(clock*3+a)>.1?"#ff8965":"#ffdda1");
        }
        rect(x,y,w,120,col);rect(x+w-6,y,6,120,shade);
        rect(x,y,w,2,j===2?"#faac80":"#eab390");
        for(const [i,k,on] of b.windows)if(k+y<H)rect(x+i,y+k,3,3,on?"#ffd687":shade);
      }
    }
    // Two tiled towers frame the moving launch pad.
    for(let side=0;side<2;side++){
      g.save();if(side){g.translate(W,0);g.scale(-1,1)}
      for(let i=-1;i<=4;i++){
        let y=i*L+35+up%L;
        rect(0,y,16,L,ink);rect(0,y,12,L,"#394979");
        for(let k=0;k<10;k++)rect(0,y+10*k+8,10,1,"#526196");
        rect(0,y-4,21,10,ink);rect(0,y-2,19,5,"#e16954");rect(0,y-2,19,2,"#ffc173");
        for(let k=0;k<4;k++)rect(4,y+18+k*17,4,9,"#ffd790");
        // Candy stripe awnings.
        for(let k=0;k<5;k++){
          rect(k*6,y+6,6,8,"#222f4c");rect(k*6,y+4,6,8,k%2?"#fcf0bc":"#fb7157");
          rect(k*6,y+4,6,2,k%2?"#fff7d5":"#ffad72");
        }
      }
      g.restore();
    }
  }
  const icing=[["#e06069","#ff99a5"],["#34977f","#77efbe"],["#7750a7","#c399fa"]];
  function cookie(y,j){
    const [shadow,light]=icing[j],x=119;
    box(x-2,y-1,150,22,"#4c3243",4);
    box(x,y+1,146,18,"#af5232",3);
    box(x,y,146,16,"#ef9c42",3);rect(x+3,y+4,140,4,"#ffd279");
    for(let i=0;i<12;i++){
      const xx=x+i*12+2;
      rect(xx,y+9+(i%3)*2,4,3,"#79383b");rect(xx,y+9+(i%3)*2,3,1,"#af5232");
      rect(xx+6,y+12-i%4,3,2,"#ffda8b");
      rect(xx+1,y+15,6,2,"#dc7439");
    }
    box(x,y,146,7,shadow);box(x,y-2,146,7,light);
    for(let i=0;i<10;i++){
      let xx=x+5+i*14;
      box(xx,y+2,7,i%2?6:9,shadow);
      box(xx,y+1,6,i%2?5:8,light);
      rect(xx+2,y-1,6,2,"#fff0c8");rect(xx+9,y+2,2,2,i%2?gold:"#704770");
    }
    for(let i=0;i<2;i++)sparkle(X+(i?87:-87),y+9,3+round(sin(5*clock)),white);
  }
  function pad(y,amt,lit){
    if(amt<=0)return;
    let half=round(55*amt),x=X-half,w=2*half;
    if(lit){
      let halo=g.createLinearGradient(0,y-33,0,y);
      halo.addColorStop(0,"rgba(255,246,122,0)");halo.addColorStop(1,"rgba(255,238,83,.88)");
      rect(x,y-33,w,34,halo);
    }
    rect(x+4,y+7,w-8,12,ink);rect(x+7,y+8,w-14,9,teal);
    for(let i=0;i<w-16;i+=11){
      rect(x+i+9,y+9,3,4,"#71cec0");rect(x+i+12,y+13,3,4,"#71cec0");
    }
    box(x-2,y-2,w+4,12,ink,3);box(x,y,w,7,lit?gold:"#df5340");
    rect(x+4,y,w-8,2,lit?"#fffcc8":"#ffb964");
    for(let k=0;k<2;k++){
      let xx=k?x+w-17:x+6;
      rect(xx,y+1,11,5,white);rect(xx+3,y+1,5,5,"#ed7b46");
      if(amt===1&&mode==="play"){
        let b=k?x+w+17:x-17;
        for(let m=0;m<2;m++){
          let yy=y-19-m*10+(lit?0:round(3*sin(7*clock)));
          for(let i=0;i<5;i++){
            rect(b-8+i*2,yy+i,17-i*4,4,ink);
          }
          for(let i=0;i<4;i++)rect(b-6+i*2,yy+i+1,13-i*4,2,lit?gold:white);
        }
      }
    }
    rect(X-w*.22,y,w*.44,3,lit?"#fffdc2":"#8cf0da");
  }
  // Each pixel is a small sprite cell. The paws and tail move independently.
  const sprite=[
    ".....#####.....",
    "...##wwwww##...",
    "..#wwwwwwwww#..",
    "..#wwwwwwwww#..",
    "...#swswsws#...",
    ".##sssssssss##.",
    ".#o#wwwwwww#o#.",
    ".#op#ooooo#po#.",
    ".#oooaoaoaooo#.",
    "#ooo#ooooo#ooo#",
    "#ooo#ooooo#ooo#",
    "#opowww#wwwopo#",
    ".#owww#o#wwwo#.",
    "..##wwwwwww##..",
    "...#rrrrrrr#...",
    "...#woowwow#...",
    "...#ww#ww#w#...",
    "...#swwwwww#...",
    "....#######...."
  ];
  const colors={"#":"#402437",w:"#fff9e0",o:"#ffa54a",a:"#d8642a",s:"#acd7d9",r:"#ef494a",p:"#ff8672"};
  function cat(y,stretch){
    g.save();g.translate(X,round(y));g.scale(1/Math.sqrt(stretch),stretch);
    const t=round(2*sin(clock*8)),flying=mode==="fly";
    box(10,-10,10,7,colors["#"]);box(16,-15+t,7,10-t,colors["#"]);
    rect(11,-8,9,3,colors.o);rect(18,-13+t,3,7-t,colors.o);rect(18,-13+t,3,3,white);
    for(let i=0;i<2;i++){
      let x=i?5:-10,b=i?9:-16;
      box(x-2,-5,9,6,colors["#"],1);rect(x,-4,5,3,colors.o);
      box(b,-14-(flying?5:0),8,9,colors["#"],2);rect(b+2,-12-(flying?5:0),4,5,white);
    }
    for(let row=0;row<sprite.length;row++){
      for(let col=0;col<15;col++){
        const key=sprite[row][col];
        if((row===9||row===10)&&(col===4||col===10)&&(clock%3.1<.12||flying)){
          rect(col*2-15,row*2-41,2,2,colors.o);continue;
        }
        if(colors[key])rect(col*2-15,row*2-41,2,2,colors[key]);
      }
    }
    if(clock%3.1<.12||flying)for(const x of [-8,4]){
      rect(x,-21,5,2,colors["#"]);if(flying)rect(x+1,-23,3,2,colors["#"]);
    }
    g.restore();
  }
  let mode="idle",t=0,clock=0,score=0,miss=0,impact=0,caught=0,wasHit=false,played=false;
  let particles=[],raf,alive=true,last=0,noise=0;
  const phase=()=>((t/period+.5)%1);
  const height=u=>4*u*(1-u)*43;
  const ready=()=>phase()>.745||phase()<.19;
  function burst(x,y,count,palette,scale){
    for(let i=0;i<count;i++)particles.push({
      x:x+(random()-.5)*scale,y,vx:random()*210-105,vy:-30-random()*146,
      life:.52+random()*.42,c:palette[i%palette.length],s:2+round(random()*4),star:i%5===0
    });
  }
  function input(){
    if(root.closest("[inert]")||!alive)return;
    if(mode==="idle"||mode==="won"){
      score=miss=impact=t=0;particles=[];mode="play";
      cv.setAttribute("aria-label","착지 직전 노란 불이 켜질 때 눌러 점프하세요.");
      fx(440,.1,"sine",.05);
    }else if(mode==="play"){
      if(ready()){
        caught=height(phase());mode="load";miss=t=0;
        fx(200,.1,"triangle",.065);
      }else if(miss<=0){
        miss=.29;fx(145,.06,"triangle",.03);
      }
    }
  }
  function key(ev){
    if(root.closest("[inert]")||ev.ctrlKey||ev.altKey||ev.metaKey)return;
    if(!(ev.code==="Space"||ev.key===" "||(ev.key==="Enter"&&ev.target===cv)))return;
    if(ev.target!==cv&&ev.target.closest?.('button,input,select,textarea,a,[contenteditable="true"],[role=button],dialog'))return;
    ev.preventDefault();ev.stopPropagation();
    if(!ev.repeat)input();
  }
  function pointer(ev){
    if(ev.button!==0||!ev.isPrimary)return;
    ev.preventDefault();ev.stopPropagation();cv.focus({preventScroll:true});input();
  }
  function click(ev){ev.stopPropagation();if(ev.detail===0)input()}
  function frame(now){
    if(!alive)return;
    raf=requestAnimationFrame(frame);
    const dt=last?Math.min(.048,(now-last)/1000):0; last=now;
    if(root.closest("[inert]"))return;
    clock+=dt;miss-=dt;noise=Math.max(0,noise-dt);
    if(impact>0)impact-=dt;else t+=dt;
    let y=Y,stretch=1,up=score*L,lit=false,pady=Y;
    if(mode==="load"&&t>.135){
      t=0;mode="fly";wasHit=false;
      burst(X,Y,19,[white,gold,"#6cfff6"],55);fx(540,.17,"triangle",.078);
    }
    if(mode==="fly"&&t>=.86){
      if(score===3){
        mode="won";t=0;fx(1046,.38,"sine",.05);
        burst(X,62,50,[gold,white,"#fa8890","#89f9bd"],250);
        cv.setAttribute("aria-label","쿠키 세 층 성공! 다시 도전하려면 누르세요.");
        if(!played){played=true;done();if(!alive)return}
      }else{
        mode="play";t=period*.5;fx(314,.1,"sine",.05);
      }
    }
    const stage=mode==="fly"&&wasHit?score-1:score;
    let progress=0;
    if(mode==="idle")y=Y-8-11*Math.abs(sin(clock*3));
    if(mode==="play"){
      y=Y-height(phase());lit=ready();stretch=.84+.16*smooth((Y-y)/11);
    }
    if(mode==="load"){
      let u=clamp(t/.12);y=Y-caught*(1-u)+6*u;stretch=1-.32*u;pady=Y+6*u;lit=true;
    }
    if(mode==="fly"){
      let u=clamp(t/.86);
      progress=smooth((u-.22)/.66);up=(stage+progress)*L;
      y=Y-L*u-4*70*u*(1-u)+progress*L;
      stretch=1+.18*(1-smooth(u/.48));
      if(!wasHit&&y<=Y-L+60){
        wasHit=true;score++;impact=.082;noise=.14;
        fx([659,784,880][stage],.23,"sine",.074);
        burst(X,Y-L+12,64,[gold,white,"#aa4b30","#ed933e",...icing[stage]],142);
      }
    }
    if(mode==="won")y=Y-18*Math.abs(sin(6*t));
    g.save();if(noise>0)g.translate(round(sin(clock*175)*2),round(sin(clock*91)*2));
    sky(up);
    if(mode==="fly"){
      if(!wasHit)cookie(Y-L,stage);
      if(score<3&&wasHit)cookie(Y-2*L+progress*L,score);
      pad(Y+progress*L,1,false);
      if(wasHit)pad(Y-L+progress*L,smooth((t/.86-.47)/.29),false);
      for(let i=0;i<9;i++){
        const xx=X+(i%2?1:-1)*(21+(i*7)%33);
        rect(xx,y+((i*23+clock*150)%70)-28,2,9,i%2?gold:white);
      }
    }else{
      if(score<3)cookie(Y-L,score);pad(pady,1,lit||mode==="idle");
    }
    if(lit&&mode==="play"){
      for(let i=0;i<5;i++)sparkle(X+(i%2?1:-1)*(29+i*4),Y-5-(clock*32+i*16)%28,2,white);
    }
    for(let i=particles.length-1;i>=0;i--){
      const p=particles[i];
      p.life-=dt;p.x+=p.vx*dt;p.vy+=dt*420;p.y+=p.vy*dt;
      if(p.life<=0||p.y>H){particles.splice(i,1);continue}
      if(p.star)sparkle(p.x,p.y,p.s,p.c);else rect(p.x,p.y,p.s,p.s,p.c);
    }
    cat(y,stretch);
    if(impact>.045)rect(0,0,W,H,"rgba(255,248,189,.25)");
    g.restore();
    box(116,8,152,30,ink,4);box(118,10,148,26,dark,3);box(120,12,144,22,ink,2);
    text("쿠키",146,24,16);text(score+"/3",233,24,16,gold);
    for(let i=0;i<3;i++){
      const x=169+i*16;box(x,17,12,12,i<score?gold:dark,2);
      if(i<score){
        rect(x+2,19,5,2,white);rect(x+6,22,3,3,"#a64f37");rect(x+3,25,2,2,"#a64f37");
      }else box(x+2,19,8,8,ink,1);
    }
    if(mode==="won"){
      box(92,48,200,50,ink,5);box(94,50,196,46,gold,5);box(97,53,190,40,white,3);
      text("세 층 모두 성공!",X,75,20,ink);
      for(const x of [75,308])sparkle(x,72,5,white);
    }
    rect(0,184,W,32,ink);rect(0,184,W,2,lit?gold:teal);
    let msg=mode==="idle"?"터치 / 스페이스로 시작":mode==="won"?"한 번 더 도전하기":
      mode==="load"?"점프!":mode==="fly"?(wasHit?"바삭!  +1":"점프!"):
      lit?"지금 누르세요!":miss>0?"조금만 더 기다려요":"노란 불이 켜지면 누르세요";
    const emphasis=mode!=="play"||lit;
    if(lit&&mode==="play"){
      rect(0,186,W,30,gold);text(msg,X,202,18,ink);
    }else text(msg,X,202,16,emphasis?gold:white);
    if(mode==="idle"||mode==="won"){
      let x=86+round(2*sin(clock*6));
      for(let i=0;i<6;i++)rect(x+i,195+i,1,12-i*2,gold);
    }
  }
  cv.addEventListener("pointerdown",pointer);
  cv.addEventListener("click",click);
  window.addEventListener("keydown",key,true);
  raf=requestAnimationFrame(frame);
  return ()=>{
    alive=false;cancelAnimationFrame(raf);window.removeEventListener("keydown",key,true);
    cv.removeEventListener("pointerdown",pointer);cv.removeEventListener("click",click);cv.remove();
  }
}

function hit(root, fx, done) {
  const frame = document.createElement('div');
  frame.style.cssText = 'position:relative;width:100%;height:100%;overflow:hidden;isolation:isolate;touch-action:manipulation;user-select:none';
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 216;
  canvas.style.cssText = 'display:block;width:100%;height:100%;image-rendering:pixelated';
  canvas.setAttribute('aria-hidden', 'true');
  frame.setAttribute('role', 'group');
  frame.setAttribute('aria-label', '고양이 제빵사의 손맛 조절. 스페이스 키 또는 반죽 치기로 효과를 비교하세요.');
  frame.append(canvas);
  root.replaceChildren(frame);
  const screen = canvas.getContext('2d', {alpha:false});
  const bg = document.createElement('canvas');
  bg.width = 396;
  bg.height = 228;
  let c = bg.getContext('2d');
  c.translate(6,6);
  const ink = '#21172a', dark = '#382037', cream = '#fff2c9', peach = '#ffd391', coral = '#ed7349';
  const rect = (x,y,w,h,color) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x),Math.round(y),w,h);
  };
  // Stepped shapes are painted at native sprite resolution.
  function box(x,y,w,h,r,color) {
    rect(x+r,y,w-2*r,h,color);
    rect(x,y+r,w,h-2*r,color);
    if (r>=3) rect(x+1,y+1,w-2,h-2,color);
  }
  function oval(x,y,rx,ry,color) {
    c.fillStyle = color;
    for (let j=-ry; j<=ry; j++) {
      const half = Math.round(rx*Math.sqrt(1-j*j/((ry+.2)**2)));
      c.fillRect(Math.round(x)-half, Math.round(y)+j, 2*half+1,1);
    }
  }
  function glint(x,y,n,color) {
    rect(x-n,y,n*2+1,1,color);
    rect(x,y-n,1,n*2+1,color);
    if(n>=3) rect(x-1,y-1,3,3,color);
  }
  let seed = 172;
  function random(n) {
    seed = (seed*16807)%2147483647;
    return Math.floor(seed/2147483647*n);
  }
  function oven() {
    for (let [r,col] of [[35,'#341d2a'],[32,'#854039'],[28,'#ad5640'],[24,'#472639'],[22,'#23172b'],[20,'#712a34']]) {
      oval(211,105,r,r,col);
      rect(211-r,105,2*r+1,17,col);
    }
    for (let i=0;i<9;i++) {
      const a = i*Math.PI/8;
      for(let j=24;j<34;j++) rect(210+Math.cos(a)*j,104-Math.sin(a)*j,2,2,'#502132');
    }
    oval(211,112,20,7,'#e55232');
    rect(184,117,55,6,'#ed9353');
    rect(184,119,55,3,'#8c3b34');
    rect(190,114,43,3,'#febc52');
  }
  function windowScene() {
    rect(5,8,103,106,ink);
    rect(9,11,95,98,'#644059');
    rect(11,13,91,94,'#121e46');
    for (let y=0;y<7;y++) rect(13,14+y*13,87,13,['#192851','#213060','#2e4176','#495491','#8e638b','#cc7779','#ff996d'][y]);
    for(let j=0;j<29;j++) rect(14+random(85),15+random(48),1,1,'#9dd3ea');
    oval(59,33,9,9,cream);
    oval(63,29,8,8,'#213060');
    for(let i=0;i<2;i++) {
      for(let x=13;x<99;) {
        const w=Math.min(100-x,8+random(11)), y=54+random(24)+i*13;
        const col=i?'#202944':'#37507d';
        rect(x,y,w,106-y,col);
        if (w>9) {
          rect(x+2,y-3,6,4,col);
          rect(x+3,y-9,1,6,col);
          rect(x+3,y-10,1,2,'#fa916a');
        }
        for(let xx=x+2;xx<x+w-2;xx+=4)
          for(let yy=y+3;yy<98;yy+=6) if(random(3)) rect(xx,yy,2,3,['#96ccdd','#f7ba83','#948ca6','#5384ac'][random(4)]);
        x+=w;
      }
    }
    for(let x of [40,78]) {rect(x,13,4,93,'#301f39');rect(x,13,1,93,'#5e3850');}
    rect(11,48,91,4,'#301f39');
    rect(11,51,91,1,'#82505f');
    rect(4,104,103,5,'#a55c48');
    rect(4,106,103,5,'#522c39');
    rect(4,111,103,4,'#301f35');
    // The little basil planter on the sill.
    for(let [x,y,dx,dy] of [[23,81,6,8],[13,86,7,4],[31,83,6,4],[28,75,3,5],[19,73,4,6],[33,91,7,3],[16,92,6,3]]) {
      oval(x,y,dx,dy,'#132e35');
      oval(x,y-2,dx-1,dy-1,'#23816e');
      rect(x-1,y-dy,2,dy-1,'#7bbb7e');
    }
    box(15,92,17,12,2,'#8b423e');
    rect(18,92,10,10,'#cf6242');
    rect(14,91,20,4,'#eb894d');
    rect(16,91,14,1,peach);
  }
  function jar(x,y,col) {
    box(x,y+3,14,18,2,'#382239');
    box(x+1,y+4,12,16,1,'#916062');
    rect(x+2,y+9,10,10,col);
    rect(x+2,y+6,2,8,'#ecac85');
    rect(x+4,y+11,7,5,'#f8cc86');
    rect(x+6,y+13,3,1,'#a5604c');
    rect(x+1,y+2,12,3,'#683342');
    rect(x+2,y+1,10,2,'#de834c');
  }
  rect(-6,-6,396,228,'#2d1d32');
  for(let i=-1;i<11;i++) for(let j=0;j<16;j++) {
    const x=j*29-(i%2?14:0), y=i*12;
    rect(x,y,28,11,['#5c3341','#61343e','#59303d','#643541'][random(4)]);
    rect(x+2,y,16,1,'#7c4144');
  }
  windowScene();
  rect(-6,0,390,7,'#412438');
  rect(-6,6,390,2,'#88443b');
  for(let i=0;i<5;i++) jar(160+i*18,10,['#b15635','#506957','#ad6848','#aa4e35','#46696d'][i]);
  rect(150,31,99,7,ink);
  rect(150,31,99,2,'#e28a51');
  rect(150,33,99,3,'#8d4742');
  for(let [x,y,r] of [[177,56,8],[201,53,10],[225,51,8]]) {
    rect(x-1,38,3,16,ink);
    rect(x,38,1,13,'#f29e62');
    oval(x,y,r+1,r+1,ink);
    oval(x,y,r,r,'#bc6348');
    oval(x,y-1,r-2,r-2,'#7c3941');
    rect(x-3,y-r+2,6,2,'#ed975b');
    rect(x-r+1,y-3,2,4,'#ffbf6f');
  }
  oven();
  // Enamel pendant light.
  rect(24,-6,3,26,ink);
  rect(21,14,9,6,'#813946');
  oval(25,29,6,6,'#ffcd72');
  oval(25,28,5,5,'#fffcd5');
  for(let i=0;i<6;i++) {
    rect(20-i*2,17+i*2,11+i*4,2,'#1b293b');
    rect(22-i*2,17+i*2,7+i*4,2,i<4?'#207474':'#195059');
    rect(24-i*2,17+i*2,3+i,2,'#4db7a3');
  }
  rect(9,27,33,2,'#ffd470');
  for(let [x,y,r] of [[25,32,47],[211,110,54],[124,115,116]]) {
    const glow=c.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,'rgba(255,159,72,.34)');
    glow.addColorStop(1,'rgba(251,117,54,0)');
    rect(x-r,y-r,r*2,r*2,glow);
  }
  rect(-6,121,390,101,'#512939');
  for(let i=0;i<6;i++) {
    let y=122+i*18;
    rect(-6,y,390,17,i<3?'#a3553f':'#71383b');
    rect(-6,y,390,2,i<3?'#cd7748':'#994940');
    for(let j=0;j<35;j++) rect(random(270),y+3+random(13),random(24)+2,1,random(2)?'#803b37':'#ba6242');
  }
  for(let [x,y,w,h,col] of [[43,129,162,36,6],[42,126,162,36,5],[43,125,160,34,4],[45,125,156,29,3],[47,126,152,26,2],[50,128,146,23,1]]) {
    box(x,y,w,h,4,['','#e2965b','#faaf68','#ffc982','#ae5342','#6e3131','#492539'][col]);
  }
  for(let j=0;j<48;j++) rect(56+random(123),130+random(20),random(10)+1,1,'#cd7948');
  for(let j=0;j<64;j++) rect(53+random(133),130+random(21),random(3)+1,random(2)+1,cream);
  // A bowl of eggs, a flour sack and a miniature rolling pin.
  oval(23,147,22,4,'#55303a');
  oval(24,131,22,8,ink);
  for(let [x,y] of [[15,126],[30,124],[22,131],[36,130],[9,132]]) {
    oval(x,y,6,8,'#e99557'); oval(x-1,y-1,5,7,'#ffd792'); rect(x-3,y-6,4,2,cream);
  }
  box(6,134,36,14,5,'#1f3640');
  box(8,134,32,12,4,'#337579');
  rect(3,132,42,6,'#17565d'); rect(3,132,42,2,'#92d4b5');
  rect(10,134,5,8,'#62b2a3'); rect(16,143,18,2,'#215361');
  box(207,116,28,31,6,ink); box(209,117,24,28,5,'#bf7955');
  box(211,117,18,25,4,'#f2c593'); rect(213,112,15,7,'#eaa669');
  rect(212,117,16,3,'#a94638'); rect(212,127,19,10,'#b55039');
  for(let j=0;j<3;j++){rect(219,128+j*2,2,2,peach);rect(222,128+j*2,2,2,peach);}
  rect(221,131,1,5,peach);
  rect(182,157,62,5,'#562839'); rect(182,157,62,2,'#e4934f');
  box(191,151,44,16,3,'#4b2632'); box(192,152,42,13,3,'#b65d39');
  rect(195,152,36,7,'#e8944e'); rect(196,153,33,2,peach);
  c=screen;

  const quietMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const modes=[true,!quietMotion,true];
  const buttons=[];
  const labels=['히트스톱','화면 진동','밀가루'];
  let active=true, finished=false, hover=-1, press=-1, id=0, strike=null, flour=[];
  const listeners=new AbortController();
  const listen=(el,type,fn)=>el.addEventListener(type,fn,{signal:listeners.signal});
  const button=(name,x,y,w,h,action)=>{
    const b=document.createElement('button');
    const index=buttons.length;
    b.type='button';
    b.setAttribute('aria-label',name);
    b.style.cssText='all:unset;position:absolute;display:block;box-sizing:border-box;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;left:'+x/3.84+'%;top:'+y/2.16+'%;width:'+w/3.84+'%;height:'+h/2.16+'%';
    listen(b,'click',e=>{
      e.stopPropagation();
      if(!active||root.closest('[inert]'))return;
      if(e.detail) b.blur();
      action();
    });
    listen(b,'focus',()=>hover=index);
    listen(b,'blur',()=>hover=-1);
    listen(b,'pointerenter',()=>hover=index);
    listen(b,'pointerleave',()=>{hover=-1;press=-1;});
    listen(b,'pointerdown',()=>press=index);
    listen(b,'pointerup',()=>press=-1);
    listen(b,'pointercancel',()=>press=-1);
    frame.append(b);
    buttons.push(b);
    return b;
  };
  function hitNow() {
    const now=performance.now();
    strike={at:now,hold:modes[0]?103:0,shake:modes[1],puff:modes[2],landed:false};
    if(!finished) {finished=true;done();}
  }
  button('반죽 치기',0,0,248,216,hitNow).setAttribute('aria-keyshortcuts','Space');
  function update() {
    modes.forEach((v,i)=>buttons[i+1].setAttribute('aria-pressed',String(v)));
    buttons[4].setAttribute('aria-label',modes.some(Boolean)?'모두 끄기':'모두 켜기');
  }
  labels.forEach((s,i)=>button(s,256,43+36*i,114,36,()=>{
    modes[i]=!modes[i];update();hitNow();
  }));
  button('모두 끄기',256,157,114,42,()=>{
    modes.fill(!modes.some(Boolean));update();hitNow();
  });
  update();
  listen(window,'keydown',e=>{
    if(e.code!=='Space'||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||root.closest('[inert]')||
      e.target.closest?.('button,input,textarea,select,a,[contenteditable=true],[role=button]'))return;
    e.preventDefault();
    if(!e.repeat) hitNow();
  });
  function cat(t,down,lift,crush) {
    const ginger='#f88a39', orange='#cc4b25', cinnamon='#933321', gold='#ffb746', white='#fff7de', shadow='#e9b994';
    c.save();
    c.translate(122,Math.round(80+down*10-lift*6+Math.sin(t*3)*1.6));
    c.scale(2,2);
    // Tail, tucked under the apron.
    for(let i=0;i<19;i++) {
      let x=-15-i, y=18-Math.round(Math.sin(i*.25+t*2)*2+i*i*.031);
      oval(x,y,3,3,ink);
    }
    for(let i=0;i<19;i++) oval(-15-i,18-Math.round(Math.sin(i*.25+t*2)*2+i*i*.031),2,2,i>15?cream:i%6<2?orange:ginger);
    oval(0,17,19,12,ink); oval(0,18,18,11,ginger);
    box(-12,15,25,13,2,shadow);box(-10,16,19,12,1,white);
    for(let side of [-1,1]) {
      c.save();c.scale(side,1);
      box(1,16,10,3,1,'#167077'); rect(3,18,3,2,'#38ab99');
      // Ear and inner fur.
      for(let i=0;i<15;i++) {
        let n=Math.floor(i*.76);
        rect(16-n,-22+i,n+3,1,ink);
        if(i>1)rect(16-n+1,-22+i,n+1,1,gold);
        if(i>6)rect(17-n+3,-22+i,n-4,1,'#f46951');
      }
      c.restore();
    }
    oval(0,0,23,17,ink); oval(0,-1,22,16,orange); oval(0,-2,22,15,ginger);
    oval(0,-4,21,13,gold);
    for(let side of [-1,1]) {
      c.save();c.scale(side,1);
      rect(18,-4,4,2,orange); rect(19,0,4,2,orange); rect(19,4,3,1,orange);
      oval(7,8,11,6,cream); oval(6,6,7,5,white); oval(13,4,4,2,'#ff8261');
      if(crush||t%4.9<.15) {
        rect(6,-1,4,2,ink);rect(9,-2,2,1,ink);rect(9,1,2,1,ink);
      } else {
        box(6,-4,4,6,1,ink);rect(7,-4,1,2,white);rect(7,0,2,1,'#85402f');
      }
      rect(15,7,7,1,cinnamon); rect(20,6,5,1,cinnamon);
      rect(15,9,6,1,cinnamon);rect(20,10,4,1,cinnamon);
      rect(3,-12,2,4,orange);rect(2,6,3,1,ink);rect(4,5,1,1,ink);rect(1,5,1,1,ink);
      c.restore();
    }
    rect(-1,-12,3,6,orange);
    rect(-1,2,3,2,cinnamon);rect(0,4,1,2,ink);
    if(crush) {rect(-2,7,5,3,ink);rect(-1,8,3,2,'#fe6c69');}
    // Three puffs, pleats and the white band of the toque.
    c.translate(Math.round(Math.sin(t*3)),Math.round(-1-lift+down));
    for(let [x,y,r] of [[-10,-24,8],[10,-24,8],[0,-28,10]]) oval(x,y,r,r,ink);
    for(let [x,y,r] of [[-10,-24,7],[10,-24,7],[0,-28,9]]) {
      oval(x,y,r,r,shadow);oval(x-1,y-1,r-1,r-1,white);
    }
    box(-14,-21,29,10,2,ink); box(-13,-22,27,10,1,shadow);
    rect(-12,-23,21,9,white);rect(-13,-17,26,1,'#efa976');
    for(let x of [-9,-4,5,10]) rect(x,-22,1,4,shadow);
    c.restore();
  }
  function text(str,x,y,col,size=16,align='center') {
    c.font=size+'px "NeoDunggeunmo",monospace'; c.textAlign=align; c.textBaseline='middle'; c.fillStyle=col;
    c.fillText(str,x,y);
  }
  function panel() {
    box(249,10,129,199,5,ink);box(250,9,126,197,5,'#893f37');box(250,8,126,195,5,'#efa251');
    box(252,10,122,191,4,'#4c2b3a');box(254,12,118,187,4,'#282033');
    for(let x of [259,366]) {
      rect(x-1,17,3,2,'#d79a58');rect(x-1,193,3,2,'#d79a58');
    }
    text('손맛 조절',313,28,peach);
    rect(263,39,100,1,'#785046');
    for(let i=0;i<3;i++) {
      const on=modes[i], y=45+i*36+(press===i+1?2:0);
      box(258,y,110,32,3,hover===i+1?cream:'#151628');
      box(259,y+1,108,29,3,on?'#347d76':'#514155');
      box(259,y+3,108,26,2,on?'#20565c':'#413549');
      text(labels[i],264,y+16,on?'#fffbdd':'#decdda',16,'left');
      box(337,y+8,27,16,4,'#151b2e');box(338,y+9,25,14,4,on?'#4dc9a5':'#6d6175');
      box(on?351:339,y+10,11,12,2,on?cream:'#c6b9bd');
    }
    rect(263,155,100,1,'#785046');
    let y=162+(press===4?2:0);
    box(260,y,106,30,3,hover===4?cream:'#b77d58');box(262,y+2,102,26,2,'#593648');
    text(buttons[4].getAttribute('aria-label'),313,y+15,cream);
    y=172+(press===0?3:0);
    box(42,172,161,37,5,ink);box(44,y,157,34,4,'#b44928');
    box(44,y,157,30,4,hover===0?'#ffdf76':'#ffb847');
    rect(48,y,149,2,hover===0?'#ffffff':'#fff5ad');
    for(let i=0;i<5;i++) rect(60+i*2,y+11+i,2,10-i*2,'#7e3229');
    text('반죽 치기',113,y+16,'#472132');
    box(157,y+7,35,18,2,'#d67535');box(157,y+6,35,17,2,cream);
    rect(164,y+14,2,4,dark); rect(183,y+14,2,4,dark); rect(164,y+17,21,2,dark);
  }
  function draw(now) {
    if(!active) return;
    id=requestAnimationFrame(draw);
    if(root.closest('[inert]')) return;
    const t=quietMotion?1.6:now/1000;
    let lift=0, down=0, width=0, crush=false, dx=0,dy=0;
    if(strike) {
      const elapsed=now-strike.at, impact=elapsed-139;
      if(elapsed<85) lift=Math.sin(elapsed/85*Math.PI*.5);
      else if(impact<0) {
        const p=((elapsed-85)/54)**2;
        down=p;lift=1-p;
      } else {
        if(!strike.landed) {
          strike.landed=true;
          fx(104,.086,'triangle',.12);
          fx(63,.14,'sine',.14);
          if(strike.puff) for(let j=0;j<32;j++) {
            flour.push({x:122+(j%2?1:-1)*(25+random(14)),y:138,vx:(j%2?1:-1)*(30+random(150)),vy:-60-random(190),r:1+random(4),at:now+strike.hold*.5});
          }
        }
        const release=Math.max(0,impact-strike.hold);
        down=Math.exp(-release/80)*Math.cos(release/70);
        width=Math.exp(-release/110)*Math.cos(release/48);
        crush=release<105;
        if(strike.shake && impact<165){
          const power=(1-impact/165)*4;
          dx=Math.round(power*Math.sin(impact*.17));dy=Math.round(power*Math.cos(impact*.19));
        }
        if(release>480) strike=null;
      }
    }
    c.save();c.translate(dx,dy);
    c.drawImage(bg,-6,-6);
    glint(81,26,2+Math.round(Math.sin(t*2)),cream);glint(50,42,1,'#8de4ea');
    for(let i=0;i<7;i++){
      const x=194+i*6,h=Math.round(6+6*Math.sin(t*5+i)**2+Math.sin(i)*2);
      box(x,113-h,6,h,2,'#ff8936');box(x+1,117-h,4,h-4,1,'#ffde5f');
    }
    cat(t,down,lift,crush);
    const rx=Math.round(42+width*11), ry=Math.round(17-width*8);
    oval(122,147,rx+5,7,'#ba633b');
    oval(122,148,rx,6,'#934637');
    oval(122,149-ry,rx+2,ry+2,'#542937');
    oval(122,149-ry,rx,ry,'#e89b50');
    oval(122,147-ry,rx-1,ry-2,'#ffd583');
    oval(120,146-ry,rx-5,ry-4,'#ffe9b0');
    oval(115,143-ry,11,2,'#fff7db');
    for(let x of [-26,-8,9,23])rect(122+x,144-ry+Math.abs(x%7),3,2,'#efb874');
    for(let s of [-1,1]){
      const x=122+s*Math.round(32-down*12+lift*5),y=Math.round(115+down*20-lift*23+Math.sin(t*3));
      const sx=122+31*s;
      for(let k=0;k<2;k++) {
        for(let i=0;i<=5;i++)oval(sx+(x-sx)*i/5,111+(y-111)*i/5,11-k*2,11-k*2,k?'#f57c34':ink);
      }
      oval(x,y,14,13,ink);oval(x,y,12,11,'#e4a565');oval(x-1,y-2,11,9,'#fff4cf');
      for(let p of [-4,3])rect(x+p,y+3,2,5,'#e69564');
    }
    flour=flour.filter(p=>(now-p.at)<480);
    for(let p of flour){
      const f=(now-p.at)/1000;
      if(f<0)continue;
      const x=p.x+p.vx*f, y=p.y+p.vy*f+364*f*f, r=Math.ceil(p.r*(1-f/.48));
      if(y>155)continue;
      if(p.r===4)glint(x,y,r+1,cream);else oval(x,y,r,r,'#fff7cb');
    }
    c.restore();
    panel();
  }
  draw(performance.now());
  return ()=>{
    active=false;
    cancelAnimationFrame(id);
    listeners.abort();
    frame.remove();
  };
}

function ship(root, fx, done) {
  const W=384, H=216, cos=Math.cos, sin=Math.sin, abs=Math.abs, exp=Math.exp, round=Math.round;
  const cv=(h=H)=>Object.assign(document.createElement('canvas'), {width:W,height:h});
  const board=document.createElement('div'), view=cv(), c=view.getContext('2d',{alpha:false});
  board.style.cssText='position:relative;width:100%;height:100%;background:#080b18;isolation:isolate;touch-action:manipulation;user-select:none';
  view.style.cssText='display:block;width:100%;height:100%;image-rendering:pixelated';
  view.setAttribute('aria-hidden','true');
  board.append(view);
  root.append(board);
  c.imageSmoothingEnabled=false;
  let seed=0x61a210;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const box=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(round(x),round(y),w,h)};
  const line=(x,y,a,b,k,s=1)=>{
    const n=Math.max(1,abs(b-y),abs(a-x));
    for(let i=0;i<=n;i++)box(x+(a-x)*i/n,y+(b-y)*i/n,s,s,k);
  };
  const text=(label,x,y,sz,color)=>{
    c.fillStyle=color;c.font=sz+'px NeoDunggeunmo,"Malgun Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillText(label,x,y);
  };
  // The horizon, photon ring and three distorted images of the disk are
  // computed into a fixed low-resolution texture. Stars and wrecks move above it.
  const sky=cv(145), skyCtx=sky.getContext('2d'), stars=skyCtx.createImageData(W,sky.height);
  const field=Float32Array.from({length:65536},rand);
  function cloud(x,y){
    let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
    const sample=(i,j)=>field[(i&255)+((j&255)<<8)];
    u*=u*(3-2*u);v*=v*(3-2*v);
    return (sample(a,b)*(1-u)+sample(a+1,b)*u)*(1-v)+(sample(a,b+1)*(1-u)+sample(a+1,b+1)*u)*v;
  }
  const diskTop=u=>-37*exp(-((abs(u)/32)**2.4));
  const diskFront=u=>1.5+6*exp(-((u/54)**2));
  for(let y=0;y<sky.height;y++)for(let x=0;x<W;x++){
    const X=x-192, Y=y-65, u=X*.99-Y*.14, v=Y*.99+X*.14, z=abs(u), r=Math.sqrt(u*u+v*v);
    const dust=cloud(x*.02,y*.043)*.51+cloud(x*.065,y*.147)*.30+cloud(x*.19,y*.33)*.19;
    const tint=Math.max(0,dust-.36), plume=exp(-abs(v)/(30+dust*18));
    const grain=(rand()-.5)*5;
    let red=6+tint*50+plume*dust*110+grain, green=11+tint*42+plume*dust*37+grain, blue=30+tint*88+plume*dust*40+grain;
    const arch=v-diskTop(u), under=v-(2+29*exp(-((z/28)**2.6))), front=v-diskFront(u);
    const band=(d,thick)=>exp(-abs(d)/thick);
    const marble=(p,d)=>.55+cloud(p*.1,d*.9)*.66+rand()*.16;
    const edge=1+.25*sin(-u*.038), fall=Math.max(0,1-z*.0055);
    let lum=0;
    if(r>24){
      lum+=.28*band(r-26,12);
      lum+=edge*marble(u,arch)*(1.2*band(arch,3)+.5*band(arch+4,6)+.54*band(arch+8,.62))*exp(-((z/68)**2));
      lum+=marble(u,under)*(.99*band(under,1.45)+.45*band(under-3,2))*exp(-((z/60)**2));
    }else{red=3;green=3;blue=11}
    lum+=1.7*band(r-24,.8)+.33*band(r-25.5,2);
    lum+=fall*marble(u,front)*(edge*1.64*band(front,2.55)+.47*band(front-4,.64)+.19*band(front+3,.36));
    const o=4*(x+y*W);
    stars.data[o]=red+245*lum;
    stars.data[o+1]=green+114*lum+57*lum*lum;
    stars.data[o+2]=blue+29*lum+47*lum*lum;
    stars.data[o+3]=255;
  }
  skyCtx.putImageData(stars,0,0);
  const dust=Array.from({length:450},()=>[rand()*W,rand()*142,rand()*7,rand()]).filter(([x,y])=>Math.hypot(x-192,y-65)>48);
  const shards=Array.from({length:53},()=>[rand()*W,rand()*124,rand()*7,1+Math.floor(rand()*4)]).filter(([x,y])=>abs(x-192)>55);
  function space(t){
    c.drawImage(sky,0,0);
    for(const [x,y,p,l] of dust){
      c.globalAlpha=(.35+.65*l)*(.66+.32*sin(t*2+p));
      if(l>.974){box(x-2,y,5,1,'#96ceff');box(x,y-2,1,5,'#bfffea')}
      box(x,y,1,1,l>.82?'#fff7c6':'#cee5ff');
    }
    for(let i=0;i<65;i++){
      const u=(i*47.23+t*(12+i%11))%252-126;
      const v=(i%4===1?diskTop(u):diskFront(u))+(i%7-3)*.8;
      c.globalAlpha=.3+.23*sin(2*t+i);
      box(192+u*.99+v*.14,65-u*.14+v*.99,2,1,'#fffbc1');
    }
    c.globalAlpha=1;
    for(const [x,y,p,n] of shards){
      const dx=x+3*cos(t*.5+p),dy=y+4*sin(t*.32+p);
      box(dx,dy,n,n,'#0c1020');box(dx,dy,n,1,'#5a4351');
    }
    // Broken freighters. One row of pixels at a time for clean oblique hulls.
    function wreck(cx,cy,slope,mirror){
      function panel(x,y,w,h,shade,edge){
        for(let i=0;i<w;i++){
          const dx=cx+mirror*(x+i),dy=cy+y+slope*(x+i);
          box(dx,dy,1,h,shade);
          if(edge)box(dx,dy,1,1,edge);
        }
      }
      const ink='#090b1b',haze='#20203b',rim='#bd715a';
      panel(-35,-2,66,4,ink,rim);panel(-29,-5,18,10,haze,rim);
      panel(-27,-8,12,14,ink,'#694757');panel(-13,-7,14,14,ink,rim);
      panel(-7,-13,3,24,haze,rim);panel(2,-5,7,11,ink,rim);
      panel(11,-4,9,8,ink,rim);panel(23,-2,6,3,ink,'#7e5042');
      for(let i=0;i<3;i++){panel(-20+i*7,-12+i,4,9,ink,'#925452');panel(18+i*3,-7-i,1,6+i,ink)}
      for(let i=0;i<4;i++)panel(-13+i*4,-3,2,1,'#f29353');
    }
    wreck(65+2*cos(t*.32),76+sin(t*.7)*2,-.34,1);
    wreck(315+2*sin(t*.35),83+cos(t*.56)*2,.43,-1);
  }
  const black='#060918', steel='#2a3551', navy='#12192f', teal='#4ffee5', amber='#ffbb58';
  const states=[false,false,false], changed=[-2,-2,-2], controls=[];
  const centers=[118,192,266];
  let live=true, power=false, age=0, raf=0, last=0, t=0, audioTimers=[];
  const status=document.createElement('span');
  status.style.cssText='position:absolute;overflow:hidden;width:1px;height:1px;clip-path:inset(100%)';
  status.setAttribute('role','status');
  board.append(status);
  function hull(t,light){
    const rim=light?'#456376':'#413444', led=light?teal:'#ff7655', panel=light?'#1e3347':navy;
    box(0,0,W,6,black);
    for(let k of [1,-1]){
      c.save();
      if(k<0){c.translate(W,0);c.scale(-1,1)}
      // Curved window, clamps, wiring and warning stripes.
      for(let y=0;y<141;y++){
        const dx=round(16+Math.max(0,27-y)*1.42+Math.max(0,y-93)*.65);
        box(0,y,dx,1,black);box(dx-10,y,6,1,rim);box(dx-5,y,1,1,light?'#78b0b8':'#b3795d');
        box(dx-14,y,3,1,panel);
      }
      box(0,0,123,9,black);box(16,2,104,3,steel);box(32,5,81,2,panel);
      for(let i=0;i<5;i++)box(48+5*i,1,3,5,black);
      box(81,5,26,2,led);box(84,6,19,1,'#fff1b3');
      for(let i=0;i<2;i++){
        const y=35+i*61;
        box(0,y,21,16,black);box(0,y+2,18,11,panel);box(3,y+4,9,7,rim);
        box(4,y+5,7,5,black);box(7,y+6,2,3,led);
      }
      for(let i=0;i<4;i++)box(10,60+i*6,3,4,led);
      box(0,119,57,55,black);
      for(let i=0;i<62;i++)box(8+i,107+Math.floor(i*.26),1,25,black);
      line(7,107,68,123,rim,2);
      for(let i=0;i<5;i++)line(25+i*6,115+i,21+i*6,119+i,amber,2);
      c.restore();
    }
    for(let j=0;j<3;j++)for(let i=0;i<64;i++){
      const y=5+sin(i*Math.PI/64)*(9+j*3)-i*.03;
      box(257+i-j*4,y,1,2,black);
    }
    box(140,0,104,10,black);box(145,0,94,7,panel);box(152,2,80,3,black);
    for(let i=0;i<3;i++)box(154+i*26,2,24,3,states[i]?teal:'#563446');
    box(0,132,W,86,black);box(0,136,W,80,panel);
    for(const x of [4,316]){
      box(x,143,64,69,black);box(x+2,145,60,65,rim);box(x+3,147,58,61,navy);
      box(x+6,151,52,37,black);
      for(let i=0;i<6;i++)box(x+7,153+6*i,50,1,light?'#133539':'#2b1728');
      for(let i=0;i<7;i++)box(x+8+7*i,152,1,35,light?'#133539':'#2b1728');
      if(x===4){
        for(let i=0;i<50;i++){
          const j=(i+t*17)%32;
          const amp=light?13:4;
          box(x+7+i,169+amp*(Math.max(0,1-abs(j-8)/3)-.55*Math.max(0,1-abs(j-13)/3)),1,2,led);
        }
      }else for(let i=0;i<10;i++){
        const h=round((light?19:4)*(1+.47*sin(t*4+i*2)));
        box(x+8+i*5,184-h,3,h,led);box(x+8+i*5,182-h,3,1,'#fff5c5');
      }
      for(let i=0;i<4;i++){
        box(x+6+13*i,193,10,10,black);box(x+7+13*i,194,8,6,i===0||light?led:steel);
      }
    }
    box(67,122,250,94,black);box(70,125,244,91,rim);box(72,127,240,89,panel);
    box(76,129,232,22,black);box(77,130,230,20,light?'#093435':'#241828');
    box(80,134,3,12,led);box(301,134,3,12,led);
    const n=states.filter(Boolean).length;
    text(power?'전력 복구 완료':'스위치를 모두 켜세요',power?192:175,141,16,power?teal:'#ffefc8');
    if(!power)text(n+'/3',274,141,16,amber);
    for(let i=0;i<3;i++){
      const x=centers[i],on=states[i],dim=on?'#0a554f':'#582839',shine=on?teal:'#ff8d59';
      const focused=!power && document.activeElement===controls[i];
      const delta=t-changed[i],dy=on?0:9;
      const offset=dy+(on?1:-1)*Math.max(0,9-80*delta);
      box(x-35,154,70,55,focused?'#fff5be':black);
      box(x-33,156,66,51,steel);box(x-32,157,64,49,'#101429');
      box(x-29,160,58,42,black);
      box(x-25,165,13,32,dim);text(String(i+1),x-18,182,14,shine);
      box(x-8,163,34,36,dim);
      box(x-6,164+offset,30,25,on?'#127d78':'#9b3c40');box(x-6,163+offset,30,20,shine);
      box(x-6,163+offset,30,2,on?'#cdffef':'#ffd5a4');
      for(let j=0;j<3;j++)box(x-2,170+offset+j*4,22,2,dim);
      box(x-24,202,48,2,on?teal:'#572539');
      if(delta<.33)for(let p=0;p<9;p++){
        const a=p*2.4;
        box(x+8+cos(a)*delta*123,177+sin(a)*delta*98-44*delta,2,2,'#fff4a7');
      }
    }
    if(power){
      c.globalAlpha=Math.max(0,.44-age*1.35);box(0,0,W,H,'#adfff8');c.globalAlpha=1;
      if(age>=.58){
        box(126,162,132,37,black);
        box(128,164,128,33,document.activeElement===controls[3]?'#fff8c4':teal);
        box(130,166,124,29,'#103842');
        text('다시 하기',192,181,16,'#ccfff0');
      }
    }
  }
  function button(name,x,y,w,h,fn){
    const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',name);
    b.style.cssText='position:absolute;z-index:1;left:'+x/W*100+'%;top:'+y/H*100+'%;width:'+w/W*100+'%;height:'+h/H*100+'%;background:transparent;opacity:0;border:0;margin:0;padding:0;cursor:pointer;touch-action:manipulation;box-shadow:none';
    b.addEventListener('click',fn);b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')e.stopPropagation()});
    controls.push(b);board.append(b);return b;
  }
  const active=()=>live&&root.isConnected&&!root.closest('[inert]')&&!document.hidden&&!!root.getClientRects().length;
  function chord(){
    [392,523,659,784].forEach((hz,i)=>audioTimers.push(setTimeout(()=>{if(active()&&power)fx(hz,.25,'sine',.04)},i*90)));
  }
  function flip(i){
    if(power||!active())return;
    states[i]=!states[i];changed[i]=t;
    controls[i].setAttribute('aria-pressed',states[i]+'');
    fx(states[i]?[262,330,392][i]:147,.11,'triangle',.06);
    power=states.every(Boolean);
    status.textContent=power?'전력 복구 완료':states.filter(Boolean).length+'개 작동 중';
    if(power){
      age=0;
      for(let n=0;n<3;n++)controls[n].disabled=true;
      chord();done();
    }
  }
  function reset(){
    if(!power||age<.58||!active())return;
    power=false;states.fill(false);changed.fill(-2);age=0;
    controls[3].disabled=true;controls[3].style.display='none';
    for(let i=0;i<3;i++){controls[i].disabled=false;controls[i].setAttribute('aria-pressed','false')}
    status.textContent='전원 스위치 세 개를 켜세요';
    fx(165,.12,'triangle',.035);
  }
  for(let i=0;i<3;i++)button('전원 스위치 '+(i+1),centers[i]-37,151,74,63,()=>flip(i)).setAttribute('aria-pressed','false');
  const again=button('다시 하기',126,158,132,45,reset);
  again.disabled=true;again.style.display='none';
  function key(e){
    if(!active()||e.altKey||e.metaKey||e.ctrlKey||e.repeat||e.defaultPrevented)return;
    if(e.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;
    if(!power&&/^[123]$/.test(e.key)){e.preventDefault();e.stopPropagation();flip(+e.key-1)}
  }
  document.addEventListener('keydown',key,true);
  function tick(now){
    if(!live)return;
    raf=requestAnimationFrame(tick);
    if(now-last<32)return;
    const dt=Math.min(.07,(now-last)/1000);last=now;
    if(!active())return;
    t+=dt;
    if(power){
      age+=dt;
      if(age>=.58&&again.disabled){again.disabled=false;again.style.display='block'}
    }
    space(t);hull(t,power);
  }
  space(0);hull(0,false);raf=requestAnimationFrame(tick);
  return ()=>{live=false;cancelAnimationFrame(raf);document.removeEventListener('keydown',key,true);audioTimers.forEach(clearTimeout);board.remove()};
}

return {hit,bounce,ship}}

function resumeFromReceipt(){
  const tag='course.return.'+location.pathname
  try {
    const next=sessionStorage.getItem(tag)
    if(!next)return
    sessionStorage.removeItem(tag)
    if(projectKeys.includes(next))chooseCourse?.(next)
  }catch{}
}
function fromReceipt(part){
  if(part!=='home'){
    try{sessionStorage.setItem('course.return.'+location.pathname,part)}catch{}
  }
  location.reload()
}
