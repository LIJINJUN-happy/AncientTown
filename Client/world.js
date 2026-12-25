import { navigation } from "./navigation.js";
import { inkPass } from "./ink.js";
import { grove } from "./garden.js";
import { surfaces } from "./surfaces.js";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { landscape, boat, spots } from "./land.js";
import { mansionHousehold } from "./mansion-household.js";
import { buildGateGuards } from "./gate-guards.js";
import { resident, detailLevel } from "./villagers.js";
import { crowdWanderers, localWanderers } from "./ambient-crowd.js";
import { folk, sites } from "./town.js";
import { createBarkDirector, createBarkLayer } from "./ambient-barks.js";
import {
  nightWatchLines,
  villageBarkLines,
  streetLines,
} from "./bark-lines.js";
import { walking, portraits } from "./walking.js";
import { revival } from "./revival.js";
import { levelName } from "./upgrades.js";
import { explorePlaces } from "./worldmap.js";
import { seasonLook } from "./seasons.js";
import { seasonWeather } from "./season-weather.js";
import { wildlife } from "./wildlife.js";
import { addYunxiAmbient } from "./ambient-life.js";
import { buildYunxiWaterfallVisual } from "./yunxi-waterfall-visual.js";
import { buildYunxiSacredTree } from "./yunxi-sacred-tree.js";
import { treeWildlife } from "./tree-wildlife.js";
import { nightWildlife } from "./night-wildlife.js";
import { nightWatch } from "./night-watch.js";
import { villageLife } from "./village-life.js";
import { houseDoorways } from "./doorways.js";
import { boatPose } from "./river-boats.js";
import { rainAgeHours, rainAt } from "./rain-schedule.js";
import { rainWeather } from "./rain-weather.js";
import { rainPuddles } from "./rain-puddles.js";
import { createSnowmen } from "./snowmen.js";
import { createUmbrellas, selectUmbrellaModels } from "./umbrella.js";
export function world(select, time, follow, app) {
  const root = document.querySelector("#world"),
    scene = new T.Scene(),
    camera = new T.OrthographicCamera(-15, 15, 10, -10, 0.1, 160),
    renderer = new T.WebGLRenderer({ antialias: true });
  root.append(renderer.domElement);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  scene.background = new T.Color(0xffedd1);
  scene.fog = new T.Fog(0xffefd8, 56, 76);
  const sun = new T.DirectionalLight(0xffe2b6, 2.2),
    sky = new T.HemisphereLight(0xfffaff, 0xc4b4aa, 1.86);
  sun.position.set(-16, 26, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -22,
    right: 22,
    top: 22,
    bottom: -22,
    far: 75,
  });
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00025;
  scene.add(sun, sky);
  const town = landscape(scene, app.levels);
  const paint = inkPass(renderer),
    foliage = grove(scene);
  surfaces(scene);
  const sacredTree = buildYunxiSacredTree(scene, foliage);
  const waves = new T.InstancedMesh(
      new T.BoxGeometry(1, 0.01, 0.032),
      new T.MeshBasicMaterial({
        color: 0xc3f9df,
        transparent: true,
        opacity: 0.64,
      }),
      240,
    ),
    dummy = new T.Object3D();
  scene.add(waves);
  const boats = Array.from({ length: 5 }, () => boat(scene)),
    people = Array.from({ length: 55 }, (_, i) => resident(i));
  scene.add(...people);
  // 云溪新街与县衙广场的固定镇民：沿用通用居民模型，只作人气布景，不进入可交互名册。
  const townsfolk = [
    [-3.2, -33.2, 2, 1.2],
    [8.5, 34.7, 4, -1.4],
    [-18.5, 34.7, 0, 0.7],
    [29.5, 34.85, 1, -1.8],
    [15.6, 34.7, 5, 0.4],
    [-36.5, 34.9, 3, 1.9],
    [4.1, -34.6, 4, -0.8],
  ].map(([x, z, kind, angle]) => {
    const m = resident(kind);
    m.position.set(x, 0.022, z);
    m.rotation.y = angle;
    scene.add(m);
    return { m, kind };
  });
  // Keep the chosen resident visible even behind a foreground roof.
  const portrait = new T.Scene(),
    keyLight = new T.DirectionalLight(0xffe4c3, 2.15);
  portrait.add(new T.HemisphereLight(0xfff9fd, 0xffdac7, 1.72), keyLight);
  let visiting = -1,
    heading = 0,
    frameZoom = 1;
  const offset = new T.Vector3(),
    axis = new T.Vector3(0, 1, 0);
  function track(i) {
    const switching = visiting !== -1;
    if (switching) scene.add(people[visiting]);
    visiting = i;
    const close = i !== -1;
    canvas.style.cursor = "grab";
    controls.enablePan = !close;
    controls.zoomToCursor = !close;
    controls.maxPolarAngle = close ? 1.61 : 1.26;
    controls.minZoom = close ? frameZoom * 0.62 : 0.22;
    controls.maxZoom = close ? frameZoom * 3.55 : 18;
    if (!close) return;
    const person = people[i];
    portrait.add(person);
    heading = person.rotation.y;
    controls.target.copy(person.position);
    controls.target.y += 0.52;
    camera.position
      .set(0, 5, 51)
      .applyAxisAngle(axis, heading + 0.32)
      .add(controls.target);
    if (!switching) camera.zoom = frameZoom;
    camera.updateProjectionMatrix();
    controls.update();
  }
  function followStep() {
    const m = people[visiting];
    offset
      .copy(camera.position)
      .sub(controls.target)
      .applyAxisAngle(axis, m.rotation.y - heading);
    heading = m.rotation.y;
    controls.target.copy(m.position);
    controls.target.y +=
      0.525 + 0.235 * T.MathUtils.smoothstep(camera.zoom / frameZoom, 1, 2.12);
    camera.position.copy(controls.target).add(offset);
    keyLight.position.set(-0.65, 1, 1).applyAxisAngle(axis, heading);
    controls.update();
  }
  const canvas = renderer.domElement;
  let down;
  function pick(e) {
    if (visiting !== -1 || app.playing()) return -1;
    const scale = (innerHeight * camera.zoom) / (2 * camera.top);
    let best = -1,
      dist = Infinity;
    people.forEach((m, i) => {
      if (!m.visible) return;
      p.copy(m.position);
      p.y += 0.515;
      p.project(camera);
      const x = ((p.x + 1) * innerWidth) / 2 - e.clientX,
        y = ((1 - p.y) * innerHeight) / 2 - e.clientY;
      const d = Math.hypot(
        x / Math.max(13, scale * 0.22),
        y / Math.max(15, scale * 0.49),
      );
      if (d <= 1 && d < dist) {
        best = i;
        dist = d;
      }
    });
    return best;
  }
  canvas.addEventListener("pointerdown", (e) => {
    down =
      e.isPrimary && e.button === 0 ? [e.clientX, e.clientY, pick(e)] : null;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!e.buttons) canvas.style.cursor = pick(e) >= 0 ? "pointer" : "grab";
  });
  canvas.addEventListener("pointerup", (e) => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) {
      if (app.playing() && !app.blocked()) {
        const ray = new T.Raycaster();
        ray.setFromCamera(
          new T.Vector2(
            (e.clientX / innerWidth) * 2 - 1,
            1 - (e.clientY / innerHeight) * 2,
          ),
          camera,
        );
        const hit = ray.ray.intersectPlane(
          new T.Plane(new T.Vector3(0, 1, 0), 0),
          new T.Vector3(),
        );
        if (hit) walker.tapGround(hit.x, hit.z, e);
      } else if (down[2] !== -1) follow(down[2]);
    }
    down = null;
  });
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.maxPolarAngle = 1.26;
  controls.minPolarAngle = 0.24;
  controls.minZoom = 0.22;
  controls.maxZoom = 18;
  controls.enableDamping = true;
  controls.screenSpacePanning = false;
  const walker = walking(scene, people, camera, controls, app);
  const faces = portraits(renderer, [...people.slice(0, 6), walker.player]);
  function refreshHero() {
    walker.setOutfit(app.hero.outfit);
    faces[6] = portraits(renderer, [walker.player], 0)[0];
  }
  const develop = revival(scene, town, app.hero);
  const weatherView = seasonWeather(scene);
  const animals = wildlife(scene, walker.pass);
  const ambientLife = addYunxiAmbient(scene, { pass: walker.pass });
  const boundaryWaterfall = buildYunxiWaterfallVisual(scene);
  const treeAnimals = treeWildlife(scene, foliage.trees, Math.random);
  const nocturnal = nightWildlife(scene, camera);
  const doors = houseDoorways(scene, walker.pass);
  const routing = { routeFrom: walker.routeFrom, doors };
  const village = villageLife(scene, walker.pass, Math.random, routing);
  const crowd = crowdWanderers(people, walker.pass, Math.random, routing);
  const locals = localWanderers(townsfolk, walker.pass, Math.random, routing);
  const nightShift = nightWatch(scene, walker.pass, Math.random, routing);
  // 环境短话：55 位常驻镇民、新街 7 位、赶牲畜/散步的村人、夜间打更与归人。
  // 话由 bark-lines.js 提供，气泡只挂在 #world 内，不抢面板、人物卡和对话的层级。
  const barkLayer = createBarkLayer({ container: root });
  const updateHousehold = mansionHousehold(scene);
  const palaceGreeting = buildGateGuards(scene);
  const barkSources = [];
  const barkSourceById = new Map();
  function addBarkSource(model, lines, lift = 1.4) {
    if (!model || !Array.isArray(lines) || !lines.length) return;
    const id = "yunxi-bark-" + barkSources.length;
    const source = { id, model, lift, lines };
    barkSources.push(source);
    barkSourceById.set(id, source);
  }
  people.forEach((model, i) =>
    addBarkSource(model, streetLines(folk[i % folk.length][1], i), 1.4),
  );
  locals.states.forEach((state, i) =>
    addBarkSource(
      state.m,
      streetLines(folk[state.kind % folk.length][1], people.length + i),
      1.4,
    ),
  );
  village.actors.forEach((entry) =>
    addBarkSource(
      entry.root,
      villageBarkLines(entry.root.name),
      entry.type === "rider" ? 1.55 : 1.4,
    ),
  );
  nightShift.actors.forEach((actor) =>
    addBarkSource(actor.root, nightWatchLines(actor.root.name), 1.4),
  );
  const barkDirector = createBarkDirector({
    speakers: barkSources,
    nearRadius: 3.25,
    nearCooldown: [24, 40],
    farRange: [5.5, 34],
    farCooldown: [42, 70],
    farGap: [9, 16],
    firstDelay: [2.6, 5],
    duration: [2.6, 3.7],
  });
  const barkSeen = new Map();
  const barkPoint = new T.Vector3();
  function updateBarks(sec) {
    const enabled = visiting === -1 && !app.blocked?.();
    const greeting = palaceGreeting(sec, walker.player.position, enabled && app.playing());
    if (!enabled) {
      barkSeen.clear();
      barkDirector.update(sec, barkSeen, { enabled: false });
      barkLayer.hide();
      return;
    }
    const hx = walker.player.position.x,
      hz = walker.player.position.z;
    barkSeen.clear();
    for (const source of barkSources) {
      const model = source.model;
      if (!model.visible || !model.parent) continue;
      barkPoint
        .set(model.position.x, model.position.y + source.lift, model.position.z)
        .project(camera);
      if (barkPoint.z <= -1 || barkPoint.z >= 1) continue;
      const sx = ((barkPoint.x + 1) * innerWidth) / 2;
      const sy = ((1 - barkPoint.y) * innerHeight) / 2;
      if (sx < 32 || sx > innerWidth - 32 || sy < 118 || sy > innerHeight - 90)
        continue;
      barkSeen.set(
        source.id,
        Math.hypot(model.position.x - hx, model.position.z - hz),
      );
    }
    const ambient = barkDirector.update(sec, barkSeen, {
      enabled: true,
      allowNear: app.playing(),
      allowFar: true,
    });
    const active = greeting || ambient;
    if (!active) {
      barkLayer.hide();
      return;
    }
    const source = greeting || barkSourceById.get(active.id);
    const model = source?.model;
    if (!model || !model.visible) {
      barkLayer.hide();
      return;
    }
    barkPoint
      .set(model.position.x, model.position.y + source.lift, model.position.z)
      .project(camera);
    if (barkPoint.z <= -1 || barkPoint.z >= 1) {
      barkLayer.hide();
      return;
    }
    const sx = ((barkPoint.x + 1) * innerWidth) / 2;
    const sy = ((1 - barkPoint.y) * innerHeight) / 2;
    if (sx < 0 || sx > innerWidth || sy < 0 || sy > innerHeight) {
      barkLayer.hide();
      return;
    }
    barkLayer.show(active.text, { kind: active.kind, speaker: model.name });
    barkLayer.move(sx, sy);
  }
  const rainView = rainWeather(scene);
  const puddles = rainPuddles(scene, walker.pass);
  const snowmen = createSnowmen(scene);
  const rainOverride = (() => {
    if (typeof location === "undefined") return null;
    const r = new URLSearchParams(location.search).get("rain");
    return ["drizzle", "light", "heavy"].includes(r) ? r : null;
  })();
  // 撑伞名单：主角、所有普通镇民、新街镇民、新漫游者（老人/孩子）与夜间行人；
  // 牵牛伯/小禾/老赵和骑手所在的 herder / rider 组刻意不在名单里，动物也没有伞。
  const umbrellas = createUmbrellas(
    selectUmbrellaModels({
      hero: walker.player,
      people,
      locals: locals.states,
      village: village.actors,
      nightShift: nightShift.actors,
    }),
  );
  const move = navigation(
    camera,
    controls,
    () => visiting === -1 && !app.blocked(),
    walker.travel,
  );
  scene.add(sun.target);
  function focus(i) {
    track(-1);
    const [x, , z] = spots[i] || [0, 0, 0];
    controls.target.set(x, i === 3 ? 4 : i >= 6 ? 1.35 : 3.65, z);
    camera.position.set(x + 20, 33, z + 38);
    camera.zoom = spots[i] ? 1.7 : 0.55;
    camera.updateProjectionMatrix();
    controls.update();
  }
  walker.focus();
  function resize() {
    const a = innerWidth / innerHeight,
      h = Math.max(11.45, 15 / Math.max(0.61, a));
    const ratio = camera.zoom / frameZoom;
    frameZoom = h * 1.39 * Math.min(1, a * 2.05);
    if (visiting !== -1) {
      controls.minZoom = frameZoom * 0.62;
      controls.maxZoom = frameZoom * 3.55;
      camera.zoom = frameZoom * ratio;
    }
    Object.assign(camera, { left: -a * h, right: a * h, top: h, bottom: -h });
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  }
  resize();
  window.addEventListener("resize", resize);
  const regionLabels = Object.entries(explorePlaces).map(([id, o]) => ({
    id,
    name: o.name,
    spot: [o.x, 1.2, o.z],
  }));
  const labelSpots = [...spots, ...regionLabels.map((r) => r.spot)];
  const labels = [
    ...sites.map((name, i) => ({ name, run: () => select(i) })),
    ...regionLabels.map((r) => ({
      name: r.name,
      run: () => app.approach?.(r.id),
    })),
  ].map((entry, i) => {
    let b = document.createElement("button");
    b.className = i < sites.length ? "place" : "place region";
    b.textContent = entry.name;
    b.addEventListener("click", entry.run);
    root.append(b);
    return b;
  });
  const shownLevels = [];
  function refreshLevelLabels() {
    const levels = app.levels?.() || [];
    for (let i = 0; i < sites.length; i++) {
      const lv = levels[i] || 1;
      if (shownLevels[i] === lv) continue;
      shownLevels[i] = lv;
      labels[i].textContent = `${sites[i]} · ${levelName(i, lv)}`;
      labels[i].dataset.level = String(lv);
    }
  }
  refreshLevelLabels();
  let t = 0,
    ambientTime = 0,
    last = performance.now();
  const p = new T.Vector3();
  const air = {
    baseDay: new T.Color(0xffefd8),
    baseNight: new T.Color(0x33496e),
    springDay: new T.Color(0xf4f2d9),
    springNight: new T.Color(0x304846),
    autumnDay: new T.Color(0xf8e3bf),
    autumnNight: new T.Color(0x40394a),
    winterDay: new T.Color(0xe4edf4),
    winterNight: new T.Color(0x2e4056),
    day: new T.Color(),
    night: new T.Color(),
    sunBase: new T.Color(0xffe2b6),
    sunWarm: new T.Color(0xffd09a),
    sunCold: new T.Color(0xdfeaff),
    sun: new T.Color(),
    rain: new T.Color(0x8e9ba4),
  };
  renderer.setAnimationLoop((now) => {
    if (app.inside?.()) {
      last = now;
      barkLayer.hide();
      barkDirector.clear();
      return;
    }
    const dt = Math.max(0, Math.min(0.25, (now - last) / 1000));
    const hour = time(dt);
    last = now;
    t = hour.total;
    ambientTime += dt;
    const look = seasonLook(hour.day, hour.hour);
    const rainState = rainAt(look, rainOverride);
    const rainAge = rainAgeHours(look, hour.clock, rainOverride);
    controls.enabled = !app.dialog();
    controls.update();
    move(dt);
    const light = Math.min(
      1,
      Math.max(0, Math.sin(((hour.clock - 6) * Math.PI) / 12) * 2),
    );
    walker.update(now / 1000);
    develop(t);
    town.upgrade(app.levels?.());
    refreshLevelLabels();
    sun.target.position.set(controls.target.x, 0, controls.target.z);
    sun.position.set(-16, 26, 11).add(sun.target.position);
    air.day
      .copy(air.baseDay)
      .lerp(air.springDay, look.spring * 0.28)
      .lerp(air.autumnDay, look.autumn * 0.38)
      .lerp(air.winterDay, look.snow * 0.72);
    air.night
      .copy(air.baseNight)
      .lerp(air.springNight, look.spring * 0.22)
      .lerp(air.autumnNight, look.autumn * 0.34)
      .lerp(air.winterNight, look.snow * 0.7);
    scene.fog.color.copy(air.night).lerp(air.day, light);
    if (rainState.amount > 0)
      scene.fog.color.lerp(air.rain, rainState.amount * 0.34);
    air.sun
      .copy(air.sunBase)
      .lerp(air.sunWarm, look.autumn * 0.55)
      .lerp(air.sunCold, look.snow * 0.55);
    sun.color.copy(air.sun);
    sun.intensity =
      (0.18 + light * (2 - look.snow * 0.22)) * (1 - rainState.amount * 0.32);
    sky.intensity =
      (1.32 + 0.53 * light + look.snow * 0.12) * (1 - rainState.amount * 0.2);
    sky.color.set(0x759bea).lerp(new T.Color(0xfffaff), light);
    scene.background.copy(scene.fog.color);
    for (let i = 0; i < 240; i++) {
      dummy.position.set(
        ((i * 13.71 + t * 0.32) % 124) - 62,
        -0.364,
        1.15 + ((i * 3.71) % 5.64),
      );
      dummy.scale.x = 0.29 + 0.24 * Math.sin(t * 2 + i);
      dummy.updateMatrix();
      waves.setMatrixAt(i, dummy.matrix);
    }
    waves.instanceMatrix.needsUpdate = true;
    boats.forEach((m, i) => {
      const pose = boatPose(t, i);
      m.position.set(pose.x, pose.y, pose.z);
      m.rotation.y = pose.yaw;
    });
    for (let i = 0; i < 6; i++) people[i].visible = i < hour.pop;
    crowd.update(dt, ambientTime, hour.pop, hour.clock);
    people.forEach((m, i) => {
      if (!m.visible) return;
      detailLevel(
        m,
        i,
        visiting !== -1
          ? i !== visiting
          : (innerHeight * camera.zoom) / (2 * camera.top) < 75,
      );
    });
    locals.update(dt, ambientTime, hour.clock);
    if (visiting >= hour.pop) follow(0);
    if (visiting !== -1) followStep();
    foliage.update(light, look, camera);
    const quality = innerWidth < 760 ? 0.5 : innerWidth < 1100 ? 0.78 : 1;
    const sceneryLook =
      rainState.amount > 0
        ? {
            ...look,
            petals: look.petals * (1 - rainState.amount),
            leaves: look.leaves * (1 - rainState.amount * 0.65),
          }
        : look;
    weatherView.update(
      sceneryLook,
      dt,
      ambientTime,
      controls.target,
      camera,
      quality,
    );
    rainView.update(
      rainState,
      dt,
      ambientTime,
      controls.target,
      camera,
      quality,
    );
    puddles.update(rainState, rainAge);
    snowmen.update(look);
    animals.update(dt, ambientTime, look, camera, app.hero, hour.clock);
    ambientLife.update(dt, ambientTime, hour.clock, app.hero);
    boundaryWaterfall.update(
      ambientTime,
      camera,
      app.playing() ? walker.player : null,
    );
    sacredTree.update(ambientTime, camera);
    treeAnimals.update(dt, ambientTime, look, camera, hour.clock);
    nocturnal.update(dt, hour.clock, look, ambientTime, camera, rainState);
    updateHousehold(ambientTime);
    village.update(dt, ambientTime, hour.clock);
    nightShift.update(dt, ambientTime, hour.clock);
    updateBarks(now / 1000);
    umbrellas.update(rainState.amount);
    paint(scene, camera, visiting === -1 ? null : portrait);
    labels.forEach((b, i) => {
      p.set(...labelSpots[i]);
      p.y += 0.7;
      p.project(camera);
      b.style.transform =
        "translate(-50%,-100%) translate(" +
        Math.round(((p.x + 1) * innerWidth) / 2) +
        "px," +
        Math.round(((1 - p.y) * innerHeight) / 2) +
        "px)";
      const top = ((1 - p.y) * innerHeight) / 2;
      b.hidden =
        app.playing() ||
        visiting !== -1 ||
        p.z < -1 ||
        p.z > 1 ||
        Math.abs(p.x) > 1 - 84 / innerWidth ||
        top < (innerWidth <= 760 ? 160 : 118) ||
        top > innerHeight - (innerWidth <= 760 ? 138 : 90);
    });
  });
  return {
    faces,
    walker,
    refreshHero,
    play() {
      track(-1);
      walker.focus();
    },
    focus,
    track,
    detail() {
      camera.zoom =
        camera.zoom > frameZoom * 1.6 ? frameZoom : frameZoom * 2.25;
      camera.updateProjectionMatrix();
    },
    zoom(f) {
      camera.zoom = T.MathUtils.clamp(
        camera.zoom * f,
        controls.minZoom,
        controls.maxZoom,
      );
      camera.updateProjectionMatrix();
    },
  };
}
