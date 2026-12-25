import * as T from "three";
import { box, flush } from "./models.js";

// 户外新建筑的名牌。没有 document 的 Node 测试里只保留木牌，不影响几何检查。
function textTexture(text) {
  if (typeof document === "undefined") return null;
  const chars = Array.from(text);
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 152;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.fillStyle = "#36221a";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "#c69a57";
  context.lineWidth = 8;
  context.strokeRect(9, 9, canvas.width - 18, canvas.height - 18);
  context.fillStyle = "#f7e3b8";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `bold ${Math.min(88, Math.floor(565 / Math.max(1, chars.length)))}px "KaiTi","STKaiti","Microsoft YaHei",serif`;
  context.fillText(text, canvas.width / 2, canvas.height / 2 + 3);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function addPlaque(scene, text, x, y, z, angle = 0, span = 1.9) {
  const height = span * 0.235;
  const group = new T.Group();
  group.name = `牌匾 · ${text}`;
  group.userData.plaque = text;
  group.userData.boardWidth = span;
  group.userData.boardHeight = height;
  group.position.set(x, y, z);
  group.rotation.y = angle;
  // 木框先归属到牌匾自己的小组，不能吞掉调用方待合并的户外零件。
  box("#38241a", 0, 0, 0, span, height, 0.09);
  flush(group);
  const texture = textTexture(text);
  if (texture) {
    const face = new T.Mesh(
      new T.PlaneGeometry(span - 0.09, height - 0.06),
      new T.MeshBasicMaterial({
        map: texture,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    face.position.z = 0.052;
    face.renderOrder = 4;
    group.add(face);
  }
  scene.add(group);
  return group;
}

// 一栋屋子的前后两面都挂上同一块全名牌，转镜头时不会只看到空木背。
export function addFrontBackPlaques(
  scene,
  text,
  x,
  z,
  w,
  d,
  y,
  angle = 0,
  outset = 0,
) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  for (const side of [1, -1]) {
    // 有雨棚/披檐的铺面要把名牌再往外挪一点，才不会被棚沿切掉半行字。
    const offset = d / 2 + 0.58 + outset;
    addPlaque(
      scene,
      text,
      x + side * s * offset,
      y,
      z + side * c * offset,
      angle + (side > 0 ? 0 : Math.PI),
      Math.min(2.25, Math.max(1.45, w * 0.63)),
    );
  }
}
