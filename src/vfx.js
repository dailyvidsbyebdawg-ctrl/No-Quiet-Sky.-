// Visual effects. Particles and smoke ribbons are "stateless": the CPU writes a birth record
// once and the GPU animates it, so thousands stay cheap on a phone.
import * as THREE from 'three';
import { shared } from './kit.js';
import { mat } from './models.js';
import { Builder } from './kit.js';
import { groundH } from './terrain.js';
const V3 = THREE.Vector3, R = Math.random, PI = Math.PI, rr = (a, b) => a + (b - a) * R();
export const K = { SMOKE: 0, FIRE: 1, GLOW: 2, SPARK: 3, RING: 4, STAR: 5, MIST: 6 };
const LIT = `uniform vec3 uSunV,uSunC,uAmb;uniform float uNight;`;

export function createFX(scene, world, Q) {
  const NP = Q.low ? 3200 : 7000, S = 20, pd = new Float32Array(NP * S), ib = new THREE.InstancedInterleavedBuffer(pd, S, 1); ib.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < NP; i++) pd[i * S + 3] = -1e4;
  const U = { uT: { value: 0 }, uN: { value: shared.noise }, uSunV: { value: new V3() }, uSunC: world.U.uSunC, uAmb: world.U.uAmb, uNight: world.U.uNight, uWind: world.U.uWind, uSun: world.U.uSun };
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); ['aP', 'aV', 'aS', 'aC', 'aK'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(ib, 4, i * 4))); g.instanceCount = NP;
  const BL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const pm = new THREE.ShaderMaterial({ ...BL, side: THREE.DoubleSide, uniforms: U, vertexShader: `attribute vec4 aP,aV,aS,aC,aK;uniform float uT;uniform vec3 uWind;varying vec2 vU,vR;varying vec4 vC;varying float vA,vK,vSd;varying float vF;
void main(){float t=uT-aP.w,L=aV.w;if(t<0.||t>L){gl_Position=vec4(2.,2.,2.,1.);return;}float a=t/L,d=max(aS.z,.001);vec3 v=aV.xyz,p=aP.xyz+v*(1.-exp(-d*t))/d+vec3(0.,.5*aS.w*t*t,0.);if(aK.x<1.5||aK.x>5.5)p+=uWind*t*min(1.,t*.35)*.55;
float s=mix(aS.x,aS.y,1.-pow(1.-a,2.4));vK=aK.x;vA=a;vC=aC;vSd=aK.y;vU=position.xy;vec4 m=viewMatrix*vec4(p,1.);
float r=aK.y*6.28+aK.z*t,c=cos(r),q=sin(r);vR=vec2(c,q);
if(aK.x>2.5&&aK.x<3.5){vec3 w=v*exp(-d*t)+vec3(0.,aS.w*t,0.);vec4 m2=viewMatrix*vec4(p-w*aK.w-normalize(w+1e-4)*s,1.);vec2 e=m.xy/max(-m.z,.5)-m2.xy/max(-m2.z,.5);float el=length(e);vec2 dr=el>1e-5?e/el:vec2(0.,1.);float wd=max(s,-m.z*.0011);vec3 q3=mix(m2.xyz,m.xyz,position.y*.5+.5);q3.xy+=vec2(-dr.y,dr.x)*position.x*wd+dr*position.y*wd;if(max(m.z,m2.z)>-1.2){gl_Position=vec4(2.,2.,2.,1.);return;}m.xyz=q3;}
else if(aK.x>3.5&&aK.x<4.5){m=viewMatrix*vec4(p+vec3(position.x*s,0.,position.y*s),1.);}
else{m.xy+=mat2(c,q,-q,c)*position.xy*s;}
vF=smoothstep(1.,9.,-m.z);gl_Position=projectionMatrix*m;if(aK.x<2.5||aK.x>4.5){vec4 n=projectionMatrix*vec4(m.xy,m.z+s*.75,1.);if(n.w>.6)gl_Position.z=n.z/n.w*gl_Position.w;}}`,
    fragmentShader: LIT + `uniform sampler2D uN;varying vec2 vU,vR;varying vec4 vC;varying float vA,vK,vSd,vF;
vec3 ramp(float h){return h>.72?mix(vec3(6.5,2.3,.42),vec3(11.,6.6,2.6),(h-.72)/.28):h>.38?mix(vec3(2.6,.46,.045),vec3(6.5,2.3,.42),(h-.38)/.34):mix(vec3(.10,.01,.002),vec3(2.6,.46,.045),h/.38);}
void main(){float r=length(vU);if(vK<1.5||vK>5.5){if(r>1.)discard;vec2 uv=vU*.19+vec2(vSd*7.3,vSd*3.1);vec4 n=texture2D(uN,uv+vA*.05),n2=texture2D(uN,uv*2.6-vA*.09);float dn=n.r*.62+n2.r*.38;
float e=1.-r;float a=smoothstep(0.,.5,e*1.25-(1.-dn)*.72+.22);a*=a;vec3 N=normalize(vec3(vU.x+(n2.g-.5)*.9,vU.y+(n.g-.5)*.9,sqrt(max(0.,1.-r*r))+.18));N.xy=vec2(N.x*vR.x-N.y*vR.y,N.x*vR.y+N.y*vR.x);
float l=dot(N,uSunV)*.5+.5;vec3 lit=uSunC*(l*l*1.15+.12)+uAmb*(.55+.45*N.y);
if(vK<.5||vK>5.5){float f=vC.a*smoothstep(0.,.08,vA)*pow(1.-vA,vK>5.?.8:1.35);a*=f;vec3 c=vC.rgb*lit*(.72+.5*dn);gl_FragColor=vec4(c*a,a)*vF;}
else{float ht=clamp((1.-vA*(1.0+(1.-dn)*1.15))*(.55+e*.75)+(dn-.5)*.55,0.,1.);a=smoothstep(vA*.75,vA*.75+.3,dn+e*.55-.16)*smoothstep(0.,.3,e);float sm=a*vC.a*(1.-smoothstep(.55,1.,vA));vec3 c=vC.rgb*lit*(.5+.6*dn);vec3 em=ramp(ht)*smoothstep(.02,.2,ht);gl_FragColor=vec4(c*sm*(1.-ht)+em*a*.8,sm)*vF;}}
else if(vK<2.5){float a=pow(max(0.,1.-r),2.4)*(1.-vA)*(1.-vA);gl_FragColor=vec4(vC.rgb*vC.a*a,0.);}
else if(vK<3.5){float a=max(0.,1.-abs(vU.x))*smoothstep(1.,.2,abs(vU.y))*(1.-vA*vA);gl_FragColor=vec4(vC.rgb*vC.a*a,0.);}
else if(vK<4.5){float w=.16;float a=smoothstep(1.,1.-w*.5,r)*smoothstep(1.-w*2.6,1.-w*.5,r)*(1.-vA)*(1.-vA);float n=texture2D(uN,vU*.4+vSd).g;gl_FragColor=vec4(vC.rgb*(uSunC+uAmb)*a*vC.a*(.5+n),a*vC.a*(.4+n));}
else{float f=(1.-vA);float a=pow(max(0.,1.-r),3.)*2.+max(0.,1.-abs(vU.x)*14.)*pow(max(0.,1.-abs(vU.y)),2.)+max(0.,1.-abs(vU.y)*14.)*pow(max(0.,1.-abs(vU.x)),2.);gl_FragColor=vec4(vC.rgb*vC.a*a*f*f,0.);}}` });
  const pmesh = new THREE.Mesh(g, pm); pmesh.frustumCulled = false; pmesh.renderOrder = 6; scene.add(pmesh);
  let head = 0, dirtyA = 0, dirtyN = 0, T = 0; const fx = { get time() { return T; }, U };
  // spawn: kind, pos, vel, life, s0,s1, r,g,b,a, drag, grav, delay, stretch
  function P(k, x, y, z, vx, vy, vz, L, s0, s1, r, gg, b, a, drag = 1, grav = 0, delay = 0, st = .02) {
    const o = head * S; pd[o] = x; pd[o + 1] = y; pd[o + 2] = z; pd[o + 3] = T + delay; pd[o + 4] = vx; pd[o + 5] = vy; pd[o + 6] = vz; pd[o + 7] = L; pd[o + 8] = s0; pd[o + 9] = s1; pd[o + 10] = drag; pd[o + 11] = grav; pd[o + 12] = r; pd[o + 13] = gg; pd[o + 14] = b; pd[o + 15] = a; pd[o + 16] = k; pd[o + 17] = R(); pd[o + 18] = rr(-.5, .5); pd[o + 19] = st; head = (head + 1) % NP; dirtyN++;
  }
  fx.P = P; const q = n => Math.max(1, Math.round(n * (Q.low ? .5 : 1) * fx.dens)); fx.dens = 1; fx.cam = new V3();
  const lod = p => { const d = fx.cam.distanceTo(p); return d < 260 ? 1 : d < 520 ? .55 : .3; };

  // ---- ribbons ----
  const TS = Q.low ? 90 : 150, M = 56, TV = 12, td = new Float32Array(TS * M * 2 * TV), tb = new THREE.InterleavedBuffer(td, TV); tb.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < TS * M * 2; i++) td[i * TV + 3] = -1e4;
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.InterleavedBufferAttribute(tb, 3, 0)); tg.setAttribute('aB', new THREE.InterleavedBufferAttribute(tb, 1, 3)); tg.setAttribute('aD', new THREE.InterleavedBufferAttribute(tb, 4, 4)); tg.setAttribute('aW', new THREE.InterleavedBufferAttribute(tb, 4, 8));
  { const ix = []; for (let s = 0; s < TS; s++) for (let j = 0; j < M - 1; j++) { const a = (s * M + j) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } tg.setIndex(ix); }
  const TU = { ...U, uKind: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uKC: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) } };
  // kind: life, w0, growth, turbulence | rgb, density
  const KT = { heavy: 0, sam: 1, rocket: 2, thin: 3, dark: 4, booster: 5, fire: 6, contrail: 7 };
  [[11, .9, 2.1, 1.7, .93, .92, .90, .9], [8.5, .5, 1.45, 1.35, .95, .95, .95, .78], [7, .55, 1.3, 1.1, .86, .84, .80, .9], [2.2, .16, .35, .2, .55, .55, .55, .22], [7, .7, 1.7, 1.2, .10, .095, .09, .85], [9, .9, 1.7, 1.4, .90, .88, .84, 1], [2.6, .4, .9, .6, .16, .13, .11, .8], [9, .35, .8, .7, 1, 1, 1, .42]].forEach((k, i) => { TU.uKind.value[i].set(k[0], k[1], k[2], k[3]); TU.uKC.value[i].set(k[4], k[5], k[6], k[7]); });
  const tm = new THREE.ShaderMaterial({ ...BL, side: THREE.DoubleSide, uniforms: TU, vertexShader: `attribute float aB;attribute vec4 aD,aW;uniform float uT;uniform vec3 uWind;uniform vec4 uKind[8],uKC[8];varying float vS,vA,vL,vT;varying vec4 vC;varying vec3 vN,vV;varying float vW,vH,vN2;
void main(){int k=int(aW.x+.5);vec4 K=uKind[k];vC=uKC[k];float t=uT-aB;if(aB<-1000.||t>K.x+3.){gl_Position=vec4(2.,2.,2.,1.);vA=2.;return;}t=max(t,0.);vA=t/K.x;vT=t;vS=aD.w;vL=aW.y;vH=aW.z;vec3 p=position;float sq=sqrt(t);
vec3 n=vec3(sin(p.y*.21+p.z*.13+aW.w),sin(p.x*.19+p.z*.17+aW.w*2.)*.6,sin(p.x*.15-p.y*.23+aW.w*3.))+.5*vec3(sin(p.z*.53+t),sin(p.x*.47+t*.8),sin(p.y*.51-t));p+=n*K.w*sq*.55*smoothstep(0.,1.5,t)+uWind*t*.42*smoothstep(0.,2.,t)+vec3(0.,.25*t,0.);
float w=(K.y+K.z*sq)*aW.z;vW=w;float cd=distance(p,cameraPosition);vec3 vd=(p-cameraPosition)/cd;vec3 sd=cross(normalize(aD.xyz),vd);float l=length(sd);sd=l>.02?sd/l:vec3(1.,0.,0.);vN=(viewMatrix*vec4(sd*aD.w,0.)).xyz;vV=vec3(0.,0.,1.);vN2=smoothstep(4.,22.,cd)*smoothstep(.02,.22,l)*smoothstep(.05,1.,length(aD.xyz));p+=sd*aD.w*w;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;vec4 nn=projectionMatrix*vec4(m.xy,m.z+w*.6,1.);if(nn.w>.6)gl_Position.z=nn.z/nn.w*gl_Position.w;}`,
    fragmentShader: LIT + `uniform sampler2D uN;varying float vS,vA,vL,vT,vW,vH,vN2;varying vec4 vC;varying vec3 vN,vV;void main(){if(vA>1.)discard;vec2 uv=vec2(vL*.052/max(.6,vW*.32),vS*.21+.5+vL*.0013);vec4 a=texture2D(uN,uv),b=texture2D(uN,uv*vec2(2.3,2.1)+.37);float n=a.r*.6+b.r*.4,e=1.-abs(vS);
float al=smoothstep(0.,.5,e*1.35-(1.-n)*(.72+vA*.8)+.1)*smoothstep(0.,.3,e)*vC.a*pow(1.-vA,1.15)*vN2;float z=sqrt(max(0.,1.-vS*vS));vec3 N=normalize(vN*1.+vec3(0.,0.,z+.15)+vec3(b.g-.5,a.g-.5,0.)*.8);float l=dot(N,uSunV)*.5+.5;vec3 lit=uSunC*(l*l*1.2+.12)+uAmb*(.6+.4*N.y);
vec3 c=vC.rgb*lit*(.76+.45*n);float hot=exp(-vT*7.)*smoothstep(.0,.8,e)*step(vC.a,1.1);vec3 em=mix(vec3(3.6,.8,.12),vec3(7.,3.2,1.1),hot)*hot*(vC.a>.3?1.:0.);gl_FragColor=vec4(c*al+em*(.35+.65*n)*vN2,al);}` });
  const tmesh = new THREE.Mesh(tg, tm); tmesh.frustumCulled = false; tmesh.renderOrder = 5; scene.add(tmesh);
  let ts = 0; const dirtyT = new Set(); const _d = new V3();
  class Trail {
    constructor(kind, w = 1, step = 4) { this.k = KT[kind]; this.w = w; this.step = step; this.len = R() * 100; this.sd = R() * 20; this.last = new V3(1e9, 0, 0); this.n = 0; this.s = -1; this.d = new V3(0, 1, 0); this.c = 0; }
    slot() { this.s = ts; ts = (ts + 1) % TS; this.n = 0; const o = this.s * M * 2 * TV; for (let i = 0; i < M * 2; i++) td[o + i * TV + 3] = -1e4; owner[this.s] = this; }
    put(i, p, d) { this.wr(i, p, d); if (i + 1 < M) this.wr(i + 1, p, d); } // the spare copy keeps the ribbon's open end closed
    wr(i, p, d) { for (let j = 0; j < 2; j++) { const o = ((this.s * M + i) * 2 + j) * TV; td[o] = p.x; td[o + 1] = p.y; td[o + 2] = p.z; td[o + 3] = T; const f = Math.min(1, .06 + this.c * .17); td[o + 4] = d.x * f; td[o + 5] = d.y * f; td[o + 6] = d.z * f; td[o + 7] = j ? 1 : -1; td[o + 8] = this.k; td[o + 9] = this.len; td[o + 10] = this.w; td[o + 11] = this.sd; } dirtyT.add(this.s); }
    end() { if (this.s < 0 || owner[this.s] !== this) return; for (let k = 0; k < 6 && this.n - k >= 0; k++) { const f = .04 + k * .16; for (const e of k ? [0] : [0, 1]) { const i = this.n - k + e; if (i >= M) continue; for (let j = 0; j < 2; j++) { const o = ((this.s * M + i) * 2 + j) * TV, l = Math.hypot(td[o + 4], td[o + 5], td[o + 6]) || 1, q = Math.min(l, f) / l; td[o + 4] *= q; td[o + 5] *= q; td[o + 6] *= q; } } } dirtyT.add(this.s); this.s = -1; }
    add(p) { if (this.s >= 0 && owner[this.s] !== this) { this.s = -1; } if (this.s < 0) { this.slot(); this.last.copy(p); this.put(0, p, this.d); this.n = 1; return; } _d.copy(p).sub(this.last); const l = _d.length(); if (l > .01) this.d.copy(_d).divideScalar(l); const L0 = this.len; this.len += l; this.put(this.n, p, this.d); if (l >= this.step) { this.last.copy(p); this.n++; this.c++; if (this.n >= M) { this.slot(); this.put(0, p, this.d); this.n = 1; } } else this.len = L0; }
  }
  const owner = []; fx.trail = (k, w, s) => new Trail(k, w, s);

  // ---- engine plumes (instanced, shock diamonds) ----
  const NF = 64, fg = new THREE.InstancedBufferGeometry(), cone = new THREE.CylinderGeometry(1, 1, 1, 12, 10, true); cone.rotateX(PI / 2); cone.translate(0, 0, -.5); fg.setIndex(cone.index); fg.setAttribute('position', cone.attributes.position); fg.setAttribute('normal', cone.attributes.normal);
  const fd = new Float32Array(NF * 12), fb = new THREE.InstancedInterleavedBuffer(fd, 12); ['iA', 'iB', 'iC'].forEach((n, i) => fg.setAttribute(n, new THREE.InterleavedBufferAttribute(fb, 4, i * 4)));
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: U, vertexShader: `attribute vec4 iA,iB,iC;uniform float uT;varying float vZ,vE,vSd,vNr;varying vec3 vC;void main(){vNr=mix(2.2,6.5,smoothstep(12.,90.,distance(iA.xyz,cameraPosition)));float z=-position.z;vZ=z;vSd=iB.w;vC=iC.rgb;float L=iC.w*(.86+.14*sin(uT*71.+iB.w*40.)+.08*sin(uT*133.+iB.w));vec3 f=normalize(iB.xyz),u=abs(f.y)>.95?vec3(1.,0.,0.):vec3(0.,1.,0.),x=normalize(cross(u,f)),y=cross(f,x);float r=iA.w*(1.-.15*z+.65*sin(min(z*2.2,1.57))*(1.-z))*pow(1.-z,.55);vec3 p=iA.xyz+(x*position.x+y*position.y)*r-f*z*L;vec3 n=x*position.x+y*position.y;vE=abs(dot(n,normalize(cameraPosition-p)));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uT;varying float vZ,vE,vSd,vNr;varying vec3 vC;void main(){float d=.6+.4*sin(vZ*34.-1.);float a=pow(vE,1.6)*pow(1.-vZ,1.5);vec3 c=mix(vC,vec3(1.,.95,.85),pow(vE,3.)*(1.-vZ)*.9)*a*(1.+d*1.6*(1.-vZ));gl_FragColor=vec4(c*vNr,1.);}` });
  const fmesh = new THREE.Mesh(fg, fm); fmesh.frustumCulled = false; fmesh.renderOrder = 7; scene.add(fmesh); let nf = 0;
  fx.plume = (p, d, rad, len, r = 1, gg = .55, b = .2) => { if (nf >= NF) return; const o = nf++ * 12; fd[o] = p.x; fd[o + 1] = p.y; fd[o + 2] = p.z; fd[o + 3] = rad; fd[o + 4] = d.x; fd[o + 5] = d.y; fd[o + 6] = d.z; fd[o + 7] = nf * .37; fd[o + 8] = r; fd[o + 9] = gg; fd[o + 10] = b; fd[o + 11] = len; };

  // ---- laser beams ----
  const NB = 8, bg = new THREE.BufferGeometry(), bp = new Float32Array(NB * 12), bq = new Float32Array(NB * 12), bc = new Float32Array(NB * 8), bi = []; for (let i = 0; i < NB; i++) { bi.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); bc.set([0, -1, 0, 1, 1, -1, 1, 1], i * 8); } bg.setIndex(bi); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bg.setAttribute('aQ', new THREE.BufferAttribute(bq, 3)); bg.setAttribute('aC', new THREE.BufferAttribute(bc, 2)); const bw = new Float32Array(NB * 4); bg.setAttribute('aW', new THREE.BufferAttribute(bw, 1));
  const bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: U, vertexShader: 'attribute vec3 aQ;attribute vec2 aC;attribute float aW;varying vec2 v;varying float vL;void main(){vec3 d=normalize(aQ-position),p=mix(position,aQ,aC.x);vec3 s=normalize(cross(d,p-cameraPosition));float w=max(aW,distance(p,cameraPosition)*.0016);v=aC;vL=length(aQ-position);gl_Position=projectionMatrix*viewMatrix*vec4(p+s*aC.y*w*5.,1.);}', fragmentShader: 'uniform float uT;uniform sampler2D uN;varying vec2 v;varying float vL;void main(){float a=abs(v.y),c=smoothstep(.22,.06,a),g=pow(max(0.,1.-a),3.);float n=texture2D(uN,vec2(v.x*vL*.03-uT*2.,.3)).g;gl_FragColor=vec4((vec3(14.,5.,4.)*c+vec3(3.2,.35,.22)*g*(.5+n))*(.85+.15*sin(uT*90.)),1.);}' });
  const bmesh = new THREE.Mesh(bg, bm); bmesh.frustumCulled = false; bmesh.renderOrder = 8; scene.add(bmesh); let nb = 0; fx.beam = (a, b, w) => { if (nb >= NB) return; for (let j = 0; j < 4; j++) { const o = (nb * 4 + j) * 3; bp[o] = a.x; bp[o + 1] = a.y; bp[o + 2] = a.z; bq[o] = b.x; bq[o + 1] = b.y; bq[o + 2] = b.z; bw[nb * 4 + j] = w; } nb++; };
  // ---- lights ----
  const lights = Array.from({ length: Q.low ? 2 : 4 }, () => { const l = new THREE.PointLight(0xffaa66, 0, 200, 1.6); scene.add(l); return { l, t: 1, L: 1, I: 0 }; });
  fx.light = (p, c, I, rad, L) => { let b = lights[0], bs = 1e9; for (const x of lights) { const s = x.I * Math.max(0, 1 - x.t / x.L); if (s < bs) { bs = s; b = x; } } if (I < bs) return; b.l.position.copy(p); b.l.color.setHex(c); b.l.distance = rad; b.I = I; b.t = 0; b.L = L; };

  // ---- debris ----
  const ND = Q.low ? 50 : 120, dgeo = (() => { const b = new Builder(); b.use('dark').box(1, .5, .8, 0, 0, 0, .1, .3, .4, 0); b.use('rust').box(.5, .3, 1, .3, .1, 0, .05, 0, .8, .4); b.use('grey').box(.9, .08, .5, 0, .25, .2, .02, .2, 0, .3); return b.finish({ noAO: 1 }); })();
  const dm = new THREE.InstancedMesh(dgeo, mat('a', .8), ND); dm.frustumCulled = false; dm.castShadow = false; scene.add(dm); const D = Array.from({ length: ND }, () => ({ on: 0, p: new V3(), v: new V3(), r: new THREE.Euler(), w: new V3(), s: 1, f: 0 })), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V3(); let dh = 0; for (let i = 0; i < ND; i++) dm.setMatrixAt(i, _m.makeScale(0, 0, 0));
  fx.debris = (p, v, s, fire = 0, L = 7) => { const d = D[dh]; dh = (dh + 1) % ND; d.on = 1; d.t = 0; d.L = L; d.p.copy(p); d.v.copy(v); d.w.set(rr(-9, 9), rr(-9, 9), rr(-9, 9)); d.s = s; d.f = fire; d.e = 0; d.tr = fire > 1 ? new Trail('fire', s * .9, 3) : null; d.b = 0; return d; };

  // ---- scorch decals ----
  const NS = 140, sg = new THREE.InstancedBufferGeometry(), sp = new THREE.PlaneGeometry(2, 2, 5, 5); sp.rotateX(-PI / 2); sg.setIndex(sp.index); sg.setAttribute('position', sp.attributes.position); const sd = new Float32Array(NS * 4), sb = new THREE.InstancedBufferAttribute(sd, 4); sg.setAttribute('iS', sb); const sh = new Float32Array(NS * 4 * 9); for (let k = 0; k < 9; k++) 0; let sc = 0; sg.instanceCount = 0;
  const hAttr = Array.from({ length: 9 }, (_, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(NS * 4), 4); sg.setAttribute('h' + k, a); return a; }); const corner = new Float32Array(36); for (let i = 0; i < 36; i++) corner[i] = i; sg.setAttribute('aI', new THREE.BufferAttribute(corner, 1));
  const sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: U, vertexShader: `attribute vec4 iS,h0,h1,h2,h3,h4,h5,h6,h7,h8;attribute float aI;varying vec2 vU;varying float vS;float g(int i){vec4 v;int q=i/4;v=q==0?h0:q==1?h1:q==2?h2:q==3?h3:q==4?h4:q==5?h5:q==6?h6:q==7?h7:h8;int m=i-q*4;return m==0?v.x:m==1?v.y:m==2?v.z:v.w;}void main(){vU=position.xz;vS=iS.w;vec3 p=vec3(iS.x+position.x*iS.z,g(int(aI+.5))+.14,iS.y+position.z*iS.z);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform sampler2D uN;varying vec2 vU;varying float vS;void main(){float r=length(vU);if(r>1.)discard;float n=texture2D(uN,vU*.3+vS).r,k=texture2D(uN,vec2(atan(vU.y,vU.x)*.8,vS)).r;float a=smoothstep(1.,.25,r+(n-.5)*.5+(k-.5)*.5);vec3 c=mix(vec3(.012,.011,.01),vec3(.09,.07,.05),smoothstep(.0,.35,r)*n);gl_FragColor=vec4(c,a*.88);}` });
  const smesh = new THREE.Mesh(sg, sm); smesh.frustumCulled = false; smesh.renderOrder = 1; scene.add(smesh);
  fx.scorch = (x, z, r) => { const i = sc % NS; sc++; sd.set([x, z, r, R()], i * 4); for (let k = 0; k < 36; k++) { const px = sp.attributes.position.getX(k), pz = sp.attributes.position.getZ(k); hAttr[k >> 2].array[i * 4 + (k & 3)] = Math.max(-.6, groundH(x + px * r, z + pz * r)); } sb.needsUpdate = true; hAttr.forEach(a => a.needsUpdate = true); sg.instanceCount = Math.min(NS, sc); };

  // ---- persistent emitters ----
  const E = new Set(); fx.emit = (o) => { o.t = 0; o.a = R(); E.add(o); return o; }; fx.stop = o => E.delete(o);
  fx.fire = (x, y, z, s, L) => fx.emit({ type: 'fire', x, y, z, s, L }); fx.vent = (x, y, z, kind) => fx.emit({ type: kind, x, y, z, s: 1, L: 1e9, on: 1 });
  const _p = new V3(), _v = new V3(), _w = new V3();
  function runEmit(e, dt) {
    e.t += dt; if (e.t > e.L) { E.delete(e); return; } if (e.on === 0) return; _p.set(e.x, e.y, e.z); const dist = fx.cam.distanceTo(_p); if (dist > 760) return; const k = dist < 240 ? 1 : dist < 450 ? .55 : .3, f = Math.min(1, (e.L - e.t) / 6);
    if (e.type === 'fire') { e.a += dt * 9 * k * (Q.low ? .6 : 1); while (e.a > 1) { e.a--; const s = e.s * f, z = 1 / Math.sqrt(k); if (R() < .62) P(K.FIRE, e.x + rr(-.5, .5) * s, e.y + rr(.25, .5) * s, e.z + rr(-.5, .5) * s, rr(-1, 1), rr(3, 6) * (.6 + s * .06), rr(-1, 1), rr(.7, 1.3), s * .35 * z, s * .62 * z, .05, .045, .04, .55, .6); else P(K.SMOKE, e.x + rr(-.4, .4) * s, e.y + s * .8, e.z + rr(-.4, .4) * s, rr(-1, 1), rr(6, 10), rr(-1, 1), rr(5, 8.5), s * .45 * z, s * 2.1 * z, .07, .065, .06, .72, .25); if (R() < .16) P(K.SPARK, e.x, e.y + s * .4, e.z, rr(-4, 4), rr(6, 13), rr(-4, 4), rr(.8, 1.8), .07, .03, 9, 3, .6, 1, .8, -1); } }
    else if (e.type === 'steam') { e.a += dt * 2.2 * k; while (e.a > 1) { e.a--; P(K.MIST, e.x + rr(-3, 3), e.y, e.z + rr(-3, 3), rr(-.5, .5), rr(4.5, 6.5), rr(-.5, .5), rr(9, 13), 5, 17, .9, .92, .95, .42, .16); } }
    else if (e.type === 'smoke') { e.a += dt * 2.6 * k; while (e.a > 1) { e.a--; P(K.MIST, e.x, e.y, e.z, rr(-.4, .4), rr(4, 6), rr(-.4, .4), rr(7, 10), 1.4, 9, .42, .41, .40, .42, .2); } }
    else if (e.type === 'thin') { e.a += dt * 1.4 * k; while (e.a > 1) { e.a--; P(K.MIST, e.x, e.y, e.z, 0, 3, 0, 5, .7, 4, .3, .3, .3, .35, .2); } }
  }

  // ---- shock rings for the lens pass ----
  fx.shocks = []; fx.shake = 0; const bump = (p, s) => { const d = fx.cam.distanceTo(p); fx.shake = Math.min(2.2, fx.shake + s * Math.max(0, 1 - d / 420) ** 2); };
  const shock = (p, r, L = .55) => { fx.shocks.push({ p: p.clone(), r, L, t: 0 }); if (fx.shocks.length > 4) fx.shocks.shift(); };
  const ball = (s = 1) => { const a = R() * PI * 2, u = rr(-1, 1), k = Math.sqrt(1 - u * u) * s; return _w.set(Math.cos(a) * k, u * s, Math.sin(a) * k); };

  // ---- composed effects ----
  fx.explode = (p, S, o = {}) => { // ground burst, S = blast radius
    const k = lod(p), n = c => q(c * k), z = 1 / Math.sqrt(k), gy = groundH(p.x, p.z), wet = gy < -.4 && !o.sec, y = Math.max(p.y, wet ? 0 : gy) + .3; bump(p, S * .075); shock(p, S * 4.5, .5 + S * .012); fx.light(_v.set(p.x, y + S * .7, p.z), 0xffa050, S * S * 26, S * 13, .75); world.U.uFlash.value = Math.min(1.5, world.U.uFlash.value + S * .04);
    P(K.STAR, p.x, y + S * .3, p.z, 0, 0, 0, .12, S * 1.5, S * 2.1, 12, 8, 4, 1); P(K.GLOW, p.x, y + S * .5, p.z, 0, 0, 0, .6, S * 2.6, S * 3.6, 1.5, .55, .14, 1);
    if (wet) { for (let i = 0; i < n(26); i++) { const a = R() * PI * 2, h = rr(.15, 1); P(K.MIST, p.x + Math.cos(a) * S * .2, .3, p.z + Math.sin(a) * S * .2, Math.cos(a) * S * .5 * (1 - h), S * (1.4 + h * 3.6), Math.sin(a) * S * .5 * (1 - h), rr(1.4, 2.6), S * .14 * z, S * .62 * z, .86, .92, .95, .9, .5, -19); } for (let i = 0; i < n(16); i++) { const a = R() * PI * 2; P(K.MIST, p.x, .4, p.z, Math.cos(a) * S * 2.2, 1, Math.sin(a) * S * 2.2, rr(1, 2), S * .2, S * .7, .9, .95, .97, .5, 1.8); } P(K.RING, p.x, .5, p.z, 0, 0, 0, 1.4, S * .5, S * 3.6, .9, .95, 1, .7); return; }
    for (let i = 0; i < n(30); i++) { ball(S * 1.75); const L = rr(.9, 2.0); P(K.FIRE, p.x + _w.x * .08, y + S * .18, p.z + _w.z * .08, _w.x, Math.abs(_w.y) * 1.15 + S * .5, _w.z, L * (.8 + S * .02), S * rr(.2, .34) * z, S * rr(.62, .95) * z, .05, .045, .04, .8, 3.2, S * .4); }
    for (let i = 0; i < n(13); i++) { ball(S * .9); P(K.SMOKE, p.x + _w.x * .3, y + S * .4 + Math.abs(_w.y) * .4, p.z + _w.z * .3, _w.x * .8, S * rr(.5, 1.2) + 2, _w.z * .8, rr(3.5, 7.5), S * rr(.35, .5) * z, S * rr(1.2, 1.9) * z, .085, .078, .07, .85, 1.1, .8, rr(.05, .35)); }
    for (let j = 0; j < 7; j++) { const a = R() * PI * 2, e = rr(.1, .55), sx = Math.cos(a) * e, sz = Math.sin(a) * e; for (let i = 0; i < n(4); i++) { const h = S * (2.2 + i * .95) * rr(.8, 1.1); P(K.SMOKE, p.x, y, p.z, sx * h, h, sz * h, rr(1.6, 2.8), S * .13 * z, S * .42 * z, .24, .185, .125, .95, 1.5, -S * .7); } }
    for (let i = 0; i < n(18); i++) { const a = i / 18 * PI * 2 + R() * .3, v = S * rr(2.2, 3.2); P(K.SMOKE, p.x + Math.cos(a) * S * .3, y + .4, p.z + Math.sin(a) * S * .3, Math.cos(a) * v, rr(.3, 1.6), Math.sin(a) * v, rr(1.8, 3.4), S * .2 * z, S * .78 * z, .40, .325, .235, .5, 2.1); }
    P(K.RING, p.x, y + .4, p.z, 0, 0, 0, .55, S * .4, S * 3.3, .8, .7, .55, .55);
    for (let i = 0; i < n(34); i++) { ball(S * rr(1.4, 4.4)); P(K.SPARK, p.x, y + S * .2, p.z, _w.x, Math.abs(_w.y) + S * .8, _w.z, rr(.7, 1.9), rr(.06, .13) + S * .004, .03, 13, 5, 1.1, 1, .7, -15, 0, .028); }
    const nd = Math.min(16, Math.round(S * .7 * k)); for (let i = 0; i < nd; i++) { ball(S * rr(.8, 2.1)); fx.debris(_p.set(p.x, y + .5, p.z), _v.set(_w.x, Math.abs(_w.y) * 1.2 + S * .7, _w.z), rr(.25, .8) * (S > 14 ? 1.5 : 1), i % 3 === 0 ? 2 : 1); }
    fx.scorch(p.x, p.z, S * rr(.85, 1.1)); if (S > 6) fx.fire(p.x + rr(-1, 1), gy + .2, p.z + rr(-1, 1), S * .32, rr(9, 18));
  };
  fx.airburst = (p, S, o = {}) => { // interceptor warhead + target break-up
    const k = lod(p), n = c => q(c * k), z = 1 / Math.sqrt(k); bump(p, S * .03); shock(p, S * 5, .42); fx.light(p, 0xffc080, S * S * 30, S * 26, .5); world.U.uFlash.value = Math.min(1.5, world.U.uFlash.value + .18);
    P(K.STAR, p.x, p.y, p.z, 0, 0, 0, .18, S * 2.6, S * 4, 13, 9, 5, 1); P(K.GLOW, p.x, p.y, p.z, 0, 0, 0, .45, S * 2.6, S * 3.6, 1.8, .8, .22, 1);
    for (let i = 0; i < n(11); i++) { ball(S * 1.6); P(K.FIRE, p.x, p.y, p.z, _w.x, _w.y, _w.z, rr(.6, 1.2), S * .28 * z, S * rr(.6, 1) * z, .10, .095, .09, .8, 3.4); }
    for (let i = 0; i < n(13); i++) { ball(S * 1.2); P(K.SMOKE, p.x + _w.x * .2, p.y + _w.y * .2, p.z + _w.z * .2, _w.x, _w.y, _w.z, rr(3, 6), S * .4 * z, S * rr(1.1, 1.7) * z, .34, .33, .32, .7, 1.9, 0, .04); }
    for (let i = 0; i < n(46); i++) { ball(S * rr(5, 11)); P(K.SPARK, p.x, p.y, p.z, _w.x, _w.y, _w.z, rr(.25, .8), rr(.07, .13), .03, 14, 8, 3, 1, 1.6, -6, 0, .02); }
    for (let i = 0; i < n(9); i++) { ball(S * rr(1.6, 3.2)); if (o.v) _w.addScaledVector(o.v, .3); for (let j = 0; j < 5; j++) P(K.FIRE, p.x, p.y, p.z, _w.x * (1 - j * .1), _w.y * (1 - j * .1), _w.z * (1 - j * .1), rr(.9, 1.6), S * .1 * z, S * .24 * z, .12, .11, .1, .7, .7, -13); }
    const c = o.debris || 0; for (let i = 0; i < c; i++) { ball(S * 1.4); if (o.v) _w.addScaledVector(o.v, rr(.25, .55)); fx.debris(_p.copy(p), _v.copy(_w), rr(.5, 1.1), 2, 12); }
  };
  fx.puff = (p, n, s, c = .6, a = .6, L = 2, v = 2) => { for (let i = 0; i < q(n); i++) { ball(v); P(K.SMOKE, p.x, p.y, p.z, _w.x, _w.y, _w.z, L * rr(.7, 1.3), s * .4, s * 1.4, c, c, c, a, 1.5); } };
  // launch signatures. d = direction the missile leaves
  // [signature, size]: the same family of motor, but a shoulder-fired missile and a P-1000 are not the same event
  const ALIAS = { thaad: ['pac3', 1.2], amraam: ['stunner', .8], p57e6: ['tamir', 1.05], brahmos: ['ramjet', 1], arrow3: ['pac3', 1.5], m40n6: ['m48n6', 1.2], sm6: ['pac3', 1.15], vulkan: ['ramjet', 1.3], m9m331: ['m48n6', .55], m9m96: ['m48n6', .8], stinger: ['tamir', .45], kalibr: ['tomahawk', 1.05], oniks: ['ramjet', 1.05], qassam: ['grad', .85], r107: ['grad', .55], igla: ['tamir', .45], noor: ['tomahawk', .7], spike: ['hellfire', 1] };
  // a heavy motor keeps pouring fire and dust over the pad until the missile has climbed away from it
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)); fx.pad = (x, gy, z, S, dt, h) => { const f = cl(1.15 - h / (34 * S), 0, 1), k = lod(_v.set(x, gy, z)) * f; if (f <= 0) return; fx.rumble = Math.max(fx.rumble || 0, .34 * S * f * cl(1.25 - fx.cam.distanceTo(_v) / (210 * S), 0, 1)); for (let i = 0, n = dt * 46 * k; i < n || R() < n - i; i++) { if (i > n) break; const a = R() * PI * 2, v = S * rr(12, 30); P(K.SMOKE, x + Math.cos(a) * 2, gy + .8, z + Math.sin(a) * 2, Math.cos(a) * v, rr(.5, 4), Math.sin(a) * v, rr(3, 6.5), 1.3 * S, S * rr(5, 8.5), .60, .55, .47, .72, 1.5, .2); } if (h < 20 * S) for (let i = 0, n = dt * 24 * k; R() < n - i; i++) { const a = R() * PI * 2, v = S * rr(5, 15); P(K.FIRE, x, gy + .8, z, Math.cos(a) * v, rr(.5, 4), Math.sin(a) * v, rr(.25, .5), 1.1 * S, 3.4 * S, .4, .36, .3, .8, 3); } if (h < 34 * S && R() < dt * 13 * f) fx.light(_v.set(x + rr(-2, 2), gy + 4, z + rr(-2, 2)), 0xff9a48, 1500 * S * f, 90 * S, .22); };
  fx.launch = (type, p, d, gy, lit) => { let G = 1; if (ALIAS[type]) [type, G] = ALIAS[type]; if (lit) type = 'ignite';
    const g2 = Math.sqrt(G), bump0 = bump, shock0 = shock, k = lod(p), n = c => q(c * k * g2), z = 1 / Math.sqrt(k) * G, jet = (c, sp, spd, L, s0, s1, col, a, dir = -1) => { sp *= g2; for (let i = 0; i < n(c); i++) { const m = rr(.35, 1) * sp; ball(spd * m); P(K.SMOKE, p.x + d.x * dir * 1, p.y + d.y * dir, p.z + d.z * dir, d.x * dir * m + _w.x, d.y * dir * m + _w.y, d.z * dir * m + _w.z, L * rr(.7, 1.3), s0 * z, s1 * z * rr(.8, 1.2), col, col * .98, col * .95, a, 1.7, .5); } };
    const ground = (c, sp, s1, L) => { sp *= g2; for (let i = 0; i < n(c); i++) { const a = R() * PI * 2, v = sp * rr(.4, 1); P(K.SMOKE, p.x - d.x * 5, gy + .8, p.z - d.z * 5, Math.cos(a) * v - d.x * sp * .3, rr(.4, 2.4), Math.sin(a) * v - d.z * sp * .3, L * rr(.7, 1.3), s1 * .25 * z, s1 * z, .56, .50, .41, .62, 1.7); } };
    const flash = (s, I) => { s *= g2; I *= G; P(K.STAR, p.x, p.y, p.z, d.x * 6, d.y * 6, d.z * 6, .13, s, s * 1.5, 14, 9, 4, 1); P(K.GLOW, p.x, p.y, p.z, d.x * 10, d.y * 10, d.z * 10, .45, s * 1.7, s * 2.4, 3, 1.3, .4, 1); fx.light(p, 0xffb060, I, s * 16, .6); };
    const bits = (c, s) => { s *= g2; for (let i = 0; i < c; i++) { ball(8); fx.debris(p, _v.set(d.x * 14 + _w.x, d.y * 14 + Math.abs(_w.y), d.z * 14 + _w.z), s, 0, 3); } };
    const sparks = (c, sp) => { for (let i = 0; i < n(c); i++) { ball(sp * .4); P(K.SPARK, p.x, p.y, p.z, -d.x * sp + _w.x, -d.y * sp + _w.y, -d.z * sp + _w.z, rr(.3, .8), .08, .03, 12, 5, 1.2, 1, 1.4, -10); } };
    if (type === 'tamir') { flash(3.4, 420); jet(15, 24, .34, 3, .5, 3.2, .86, .75); ground(13, 13, 4, 3.2); bits(1, .25); sparks(12, 20); bump0(p, .25 * G); }
    else if (type === 'stunner') { flash(4.6, 760); jet(20, 26, .3, 3.6, .7, 4.2, .9, .8); ground(20, 17, 5.2, 4); bits(1, .3); sparks(16, 24); bump0(p, .4 * G); }
    else if (type === 'pac3') { flash(5.6, 1100); jet(30, 40, .26, 3.8, .8, 5.2, .84, .85); ground(26, 21, 6, 4.4); bits(2, .3); sparks(26, 32); bump0(p, .6 * G); for (let i = 0; i < n(9); i++) { ball(5); P(K.FIRE, p.x - d.x * 7, p.y - d.y * 7, p.z - d.z * 7, -d.x * 34 + _w.x, -d.y * 34 + _w.y, -d.z * 34 + _w.z, .5, 1, 3, .3, .28, .25, .6, 3); } }
    else if (type === 'gmlrs') { flash(5.4, 1200); jet(16, 30, .5, 1.5, .5, 3, .9, .7, 1); jet(38, 74, .17, 2.8, .7, 4.4, .82, .9); ground(18, 30, 4.4, 2.6); sparks(30, 52); shock0(p, 13, .26); bump0(p, .55); for (let i = 0; i < n(16); i++) { ball(4); P(K.FIRE, p.x - d.x * 7, p.y - d.y * 7, p.z - d.z * 7, -d.x * 66 + _w.x, -d.y * 66 + _w.y, -d.z * 66 + _w.z, .3, .8, 2.4, .3, .28, .25, .6, 3.6); } }
    else if (type === 'atacms') { flash(7.5, 1700); jet(44, 44, .3, 4.4, 1, 6.6, .82, .88); ground(42, 27, 7, 5.4); sparks(32, 34); bits(3, .35); shock0(p, 20 * G, .45 * g2); bump0(p, .95 * G); for (let i = 0; i < n(22); i++) { ball(6); P(K.FIRE, p.x - d.x * 8, p.y - d.y * 8, p.z - d.z * 8, -d.x * 44 + _w.x, -d.y * 44 + _w.y, -d.z * 44 + _w.z, .6, 1.2, 4, .32, .3, .26, .7, 3); } }
    else if (type === 'grad') { flash(3, 420); jet(9, 40, .2, 2.6, .5, 3.4, .74, .7); ground(9, 18, 4.6, 3.6); sparks(9, 28); bump0(p, .22 * G); }
    else if (type === 'm48n6') { for (let i = 0; i < n(26); i++) { ball(5); P(K.MIST, p.x, p.y, p.z, _w.x, 9 + Math.abs(_w.y) * 2, _w.z, rr(1.6, 3), .7 * z, 4 * z, .92, .92, .9, .75, 1.6); } fx.light(p, 0xffd090, 160, 40, .2); bits(1, .5); ground(9, 8, 3.5, 2.4); bump0(p, .3 * G); }
    else if (type === 'ignite') { flash(6.5, 1500); jet(26, 38, .4, 3.4, .9, 5.4, .88, .85); sparks(26, 34); ground(20, 20, 5.5, 3.6); shock0(p, 16 * G, .4 * g2); bump0(p, .7 * G); }
    else if (type === 'tomahawk') { flash(6, 1200); jet(26, 20, .8, 4.6, 1, 6, .85, .8, -.2); ground(34, 22, 7, 5.4); sparks(18, 20); bump0(p, .7 * G); for (let i = 0; i < n(16); i++) { ball(7); P(K.FIRE, p.x, p.y, p.z, _w.x, 5 + Math.abs(_w.y), _w.z, rr(.5, .9), .8, 3, .4, .37, .33, .7, 2.5); } }
    else if (type === 'ramjet') { flash(7, 1700); jet(22, 14, 1, 4.2, 1, 5.6, .88, .8, 1); jet(30, 22, .8, 5, 1.2, 7, .8, .85, -.2); ground(44, 27, 8, 6); bits(4, .5); sparks(26, 26); shock0(p, 20, .45); bump0(p, .85); for (let i = 0; i < n(22); i++) { ball(8); P(K.FIRE, p.x, p.y, p.z, _w.x, 6 + Math.abs(_w.y), _w.z, rr(.6, 1.1), 1, 3.8, .4, .36, .32, .75, 2.4); } }
    else if (type === 'iskander') { p = _p.set(p.x, gy + 2.4, p.z).clone(); flash(7.5, 3000); for (let i = 0; i < n(74); i++) { const a = R() * PI * 2, v = rr(16, 44); P(K.SMOKE, p.x + Math.cos(a) * 2, gy + 1, p.z + Math.sin(a) * 2, Math.cos(a) * v, rr(1, 6), Math.sin(a) * v, rr(4.5, 9), 1.8 * z, rr(8, 13) * z, .62, .565, .48, .82, 1.45, .2, R() * .7); } for (let i = 0; i < n(40); i++) { const a = R() * PI * 2, v = rr(8, 26); P(K.FIRE, p.x, gy + 1, p.z, Math.cos(a) * v, rr(1, 6), Math.sin(a) * v, rr(.5, 1), 1.6, 6, .4, .36, .3, .8, 2.4, 0, R() * .45); } sparks(40, 26); shock0(p, 32, .7); bump0(p, 1.3); }
    else if (type === 'shahed') { flash(2.6, 240); jet(14, 18, .3, 2.6, .4, 2.8, .72, .7); ground(8, 9, 3, 2.4); sparks(10, 16); }
    else if (type === 'hellfire') { flash(1.8, 200); jet(7, 12, .3, 1.8, .3, 1.8, .85, .6); }
  };
  // ---- flares and chaff. A fixed allowance for the whole sky, so ten jets cost the same as two: everything is born in one go and flown by the GPU.
  let cmTok = 4, cmT = 0;
  fx.flares = (p, d, n, chaff, right) => {
    cmTok = Math.min(4, cmTok + (T - cmT) * 2.2); cmT = T; const dist = fx.cam.distanceTo(p); if (dist > 1500) return 0; const full = cmTok >= 1 && dist < 620, puffs = full ? dist < 260 ? 8 : 4 : 0; if (full) cmTok--; else n = Math.min(n, 4); const sp = d.w || 34;
    if (chaff) for (let i = 0; i < (full ? 4 : 2); i++) { const t = i * .22, x = p.x + d.x * sp * t, y = p.y + d.y * sp * t, z = p.z + d.z * sp * t, q = i % 2 ? 1 : -1, vx = d.x * 8 + right.x * q * 9, vz = d.z * 8 + right.z * q * 9; P(K.SMOKE, x, y, z, vx, -1, vz, 3.4, .5, 5.5, .8, .84, .9, .42, 2.2, -.6, t); if (full) for (let k = 0; k < 5; k++) P(K.STAR, x, y, z, vx + rr(-7, 7), rr(-4, 4), vz + rr(-7, 7), rr(.5, 1.5), .35, .9, 5, 5.5, 6.5, 1, 1.8, -2, t + rr(.1, .8)); }
    for (let i = 0; i < n; i++) { const t = (i >> 1) * .17, q = i % 2 ? 1 : -1, x = p.x + d.x * sp * t, y = p.y + d.y * sp * t - .4, z = p.z + d.z * sp * t, vx = d.x * sp * .72 + right.x * q * rr(15, 20), vy = d.y * sp * .6 - rr(4, 8), vz = d.z * sp * .72 + right.z * q * rr(15, 20), L = rr(2, 2.6), D = 1.15, G = -9; P(K.GLOW, x, y, z, vx, vy, vz, L, 2.4, 1.4, 9, 5.9, 3.2, 1, D, G, t); P(K.STAR, x, y, z, vx, vy, vz, L * .9, 1.6, 1.1, 14, 11, 8, 1, D, G, t); for (let k = 0; k < puffs; k++) { const s = .05 + k * (puffs > 4 ? .11 : .22), e = (1 - Math.exp(-D * s)) / D; P(K.SMOKE, x + vx * e, y + vy * e + .5 * G * s * s, z + vz * e, vx * .12, 0, vz * .12, rr(1.1, 1.7), .75, 1.9, .92, .92, .93, .32, 1.5, .3, t + s); } }
    if (full && n) fx.light(p, 0xfff0d0, 260, 90, .5); return 1; };
  fx.muzzle = (p, d) => { if (fx.cam.distanceTo(p) < 20) { P(K.STAR, p.x, p.y, p.z, d.x * 8, d.y * 8, d.z * 8, .05, .5, .8, 5, 2.6, .8, 1); return; } P(K.STAR, p.x, p.y, p.z, d.x * 8, d.y * 8, d.z * 8, .05, rr(1.2, 2), 2.2, 10, 6, 2, 1); P(K.FIRE, p.x, p.y, p.z, d.x * 24, d.y * 24, d.z * 24, .16, .25, .8, .5, .45, .4, .4, 5); if (R() < .4) P(K.SMOKE, p.x, p.y, p.z, d.x * 9 + rr(-1, 1), d.y * 9 + 1, d.z * 9 + rr(-1, 1), rr(1, 2), .3, 2.2, .62, .6, .57, .4, 2); };
  fx.tracer = (p, v, L, end = 1) => { P(K.SPARK, p.x, p.y, p.z, v.x, v.y, v.z, L, .1, .09, 22, 6.5, 2.0, 1, .02, -5, 0, .011); if (end) P(K.STAR, p.x + v.x * L, p.y + v.y * L - 2.5 * L * L, p.z + v.z * L, 0, 0, 0, .12, .7, 1.4, 9, 6, 3, 1, 1, 0, L); if (end && R() < .5) P(K.SMOKE, p.x + v.x * L, p.y + v.y * L - 2.5 * L * L, p.z + v.z * L, 0, 0, 0, 1.4, .3, 1.5, .3, .3, .3, .6, 1, 0, L); };
  fx.casing = (p, d) => fx.P(K.SPARK, p.x, p.y, p.z, d.x, d.y, d.z, .6, .05, .05, 2.4, 1.5, .5, 1, .3, -22, 0, .008);
  fx.impactSmall = (p) => { const y = Math.max(0, groundH(p.x, p.z)); _p.set(p.x, y, p.z); fx.explode(_p, 3.4); };
  fx.collapse = (b) => { const s = Math.max(b.w, b.l); for (let i = 0; i < q(22 * lod(_p.set(b.x, b.y, b.z))); i++) { const a = R() * PI * 2, v = rr(5, 15); P(K.SMOKE, b.x + Math.cos(a) * s * .4, b.y + rr(.5, b.h * .5), b.z + Math.sin(a) * s * .4, Math.cos(a) * v, rr(0, 5), Math.sin(a) * v, rr(3, 6.5), s * .25, s * rr(.7, 1.1), .50, .45, .39, .75, 1.2, .2, R() * 1.2); } };

  fx.reset = () => { for (const e of [...E]) if (e.type === 'fire') E.delete(e); sc = 0; sg.instanceCount = 0; for (let i = 0; i < NP; i++) pd[i * S + 3] = -1e4; ib.clearUpdateRanges(); ib.needsUpdate = true; for (let i = 0; i < TS * M * 2; i++) td[i * TV + 3] = -1e4; tb.clearUpdateRanges(); tb.needsUpdate = true; for (const d of D) if (d.on) { d.t = 1e9; } };
  fx.full = () => { full = 1; }; let full = 0;
  // ---- frame ----
  let lastHead = 0; fx.begin = () => { nf = 0; nb = 0; };
  fx.update = (dt, cam) => {
    T += dt; U.uT.value = T; fx.cam.copy(cam.position); U.uSunV.value.copy(world.U.uSun.value).transformDirection(cam.matrixWorldInverse); fx.shake *= Math.exp(-dt * 3.4); if (fx.rumble) { fx.shake = Math.max(fx.shake, fx.rumble); fx.rumble = Math.max(0, fx.rumble - dt * 1.6); }
    for (const e of E) runEmit(e, dt);
    for (const x of lights) { x.t += dt; const a = Math.max(0, 1 - x.t / x.L); x.l.intensity = x.I * a * a * (.85 + R() * .3); }
    for (let i = 0; i < ND; i++) { const d = D[i]; if (!d.on) continue; d.t += dt; if (d.t > d.L) { d.on = 0; if (d.tr) d.tr.end(); dm.setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; } if (d.b < 3) { d.v.y -= 20 * dt; d.v.multiplyScalar(1 - dt * .12); d.p.addScaledVector(d.v, dt); d.r.x += d.w.x * dt; d.r.y += d.w.y * dt; d.r.z += d.w.z * dt; const gy = Math.max(-.6, groundH(d.p.x, d.p.z)) + d.s * .25; if (d.p.y < gy && d.v.y < 0) { d.p.y = gy; if (gy < -.2) { d.on = 0; dm.setMatrixAt(i, _m.makeScale(0, 0, 0)); fx.puff(d.p, 3, 1.2, .9, .6, 1); continue; } d.b++; d.v.set(d.v.x * .45, -d.v.y * .3, d.v.z * .45); d.w.multiplyScalar(.4); if (d.b === 1) { if (d.onHit) d.onHit(d.p); else P(K.SMOKE, d.p.x, d.p.y, d.p.z, 0, 1.5, 0, 1.6, .5, 2.4, .42, .36, .28, .5, 1); } } if (d.tr) d.tr.add(d.p); if (d.f && d.t < d.L * .6) { d.e += dt * (d.f > 1 ? 16 : 9); while (d.e > 1) { d.e--; P(K.FIRE, d.p.x, d.p.y, d.p.z, rr(-1, 1), rr(0, 2), rr(-1, 1), rr(.3, .6), d.s * .5, d.s * 1.1, .07, .065, .06, .6, 1); } } } else if (d.t > d.L - .6) d.s *= .9; dm.setMatrixAt(i, _m.compose(d.p, _q.setFromEuler(d.r), _s.setScalar(d.s))); } dm.instanceMatrix.needsUpdate = true;
    for (let i = fx.shocks.length - 1; i >= 0; i--) { const s = fx.shocks[i]; s.t += dt; if (s.t > s.L) fx.shocks.splice(i, 1); }
    ib.clearUpdateRanges(); if (dirtyN) { if (dirtyN >= NP) ib.addUpdateRange(0, NP * S); else if (lastHead + dirtyN <= NP) ib.addUpdateRange(lastHead * S, dirtyN * S); else { ib.addUpdateRange(lastHead * S, (NP - lastHead) * S); ib.addUpdateRange(0, (lastHead + dirtyN - NP) * S); } ib.needsUpdate = true; } lastHead = head; dirtyN = 0;
    tb.clearUpdateRanges(); if (dirtyT.size) { for (const s of dirtyT) tb.addUpdateRange(s * M * 2 * TV, M * 2 * TV); tb.needsUpdate = true; dirtyT.clear(); }
    if (full) { full = 0; ib.clearUpdateRanges(); ib.needsUpdate = true; tb.clearUpdateRanges(); tb.needsUpdate = true; }
    bg.setDrawRange(0, nb * 6); bmesh.visible = nb > 0; if (nb) for (const k of ['position', 'aQ', 'aW']) bg.attributes[k].needsUpdate = true;
    fg.instanceCount = nf; if (nf) { fb.clearUpdateRanges(); fb.addUpdateRange(0, nf * 12); fb.needsUpdate = true; }
  };
  return fx;
}
