import { districts } from "./districts.js";
import { box, cone, rock, house, rand, flush, lantern } from "./models.js";

const cedar = "#895133",
  straw = "#d09f56",
  slate = "#566764";
function fence(x, z, n) {
  for (let j = 0; j <= n; j++) box(cedar, x + j, 0.32, z, 0.095, 0.72, 0.105);
  for (const y of [0.18, 0.47])
    box("#b9844e", x + n / 2, y, z, n, 0.085, 0.072);
}
function field(x, z, herbs) {
  for (let row = -2; row <= 2; row++) {
    const v = z + row * 1.28;
    box("#986737", x, 0.03, v, 7.6, 0.21, 1.08);
    for (let col = -6; col <= 6; col++) {
      const u = x + col * 0.56;
      if (herbs) {
        for (let j = -1; j <= 1; j++) {
          rock(
            j ? "#63944b" : "#357859",
            u + j * 0.135,
            0.25,
            v + j * 0.21,
            0.174,
            0.18 + rand() * 0.21,
            0.22,
          );
          rock(
            row % 2 ? "#c291d2" : "#ffdfbc",
            u + j * 0.135,
            0.55,
            v + j * 0.21,
            0.092,
          );
        }
      } else {
        rock(row % 2 ? "#517740" : "#417450", u, 0.39, v, 0.57, 0.43, 0.52);
        rock("#94b43c", u, 0.63 + rand() * 0.095, v, 0.42, 0.24, 0.34);
      }
    }
  }
  fence(x - 4, z - 3.45, 8);
  fence(x - 4, z + 3.42, 3);
  fence(x + 1, z + 3.42, 3);
}
function furnace(x, z, pottery) {
  const brick = pottery ? "#ac613f" : "#676569";
  cone(brick, x, 0.78, z, 1.26, 1.6, 0.96);
  cone("#925539", x, 1.96, z, 0.89, 0.95, 0.52);
  cone(brick, x, 2.96, z, 0.43, 1.25, 0.37);
  for (const y of [2.5, 3.45]) cone("#503d34", x, y, z, 0.49, 0.145, 0.49);
  box("#362921", x, 0.52, z + 1.084, 1.14, 1, 0.29);
  for (let j = -3; j <= 3; j++)
    cone(
      j % 2 ? "#ffb834" : "#cf4823",
      x + j * 0.12,
      0.4,
      z + 1.26,
      0.108,
      0.4 + rand() * 0.56,
    );
  for (let j = 0; j < 6; j++) {
    const u = x - 1.85 + (j % 3) * 0.62,
      v = z + 1.93 + Math.floor(j / 3) * 0.65;
    if (pottery) {
      cone("#bd7241", u, 0.24, v, 0.17, 0.47, 0.31);
      cone("#87462c", u, 0.55, v, 0.31, 0.2, 0.147);
      cone("#dda971", u, 0.69, v, 0.19, 0.12, 0.19);
      cone("#492a22", u, 0.75, v, 0.138, 0.02, 0.138);
    } else {
      box(cedar, u, 0.19, v, 0.54, 0.4, 0.58);
      box("#404c54", u, 0.47, v, 0.47, 0.2, 0.25);
    }
  }
}
function mine(x, z) {
  for (let i = 0; i < 29; i++) {
    let a = rand() * Math.PI;
    rock(
      i % 3 ? "#727669" : "#929687",
      x + Math.cos(a) * 4.5,
      0.38,
      z - Math.sin(a) * 3.4,
      1.5,
      1.8 + rand() * 3,
      1.64,
    );
  }
  rock("#282629", x, 0, z - 1.4, 2.1, 2.7, 1.3);
  for (let s of [-1, 1]) {
    box(cedar, x + s * 1.56, 1.35, z, 0.33, 2.7, 0.38);
    box(slate, x + s * 0.52, 0.11, z + 1.94, 0.08, 0.1, 5);
    lantern(x + s * 1.29, 2.12, z + 0.15);
    for (let j = 0; j < 17; j++)
      rock(
        j % 3 ? "#555969" : "#b27144",
        x + s * (2 + rand() * 1.8),
        0.33,
        z + rand() * 2,
        0.42,
        rand() * 0.84,
        0.44,
      );
  }
  for (let j = 0; j < 8; j++)
    box("#634333", x, 0.04, z + j * 0.55, 1.55, 0.1, 0.22);
  box(cedar, x, 2.61, z, 4.05, 0.41, 0.44);
  box("#93492e", x, 0.55, z + 2.7, 1.41, 0.69, 0.98);
  for (let j = 0; j < 16; j++)
    rock(
      slate,
      x + rand() - 0.5,
      0.87,
      z + 2.4 + rand() * 0.58,
      0.21,
      0.29,
      0.23,
    );
}
function market(x, z, color, rice) {
  for (let s of [-1, 1]) {
    const u = x + s * 1.59;
    box(cedar, u, 0.37, z + 1.88, 1.68, 0.72, 0.75);
    for (let j = -1; j <= 1; j++) {
      const p = u + j * 0.48;
      cone(straw, p, 0.82, z + 1.89, 0.19, 0.22, 0.224);
      rock(
        rice ? "#ffedc7" : j ? "#688142" : "#b9777e",
        p,
        0.95,
        z + 1.89,
        0.221,
        0.17,
        0.22,
      );
    }
  }
  for (let j = -5; j <= 5; j++)
    box(
      j % 2 ? color : "#ffedc1",
      x + j * 0.4,
      1.63,
      z + 1.86,
      0.401,
      0.136,
      1.19,
    );
  for (let s of [-1, 1])
    box(cedar, x + s * 2, 0.81, z + 2.33, 0.08, 1.62, 0.08);
}
function fishing(x, z) {
  for (let j = 0; j < 21; j++)
    box("#ba864f", x + j * 0.24 - 2.4, 0.105, z - 2.21, 0.224, 0.21, 2.9);
  for (let s of [-1, 1]) {
    cone(cedar, x + s * 2.2, 0.47, z - 3.63, 0.095, 1.7, 0.095);
    lantern(x + s * 2.2, 1.42, z - 3.63);
    for (let j = 0; j < 6; j++) {
      cone(
        "#b77835",
        x + s * (1 + (j % 3) * 0.46),
        0.45,
        z - 2 - Math.floor(j / 3) * 0.5,
        0.19,
        0.53,
        0.24,
      );
      rock(
        "#517984",
        x + s * (1 + (j % 3) * 0.46),
        0.73,
        z - 2 - Math.floor(j / 3) * 0.5,
        0.23,
        0.11,
        0.08,
      );
    }
  }
}
export function outskirts(scene) {
  for (const [x, z, floors] of [
    [-19, -2, 1],
    [-28, -2, 1],
    [-38, -10, 1],
    [-31, -12, 2],
    [-22, -11, 1],
    [-37, 11, 1],
    [-34, 15, 2],
    [19, -2, 1],
    [31, -2, 1],
    [30, -11, 1],
    [22, -12, 2],
    [38, 11, 1],
    [21, 12, 2],
    [24, 15, 1],
    [-22, 21, 1],
    [-7, 21, 1],
    [3, 22, 2],
    [9, 22, 1],
    [22, 21, 2],
    [33, 22, 1],
    [36, 27, 1],
    [-8, -21, 1],
    [8, -22, 1],
    [-32, -22, 1],
    [31, -23, 1],
    [3, -15, 1],
    [-12, -15, 1],
  ])
    house(scene, x, z, 3 + rand() * 0.55, 2, floors, rand() * 0.25 - 0.125);

  for (const [j, d] of districts.entries()) {
    const [x, , z] = d.at;
    switch (j + 6) {
      case 6:
      case 8:
        house(scene, x, z - 0.55, 4.4, 2.6, j === 0 ? 2 : 1);
        market(x, z - 0.55, j === 0 ? "#267b6f" : "#ad5228", j === 2);
        break;
      case 7:
      case 16:
        house(scene, x - 1.4, z - 0.3, 3.4, 2.2);
        furnace(x + 2.24, z - 0.7, j + 6 === 16);
        break;
      case 9:
      case 11:
        house(scene, x - 5.33, z - 2, 2.54, 1.7);
        field(x, z, j + 6 === 9);
        break;
      case 10:
        mine(x, z);
        break;
      case 12:
        house(scene, x, z, 4.7, 3, 2);
        for (let k = -1; k <= 1; k++) {
          cone("#902e28", x + k * 2, 0.23, z + 2.55, 0.123, 0.53, 0.123);
          cone(straw, x + k * 2, 0.54, z + 2.55, 0.531, 0.1, 0.531);
          for (let s of [-1, 1])
            cone(
              cedar,
              x + k * 2 + s * 0.67,
              0.15,
              z + 2.55,
              0.159,
              0.3,
              0.159,
            );
          cone("#75b7ab", x + k * 2, 0.7, z + 2.55, 0.121, 0.21, 0.083);
        }
        break;
      case 13:
        house(scene, x, z - 2, 3, 2);
        for (let k = -3; k <= 3; k++)
          for (let l = 0; l < 3; l++) {
            box(cedar, x + k * 0.42, 0.2 + l * 0.39, z + 1, 0.401, 0.39, 2.89);
            box(
              straw,
              x + k * 0.42,
              0.2 + l * 0.39,
              z + 2.46,
              0.345,
              0.34,
              0.035,
            );
          }
        break;
      case 14:
        house(scene, x, z + 2.18, 3.2, 2, 1, Math.PI);
        fishing(x, z);
        break;
      case 15:
        house(scene, x, z - 1, 3.3, 2);
        market(x, z - 1, "#b7543c", false);
        fence(x - 6, z + 3, 12);
        break;
      case 17:
        house(scene, x, z, 4.6, 2.6, 2);
        for (let k = -3; k <= 3; k++)
          box(
            ["#b6473d", "#4b9283", "#ffc962", "#906177"][(k + 3) % 4],
            x + k * 0.74,
            1.07,
            z + 2.46,
            0.68,
            1.93,
            0.09,
          );
        box(cedar, x, 2.09, z + 2.46, 5.82, 0.1, 0.1);
        for (let s of [-1, 1])
          box(cedar, x + s * 2.8, 1, z + 2.46, 0.135, 2.16, 0.135);
    }
    flush(scene);
  }
  // Distant peaks frame the traversable region in every viewing direction.
  for (let side of [-1, 1]) {
    for (let j = -55; j <= 55; j += 4) {
      const h = 4 + rand() * 8;
      rock("#789781", j, -1, side * (39 + rand() * 6), 5, h, 5);
      if (Math.abs(j - 4) > 7)
        rock("#668570", side * (48 + rand() * 5), -1, j, 5, h, 4);
    }
  }
  flush(scene).castShadow = false;
}
