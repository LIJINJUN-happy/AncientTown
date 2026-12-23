import * as T from "three";
import { layouts } from "./interior-layout.js";

// 纹样按整间铺排，门槛、家具脚和人物仍落在原标高。
const styles = {
  庭院: ["青石", "#80918a", "#e3e2cc", "竹"],
  水榭: ["波砖", "#669498", "#d4e1da", "浪"],
  楼座: ["鱼骨", "#ac7050", "#f1d8b3", "格"],
  戏台: ["拼花", "#984e41", "#ecd0b8", "锦"],
  藏书阁: ["竹席", "#c79f67", "#e4ddbd", "竹"],
  工棚: ["红砖", "#a16950", "#dbc2a3", "砖"],
  石关: ["岩板", "#817f76", "#b4afa1", "砖"],
  礼堂: ["金砖", "#536263", "#e1c4a2", "格"],
  货栈: ["松木", "#b08559", "#d7bb91", "板"],
  绣廊: ["拼花", "#847088", "#ecdad9", "锦"],
  铺面: ["松木", "#a57550", "#e1d6bb", "板"],
};
const cache = new Map();
function texture(key, w, h, draw) {
  if (typeof document === "undefined") return null;
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  if (!c) return null;
  let seed = 1583;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  draw(c, rand);
  for (let i = 0; i < (w * h) / 48; i++) {
    c.fillStyle = i % 2 ? "#38211712" : "#fff9cd20";
    c.fillRect(rand() * w, rand() * h, rand() * 6, 2);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  cache.set(key, map);
  return map;
}
function paving(c, r, kind) {
  const [cols, rows] = {
    青石: [9, 9],
    岩板: [6, 8],
    红砖: [12, 21],
    松木: [4, 19],
    竹席: [6, 8],
    金砖: [12, 8],
    波砖: [15, 10],
    拼花: [9, 6],
  }[kind] || [10, 7];
  const w = 1536 / cols,
    h = 1024 / rows;
  const fish = kind === "鱼骨",
    wood = fish || kind === "松木" || kind === "竹席";
  c.fillStyle = "#867465";
  c.fillRect(0, 0, 1536, 1024);
  function tile(x, y, a, b) {
    c.save();
    c.translate(x, y);
    const tone = 208 + Math.floor(r() * 45);
    c.fillStyle = "rgb(" + tone + "," + tone + "," + tone + ")";
    c.fillRect(1, 1, a - 2, b - 2);
    c.strokeStyle = "#fff7d74d";
    c.lineWidth = 2;
    c.strokeRect(3, 3, a - 6, b - 6);
    if (wood) {
      for (let k = 0; k < b / 3; k++) {
        const v = r() * b;
        c.strokeStyle = "#65402329";
        c.lineWidth = 1 + r();
        c.beginPath();
        c.moveTo(1, v);
        c.bezierCurveTo(a * 0.4, v + 5, a * 0.55, v - 5, a - 1, v);
        c.stroke();
      }
      if (kind === "竹席") {
        c.fillStyle = "#4d5033bb";
        c.fillRect(0, 0, a, 6);
        c.fillRect(0, b - 6, a, 6);
      }
    }
    if (["拼花", "金砖", "波砖"].includes(kind)) {
      c.lineWidth = 3;
      c.strokeStyle = "#70503db0";
      c.strokeRect(7, 7, a - 14, b - 14);
      c.translate(a / 2, b / 2);
      c.strokeStyle = "#603b3180";
      if (kind === "波砖") {
        for (let i = 1; i <= 4; i++) {
          c.beginPath();
          c.arc(0, 24, i * 10, Math.PI, 2 * Math.PI);
          c.stroke();
        }
      } else if (kind === "拼花") {
        for (let i = 0; i < 8; i++) {
          c.rotate(Math.PI / 4);
          c.beginPath();
          c.ellipse(0, 29, 10, 23, 0, 0, Math.PI * 2);
          c.stroke();
        }
      } else {
        c.rotate(Math.PI / 4);
        c.fillStyle = "#fae0a280";
        c.fillRect(-5, -5, 10, 10);
      }
    }
    c.restore();
  }
  if (fish) {
    c.translate(768, 512);
    c.rotate(Math.PI / 4);
    for (let i = -10; i <= 10; i++)
      for (let j = -32; j <= 32; j++) {
        const x = (i * 4 + j) * 32,
          y = (i * 4 - j) * 32;
        tile(x, y, 128, 32);
        c.save();
        c.translate(x + 160, y);
        c.rotate(Math.PI / 2);
        tile(0, 0, 128, 32);
        c.restore();
      }
    c.resetTransform();
  } else
    for (let i = 0; i < rows; i++)
      for (let j = -1; j < cols; j++)
        tile(
          (j +
            (i % 2 && ["青石", "岩板", "红砖", "松木"].includes(kind)
              ? 0.5
              : 0)) *
            w,
          i * h,
          w,
          h,
        );
  c.lineWidth = 9;
  c.strokeStyle = "#44382d8c";
  c.strokeRect(12, 12, 1512, 1000);
}
function mural(c, r, kind) {
  c.fillStyle = "#fff";
  c.fillRect(0, 0, 1536, 448);
  c.strokeStyle = "#674a332e";
  c.lineWidth = 2;
  if (kind === "砖" || kind === "板") {
    const h = kind === "砖" ? 38 : 448;
    for (let i = 0; i < 448 / h; i++)
      for (let x = -120; x < 1536; x += 120) {
        c.strokeRect(x + 60 * (i % 2), i * h, 120, h);
        c.fillStyle = "rgba(100,64,45," + r() * 0.13 + ")";
        c.fillRect(x + 60 * (i % 2), i * h, 120, h);
      }
  } else if (kind === "竹") {
    for (let i = 0; i < 13; i++) {
      c.save();
      c.translate(r() * 1536, 448);
      c.rotate((r() - 0.5) * 0.48);
      c.fillStyle = "#3b604a31";
      for (let j = 1; j <= 6; j++) {
        c.fillRect(-4, -j * 81, 8, 78);
        for (let k = 0; k < 4; k++) {
          const a = (r() - 0.5) * 2;
          c.beginPath();
          c.ellipse(
            33 * Math.sin(a),
            -j * 81 - 33 * Math.cos(a),
            4,
            36,
            a,
            0,
            Math.PI * 2,
          );
          c.fill();
        }
      }
      c.restore();
    }
  } else if (kind === "格") {
    for (let x = 0; x < 1536; x += 192) {
      c.strokeRect(x + 6, 9, 180, 430);
      c.strokeRect(x + 12, 15, 168, 418);
    }
  } else
    for (let y = 0; y < 500; y += kind === "锦" ? 51 : 26)
      for (let x = -50; x < 1600; x += 100) {
        const cx = x + ((y / 26) % 2 === 1 ? 50 : 0);
        c.beginPath();
        if (kind === "锦") {
          c.moveTo(cx, y);
          c.lineTo(cx + 50, y + 25);
          c.lineTo(cx, y + 51);
          c.lineTo(cx - 50, y + 25);
          c.closePath();
          c.stroke();
        } else
          for (let i = 1; i <= 4; i++) {
            c.beginPath();
            c.arc(cx, y, i * 12, Math.PI, 2 * Math.PI);
            c.stroke();
          }
      }
  c.fillStyle = "#65472d4a";
  c.fillRect(0, 36, 1536, 6);
  c.fillRect(0, 47, 1536, 2);
}
export function finishRoom(room, p, box) {
  const style = layouts[room.userData.interior].name;
  const [kind, tint, wall, motif] = styles[style];
  const floor = p.floor.clone();
  floor.color.set(tint);
  floor.map = texture(kind, 1536, 1024, (c, r) => paving(c, r, kind));
  const slab = box(room, floor, 14.9, 0.045, 10.16, 0, 0.017, -0.1, {
    shadow: false,
  });
  slab.name = "内堂地面";
  slab.userData.finish = kind;
  p.plaster.color.set(wall);
  p.plaster.map = texture(motif, 1536, 448, (c, r) => mural(c, r, motif));
}
