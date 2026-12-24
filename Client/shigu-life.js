// 石鼓镇的活气：两位往返盐道与主街的挑盐人。
// 和青岚 / 临江的 life 一样，states 只供镇页的移动人物查询（本镇居民全是定点人物，
// 所以表是空的）；额外的走动者只是布景，不进入风物名录、不碰存档。
import * as T from "three";
import { createShiguRoam } from "./shigu-roam.js";
import { resident, pose } from "./villagers.js";

export function shiguActivities(scene, npcs = []) {
  const map = createShiguRoam(scene);
  const states = new Map();
  const porters = [];
  const routes = [
    {
      a: [-42.35, -3.2],
      b: [-42.35, -10.1],
      phase: 0.3,
      kind: 2,
      scale: 0.92,
    },
    {
      a: [8.0, 0.15],
      b: [-31.5, 0.15],
      phase: 1.9,
      kind: 4,
      scale: 0.9,
    },
  ];
  for (const route of routes) {
    const model = resident(route.kind);
    model.name = "挑盐的脚夫";
    model.scale.setScalar(0.51 * route.scale);
    scene.add(model);
    // 背上的一担白盐：两只小盐包 + 一根扁担（随人物一起动）。
    const load = new T.Group();
    const mat = new T.MeshStandardMaterial({
      color: "#efe6cf",
      roughness: 0.96,
    });
    for (const side of [-1, 1]) {
      const sack = new T.Mesh(new T.SphereGeometry(0.18, 8, 6), mat);
      sack.position.set(side * 0.25, 0.25, -0.12);
      sack.scale.set(1, 0.72, 0.82);
      sack.castShadow = true;
      load.add(sack);
    }
    const pole = new T.Mesh(
      new T.BoxGeometry(0.92, 0.034, 0.034),
      new T.MeshStandardMaterial({ color: "#72503a", roughness: 0.9 }),
    );
    pole.position.set(0, 0.27, -0.11);
    load.add(pole);
    model.add(load);
    // resident 模板的缩放会放大扁担，所以按模板的实际尺寸再收一点。
    load.scale.setScalar(1.55);
    load.position.y = 1.02;
    porters.push({ model, ...route });
  }
  return {
    states,
    update(sec) {
      for (const p of porters) {
        const distance = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]);
        const cycle = ((sec * 0.68) / distance + p.phase) % 2;
        const t = cycle <= 1 ? cycle : 2 - cycle;
        const x = p.a[0] + (p.b[0] - p.a[0]) * t;
        const z = p.a[1] + (p.b[1] - p.a[1]) * t;
        const dir = cycle < 1 ? 1 : -1;
        const stride = (sec * 0.68 + p.phase * distance) * 8;
        p.model.position.set(x, Math.max(0.043, map.groundAt(x, z)), z);
        p.model.rotation.y = Math.atan2(
          (p.b[0] - p.a[0]) * dir,
          (p.b[1] - p.a[1]) * dir,
        );
        pose(p.model, p.kind, sec, stride, 1);
        for (const leg of [p.model.getObjectByName("leg-1"), p.model.getObjectByName("leg1")]) {
          const phase = stride + (leg.position.x < 0 ? 0 : Math.PI);
          const swing = Math.sin(phase);
          leg.rotation.x = 0.52 * swing;
          // Extend the planted leg to the ground and lift the returning shoe.
          leg.position.y = 0.593 * Math.cos(leg.rotation.x)
            + 0.13 * Math.max(0, -Math.cos(phase));
        }
      }
    },
  };
}
