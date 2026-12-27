/* Sucre glace en relief, dessine sur la photo de la boite (WebGL2, sans dependance).
   Une texture garde la hauteur du sucre : le mot s'y saupoudre, puis le doigt en ajoute ; le vent le souffle. */
window.Sucre = function (toile, photo) {
  'use strict';
  const gl = toile.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const flottant = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const V = `#version 300 es
in vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0,1);}`;
  const BRUIT = `
float ha(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
  const F_GESTE = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;
uniform sampler2D H,mot;uniform vec2 taille,a,b;uniform float r,ecrire,dose,graine;${BRUIT}
void main(){
  float h=texture(H,uv).r;
  if(ecrire>=0.){ // le mot se saupoudre de droite a gauche
    vec2 m=texture(mot,vec2(uv.x,1.-uv.y)).rg;
    float f=smoothstep(0.,.14,ecrire*1.2-(1.-uv.x)-(vn(uv*taille/40.)-.5)*.06);
    float n=fbm(uv*taille/70.);
    float but=m.r*(.62+.42*n)+(1.-m.r)*m.g*m.g*(.02+.22*n);
    h=max(h,but*f);
  }
  if(r>0.){
    vec2 q=uv*taille,ab=b-a;float k=clamp(dot(q-a,ab)/max(dot(ab,ab),1e-4),0.,1.);
    float d=distance(q,a+ab*k)/r;
    h=min(1.05,h+dose*exp(-d*d*2.6)*(.35+1.1*vn(q/9.+graine)*vn(q/34.-graine)*1.6));
  }
  o=vec4(h,0,0,1);
}`;
  const F_VUE = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;
uniform sampler2D H,photo;uniform vec2 taille,ecran;uniform vec4 cadre,fen;uniform vec3 champ;uniform float vent,voile,chaleur;${BRUIT}
float haut(vec2 u){float h=texture(H,u).r;if(h<.004)return 0.;
  float s=vent*1.75-(fbm(u*vec2(5.,3.5))*.75+(1.-u.x)*.45+.04);
  return h*(1.-smoothstep(0.,.32,s));}
void main(){
  vec2 px=1./taille,pe=vec2(uv.x,1.-uv.y)*ecran;
  vec2 f=(vec2(uv.x,1.-uv.y)-fen.xy)/(fen.zw-fen.xy);
  vec3 c=champ;
  float dans=step(0.,f.x)*step(f.x,1.)*step(0.,f.y)*step(f.y,1.);
  vec3 ph=texture(photo,cadre.xy+(f-.5)*cadre.zw).rgb;
  float lu=dot(ph,vec3(.3,.59,.11));
  ph=mix(vec3(lu),ph,1.+.22*chaleur);
  ph=mix(ph,pow(max(ph,0.),vec3(1.32))*vec3(1.10,1.05,1.0),chaleur);
  c=mix(c,ph,dans);
  if(vent>=1.29){o=vec4(mix(c,vec3(.082,.098,.20),voile),1);return;} // plus de sucre : la photo seule, bien plus leger
  float h=haut(uv);
  float g=ha(floor(pe/1.25)),g2=vn(pe/2.1),g3=vn(pe/6.);
  float omb=smoothstep(.1,.6,haut(uv+vec2(-5.,7.)*px))*.34+smoothstep(.1,.7,haut(uv+vec2(-12.,16.)*px))*.22;
  c*=1.-omb;
  // la poudre accroche d'abord les reliefs clairs de la photo
  float seuil=.10+.62*(g*.55+g2*.45)-dans*(lu-.5)*.22;
  float a=smoothstep(seuil-.10,seuil+.12,h*1.12)*step(.004,h);
  float e=1.5;
  vec2 d=vec2(haut(uv+vec2(e,0)*px)-haut(uv-vec2(e,0)*px),haut(uv+vec2(0,e)*px)-haut(uv-vec2(0,e)*px));
  vec2 dg=vec2(vn(pe/2.1+vec2(.6,0))-g2,vn(pe/2.1-vec2(0,.6))-g2)*.30+vec2(vn(pe/6.+vec2(.4,0))-g3,vn(pe/6.-vec2(0,.4))-g3)*.34;
  vec3 n=normalize(vec3(-d*3.2-dg,1.));
  float l=dot(n,normalize(vec3(-.55,.62,.80)));
  vec3 s=mix(vec3(.70,.70,.79),vec3(1.,.995,.985),smoothstep(.25,.82,l));
  s*=.965+.05*g;
  c=mix(c,s,a);
  o=vec4(mix(c,vec3(.082,.098,.20),voile),1);
}`;
  const prog = f => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    });
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    return { p, u: new Proxy({}, { get: (c, k) => k in c ? c[k] : (c[k] = gl.getUniformLocation(p, k)) }) };
  };
  const geste = prog(F_GESTE), vue = prog(F_VUE);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const texture = lin => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE], ['MIN_FILTER', lin], ['MAG_FILTER', gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v);
    return t;
  };
  const tPhoto = texture(gl.LINEAR_MIPMAP_LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, photo); // refuse en file:// : l'appelant garde la photo fixe
  gl.generateMipmap(gl.TEXTURE_2D);
  const tMot = texture(gl.LINEAR);
  let h = [], L = 0, H = 0, W = 0, Ht = 0, motPret = false;
  const etat = { cx: .5, cy: .5, zoom: 1, vent: 0, voile: 0, chaleur: 1, dx: 0, dy: 0, fen: [0, 0, 1, 1], champ: [1, 1, 1] };
  let ecrire = -1, trait = null, sale = true;

  function passe(pr, cible, l, ht) { gl.useProgram(pr.p); gl.bindFramebuffer(gl.FRAMEBUFFER, cible); gl.viewport(0, 0, l, ht); }
  function lier(t, n, u) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, n); }

  function taille(l, ht, dpr) {
    W = l; Ht = ht; toile.width = Math.round(l * dpr); toile.height = Math.round(ht * dpr);
    const k = Math.min(1, 1100 / Math.max(l, ht)); L = Math.round(l * k); H = Math.round(ht * k);
    h.forEach(x => { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); });
    h = [0, 1].map(() => {
      const t = texture(gl.LINEAR), f = gl.createFramebuffer();
      gl.texImage2D(gl.TEXTURE_2D, 0, flottant ? gl.RGBA16F : gl.RGBA8, L, H, 0, gl.RGBA, flottant ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t, f };
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, h[0].f); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    sale = true;
  }
  /* mot : {texte, police, x, y, corps} en px ecran ; rouge = lettre, vert = halo pour le bourrelet */
  function mot(m) {
    const c = document.createElement('canvas'); c.width = L; c.height = H;
    const k = L / W, x = c.getContext('2d');
    const dessiner = (coul, flou, trait) => {
      x.filter = flou ? `blur(${flou}px)` : 'none'; x.globalCompositeOperation = 'lighter'; x.fillStyle = x.strokeStyle = coul;
      x.font = `${m.corps * k}px ${m.police}`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.direction = 'rtl';
      if (trait) { x.lineWidth = trait; x.lineJoin = 'round'; x.strokeText(m.texte, m.x * k, m.y * k); }
      x.fillText(m.texte, m.x * k, m.y * k);
    };
    dessiner('#f00', 2.4 * k + .8, 0); dessiner('#0f0', 9 * k + 3, 16 * k + 4);
    gl.bindTexture(gl.TEXTURE_2D, tMot); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); motPret = true;
  }
  function simuler(a, b, r, dose) {
    passe(geste, h[1].f, L, H); lier(h[0].t, 0, geste.u.H); lier(tMot, 1, geste.u.mot);
    gl.uniform2f(geste.u.taille, L, H); gl.uniform1f(geste.u.ecrire, motPret ? ecrire : -1); gl.uniform1f(geste.u.r, r || 0);
    const k = L / W;
    if (r) { gl.uniform2f(geste.u.a, a[0] * k, H - a[1] * k); gl.uniform2f(geste.u.b, b[0] * k, H - b[1] * k); gl.uniform1f(geste.u.r, r * k); }
    gl.uniform1f(geste.u.dose, dose || 0); gl.uniform1f(geste.u.graine, Math.random() * 50);
    gl.drawArrays(gl.TRIANGLES, 0, 3); h.reverse(); sale = true;
  }
  function cadre() { // part de la photo visible, facon object-fit: cover, avec zoom
    const f = etat.fen, av = W * (f[2] - f[0]) / (Ht * (f[3] - f[1])), ai = photo.naturalWidth / photo.naturalHeight, z = etat.zoom;
    const l = Math.min(1, av / ai) / z, ht = Math.min(1, ai / av) / z;
    const b = (v, t) => Math.min(1 - t / 2, Math.max(t / 2, v));
    return [b(etat.cx + etat.dx * l, l), b(etat.cy + etat.dy * ht, ht), l, ht];
  }
  function dessiner() {
    if (!sale || !L) return; sale = false;
    passe(vue, null, toile.width, toile.height); lier(h[0].t, 0, vue.u.H); lier(tPhoto, 1, vue.u.photo);
    gl.uniform2f(vue.u.taille, L, H); gl.uniform2f(vue.u.ecran, toile.width, toile.height);
    gl.uniform4f(vue.u.cadre, ...cadre()); gl.uniform4f(vue.u.fen, ...etat.fen); gl.uniform3f(vue.u.champ, ...etat.champ); gl.uniform1f(vue.u.chaleur, etat.chaleur);
    gl.uniform1f(vue.u.vent, etat.vent); gl.uniform1f(vue.u.voile, etat.voile);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return {
    etat, taille, mot, dessiner,
    passer: (a, b, r, dose) => simuler(a, b, r, dose),
    ecrire(v) { ecrire = v; simuler(); ecrire = -1; },
    changer(o) { Object.assign(etat, o); sale = true; }
  };
};
