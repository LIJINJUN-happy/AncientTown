// Original small ink-and-colour illustrations. All shapes share a 64-unit viewbox.
const path = (d, fill = "none") => `<path d="${d}" fill="${fill}"/>`;
const oval = (x, y, rx, ry, fill) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const gold = "#edb953",
  jade = "#4c927c",
  red = "#c14c33",
  cream = "#fff1c9",
  wood = "#b57436";
const leaf =
  path("M31 51Q28 27 55 18Q56 42 31 51", jade) +
  path("M30 47Q9 44 8 21Q33 23 30 47", "#9eb34f") +
  path("M31 37Q21 19 36 6Q48 23 31 37", "#759841") +
  path("M32 57L30 33M31 47L17 31M32 47L47 29");
const bowl =
  oval(32, 31, 24, 8, "#f3d391") +
  path("M8 31Q30 44 56 31Q49 54 32 54Q15 54 8 31", cream) +
  path("M14 41Q32 51 50 41M18 45Q32 53 46 45");
const blossom = (x, y, r, color) =>
  Array.from({ length: 5 }, (_, i) => {
    const a = (i * Math.PI * 2) / 5;
    return oval(
      x + Math.sin(a) * r * 0.55,
      y + Math.cos(a) * r * 0.55,
      r * 0.48,
      r * 0.72,
      color,
    );
  }).join("") + oval(x, y, r * 0.27, r * 0.27, gold);
const art = {
  coin:
    oval(32, 34, 23, 23, wood) +
    oval(32, 30, 23, 23, gold) +
    oval(32, 30, 18, 18, "#e7a836") +
    path("M26 24H38V36H26Z", "#795332") +
    path("M14 30H20M44 30H50M32 13V18M32 42V47"),
  silver:
    path("M5 19Q32 33 59 19L48 46Q32 54 16 46Z", "#9cabb1") +
    oval(32, 23, 27, 8, "#f4f3df") +
    oval(32, 22, 13, 9, "#c5d3d1") +
    path("M15 33Q30 41 49 33"),
  bun:
    oval(32, 49, 25, 5, wood) +
    path("M9 39Q8 21 30 14Q52 18 55 37C55 56 9 57 9 39", cream) +
    path("M19 30Q21 20 31 14Q40 21 41 30M31 16V27M26 14L32 18L38 13"),
  leaf,
  bowl: bowl + path("M28 30L49 8M36 30L56 12M17 30Q22 24 28 30"),
  cup:
    path("M46 29Q66 24 49 42L43 43", cream) +
    bowl +
    oval(32, 32, 19, 5, "#98a951") +
    path("M26 22C14 15 33 12 24 5M39 22C30 15 46 11 39 6"),
  peach:
    path(
      "M31 56C-6 42 10 16 26 18L36 8C40 22 57 16 55 36Q52 50 31 56",
      "#ef9680",
    ) +
    path("M36 15Q21 26 29 42") +
    path("M33 55Q6 60 5 37Q24 39 33 55M32 55Q55 36 60 44Q51 59 32 55", jade),
  fish:
    path("M45 28L57 15L54 32L59 48L44 39Q23 56 5 32Q23 8 45 28", "#85a69a") +
    oval(16, 30, 2, 2, "#34272a") +
    path("M22 21Q32 33 22 43M28 34L39 29L35 37Z"),
  rice:
    bowl +
    path("M11 31Q32 2 53 31Q32 38 11 31", cream) +
    path("M22 26L26 24M34 29L37 27M31 21L32 23"),
  wood:
    [0, 1, 2]
      .map(
        (i) =>
          `<g transform="translate(${i * 11 - 10} ${i * -4 + 3})">${path("M20 42L37 13L48 20L31 50", wood) + oval(25, 46, 7, 7, gold)} </g>`,
      )
      .join("") + path("M17 31L47 27M18 34L47 30"),
  bamboo:
    path("M9 47L39 10L47 16L16 53ZM27 51L49 21L56 26L35 57Z", jade) +
    path("M17 34L27 42M28 20L37 28M38 34L48 42"),
  root:
    path("M34 14Q50 22 27 45L12 56L22 37Q20 23 34 14", gold) +
    path("M32 19Q9 22 11 6Q23 5 32 19Q47 2 54 12Q45 23 32 19", jade) +
    path("M28 43L25 57M36 32L46 47L42 54M24 29L13 34L9 46"),
  silk:
    path("M9 24L37 9L55 23V44L26 57L9 42Z", "#b65358") +
    path("M9 24L26 36L55 23M26 36V57M10 33L26 45L55 32") +
    path("M19 19L34 30L35 53L44 49V26L28 14Z", gold),
  lamp:
    path("M32 6V58M18 14H46M20 47H44") +
    oval(32, 31, 21, 17, red) +
    oval(32, 31, 12, 17, "#f78139") +
    path("M29 15H35V47H29ZM29 49H35L37 59H27Z", gold),
  scroll:
    path("M14 11H50V53H14Z", cream) +
    path("M10 8H54V14H10ZM10 50H54V56H10Z", wood) +
    path("M19 39L29 26L36 34L42 29L47 39Z", jade) +
    oval(40, 22, 4, 4, red),
  book:
    path("M12 12L48 8L52 51L16 56Z", "#4c7487") +
    path("M20 11L24 54M13 20H24M14 31H24M16 44H25") +
    path("M31 15L42 14L44 36L33 37Z", cream),
  key:
    oval(42, 19, 12, 12, gold) +
    oval(42, 19, 6, 6, "#8e5f39") +
    path("M31 23L7 48L14 56L22 47L26 50L30 45L26 42L38 30Z", gold),
  basket:
    path("M9 26H55L49 52H15Z", wood) +
    path(
      "M15 27Q32 -9 49 27M12 34H53M14 43H51M22 27L25 52M41 27L38 52M32 27V51",
    ),
  cake:
    path("M8 26L33 13L56 25V41L32 54L8 41Z", gold) +
    path("M8 26L32 39L56 25M32 39V53M10 33L32 46L54 33") +
    oval(32, 25, 6, 4, red),
  robe:
    path(
      "M22 13L10 21L4 41L15 45L18 34V57H46V34L49 45L60 41L54 21L42 13L32 21Z",
      "#4b8188",
    ) +
    path("M22 13L32 21L42 13M32 21V33M21 36H43", cream) +
    oval(32, 36, 4, 3, gold),
  springRobe:
    path(
      "M22 13L10 21L4 41L15 45L18 34V57H46V34L49 45L60 41L54 21L42 13L32 21Z",
      "#c45f70",
    ) +
    path("M22 13L32 21L42 13M32 21V33M21 36H43", cream) +
    oval(32, 36, 4, 3, gold) +
    oval(40, 47, 3, 3, cream) +
    oval(43, 43, 3, 3, cream) +
    oval(37, 43, 3, 3, cream),
  apricotRobe:
    path(
      "M22 13L10 21L4 41L15 45L18 34V57H46V34L49 45L60 41L54 21L42 13L32 21Z",
      "#d68f6b",
    ) +
    path("M22 13L32 21L42 13M32 21V33M21 36H43", cream) +
    path("M20 44Q28 38 33 46M31 50Q39 43 47 49", "#4d776b") +
    blossom(23, 48, 5.5, "#ffe1c5") +
    blossom(40, 51, 5.5, "#ffe1c5"),
  moonRobe:
    path(
      "M22 13L10 21L4 41L15 45L18 34V57H46V34L49 45L60 41L54 21L42 13L32 21Z",
      "#cdd9d0",
    ) +
    path("M22 13L32 21L42 13M32 21V33M21 36H43", cream) +
    path("M20 55H46M22 50H44", "#72877f") +
    oval(32, 36, 5, 3.5, "#9d4e63") +
    oval(32, 36, 2, 2, gold),
  apron:
    path(
      "M22 13L10 21L4 41L15 45L18 34V57H46V34L49 45L60 41L54 21L42 13L32 21Z",
      "#8b6a4c",
    ) +
    path("M21 34H43V55H21Z", "#d2ae79") +
    path("M21 34H43M24 44H27M31 44H34M38 44H41", cream) +
    oval(32, 32, 4, 3, gold),
  armor:
    path(
      "M18 17L28 10L32 17L36 10L46 17L52 31L44 37V55H20V37L12 31Z",
      "#8d8b86",
    ) +
    path("M18 17L26 25L20 37M46 17L38 25L44 37M20 45H44", "#ebe3cb") +
    oval(32, 35, 7, 8, gold) +
    oval(32, 35, 4, 5, jade),
  warArmor:
    path(
      "M18 17L28 10L32 17L36 10L46 17L52 31L44 37V55H20V37L12 31Z",
      "#7e3433",
    ) +
    path("M18 17L26 25L20 37M46 17L38 25L44 37M20 45H44", gold) +
    oval(32, 35, 8, 8, "#edb953") +
    oval(32, 35, 4, 5, jade),
  officialRobe:
    path(
      "M22 13L10 21L4 41L15 45L18 34V57H46V34L49 45L60 41L54 21L42 13L32 21Z",
      "#82354b",
    ) +
    path("M22 13L32 21L42 13M32 21V33M21 36H43", cream) +
    oval(32, 34, 5, 4, gold) +
    path("M27 38H37M32 38V43M28 46H36"),
  clothHat:
    oval(32, 30, 22, 18, "#386970") +
    path("M8 28Q32 40 56 28L54 37Q32 49 10 37Z", "#decdb0") +
    path("M48 38L55 55M47 42L50 52", cream),
  hairpin:
    path("M10 51L48 15", gold) +
    oval(48, 15, 8, 7, cream) +
    oval(48, 15, 3, 3, gold) +
    path("M52 29L56 45", red) +
    oval(56, 47, 3, 3, jade),
  apricotHair:
    path("M9 53L40 22", "#b07d52") +
    path("M14 48Q23 42 27 47Q21 53 14 48", "#759d7e") +
    blossom(44, 19, 12, "#edaa8b") +
    blossom(53, 37, 8.5, "#f4c2a4") +
    path("M44 27Q46 37 52 43", "#b07d52"),
  bambooPin:
    path("M9 52L50 15", "#b6c3bc") +
    path("M36 26Q45 9 58 15Q50 29 36 26", "#669779") +
    path("M32 33Q43 27 52 33Q43 41 32 33", "#8bb09a") +
    oval(56, 17, 3, 3, jade) +
    path("M50 32L51 45", "#c5d1ca") +
    oval(51, 47, 3, 3, jade),
  crown:
    path("M10 43L15 18L25 32L32 12L39 32L49 18L54 43Z", gold) +
    path("M10 43H54V50H10Z", "#d99b38") +
    oval(32, 39, 4, 5, jade) +
    oval(21, 40, 2.5, 2.5, red) +
    oval(43, 40, 2.5, 2.5, red),
  clothShoes:
    path(
      "M12 42Q17 27 29 31Q38 28 42 37L54 45Q58 52 49 52H14Q8 51 12 42Z",
      "#40333a",
    ) +
    path("M14 50Q32 56 52 50", "#ae8d65") +
    path("M24 33L27 43M30 34L33 44", cream),
  embroideredShoes:
    path(
      "M12 42Q17 27 29 31Q38 28 42 37L54 45Q58 52 49 52H14Q8 51 12 42Z",
      "#9a534c",
    ) +
    path("M14 50Q32 56 52 50", "#d2b080") +
    blossom(36, 43, 5, "#ffe1c5") +
    oval(43, 47, 2.2, 2.2, cream),
  bambooShoes:
    path(
      "M12 42Q17 27 29 31Q38 28 42 37L54 45Q58 52 49 52H14Q8 51 12 42Z",
      "#476b5d",
    ) +
    path("M14 50Q32 56 52 50", "#cdb181") +
    path("M27 34Q33 40 39 38Q34 45 27 34", "#97b59a") +
    path("M33 45Q41 43 46 46", "#cdb181"),
  linjiangRobe:
    path(
      "M22 13L10 21L4 41L15 45L18 34V57H46V34L49 45L60 41L54 21L42 13L32 21Z",
      "#567b87",
    ) +
    path("M22 13L32 21L42 13M32 21V33M21 36H43", cream) +
    path(
      "M20 52Q26 47 32 51Q38 46 45 50M23 56Q28 53 33 56Q39 52 43 55",
      "#a5c5c4",
    ) +
    oval(32, 36, 5, 3.5, "#c29360") +
    oval(32, 36, 2, 2, gold),
  lotusPin:
    path("M8 54L43 19", "#b7c6cc") +
    path("M42 22Q32 18 24 24Q32 32 42 22", "#7aa58e") +
    path("M42 22Q52 13 59 16Q57 27 42 22", "#7aa58e") +
    path("M36 31Q33 13 44 8Q51 19 45 32Z", "#f3d4d2") +
    path("M45 32Q47 15 58 15Q58 29 47 34Z", "#e8b8c2") +
    path("M38 32Q38 19 44 14Q49 22 45 33Z", "#fff1c9") +
    oval(45, 33, 4, 4, gold) +
    path("M40 40L39 50", "#b7c6cc") +
    oval(39, 52, 3, 3, jade),
  cloudShoes:
    path(
      "M12 42Q17 27 29 31Q38 28 42 37L54 45Q58 52 49 52H14Q8 51 12 42Z",
      "#355f6d",
    ) +
    path("M14 50Q32 56 52 50", "#cfb781") +
    path("M28 39Q32 34 36 38Q40 34 44 39Q40 44 35 42Q32 45 28 39", "#d7c19a") +
    path("M37 48Q42 45 47 48", "#9fc3c4"),
  boots:
    path("M18 14H34L33 40Q43 37 49 45L52 51Q54 57 45 57H16V36Z", "#5b4033") +
    path("M16 51H51M18 20H33", "#c5a06c"),
  warBoots:
    path("M18 14H34L33 40Q43 37 49 45L52 51Q54 57 45 57H16V36Z", "#2f3d52") +
    path("M16 51H51M18 20H33M20 32Q27 36 33 31", "#c6a55b") +
    oval(26, 25, 3, 3, jade),
};
export function picture(item) {
  const k = item.icon,
    c = ["#70956b", "#478f89", "#4e769d", "#956293", "#dd9642"][
      item.grade || 0
    ];
  let drawing = art[k];
  if (k === "ore")
    drawing =
      path(
        "M6 39L19 18L38 11L56 34L46 51L21 54Z",
        item.id === 30004 ? wood : "#7d9297",
      ) + path("M6 39L26 32L38 11L43 37L56 34M26 32L21 54M43 37L46 51");
  if (k === "flask" || k === "pouch")
    drawing =
      path(
        "M21 8H43L39 21C38 26 56 28 52 47Q49 58 32 56Q12 58 11 44C9 28 25 26 25 21Z",
        k === "pouch" ? red : c,
      ) +
      path("M19 18H45V23H19Z", gold) +
      oval(32, 39, 10, 10, cream) +
      path("M26 39H38M32 33V45");
  if (["rod", "axe", "pick", "hoe"].includes(k))
    drawing =
      path("M11 51L43 10L48 14L16 56Z", wood) +
      path(
        {
          axe: "M28 12L48 18L55 36Q40 37 28 12",
          pick: "M18 9Q48 0 57 38L40 18Z",
          hoe: "M32 8L58 27L46 40L43 18Z",
          rod: "M46 12L53 41Q59 53 47 48L46 44",
        }[k],
        "#889ca6",
      );
  if (!drawing)
    drawing =
      path("M29 5H35L52 20V54H12V20Z", red) +
      `<text x="32" y="43" text-anchor="middle" stroke="none" fill="#ffedb6" font-size="26">${k}</text>`;
  return `<svg aria-hidden="true" viewBox="0 0 64 64" stroke="#5b3929" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`;
}
