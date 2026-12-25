import { resident } from "./villagers.js";
import { box, cone, flush } from "./models.js";
import { PRINCE_MANSION } from "./yunxi-prince-mansion.js";

// Keep the sentries outside the roaming population so shifts, weather and
// resident schedules never move them away from their posts.
export function buildGateGuards(scene) {
  const palace = [];
  for (const royal of [true, false]) {
    for (const side of [-1, 1]) {
      const model = resident(royal ? 2 : 3);
      model.name = royal ? "靖王府守卫" : "县衙门卫";
      if (royal) {
        model.position.set(PRINCE_MANSION.x + side * 1.88, 0.17,
          PRINCE_MANSION.z + 10.99);
        palace.push(model);
        cone("#3a4449", 0, 1.81, 0, 0.24, 0.19, 0.13);
        cone("#a5523b", 0, 1.97, -0.02, 0.085, 0.18, 0.025);
        for (const shoulder of [-1, 1])
          box("#545753", shoulder * 0.205, 1.18, 0, 0.18, 0.11, 0.26);
      } else {
        model.position.set(side * 1.72, 0.014, -35.35);
        cone("#303541", 0, 1.85, 0, 0.22, 0.17, 0.15);
        box("#77483b", 0, 0.85, 0.17, 0.38, 0.09, 0.065);
      }
      flush(model);
      scene.add(model);
    }
  }

  let armed = true;
  let greeting = null;
  let until = 0;
  return (now, player, walking) => {
    const distances = palace.map(({ position }) =>
      Math.hypot(player.x - position.x, player.z - position.z));
    const nearest = distances[0] <= distances[1] ? 0 : 1;
    if (distances[nearest] > 4) armed = true;
    if (!walking || distances[nearest] > 4 || now >= until) greeting = null;
    if (walking && armed && distances[nearest] <= 3) {
      armed = false;
      until = now + 2.8;
      greeting = { model: palace[nearest], lift: 1.18, kind: "near", text: "见过郡主" };
    }
    return greeting;
  };
}
