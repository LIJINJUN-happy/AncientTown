// 冬季雪量是场景级 uniform，0=无雪，1=屋顶/地面充分覆雪。
// 只有朝上的面才会变白：墙体、树干和灯笼仍保持本色，夜间也照常受光照。
export const snowUniform = { value: 0 };

export function addSnowShader(material, cacheKey) {
  const previous = material.onBeforeCompile?.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    previous?.(shader, renderer);
    shader.uniforms.snowCover = snowUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vSnowWorldNormal;",
      )
      .replace(
        "#include <beginnormal_vertex>",
        "#include <beginnormal_vertex>\nvSnowWorldNormal = normalize((modelMatrix * vec4(objectNormal, 0.0)).xyz);",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float snowCover;\nvarying vec3 vSnowWorldNormal;",
      )
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\nfloat snowFacing = smoothstep(0.05, 0.45, vSnowWorldNormal.y);\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.90, 0.95), clamp(snowCover * snowFacing, 0.0, 1.0));",
      );
  };
  // Three.js 的程序缓存键来自 onBeforeCompile.toString()，闭包里的原钩子不会体现在
  // 字符串中；给“带灯笼着色”的 paint 与普通地面各自一个稳定键，避免串用着色器。
  material.customProgramCacheKey = () => `ancient-snow-${cacheKey}`;
  material.needsUpdate = true;
  return material;
}
