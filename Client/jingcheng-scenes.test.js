import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {
  buildCapitalScene,
  CAPITAL_CITY_HOUSES,
  CAPITAL_CITY_PLACES,
  CAPITAL_CITY_WALKERS,
  CAPITAL_OUTER_HOUSES,
  CAPITAL_OUTER_HOUSE_STYLES,
  CAPITAL_OUTER_LANDMARKS,
  CAPITAL_OUTER_TOWERS,
  CAPITAL_SCENE_KEYS,
  CAPITAL_SITES,
} from "./jingcheng-scenes.js";
import volumeJingcheng from "./volume-jingcheng.js";
import { box, roofAt, flush, paint } from "./models.js";

test("卷五章图十处旧景与京城总图齐全：每处有镜头气氛、三个看点与可切换的入口数据", () => {
  assert.deepEqual(CAPITAL_SCENE_KEYS, [
    "city",
    "street",
    "dock",
    "inn",
    "tea",
    "mansion",
    "archive",
    "sluice",
    "gate",
    "hall",
    "bridge",
  ]);
  for (const key of CAPITAL_SCENE_KEYS) {
    const site = CAPITAL_SITES[key];
    assert.equal(site.key, key);
    assert.ok(site.name && site.name.length >= 2, key);
    assert.ok(site.note && site.note.length >= 8, key);
    assert.equal(site.landmarks.length, 3, key);
    assert.ok(
      site.landmarks.every(([name, text]) => name && text && text.length > 16),
      key,
    );
    assert.equal(typeof site.look.bg, "number", key);
    assert.ok(site.look.sunIntensity > 0, key);
    assert.ok(Array.isArray(site.hero) && site.hero.length === 3, key);
    assert.ok(site.hero[1] >= 0.03 && site.hero[1] < 0.2, key);
  }
  assert.notEqual(CAPITAL_SITES.street.look.bg, CAPITAL_SITES.bridge.look.bg);
  assert.ok(CAPITAL_SITES.bridge.look.fog !== undefined);
  assert.equal(CAPITAL_SITES.gate.zoom < 1, true);
  assert.equal(CAPITAL_SITES.city.zoom < 0.7, true);
});

test("京城总图把卷五十处旧景都摆进可入街巷，总图本身是完整城郭", () => {
  const city = buildCapitalScene("city");
  city.group.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(city.group);
  assert.ok(
    bounds.min.x < -84 && bounds.max.x > 84,
    "再度外拓的东西城墙和城外田坡应有足够展开",
  );
  assert.ok(bounds.min.z < -38 && bounds.max.z > 62, "北河与新南门应完整入画");
  assert.ok(bounds.max.y > 9, "京城应出现高于宫城低檐的多层楼宇");
  assert.ok(CAPITAL_CITY_HOUSES.length >= 30, "京城至少新添三十家街景房屋");
  assert.equal(
    new Set(CAPITAL_CITY_HOUSES.map((house) => house.sign)).size,
    CAPITAL_CITY_HOUSES.length,
    "新铺面的匾额名不应重复",
  );
  assert.equal(CAPITAL_CITY_PLACES.length, 10, "新增街景不能变成可入景点");
  assert.ok(
    CAPITAL_OUTER_HOUSES.length >= 100,
    "再次扩城至少新添一百户街景房子",
  );
  assert.ok(
    new Set(CAPITAL_OUTER_HOUSES.map((house) => house.style)).size >= 12,
    "外坊房子应使用十几种不同样式",
  );
  assert.ok(CAPITAL_OUTER_HOUSE_STYLES.length >= 12);
  assert.equal(
    new Set(CAPITAL_OUTER_HOUSES.map((house) => `${house.x},${house.z}`)).size,
    CAPITAL_OUTER_HOUSES.length,
    "外坊新房不应叠在同一位置",
  );
  assert.ok(CAPITAL_OUTER_TOWERS.length >= 3, "外坊应有几座只供观赏的高层楼宇");
  for (const kind of ["temple", "ancestor", "garden", "tower"])
    assert.ok(
      CAPITAL_OUTER_LANDMARKS.some((landmark) => landmark.kind === kind),
      `京城外坊应有 ${kind} 景观`,
    );
  for (const landmark of CAPITAL_OUTER_LANDMARKS)
    assert.ok(
      !CAPITAL_CITY_PLACES.some((place) => place.name === landmark.name),
    );
  assert.ok(
    CAPITAL_CITY_WALKERS.length >= 40,
    "再度扩城后应有更多只供观看的行人",
  );
  for (const walker of CAPITAL_CITY_WALKERS) {
    assert.equal(walker.length, 5);
    assert.ok(walker.every((value) => Number.isFinite(value)));
    assert.ok(walker[4] > 0, "行人要沿街往返");
  }
  for (const house of CAPITAL_CITY_HOUSES) {
    assert.ok(house.sign && house.sign.length >= 2, "house sign");
    assert.ok(house.floors >= 1 && house.floors <= 3, house.sign);
    assert.ok(
      house.x > -41.4 && house.x < 41.4 && house.z > -23 && house.z < 32,
      house.sign,
    );
    assert.ok(
      !CAPITAL_CITY_PLACES.some((place) => place.name === house.sign),
      `${house.sign} 只作街景`,
    );
  }
  for (const house of CAPITAL_OUTER_HOUSES) {
    assert.ok(
      house.style >= 0 && house.style < CAPITAL_OUTER_HOUSE_STYLES.length,
    );
    assert.ok(
      Math.abs(house.x) < 77 && house.z > -23 && house.z < 53,
      "外坊房子必须都在新的城墙以内",
    );
  }
  assert.deepEqual(
    CAPITAL_CITY_PLACES.map((place) => place.key).sort(),
    CAPITAL_SCENE_KEYS.filter((key) => key !== "city").sort(),
  );
  for (const place of CAPITAL_CITY_PLACES) {
    assert.ok(CAPITAL_SITES[place.key], place.key);
    assert.ok(
      place.name && Number.isFinite(place.x + place.y + place.z),
      place.key,
    );
  }
  assert.equal(volumeJingcheng.steps.length, 18);
  for (const step of volumeJingcheng.steps)
    assert.ok(CAPITAL_SITES[step.scene], step.id);
  assert.equal(
    volumeJingcheng.steps.filter((step) => step.scene === "gate").length,
    1,
  );
  assert.equal(
    volumeJingcheng.steps.filter((step) => step.scene === "hall").length,
    6,
  );
  assert.equal(volumeJingcheng.steps.at(-1).scene, "street");
});

test("卷五章图十处旧景与京城总图都能在 Node 下构图、合批并跑动动画（不会在无 canvas 环境里报错）", () => {
  for (const key of CAPITAL_SCENE_KEYS) {
    const entry = buildCapitalScene(key);
    assert.ok(entry.group.isObject3D, key);
    const box3 = new T.Box3().setFromObject(entry.group);
    assert.ok(Number.isFinite(box3.min.x + box3.max.y), key);
    assert.ok(box3.max.y - box3.min.y > 2.5, key);
    let meshes = 0,
      tris = 0;
    entry.group.traverse((obj) => {
      if (!obj.isMesh) return;
      meshes++;
      const geo = obj.geometry;
      if (geo?.attributes?.position) tris += geo.attributes.position.count;
      if (!geo?.attributes?.position) return;
      const pos = geo.attributes.position;
      for (let i = 0; i < Math.min(pos.count, 80); i++)
        assert.ok(
          Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i)),
          `${key} geometry`,
        );
    });
    assert.ok(
      meshes > 50,
      `${key} should be deep, not a box diorama (${meshes})`,
    );
    assert.ok(
      tris > 2000,
      `${key} should have real roof/furniture geometry (${tris})`,
    );
    // 动画更新可以重复执行。
    entry.update(1.2, 0.016);
    entry.update(2.8, 0.016);
  }
  // 殿宇用重檐金脊撑起轮廓：宫门与金殿的最高构件明显高于普通街屋。
  const tall = (key) => {
    const e = buildCapitalScene(key);
    e.group.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(e.group);
    return box.max.y - box.min.y;
  };
  assert.ok(tall("gate") > tall("street"));
  assert.ok(tall("hall") > tall("inn"));
});

test("章图保色瓦面：palette.preserve 时瓦片保留 ink 色而不是被瓦面贴图染白；旧镇瓦面行为不变", () => {
  const s = new T.Scene();
  roofAt(0, 0, 2, 3, 2, 0.6, {
    ink: "#b7873f",
    edge: "#f0d38c",
    drip: "#805c2c",
    preserve: true,
  });
  box("#886644", 0, 0.2, 0, 1, 0.4, 1);
  const m = flush(s);
  const col = m.geometry.getAttribute("color");
  let gold = 0,
    white = 0;
  for (let i = 0; i < col.count; i++) {
    const r = col.getX(i),
      g = col.getY(i),
      b = col.getZ(i);
    if (
      Math.abs(r - 0.47) < 0.06 &&
      Math.abs(g - 0.24) < 0.06 &&
      Math.abs(b - 0.05) < 0.05
    )
      gold++;
    if (r > 0.85 && g > 0.88 && b > 0.92) white++;
  }
  assert.ok(gold > 0, "preserve roofs keep golden ink color");
  assert.equal(white, 0, "preserve roofs are not forced to near-white");

  const s2 = new T.Scene();
  roofAt(0, 0, 2, 3, 2, 0.6, {
    ink: "#b7873f",
    edge: "#f0d38c",
    drip: "#805c2c",
  });
  box("#886644", 0, 0.2, 0, 1, 0.4, 1);
  const m2 = flush(s2);
  const c2 = m2.geometry.getAttribute("color");
  let normalized = 0;
  for (let i = 0; i < c2.count; i++)
    if (c2.getX(i) > 0.85 && c2.getY(i) > 0.9 && c2.getZ(i) > 0.9) normalized++;
  assert.ok(normalized > 0, "old towns still let the tile map tint roofs");
  void paint;
});

test("京城漫步能从御街走到东西外坊，行人的整段路线保持净空", () => {
  const { streets, group, update } = buildCapitalScene("city");
  const spawn = CAPITAL_SITES.city.hero;
  for (const [x, z] of [
    [-70, 22],
    [70, 22],
    [0, 50],
  ]) {
    const path = streets.route(spawn[0], spawn[2], x, z);
    assert.deepEqual(path.at(-1), [x, z]);
    let [px, , pz] = spawn;
    for (const [nx, nz] of path) {
      const samples = Math.ceil(Math.hypot(nx - px, nz - pz) / 0.1);
      for (let i = 1; i <= samples; i++)
        assert.ok(
          streets.open(
            px + ((nx - px) * i) / samples,
            pz + ((nz - pz) * i) / samples,
          ),
        );
      px = nx;
      pz = nz;
    }
  }
  assert.equal(streets.open(11.4, 19), false);
  assert.equal(streets.open(79, 20), false);
  const walkers = group.children.filter((o) => o.userData.cityWalker);
  assert.equal(walkers.length, CAPITAL_CITY_WALKERS.length);
  for (let i = 0; i < walkers.length; i++) {
    const [x, a, b] = CAPITAL_CITY_WALKERS[i];
    for (let z = Math.min(a, b); z <= Math.max(a, b); z += 0.1)
      assert.ok(streets.open(x, z), "行走路线与布景相交 " + i);
  }
  for (let t = 0; t < 180; t += 0.6) {
    update(t, 0.6);
    walkers.forEach(({ position: p }, i) => {
      assert.equal(p.y, streets.height(p.x, p.z));
      for (let j = 0; j < i; j++)
        assert.ok(p.distanceTo(walkers[j].position) > 0.48);
    });
  }
});
