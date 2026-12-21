import * as T from "three";

// Sample silhouettes in orthographic depth, keeping the ink width in screen pixels.
export function inkPass(renderer) {
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    samples: 0,
  });
  const foreground = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
  });
  const size = new T.Vector2(),
    screen = new T.Scene(),
    eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const uniform = {
    portrait: { value: false },
    walking: { value: false },
    faceMap: { value: foreground.texture },
    faceDepth: { value: foreground.depthTexture },
    colorMap: { value: target.texture },
    depthMap: { value: target.depthTexture },
    pixel: { value: new T.Vector2() },
  };
  screen.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: uniform,
        vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader: `
varying vec2 v;
uniform sampler2D colorMap,depthMap,faceMap,faceDepth;
uniform bool portrait,walking;
uniform vec2 pixel;
float noise(vec2 p){
vec3 v3=fract(vec3(p.xyx)*.1031);
v3+=dot(v3,v3.yzx+33.33);
return fract((v3.x+v3.y)*v3.z);
}
float wash(vec2 p){
vec2 i=floor(p),u=smoothstep(vec2(0.),vec2(1.),fract(p));
return mix(mix(noise(i),noise(i+vec2(1,0)),u.x),mix(noise(i+vec2(0,1)),noise(i+1.),u.x),u.y);
}
float z(vec2 p){return portrait?texture2D(faceDepth,p).r*160.:texture2D(depthMap,p).r*160.;}
void main(){
vec2 p=gl_FragCoord.xy;
float grain=noise(p)-.5;
float fiber=wash(p/vec2(4.,1.4))-.5;
float paper=wash(p/27.)*.4+wash(p/8.)*.6-.5;
vec2 dx=vec2(pixel.x,0.)*(.92+grain*.35);
vec2 dy=vec2(0.,pixel.y)*(.92+fiber*.35);
float center=z(v);
float edge=abs(z(v+dx)+z(v-dx)-2.*center)+abs(z(v+dy)+z(v-dy)-2.*center);
float line=smoothstep(.06,.65,edge)*(.53+grain*.23)*(1.-smoothstep(51.,69.,center));
vec3 c=texture2D(colorMap,v).rgb;
// A foreground shop sign or passing resident should never hide the player.
if(walking){
 float actor=texture2D(faceDepth,v).r*160.;
 if(actor<159.9){
   vec3 dye=texture2D(faceMap,v).rgb;
   c=actor>center+.02?mix(c,dye,.76):dye;
   float rim=abs(texture2D(faceDepth,v+dx).r+texture2D(faceDepth,v-dx).r-2.*actor/160.)+
             abs(texture2D(faceDepth,v+dy).r+texture2D(faceDepth,v-dy).r-2.*actor/160.);
   line=smoothstep(.0001,.0018,rim)*.49;
 }
}

if(portrait){
 if(center>159.9){
  c=vec3(0.);
  for(int i=0;i<18;i++){
   float theta=float(i)*2.4;
   c+=texture2D(colorMap,v+pixel*vec2(sin(theta),cos(theta))*sqrt(float(i)+.1)*1.9).rgb;
  }
  c=mix(c/18.,vec3(.21,.19,.14),.18);
 }else{
  c=texture2D(faceMap,v).rgb;
  line=smoothstep(.004,.056,edge)*.46;
 }
}
c=linearToOutputTexel(vec4(c,1.)).rgb;
float l=dot(c,vec3(.25,.6,.15));
c=mix(vec3(l),c,.83)*vec3(1.01,1.,.955);
c=mix(c,vec3(.10,.131,.123),line);
c+=grain*.042+fiber*.028+paper*.058;
float border=smoothstep(.37,.77,length(v-.5));
c=mix(c,vec3(.94,.89,.74),border*.32+.028);
gl_FragColor=vec4(c,1.);
}`,
      }),
    ),
  );
  return (scene, camera, portrait, walking) => {
    renderer.getDrawingBufferSize(size);
    if (size.x !== target.width || size.y !== target.height) {
      target.setSize(size.x, size.y);
      uniform.pixel.value.set(1 / size.x, 1 / size.y);
    }
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    uniform.portrait.value = !!portrait;
    uniform.walking.value = !!walking;
    if (portrait || walking) {
      if (foreground.width !== size.x || foreground.height !== size.y)
        foreground.setSize(size.x, size.y);
      renderer.setRenderTarget(foreground);
      renderer.render(portrait || walking, camera);
    }
    renderer.setRenderTarget(null);
    renderer.render(screen, eye);
  };
}
