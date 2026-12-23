import { locations } from "./inventory/catalog.js";
import * as T from "three";
import { traveller, pose } from "./villagers.js";
import { places, letters } from "./story.js";
import {
  createJourney,
  objective,
  closest,
  distance,
  interactions,
  reach,
  finished,
} from "./journey.js";
import { roads, ground } from "./roads.js";
import { explorePlaces } from "./worldmap.js";

const walkSpeed = 3.05;
const runSpeed = 5.8;

// Render the portrait tokens with the same costumes as the 3D actors.
export function portraits(renderer, actors, heroIndex = 6) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-0.285, 0.285, 0.295, -0.275, 0.1, 8);
  scene.background = new T.Color("#e3cda4");
  const key = new T.DirectionalLight(0xffe9cf, 2.05);
  key.position.set(-1, 2, 3);
  scene.add(key, new T.HemisphereLight(0xfffaf1, 0xffdec0, 1.77));
  const size = renderer.getSize(new T.Vector2());
  renderer.setSize(144, 144, false);
  const images = actors.map((m, i) => {
    const person = m.clone();
    person.position.set(0, 0, 0);
    person.scale.setScalar(0.51);
    person.rotation.y = i === heroIndex ? 0.39 : -0.34;
    scene.add(person);
    camera.position.set(0, 0.81, 3);
    camera.lookAt(0, 0.704, 0);
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL("image/webp");
    scene.remove(person);
    return url;
  });
  renderer.setSize(size.x, size.y, false);
  return images;
}

export function walking(scene, people, camera, controls, app) {
  const p = app.hero;
  let player = traveller(p.outfit);
  const grid = roads(scene, p);
  const origin = createJourney();
  if (!grid.pass(p.x, p.z)) Object.assign(p, { x: origin.x, z: origin.z });
  const halo = new T.Mesh(
    new T.RingGeometry(0.342, 0.385, 48),
    new T.MeshBasicMaterial({ color: 0xffde84, side: T.DoubleSide }),
  );
  halo.rotation.x = -Math.PI / 2;
  // Share scene depth so buildings occlude both the traveller and the foot ring.
  scene.add(player, halo);
  const markers = new Map();
  for (const [id, [name, x, z, n]] of Object.entries(places)) {
    if (n !== undefined) {
      const m = people[n];
      m.position.set(x, ground(x, z), z);
      m.rotation.y = z > 6 ? Math.PI - 0.35 : 0.22;
    }
    const marker = document.createElement("button");
    marker.className = "pin";
    marker.innerText = name;
    marker.hidden = true;
    marker.dataset.action = "approach:" + id;
    document.querySelector("#world").append(marker);
    markers.set(id, marker);
  }
  const offset = new T.Vector3(),
    pt = new T.Vector3();
  let stride = 0,
    moved = 0,
    path = [],
    lastTap = null,
    routeSpeed = walkSpeed,
    onArrival = null,
    destination = null,
    stuck = 0;
  function stop() {
    path = [];
    lastTap = null;
    routeSpeed = walkSpeed;
    destination = null;
    onArrival = null;
    stuck = 0;
  }
  function go(x, z, id, arrive) {
    stop();
    const nodes = grid.route(x, z, id ? reach - 0.32 : 0.34);
    if (!nodes) return app.notify("此处难以落脚，试试附近的石板路");
    path = nodes;
    destination = id;
    onArrival = arrive;
  }
  function tapGround(x, z, { clientX, clientY, timeStamp, pointerType }) {
    // Accelerate the original route: the camera has moved since the first tap.
    if (
      lastTap &&
      pointerType === lastTap.pointerType &&
      timeStamp - lastTap.timeStamp <= 350 &&
      Math.hypot(clientX - lastTap.clientX, clientY - lastTap.clientY) <=
        (pointerType === "touch" ? 24 : 10)
    ) {
      routeSpeed = runSpeed;
      lastTap = null;
      return;
    }
    go(x, z);
    lastTap = { clientX, clientY, timeStamp, pointerType };
  }
  function travel(right, up, dt, fast, angle) {
    if (p.bag.boost > 0) dt *= 1.2;
    if (right || up) {
      stop();
      const len = (dt * (fast ? runSpeed : walkSpeed)) / Math.hypot(right, up);
      moved += grid.move(
        (right * Math.cos(angle) - up * Math.sin(angle)) * len,
        (-right * Math.sin(angle) - up * Math.cos(angle)) * len,
      );
    } else if (path.length) {
      const [u, v] = path[0],
        dx = u - p.x,
        dz = v - p.z,
        dist = Math.hypot(dx, dz);
      const f = Math.min(1, (dt * routeSpeed) / Math.max(dist, 0.001));
      const d = grid.move(dx * f, dz * f);
      moved += d;
      if (Math.hypot(u - p.x, v - p.z) < 0.018) path.shift();
      else if (d < 0.003) stuck += dt;
      else stuck = 0;
      if (stuck > 0.5) {
        stop();
        app.notify("前方受阻，换个方向试试");
      }
    }
    if (destination && !path.length) {
      const [, x, z] = places[destination];
      p.angle = Math.atan2(x - p.x, z - p.z);
      const arrive = onArrival;
      stop();
      arrive?.();
    }
  }
  let framing = 1;
  function focus() {
    framing = 1;
    controls.enablePan = false;
    controls.zoomToCursor = false;
    controls.maxPolarAngle = 1.19;
    controls.minZoom = 0.6;
    controls.maxZoom = 6.4;
    controls.target.set(p.x, ground(p.x, p.z) + 0.54, p.z);
    // At the starting dock, look from the river to keep the landing in view.
    const atDock = Math.hypot(p.x - origin.x, p.z - origin.z) < 1.5;
    camera.position.set(7, 29, atDock ? -38 : 38).add(controls.target);
    camera.zoom = innerWidth < 700 ? 3.55 : 2.68;
    camera.updateProjectionMatrix();
    controls.update();
  }
  function update(t) {
    const y = ground(p.x, p.z),
      active = app.playing();
    const step = Math.min(1, moved * 28);
    stride += moved * 7;
    if (moved) app.dirty();
    moved = 0;
    player.position.set(p.x, y + 0.022 * step * Math.sin(stride) ** 2, p.z);
    player.rotation.y = p.angle;
    pose(player, 6, t, stride, step);
    halo.position.set(p.x, y + 0.035, p.z);
    halo.rotation.x =
      -Math.PI / 2 +
      Math.atan((ground(p.x, p.z + 0.15) - ground(p.x, p.z - 0.15)) / 0.3);
    halo.visible = active;
    halo.scale.setScalar(1 + 0.04 * Math.sin(t * 3));
    for (const [id, [, x, z, n]] of Object.entries(places)) {
      if (n === undefined) continue;
      const m = people[n];
      if (active)
        m.rotation.y =
          distance(p, id) < 2.2
            ? Math.atan2(p.x - x, p.z - z)
            : z > 6
              ? Math.PI - 0.35
              : 0.22;
      pose(m, n, t);
    }
    if (active) {
      offset.copy(camera.position).sub(controls.target);
      // 在观景台附近逐渐拉开镜头，保留玩家的手动缩放比例。
      const reveal =
        1 - T.MathUtils.smoothstep(Math.hypot(p.x - 39, p.z - 60.4), 2, 9);
      const wide = Math.min(0.74, camera.right / 21);
      const factor = T.MathUtils.lerp(
        1,
        wide / (innerWidth < 700 ? 3.55 : 2.68),
        reveal,
      );
      if (factor !== framing) {
        camera.zoom = T.MathUtils.clamp(
          (camera.zoom * factor) / framing,
          controls.minZoom,
          controls.maxZoom,
        );
        camera.updateProjectionMatrix();
        framing = factor;
      }
      const pan =
        reveal * (1 - T.MathUtils.smoothstep(camera.zoom, wide, wide * 1.75));
      controls.target.set(
        p.x + (innerWidth < 700 ? 11.35 : 6.4) * pan,
        y + 0.54 + 6.75 * pan,
        p.z + 2.5 * pan,
      );
      camera.position.copy(controls.target).add(offset);
      controls.update();
      camera.updateMatrixWorld();
    }
    const targets = objective(p)?.at ?? [];
    for (const [id, b] of markers) {
      const [, x, z, n] = places[id],
        target = targets.includes(id);
      const visible =
        target ||
        (locations[id] && distance(p, id) < 4.4) ||
        explorePlaces[id] ||
        n !== undefined ||
        (letters[id] && !p.notes.includes(id)) ||
        (id === "home" && finished(p, "house")) ||
        (id === "stall" && finished(p, "open"));
      b.hidden = true;
      if (
        !active ||
        !visible ||
        app.blocked() ||
        (!target && (app.quiet() || distance(p, id) > 5.8))
      )
        continue;
      pt.set(
        x,
        ground(x, z) +
          (n !== undefined
            ? 1.19
            : id === "stall" && finished(p, "open")
              ? 1.92
              : 1.04),
        z,
      ).project(camera);
      const left = ((pt.x + 1) * innerWidth) / 2,
        top = ((1 - pt.y) * innerHeight) / 2;
      if (
        left < 50 ||
        left > innerWidth - 50 ||
        top < 120 ||
        top > innerHeight - 84
      )
        continue;
      if (
        !target &&
        Math.abs(left - innerWidth * 0.5) < 40 &&
        top > innerHeight * 0.5 - 15
      )
        continue;
      b.hidden = false;
      b.classList.toggle("dest", target);
      b.style.transform =
        "translate(-50%,-100%) translate(" +
        Math.round(left) +
        "px," +
        Math.round(top) +
        "px)";
    }
    if (active)
      app.status(
        interactions(p),
        closest(p, targets),
        destination,
        path.length > 0,
      );
  }
  function setOutfit(outfit) {
    const next = traveller(outfit);
    next.position.copy(player.position);
    next.rotation.copy(player.rotation);
    next.scale.copy(player.scale);
    scene.remove(player);
    scene.add(next);
    player = next;
  }
  return {
    get player() {
      return player;
    },
    // 只读的可行走判断，供小狗等纯表现 NPC 在街道上选择落脚点。
    pass: grid.pass,
    routeFrom: grid.routeFrom,
    setOutfit,
    travel,
    tapGround,
    focus,
    update,
    stop,
    go,
    get moving() {
      return path.length > 0;
    },
  };
}
