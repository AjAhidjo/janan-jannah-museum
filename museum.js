import * as THREE from "three";
import { makePerson } from "./characters.js";

const C = window.CONFIG;
const $ = id => document.getElementById(id);
const show = (id, on = true) => $(id).classList.toggle("hidden", !on);

$("welcome-text").textContent = C.welcome;
$("question").textContent = C.question;
$("final-text").textContent = C.finalText;
if (C.music) $("music").src = C.music;

// secret admin entrance (double-click / double-tap)
let lastTap = 0;
$("secret").onpointerup = () => {
  if (Date.now() - lastTap < 500) location.href = "admin.html";
  lastTap = Date.now();
};

const scene = new THREE.Scene();
scene.background = new THREE.Color("#ece7de");
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
$("scene").appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight("#ffffff", "#8d8072", 2));
const sun = new THREE.DirectionalLight("#fff3df", 1.2);
sun.position.set(8, 8, 6);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 10, bottom: -10 });
sun.shadow.mapSize.set(2048, 1024);
sun.target.position.set(12, 0, -2);
scene.add(sun, sun.target);

function plane(w, h, material, x, y, z) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.position.set(x, y, z);
  scene.add(m);
  return m;
}
const std = (color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
plane(60, 10, std("#f3efe8"), 12, 5, -4);
const floor = plane(60, 20, std("#cfc5b6", 0.35), 12, 0, 4);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;

function canvasTexture(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, g: canvas.getContext("2d"), texture };
}

const GAP = 3.2;
const frames = C.photos.map((p, i) => {
  const { canvas, g, texture } = canvasTexture(600, 760);
  g.fillStyle = i < 4 ? "#e8c9cf" : "#c9d6e8";
  g.fillRect(0, 0, 600, 760);
  g.fillStyle = "#333";
  g.font = "44px Georgia";
  g.textAlign = "center";
  g.fillText(p.caption, 300, 390);
  if (p.url) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const s = Math.max(600 / img.width, 760 / img.height);
      g.drawImage(img, (600 - img.width * s) / 2, (760 - img.height * s) / 2, img.width * s, img.height * s);
      texture.needsUpdate = true;
    };
    img.src = p.url;
  }
  plane(1.66, 2.06, std("#2b2623"), i * GAP, 2.45, -3.98);
  const art = plane(1.5, 1.9, new THREE.MeshBasicMaterial({ map: texture }), i * GAP, 2.45, -3.96);
  art.userData = { canvas, url: p.url, caption: p.caption };
  return art;
});

const tvX = C.photos.length * GAP + 0.4;
const tv = canvasTexture(1024, 576);
plane(2.96, 1.74, std("#111"), tvX, 2.5, -3.98);
plane(2.8, 1.58, new THREE.MeshBasicMaterial({ map: tv.texture }), tvX, 2.5, -3.96);

function writeTV(text) {
  const g = tv.g;
  g.fillStyle = "#fffaf0";
  g.fillRect(0, 0, 1024, 576);
  g.fillStyle = "#2b2230";
  g.font = "60px Georgia";
  g.textAlign = "center";
  const lines = [""];
  text.split(" ").forEach(word => {
    const last = lines.length - 1;
    if (g.measureText(lines[last] + word).width > 900) lines.push(word + " ");
    else lines[last] += word + " ";
  });
  lines.forEach((l, i) => g.fillText(l.trim(), 512, 300 + (i - (lines.length - 1) / 2) * 76));
  tv.texture.needsUpdate = true;
}

const him = makePerson("him");
const her = makePerson("her");
him.group.position.set(-0.8, 0, -2.4);
her.group.position.set(0.8, 0, -2.4);
scene.add(him.group, her.group);

const last = C.photos.length;
let stop = 0, time = 0, kneel = 0, msg = -1, asked = false, answered = false;

function go(n) {
  if (answered) return;
  stop = Math.max(0, Math.min(last, n));
  time = 0;
  msg = -1;
  asked = false;
  show("proposal", false);
  show("bubble", stop < last);
  if (stop < last) $("bubble").textContent = C.photos[stop].caption;
  writeTV(C.messages[0] || "");
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

$("login-btn").onclick = () => {
  show("login-screen", false);
  show("welcome-screen");
  if (C.music) $("music").play().catch(() => {});
};
$("enter-btn").onclick = () => {
  show("welcome-screen", false);
  show("museum");
  resize();
  go(0);
};
$("prev-btn").onclick = () => go(stop - 1);
$("next-btn").onclick = () => go(stop + 1);
addEventListener("keydown", e => {
  if (e.key === "ArrowRight") go(stop + 1);
  if (e.key === "ArrowLeft") go(stop - 1);
});

// swipe to move, tap a picture to see it clearly
let startX = 0, startY = 0;
const ray = new THREE.Raycaster();
renderer.domElement.onpointerdown = e => { startX = e.clientX; startY = e.clientY; };
renderer.domElement.onpointerup = e => {
  const dx = e.clientX - startX;
  if (Math.abs(dx) > 50) return go(stop + (dx < 0 ? 1 : -1));
  if (Math.abs(e.clientY - startY) > 10) return;
  ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);
  const hit = ray.intersectObjects(frames)[0];
  if (!hit) return;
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
  answered = true;
  show("proposal", false);
  show("bubble", false);
  show("controls", false);
  show("final");
};
$("replay-btn").onclick = () => location.reload();

const clock = new THREE.Clock();
let camX = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  const ease = 1 - Math.exp(-3 * dt);
  const target = stop === last ? tvX : stop * GAP;
  camX += (target - camX) * ease;

  // distance adjusts so phones and laptops both see the whole picture
  const dist = Math.max(5.5, 1.8 / (0.466 * camera.aspect));
  camera.position.set(camX, 2.3, -4 + dist);
  camera.lookAt(camX, 1.8, -4);

  let walking = false;
  [[him, -0.8, 1], [her, 0.8, -1]].forEach(([p, offset, side]) => {
    const d = target + offset - p.group.position.x;
    const moving = Math.abs(d) > 0.08;
    walking = walking || moving;
    p.group.position.x += d * ease;
    const face = moving ? Math.sign(d) * Math.PI / 2 : stop === last ? side * Math.PI / 2 : 0;
    p.group.rotation.y += (face - p.group.rotation.y) * ease * 2;
  });

  // TV messages, then he kneels, then the question
  let kneeling = false;
  if (stop === last && !walking) {
    time += dt;
    const n = Math.floor(time / 3);
    if (n < C.messages.length) {
      if (n !== msg) { msg = n; writeTV(C.messages[n]); }
    } else {
      kneeling = true;
      const after = time - C.messages.length * 3;
      if (!answered) {
        writeTV(C.question);
        show("bubble");
        $("bubble").textContent = C.speech;
        if (after > 3.5 && !asked) { asked = true; show("proposal"); }
      }
    }
  }
  kneel += ((kneeling ? 1 : 0) - kneel) * ease;
  him.update(t, walking, kneel);
  her.update(t, walking, kneel);
  renderer.render(scene, camera);
});