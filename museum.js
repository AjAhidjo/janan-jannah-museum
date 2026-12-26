import * as THREE from "three";
import { makePerson } from "./characters.js";

const C = window.CONFIG;
const $ = id => document.getElementById(id);
const show = (id, on = true) => $(id).classList.toggle("hidden", !on);
const messages = C.messages || [];
const videos = C.videos || [];

$("welcome-text").textContent = C.welcome;
$("question").textContent = C.question;
$("final-text").textContent = C.finalText;
if (C.music) $("music").src = C.music;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#dcd8d0");
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$("scene").appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight("#ffffff", "#9c9083", 2.1));
const sun = new THREE.DirectionalLight("#fff3df", 0.9);
sun.position.set(4, 10, 5);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11 });
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun);

const std = (color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
const flat = map => new THREE.MeshBasicMaterial({ map });
function mesh(parent, geo, material, x, y, z) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
const plane = (parent, w, h, material, x, y, z) => mesh(parent, new THREE.PlaneGeometry(w, h), material, x, y, z);

// square room: floor, ceiling, four walls
const R = 8;
const floor = plane(scene, R * 2, R * 2, std("#d8d0c3", 0.3), 0, 0, 0);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
plane(scene, R * 2, R * 2, new THREE.MeshBasicMaterial({ color: "#2e2d2c" }), 0, 5, 0).rotation.x = Math.PI / 2;
const [north, east, south, west] = [[0, -R, 0], [R, 0, -Math.PI / 2], [0, R, Math.PI], [-R, 0, Math.PI / 2]].map(([x, z, angle]) => {
  const wall = new THREE.Group();
  wall.position.set(x, 0, z);
  wall.rotation.y = angle;
  scene.add(wall);
  plane(wall, R * 2, 5, std("#f5f2ec"), 0, 2.5, 0);
  plane(wall, R * 2, 0.15, std("#8d8478"), 0, 0.075, 0.01);
  return wall;
});

function canvasTexture(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, g: canvas.getContext("2d"), texture };
}
function write(screen, text, bg = "#fffaf0", colour = "#2b2230") {
  const { g, canvas, texture } = screen;
  const w = canvas.width, h = canvas.height;
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = colour;
  g.font = "56px Georgia";
  g.textAlign = "center";
  const lines = [""];
  String(text).split(" ").forEach(word => {
    const i = lines.length - 1;
    if (lines[i] && g.measureText(lines[i] + word).width > w - 100) lines.push(word + " ");
    else lines[i] += word + " ";
  });
  lines.forEach((l, i) => g.fillText(l.trim(), w / 2, h / 2 + 20 + (i - (lines.length - 1) / 2) * 72));
  texture.needsUpdate = true;
}

// eight pictures, two on each wall
const spots = [[west, -3], [west, 3], [north, -5], [north, 5], [east, -3], [east, 3], [south, -5], [south, 5]];
const frames = C.photos.slice(0, 8).map((p, i) => {
  const [wall, x] = spots[i];
  const art = canvasTexture(600, 760);
  write(art, p.caption, i < 4 ? "#e8c9cf" : "#c9d6e8");
  if (p.url) {
    const img = new Image();
    img.onload = () => {
      const s = Math.max(600 / img.width, 760 / img.height);
      art.g.drawImage(img, (600 - img.width * s) / 2, (760 - img.height * s) / 2, img.width * s, img.height * s);
      art.texture.needsUpdate = true;
    };
    img.src = p.url;
  }
  plane(wall, 1.75, 2.15, std("#1f1b19"), x, 2.3, 0.02);
  plane(wall, 1.64, 2.04, std("#ffffff"), x, 2.3, 0.03);
  const pic = plane(wall, 1.45, 1.85, flat(art.texture), x, 2.3, 0.04);
  pic.userData = { canvas: art.canvas, url: p.url, caption: p.caption };
  return pic;
});

// message TV (north wall) and video TV (south wall)
function makeTV(wall) {
  const screen = canvasTexture(1024, 576);
  plane(wall, 4.16, 2.41, std("#111111"), 0, 2.3, 0.02);
  screen.mesh = plane(wall, 4, 2.25, flat(screen.texture), 0, 2.3, 0.04);
  return screen;
}
const tv = makeTV(north);
const videoTV = makeTV(south);
write(tv, "Come closer ❤️");
write(videoTV, videos.length ? "Our videos 🎬 Tap to play" : "Our videos 🎬", "#141216", "#ffffff");

const video = document.createElement("video");
video.crossOrigin = "anonymous";
video.playsInline = true;
video.preload = "metadata";
let clip = 0, resumeMusic = false;
if (videos.length) video.src = videos[0];
const videoTexture = new THREE.VideoTexture(video);
videoTexture.colorSpace = THREE.SRGBColorSpace;
video.onplay = () => {
  videoTV.mesh.material.map = videoTexture;
  resumeMusic = resumeMusic || !$("music").paused;
  $("music").pause();
};
const musicBack = () => {
  if (resumeMusic) $("music").play().catch(() => {});
  resumeMusic = false;
};
video.onpause = musicBack;
function nextClip() {
  if (!videos.length) return;
  clip = (clip + 1) % videos.length;
  video.src = videos[clip];
  video.play().catch(() => {});
}
video.onended = () => (clip < videos.length - 1 ? nextClip() : musicBack());
const toggleVideo = () => videos.length && (video.paused ? video.play().catch(() => {}) : video.pause());

// benches in front of each TV
[-4.5, 4.5].forEach(z => {
  mesh(scene, new THREE.BoxGeometry(2.2, 0.12, 0.6), std("#b99a73", 0.6), 0, 0.33, z).castShadow = true;
  [-0.9, 0.9].forEach(x => mesh(scene, new THREE.BoxGeometry(0.1, 0.28, 0.5), std("#222222"), x, 0.14, z));
});

const him = makePerson("him");
const her = makePerson("her");
him.group.position.set(-0.5, 0, 0);
her.group.position.set(0.5, 0, 0);
scene.add(him.group, her.group);

// buttons
const css = document.createElement("style");
css.textContent = `#controls{justify-content:center;gap:10px}#controls .btn{user-select:none;-webkit-user-select:none;touch-action:none;padding:10px 0;width:52px;font-size:1.3rem}
#tv-bar{position:fixed;left:0;right:0;bottom:calc(90px + env(safe-area-inset-bottom,0px));display:flex;justify-content:center;gap:10px}`;
document.head.appendChild(css);
const held = {};
$("controls").innerHTML = "";
[["⟲", "q"], ["◀", "ArrowLeft"], ["▲", "ArrowUp"], ["▼", "ArrowDown"], ["▶", "ArrowRight"], ["⟳", "e"]].forEach(([label, key]) => {
  const b = document.createElement("button");
  b.className = "btn";
  b.textContent = label;
  b.onpointerdown = () => (held[key] = true);
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => (held[key] = false);
  b.oncontextmenu = e => e.preventDefault();
  $("controls").appendChild(b);
});
addEventListener("keydown", e => (held[e.key] = true));
addEventListener("keyup", e => (held[e.key] = false));
addEventListener("blur", () => Object.keys(held).forEach(k => (held[k] = false)));

const bar = document.createElement("div");
bar.id = "tv-bar";
bar.innerHTML = '<button class="btn light hidden"></button><button class="btn light hidden">Next video</button>';
$("museum").insertBefore(bar, $("viewer"));
const [playBtn, nextBtn] = bar.children;
const sitBtn = document.createElement("button");
sitBtn.className = "btn light hidden";
bar.appendChild(sitBtn);
let seated = false, stood = false, side = -1, sitting = 0;
function sitDown() {
  seated = true;
  yaw = side < 0 ? 0 : Math.PI;
  pitch = 0;
  goal = null;
  Object.keys(held).forEach(k => (held[k] = false));
}
function standUp() {
  seated = false;
  stood = true;
  [him, her].forEach(p => (p.group.position.z = side * 3.6));
}
sitBtn.onclick = () => (seated ? standUp() : sitDown());

let paused = false, near = "", time = 0, msg = -1, stage = "walk", stageTime = 0, goal = null, yaw = 0, pitch = 0;
playBtn.onclick = () => (near === "video" ? toggleVideo() : (paused = !paused));
nextBtn.onclick = nextClip;

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 1 ? 68 : 52;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
$("enter-btn").onclick = () => {
  show("welcome-screen", false);
  show("museum");
  resize();
};

// drag to look around, tap to walk or open a picture
let down = null;
const ray = new THREE.Raycaster();
const el = renderer.domElement;
let zoom = 1, pinch = 0;
const fingers = new Map();
const setZoom = z => {
  zoom = THREE.MathUtils.clamp(z, 0.45, 1.35);
  camera.zoom = 1 / zoom;
  camera.updateProjectionMatrix();
};
el.addEventListener("wheel", e => { e.preventDefault(); setZoom(zoom + e.deltaY * 0.001); }, { passive: false });
el.onpointerdown = e => {
  fingers.set(e.pointerId, e);
  el.setPointerCapture(e.pointerId);
  pinch = 0;
  if (fingers.size > 1) { if (down) down.moved = true; return; }
  down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
};
el.onpointermove = e => {
  if (!fingers.has(e.pointerId)) return;
  fingers.set(e.pointerId, e);
  if (fingers.size > 1) {
    const [p, q] = [...fingers.values()];
    const gap = Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY);
    if (pinch && gap) setZoom(zoom * pinch / gap);
    pinch = gap;
    return;
  }
  if (!down) return;
  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.moved = true;
  if (down.moved) {
    yaw += (e.clientX - down.lx) * 0.009;
    pitch = THREE.MathUtils.clamp(pitch + (e.clientY - down.ly) * 0.006, -0.8, 1.2);
  }
  down.lx = e.clientX;
  down.ly = e.clientY;
};
el.onpointercancel = e => { fingers.delete(e.pointerId); down = null; };
el.onpointerup = e => {
  fingers.delete(e.pointerId);
  const tap = down && !down.moved;
  down = null;
  if (!tap) return;
  ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);
  const hit = ray.intersectObjects([...frames, videoTV.mesh, floor])[0];
  if (!hit) return;
  if (hit.object === videoTV.mesh) return toggleVideo();
  if (hit.object === floor) return (goal = hit.point.clone());
  const { canvas, url, caption } = hit.object.userData;
  $("viewer-img").src = url || canvas.toDataURL();
  $("viewer-caption").textContent = caption;
  show("viewer");
};
$("close-viewer").onclick = () => show("viewer", false);

// the No button runs away
const no = $("no-btn");
function escape(e) {
  e.preventDefault();
  const yes = $("yes-btn").getBoundingClientRect();
  let x, y;
  do {
    x = 10 + Math.random() * (innerWidth - no.offsetWidth - 20);
    y = 10 + Math.random() * (innerHeight - no.offsetHeight - 20);
  } while (x < yes.right + 10 && x + no.offsetWidth > yes.left - 10 &&
           y < yes.bottom + 10 && y + no.offsetHeight > yes.top - 10);
  Object.assign(no.style, { position: "fixed", left: x + "px", top: y + "px" });
  no.blur();
}
["pointerenter", "pointerdown", "click", "focus"].forEach(n => no.addEventListener(n, escape));
$("yes-btn").onclick = () => {
  stage = "yes";
  show("proposal", false);
  show("bubble", false);
  show("final");
};
$("replay-btn").onclick = () => location.reload();

const clamp = v => THREE.MathUtils.clamp(v, -R + 0.8, R - 0.8);
function turn(group, angle, amount) {
  const diff = Math.atan2(Math.sin(angle - group.rotation.y), Math.cos(angle - group.rotation.y));
  group.rotation.y += diff * Math.min(1, amount);
}
// move a person towards a point, returns true while walking
const blocked = (x, z) => Math.abs(x) < 1.5 && Math.abs(Math.abs(z) - 4.5) < 0.65;
function walk(p, x, z, dt, speed, solid = true) {
  const dx = x - p.group.position.x, dz = z - p.group.position.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.08) return false;
  const step = Math.min(dist, speed * dt);
  const pos = p.group.position;
  let nx = pos.x + dx / dist * step, nz = pos.z + dz / dist * step;
  if (solid && blocked(nx, nz)) {
    if (!blocked(nx, pos.z) && Math.abs(dx) > 0.3) nz = pos.z;
    else {
      // go round the end of the bench
      nx = pos.x + (pos.x < 0 ? -step : step);
      nz = pos.z;
      if (blocked(nx, nz)) return false;
    }
  }
  pos.x = nx;
  pos.z = nz;
  turn(p.group, Math.atan2(dx, dz), dt * 10);
  return true;
}

const clock = new THREE.Clock();
const camPos = new THREE.Vector3(0, 2.6, 4.5);
const camLook = new THREE.Vector3(0, 1.4, 0);
let kneel = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  const ease = 1 - Math.exp(-5 * dt);
  const me = him.group.position, she = her.group.position;
  let walking = false, herWalking = false;
  const open = !$("museum").classList.contains("hidden") && $("viewer").classList.contains("hidden");

  if (stage === "walk" && open) {
    if (held.q) yaw += 1.8 * dt;
    if (held.e) yaw -= 1.8 * dt;
    const way = (held.ArrowUp ? 1 : 0) - (held.ArrowDown ? 1 : 0);
    const across = (held.ArrowRight ? 1 : 0) - (held.ArrowLeft ? 1 : 0);
    if (seated && (way || across || goal)) standUp();
    if (seated) {
      walking = walk(him, -0.5, side * 4.55, dt, 2.2, false);
      herWalking = walk(her, 0.5, side * 4.55, dt, 2.2, false);
      const face = side < 0 ? Math.PI : 0;
      if (!walking) turn(him.group, face, dt * 8);
      if (!herWalking) turn(her.group, face, dt * 8);
    } else {
      if (way || across) {
        goal = null;
        const dx = -Math.sin(yaw) * way + Math.cos(yaw) * across;
        const dz = -Math.cos(yaw) * way - Math.sin(yaw) * across;
        walking = walk(him, clamp(me.x + dx), clamp(me.z + dz), dt, 2.6);
      } else if (goal) {
        walking = walk(him, clamp(goal.x), clamp(goal.z), dt, 2.6);
        if (!walking) goal = null;
      }
      // she walks beside him
      herWalking = walk(her, clamp(me.x + Math.cos(yaw)), clamp(me.z - Math.sin(yaw)), dt, 2.9);
    }

    near = Math.abs(me.x) < 3.5 && me.z < -3 ? "messages" : Math.abs(me.x) < 3.5 && me.z > 3 ? "video" : "";
    const zone = !!near && Math.abs(me.x) < 2.6;
    if (!near) stood = false;
    else side = me.z < 0 ? -1 : 1;
    if (zone && !seated && !stood) sitDown();
    if (near === "messages" && seated && !walking && !paused && messages.length) {
      time += dt;
      const n = Math.floor(time / 3);
      if (n >= messages.length) stage = "move";
      else if (n !== msg) write(tv, messages[(msg = n)]);
    }
    if (near !== "video" && !video.paused) video.pause();
  }

  if (stage === "move") {
    write(tv, C.question);
    if (seated) [him, her].forEach(p => (p.group.position.z = -5));
    seated = false;
    near = "";
    goal = null;
    stage = "go";
  }
  if (stage === "go") {
    walking = walk(him, -0.7, -5.6, dt, 2.2, false);
    herWalking = walk(her, 0.7, -5.6, dt, 2.2, false);
    if (!walking && !herWalking) stage = "kneel";
  }
  if (stage === "kneel" || stage === "yes") {
    turn(him.group, Math.PI / 2, dt * 6);
    turn(her.group, -Math.PI / 2, dt * 6);
    stageTime += dt;
    if (stage === "kneel") {
      $("bubble").textContent = C.speech;
      show("bubble");
      if (stageTime > 3.5) show("proposal");
    }
  }

  // caption for the nearest picture
  if (stage === "walk") {
    const p = new THREE.Vector3();
    const close = frames.find(f => f.getWorldPosition(p) && Math.hypot(p.x - me.x, p.z - me.z) < 2.6);
    show("bubble", !!close && !seated);
    if (close) $("bubble").textContent = close.userData.caption;
  }

  show("controls", stage === "walk");
  playBtn.classList.toggle("hidden", !(near === "messages" || (near === "video" && videos.length)));
  playBtn.textContent = (near === "video" ? video.paused : paused) ? "▶ Play" : "⏸ Pause";
  nextBtn.classList.toggle("hidden", !(near === "video" && videos.length > 1));

  // camera follows from behind and stays inside the room
  sitBtn.classList.toggle("hidden", !(stage === "walk" && near));
  sitBtn.textContent = seated ? "Stand up" : "Sit";
  const wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3();
  if (stage === "walk" && seated) {
    const back = camera.aspect < 1 ? 4.5 : 3.2;
    const sx = Math.sin(yaw), cz = Math.cos(yaw);
    wantPos.set(clamp(sx * back), 2.2 + pitch, clamp(side * 4.5 + cz * back));
    wantLook.set(-sx * 3.5, 1.4, side * 4.5 - cz * 3.5);
  } else if (stage === "walk") {
    const back = 3.8;
    wantPos.set(clamp(me.x + Math.sin(yaw) * back), 2.5 + pitch, clamp(me.z + Math.cos(yaw) * back));
    wantLook.set(me.x - Math.sin(yaw) * 1.5, 1.4, me.z - Math.cos(yaw) * 1.5);
  } else {
    wantPos.set(0, 2.2, camera.aspect < 1 ? -0.6 : -1.6);
    wantLook.set(0, 0.9, -6);
  }
  camPos.lerp(wantPos, ease);
  camLook.lerp(wantLook, ease);
  camera.position.copy(camPos);
  camera.lookAt(camLook);

  kneel += ((stage === "kneel" || stage === "yes" ? 1 : 0) - kneel) * ease * 0.6;
  sitting += ((seated && !walking && !herWalking ? 1 : 0) - sitting) * ease;
  if (!seated) sitting = 0;
  him.update(t, walking, kneel, sitting);
  her.update(t, herWalking, kneel, sitting);
  renderer.render(scene, camera);
});
