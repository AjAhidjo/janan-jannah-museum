import * as THREE from "three";

const materials = {};
const mat = c => materials[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, side: THREE.DoubleSide });
function add(parent, geo, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}
const pivot = (parent, x, y, z = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
const ball = (r, ...a) => new THREE.SphereGeometry(r, 32, 24, ...a);
const tube = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 24);
// smooth body shape from [radius, height] points
const body = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 32);

export function makePerson(type) {
  const him = type === "him";
  const skin = "#ffe0d0";
  const hair = him ? "#1c1512" : "#241714";
  const top = him ? "#1f3b3a" : "#a3262f";
  const pants = "#1d1f2b";
  const shoe = "#2a1c18";
  const group = new THREE.Group();
  const hips = pivot(group, 0, 0.88);

  const legs = [-0.085, 0.085].map(x => {
    const thigh = pivot(hips, x, 0);
    add(thigh, tube(0.085, 0.064, 0.42), pants, 0, -0.21);
    const knee = pivot(thigh, 0, -0.42);
    add(knee, ball(0.064), pants);
    add(knee, tube(0.064, 0.05, 0.4), pants, 0, -0.2);
    add(knee, ball(0.065), shoe, 0, -0.415, 0.045).scale.set(1, 0.65, 1.8);
    return { thigh, knee };
  });

  const torso = add(hips, body(him
    ? [[0, -0.07], [0.15, -0.04], [0.14, 0.12], [0.18, 0.38], [0.17, 0.5], [0.07, 0.57], [0, 0.57]]
    : [[0, -0.07], [0.155, -0.02], [0.105, 0.17], [0.145, 0.36], [0.135, 0.48], [0.06, 0.56], [0, 0.56]]), top);
  torso.scale.z = 0.7;

  if (him) {
    // red vest, open in a V at the front
    const vest = add(hips, body([[0.158, 0], [0.152, 0.12], [0.19, 0.38], [0.178, 0.5], [0.09, 0.56]]), "#15161c");
    vest.scale.z = 0.75;
    const v = new THREE.Shape();
    v.moveTo(-0.07, 0.56); v.lineTo(0.07, 0.56); v.lineTo(0, 0.3);
    add(hips, new THREE.ShapeGeometry(v), top, 0, 0, 0.147);
    [0.24, 0.16, 0.08].forEach(y => add(hips, ball(0.012), "#2a1013", 0, y, 0.128));
  }

  const arms = [-1, 1].map(side => {
    const arm = pivot(hips, side * (him ? 0.21 : 0.165), 0.47);
    arm.rotation.z = side * 0.08;
    add(arm, ball(0.058), top);
    add(arm, tube(0.055, 0.042, 0.27), top, 0, -0.135);
    add(arm, tube(0.042, 0.03, 0.27), him ? top : skin, 0, -0.39);
    add(arm, ball(0.038), skin, 0, -0.55).scale.set(0.85, 1.25, 0.7);
    return arm;
  });

  add(hips, tube(0.047, 0.052, 0.12), skin, 0, 0.6);
  const head = pivot(hips, 0, 0.77);
  add(head, ball(0.14), skin).scale.set(0.97, 1.1, 0.97);
  [-1, 1].forEach(s => {
    add(head, ball(0.03), skin, s * 0.136, -0.005, 0).scale.set(0.5, 1, 0.7);
    add(head, ball(0.025), "#ffffff", s * 0.048, 0.008, 0.119).scale.set(1.1, 0.8, 0.6);
    add(head, ball(0.014), "#2b1a12", s * 0.048, 0.008, 0.133);
    add(head, ball(0.004), "#ffffff", s * 0.048 + 0.005, 0.014, 0.147);
    add(head, new THREE.BoxGeometry(0.048, 0.008, 0.008), hair, s * 0.05, 0.05, 0.132).rotation.z = -s * 0.1;
    add(head, ball(0.022), "#eea296", s * 0.078, -0.04, 0.104).scale.set(1.2, 0.7, 0.4);
  });
  add(head, ball(0.014), "#e8b594", 0, -0.025, 0.137);
  const smile = add(head, new THREE.TorusGeometry(0.031, 0.006, 8, 24, Math.PI), "#b4545c", 0, -0.062, 0.127);
  smile.rotation.z = Math.PI;

  const crown = add(head, ball(0.151, 0, Math.PI * 2, 0, Math.PI * 0.4), hair, 0, 0.012, -0.004);
  crown.scale.y = 1.12;
  crown.rotation.x = -0.25;
  const back = him ? 0.64 : 0.74;
  add(head, ball(0.149, Math.PI / 2 + 1.05, Math.PI * 2 - 2.1, 0, Math.PI * back), hair, 0, 0.008, -0.006).scale.y = 1.1;
  if (him) {
    add(head, ball(0.07), hair, 0.025, 0.135, 0.07).scale.set(1.5, 0.55, 1);
  } else {
    add(head, ball(0.14), hair, 0, -0.17, -0.09).scale.set(1.15, 1.8, 0.45);
    [-1, 1].forEach(s => add(head, ball(0.05), hair, s * 0.125, -0.1, 0).scale.set(0.7, 3, 0.9));
  }

  const ring = add(arms[1], new THREE.TorusGeometry(0.028, 0.008, 12, 24), "#ffd45a", 0, -0.62);
  ring.visible = false;

  function update(t, walking, k, sit = 0) {
    const s = walking ? Math.sin(t * 7) * 0.45 : 0;
    const kneel = him ? k : 0;
    legs[0].thigh.rotation.x = s * (1 - kneel) - Math.PI / 2 * kneel;
    legs[0].knee.rotation.x = Math.max(0, -s) * (1 - kneel) + Math.PI / 2 * kneel;
    legs[1].thigh.rotation.x = -s * (1 - kneel);
    legs[1].knee.rotation.x = Math.max(0, s) * (1 - kneel) + Math.PI / 2 * kneel;
    hips.position.y = 0.88 - 0.42 * kneel + Math.sin(t * 2) * 0.005;
    arms[0].rotation.x = -s * 0.7;
    arms[1].rotation.x = s * 0.7 * (1 - kneel) - 1.4 * kneel;
    head.rotation.z = Math.sin(t * 1.2) * 0.02;
    if (sit > 0.01) {
      legs.forEach(l => {
        l.thigh.rotation.x = -Math.PI / 2 * sit;
        l.knee.rotation.x = Math.PI / 2 * sit;
      });
      hips.position.y = 0.88 - 0.36 * sit;
      arms.forEach(a => (a.rotation.x = -0.55 * sit));
    }
    ring.visible = kneel > 0.8;
    // she raises her hands in surprise
    if (!him && k > 0.8) arms.forEach(a => (a.rotation.x = -1.6));
  }

  group.scale.setScalar(0.85);
  return { group, update };
}
