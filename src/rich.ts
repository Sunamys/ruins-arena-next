import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { AIR, DRAWS, REACH } from './breeze';
import { FIXED, H, RIM, STONES, W, edgeOf } from './sim';
import { hew } from './world';

// The detailed look: the same map with carved stone, a thick meadow, real clouds, and soft shade where things meet. It is made on the graphics card when it is first wanted, so there are no picture files.
const quadV = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const NOISE = `float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float nt(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hs(mod(i,P)),hs(mod(i+vec2(1,0),P)),f.x),mix(hs(mod(i+vec2(0,1),P)),hs(mod(i+vec2(1,1),P)),f.x),f.y);}
  float fb(vec2 p,float P){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*nt(p,P);p=p*2.;P*=2.;a*=.5;}return s;}`;
function bake(r: T.WebGLRenderer, w: number, h: number, frag: string): T.Texture {
  const rt = new T.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: 8 }), m = new T.ShaderMaterial({ vertexShader: quadV, fragmentShader: frag, depthTest: false, depthWrite: false }), q = new T.Mesh(new T.PlaneGeometry(2, 2), m), was = r.getRenderTarget();
  q.frustumCulled = false; r.setRenderTarget(rt); r.render(q, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)); r.setRenderTarget(was); m.dispose(); q.geometry.dispose(); return rt.texture;
}
/** Weathered rock that repeats: how it leans (red, green), its height (blue), and its stains (alpha). */
const GRAIN = `varying vec2 v;${NOISE}
  vec2 way(vec2 i){float a=hs(i)*6.28318;return vec2(cos(a),sin(a));}
  float gr(vec2 p,float P){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);float a=dot(way(mod(i,P)),f),b=dot(way(mod(i+vec2(1,0),P)),f-vec2(1,0)),c=dot(way(mod(i+vec2(0,1),P)),f-vec2(0,1)),d=dot(way(mod(i+vec2(1,1),P)),f-vec2(1,1));return mix(mix(a,b,u.x),mix(c,d,u.x),u.y)*.7+.5;}
  float gb(vec2 p,float P){float s=0.,a=.5;for(int i=0;i<7;i++){s+=a*gr(p,P);p=p*2.;P*=2.;a*=.52;}return s;}
  vec2 cell(vec2 p,float P){vec2 c=floor(p),f=p-c;float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),k=mod(c+o,P),q=o+vec2(hs(k),hs(k+17.3))-f;float d=dot(q,q);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
  float high(vec2 u){vec2 w=vec2(gb(u*5.,5.),gb(u*5.+vec2(2.5),5.))-.5;float h=gb(u*4.+w*.9,4.)*.85+(1.-abs(gb(u*7.+w*.5,7.)*2.-1.))*.2;vec2 c=cell(u*3.+w*2.4,3.),p=cell(u*34.+w*3.,34.);
    h-=.17*(1.-smoothstep(0.,.045,c.y-c.x))*smoothstep(.5,.62,gr(u*4.+vec2(1.),4.));h-=.13*(1.-smoothstep(.08,.34,p.x))*smoothstep(.52,.68,gr(u*6.,6.));return h;}
  void main(){float e=1./1024.,h=high(v),a=high(v+vec2(e,0)),b=high(v+vec2(0,e));vec2 g=(vec2(a,b)-h)*16.;g/=1.+length(g)*.5;gl_FragColor=vec4(g*.5+.5,clamp(h*1.15-.1,0.,1.),gb(v*6.+vec2(3.),6.));}`;
/** The low sun's side of the sky, as in SUN in view.ts. */
const CLOUDS = `varying vec2 v;${NOISE}
  float f2(vec2 p){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<7;i++){s+=a*nt(p,4096.);p=m*p+7.3;a*=.5;}return s;}
  float puff(vec2 p){vec2 w=vec2(f2(p*.8+40.),f2(p*.8+90.))-.5;return smoothstep(.47,.78,f2(p+w*.9+20.));}
  void main(){float az=(v.x-.5)*6.28318,el=(v.y-.5)*3.14159;vec3 d=vec3(cos(el)*sin(az),sin(el),cos(el)*cos(az));vec3 sun=normalize(vec3(-690.,150.,-505.));float to=max(0.,dot(d,sun));
    float y=max(d.y,0.);vec3 c=mix(vec3(.95,.83,.62),vec3(.77,.76,.80),smoothstep(0.,.22,y));c=mix(c,vec3(.50,.56,.70),smoothstep(.16,.95,y));c+=vec3(.55,.33,.08)*pow(to,7.)*.6+vec3(1.,.72,.3)*pow(to,60.)*.55;
    vec2 p=d.xz/(y+.16)*1.25;vec2 l=normalize(sun.xz)*.13;float q=puff(p),near=smoothstep(.015,.13,y);
    float lit=clamp(.62+(q-puff(p+l))*1.15-q*.34,0.,1.);vec3 k=mix(vec3(.50,.46,.52),vec3(1.05,.93,.76),lit);k+=vec3(.5,.3,.08)*pow(to,4.)*(1.-q)*.7;c=mix(c,k,q*near*.94);
    for(int i=0;i<3;i++){float n=float(i),ring=nt(vec2(v.x*(9.+n*5.)+n*4.,n*3.),9.+n*5.)*.7+nt(vec2(v.x*(28.+n*9.),n+9.),28.+n*9.)*.3;float top=.052-n*.015+ring*(.034-n*.006);c=mix(c,mix(vec3(.72,.69,.66),vec3(.45,.48,.33),n/2.)+vec3(.24,.14,.02)*pow(to,3.),smoothstep(.0035,-.0035,d.y-top)*.93);}
    gl_FragColor=vec4(c,1.);}`;

const TRI = `uniform sampler2D grain;uniform mat3 normalMatrix;varying vec3 vAt,vUp;
  vec4 tri(vec3 p,vec3 n,float s,out vec3 lean){vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;vec4 a=texture2D(grain,p.zy/s),b=texture2D(grain,p.xz/s+.31),c=texture2D(grain,p.xy/s+.67);vec2 x=a.xy*2.-1.,y=b.xy*2.-1.,z=c.xy*2.-1.;lean=vec3(0.,x.y,x.x)*w.x+vec3(y.x,0.,y.y)*w.y+vec3(z.x,z.y,0.)*w.z;return a*w.x+b*w.y+c*w.z;}`;
function detailed(m: T.MeshStandardMaterial, grain: T.Texture, paint: string, key: string) {
  m.onBeforeCompile = s => { s.uniforms.grain = { value: grain }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt,vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;vUp=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + TRI).replace('#include <color_fragment>', '#include <color_fragment>\nvec3 lean;' + paint).replace('#include <normal_fragment_maps>', 'normal=normalize(normal-normalMatrix*lean);'); };
  m.customProgramCacheKey = () => key; return m;
}
/** One tuft: thin blades that bend outward, dark at the root and golden at the tip. */
function tuft() {
  const p: number[] = [], c: number[] = [], n: number[] = [], ix: number[] = []; let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let b = 0; b < 9; b++) { const a = b / 9 * 6.283 + r(), h = 9 + r() * 9, out = 3 + r() * 6, x = (r() - 0.5) * 9, z = (r() - 0.5) * 9, w = 0.75 + r() * 0.4, cx = Math.cos(a), cz = Math.sin(a), o = p.length / 3; for (const [q, k] of [[0, 1], [0.55, 0.75], [1, 0]] as const) for (const d of k ? [-1, 1] : [0]) { p.push(x + cx * out * q * q - cz * w * k * d, h * q, z + cz * out * q * q + cx * w * k * d); n.push(cx * 0.25, 1, cz * 0.25); const t = 0.42 + 0.72 * q; c.push(t * (0.9 + 0.22 * q), t, t * (0.9 - 0.3 * q)); } ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g;
}
/** A flower: five petals, cupped a little, round a darker eye. */
function flower() {
  const p: number[] = [], c: number[] = [], n: number[] = [], ix: number[] = []; for (let i = 0; i < 5; i++) { const a = i * 1.2566, o = p.length / 3, at = (r: number, d: number, y: number, k: number) => { p.push(Math.cos(a + d) * r, y, Math.sin(a + d) * r); n.push(0, 1, 0); c.push(k, k, k * 0.95); }; at(0, 0, 0, 0.55); at(1.9, -0.45, 0.5, 0.95); at(2.7, 0, 0.9, 1.1); at(1.9, 0.45, 0.5, 0.95); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g;
}
export interface Rich { g: T.Group; stone: T.Material; blow: (t: number) => void; /** A ripple runs out through the grass from here. */ knock(x: number, z: number): void; /** Leaves out part of the grass and flowers, for a slow graphics card. */ thin: (k: number) => void }
export function buildRich(r: T.WebGLRenderer, ground: T.Texture, size: [number, number]): Rich {
  const g = new T.Group(), grain = bake(r, 1024, 1024, GRAIN), time = { value: 0 }, air = { value: 0.8 }, /** Something struck the earth: where, and how long ago. */ knock = { value: new T.Vector3(0, 0, 9) }, /** The strongest wind that blows in toward one place: where, and how hard. */ draw = { value: new T.Vector3() };
  const dome = new T.Mesh(new T.SphereGeometry(4300, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { map: { value: bake(r, 4096, 2048, CLOUDS) } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D map;varying vec3 d;void main(){vec3 q=normalize(d);vec2 u=vec2(atan(q.x,q.z)/6.28318+.5,asin(clamp(q.y,-1.,1.))/3.14159+.5);vec3 c=textureLod(map,u,0.).rgb;gl_FragColor=vec4(pow(c,vec3(2.2)),1.);}' })); dome.position.set(W / 2, 0, H / 2); dome.renderOrder = -5; g.add(dome);
  // Cream stone with ochre stains, gray where rain runs, dark in its cracks and mossy at the foot.
  const stone = detailed(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 }), grain, `{vec3 far;vec4 a=tri(vAt,normalize(vUp),150.,lean),b=tri(vAt+40.,normalize(vUp),520.,far);vec3 fine;vec4 e=tri(vAt,normalize(vUp),46.,fine);lean=lean*1.05+far*.55+fine*.4;float h=a.b*.7+e.b*.3;
    vec3 k=mix(vec3(.36,.29,.20),vec3(.80,.69,.52),smoothstep(.22,.62,h));k=mix(k,vec3(.52,.51,.52),smoothstep(.5,.66,b.a)*.5);k=mix(k,vec3(.60,.33,.08),smoothstep(.6,.68,a.a)*smoothstep(.47,.58,b.b)*.6);diffuseColor.rgb*=k*1.12;}`, 'rich-stone');
  const henge = new T.Mesh(mergeGeometries(STONES.slice(0, FIXED).map((s, i) => hew(s, i, 3)))!, stone); henge.castShadow = henge.receiveShadow = true; g.add(henge);
  const field = detailed(new T.MeshStandardMaterial({ map: ground, roughness: 1 }), grain, `{vec3 up=vec3(0.,1.,0.),far,q=vec3(vAt.x,0.,-vAt.y);vec4 a=tri(q,up,90.,lean),b=tri(q,up,900.,far);lean*=.8;lean=vec3(lean.x,-lean.z,lean.y);vec3 k=mix(vec3(.13,.15,.045),vec3(.34,.33,.10),a.b);k=mix(k,vec3(.46,.38,.15),smoothstep(.42,.62,b.a)*.75);diffuseColor.rgb=mix(k,diffuseColor.rgb*.72,.38)*(.72+.5*a.b);}`, 'rich-field');
  const floor = new T.Mesh(new T.PlaneGeometry(...size), field); floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, 0, H / 2); floor.receiveShadow = true; g.add(floor);
  const sown: [T.InstancedMesh, number][] = []; let sd = 11; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, free = (x: number, z: number) => STONES.every(o => { if (o.lo) return true; const e = edgeOf(o, x, z); return Math.hypot(e.x - x, e.y - z) > 2; }), patch = (x: number, z: number) => Math.sin(x * 0.011 + Math.sin(z * 0.007) * 2) + Math.sin(z * 0.013 + Math.sin(x * 0.009) * 2);
  const sway = (m: T.MeshLambertMaterial, key: string) => { m.onBeforeCompile = s => { s.uniforms.time = time; s.uniforms.air = air; s.uniforms.knock = knock; s.uniforms.draw = draw; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float time,air;uniform vec3 knock,draw;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 o=instanceMatrix[3].xyz;float k=clamp((position.y+o.y)/16.,0.,1.4);transformed.xz+=k*k*vec2(1.5,.8)*air*(.9+sin(time*1.4+o.x*.012+o.z*.009)+.5*sin(time*3.1+o.x*.05+o.z*.07));if(knock.z<1.2){vec2 w=o.xz-knock.xy;float d=length(w)+.01,q=(d-knock.z*110.)/16.;transformed.xz+=k*w/d*7.*exp(-q*q)*exp(-knock.z*3.4);}if(draw.z>0.){vec2 w=o.xz-draw.xy;float d=length(w)+.01;transformed.xz-=k*w/d*10.*draw.z*(1.-smoothstep(60.,'+REACH.toFixed(1)+',d))*smoothstep(0.,40.,d)*(.8+.2*sin(time*11.+d*.06+o.x*.02));}}').replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\ntransformedNormal=normalize((viewMatrix*vec4(normal.x,1.,normal.z,0.)).xyz);'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }; m.customProgramCacheKey = () => key; return m; };
  const mat = new T.Matrix4(), turn = new T.Quaternion(), e = new T.Euler(), at = new T.Vector3(), sc = new T.Vector3(), ink = new T.Color(), sow = (geo: T.BufferGeometry, n: number, key: string, one: (i: number, x: number, z: number, m: T.InstancedMesh) => boolean) => { const m = new T.InstancedMesh(geo, sway(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), key), n); let i = 0; for (let k = 0; k < n * 2 && i < n; k++) { const q = Math.sqrt(rnd()) * (RIM - 6), a = rnd() * 6.283, x = W / 2 + Math.cos(a) * q, z = H / 2 + Math.sin(a) * q; if (free(x, z) && one(i, x, z, m)) i++; } m.count = i; sown.push([m, i]); m.frustumCulled = false; m.receiveShadow = true; g.add(m); };
  sow(tuft(), 17000, 'rich-grass', (i, x, z, m) => { const p = patch(x, z); if (p < -1.1 && rnd() < 0.7) return false; const s = 0.5 + rnd() * 0.45 + 0.12 * p; m.setMatrixAt(i, mat.compose(at.set(x, 0, z), turn.setFromEuler(e.set(0, rnd() * 6.283, 0)), sc.set(s * 1.25, s, s * 1.25))); m.setColorAt(i, ink.setHSL(0.16 + rnd() * 0.05 - 0.018 * p, 0.42 + rnd() * 0.12, 0.27 + rnd() * 0.09)); return true; });
  const petals = ['#fffaea', '#ffd34a', '#ffb52e', '#fffdf4', '#ffd34a']; sow(flower(), 6500, 'rich-flower', (i, x, z, m) => { if (patch(x + 300, z) < 0.1 && rnd() < 0.7) return false; const s = 0.45 + rnd() * 0.35; m.setMatrixAt(i, mat.compose(at.set(x, 9 + rnd() * 6, z), turn.setFromEuler(e.set((rnd() - 0.5) * 0.9, rnd() * 6.283, (rnd() - 0.5) * 0.9)), sc.set(s, s, s))); m.setColorAt(i, ink.set(petals[Math.floor(rnd() * 5)]!)); return true; });
  return { g, stone, knock: (x, z) => { knock.value.set(x, z, 0); }, blow: t => { knock.value.z += Math.max(0, Math.min(0.1, t - time.value)); time.value = t; air.value = 0.35 + 1.5 * AIR.force; const w = DRAWS.reduce<typeof DRAWS[number] | null>((a, b) => a && a.k >= b.k ? a : b, null); draw.value.set(w?.x ?? 0, w?.y ?? 0, w?.k ?? 0); }, thin: k => { for (const [m, n] of sown) m.count = Math.round(n * k); } };
}
/** Soft shade where things meet: how much of the sky each point can see, worked out from the depth of the picture. */
export const SHADE = { uniforms: { deep: { value: null as T.Texture | null }, src: { value: null as T.Texture | null }, back: { value: new T.Matrix4() }, view: { value: new T.Vector3() }, dir: { value: new T.Vector2() } }, vertexShader: quadV, depthTest: false, depthWrite: false,
  fragmentShader: `uniform sampler2D deep,src;uniform mat4 back;uniform vec3 view;uniform vec2 dir;varying vec2 v;
  vec3 at(vec2 u){vec4 p=back*vec4(u*2.-1.,textureLod(deep,u,0.).r*2.-1.,1.);return p.xyz/p.w;}
  void main(){if(dir.x+dir.y>0.){float a=0.,w=0.,z=texture2D(src,v).g;for(int i=-3;i<=3;i++){vec2 q=texture2D(src,v+dir*float(i)).rg;float k=exp(-float(i*i)*.12)*step(abs(q.g-z),.012);a+=q.r*k;w+=k;}gl_FragColor=vec4(a/max(w,.001),z,0.,1.);return;}
    float d=textureLod(deep,v,0.).r;if(d>=.99999){gl_FragColor=vec4(1.);return;}vec3 p=at(v),l=at(v-vec2(view.y,0.)),r=at(v+vec2(view.y,0.)),b=at(v-vec2(0.,view.z)),t=at(v+vec2(0.,view.z));
    vec3 x=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l,y=abs(t.z-p.z)<abs(p.z-b.z)?t-p:p-b,n=normalize(cross(x,y));float turn=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,sum=0.,R=46.;
    for(int i=0;i<14;i++){float k=(float(i)+.5)/14.,a=turn+float(i)*2.4;vec2 o=vec2(cos(a),sin(a))*k*R*view.x/max(30.,-p.z);o.x*=view.y/view.z;vec3 q=at(v+o)-p;float far=length(q);sum+=max(0.,dot(q/max(far,.01),n)-.12)*smoothstep(R*1.5,R*.4,far);}
    float ao=pow(clamp(1.-sum/14.*2.1,0.,1.),1.5);ao=mix(ao,1.,smoothstep(900.,2200.,-p.z));gl_FragColor=vec4(ao,clamp(-p.z/2600.,0.,1.),0.,1.);}` };
