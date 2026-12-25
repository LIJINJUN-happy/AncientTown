import { Group } from "three";
import { box, cone, flush } from "./models.js";
import { resident, pose } from "./villagers.js";
import { PRINCE_MANSION } from "./yunxi-prince-mansion.js";

export function mansionHousehold(scene) {
  const yard = new Group();
  yard.name = "靖王府内院家丁";
  yard.position.set(PRINCE_MANSION.x, 0, PRINCE_MANSION.z);
  scene.add(yard);
  const tasks = [];

  function worker(name, kind, x, z, facing, floor) {
    const m = resident(kind);
    m.name = name;
    m.position.set(x, floor, z);
    m.rotation.y = facing;
    yard.add(m);
    return m;
  }

  // Rotate the sweep about the vertical axis so the brush stays on the paving.
  function sweeper(kind, x, z, facing, phase) {
    const m = worker("扫院家丁", kind, x, z, facing, 0.105);
    const arm = m.getObjectByName("arm1");
    cone("#846548", 0, -0.12, 0, 0.025, 0.86, 0.022);
    for (let i = -3; i <= 3; i++)
      box(i % 2 ? "#b89456" : "#c6a66c", i * 0.037, -0.57, 0, 0.048, 0.18, 0.07);
    box("#806549", 0, -0.51, 0, 0.25, 0.05, 0.09);
    const broom = flush(arm, 0.076, -0.56, 0.085);
    broom.rotation.x = 0.4;
    arm.rotation.order = "YXZ";
    tasks.push((t) => {
      pose(m, kind, t);
      arm.rotation.set(-0.4, Math.sin(t * 1.9 + phase) * 0.83, 0, "YXZ");
      m.children[0].rotation.x += 0.14;
    });
  }
  sweeper(0, -2.7, 5.85, -0.7, 0);
  sweeper(2, 2.2, 3.15, 0.8, 2.1);

  // Each bench and tool share the worker's local coordinates. The bench stays
  // fixed while the tool inherits the wrist transform.
  function benchWorker(repair, x, z, facing) {
    const kind = repair ? 4 : 3;
    const m = worker(repair ? "修凳家丁" : "擦案家丁", kind, x, z, facing, 0.07);
    const arm = m.getObjectByName("arm1");
    const top = repair ? 0.69 : 0.75;
    box("#956b49", 0.14, top - 0.055, 0.63, 1.1, 0.11, 0.66);
    for (const dx of [-0.29, 0.57])
      for (const dz of [0.39, 0.87])
        box("#70503b", dx, (top - 0.11) / 2, dz, 0.09, top - 0.11, 0.09);
    if (repair) {
      box("#bd945f", 0.21, top + 0.035, 0.68, 0.7, 0.07, 0.19);
      flush(m);
      box("#845c38", 0, 0, 0.17, 0.05, 0.05, 0.36);
      box("#5e615a", 0, -0.1, 0.31, 0.15, 0.25, 0.12);
    } else {
      flush(m);
      box("#c5bba0", 0, -0.045, 0.02, 0.24, 0.08, 0.23);
    }
    const tool = flush(arm, 0.076, -0.56, 0.085);
    tasks.push((t) => {
      pose(m, kind, t);
      if (repair) {
        const lift = (1 - Math.cos(t * 3.6)) / 2;
        arm.rotation.set(-0.64 - lift * 0.85, 0, 0);
      } else {
        arm.rotation.set(-0.83, Math.sin(t * 2.5) * 0.6, 0, "YXZ");
        tool.rotation.x = 0.83;
      }
      m.children[0].rotation.x += 0.18;
    });
  }
  benchWorker(true, -6.95, 3.8, Math.PI / 2);
  benchWorker(false, 6.95, 5.15, -Math.PI / 2);

  const carrier = worker("送布家丁", 1, 0, 4.55, Math.PI / 2, 0.1325);
  box("#815e40", 0, 0.99, 0.52, 0.78, 0.07, 0.4);
  for (let i = 0; i < 3; i++)
    box(i === 1 ? "#828f86" : "#d5c4a6", 0, 1.065 + i * 0.073, 0.52, 0.55, 0.075, 0.34);
  flush(carrier);
  tasks.push((t) => {
    const phase = t * 0.19;
    const x = 4.8 * Math.sin(phase);
    const speed = Math.cos(phase);
    carrier.position.set(x, Math.abs(x) < 1.275 ? 0.1325 : 0.105, 4.55 + 0.32 * speed);
    carrier.rotation.y = Math.atan2(4.8 * speed, -0.32 * Math.sin(phase));
    pose(carrier, 1, t, x * 10, Math.abs(speed));
    for (const arm of [carrier.children[2], carrier.children[4]]) arm.rotation.x = -1.14;
  });
  const update = (t) => { for (const task of tasks) task(t); };
  update(0);
  return update;
}
