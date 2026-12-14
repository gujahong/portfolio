import * as THREE from 'three';
function skinsOf(assets, part) {
  const list = [{ theme: 'base', root: assets[part], props: assets.props, mat: assets.charMat }];
  for (const [theme, S] of Object.entries(assets.sets || {})) list.push({ theme, root: S[part], props: S.props, mat: S.charMat });
  return list;
}
const HAT_POP = 0.42;
const HAT_FIT = { clawd: { dy: 0.015, dz: 0, s: 1 }, codex: { dy: 0.02, dz: 0.015, s: 1.1 } };
function fitHat(hat, f) {
  if (!hat || !f) return;
  hat.position.y += f.dy;
  hat.position.z += f.dz;
  hat.scale.multiplyScalar(f.s);
}
function hatScale(k) {
  if (k >= 1) return [1, 1];
  const grow = Math.min(k / 0.35, 1);
  const s = grow < 1 ? 1.25 * (1 - Math.pow(1 - grow, 3)) : 1 + 0.25 * Math.exp(-(k - 0.35) * 9) * Math.cos((k - 0.35) * 22);
  const sy = Math.max(0.001, s * (grow < 1 ? 1.1 : 1));
  return [Math.max(0.001, s), sy];
}
const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();
const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const clamp = THREE.MathUtils.clamp;
export function takeProp(props, name) {
  const src = props.getObjectByName(name);
  const node = src.clone(true);
  node.position.set(0, 0, 0);
  node.rotation.set(0, 0, 0);
  return node;
}
const WIPE_ON = false;
const WIPE = {
  glass: { x: 0.235, y: 0.07, z: 0.098, ry: -0.42 },
  mug_engine: { x: 0.22, y: 0.07, z: 0.1, ry: -0.42 },
  mug_coffee: { x: 0.225, y: 0.07, z: 0.1, ry: -0.45 },
  mug_beer: { x: 0.23, y: 0.09, z: 0.1, ry: -0.42 },
};
export function createClawd(assets, opts = {}) {
  const group = new THREE.Group();
  const rig = new THREE.Group();
  group.add(rig);
  const fx = opts.fx || null;
  const skins = skinsOf(assets, 'clawd').map((sk) => {
    rig.add(sk.root);
    const n = (name) => sk.root.getObjectByName(name);
    const eyeL = n('eye_L');
    const eyeR = n('eye_R');
    const cloth = takeProp(sk.props, 'cloth');
    rig.add(cloth);
    const k = {
      ...sk, body: n('body'), eyeL, eyeR, armL: n('arm_L'), armR: n('arm_R'),
      legs: ['leg_L_out', 'leg_L_in', 'leg_R_in', 'leg_R_out'].map(n),
      socket: n('mug_socket'), eyeBase: [eyeL.position.clone(), eyeR.position.clone()], cloth, mug: null,
      hat: n('chef_hat'),
    };
    fitHat(k.hat, HAT_FIT.clawd);
    if (k.hat) { k.hat.userData.rs = k.hat.scale.clone(); k.hat.visible = false; }
    return k;
  });
  let mugName = 'glass';
  let tools = true;
  function putMug(kind) {
    for (const k of skins) {
      if (k.mug) { k.socket.remove(k.mug); if (fx) fx.detach(k.mug); }
      k.mug = takeProp(k.props, kind);
      k.mug.visible = tools;
      k.socket.add(k.mug);
      if (fx) fx.attach(k.mug);
    }
    mugName = kind;
  }
  putMug('glass');
  let skin = 'base';
  function setSkin(theme) {
    if (!skins.some((k) => k.theme === theme)) theme = 'base';
    if (theme === skin) return;
    skin = theme;
    for (const k of skins) { const on = k.theme === theme; k.root.visible = on; k.cloth.visible = on && tools && WIPE_ON; }
  }
  for (const k of skins) { const on = k.theme === skin; k.root.visible = on; k.cloth.visible = on && WIPE_ON; }
  let blinkT = 1.5 + Math.random() * 2;
  let blinkLeft = 0;
  let talkLevel = 0;
  let hopT = -1;
  let hopH = 0.07;
  let yaw = 0;
  let yawVel = 0;
  let manualYaw = null;
  let lookTarget = null;
  let eyeX = 0;
  let popT = -1;
  let stepPhase = 0;
  let wipe = WIPE_ON ? 1 : 0;
  let hatOn = false;
  let hatT = -1;
  let cheerT = -1;
  let cheerDur = 0.9;
  const reduce = () => (opts.reduceMotion ? opts.reduceMotion() : false);
  function yawToward(target) {
    group.getWorldPosition(tmpV);
    const dx = target.x - tmpV.x;
    const dz = target.z - tmpV.z;
    return clamp(Math.atan2(dx, dz), -1.0, 1.0);
  }
  return {
    group,
    talk() { talkLevel = 1; },
    hop(h = 0.07) { hopT = 0; hopH = h; },
    lookAround() {
      manualYaw = -0.55;
      setTimeout(() => { manualYaw = 0.5; }, 550);
      setTimeout(() => { manualYaw = null; }, 1150);
    },
    lookAt(p) { lookTarget = p ? p.clone() : null; },
    setWipe(on) { wipe = WIPE_ON && on && tools ? 1 : 0; },
    setTools(on) {
      tools = on;
      wipe = WIPE_ON && on ? 1 : 0;
      for (const k of skins) {
        if (k.mug) k.mug.visible = on;
        k.cloth.visible = WIPE_ON && on && k.theme === skin;
      }
    },
    cheer(dur = 0.9) { cheerT = 0; cheerDur = dur; },
    setMug(kind) {
      putMug(kind);
      popT = 0;
    },
    setSkin,
    get skin() { return skin; },
    get mugName() { return mugName; },
    get heldMug() { return (skins.find((s) => s.theme === skin) || skins[0]).mug; },
    setHat(on, pop = false) {
      hatOn = on;
      for (const k of skins) if (k.hat) { k.hat.visible = on; k.hat.scale.copy(k.hat.userData.rs); }
      hatT = on && pop && !reduce() ? 0 : -1;
    },
    get hatOn() { return hatOn; },
    update(dt, t, camera) {
      if (hatT >= 0) {
        hatT += dt;
        const [sxz, sy] = hatScale(hatT / HAT_POP);
        for (const k of skins) if (k.hat) k.hat.scale.set(k.hat.userData.rs.x * sxz, k.hat.userData.rs.y * sy, k.hat.userData.rs.z * sxz);
        if (hatT >= HAT_POP) hatT = -1;
      }
      blinkT -= dt;
      if (blinkT < 0) { blinkLeft = 0.13; blinkT = 2.2 + Math.random() * 3; }
      if (blinkLeft > 0) blinkLeft -= dt;
      const ey = blinkLeft > 0 ? 0.12 : 1;
      for (const k of skins) k.eyeL.scale.y = k.eyeR.scale.y = ey;
      let want = 0;
      if (manualYaw !== null) want = manualYaw;
      else if (lookTarget) want = yawToward(lookTarget);
      else if (camera) want = yawToward(camera.position) * 0.6;
      eyeX = damp(eyeX, clamp((want - yaw) * 0.03, -0.012, 0.012), 20, dt);
      for (const k of skins) {
        k.eyeL.position.x = k.eyeBase[0].x + eyeX;
        k.eyeR.position.x = k.eyeBase[1].x + eyeX;
      }
      const prevYaw = yaw;
      yaw = damp(yaw, want, 5, dt);
      yawVel = dt > 0 ? (yaw - prevYaw) / dt : 0;
      rig.rotation.y = yaw;
      talkLevel = Math.max(0, talkLevel - dt * 5);
      const talkS = Math.abs(Math.sin(t * 20)) * 0.05 * talkLevel;
      let sy = 1 + talkS;
      let y = 0;
      let legTuck = 0;
      if (hopT >= 0) {
        hopT += dt;
        const pre = 0.08, air = 0.36, post = 0.16;
        if (hopT < pre) {
          sy *= 1 - 0.12 * Math.sin((hopT / pre) * Math.PI * 0.5);
        } else if (hopT < pre + air) {
          const k = (hopT - pre) / air;
          y = Math.sin(k * Math.PI) * hopH;
          sy *= 1 + 0.08 * Math.sin(k * Math.PI);
          legTuck = Math.sin(k * Math.PI) * 0.45;
        } else if (hopT < pre + air + post) {
          const k = (hopT - pre - air) / post;
          sy *= 1 - 0.1 * Math.sin(k * Math.PI);
        } else hopT = -1;
      }
      rig.position.y = y;
      for (const k of skins) k.body.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
      rig.rotation.z = reduce() ? 0 : Math.sin(t * 1.3) * 0.015;
      const walking = clamp(Math.abs(yawVel) * 1.4, 0, 1);
      stepPhase += dt * 16 * walking;
      for (const k of skins) {
        k.legs.forEach((leg, i) => {
          const side = i < 2 ? 1 : -1;
          const alt = i % 2 === 0 ? 1 : -1;
          leg.rotation.x = Math.sin(stepPhase + (i * Math.PI) / 2) * 0.45 * walking + legTuck * side * alt * 0.6;
        });
      }
      const w = WIPE[mugName] || WIPE.glass;
      const a = t * 4.2;
      for (const k of skins) {
        k.cloth.position.set(
          w.x + Math.cos(a) * 0.012 * wipe,
          w.y + Math.sin(a) * 0.026 * wipe,
          w.z,
        );
        k.cloth.rotation.set(0, w.ry, Math.sin(a) * 0.12 * wipe);
        k.armR.rotation.z = 0.25 + Math.sin(a) * 0.3 * wipe;
        k.armL.rotation.z = -0.08 + Math.sin(t * 1.7) * 0.05;
        k.socket.rotation.y = Math.sin(t * 0.7) * 0.25 * wipe;
      }
      if (cheerT >= 0) {
        cheerT += dt;
        const k = cheerT / cheerDur;
        const up = k < 0.15 ? Math.sin((k / 0.15) * Math.PI * 0.5) : k < 0.7 ? 1 : Math.max(0, 1 - (k - 0.7) / 0.3);
        const wig = Math.sin(cheerT * 24) * 0.08 * up;
        for (const sk of skins) { sk.armR.rotation.z += up * 1.05 + wig; sk.armL.rotation.z -= up * 1.05 + wig; }
        if (k >= 1) cheerT = -1;
      }
      if (popT >= 0) {
        popT += dt;
        const k = Math.min(popT / 0.45, 1);
        const s = 1 + Math.sin(k * Math.PI) * 0.25 * (1 - k);
        for (const sk of skins) sk.mug.scale.setScalar(Math.max(0.01, k < 0.15 ? k / 0.15 : s));
        if (k >= 1) { popT = -1; for (const sk of skins) sk.mug.scale.setScalar(1); }
      }
    },
  };
}
function makeScreen(assets, mesh, w, h, big) {
  const { ctx, tex, canvas } = assets.makeCanvas(w, h);
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  mesh.material = mat;
  mesh.castShadow = false;
  function draw(text) {
    const W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#151a3b';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e8f1ff';
    ctx.font = `bold ${Math.round(H * (big ? 0.5 : 0.56))}px Consolas, "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, H / 2 + H * 0.03);
    tex.needsUpdate = true;
  }
  return { draw };
}
export function createCodex(assets, opts = {}) {
  const group = new THREE.Group();
  const rig = new THREE.Group();
  group.add(rig);
  group.visible = false;
  const bristleMat = new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.8 });
  const BRUSH_TILT = -0.55;
  const skins = skinsOf(assets, 'codex').map((sk) => {
    rig.add(sk.root);
    const n = (name) => sk.root.getObjectByName(name);
    const k = {
      ...sk, head: n('head'), armL: n('arm_L'), armR: n('arm_R'), handR: n('hand_R'),
      legs: [n('leg_L'), n('leg_R')], glow: n('hover_glow'),
      face: makeScreen(assets, n('screen'), 256, 168, true),
      chest: makeScreen(assets, n('chest_screen'), 128, 77, false),
      hat: n('chef_hat'),
    };
    fitHat(k.hat, HAT_FIT.codex);
    if (k.hat) { k.hat.userData.rs = k.hat.scale.clone(); k.hat.visible = false; }
    k.chest.draw('>_');
    const brush = takeProp(sk.props, 'brush');
    brush.traverse((o) => { if (o.isMesh) o.material = sk.mat; });
    brush.getObjectByName('brush_bristles').material = bristleMat;
    k.tip = brush.getObjectByName('brush_tip');
    k.brushHold = new THREE.Group();
    k.brushHold.add(brush);
    brush.position.set(0, -0.045, 0);
    k.handR.add(k.brushHold);
    k.brushHold.rotation.set(0.15, 0, BRUSH_TILT);
    return k;
  });
  let skin = 'base';
  let cur = skins[0];
  function setSkin(theme) {
    const next = skins.find((k) => k.theme === theme) || skins[0];
    if (next === cur) return;
    cur = next;
    skin = next.theme;
    for (const k of skins) k.root.visible = k === cur;
  }
  for (const k of skins) k.root.visible = k === cur;
  const face = { draw: (txt) => { for (const k of skins) k.face.draw(txt); } };
  const HOME = new THREE.Vector3(0.46, 1.07, -0.32);
  const target = HOME.clone();
  let speed = 4;
  let follow = null;
  let faceText = '>_';
  let cursorT = 0;
  let cursorOn = true;
  let spinT = -1;
  let pose = 'idle';
  let headTarget = null;
  let hatOn = false;
  let hatT = -1;
  let talkLevel = 0;
  const prev = new THREE.Vector3();
  let flight = null;
  const reduce = () => (opts.reduceMotion ? opts.reduceMotion() : false);
  face.draw(faceText);
  const easeInOutCubic = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  function flyTo(to, dur, arc = 0.25) {
    if (flight && flight.resolve) flight.resolve();
    const from = group.position.clone();
    const ctrl = from.clone().lerp(to, 0.5);
    ctrl.y += arc;
    follow = null;
    target.copy(to);
    return new Promise((resolve) => {
      flight = { from, ctrl, to: to.clone(), t: 0, dur, resolve };
    });
  }
  return {
    group,
    HOME,
    get tip() { return cur.tip; },
    setSkin,
    get skin() { return skin; },
    setFace(text) {
      faceText = text;
      face.draw(text);
      if (text === '^_^' && !reduce()) spinT = 0;
    },
    setInk(hex) { bristleMat.color.set(hex); },
    setHat(on, pop = false) {
      hatOn = on;
      for (const k of skins) if (k.hat) { k.hat.visible = on; k.hat.scale.copy(k.hat.userData.rs); }
      hatT = on && pop && !reduce() ? 0 : -1;
    },
    get hatOn() { return hatOn; },
    talk() { talkLevel = 1; },
    setGlow(on) { for (const k of skins) if (k.glow) k.glow.visible = on; },
    setBrush(on) { for (const k of skins) k.brushHold.visible = on; },
    setFollow(p) { follow = p ? p.clone() : null; if (p) flight = null; },
    setPose(p) { pose = p; },
    lookAt(p) { headTarget = p ? p.clone() : null; },
    goHome(dur = 0.9) { return flyTo(HOME, dur, 0.12); },
    moveTo(p, dur = 0.9) { return flyTo(p, dur, 0.12); },
    flyIn() {
      group.visible = true;
      const r = reduce();
      group.position.copy(r ? new THREE.Vector3(0.95, 1.3, -0.45) : new THREE.Vector3(1.9, 1.75, -0.7));
      prev.copy(group.position);
      return flyTo(HOME, (r ? 0.6 : 1.1) * (opts.speedScale ? opts.speedScale() : 1), r ? 0.05 : 0.3);
    },
    update(dt, t, camera) {
      if (!group.visible) return;
      if (hatT >= 0) {
        hatT += dt;
        const [sxz, sy] = hatScale(hatT / HAT_POP);
        for (const k of skins) if (k.hat) k.hat.scale.set(k.hat.userData.rs.x * sxz, k.hat.userData.rs.y * sy, k.hat.userData.rs.z * sxz);
        if (hatT >= HAT_POP) hatT = -1;
      }
      talkLevel = Math.max(0, talkLevel - dt * 5);
      const talkS = Math.abs(Math.sin(t * 18)) * 0.045 * talkLevel;
      rig.scale.set(1 / Math.sqrt(1 + talkS), 1 + talkS, 1 / Math.sqrt(1 + talkS));
      prev.copy(group.position);
      if (flight) {
        flight.t += dt;
        const k = Math.min(flight.t / flight.dur, 1);
        const e = easeInOutCubic(k);
        const a = flight.from, c = flight.ctrl, b = flight.to;
        const u = 1 - e;
        group.position.set(
          u * u * a.x + 2 * u * e * c.x + e * e * b.x,
          u * u * a.y + 2 * u * e * c.y + e * e * b.y,
          u * u * a.z + 2 * u * e * c.z + e * e * b.z,
        );
        if (k >= 1) { const r = flight.resolve; flight = null; if (r) r(); }
      } else if (follow) {
        cur.tip.getWorldPosition(tmpV);
        tmpV2.copy(group.position).add(follow).sub(tmpV);
        group.position.lerp(tmpV2, 1 - Math.exp(-dt * 11));
      } else {
        group.position.lerp(target, 1 - Math.exp(-dt * speed));
      }
      const vx = dt > 0 ? (group.position.x - prev.x) / dt : 0;
      const bob = reduce() ? 0.004 : 0.012;
      rig.position.y = Math.sin(t * 2.2) * bob;
      const rz = Math.sin(t * 1.6) * 0.05 - clamp(vx * 0.12, -0.35, 0.35);
      rig.rotation.z = damp(rig.rotation.z, rz, 8, dt);
      if (spinT >= 0) {
        spinT += dt;
        const k = Math.min(spinT / 0.6, 1);
        rig.rotation.y = easeInOutCubic(k) * Math.PI * 2;
        if (k >= 1) { spinT = -1; rig.rotation.y = 0; }
      }
      for (const k of skins) {
        k.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(t * 2.2 + i * 1.3) * 0.18 - clamp(vx * 0.2, -0.4, 0.4); });
        k.glow.scale.setScalar(1 + Math.sin(t * 2.2) * 0.08);
      }
      let armRz = 0.15;
      let brushZ = BRUSH_TILT;
      if (follow || pose === 'paint') {
        armRz = 0.9 + Math.sin(t * 14) * 0.18;
        brushZ = BRUSH_TILT - 0.25 + Math.sin(t * 14) * 0.2;
      } else if (pose === 'conduct') {
        armRz = 0.85 + Math.sin(t * 7) * 0.35;
        brushZ = BRUSH_TILT + Math.sin(t * 7 + 0.6) * 0.25;
      } else if (pose === 'wave') {
        armRz = 1.4 + Math.sin(t * 9) * 0.3;
        brushZ = BRUSH_TILT + Math.sin(t * 9) * 0.35;
      }
      const aR = damp(cur.armR.rotation.z, armRz, 12, dt);
      const bZ = damp(cur.brushHold.rotation.z, brushZ, 12, dt);
      const aL = damp(cur.armL.rotation.z, -0.1 + Math.sin(t * 1.9) * 0.08, 8, dt);
      for (const k of skins) { k.armR.rotation.z = aR; k.brushHold.rotation.z = bZ; k.armL.rotation.z = aL; }
      let hx = 0, hy = 0;
      const look = follow ? null : (headTarget || (camera ? camera.position : null));
      if (look) {
        cur.head.getWorldPosition(tmpV);
        tmpV2.copy(look).sub(tmpV);
        group.getWorldQuaternion(tmpQ).invert();
        tmpV2.applyQuaternion(tmpQ);
        hy = clamp(Math.atan2(tmpV2.x, tmpV2.z), -0.8, 0.8);
        hx = clamp(-Math.atan2(tmpV2.y, Math.hypot(tmpV2.x, tmpV2.z)), -0.35, 0.35);
      }
      const ry = damp(cur.head.rotation.y, hy, 7, dt);
      const rx = damp(cur.head.rotation.x, hx, 7, dt);
      for (const k of skins) { k.head.rotation.y = ry; k.head.rotation.x = rx; }
      cursorT += dt;
      if (cursorT > 0.5) {
        cursorT = 0;
        cursorOn = !cursorOn;
        if (faceText === '>_') face.draw(cursorOn ? '>_' : '> ');
      }
    },
  };
}
