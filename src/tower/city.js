import * as T from 'three'
import { mesh, seed, box, glow, group, batch } from './geometry'

const skyShader = `
 varying vec3 world;
 uniform float dawn;
 float hash(vec2 p){return fract(sin(dot(p,vec2(18.53,64.73)))*43758.43);}
 float noise(vec2 p){
   vec2 i=floor(p),u=fract(p); u=u*u*(3.-2.*u);
   return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
 }
 void main(){
   vec3 d=normalize(world-cameraPosition);
   float h=abs(d.y);
   vec2 uv=d.xz/(h+.13);
   float cloud=noise(uv*1.2)*.48+noise(uv*3.)*.26+noise(uv*7.)*.16+noise(uv*18.)*.1;
   vec3 night=mix(vec3(.008,.016,.032),vec3(.12,.19,.29),exp(-h*5.))*(.45+cloud*.85);
   vec3 day=mix(vec3(.065,.08,.145),vec3(1.8,.49,.113),exp(-h*9.));
   float sun=distance(d,normalize(vec3(1.,-.018+.072*dawn,-.22)));
   day=mix(day,vec3(.055,.058,.082)+vec3(.18,.064,.021)*cloud,smoothstep(.35,.7,cloud)*smoothstep(.018,.16,h));
   day+=vec3(1.,.29,.028)*smoothstep(.35,.6,cloud)*exp(-h*6.)*.83;
   day+=vec3(1.,.54,.17)*(.047/(.018+sun)+12.*(1.-smoothstep(.014,.024,sun)));
   gl_FragColor=vec4(mix(night,day,dawn),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`

export function city(root, m, small) {
  const rand = seed(110),
    dawn = { value: 0 }
  const sky = mesh(
    root,
    new T.SphereGeometry(380, 32, 16),
    new T.ShaderMaterial({
      uniforms: { dawn },
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 world; void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}',
      fragmentShader: skyShader,
    }),
  )
  sky.frustumCulled = false
  // Shade distant surfaces after the opaque foreground has written its depth.
  sky.renderOrder = 4
  const blue = new T.Color(0x435671),
    sunset = new T.Color(0xffb580)
  root.fog = new T.FogExp2(blue, 0.011)
  const geo = new T.BoxGeometry()
  const data = [],
    tops = group(root)
  for (let i = -11; i <= 11; i++)
    for (let j = -11; j <= 11; j++) {
      const x = 16 * i + rand() * 4 - 2,
        z = j * 16 + rand() * 4 - 2
      if (
        (z < -19 && Math.abs(x) < 38 && z > -80) ||
        (Math.abs(i) < 1 && j >= -2) ||
        (j >= -2 && j <= 0 && i >= 0 && i < 3)
      )
        continue
      const w = 7 + rand() * 6,
        d = 7 + rand() * 5
      let y = (z < -21 ? -24 : 0) + rand() ** 2 * 64 + rand() * 22 + 7
      if (x > 39) y = 37 + (y + 17) * 0.52 - Math.max(0, 1 - Math.abs((z + 15) / x + 0.17) * 2.3) * 19
      data.push([x, y, z, w, d])
      if (y > 32 && Math.hypot(x, z) < 125) {
        box(tops, m.dark, x, y + 1, z, w * 0.68, 2, d * 0.7)
        box(tops, m.dark, x, y + 3, z, 0.13, 6, 0.13)
        box(tops, m.red, x, y + 6, z, 0.22, 0.2, 0.22)
        glow(root, m, x, y + 6, z, 0xff3030, 0.92, 0.92, 0.72)
      }
    }
  batch(tops)
  const buildings = new T.InstancedMesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { dawn, haze: { value: root.fog.color } },
      vertexShader: `varying vec3 pos;varying vec3 n; varying vec3 id;
    void main(){
      vec4 point=instanceMatrix*vec4(position,1.);pos=point.xyz;n=normal;id=instanceMatrix[3].xyz;
      gl_Position=projectionMatrix*modelViewMatrix*point;
    }`,
      fragmentShader: `varying vec3 pos;varying vec3 n;varying vec3 id;
    uniform float dawn; uniform vec3 haze;
    float rand(vec2 p){return fract(sin(dot(p,vec2(1.173,8.933)))*13654.7);}
    void main(){
      float s=rand(id.xz);
      vec2 uv=vec2(abs(n.x)>.5?pos.z:pos.x,pos.y)*vec2(1.24+s*.87,.62+s*.44);
      vec2 cell=floor(uv);
      vec2 q=fract(uv);
      float r=rand(cell+id.xz);
      float band=rand(vec2(cell.y,id.x));
      float light=step(.89-.26*band,r)*step(.09,q.x)*step(.12,q.y)*step(q.y,.62+s*.17)*step(abs(n.y),.01);
      vec3 glass=vec3(.019,.027,.048)*(.22+.62*s+abs(n.x)*.26)*(.36+.64*step(.07,q.x));
      glass+=vec3(.029,.031,.042)*step(.96,q.y);
      vec3 windowLight=mix(vec3(1.,.56,.23),vec3(.47,.76,1.),step(.66,s))*light*(.2+2.62*pow(r,22.))*(1.-.82*dawn);
      float depth=length(cameraPosition-pos);
      float fog=1.-exp(-depth*depth*.000064);
      vec3 color=mix(glass+windowLight,haze,fog);
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
    data.length,
  )
  data.forEach(([x, y, z, w, d], i) =>
    buildings.setMatrixAt(i, new T.Matrix4().makeScale(w, y + 40, d).setPosition(x, (y - 40) / 2, z)),
  )
  buildings.renderOrder = 3
  root.add(buildings)
  const count = small ? 750 : 2500,
    vertices = []
  for (let i = 0; i < count; i++) {
    const x = rand() * 25 - 12.5,
      y = rand() * 18,
      z = rand() * 26 - 20
    vertices.push(x, y, z, x + 0.017, y - 0.1 - rand() * 0.16, z)
  }
  const rain = new T.LineSegments(
    new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(vertices, 3)),
    new T.LineBasicMaterial({ transparent: true, opacity: 0.29, color: 0xb6d4eb, depthWrite: false }),
  )
  root.add(rain)
  const drops = rain.geometry.attributes.position
  const cars = Array.from({ length: 6 }, (_, i) =>
    glow(root, m, 0, 0.58, 14 + i * 7, i % 2 ? 0xff3322 : 0xffebca, 3, 0.35, 1),
  )
  return (c, camera, dt, sun) => {
    sky.position.copy(camera.position)
    dawn.value = sun
    root.fog.color.copy(blue).lerp(sunset, sun)
    root.fog.density = 0.012 - 0.005 * sun
    rain.visible =
      c.view.page === -1 ||
      c.view.phase === 'intro' ||
      (c.view.phase === 'enter' && c.progress < 0.47) ||
      (c.room === 4 && sun < 0.93)
    if (!rain.visible) return
    rain.material.opacity = 0.27 * (1 - sun)
    rain.position.copy(camera.position)
    const a = drops.array
    for (let i = 0; i < a.length; i += 6) {
      let dy = -9 * dt
      if (a[i + 1] < -5) dy += 18
      a[i + 1] += dy
      a[i + 4] += dy
    }
    drops.needsUpdate = true
    cars.forEach((o, i) => (o.position.x = (((c.t * 10 + i * 7) % 34) - 17) * (i % 2 ? 1 : -1)))
  }
}
