// «Sevgi va tabriklar»: jonli kinosahnalar (WebGL va canvas). Shakli Och2 bilan bir xil: { imo, bos, oxir() }.
// Hamma harakat bitta vaqtga (k, soniya) bog'langan; ekran bosilsa vaqt keyingi so'zgacha tez yuradi.
// WebGL ishlamasa, fon rasmi va oddiy yozuvdagi ism qoladi, xat baribir ochiladi.
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const HEART = 'M50 88C22 66 6 50 6 31C6 17 17 8 29 8C38 8 46 13 50 21C54 13 62 8 71 8C83 8 94 17 94 31C94 50 78 66 50 88z';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sil = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const orqa = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2; // biroz oshib qaytadi
  const dice = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const oyna = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
  const rasm = (src) => { const i = new Image(); i.src = src; return i; };
  const tayyor = (i) => i.complete && i.naturalWidth > 0;
  const yurakXY = (a) => [(16 * Math.sin(a) ** 3) / 17, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2.5) / 17];

  const GLSL = `precision highp float;
uniform vec2 R,FR;uniform float T,K;uniform vec4 B[3];uniform sampler2D I,F;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+17.;a*=.5;}return s;}
float d2(vec2 v){return dot(v,v);}
float yr(vec2 p){p.y+=.55;p.x=abs(p.x);if(p.y+p.x>1.)return sqrt(d2(p-vec2(.25,.75)))-.35355;return sqrt(min(d2(p-vec2(0,1)),d2(p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y);}
vec4 ism(vec2 uv){return texture2D(I,uv);}
`;
  // To'liq ekranli shader. Sekin telefonda o'lchamini o'zi kichraytiradi.
  function parda(cv, frag, sifat) {
    const g = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
    if (!g) throw new Error('webgl');
    const pr = dastur(g, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}', GLSL + frag);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    g.enableVertexAttribArray(0);
    g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.useProgram(pr);
    const u = (n) => g.getUniformLocation(pr, n), L = Object.fromEntries(['R', 'FR', 'T', 'K', 'B', 'I', 'F'].map((n) => [n, u(n)]));
    const tex = [0, 1].map((k) => {
      const t = g.createTexture();
      g.activeTexture(g.TEXTURE0 + k);
      g.bindTexture(g.TEXTURE_2D, t);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4));
      for (const [a, b] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, a, b);
      return t;
    });
    g.uniform1i(L.I, 0);
    g.uniform1i(L.F, 1);
    let q = sifat, W = 1, H = 1, oldin = 0, og = 0, sekin = 0, fr = [1, 1];
    const olcham = (w, h) => { W = w; H = h; cv.width = Math.round(w * q); cv.height = Math.round(h * q); };
    return {
      olcham,
      yukla(k, manba) {
        g.activeTexture(g.TEXTURE0 + k);
        g.bindTexture(g.TEXTURE_2D, tex[k]);
        g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, manba);
        if (k) fr = [manba.naturalWidth || manba.width, manba.naturalHeight || manba.height];
      },
      chiz(t, k, bosish, now) {
        const dt = now - oldin;
        oldin = now;
        if (dt < 200) { og = og * 0.9 + dt * 0.1; sekin = og > 27 ? sekin + 1 : 0; }
        if (sekin > 25 && q > 0.62) { q = Math.max(0.62, q * 0.78); sekin = 0; og = 16; olcham(W, H); }
        g.viewport(0, 0, cv.width, cv.height);
        g.uniform2f(L.R, cv.width, cv.height);
        g.uniform2f(L.FR, fr[0], fr[1]);
        g.uniform1f(L.T, t);
        g.uniform1f(L.K, k);
        g.uniform4fv(L.B, bosish);
        g.drawArrays(g.TRIANGLES, 0, 3);
      },
    };
  }
  function dastur(g, vs, fs) {
    const pr = g.createProgram();
    for (const [t, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) {
      const x = g.createShader(t);
      g.shaderSource(x, s);
      g.compileShader(x);
      if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x) || 'shader');
      g.attachShader(pr, x);
    }
    g.bindAttribLocation(pr, 0, 'a');
    g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(pr) || 'link');
    return pr;
  }

  // ---- Shaderlar. p: eni bo'yicha -0.5..0.5, markazda 0 ----
  const IPAK = `
float bal(vec2 p){vec2 q=p*1.5;q+=.4*vec2(sin(q.y*2.1+T*.3),cos(q.x*1.7-T*.22));
float h=.5*sin(q.x*3.2+q.y*2.+2.4*ns(q*1.4+T*.12))+.22*sin(q.x*7.-q.y*4.5+3.*ns(q*2.1-T*.1));
for(int i=0;i<3;i++){float d=length(p-B[i].xy),a=B[i].z;h+=B[i].w*.5*sin(26.*d-a*8.)*exp(-d*3.5-a*1.3)*smoothstep(0.,.25,a);}
return h;}
void main(){vec2 p=(gl_FragCoord.xy-.5*R)/R.x,uv=gl_FragCoord.xy/R;float e=.004,h=bal(p);
vec3 n=normalize(vec3(h-bal(p+vec2(e,0)),h-bal(p+vec2(0,e)),e*4.2));
vec3 l=normalize(vec3(-.35+.2*sin(T*.3),.6,.75)),hv=normalize(l+vec3(0,0,1));
float df=max(dot(n,l),0.),sp=pow(max(dot(n,hv),0.),26.),rim=pow(1.-n.z,2.);
vec3 c=mix(vec3(.13,.0,.02),vec3(.72,.03,.09),df*df)+vec3(1.,.42,.4)*sp*.55+vec3(.5,.05,.12)*rim*.35;
vec2 q=p+n.xy*.012;
float ip=.72+.28*sin((q.x+q.y)*R.x*.9),dg=.5+.5*dot(n,normalize(vec3(.4,.5,.6)));
vec3 olt=mix(vec3(.42,.2,.03),vec3(1.,.83,.45),clamp(dg*dg*1.25,0.,1.))*ip+vec3(1.,.9,.6)*pow(max(dot(n,hv),0.),14.)*.6;
vec2 y=(q-vec2(0,.27))/.5;float d=yr(y),bu=atan(y.x,-y.y-.1)/6.2832+.5,ch=clamp((K-1.)/3.2,0.,1.);
float iz=step(min(bu,1.-bu)*2.,ch);
float m=max(smoothstep(.02,.012,abs(d)),max(smoothstep(.011,.004,abs(d+.075)),smoothstep(.02,.012,abs(abs(d+.038)))*step(.5,fract(bu*46.))))*iz;
vec2 g=fract(y*7.)-.5;float gl=smoothstep(.2,.14,abs(length(g)-.13*(1.+.5*cos(5.*atan(g.y,g.x)))))*step(d,-.12)*smoothstep(4.2,5.6,K-length(y));
m=max(m,gl*.85);
float so=smoothstep(0.,.18,(K-7.6)*.42-uv.x);m=max(m,smoothstep(.35,.6,ism(uv+n.xy*.006).r)*so);
float sh=max(smoothstep(.35,.6,ism(uv+vec2(-.004,.004)).r)*so,0.);c*=1.-.5*sh;
c=mix(c,olt,m);
float sw=smoothstep(.05,0.,abs(uv.x-((K-9.6)*.55)+uv.y*.2-.1));c+=vec3(1.,.9,.6)*sw*m*.7;
c*=1.-.55*d2(p*vec2(1.3,.62));gl_FragColor=vec4(pow(c,vec3(.92)),1);}`;

  const BILLUR = `
float d2(vec3 v){return dot(v,v);}
float hq(vec3 p){float a=d2(p.xy)+2.25*p.z*p.z-1.;return a*a*a-p.x*p.x*p.y*p.y*p.y-.1125*p.z*p.z*p.y*p.y*p.y;}
const mat3 QM=mat3(.7317,.4702,-.4935,-.6428,.7071,-.2949,.2103,.5330,.8195);
vec3 qir(vec3 n,float s,float y){vec3 m=QM*n;return normalize((floor(m*s+.5)+m*y)*QM);}
vec3 mu(vec3 d,float L){vec3 c=mix(vec3(.03,.008,.05),vec3(.3,.07,.24),.5+.5*d.y);
c+=vec3(1.,.62,.74)*smoothstep(.78,.96,sin(d.x*4.+1.)*sin(d.y*3.+.6))*1.5;
c+=vec3(.5,.66,1.)*smoothstep(.72,.95,sin(d.x*5.-2.)*cos(d.z*4.))*1.2;c+=vec3(1.,.8,.45)*pow(max(dot(d,normalize(vec3(.5,.7,.5))),0.),22.)*2.4;
return c*(.32+.95*L);}
void main(){vec2 p=(gl_FragCoord.xy-.5*R)/R.x,uv=gl_FragCoord.xy/R;float L=smoothstep(.2,2.2,K)*(.86+.14*sin(T*3.4)),yt=smoothstep(6.8,8.6,K);
vec2 mr=vec2(0.,mix(.08,.3,yt));float ol=mix(.36,.29,yt);vec2 s=(p-mr)/ol;
vec3 c=mix(vec3(.022,.008,.04),vec3(.17,.03,.13),exp(-d2(p-mr)*4.)*(.35+.9*L));
float an=atan(s.y,s.x),rr=length(s);c+=vec3(1.,.4,.6)*L*.16*pow(ns(vec2(an*7.,T*.18))*ns(vec2(an*15.-T*.1,3.)),1.2)*exp(-rr*.45)*2.4;
for(int i=0;i<2;i++){vec2 q=p*(5.+3.*float(i))+vec2(T*.05,-T*.09*(1.+float(i))),id=floor(q);vec2 f=fract(q)-.5+.3*(vec2(h1(id),h1(id+7.))-.5);float r=.1+.16*h1(id+3.),z=h1(id+9.);
c+=mix(vec3(1.,.5,.66),vec3(1.,.8,.5),h1(id+5.))*step(.62,z)*smoothstep(r,r*.8,length(f))*(.04+.05*L)*(.6+.4*sin(T+z*40.));}
if(rr<1.35){float a=sin(T*.65)*.75,cs=cos(a),sn=sin(a);
vec3 o=vec3(s,1.1),d=vec3(0,0,-1);o.xz=mat2(cs,-sn,sn,cs)*o.xz;d.xz=mat2(cs,-sn,sn,cs)*d.xz;
o.y+=.04;float t=0.,hit=-1.,f0=hq(o);for(int i=0;i<44;i++){t+=.05;float f=hq(o+d*t);if(f<0.){hit=t;break;}}
if(hit>0.){float lo=hit-.05,hi=hit;for(int i=0;i<6;i++){float m=.5*(lo+hi);if(hq(o+d*m)<0.)hi=m;else lo=m;}
vec3 q=o+d*hi;vec2 e=vec2(.004,0);vec3 n=normalize(vec3(hq(q+e.xyy)-hq(q-e.xyy),hq(q+e.yxy)-hq(q-e.yxy),hq(q+e.yyx)-hq(q-e.yyx)));
n=normalize(mix(n,qir(n,3.6,.7),.85));
float fr=pow(1.-max(dot(n,-d),0.),3.);
vec3 r1=refract(d,n,.70),r2=refract(d,n,.67),r3=refract(d,n,.64);
vec3 k1=qir(q+r1*.8,4.4,1.2),k2=qir(q+r2*.8,4.4,1.2),k3=qir(q+r3*.8,4.4,1.2);
vec3 rf=vec3(mu(k1,L).r,mu(k2,L).g,mu(k3,L).b);
vec3 b=rf*vec3(1.9,.95,1.3)+vec3(1.,.1,.3)*L*(.42*exp(-d2(q)*1.5)+.07)+vec3(.09,.015,.05);
b=mix(b,mu(reflect(d,n),L)*1.35,.16+.7*fr);
float sp=pow(max(dot(reflect(d,n),normalize(vec3(sn*.4+.3,.75,cs*.6))),0.),60.);b+=vec3(1.,.93,.95)*sp*(.7+1.5*L);
c=b;}
c+=vec3(1.,.3,.5)*L*.2*exp(-abs(yr(s*.52))*9.)*smoothstep(1.35,.8,rr);}
vec4 i=ism(uv);float so=smoothstep(0.,.3,(K-8.)*.5-abs(uv.x-.5));
vec3 yz=mix(vec3(1.,.55,.72),vec3(1.,.97,.94),smoothstep(-.12,.12,sin(uv.x*9.+uv.y*14.-T*1.6)*.12+i.r*.03));
c+=vec3(1.,.25,.5)*i.g*so*.8;c=mix(c,yz,smoothstep(.3,.6,i.r)*so);
gl_FragColor=vec4(c,1);}`;

  const KOL = (izoh) => `
const float Z=.37;
vec3 tepa(vec2 uv,float bl){float a=R.x/(R.y*(1.-Z)),b=FR.x/FR.y;vec2 q=vec2(uv.x,(uv.y-Z)/(1.-Z));
if(a<b)q.x=(q.x-.5)*a/b+.5;else q.y=q.y*b/a;q=(q-vec2(.5,.0))*(1.-.05*smoothstep(0.,12.,K))+vec2(.5,.0);
return texture2D(F,clamp(q,.004,.996)).rgb;}
vec3 sah(vec2 uv){vec3 c=tepa(uv,0.);vec4 i=ism(uv);float n=fb(uv*vec2(6.,9.)),so=smoothstep(n-.02,n+.22,(K-${izoh.t})*.42);
c*=1.-.55*min(1.,i.g*1.5)*so;c+=${izoh.nur}*i.g*so*.9;c=mix(c,${izoh.rang},smoothstep(.3,.6,i.r)*so);return c;}
void main(){vec2 uv=gl_FragCoord.xy/R,p=(gl_FragCoord.xy-.5*R)/R.x;vec3 c;
if(uv.y>Z)c=sah(uv);else{float d=(Z-uv.y)/Z,z=1./(d+.06);vec2 w=vec2((uv.x-.5)*z*2.2,z*2.6);
float n1=ns(w*vec2(3.,5.)+vec2(T*.5,T*.7))-.5,n2=ns(w*vec2(7.,13.)-vec2(T*.6,-T*.9))-.5;vec2 of=vec2(n1*.022+n2*.012,(n1+n2)*.02)*(.25+d*1.3);
float ha=0.;for(int i=0;i<3;i++){vec2 k=p-B[i].xy;k.y*=2.6;float r=length(k),a=B[i].z,g=B[i].w*sin(46.*r-a*9.)*exp(-r*3.-a*.9)*smoothstep(a*.42+.06,a*.42-.12,r);of+=k/(r+.02)*g*.03;ha+=g;}
vec2 m=vec2(uv.x,Z+(Z-uv.y)*.98)+of;c=sah(vec2(m.x,max(m.y,Z+.001)));
c=c*mix(vec3(.93),${izoh.suv},.35+.5*d)+vec3(.9,.95,1.)*max(ha,0.)*.09;
c+=${izoh.yalt}*pow(max(n1+n2+.12,0.),3.)*6.*(1.-d)*smoothstep(.0,.16,d)*exp(-abs(uv.x-.5)*3.);
c+=vec3(.8,.85,1.)*.12*smoothstep(.02,0.,d);}
c*=1.-.35*d2(p*vec2(1.2,.7));gl_FragColor=vec4(c,1);}`;

  const NEON = `
vec3 rg(float x){return .5+.5*cos(6.2832*(x+vec3(0.,.38,.2)));}
vec3 dun(vec2 p,vec2 uv){vec3 c=vec3(.012,.006,.03)+vec3(.16,.02,.2)*exp(-d2(p)*5.);
float tz=T*.07+smoothstep(.3,7.,K)*1.5,ko=1.-.72*smoothstep(7.,8.4,K);
for(int i=0;i<9;i++){float z=fract(float(i)/9.-tz*.62),s=.1*exp((1.-z)*3.3);float d=abs(yr(p/s))*s;
vec3 k=mix(vec3(1.,.12,.45),vec3(.35,.3,1.),.5+.5*sin(float(i)*1.4));float al=smoothstep(0.,.25,1.-z)*smoothstep(0.,.18,z);
c+=k*al*(.0032*s*2.+.0016)/(d+.0026)*.62*ko*(.35+.65*smoothstep(0.,1.4,K));}
float mi=step(.25,h1(vec2(floor(T*17.),1.))),on=smoothstep(6.6,6.8,K)*mix(mi,1.,smoothstep(7.4,7.6,K));
float d=abs(yr(p/.8))*.8;c+=on*(vec3(1.,.1,.42)*(.013/(d+.008)+.1*exp(-d*7.))+vec3(1.,.8,.88)*smoothstep(.011,.004,d));
float d3=abs(yr(p/.8)+.055)*.8;c+=on*vec3(.3,.35,1.)*.0026/(d3+.003);
vec4 i=ism(uv);float m2=step(.3,h1(vec2(floor(T*21.),5.))),o2=smoothstep(8.,8.1,K)*mix(m2,1.,smoothstep(9.,9.1,K));
float ha=smoothstep(.25,.7,i.r);c=mix(c,c*.35,min(1.,i.g*1.4)*o2);c+=o2*(vec3(.1,.55,1.)*i.g*.75*(1.-ha)+vec3(.2,.75,1.)*i.b*.75*(1.-ha));c=mix(c,vec3(1.6,1.85,1.95),ha*o2);return c;}
void main(){vec2 p=(gl_FragCoord.xy-.5*R)/R.x,uv=gl_FragCoord.xy/R;float po=-.5;vec3 c;
if(p.y>po)c=dun(p-vec2(0,.06),uv);else{float d=(po-p.y);vec2 q=vec2(p.x,po+d*1.0);float n=ns(vec2(p.x*16./(d+.35),40./(d*3.+.4)))-.5,ko=fb(vec2(p.x*4./(d+.5),7./(d+.5)));q+=vec2(n*.05,(ns(p*90.)-.5)*.02)*(.4+d*2.);
c=dun(q-vec2(0,.06),vec2(q.x+.5,q.y*R.x/R.y+.5))*(.2+.65*smoothstep(.35,.62,ko))*exp(-d*1.3)+vec3(.01,.006,.02);}
vec2 r=vec2(p.x*34.+p.y*2.,p.y*3.2+T*4.6);float y=h1(floor(r));c+=vec3(.6,.5,.95)*step(.955,y)*smoothstep(.5,.0,abs(fract(r.x)-.5)*2.4)*fract(r.y)*.1;
c=c/(1.+c*.22);c*=1.-.4*d2(p*vec2(1.2,.75));gl_FragColor=vec4(c,1);}`;

  root.Jilva = ({ d, el, card }) => {
    const FONT = `'${card.font}',Georgia,serif`;
    const yul = (n) => rasm(`/img/tb-${d.theme}-${n}.webp`);

    // Ismni 1–3 satrga eng katta qilib joylash
    const satr = (w, h) => {
      const x = oyna(1, 1).getContext('2d'), so = d.groom.trim().split(/\s+/);
      x.font = `100px ${FONT}`;
      let best;
      for (let n = 1; n <= Math.min(3, so.length); n++) {
        const L = Array.from({ length: n }, () => []), har = so.join(' ').length / n;
        let k = 0;
        for (const s of so) { if (k < n - 1 && L[k].length && L[k].join(' ').length + s.length / 2 > har) k++; L[k].push(s); }
        const T = L.map((a) => a.join(' ')).filter(Boolean), f = Math.min((w / Math.max(...T.map((s) => x.measureText(s).width))) * 100, h / (T.length * 1.2));
        if (!best || f > best.f * 1.12) best = { f, T };
      }
      return best;
    };

    /* o: { imo, s: uzunligi, soz: [[vaqt, matn, kichik]], ism: ism chiqadigan vaqt, y: ismning o'rni (0 tepa..1 past), en: ism eni,
       gl: [shader, sifat, fon rasmi], glIsm: ism shaderda, chiz(k, t, m), olcham(m) } */
    function kino(b, o) {
      const m = { W: 0, H: 0, S: 0, r: dice(91), sur: 0, bos: [], el, b };
      const cv = el('canvas', 'jv'), g = o.chiz && el('canvas', 'jv'), cap = el('p', 'zr-soz'), nom = el('h2', 'jv-ism');
      let P = null, k = 0, maqsad = 0, bosh = 0, oldin = performance.now(), ovoz = -1, tamom, ketdi = false, xat = 0;
      if (o.gl) {
        try { P = parda(cv, o.gl[0], o.gl[1]); b.append(cv); } catch (e) { console.warn(e); cv.remove(); }
        cv.addEventListener('webglcontextlost', () => { cv.remove(); if (P && o.glIsm) dom = true; P = null; });
      }
      if (g) { b.append(g); m.g = g.getContext('2d'); }
      if (o.tayyorla) o.tayyorla(m);
      cap.setAttribute('aria-live', 'polite');
      b.append(nom, cap);
      let dom = !(o.glIsm && P);
      const kutish = new Promise((res) => (tamom = res));

      function ismYoz() {
        const f = satr(m.W * (o.en || 0.84), m.H * (o.bo || 0.22));
        nom.style.cssText = `top:${(o.y || 0.5) * 100}%;font-size:${Math.min(f.f, 130)}px`;
        nom.replaceChildren(...f.T.map((s, a) => {
          const q = el('span', 'jq');
          let n = a * 5;
          q.append(...[...s].map((h) => Object.assign(el('i', '', `transition-delay:${(n++ * 0.07).toFixed(2)}s`), { textContent: h === ' ' ? '\u00a0' : h })));
          return q;
        }));
        nom.setAttribute('aria-label', d.groom);
        if (!P || !o.glIsm) return;
        // R: harflar, G: atrofidagi nur, B: chetki chiziq
        const q = Math.min(2, 1500 / m.H), c = oyna(m.W * q, m.H * q), x = c.getContext('2d'), F = f.f * q;
        x.fillStyle = '#000';
        x.fillRect(0, 0, c.width, c.height);
        x.globalCompositeOperation = 'lighter';
        x.font = `${F}px ${FONT}`;
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.lineJoin = 'round';
        const yoz = (ish, dx = 0) => f.T.forEach((s, a) => x[ish](s, c.width / 2 + dx, c.height * o.y + (a - (f.T.length - 1) / 2) * F * 1.2));
        x.shadowOffsetX = c.width * 2;
        for (const [bl, al] of [[0.5, 0.6], [0.16, 0.6]]) { x.shadowColor = `rgba(0,255,0,${al})`; x.shadowBlur = F * bl; x.fillStyle = '#0f0'; yoz('fillText', -c.width * 2); }
        x.shadowColor = 'transparent';
        x.strokeStyle = '#00f';
        x.lineWidth = F * 0.09;
        yoz('strokeText');
        x.fillStyle = '#f00';
        x.strokeStyle = '#f00';
        x.lineWidth = F * 0.018;
        yoz('fillText');
        yoz('strokeText');
        P.yukla(0, c);
      }
      function olcham() {
        m.W = innerWidth;
        m.H = innerHeight;
        m.S = Math.min(m.W, m.H * 0.56);
        m.D = Math.min(devicePixelRatio || 1, 2);
        if (g) { g.width = m.W * m.D; g.height = m.H * m.D; }
        if (P) P.olcham(m.W, m.H);
        ismYoz();
        if (o.olcham) o.olcham(m);
      }
      const uB = new Float32Array(12);
      function kadr(now) {
        if (document.body.classList.contains('xatda')) { xat = xat || now; if (now - xat > 1500) return; }
        requestAnimationFrame(kadr);
        const dt = Math.min(0.1, (now - oldin) / 1000), t = now / 1000;
        oldin = now;
        if (bosh) k = k < maqsad ? Math.min(maqsad, k + dt * 7) : k + dt;
        const e = o.soz.findLastIndex ? o.soz.findLastIndex((s) => s[0] <= k) : o.soz.reduce((a, s, i) => (s[0] <= k ? i : a), -1);
        if (bosh && e !== ovoz) {
          ovoz = e;
          cap.classList.remove('on');
          if (e >= 0 && o.soz[e][1]) setTimeout(() => {
            if (ovoz !== e) return;
            cap.replaceChildren(o.soz[e][1], ...(o.soz[e][2] ? [Object.assign(el('small'), { textContent: o.soz[e][2] })] : []));
            cap.classList.add('on');
          }, 280);
        }
        if (dom && k > o.ism) nom.classList.add('on');
        m.bos = m.bos.filter((x) => t - x.t < 5);
        uB.fill(0);
        m.bos.slice(-3).forEach((x, i) => uB.set([x.x / m.W - 0.5, (0.5 - x.y / m.H) * (m.H / m.W), t - x.t, 1], i * 4));
        if (P) P.chiz(t % 1000, k, uB, now);
        if (g) {
          m.g.setTransform(m.D, 0, 0, m.D, 0, 0);
          m.g.globalAlpha = 1;
          m.g.globalCompositeOperation = 'source-over';
          m.g.clearRect(0, 0, m.W, m.H);
          o.chiz(k, t, m, dt);
        }
        if (k > o.s && !ketdi) { ketdi = true; cap.classList.remove('on'); tamom(); }
      }
      olcham();
      requestAnimationFrame(kadr);
      if (P && o.gl[2]) { const i = o.gl[2]; const q = () => { if (P) P.yukla(1, i); }; if (tayyor(i)) q(); else i.onload = q; }
      (async () => {
        const css = document.querySelector('link[rel=stylesheet][href*="fonts.googleapis"]');
        if (css && !css.sheet) await new Promise((res) => { css.onload = css.onerror = res; });
        await document.fonts.load(`40px '${card.font}'`, d.groom);
        ismYoz();
      })().catch(() => {});
      let kut, surX = null;
      addEventListener('resize', () => { clearTimeout(kut); kut = setTimeout(() => { if (!document.body.classList.contains('xatda') && (innerWidth !== m.W || Math.abs(innerHeight - m.H) > 120)) olcham(); }, 200); });
      const sah = b.parentNode;
      sah.addEventListener('pointerdown', (e) => { m.bos.push({ x: e.clientX, y: e.clientY, t: performance.now() / 1000 }); surX = e.clientX; });
      sah.addEventListener('pointermove', (e) => { if (surX !== null && (e.buttons || e.pointerType === 'touch')) { m.sur += (e.clientX - surX) / m.W; surX = e.clientX; } });
      addEventListener('pointerup', () => { surX = null; });
      b.addEventListener('click', () => {
        if (!bosh || performance.now() - bosh < 900 || k < maqsad) return;
        const q = o.soz.find((s) => s[0] > k + 0.4);
        maqsad = q ? q[0] + 0.1 : o.s + 0.1;
      });
      return { imo: o.imo, bos: () => { bosh = performance.now(); if (!m.bos.length) m.bos.push({ x: m.W / 2, y: m.H * 0.7, t: bosh / 1000 }); return true; }, oxir: () => kutish };
    }

    // ---- Uchib yuruvchi gulbarglar (2D, uch o'lchamli aylanish) ----
    const barglar = (n, ranglar, seed = 7) => {
      const r = dice(seed), L = Array.from({ length: n }, () => ({ x: r(), y: r(), z: 0.5 + r() * 0.8, a: r() * TAU, v: 0.6 + r(), c: ranglar[Math.floor(r() * ranglar.length)] }));
      return (g, m, t, kuch = 1) => {
        for (const p of L) {
          const y = ((p.y + t * 0.045 * p.v * kuch) % 1.1) - 0.05, x = ((p.x + Math.sin(t * 0.5 * p.v + p.a) * 0.06 + t * 0.012) % 1.1) - 0.05, s = 9 * p.z, q = t * 1.3 * p.v + p.a;
          g.save();
          g.translate(x * m.W, y * m.H);
          g.rotate(q * 0.5);
          g.scale(1, 0.25 + 0.75 * Math.abs(Math.sin(q)));
          const k = g.createLinearGradient(0, -s, 0, s);
          k.addColorStop(0, p.c[0]);
          k.addColorStop(1, p.c[1]);
          g.fillStyle = k;
          g.globalAlpha = 0.9;
          g.beginPath();
          g.moveTo(0, s);
          g.bezierCurveTo(-s * 1.1, s * 0.3, -s * 0.8, -s, -s * 0.12, -s * 0.72);
          g.bezierCurveTo(s * 0.1, -s, s * 1.1, -s * 0.7, 0, s);
          g.fill();
          g.restore();
        }
      };
    };
    const nurRasm = (r, q, b) => {
      const c = oyna(128, 128), g = c.getContext('2d'), k = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      k.addColorStop(0, `rgba(${r},${q},${b},1)`);
      k.addColorStop(0.25, `rgba(${r},${q},${b},.42)`);
      k.addColorStop(0.6, `rgba(${r},${q},${b},.1)`);
      k.addColorStop(1, `rgba(${r},${q},${b},0)`);
      g.fillStyle = k;
      g.fillRect(0, 0, 128, 128);
      return c;
    };
    const nur = (g, c, x, y, s, a) => { g.globalAlpha = clamp(a); g.drawImage(c, x - s / 2, y - s / 2, s, s); };
    // Rasmni to'rtburchakka to'ldirib (cover) chizish
    const qopla = (g, i, x, y, w, h) => {
      const iw = i.naturalWidth || i.width, ih = i.naturalHeight || i.height, k = Math.max(w / iw, h / ih);
      g.drawImage(i, (iw - w / k) / 2, (ih - h / k) / 2, w / k, h / k, x, y, w, h);
    };

    return {
    ipak(b) {
      return kino(b, { imo: 'Ipakni siypalang 🧵', s: 13.4, ism: 7.6, glIsm: true, y: 0.62, bo: 0.2, gl: [IPAK, 1], soz: [[0.4, 'Oltin ipni qo\'lga oldim…'], [4.6, 'yuragimga bitta naqsh soldim'], [8.4, 'unda sening isming bor']] });
    },
    billuryurak(b) {
      return kino(b, { imo: 'Billurni yoriting 💎', s: 13, ism: 8, glIsm: true, y: 0.64, bo: 0.18, gl: [BILLUR, 1.15], soz: [[0.6, 'Yuragim shaffof edi…'], [3.6, 'sen kelding va u yorishdi', 'har qirrasida sen borsan'], [8.2, 'uni senga beraman']] });
    },
    sakurakol(b) {
      const br = barglar(34, [['#ffd9e6', '#f59ab8'], ['#ffeef4', '#f7b6cb'], ['#ffc4d8', '#e87fa3']]);
      return kino(b, { imo: "Ko'lga tegin 🌸", s: 13, ism: 7.4, glIsm: true, y: 0.42, bo: 0.17, soz: [[0.5, "Oy ko'lga tushdi…"], [3.8, 'gulbarglar suvga qo\'ndi'], [7.4, 'suv esa sening ismingni aytdi']],
        gl: [KOL({ t: '7.2', nur: 'vec3(1.,.5,.72)', rang: 'vec3(1.,.96,.97)', suv: 'vec3(.5,.42,.72)', yalt: 'vec3(1.,.86,.9)' }), 1.25, yul(1)], chiz: (k, t, m) => br(m.g, m, t, 1 + sil(0, 1.5, k)) });
    },
    fonar(b) {
      const im = yul(2), r = dice(33), L = Array.from({ length: 95 }, (_, i) => ({ x: r() * 2.6 - 1.3, z: 0.75 + r() ** 0.8 * 6, t: 1 + r() * 6.5, v: 0.75 + r() * 0.5, a: r() * TAU, i })).sort((p, q) => q.z - p.z);
      const G = nurRasm(255, 150, 60);
      return kino(b, { imo: 'Fonarni uchiring 🏮', s: 14, ism: 8.4, glIsm: true, y: 0.3, bo: 0.17, soz: [[0.5, 'Bitta tilak tiladim…'], [3.8, 'osmon minglab fonarga to\'ldi'], [8.4, 'hammasida bitta ism']],
        gl: [KOL({ t: '8.2', nur: 'vec3(1.,.5,.12)', rang: 'vec3(1.,.93,.76)', suv: 'vec3(.42,.45,.75)', yalt: 'vec3(1.,.7,.35)' }), 1.25, yul(1)],
        chiz(k, t, m) {
          if (!tayyor(im)) return;
          const g = m.g, Z = m.H * 0.63, nis = im.naturalWidth / im.naturalHeight;
          const bitta = (x, y, h, a, bur) => {
            for (const aks of [0, 1]) {
              const Y = aks ? 2 * Z - y : y;
              if (aks ? Y < Z : Y > Z + h * 0.4 && !bitta.old) continue;
              if (Y < -h || Y > m.H + h) continue;
              g.save();
              g.globalCompositeOperation = 'lighter';
              nur(g, G, x, Y, h * 2.6, a * (aks ? 0.22 : 0.5) * (0.85 + 0.15 * Math.sin(t * 7 + x)));
              g.globalCompositeOperation = 'source-over';
              g.globalAlpha = a * (aks ? 0.28 : 1);
              g.translate(x + (aks ? Math.sin(t * 3 + Y * 0.05) * 3 : 0), Y);
              g.rotate(aks ? -bur : bur);
              if (aks) g.scale(1, -1);
              g.drawImage(im, (-h * nis) / 2, -h / 2, h * nis, h);
              g.restore();
            }
          };
          bitta.old = false;
          for (const p of L) {
            const u = k - p.t;
            if (u < 0) continue;
            const s = 1 / p.z, h = m.S * 0.34 * s, y = Z - m.H * 0.02 * s - u * m.H * 0.085 * p.v * (0.45 + 0.9 * s), xira = 1 - 0.55 * sil(8, 9.5, k) * (y > m.H * 0.16 && y < m.H * 0.44 ? 1 : 0);
            bitta(m.W * (0.5 + p.x * (0.35 + s * 0.35)) + Math.sin(t * 0.5 + p.a) * 12 * s, y, h, sil(0, 0.8, u) * clamp(0.35 + s * 0.8) * xira, Math.sin(t * 0.8 + p.a) * 0.06);
          }
          bitta.old = true;
          const q = sil(0, 5, k), h = m.S * lerp(0.62, 0.1, q);
          bitta(m.W * (0.5 + 0.12 * Math.sin(q * 3)) + Math.sin(t) * 5, lerp(m.H * 0.56, m.H * 0.1, q ** 1.4) + Math.sin(t * 1.3) * 6, h, 1 - sil(6, 8, k), Math.sin(t * 0.9) * 0.05);
        } });
    },
    neonyurak(b) {
      return kino(b, { imo: 'Neonni yoqing 💗', s: 13, ism: 8, glIsm: true, y: 0.475, en: 0.62, bo: 0.16, gl: [NEON, 1.1], soz: [[0.5, 'Shahar uxlayapti…'], [3.6, 'yuragim esa yonib turibdi'], [8, 'sen uchun']] });
    },
    galaktika(b) {
      const r = dice(57), N = 21000, SOZ = ['Seni sevaman', d.groom, '❤', 'Sen mening olamimsan', d.groom, 'Doim birga', '✨', 'Yagonam', d.groom, '💫', 'Baxtim', 'Yuragim'];
      const RAS = d.photo ? [rasm(d.photo)] : [1, 2, 3, 4].map(yul);
      const NARSA = Array.from({ length: 46 }, (_, i) => ({ R: 0.55 + (i / 46) * 1.75, a: i * 2.4, y: (r() - 0.5) * 0.75, f: i % 3 === 0, s: SOZ[i % SOZ.length], c: ['#ffd3e6', '#ffe9b8', '#cfe0ff', '#fff'][i % 4], i }));
      let G, gl, L, cv;
      const kamera = (k, t, sur) => {
        const kir = sil(0.3, 4, k), chiq = sil(7.6, 9.6, k);
        const u = (t * 0.1 + k * 0.09 + sur * 3) % TAU;
        return { u: lerp(u > Math.PI ? u - TAU : u < -Math.PI ? u + TAU : u, Math.sin(t * 0.8) * 0.45, chiq), e: lerp(lerp(0.62, 0.16, kir), 0.1, chiq), m: lerp(lerp(3.6, 2.15, kir), 3.1, chiq), y: lerp(0, -0.12, chiq), chiq };
      };
      return kino(b, { imo: 'Olamimga kiring 🌌', s: 14, ism: 9, y: 0.76, bo: 0.14, soz: [[0.5, 'Butun bir olam bor…'], [4, 'har yulduzida bitta xotira', 'barmoq bilan aylantirib ko\'ring'], [8.4, "o'rtasida esa sen"], [9.6, '']],
        tayyorla() {
          try {
            cv = el('canvas', 'jv');
            gl = cv.getContext('webgl', { alpha: false, antialias: false });
            const pr = dastur(gl, `attribute vec4 a;attribute vec3 h;uniform vec4 C;uniform vec2 V;uniform float T,M,D;varying vec4 c;
void main(){float r=.05+pow(a.x,.95)*2.1,j=a.w-.5;float an=floor(a.y*4.)*1.5708+r*2.1+j*(.55+.5*fract(a.z*7.))-T*.22/(.35+r);
vec3 p=vec3(cos(an)*r,(fract(a.z*13.)-.5)*(.5*exp(-r*2.2)+.05),sin(an)*r);if(a.y>.93)p=normalize(vec3(a.x,a.z,a.w)-.5)*(2.+3.*fract(a.y*91.));
float ku=fract(a.z*31.);vec3 q=h*(1.+.05*pow(max(sin(T*2.6),0.),6.));float m=a.y>.86?0.:smoothstep(ku*.5,ku*.5+.5,M);p=mix(p,q,m);
float cu=cos(C.x),su=sin(C.x),ce=cos(C.y),se=sin(C.y);p.xz=mat2(cu,su,-su,cu)*p.xz;p.yz=mat2(ce,se,-se,ce)*p.yz;p.y+=C.w;float z=C.z-p.z;
gl_Position=vec4(p.xy*V,0,1)*vec4(1,1,1,z);if(z<.08)gl_Position=vec4(9);
float s=.6+1.8*pow(fract(a.z*57.),6.);gl_PointSize=D*clamp(s*(9.+4.*m)/z,2.,22.);
vec3 k=mix(vec3(1.,.82,.62),mix(vec3(1.,.42,.72),vec3(.42,.52,1.),smoothstep(.5,1.7,r)),smoothstep(.05,.6,r));if(a.y>.93)k=vec3(.8,.86,1.);
k=mix(k,mix(vec3(1.,.28,.5),vec3(1.,.8,.7),pow(ku,3.))*1.7,m);c=vec4(k,(.55+.45*sin(T*2.+a.z*90.))*clamp(1.9-z*.22,.4,1.25)*(z<.5?z*2.:1.));}`,
            'precision mediump float;varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,d);gl_FragColor=vec4(c.rgb*c.a*(a*a*.8+smoothstep(.35,.0,d)*.6),1);}');
            const A = new Float32Array(N * 7);
            for (let i = 0; i < N; i++) {
              let q, f; // yurak ichida bir tekis
              do { q = [r() * 2.4 - 1.2, r() * 2.4 - 1.1]; f = q[0] ** 2 + q[1] ** 2 - 1; f = f ** 3 - q[0] ** 2 * q[1] ** 3; } while (f > 0);
              const z = Math.sqrt(Math.min(1, -f)) * 0.42 * (r() < 0.5 ? -1 : 1);
              A.set([r(), r(), r(), r(), q[0] * 0.8, q[1] * 0.8 + 0.05, z * (0.6 + r() * 0.4)], i * 7);
            }
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ARRAY_BUFFER, A, gl.STATIC_DRAW);
            const hi = gl.getAttribLocation(pr, 'h');
            gl.enableVertexAttribArray(0);
            gl.enableVertexAttribArray(hi);
            gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0);
            gl.vertexAttribPointer(hi, 3, gl.FLOAT, false, 28, 16);
            gl.useProgram(pr);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE);
            L = Object.fromEntries(['C', 'V', 'T', 'M', 'D'].map((n) => [n, gl.getUniformLocation(pr, n)]));
            b.prepend(cv);
          } catch (e) { console.warn(e); gl = null; }
          G = nurRasm(255, 110, 190);
        },
        olcham(m) { if (gl) { cv.width = m.W * m.D; cv.height = m.H * m.D; } },
        chiz(k, t, m) {
          const C = kamera(k, t, m.sur), g = m.g, fok = 1.55 * m.S, X0 = m.W / 2, Y0 = m.H * 0.46;
          if (gl) {
            gl.viewport(0, (m.H * 0.5 - Y0) * m.D, cv.width, cv.height);
            gl.clearColor(0.016, 0.01, 0.05, 1);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.uniform4f(L.C, C.u, C.e, C.m, C.y * -1);
            gl.uniform2f(L.V, (2 * fok) / m.W, (2 * fok) / m.H);
            gl.uniform1f(L.T, t % 1000);
            gl.uniform1f(L.M, C.chiq);
            gl.uniform1f(L.D, m.D * (m.S / 390));
            gl.drawArrays(gl.POINTS, 0, N);
          }
          g.globalCompositeOperation = 'lighter';
          nur(g, G, X0, Y0, m.S * lerp(0.75, 1.5, sil(0, 4, k)), 0.5 * (1 - C.chiq * 0.7));
          g.globalCompositeOperation = 'source-over';
          const cu = Math.cos(C.u), su = Math.sin(C.u), ce = Math.cos(C.e), se = Math.sin(C.e);
          NARSA.map((p) => {
            const a = p.a + (t * 0.12) / (0.4 + p.R * 0.6), x = Math.cos(a) * p.R, z = Math.sin(a) * p.R, x1 = cu * x - su * z, z1 = su * x + cu * z, y1 = ce * p.y - se * z1, z2 = se * p.y + ce * z1;
            return { p, x: x1, y: y1 - C.y, z: C.m - z2 };
          }).filter((q) => q.z > 0.35).sort((q, w) => w.z - q.z).forEach(({ p, x, y, z }) => {
            const s = fok / z, X = X0 + x * s, Y = Y0 - y * s, al = sil(0.35, 0.8, z) * clamp(1.75 - z * 0.33, 0.12, 1) * sil(0, 1.6, k + 0.35) * (1 - C.chiq * (Math.abs(X - X0) < m.S * 0.5 ? 1 : 0.55));
            if (X < -200 || X > m.W + 200 || al < 0.02) return;
            g.globalAlpha = al;
            if (p.f) {
              const i = RAS[(p.i / 3) % RAS.length | 0], w = 0.3 * s, h = w * 1.22, rr = w * 0.09;
              if (!tayyor(i)) return;
              g.save();
              g.beginPath();
              g.moveTo(X - w / 2 + rr, Y - h / 2);
              for (const [ax, ay, bx, by] of [[1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1]]) g.arcTo(X + (ax * w) / 2, Y + (ay * h) / 2, X + (bx * w) / 2, Y + (by * h) / 2, rr);
              g.closePath();
              g.shadowColor = '#ff8fc0';
              g.shadowBlur = 14 * m.D;
              g.fillStyle = '#fff';
              g.fill();
              g.shadowBlur = 0;
              g.clip();
              qopla(g, i, X - w / 2, Y - h / 2, w, h);
              g.restore();
              g.strokeStyle = 'rgba(255,255,255,.85)';
              g.lineWidth = Math.max(1, w * 0.025);
              g.stroke();
            } else {
              g.font = `${0.1 * s}px ${FONT}`;
              g.textAlign = 'center';
              g.fillStyle = p.c;
              g.shadowColor = '#ff6fb0';
              g.shadowBlur = 8 * m.D;
              g.fillText(p.s, X, Y);
              g.shadowBlur = 0;
            }
          });
        } });
    },
    atirgul3d(b) {
      let gl, cv, L, n1, n2;
      const br = barglar(16, [['#d11a3a', '#6b0618'], ['#f0506a', '#9b1230']], 19);
      return kino(b, { imo: 'Guncha, ochil 🌹', s: 13.4, ism: 8, y: 0.73, bo: 0.15, soz: [[0.5, 'Men senga gul uzmadim…'], [4, 'uni sen uchun ochdim', 'barmoq bilan aylantirib ko\'ring'], [8.2, ''], [8.8, "so'lmaydigan atirgul"]],
        tayyorla() {
          try {
            cv = el('canvas', 'jv');
            gl = cv.getContext('webgl', { antialias: true, alpha: true });
            const pr = dastur(gl, `attribute vec4 a;attribute vec3 h;uniform vec4 C;uniform vec2 V;uniform float O,T;varying vec3 n,q;varying vec3 e;
vec3 gul(float x,float th){float f=1.5708*exp(-th/25.1327),u=clamp((th+6.28)/81.7,0.,1.);float o=smoothstep(u*.35,u*.35+.65,O);
f*=mix(.24+.1*u,1.,o);float md=mod(3.6*th,6.28318)/3.14159,k=1.25*(1.-md)*(1.-md)-.25,X=1.-.5*k*k;
float y=1.95653*x*x*(1.27689*x-1.)*(1.27689*x-1.)*sin(f);float r=X*(x*sin(f)+y*cos(f));return vec3(r*sin(th),X*(x*cos(f)-y*sin(f)),r*cos(th));}
void main(){vec3 p,m;if(a.w<.5){p=gul(a.x,a.y);vec3 A=gul(a.x+.01,a.y)-gul(a.x-.01,a.y),B=gul(a.x,a.y+.012)-gul(a.x,a.y-.012);m=cross(A,B);m=length(m)<1e-9?vec3(0,1,0):normalize(m);e=vec3(a.x,(a.y+6.28)/81.7,0.);}
else{p=a.xyz;p.x+=.03*sin(T*.9)*p.y*p.y*.2;m=h;e=vec3(0.,0.,a.w);}
float cu=cos(C.x),su=sin(C.x),ce=cos(C.y),se=sin(C.y);mat3 Y=mat3(cu,0,su,0,1,0,-su,0,cu),X=mat3(1,0,0,0,ce,se,0,-se,ce);
p.y-=.32;p=X*(Y*p);n=X*(Y*m);p.y+=C.w;float z=C.z-p.z;q=vec3(p.xy,-z);gl_Position=vec4(p.xy*V,(z-3.)*.3*z*.5,z);}`,
            `precision highp float;uniform float T;varying vec3 n,q;varying vec3 e;float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec3 v=normalize(-q),m=normalize(n);if(dot(m,v)<0.)m=-m;vec3 l=normalize(vec3(-.45,.8,.55)),l2=normalize(vec3(.8,.25,-.35));
float d=max(dot(m,l),0.),w=max((dot(m,l)+.45)/1.45,0.),f=pow(1.-max(dot(m,v),0.),2.6);vec3 c;
if(e.z<.5){float ao=mix(.26,1.,smoothstep(.12,.9,e.x))*mix(1.,.86,smoothstep(.35,1.,e.y)*(1.-e.x*.6));
vec3 k=mix(vec3(.26,.0,.03),vec3(.68,.012,.07),smoothstep(.15,.95,e.x));k=mix(k,vec3(.95,.16,.24),smoothstep(.9,1.,e.x)*.5);
float tom=(sin(e.y*1500.+sin(e.x*9.)*2.)*.5+.5)*.05*e.x*(1.-e.x)*4.-.03;c=k*(w*w*1.25+.09+tom)*ao+vec3(1.,.25,.32)*f*.42*ao+vec3(1.,.55,.4)*pow(max(dot(m,l2),0.),3.)*.35*ao;
c+=vec3(1.,.75,.75)*pow(max(dot(m,normalize(l+v)),0.),14.)*.07*ao;
vec2 g=vec2(e.x*16.,e.y*300.),i=floor(g),r=fract(g)-.5;float s=h1(i),t=smoothstep(.2,.12,length(r*vec2(1.,.8)))*step(.965,s)*step(.5,e.x);c+=t*(vec3(.45,.3,.32)*w+vec3(1.)*smoothstep(.09,.03,length(r-vec2(-.05,.05))));}
else{vec3 k=e.z>1.5?vec3(.1,.3,.1):vec3(.12,.27,.09);c=k*(w*1.3+.1)+vec3(.4,.6,.3)*f*.22+vec3(.6,.75,.5)*pow(max(dot(m,normalize(l+v)),0.),18.)*.14;}
gl_FragColor=vec4(pow(c,vec3(.85)),1);}`);
            // Gul to'ri, keyin poya va ikki barg
            const A = [], I = [], U = 26, V = 960;
            for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) A.push(i / (U - 1), -TAU + (j / (V - 1)) * TAU * 13, 0, 0, 0, 0, 0);
            const tor = (bos, u, v) => { for (let j = 0; j < v - 1; j++) for (let i = 0; i < u - 1; i++) { const q = bos + j * u + i; I.push(q, q + 1, q + u, q + 1, q + u + 1, q + u); } };
            tor(0, U, V);
            let s = U * V;
            for (let j = 0; j < 30; j++) for (let i = 0; i < 10; i++) { const a = (i / 9) * TAU, y = 0.03 - (j / 29) * 2.6, R = 0.035 + 0.09 * Math.exp(-j * 0.9); A.push(Math.cos(a) * R + 0.06 * Math.sin(y * 1.6), y, Math.sin(a) * R, 1, Math.cos(a), 0, Math.sin(a)); }
            tor(s, 10, 30);
            s += 300;
            for (const [y0, a0, uz] of [[-0.62, 0.5, 0.8], [-0.95, 3.5, 0.9]]) {
              for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) {
                const u = j / 15, w = (i / 8 - 0.5) * 2, en = 0.25 * Math.sin(Math.PI * u ** 0.8) * w * (1 + 0.05 * Math.cos(j * 5)), R = 0.05 + u * uz, y = y0 + 0.45 * u - 0.55 * u * u - 0.09 * Math.abs(w) ** 0.5 * 0 + 0.12 * w * w * Math.sin(Math.PI * u);
                const nx = -w * 0.55;
                A.push(Math.cos(a0) * R - Math.sin(a0) * en, y, Math.sin(a0) * R + Math.cos(a0) * en, 2, -Math.sin(a0) * nx - Math.cos(a0) * (0.45 - 1.1 * u), 1, Math.cos(a0) * nx - Math.sin(a0) * (0.45 - 1.1 * u));
              }
              tor(s, 9, 16);
              s += 144;
            }
            n1 = I.length;
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(A), gl.STATIC_DRAW);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
            const hi = gl.getAttribLocation(pr, 'h');
            gl.enableVertexAttribArray(0);
            gl.enableVertexAttribArray(hi);
            gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0);
            gl.vertexAttribPointer(hi, 3, gl.FLOAT, false, 28, 16);
            gl.useProgram(pr);
            gl.enable(gl.DEPTH_TEST);
            L = Object.fromEntries(['C', 'V', 'T', 'O'].map((n) => [n, gl.getUniformLocation(pr, n)]));
            b.prepend(cv);
          } catch (e) { console.warn(e); gl = null; }
          n2 = nurRasm(255, 170, 110);
        },
        olcham(m) { if (gl) { cv.width = m.W * m.D; cv.height = m.H * m.D; } },
        chiz(k, t, m) {
          const g = m.g, ish = sil(7.4, 9, k);
          if (gl) {
            const f = 1.62 * m.S;
            gl.viewport(0, 0, cv.width, cv.height);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            gl.uniform4f(L.C, t * 0.28 + k * 0.12 + m.sur * 4, lerp(0.5, 0.86, sil(0.5, 5.5, k)), lerp(4, 3.75, sil(0, 5, k)), lerp(0.14, 0.42, ish));
            gl.uniform2f(L.V, (2 * f) / m.W, (2 * f) / m.H);
            gl.uniform1f(L.T, t % 1000);
            gl.uniform1f(L.O, clamp(0.06 + 0.02 * Math.sin(t) + 0.94 * sil(0.5, 7.2, k)));
            gl.drawElements(gl.TRIANGLES, n1, gl.UNSIGNED_SHORT, 0);
          }
          g.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 34; i++) { const u = (i * 0.618 + t * 0.03 * (1 + (i % 3))) % 1; nur(g, n2, m.W * ((i * 0.377) % 1) + Math.sin(t * 0.7 + i) * 14, m.H * (1 - u), 6 + (i % 5) * 4, 0.55 * Math.sin(Math.PI * u) * (0.6 + 0.4 * Math.sin(t * 3 + i))); }
          g.globalCompositeOperation = 'source-over';
          g.save();
          br(g, m, t, 1);
          g.restore();
        } });
    },
    nurgul(b) {
      const r = dice(23), RG = [[255, 110, 190], [120, 190, 255], [255, 190, 110], [190, 130, 255], [120, 255, 220], [255, 130, 130]];
      const G = RG.map((c) => nurRasm(...c)), Y = nurRasm(255, 236, 150);
      const X = [0.5, 0.24, 0.77, 0.38, 0.64, 0.1, 0.91, 0.17, 0.84, 0.31, 0.7, 0.45, 0.56, 0.04, 0.97];
      const L = X.map((x, i) => ({ x, h: [0.44, 0.36, 0.38, 0.28, 0.3, 0.26, 0.29, 0.18, 0.17, 0.16, 0.18, 0.13, 0.14, 0.15, 0.13][i], s: i < 5 ? 1 : i < 7 ? 0.8 : 0.5, c: i % 6, t: 0.4 + i * 0.36, a: r() * TAU, eg: (r() - 0.5) * 0.12, tur: i % 3 })).sort((p, q) => p.s - q.s);
      const UCH = Array.from({ length: 46 }, () => [r(), r(), r(), r()]);
      let oq; // gulbarg rasmlari bir marta chiziladi
      const petal = (c) => {
        const q = oyna(120, 260), g = q.getContext('2d'), rg = (a) => `rgba(${c},${a})`;
        g.beginPath();
        g.moveTo(60, 256);
        g.bezierCurveTo(4, 200, -6, 80, 60, 6);
        g.bezierCurveTo(126, 80, 116, 200, 60, 256);
        const k = g.createLinearGradient(0, 256, 0, 0);
        k.addColorStop(0, 'rgba(255,255,255,.95)');
        k.addColorStop(0.22, rg(0.85));
        k.addColorStop(0.7, rg(0.42));
        k.addColorStop(1, rg(0.8));
        g.fillStyle = k;
        g.fill();
        g.clip();
        g.strokeStyle = 'rgba(255,255,255,.34)';
        g.lineWidth = 1.6;
        for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(60, 256); g.quadraticCurveTo(60 + i * 17, 130, 60 + i * 5, 8); g.stroke(); }
        g.strokeStyle = 'rgba(255,255,255,.75)';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(60, 256);
        g.bezierCurveTo(4, 200, -6, 80, 60, 6);
        g.bezierCurveTo(126, 80, 116, 200, 60, 256);
        g.stroke();
        return q;
      };
      return kino(b, { imo: "Bog'ni uyg'oting ✨", s: 13.6, ism: 8.4, y: 0.27, bo: 0.16, soz: [[0.4, "Qorong'i bog' bor edi…"], [4, 'sen kulding, hammasi ochildi'], [8.4, "bu bog' seniki"]],
        tayyorla() { oq = RG.map(petal); },
        chiz(k, t, m) {
          const g = m.g, yer = m.H * 0.8;
          k += 1.9; // muqovada ham bir nechta guncha ko'rinib tursin
          g.save();
          g.globalCompositeOperation = 'lighter';
          for (const p of L) {
            const os = sil(p.t, p.t + 2.4, k), och = sil(p.t + 1.6, p.t + 4, k);
            if (os < 0.01) continue;
            const h = p.h * m.H * os, x0 = p.x * m.W, y0 = yer + (1 - p.s) * -6 + p.s * 14, sh = Math.sin(t * 0.8 + p.a) * 7 * p.s, x1 = x0 + p.eg * m.W * os + sh, y1 = y0 - h, cx = x0 - p.eg * m.W * 0.5, cy = y0 - h * 0.55, c = RG[p.c];
            const gr = g.createLinearGradient(0, y0, 0, y1);
            gr.addColorStop(0, 'rgba(40,140,110,.15)');
            gr.addColorStop(1, 'rgba(150,255,205,.9)');
            for (const [w, a] of [[9, 0.12], [2.6, 0.9]]) { g.globalAlpha = a; g.strokeStyle = gr; g.lineWidth = w * p.s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); }
            // Ikki uzun barg
            for (const s of [-1, 1]) {
              const bl = h * 0.52 * sil(p.t + 0.8, p.t + 2.8, k), ax = x0 + (cx - x0) * 0.35, ay = y0 - h * 0.12;
              g.globalAlpha = 0.5;
              g.fillStyle = gr;
              g.beginPath();
              g.moveTo(ax, ay);
              g.quadraticCurveTo(ax + s * bl * 0.16, ay - bl * 0.62, ax + s * bl * 0.52 + sh * 0.5, ay - bl);
              g.quadraticCurveTo(ax + s * bl * 0.5, ay - bl * 0.4, ax, ay);
              g.fill();
            }
            nur(g, G[p.c], x1, y1 - 20 * p.s, (90 + 150 * och) * p.s * (1 + 0.05 * Math.sin(t * 2 + p.a)), 0.3 + 0.5 * och);
            const n = [6, 5, 7][p.tur], uz = m.S * 0.23 * p.s * (0.35 + 0.65 * os) * [1, 1.15, 0.95][p.tur], bur = Math.atan2(x1 - cx, cy - y1);
            for (let i = 0; i < n; i++) {
              const f = (i / (n - 1) - 0.5) * 2, a = f * [0.95, 0.5, 1.35][p.tur] * (0.12 + 0.88 * och) + bur + Math.sin(t + i + p.a) * 0.02;
              g.save();
              g.translate(x1, y1 + 4);
              g.rotate(a);
              g.globalAlpha = 0.62 - Math.abs(f) * 0.12;
              const w = uz * lerp(0.3, [0.42, 0.52, 0.34][p.tur], och);
              g.drawImage(oq[p.c], -w / 2, -uz * (1 - 0.12 * Math.abs(f)), w, uz);
              g.restore();
            }
            // Changchilar
            if (och > 0.3 && p.tur !== 1) for (let i = -2; i <= 2; i++) { const a = bur + i * 0.2 * och; nur(g, Y, x1 + Math.sin(a) * uz * 0.6, y1 - Math.cos(a) * uz * 0.6, 16 * p.s, 0.9 * och); }
            nur(g, G[p.c], x1, y1, 46 * p.s, 0.8);
            void c;
          }
          // Yorug' qo'ng'izlar
          UCH.forEach(([a, e, c, h], i) => { const u = (e + t * (0.02 + c * 0.03)) % 1; nur(g, i % 3 ? Y : G[i % 6], m.W * a + Math.sin(t * (0.4 + h) + i) * 26, m.H * (0.95 - u * 0.85), 8 + c * 16, Math.sin(Math.PI * u) * (0.35 + 0.65 * Math.abs(Math.sin(t * (1 + h) + i))) * (0.25 + 0.75 * sil(0, 3, k))); });
          g.restore();
          // Suvdagi aksi
          const c = g.canvas, D = m.D, bo = m.H - yer - 12;
          g.save();
          g.globalAlpha = 0.34;
          for (let y = 0; y < bo; y += 4) { const w = Math.sin(y * 0.16 + t * 2.2) * (1 + y * 0.035); g.drawImage(c, 0, (yer + 12 - (y + 4) * 1.7) * D, c.width, 6.8 * D, w, yer + 12 + y, m.W, 4); }
          g.restore();
        } });
    },
    guldasta(b) {
      const I = Object.fromEntries(['pion', 'oq', 'qizil', 'shaftoli', 'moy', 'kok', 'barg'].map((n) => [n, yul(n)])), r = dice(41);
      const L = [];
      for (let i = 0; i < 40; i++) L.push({ n: 'barg', u: i / 40, o: 0.085 + r() * 0.05, s: 0.2 + r() * 0.06, a: r() * TAU, t: -1.6 + r() * 0.4, tash: 1 });
      const TUR = ['pion', 'oq', 'qizil', 'shaftoli', 'pion', 'kok', 'oq', 'shaftoli'];
      for (let i = 0; i < 26; i++) L.push({ n: TUR[i % 8], u: i / 26, o: (r() - 0.5) * 0.05, s: 0.185 + (i % 3) * 0.02, a: r() * TAU, t: 1 + (i / 26) * 3.6 });
      for (let i = 0; i < 26; i++) L.push({ n: i % 2 ? 'moy' : TUR[(i * 3) % 8], u: (i + 0.5) / 26, o: (i % 2 ? 0.075 : -0.075) + (r() - 0.5) * 0.03, s: 0.085 + r() * 0.04, a: r() * TAU, t: 2.4 + (i / 26) * 3.6 });
      const br = barglar(18, [['#fbd3dc', '#ee9db2'], ['#fff3f0', '#f7cfc9'], ['#f9c0a8', '#e8957c']], 5);
      const surat = d.photo && rasm(d.photo);
      let soya = {};
      return kino(b, { imo: "Guldastani oching 💐", s: 13.4, ism: 7, y: d.photo ? 0.76 : 0.45, en: d.photo ? 0.84 : 0.4, bo: 0.13, soz: [[0.5, 'Har bir gulni o\'zim tanladim'], [3.6, 'bittasi sog\'liq, bittasi baxt', 'qolgani — tabassum uchun'], [6.8, d.photo ? '' : 'hammasi siz uchun']],
        olcham() { soya = {}; },
        chiz(k, t, m) {
          const g = m.g, S = Math.min(m.W, m.H * 0.6), R = S * 0.395, X0 = m.W / 2, Y0 = m.H * 0.455;
          for (const p of L) {
            const u = clamp((k - p.t) / 1.1);
            if (u <= 0 || !tayyor(I[p.n])) continue;
            const o = p.s * S, i = I[p.n], kal = p.n + Math.round(o);
            if (!soya[kal]) {
              const q = oyna(o * m.D * 1.3, o * m.D * 1.3), x = q.getContext('2d'), n = Math.min((o * m.D) / i.naturalWidth, (o * m.D) / i.naturalHeight);
              x.imageSmoothingQuality = 'high';
              x.shadowColor = 'rgba(70,20,30,.45)';
              x.shadowBlur = o * m.D * 0.08;
              x.shadowOffsetY = o * m.D * 0.035;
              x.drawImage(i, (q.width - i.naturalWidth * n) / 2, (q.height - i.naturalHeight * n) / 2, i.naturalWidth * n, i.naturalHeight * n);
              soya[kal] = q;
            }
            const [hx, hy] = yurakXY(Math.PI + p.u * TAU), ql = 1 + p.o / 0.395, e = Math.max(0, orqa(u)) * (1 + 0.012 * Math.sin(t * 1.4 + p.a));
            g.save();
            g.translate(X0 + hx * R * ql, Y0 - hy * R * ql);
            g.rotate((p.tash ? Math.atan2(-hy, hx) + (p.a % 1.2) - 0.6 : p.a) + (1 - u) * 2.2 + Math.sin(t * 0.7 + p.a) * 0.03);
            g.globalAlpha = clamp(u * 2.5);
            g.drawImage(soya[kal], -o * 0.65 * e, -o * 0.65 * e, o * 1.3 * e, o * 1.3 * e);
            g.restore();
          }
          if (surat && tayyor(surat)) {
            const e = orqa(clamp((k - 5) / 1.2)), q = S * 0.18 * Math.max(0, e), y = Y0 - S * 0.02;
            if (k > 5) {
              g.save();
              g.beginPath();
              g.arc(X0, y, q, 0, TAU);
              g.fillStyle = '#fff';
              g.shadowColor = 'rgba(80,20,30,.4)';
              g.shadowBlur = 20 * m.D;
              g.fill();
              g.shadowBlur = 0;
              g.beginPath();
              g.arc(X0, y, q * 0.93, 0, TAU);
              g.clip();
              qopla(g, surat, X0 - q, y - q, 2 * q, 2 * q);
              g.restore();
            }
          }
          if (k > 5.5) br(g, m, t, 1.2);
        } });
    },
    vinil(b) {
      const surat = d.photo && rasm(d.photo), r = dice(77), NOTA = Array.from({ length: 22 }, (_, i) => [r(), r(), r(), ['♪', '♥', '♫', '♥'][i % 4]]);
      let disk, yalt, el0 = 0;
      const doira = (R) => { // plastinka: ariqchalari bilan
        const q = oyna(2 * R, 2 * R), g = q.getContext('2d');
        g.translate(R, R);
        const k = g.createRadialGradient(0, 0, R * 0.3, 0, 0, R);
        k.addColorStop(0, '#1c1719');
        k.addColorStop(0.97, '#0c0a0b');
        k.addColorStop(1, '#2d2527');
        g.fillStyle = k;
        g.beginPath();
        g.arc(0, 0, R, 0, TAU);
        g.fill();
        for (let a = R * 0.4; a < R * 0.96; a += R * 0.0085) { g.strokeStyle = `rgba(255,240,235,${0.035 + 0.05 * r() + ([0.55, 0.72, 0.86].some((v) => Math.abs(a / R - v) < 0.008) ? 0.14 : 0)})`; g.lineWidth = R * 0.003; g.beginPath(); g.arc(0, 0, a, 0, TAU); g.stroke(); }
        return q;
      };
      const jilo = (R) => {
        const q = oyna(2 * R, 2 * R), g = q.getContext('2d');
        g.translate(R, R);
        for (let i = 0; i < 360; i++) { const a = (i / 360) * TAU, v = Math.max(0, Math.cos(2 * a - 0.9)) ** 14 * 0.34 + Math.max(0, Math.cos(2 * a + 1.2)) ** 30 * 0.18; g.fillStyle = `rgba(255,226,214,${v.toFixed(3)})`; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * 0.97, a, a + TAU / 340); g.fill(); }
        return q;
      };
      const label = (g, R) => {
        g.save();
        g.beginPath();
        g.arc(0, 0, R, 0, TAU);
        g.clip();
        if (surat && tayyor(surat)) qopla(g, surat, -R, -R, 2 * R, 2 * R);
        else {
          const k = g.createLinearGradient(-R, -R, R, R);
          k.addColorStop(0, '#f7b3c0');
          k.addColorStop(1, '#c43d5c');
          g.fillStyle = k;
          g.fillRect(-R, -R, 2 * R, 2 * R);
          g.save();
          g.scale(R / 95, R / 95);
          g.translate(-50, -46);
          g.fillStyle = '#fff4ef';
          g.fill(new Path2D(HEART));
          g.restore();
        }
        g.restore();
        g.strokeStyle = '#e8c47c';
        g.lineWidth = R * 0.05;
        g.beginPath();
        g.arc(0, 0, R, 0, TAU);
        g.stroke();
        if (!surat) { // yozuv aylana bo'ylab
          g.fillStyle = '#7a1c33';
          g.font = `600 ${R * 0.15}px Montserrat,sans-serif`;
          g.textAlign = 'center';
          [...'BIZNING QO\'SHIQ • BIZNING QO\'SHIQ • '].forEach((h, i, a) => { g.save(); g.rotate((i / a.length) * TAU); g.fillText(h, 0, -R * 0.76); g.restore(); });
        }
        g.fillStyle = '#17110f';
        g.beginPath();
        g.arc(0, 0, R * 0.06, 0, TAU);
        g.fill();
      };
      return kino(b, { imo: 'Ninani qo\'ying 🎶', s: 14, ism: 8.6, y: 0.765, bo: 0.14, soz: [[0.4, 'Bu qo\'shiqni eshitsang…'], [4.2, 'bil: men seni o\'ylayapman', '♪ takrorlash yoqilgan ♪'], [8.3, '']],
        olcham(m) { const R = m.S * 0.345 * m.D; disk = doira(R); yalt = jilo(R); },
        chiz(k, t, m, dt) {
          const g = m.g, R = m.S * 0.345, X = m.W / 2, Y = m.H * 0.475, ayl = sil(0.9, 2.6, k), Q = R * 1.14;
          el0 += dt * 1.9 * ayl;
          // Taxta quti
          g.save();
          g.translate(X, Y);
          g.shadowColor = 'rgba(0,0,0,.75)';
          g.shadowBlur = 40 * m.D;
          g.shadowOffsetY = 18 * m.D;
          const y = g.createLinearGradient(-Q, -Q, Q, Q);
          y.addColorStop(0, '#f6ece2');
          y.addColorStop(1, '#d9c3b1');
          g.fillStyle = y;
          const by = Q * 1.12, rr = 22;
          g.beginPath();
          g.moveTo(-Q + rr, -by);
          for (const [a, e, c, h] of [[1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1]]) g.arcTo(a * Q, e * by, c * Q, h * by, rr);
          g.closePath();
          g.fill();
          g.shadowColor = 'transparent';
          g.strokeStyle = '#c99b58';
          g.lineWidth = 2;
          g.stroke();
          g.translate(0, Q * 0.06);
          // Ohangga mos halqalar
          for (let i = 0; i < 3; i++) { const u = (t * 0.55 + i / 3) % 1; g.globalAlpha = (1 - u) * 0.5 * ayl; g.strokeStyle = '#ff9fb6'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, R * (0.98 + u * 0.4), 0, TAU); g.stroke(); }
          g.globalAlpha = 1;
          g.save();
          g.rotate(el0);
          g.drawImage(disk, -R, -R, 2 * R, 2 * R);
          label(g, R * 0.36);
          g.restore();
          g.save();
          g.rotate(Math.sin(el0 * 2) * 0.025);
          g.drawImage(yalt, -R, -R, 2 * R, 2 * R);
          g.restore();
          // Tonarm
          const bur = lerp(-0.12, 0.25, sil(0.1, 1.2, k)) + 0.02 * Math.sin(el0) * ayl + clamp(k / 14) * 0.05, kot = 1 + 0.03 * (1 - sil(1, 1.5, k));
          g.translate(Q * 0.8, -Q * 0.94);
          g.rotate(bur);
          g.scale(kot, kot);
          g.shadowColor = 'rgba(0,0,0,.5)';
          g.shadowBlur = 10 * m.D;
          g.shadowOffsetX = 6 * m.D;
          g.shadowOffsetY = 8 * m.D;
          const mt = g.createLinearGradient(-5, 0, 6, 0);
          mt.addColorStop(0, '#8d7a5c');
          mt.addColorStop(0.45, '#fff3d4');
          mt.addColorStop(1, '#a98444');
          g.strokeStyle = mt;
          g.lineWidth = R * 0.035;
          g.lineCap = g.lineJoin = 'round';
          g.beginPath();
          g.moveTo(0, -R * 0.02);
          g.lineTo(0, R * 1.0);
          g.lineTo(-R * 0.1, R * 1.17);
          g.stroke();
          g.save();
          g.translate(-R * 0.1, R * 1.17);
          g.rotate(0.53);
          g.fillStyle = '#2a2022';
          g.fillRect(-R * 0.045, -R * 0.02, R * 0.09, R * 0.17);
          g.restore();
          for (const [q, c] of [[0.13, '#b48a47'], [0.09, '#f3e2b9'], [0.035, '#7d6132']]) { g.fillStyle = c; g.beginPath(); g.arc(0, 0, R * q, 0, TAU); g.fill(); g.shadowColor = 'transparent'; }
          g.restore();
          // Notalar
          NOTA.forEach(([a, e, c, s], i) => {
            const u = (e + t * (0.09 + c * 0.06)) % 1, al = Math.sin(Math.PI * u) * sil(1.4, 3, k);
            if (al < 0.02) return;
            g.globalAlpha = al * 0.95;
            g.fillStyle = s === '♥' ? '#ff7d99' : '#ffe3b0';
            g.shadowColor = g.fillStyle;
            g.shadowBlur = 10 * m.D;
            g.font = `${18 + c * 20}px Georgia,serif`;
            g.fillText(s, X + (a - 0.5) * m.W * 0.95 + Math.sin(t * 1.4 + i) * 16, Y + R * 0.7 - u * m.H * 0.6);
            g.shadowBlur = 0;
          });
        } });
    },
    };
  };
})(window);
