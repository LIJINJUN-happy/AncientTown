import * as T from "three";
import { painted, treeNursery } from "./garden.js";
import { rand as r, withModelSeed, paint } from "./models.js";
import {
  islandPines,
  ljPines,
  ljWillows,
  qlAutumnTrees,
  qlPines,
} from "./townpages.js";
import { paintTownSurfaces, townRoad } from "./town-surfaces.js";
import { pose, resident, detailLevel } from "./villagers.js";
import { addQinglanGreenery } from "./qinglan-greenery.js";

const summer = { canopy: 1, tint: [1, 1, 1], blossomTint: [1, 1, 1] };

// 远林、灌木和树影按材质合批。树冠方向由云溪同一套顶点更新，根部不随镜头转动。
export function townGrove(scene, mountain) {
  const start = scene.children.length;
  const nursery = treeNursery(scene, {
    autumn: mountain,
    includeFacades: true,
  });
  const { plant } = nursery;
  for (const [x, z, h] of mountain ? qlPines : [...ljPines, ...islandPines])
    plant(x, z, h, 3, 0.4);
  for (const [x, z, h] of mountain ? qlAutumnTrees : ljWillows)
    plant(x, z, h, mountain ? 1 : 2, 0.4);

  // 成片高木仅置于玩家边界外，镇中树干的坐标与漫步地图共用。
  // 临江的石峰退到外江之外后，高林也分到外江北/南/东/西四岸，别种进新江面。
  for (let i = 0; i < 350; i++) {
    let x, z;
    if (mountain) {
      x = -117 + r() * 88;
      z = i % 3 ? -42 - r() * 15 : -0.9 - r() * 1.8;
    } else if (i % 4 === 0) {
      x = 39 + r() * 99;
      z = -2 - r() * 14;
    } else if (i % 4 === 1) {
      x = 39 + r() * 99;
      z = 65 + r() * 12;
    } else if (i % 4 === 2) {
      // 江外西岸扩成西津坊后，把原来的外岸树带再往西挪，别种进新街屋基。
      x = -19 - r() * 7;
      z = 4 + r() * 56;
    } else {
      x = 151 + r() * 9;
      z = 4 + r() * 56;
    }
    let height = 2.4 + r() * 4;
    if (mountain && z > -3) {
      // 溪岸给两条石路和磨坊引水渠留口，水磨前用低灌木过渡到两侧高林。
      const gap = Math.min(
        Math.abs(x + 86),
        Math.abs(x + 82.1),
        Math.abs(x + 46.2),
      );
      const bank = Math.max(0, Math.abs(x + 48) - 5);
      height = Math.min(height, (gap - 0.85) * 1.6, height * 0.2 + bank * 0.7);
    }
    plant(x, z, height, i % 7 === 0 ? 1 : i % 3 === 0 ? 0 : 3);
  }
  for (const {
    userData: { house },
  } of scene.children.slice(0, start)) {
    if (!house) continue;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = house.x + side * (house.w / 2 + 0.78 + r() * 0.55);
        const z = house.z + (r() - 0.5) * (house.d + 1.2);
        if (mountain && Math.abs(x + 46.2) < 1.5 && z > -10.3) continue;
        if (!mountain && (z < 11 || z > 22.3)) continue;
        plant(x, z, 0.42 + r() * 0.67, i % 3 ? 0 : 3);
      }
    }
  }
  for (let i = 0; i < 195; i++) {
    const x = mountain ? -107 + 67 * r() : 48 + 81 * r(),
      z = mountain ? -32 + 25 * r() : 25 + 23 * r();
    if (
      mountain &&
      (Math.abs(x + 86) < 2 ||
        Math.abs(x + 56) < 2 ||
        Math.abs(z + 16) < 3 ||
        x > -51)
    )
      continue;
    if (
      !mountain &&
      (Math.hypot((x - 98) / 22.3, (z - 36) / 13.6) < 1 ||
        Math.hypot(x - 70, z - 26) < 4 ||
        Math.abs(x - 56.6) < 5)
    )
      continue;
    plant(x, z, 0.47 + r() * 0.66, i % 3 ? 0 : 3);
  }
  const batches = new Map();
  for (const mesh of scene.children.slice(start)) {
    if (!batches.has(mesh.material)) batches.set(mesh.material, []);
    batches.get(mesh.material).push(mesh);
    scene.remove(mesh);
  }
  for (const [mat, meshes] of batches) {
    const batch = new T.InstancedMesh(meshes[0].geometry, mat, meshes.length);
    meshes.forEach((m, i) => {
      m.updateMatrix();
      batch.setMatrixAt(i, m.matrix);
    });
    batch.userData.feature = meshes[0].userData.tree
      ? "town-trees"
      : "tree-shadows";
    scene.add(batch);
  }
  return (camera, night) => nursery.update(night ? 0.12 : 1, summer, camera);
}

// 在主街和各家门槛之间铺窄巷，不盖住水巷/桥面。
function lanes(scene, mountain) {
  const houses = scene.children.filter((m) => m.userData.house);
  for (const mesh of houses) {
    const { x, z, w, d } = mesh.userData.house;
    const front =
      x - (mountain || mesh.userData.style === "linjiang-tower" ? 0 : w * 0.24);
    const street = mountain ? -16 : 16;
    if (Math.abs(z - street) < 5.5) {
      townRoad(scene, front, z, front, street, 1.18);
      if (z > street)
        townRoad(
          scene,
          front,
          z,
          front,
          Math.min(z + d / 2 + 0.88, 22.48),
          1.18,
        );
    } else if (mountain && z < -23)
      townRoad(scene, x, z + 1.8, -86, z + 1.8, 1.2);
  }
  if (mountain) {
    townRoad(scene, -105, -10, -69, -10, 1.38);
    townRoad(scene, -74.1, -16, -74.1, -22.85, 1.14);
    townRoad(scene, -105, -18.62, -69, -18.62, 1.38);
    townRoad(scene, -63, -10, -51, -10, 1.35);
  } else {
    townRoad(scene, 50, 17.45, 128, 17.45, 1.4);
    townRoad(scene, 50, 14.68, 127, 14.68, 1.28);
  }
}

function shopSigns(scene, mountain) {
  const labels = mountain
    ? [
        "酒",
        "驿",
        "茶",
        "墨",
        "酒",
        "纸",
        "织",
        "画",
        "书",
        "香",
        "山",
        "戏",
        "药",
        "松",
        "花",
        "粮",
        "陶",
        "磨",
      ]
    : [
        "茶",
        "酒",
        "米",
        "绣",
        "鱼",
        "鲜",
        "画",
        "潮",
        "茶",
        "灯",
        "鲜",
        "粮",
        "鱼",
        "盐",
        "锦",
        "绣",
        "酒",
        "灯",
      ];
  // 新补的院落/铺面用完整木匾，不参与旧屋那套单字循环招牌。
  const houses = scene.children.filter(
    (m) => m.userData.house && !m.userData.noAutoSign,
  );
  const atlas = painted(1024, 768, (c) => {
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold 92px KaiTi,serif";
    labels.forEach((label, i) => {
      const x = (i % 8) * 128,
        y = Math.floor(i / 8) * 256;
      c.fillStyle = ["#904125", "#31584d", "#9c4528", "#345563"][i % 4];
      c.fillRect(x, y, 128, 256);
      c.strokeStyle = c.fillStyle = "#ffdf9c";
      c.lineWidth = 4;
      c.strokeRect(x + 9, y + 9, 110, 238);
      c.fillText(label, x + 64, y + 132);
      for (const dy of [45, 211]) c.fillRect(x + 40, y + dy, 48, 5);
    });
  });
  const mat = new T.MeshStandardMaterial({
    map: atlas,
    emissiveMap: atlas,
    emissive: 0x51432e,
    side: T.DoubleSide,
  });
  houses.forEach((m, i) => {
    if (m.userData.style === "linjiang-tower") return;
    const { w, d } = m.userData.house;
    const geo = new T.PlaneGeometry(0.36, 0.69);
    const uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++)
      uv.setXY(
        k,
        ((i % 8) + uv.getX(k)) / 8,
        1 - (Math.floor(i / 8) + 1 - uv.getY(k)) / 3,
      );
    const face = new T.Mesh(geo, mat);
    face.position.set(
      mountain ? -w * 0.424 : w * 0.5 + 0.2,
      mountain ? 1.13 : 1.15,
      d / 2 + (mountain ? 0.158 : 0.13),
    );
    m.add(face);
  });
}

function streetLife(scene, mountain, map) {
  // 行人只走已通过通行检测的短街段，避开牌坊立柱和水面。
  const paths = mountain
    ? [
        [-92, -81, -15.45],
        [-83, -70, -16.6],
        [-79, -70, -15.46],
        [-101, -91, -16.45],
        [-64, -52, -15.37],
        [-63, -52, -16.55],
        [-101, -94, -15.37],
        [-88, -78, -16.55],
      ]
    : [
        [51, 65, 15.62],
        [53, 64, 16.62],
        [73.3, 82, 16.7],
        [73.3, 84, 15.45],
        [85, 96, 15.55],
        [88, 97, 16.78],
        [101, 113, 16.47],
        [116, 124, 15.5],
        [115, 124, 16.62],
      ];
  const walkers = [];
  for (const [i, [a, b, z]] of paths.entries()) {
    const steps = Math.ceil((b - a) / 0.12);
    let clear = true;
    for (let j = 0; j <= steps; j++)
      if (!map.pass(a + ((b - a) * j) / steps, z, 0.16)) {
        clear = false;
        break;
      }
    if (!clear) continue;
    const kind = i + 3,
      model = resident(kind);
    scene.add(model);
    walkers.push({ model, kind, a, b, z });
  }
  return (time, distant) => {
    for (const { model, kind, a, b, z } of walkers) {
      const phase = time * (1.55 / (b - a)) + kind * 2.38;
      const x = a + (b - a) * (0.5 + 0.5 * Math.sin(phase));
      const speed = Math.cos(phase);
      model.position.set(x, map.groundAt(x, z), z);
      model.rotation.y = Math.atan(speed * 12);
      detailLevel(model, kind, distant);
      pose(model, kind, time, x * 7, Math.abs(speed));
    }
  };
}

export function townArt(scene, mountain, map) {
  return withModelSeed(mountain ? 341 : 702, () => {
    lanes(scene, mountain);
    const surfaces = paintTownSurfaces(scene, mountain);
    const trees = townGrove(scene, mountain);
    shopSigns(scene, mountain);
    const walk = streetLife(scene, mountain, map);
    flowerBorders(scene, mountain);
    if (mountain) addQinglanGreenery(scene, map);
    const weather = mountain ? mountainBreeze(scene) : lanternLight(scene);
    const cutaway = heroCutaway(scene);
    return (sec, camera, night, hero) => {
      weather(sec, night);
      cutaway(camera, hero);
      surfaces(sec, night);
      trees(camera, night);
      walk(sec, camera.zoom < 1.3);
    };
  });
}

// 只裁去镜头和主角之间的前景。正交投影下相机空间以米为单位，缩放不改变留白大小。
function heroCutaway(scene) {
  const center = { value: new T.Vector3() };
  const materials = new Set([paint]);
  for (const mesh of scene.children) {
    if (mesh.userData.feature === "town-trees") materials.add(mesh.material);
  }
  for (const mat of materials) {
    const previous = mat.onBeforeCompile.bind(mat);
    const key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + "-town-cutaway";
    mat.onBeforeCompile = (shader, renderer) => {
      previous(shader, renderer);
      shader.uniforms.guideCenter = center;
      shader.vertexShader =
        "varying vec3 townView;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          "#include <project_vertex>\ntownView=mvPosition.xyz;",
        );
      shader.fragmentShader =
        "varying vec3 townView;uniform vec3 guideCenter;\n" +
        shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>
       vec3 delta=townView-guideCenter;
       if(delta.z>.44 && length(delta.xy*vec2(1.37,1.))<.59)discard;`,
        );
    };
  }
  return (camera, hero) => {
    if (!hero) center.value.set(0, 0, 100);
    else {
      camera.updateMatrixWorld();
      center.value.copy(hero.position);
      center.value.y += 0.44;
      center.value.applyMatrix4(camera.matrixWorldInverse);
    }
  };
}

function haloMap() {
  return painted(96, 96, (c) => {
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.32, "#ffffff86");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
  });
}

function lanternLight(scene) {
  const map = haloMap();
  const lights = new T.Group();
  const mat = new T.SpriteMaterial({
    map,
    color: 0xff9b39,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const ground = new T.MeshBasicMaterial({
    map,
    color: 0xff9935,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const pool = new T.PlaneGeometry(2.45, 2.15);
  scene.updateMatrixWorld();
  scene.traverse((mesh) => {
    for (const pos of mesh.userData?.lanterns || []) {
      const glow = new T.Sprite(mat);
      glow.position.fromArray(pos).applyMatrix4(mesh.matrixWorld);
      glow.scale.setScalar(1.23);
      lights.add(glow);
      if (glow.position.y > 2.2) continue;
      const spot = new T.Mesh(pool, ground);
      spot.rotation.x = -Math.PI / 2;
      spot.position.copy(glow.position);
      spot.position.y = 0.068;
      lights.add(spot);
    }
  });
  scene.add(lights);
  return (time, night) => {
    lights.visible = night;
    mat.opacity = 0.45 + 0.038 * Math.sin(time * 3.1);
    ground.opacity = 0.24 + 0.017 * Math.sin(time * 3.1);
  };
}

function mountainBreeze(scene) {
  const vents = [];
  for (const mesh of scene.children) {
    const h = mesh.userData.house;
    if (h?.floors) {
      const outlet = new T.Vector3(
        0.27 * h.w,
        h.floors === 1 ? 2.9 : 3.86,
        -0.16 * h.d,
      );
      vents.push(mesh.localToWorld(outlet));
    }
  }
  const leaves = new T.InstancedMesh(
    new T.CircleGeometry(1, 6),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
    qlAutumnTrees.length * 3,
  );
  const leaf = new T.Object3D();
  for (let i = 0; i < leaves.count; i++)
    leaves.setColorAt(i, new T.Color(i % 2 ? 0xe89a2b : 0xcd5528));
  leaves.frustumCulled = false;
  scene.add(leaves);
  const smoke = new T.SpriteMaterial({
    map: haloMap(),
    color: 0xfff2de,
    depthWrite: false,
    opacity: 0.26,
  });
  const wisps = vents.flatMap((start, i) =>
    Array.from({ length: 5 }, (_, j) => {
      const sprite = new T.Sprite(smoke);
      scene.add(sprite);
      return { sprite, start, phase: i * 0.673 + j * 0.2 };
    }),
  );
  return (time) => {
    for (let i = 0; i < leaves.count; i++) {
      const [x, z, h] = qlAutumnTrees[i % qlAutumnTrees.length];
      const t = (time * 0.18 + i * 0.641) % 1;
      leaf.position.set(
        x + 0.9 * Math.sin(i + time * 1.4) + t * 1.65,
        0.04 + h * 0.76 * (1 - t),
        z + 0.91 * Math.sin(i * 7) + 0.43 * Math.cos(i + time * 1.8),
      );
      leaf.rotation.set(i + t * 6, time + i, i - t * 8);
      leaf.scale
        .set(0.054, 0.028, 0.03)
        .multiplyScalar(Math.min(1, t * 8, (1 - t) * 12));
      leaf.updateMatrix();
      leaves.setMatrixAt(i, leaf.matrix);
    }
    leaves.instanceMatrix.needsUpdate = true;
    for (const { sprite, start, phase } of wisps) {
      const t = (time * 0.23 + phase) % 1;
      sprite.position.copy(start);
      sprite.position.x +=
        0.57 * t * t + 0.09 * t * Math.sin(phase + time * 1.9);
      sprite.position.y += 1.32 * t;
      sprite.scale.setScalar(0.68 * Math.sin(t * Math.PI));
    }
  };
}

// 路肩成簇的野花只有鞋面高，不在路网里制造新的障碍。
function flowerBorders(scene, mountain) {
  const centers = mountain
    ? [
        [-76.4, -17.64],
        [-79.7, -17.67],
        [-72, -17.66],
        [-94, -17.7],
        [-100, -17.7],
        [-76, -13.85],
        [-82, -13.53],
        [-59, -17.67],
        [-53.6, -17.6],
        [-50, -6.68],
        [-64.3, -17.8],
      ]
    : [
        [84, 21.7],
        [88, 21.88],
        [84.1, 20.5],
        [81.4, 11.72],
        [75, 11.14],
        [87.4, 19.6],
        [87.94, 20.2],
        [79, 13.6],
        [58, 12],
        [64, 19.5],
        [119, 11.44],
        [123, 20.66],
      ];
  const count = centers.length * 19,
    obj = new T.Object3D();
  const bloom = new T.InstancedMesh(
    new T.DodecahedronGeometry(1),
    new T.MeshStandardMaterial({ flatShading: true }),
    count * 3,
  );
  for (let i = 0; i < count; i++) {
    const [x, z] = centers[Math.floor(i / 19)];
    const h = 0.06 + r() * 0.13;
    obj.position.set(x + (r() - 0.5) * 1.05, h * 0.38, z + r() * 0.36 - 0.18);
    for (let j = 0; j < 3; j++) {
      const bud = j === 2;
      obj.rotation.set(0, r() * 6, j === 1 ? 0.67 : -0.74);
      if (bud) {
        obj.position.y += h * 0.59;
        obj.scale.setScalar(0.024 + r() * 0.022);
      } else obj.scale.set(0.038, h * 0.85, 0.05);
      obj.updateMatrix();
      bloom.setMatrixAt(i * 3 + j, obj.matrix);
      bloom.setColorAt(
        i * 3 + j,
        new T.Color(
          bud
            ? i % 3 === 0
              ? 0xffefa6
              : mountain
                ? 0xe59127
                : 0xf4ae98
            : i % 2 === 0
              ? 0x748849
              : 0x536c38,
        ),
      );
    }
  }
  scene.add(bloom);
}
