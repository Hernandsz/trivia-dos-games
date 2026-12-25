// Pacote 4 — MIRA: galerias, arco, defesa, canhões, tinta, alvos voadores e lançamentos.
const A=window.ARENA,{THREE,f,V,lim,mix}=A;
const TAU=Math.PI*2,{sin,cos,abs,min,max,floor,hypot,PI,atan2,sqrt}=Math;
const rd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),toque=matchMedia('(pointer:coarse)').matches;
const um=a=>a[floor(Math.random()*a.length)],N2=x=>+x.toFixed(2);

// ---- Junta um modelo inteiro numa malha só (cores nos vértices): 1 desenho por modelo
const MB=new THREE.MeshBasicMaterial({vertexColors:true}),mv=()=>f.mat(0xffffff,{vertexColors:true});
function junta(g){g.updateMatrixWorld(true);const P=[],C=[],v=V();g.traverse(m=>{if(!m.isMesh)return;const o=m.geometry,q=o.index?o.toNonIndexed():o,a=q.attributes.position,t=m.material,c=t.color,k=t.emissive?.getHex()?1+t.emissiveIntensity*.8:1;
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);P.push(v.x,v.y,v.z);C.push(c.r*k,c.g*k,c.b*k)}if(q!==o)q.dispose()});
  const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(P,3));b.setAttribute('color',new THREE.Float32BufferAttribute(C,3));b.computeVertexNormals();return b}
const peca=(ch,fn)=>f.malha(f.geo('p4'+ch,()=>junta(fn())),mv());
const fixo=(j,...p)=>{const m=f.malha(junta(f.grupo(...p)),mv());j.cena.add(m);return m}; // cenário parado
// Muitas cópias do mesmo modelo
const OB=new THREE.Object3D(),ZERO=new THREE.Matrix4().makeScale(0,0,0),CO=new THREE.Color();OB.rotation.order='YXZ';
function lote(j,ch,fn,n,o={}){const m=new THREE.InstancedMesh(f.geo('p4'+ch,()=>junta(fn())),o.luz?MB:mv(),n);m.castShadow=!o.luz&&!o.semSombra;m.receiveShadow=!o.luz;m.frustumCulled=false;for(let i=0;i<n;i++)m.setMatrixAt(i,ZERO);
  m.por=(i,x,y,z,ry=0,s=1,rx=0,rz=0,sy=s,sz=s)=>{OB.position.set(x,y,z);OB.rotation.set(rx,ry,rz);OB.scale.set(s,sy,sz);OB.updateMatrix();m.setMatrixAt(i,OB.matrix);m.instanceMatrix.needsUpdate=true};
  m.tira=i=>{m.setMatrixAt(i,ZERO);m.instanceMatrix.needsUpdate=true};m.pinta=(i,c)=>{m.setColorAt(i,CO.set(c));m.instanceColor.needsUpdate=true};
  if(o.cor)for(let i=0;i<n;i++)m.pinta(i,0xffffff);j.cena.add(m);return m}
// Projéteis com gravidade e vento; giro:true aponta para onde vai
function balas(j,n=48,o={}){const L=lote(j,o.ch||'bala',o.fn||(()=>f.esfera(.13,0xffffff,{},7)),n,{luz:o.luz!==false,semSombra:true,cor:true});const B={v:[],L,
  nova(b){if(B.v.length>=n)B.v.shift();b={g:0,ax:0,s:1,vida:4,t:0,cor:0xffffff,...b};B.v.push(b);return b},
  passo(dt,cb){let k=0;const v=B.v;B.v=[];for(const b of v){b.t+=dt;const pa=b.p.clone();b.v.y-=b.g*dt;b.v.x+=b.ax*dt;b.p.addScaledVector(b.v,dt);if(b.t>b.vida||b.p.y<-30||cb?.(b,pa))continue;B.v.push(b)}
    for(const b of B.v){const e=b.off?Math.exp(-b.t*4):0,x=b.p.x+(e?b.off.x*e:0),y=b.p.y+(e?b.off.y*e:0),z=b.p.z+(e?b.off.z*e:0);if(o.giro){const h=hypot(b.v.x,b.v.z);L.por(k,x,y,z,atan2(-b.v.x,-b.v.z),b.s,atan2(b.v.y,h))}else L.por(k,x,y,z,b.t*8,b.s,b.t*5);L.pinta(k,b.cor);k++}
    for(let i=k;i<(B.u||0);i++)L.tira(i);B.u=k}};return B}
const _a=V(),_b=V();
// distância do trecho a→b até a esfera (ou null)
const segEsf=(a,b,c,r)=>{_a.subVectors(b,a);const l=_a.lengthSq()||1e-9,k=lim(_b.subVectors(c,a).dot(_a)/l,0,1);return _b.copy(a).addScaledVector(_a,k).distanceToSquared(c)<=r*r?k:null};
const raioEsf=(o,d,c,r)=>{_a.subVectors(c,o);const k=_a.dot(d);if(k<0)return null;return _a.lengthSq()-k*k<=r*r?k:null};
const balistica=(o,a,T,g=0,ax=0)=>V((a.x-o.x)/T-.5*ax*T,(a.y-o.y)/T+.5*g*T,(a.z-o.z)/T);
const marca=(j,c,n,p)=>{if(c.eu)j.ponto(n,p);else if(c.bot&&j.meu(c)){c.pts=max(0,c.pts+n);if(p)j.flutua(p,(n>0?'+':'')+n,'#'+c.cor.toString(16).padStart(6,'0'))}else if(p)j.flutua(p,(n>0?'+':'')+n,'#'+c.cor.toString(16).padStart(6,'0'))};
const dispara=j=>!j.acabou&&(j.rato.clicou||j.aperta('acao')),segurando=j=>!j.acabou&&(j.rato.baixo||j.segura('acao'));

// ---- Brinquedos de tiro (apontam para -z)
const ARMA={
  rolha:c=>f.grupo([f.caixa(.12,.16,.5,0x8a5528),0,-.04,.25],[f.cilindro(.05,.05,.8,0xc9ced8),0,.05,-.35,PI/2],[f.cilindro(.075,.075,.14,c),0,.05,-.76,PI/2],[f.caixa(.08,.2,.1,0x6b3f22),0,-.18,.12,.3]),
  pistola:c=>f.grupo([f.caixa(.12,.15,.55,c),0,.04,-.2],[f.cilindro(.09,.09,.18,0xffd23f),0,.03,-.12,PI/2],[f.caixa(.1,.28,.14,0x6b3f22),0,-.14,.08,.3],[f.cilindro(.05,.05,.12,0xff7a1a),0,.05,-.52,PI/2]),
  agua:c=>f.grupo([f.caixa(.16,.18,.7,c),0,0,-.15],[f.esfera(.17,0x7fdcff,{},8),0,.2,.05],[f.cilindro(.04,.06,.3,0xffd23f),0,.02,-.62,PI/2],[f.caixa(.1,.26,.13,0xffffff),0,-.18,.1,.3]),
  lanterna:c=>f.grupo([f.cilindro(.07,.07,.5,c),0,0,.05,PI/2],[f.cilindro(.09,.15,.2,0x333a4a),0,0,-.28,PI/2],[f.cilindro(.13,.13,.03,0xfff3b0,{brilho:2}),0,0,-.39,PI/2]),
  laser:c=>f.grupo([f.caixa(.18,.18,.6,0xe6e9f2),0,0,-.1],[f.caixa(.2,.06,.5,c),0,.1,-.1],[f.cone(.1,.3,c),0,0,-.55,-PI/2],[f.toro(.13,.03,0x7ff0dc,{brilho:1}),0,0,-.42],[f.caixa(.1,.24,.12,0x333a4a),0,-.18,.08,.3]),
  arco:c=>{const g=f.grupo([f.cilindro(.035,.035,.3,0x5a3418),0,0,-.3]);for(const s of[1,-1]){const a=f.cilindro(.028,.035,.42,c),b=f.cilindro(.018,.028,.34,c);a.position.set(0,s*.33,-.25);a.rotation.x=s*.25;b.position.set(0,s*.66,-.12);b.rotation.x=s*.6;g.add(a,b)}return g},
  foto:c=>f.grupo([f.caixa(.5,.34,.24,0x2b2b36),0,0,0],[f.cilindro(.14,.16,.22,0x444a5a),0,0,-.2,PI/2],[f.cilindro(.11,.11,.03,0x7fdcff,{brilho:.5}),0,0,-.32,PI/2],[f.caixa(.16,.09,.14,c),.12,.21,0]),
  bazuca:c=>f.grupo([f.cilindro(.14,.14,1.1,c),0,.05,-.1,PI/2],[f.cilindro(.19,.14,.2,0xffd23f),0,.05,-.7,-PI/2],[f.caixa(.09,.26,.12,0x333a4a),0,-.16,0,.2]),
  mao:c=>f.grupo([f.caixa(.17,.17,.4,c),0,-.05,.1],[f.caixa(.2,.2,.18,0xffd9b0),0,-.03,-.16])};
const armaDe=(t,c)=>peca('arma'+t+c,()=>ARMA[t](c));

// ---- Posto: mira pelo cursor em primeira pessoa. Todos veem do mesmo lugar (justo) e os amigos aparecem dos lados.
function posto(j,o={}){const P=j.po={base:V(...(o.pos||[0,1.9,0])),yaw:0,pitch:o.pitch||0,vira:o.vira??.22,sobe:o.sobe??.12,coice:0,trem:0,fov:o.fov||58,zoom:0,o:V(),d:V(0,0,-1),chaoY:o.chaoY||0,boca:V()};
  j.camera.modo='livre';j.camera.fov=P.fov;j.cena.add(j.cam);j.cam.rotation.order='YXZ';const cv=document.querySelector('.c3d');cv.style.cursor='none';j.limpar.push(()=>{cv.style.cursor=''});
  j.tremor=x=>P.trem=max(P.trem,x);
  P.ret=miolo(j,j.eu.cor);P.arma=new THREE.Group();if(o.arma){P.mod=armaDe(o.arma,j.eu.cor);P.mod.castShadow=false;P.mod.scale.setScalar(o.armaT||.6);P.arma.add(P.mod)}j.cam.add(P.arma);
  P.rets=lote(j,'reta',()=>f.grupo(f.toro(1,.13,0xffffff,{},18),f.esfera(.16,0xffffff,{},6)),10,{luz:true,cor:true});
  j.outros().forEach((c,k)=>{const l=k%2?1:-1,n=k>>1;c.flanco=V(l*(4.5+n*1.35),0,-5.8-n*1.9);if(o.arma&&c.malha.p){const a=armaDe(o.arma,c.cor);a.position.y=-.62;a.rotation.x=-PI/2;c.malha.p.bd.add(a)}P.rets.pinta(k,c.cor);if(o.assento){const w=o.assento(c.cor);c.malha.add(w)}});
  for(const c of j.corpos){c.pos.copy(P.base).setY(P.chaoY);c.dados=[0,2,-20,0,0,0]}postoPasso(j,0);return P}
function miolo(j,cor){const g=new THREE.Group(),m=o=>new THREE.MeshBasicMaterial({color:o,depthTest:false,transparent:true}),a=new THREE.Mesh(f.geo('p4anel',()=>new THREE.RingGeometry(.026,.033,24)),m(cor)),b=new THREE.Mesh(f.geo('p4anel2',()=>new THREE.RingGeometry(.033,.038,24)),m(0x17110f)),c=new THREE.Mesh(f.geo('p4pt',()=>new THREE.CircleGeometry(.005,10)),m(0xffffff));a.renderOrder=b.renderOrder=c.renderOrder=99;g.add(b,a,c);j.cena.add(j.cam);j.cam.add(g);g.position.z=-1;g.anel=a;return g}
function postoPasso(j,dt){const P=j.po,e=j.eixo(),R=j.rato;if(e.x||e.y){R.x=lim(R.x+e.x*dt*1.5,-1,1);R.y=lim(R.y+e.y*dt*1.7,-1,1)}R.dx=R.dy=0;
  const c=j.cam,k=1-Math.exp(-7*dt);P.sx=mix(P.sx||0,R.x,k);P.sy=mix(P.sy||0,R.y,k);P.coice=max(0,P.coice-dt*5);P.trem=max(0,P.trem-dt*1.5);
  c.position.copy(P.base);const t=P.trem*.05;c.rotation.set(P.pitch+P.sy*P.sobe+rd(-t,t),P.yaw-P.sx*P.vira+rd(-t,t),(P.rola||0)+rd(-t,t));const fv=P.fov-P.zoom*10;if(abs(j.camera.fov-fv)>.05){j.camera.fov=c.fov=fv;c.updateProjectionMatrix()}c.updateMatrixWorld();
  const r=j.raio().ray;P.o.copy(r.origin);P.d.copy(r.direction);const h=Math.tan(c.fov*PI/360);P.ret.position.set(R.x*h*c.aspect,R.y*h,-1);P.ret.scale.setScalar(1+P.coice*.6);
  P.arma.position.set(.36+R.x*.08,-.36+R.y*.05-P.coice*.02,-.75+P.coice*.12);P.arma.rotation.set(R.y*h*.75+P.coice*.18,-R.x*h*c.aspect*.75+.12,0);
  if(!j.acabou){const p=P.o.clone().addScaledVector(P.d,22);j.eu.dados[0]=N2(p.x);j.eu.dados[1]=N2(p.y);j.eu.dados[2]=N2(p.z)}
  P.boca.set(.3,-.24,-1.5).applyMatrix4(c.matrixWorld);
  for(const b of j.corpos)if(b.bot&&j.meu(b)&&b.mv){for(let i=0;i<3;i++)b.dados[i]=mix(b.dados[i],b.mv.getComponent(i),1-Math.exp(-6*dt))}}
const lugarDe=(j,c)=>V(c.flanco.x,0,c.flanco.z).applyAxisAngle(V(0,1,0),j.po.yaw).add(j.po.base).setY(j.po.chaoY+(j.po.extraY||0));
const boca=(j,c)=>c.eu?j.po.boca.clone():lugarDe(j,c).add(V(0,1.25,-.7));
function postoVe(j){const P=j.po;j.eu.malha.visible=false;if(j.eu.nome)j.eu.nome.visible=false;let k=0;for(const c of j.corpos){if(c.eu)continue;const m=c.malha,i=k++;if(!c.vivo){P.rets.tira(i);continue}const l=lugarDe(j,c);m.position.copy(l);c.nome?.position.set(l.x,l.y+2.2,l.z);const x=c.dados[0]||0,y=c.dados[1]||2,z=c.dados[2]||-20,dx=x-l.x,dz=z-l.z;m.rotation.set(0,atan2(-dx,-dz),0);if(m.p){const q=atan2(y-l.y-1.1,hypot(dx,dz));m.p.bd.rotation.x=PI/2+q+(c.golpe>j.t?.5:0);if(P.duas)m.p.be.rotation.x=PI/2+q}
    const d=hypot(x-P.base.x,y-P.base.y,z-P.base.z);P.rets.por(i,x,y,z,P.yaw,d*.022)}}
// Escolhe o alvo mais perto do centro da mira
function mirado(j,lista,folga=toque?1.5:1.12){let m=null,d=1e9;for(const a of lista){const k=raioEsf(j.po.o,j.po.d,a.p,a.r*folga);if(k!==null&&k<d){d=k;m=a}}return m&&{a:m,d,p:j.po.o.clone().addScaledVector(j.po.d,d)}}

// ===================================================================== 1. GALERIA DE TIRO
const pato=(c,b=0xff9f1c)=>()=>f.grupo([f.esfera(.5,c,{},9)],[f.esfera(.32,c,{},8),.38,.5],[f.cone(.13,.32,b,{},6),.78,.48,0,0,0,-PI/2],[f.cone(.22,.5,c,{},6),-.5,.18,0,0,0,.9],[f.esfera(.06,0x17110f,{},5),.52,.6,.24],[f.toro(.72,.05,0xffffff,{},16),.1,.15,-.08]);
const boneca=(o)=>()=>{const g=f.grupo([f.caixa(.8,1.1,.1,o.roupa),0,.55],[f.esfera(.32,0xffd9b0,{},9),0,1.35],[f.caixa(.95,.07,.5,o.chapeu),0,1.6],[f.cilindro(.22,.28,.34,o.chapeu),0,1.78],[f.caixa(.09,.09,.06,0x17110f),.12,1.42,.3],[f.caixa(.09,.09,.06,0x17110f),-.12,1.42,.3],[f.caixa(.08,.7,.08,0x8a5528),0,-.2]);
  if(o.bandido)g.add(...f.grupo([f.caixa(.5,.2,.1,0xff3b3b),0,1.22,.28],[f.caixa(.14,.14,.5,0x333a4a),.42,.8,.25],[f.toro(.3,.04,0xffffff),0,.6,.08],[f.esfera(.1,0xff3b3b,{},6),0,.6,.1]).children);
  else g.add(...f.grupo([f.cilindro(.03,.03,.5,0x3fa34d),.42,.85,.2],[f.esfera(.17,0xff6bb5,{},7),.42,1.15,.2],[f.esfera(.17,0x5fd46b,{},7),0,.75,.1]).children);return g};
const fantasma=()=>{const g=f.grupo([f.esfera(.6,0xffffff,{},10),0,.3],[f.cilindro(.6,.66,.7,0xffffff,{},10),0,-.1]);for(let i=0;i<5;i++)g.add(f.grupo([f.cone(.2,.4,0xffffff,{},5),cos(i*1.257)*.42,-.6,sin(i*1.257)*.42,PI]));g.add(f.grupo([f.esfera(.12,0x17110f,{},6),.2,.4,.52],[f.esfera(.12,0x17110f,{},6),-.2,.4,.52],[f.esfera(.13,0x17110f,{},6),0,.08,.58]));return g};
const morcego=()=>f.grupo([f.esfera(.35,0x7a55c9,{},8)],[f.cone(.12,.3,0x7a55c9,{},4),.16,.38],[f.cone(.12,.3,0x7a55c9,{},4),-.16,.38],[f.caixa(.8,.06,.45,0x5a3aa0),.62,.1,0,0,0,.35],[f.caixa(.8,.06,.45,0x5a3aa0),-.62,.1,0,0,0,-.35],[f.esfera(.08,0xffe93f,{brilho:1},5),.13,.08,.31],[f.esfera(.08,0xffe93f,{brilho:1},5),-.13,.08,.31]);
const barril=()=>f.grupo([f.cilindro(.45,.45,1,0xff3b3b,{},12),0,.5],[f.cilindro(.47,.47,.1,0x333a4a,{},12),0,.2],[f.cilindro(.47,.47,.1,0x333a4a,{},12),0,.8],[f.caixa(.5,.3,.05,0xffd23f),0,.5,.44]);
const trilho=s=>sin(s*.045)*5;
A.jogo({base:'p4galeria',cat:'Mira',tipo:'pontos',dur:45,fisica:false,seta:false,semPulo:true,botao:'Atirar',botao2:'Recarga',hudProprio:true,
 variacoes:[
 {id:'patos',nome:'Patos no parque',como:'Mire com o mouse (ou toque) e clique nos patos antes dos amigos. Dourado vale 5, pato-bomba tira 3. Cinco acertos seguidos dão bônus!',arma:'rolha',cad:.24,
  prep(j,M){j.ambiente('por',{raio:45,n:12});j.lt={pato:lote(j,'pato',pato(0xffd23f),110),ouro:lote(j,'patoo',pato(0xfff3a0,0xff5a5a),40),bomba:lote(j,'patob',()=>f.grupo(pato(0x3a3a48,0xff3b3b)(),[f.esfera(.14,0xff5a1a,{brilho:2},6),.3,.95],[f.cilindro(.03,.03,.25,0xffffff),.32,.82]),44)};
   const L=[];for(let r=0;r<3;r++)for(let t=.4;t<43;){const s=M(),fim=t>33,k=s<(fim?.3:.09)?'ouro':s<.28?'bomba':'pato',v=(3.2+r*.7+t*.05)*(k==='ouro'?1.5:1),X=8+r*1.7;L.push({t0:t,t1:t+2*X/v,k,r:.62,z:-10-r*2.6,y:1.05+r*1.35,X,v,l:r%2?1:-1});t+=max(.5,.95-t*.012)+M()*.5}
   const g=[[f.caixa(24,.3,7,0x9a5b28),0,-.15,-13],[f.caixa(30,9,.4,0x3a6fd0),0,4.5,-18],[f.caixa(.6,7,.6,0xffffff),-9.3,3.5,-9],[f.caixa(.6,7,.6,0xffffff),9.3,3.5,-9],[f.caixa(26,.5,1,0xc98a4b),0,-.1,-8.4]];
   for(let i=0;i<16;i++)g.push([f.caixa(1.4,.25,5,i%2?0xffffff:0xff4a4a),-10.5+i*1.4,6.9,-9.2,.35],[f.cone(.7,.9,i%2?0xffffff:0xff4a4a,{},4),-10.5+i*1.4,5.9,-6.9,PI]);
   for(let i=0;i<9;i++){const s=f.estrela(0xffe27a,.6);g.push([s,-8+i*2,6.4+sin(i*2)*.8,-17.7])}
   fixo(j,...g).castShadow=false;j.on=[0,1,2].map(r=>{const w=[];for(let i=0;i<24;i++)w.push([f.cilindro(.62,.62,.25,[0x2f8fe0,0x3fa4f0,0x66bcff][r],{},14),-11.5+i,.15+r*1.35,0,PI/2],[f.caixa(1,1+r*1.35,.22,[0x2f8fe0,0x3fa4f0,0x66bcff][r]),-11.5+i,-.3+r*.68,0]);const m=fixo(j,...w);m.position.z=-9.5-r*2.6;return m});return L},
  pose(j,a,t){a.p.set(a.l*(-a.X+a.v*t),a.y+sin(j.t*3+a.id)*.14,a.z);a.ry=a.l>0?0:PI;a.rz=sin(j.t*3+a.id)*.12},vale:a=>a.k==='ouro'?5:a.k==='bomba'?-3:1,
  quadro(j){j.on.forEach((m,i)=>{m.position.x=sin(j.t*1.6+i*2)*.6;m.position.y=sin(j.t*2.3+i)*.1});if(j.t>33&&!j.av1){j.av1=1;j.aviso('Maré de ouro!',2);j.som('poder')}},combo:true},
 {id:'faroeste',nome:'Duelo no faroeste',como:'Bandidos de papelão saltam das janelas: quanto mais rápido acertar, mais pontos. Não acerte quem segura flor! 6 rolhas; Shift ou E recarrega.',arma:'pistola',cad:.2,pente:6,
  prep(j,M){j.ambiente('deserto',{raio:42,n:20});j.lt={ban:lote(j,'band',boneca({roupa:0x5a4038,chapeu:0x2b1d18,bandido:1}),60),civ:lote(j,'civ',boneca({roupa:0x6fc3ff,chapeu:0xfff0c0}),26),che:lote(j,'chef',boneca({roupa:0xb02a2a,chapeu:0xffc926,bandido:1}),8)};
   const g=[],lug=[];const pred=(x,z,w,h,c)=>{g.push([f.caixa(w,h,3,c),x,h/2,z-1.6],[f.caixa(w+.6,1.1,.3,0x6b3f22),x,h+.3,z],[f.caixa(w,.18,1.8,0x8a5528),x,h*.52,z+.8]);for(const s of[-1,1])g.push([f.cilindro(.1,.1,h*.52,0x6b3f22),x+s*(w/2-.2),h*.26,z+1.6]);for(const s of[-1,1]){g.push([f.caixa(1.5,1.7,.1,0x2b1d18),x+s*w*.25,h*.76,z],[f.caixa(1.8,.16,.3,0xfff0c0),x+s*w*.25,h*.76-.9,z+.05]);lug.push([x+s*w*.25,h*.76-.75,z+.25])}g.push([f.caixa(1.6,2.2,.1,0x2b1d18),x,1.1,z]);lug.push([x,.3,z+.4])};
   pred(-7.2,-15,5.4,6,0xc9824b);pred(0,-17,6.4,7.2,0xb5533c);pred(7.2,-15,5.4,6,0x7f9a6b);
   for(const[x,z]of[[-4,-10],[4,-10],[0,-12]]){g.push([barril(),x,0,z],[barril(),x+.9,0,z-.2],[f.caixa(2.4,.9,.8,0x9a5b28),x+.4,.45,z+.1]);lug.push([x+.4,.75,z-.5])}
   g.push([f.caixa(3,.8,.1,0xffe0a0),0,6.3,-15.4]);fixo(j,...g);const s=f.placa('SALOON',3.4,.9,{fundo:'#6b3f22',cor:'#ffe0a0'});j.poe(s,0,6.35,-15.3);j.sp=[];
   for(let i=0;i<5;i++){const m=new THREE.Mesh(f.geo('p4bor',()=>new THREE.CircleGeometry(.2,9)),new THREE.MeshBasicMaterial({color:0xe23a2a,transparent:true,opacity:0,depthTest:false}));m.renderOrder=90;j.cam.add(m);j.sp.push(m)}
   const L=[],oc=lug.map(()=>0);let u=0;for(let t=1;t<43.5;){const n=t>30?3:t>14?2:1;for(let q=0;q<n;q++){let i=floor(M()*lug.length);while(oc[i]>t||i===u)i=(i+1)%lug.length;u=i;const s=M(),d=max(1.15,2.5-t*.03),k=s<.25?'civ':s>.93?'che':'ban';oc[i]=t+d+.5;L.push({t0:t+M()*.4,k,d,r:.62,b:lug[i]});L.at(-1).t1=L.at(-1).t0+d}t+=max(.9,1.6-t*.012)}return L},
  pose(j,a,t){const e=min(1,t/.16,(a.d-t)/.16);a.p.set(a.b[0],a.b[1]-1.4+1.4*e+.85,a.b[2]);a.dy=-.85;a.rz=sin(j.t*9+a.id)*.05;a.sy=max(.05,e)},vale(a,j){return a.k==='civ'?-4:(a.k==='che'?5:1)+floor(4*max(0,1-(j.t-a.t0)/a.d))},
  escapou(j,a){if(a.k==='civ')return;const m=j.sp[a.id%5];m.position.set(rd(-.45,.45),rd(-.28,.28),-1.05);m.scale.set(rd(.7,1.3),rd(.7,1.3),1);m.userData.a=j.t+1.6;j.som('agua')},
  quadro(j){for(const m of j.sp)m.material.opacity=lim(((m.userData.a||0)-j.t)/1.2,0,.85);if(j.t>30&&!j.av1){j.av1=1;j.aviso('O bando inteiro chegou!',2)}}},
 {id:'mansao',nome:'Mansão assombrada',como:'Segure o clique (ou espaço) para acender a lanterna e mantenha a luz no fantasma até capturar. A pilha acaba: solte para recarregar!',arma:'lanterna',cad:9,luz:true,
  prep(j,M){j.ambiente('noite',{raio:40,n:22,nevoa:26});j.sol.intensity=.7;for(const x of j.cena.children)if(x.isHemisphereLight)x.intensity=1.3;j.lt={fan:lote(j,'fan',fantasma,80,{luz:true,cor:true}),mini:lote(j,'fanm',()=>{const g=fantasma();g.scale.setScalar(.6);return f.grupo(g)},20,{luz:true,cor:true}),rei:lote(j,'fanr',()=>f.grupo(fantasma(),[f.cilindro(.4,.35,.3,0xffd23f,{brilho:.5},7),0,1]),4,{luz:true,cor:true})};
   const g=[[f.caixa(22,8,1,0x4a3d5c),0,4,-19],[f.caixa(24,.4,14,0x5a4038),0,-.2,-12],[f.caixa(5,.3,3,0x7a4a5a),0,3.6,-17.4],[f.cone(4,4,0x33283f,{},4),-8,10,-19,0,PI/4],[f.cone(4,4,0x33283f,{},4),8,10,-19,0,PI/4],[f.caixa(2.4,3.2,.2,0x2a1c22),0,1.6,-18.4]];
   for(const x of[-8,-4.6,4.6,8])for(const y of[2,5.6])g.push([f.caixa(1.7,2,.15,0x1c1830),x,y,-18.4],[f.caixa(.12,2,.2,0x8a7a9c),x,y,-18.35],[f.caixa(1.7,.12,.2,0x8a7a9c),x,y,-18.35]);
   for(const[x,z]of[[-6,-11],[6,-11],[-3,-14],[3.4,-14]])g.push([f.caixa(1.1,1.5,.3,0x7d8496),x,.75,z],[f.cilindro(.55,.55,.3,0x7d8496,{},12),x,1.5,z,PI/2]);
   for(let i=0;i<8;i++)g.push([f.cilindro(.16,.16,1.1,0x7a4a5a),-2.3+i*.65,4.2,-16.1]);fixo(j,...g);
   j.fac=new THREE.SpotLight(0xfff0c0,0,40,.13,.45,.6);j.cena.add(j.fac,j.fac.target);j.cone=new THREE.Mesh(f.geo('p4cone',()=>{const c=new THREE.ConeGeometry(1,1,20,1,true);c.translate(0,-.5,0);c.rotateX(PI/2);return c}),new THREE.MeshBasicMaterial({color:0xfff0c0,transparent:true,opacity:.1,side:2,depthWrite:false,blending:THREE.AdditiveBlending}));j.cena.add(j.cone);
   j.cones=j.outros().map(c=>{const m=new THREE.Mesh(j.cone.geometry,new THREE.MeshBasicMaterial({color:c.cor,transparent:true,opacity:.09,side:2,depthWrite:false,blending:THREE.AdditiveBlending}));j.cena.add(m);return[c,m]});j.pilha=1;
   const L=[];for(let t=.8;t<42;){const s=M(),k=t>30&&t<31.5?'rei':s<.2?'mini':'fan',d=k==='rei'?12:4+M()*2.5;L.push({t0:t,t1:t+d,d,k,r:k==='rei'?1.6:k==='mini'?.5:.75,ax:-6+M()*12,ay:1.5+M()*4.5,z:-9-M()*7,w:.5+M()*.7,q:M()*6,am:1.5+M()*2.5});t+=max(.55,1.1-t*.01)}return L},
  pose(j,a,t){const v=a.k==='mini'?1.9:1;a.p.set(a.ax*.8+sin(t*a.w*v+a.q)*a.am,a.ay+sin(t*a.w*v*1.7)*.8,a.z);if(a.luz>.2)a.p.x+=sin(j.t*40)*.06;a.s=(a.k==='rei'?2:1)*min(1,t*2,(a.d-t)*2)*(1-(a.luz||0)*.25);const q=floor(mix(62,255,min(1,(a.brilho||0))));a.cor=(q<<16)|(q<<8)|min(255,q+50)},
  vale:a=>a.k==='rei'?10:a.k==='mini'?5:3,
  quadro(j,dt,at){const P=j.po,on=segurando(j)&&j.pilha>0&&!j.seca;if(on){j.pilha-=dt/3.2;if(j.pilha<=0){j.seca=true;j.som('erro')}}else{j.pilha=min(1,j.pilha+dt/2);if(j.pilha>.35)j.seca=false}
   j.eu.dados[3]=on?1:0;j.fac.intensity=on?140:0;j.fac.position.copy(P.boca);j.fac.target.position.copy(P.o).addScaledVector(P.d,20);const cn=(m,o,p,v)=>{m.visible=v;if(!v)return;m.position.copy(o);m.lookAt(p);const l=20;m.scale.set(l*.13,l*.13,l)};cn(j.cone,P.boca,j.fac.target.position,on);for(const[c,m]of j.cones)cn(m,boca(j,c),V(c.dados[0],c.dados[1],c.dados[2]),c.vivo&&c.dados[3]>0);
   for(const a of at){a.brilho=max(0,(a.brilho||0)-dt*2.5);for(const c of j.corpos){if(!(c.dados[3]>0))continue;const o=c.eu?P.o:boca(j,c),d=c.eu?P.d:V(c.dados[0],c.dados[1],c.dados[2]).sub(o).normalize(),k=raioEsf(o,d,a.p,a.r*(c.eu?1:.6)+1);if(k===null)continue;a.brilho=min(1,a.brilho+dt*6);if(!j.meu(c))continue;a.cg??={};a.cg[c.id]=(a.cg[c.id]||0)+dt;if(c.eu)a.luz=a.cg[c.id]/(a.k==='rei'?2.6:a.k==='mini'?.6:.95);if(c.eu&&floor(a.luz*5)!==a.u5){a.u5=floor(a.luz*5);j.som(400+a.u5*90)}if(a.cg[c.id]>(a.k==='rei'?2.6:a.k==='mini'?.6:.95))j.g.pega(j,c,a)}
    if(!(j.eu.dados[3]>0))a.luz=max(0,(a.luz||0)-dt*.4)}j.extra='pilha '+'▮'.repeat(Math.ceil(j.pilha*6))+'▯'.repeat(6-Math.ceil(j.pilha*6))},
  robo(j,c,at,dt){c.pil=(c.pil??1);if(!c.al||c.al.fora||j.t>c.al.t1||c.lg>j.t+9){c.al=null;c.dados[3]=0;if(j.t>(c.prox||0)&&at.length){c.al=um(at);c.prox=j.t+rd(1.6,3.4)}return}c.mv=c.al.p.clone().add(V(sin(j.t*3+c.ordem)*.5,cos(j.t*2)*.4,0));c.dados[3]=1}},
 {id:'numeros',nome:'Contagem maluca',como:'Todos disputam o mesmo número! Acerte os cubos em ordem: 1, 2, 3… Errar trava sua arma e tira 1. Números terminados em 0 valem 5.',arma:'laser',cad:.18,numeros:true,
  prep(j,M){j.ambiente('neon',{raio:40,n:26});const g=[[f.cilindro(9,10,.6,0x2a1f55,{},24),0,-.3,-14]];for(let i=0;i<12;i++)g.push([f.caixa(.3,.3,14,i%2?0xff4fd8:0x35e0ff,{brilho:1}),-8+i*1.45,-.05,-14]);fixo(j,...g);j.sem=floor(M()*1e6);j.prx=1;j.cub=new Map;j.cores=[0xff5fa8,0x4dc8ff,0xffd23f,0x7ff07a,0xa98bff];return[]},
  quadro(j,dt){for(let n=j.prx;n<j.prx+7;n++)if(!j.cub.has(n)){const R=A.prng(j.sem+n*7919);R();R();const q=n%10===0,m=f.grupo(peca('cubo'+(q?0xffc926:j.cores[n%5]),()=>f.grupo([f.caixa(1.5,1.5,1.5,q?0xffc926:j.cores[n%5],{brilho:.15})],[f.caixa(1.62,.18,1.62,0xffffff),0,.72],[f.caixa(1.62,.18,1.62,0xffffff),0,-.72]))),t=f.texto(String(n),{alt:1.25,tam:90});t.position.z=.95;t.renderOrder=5;m.add(t);j.cena.add(m);j.cub.set(n,{n,m,p:V(),r:.95,nasce:j.t,t,b:[R()*6.28,.35+R()*.5,2+R()*4.5,1+R()*1.9,3+R()*1.4,R()<.5?-1:1,-11-R()*6]})}
   const v=1+max(0,j.t-15)*.035;j.fa=(j.fa||0)+dt*v;for(const[n,c]of j.cub){if(n<j.prx){j.some(c.m);c.t.material.map.dispose();c.t.material.dispose();j.cub.delete(n);continue}const b=c.b,k=b[0]+j.fa*b[1]*b[5];c.p.set(cos(k)*b[2]*1.15,b[4]+sin(k*1.3)*b[3],b[6]+sin(k)*1.5);c.m.position.copy(c.p);c.m.rotation.set(sin(j.t+n)*.2,sin(j.t*.8+n)*.35,0);c.m.scale.setScalar(min(1,(j.t-c.nasce)*4)*(n===j.prx&&j.t-j.ult>2.5?1+sin(j.t*8)*.12:1))}j.extra='procure o '+j.prx},
  atira(j,r){const m=mirado(j,[...j.cub.values()]);if(!m){tiroG(j,j.eu,j.po.o.clone().addScaledVector(j.po.d,30));return}tiroG(j,j.eu,m.p);if(m.a.n===j.prx)this.conta(j,j.eu,m.a.n);else{j.trava=j.t+.9;j.ponto(-1,m.p);j.aviso('Era o '+j.prx+'!',.8)}},
  conta(j,c,n){const q=j.cub.get(n);if(j.meu(c)){j.manda('n',[c.id,n]);marca(j,c,n%10===0?5:1,q?.p)}if(q){j.fagulhas(q.p,c.cor,18,7);j.onda(q.p,c.cor,2)}j.prx=max(j.prx,n+1);j.ult=j.t;if(!c.eu)j.som('tic')},
  robo(j,c){const a=j.cub.get(j.prx);if(!a)return;if(j.t-(j.ult||0)<.05||!c.prox)c.prox=j.t+rd(1.5,3.8);c.mv=a.p.clone().add(V(rd(-1,1),rd(-1,1),0));if(j.t>c.prox){tiroG(j,c,a.p);this.conta(j,c,j.prx)}}},
 {id:'trem',nome:'Trem da mina',como:'O trem não para! Atire nos morcegos (2) e no ouro (4); barril vermelho explode tudo em volta. Quebrem as pedras do trilho ou todos perdem 3.',arma:'rolha',cad:.17,dur:48,
  prep(j,M){j.ambiente('caverna',{raio:60,n:0,nevoa:20,terreno:false});j.lt={mor:lote(j,'morc',morcego,60),ouro:lote(j,'vag',()=>f.grupo([f.caixa(1,.6,.8,0x5a6378),0,-.2],[f.bloco20(.35,0xffc926,{brilho:.6}),.2,.2],[f.bloco20(.3,0xffc926,{brilho:.6}),-.2,.2,.1]),30),tnt:lote(j,'tnt',()=>f.grupo([barril(),0,-.5]),24),pedra:lote(j,'pedr',()=>f.grupo(f.pedra(1.7,0xa06a50),[f.pedra(.9,0xff5a3a),.5,.5,.3]),10),toupa:lote(j,'toupa',()=>f.grupo([f.esfera(1.6,0x7a5a48,{},12)],[f.esfera(.45,0xff8ab0,{},8),0,.1,1.6],[f.caixa(.35,.6,.12,0xffffff),0,-.6,1.45],[f.esfera(.16,0x17110f,{},6),.55,.55,1.35],[f.esfera(.16,0x17110f,{},6),-.55,.55,1.35],[f.cilindro(1.1,1.3,.7,0xffd23f,{},12),0,1.45],[f.esfera(.3,0xffffff,{brilho:1},8),0,1.5,1.15],[f.cone(.35,1,0xd9b08a,{},5),1.5,-.4,.9,1.3],[f.cone(.35,1,0xd9b08a,{},5),-1.5,-.4,.9,1.3]),1)};
   j.vel=6.4;const S=j.vel*48+60,g=[];for(let s=-6;s<S;s+=1.4)g.push([f.caixa(2.4,.12,.4,0x6b4a30),trilho(s),-.05,-s]);for(let s=-6;s<S;s+=2){const y=-Math.atan(.225*cos(s*.045));for(const l of[-.7,.7])g.push([f.caixa(.12,.14,2.1,0xb8bfcc),trilho(s)+l,.07,-s,0,y])}
   for(let s=6;s<S;s+=9){const x=trilho(s);g.push([f.caixa(.5,7,.5,0x8a5a34),x-6.6,3.5,-s],[f.caixa(.5,7,.5,0x8a5a34),x+6.6,3.5,-s],[f.caixa(14.4,.6,.6,0x9a683c),x,7,-s],[f.esfera(.25,0xffd98a,{brilho:2},6),x+(s%2?3:-3),6.4,-s])}
   for(let s=0;s<S;s+=3)for(const l of[-1,1]){const x=trilho(s)+l*(8.6+M()*2);g.push([f.pedra(3.6+M()*1.5,0x5a4f74),x,1+M()*5,-s]);if(M()<.35)g.push([f.cristal(um([0x7ff0dc,0xf58ad7,0xa98bff]),1+M()*1.6),x-l*2.4,.4,-s-M()*2,0,0,l*.3])}
   for(let s=0;s<S;s+=6)g.push([f.pedra(6,0x3f3757),trilho(s),10.6,-s]);const c=f.caixa(26,.3,S+20,0x4b4260);g.push([c,0,-.3,-S/2]);fixo(j,...g);j.cena.add(j.luzT=new THREE.PointLight(0xffc98a,60,26,1.2));
   const L=[],vai=(s,k,x,y,r,o={})=>{const t0=max(.2,(s-34)/j.vel),t1=(s-(k==='pedra'?3.4:4))/j.vel;L.push({t0,t1,k,s0:s,ax:x,ay:y,r,hp:k==='pedra'?4+j.corpos.length:1,...o})};
   for(let s=16;s<j.vel*36;s+=max(2.6,5.2-s*.012)){const q=M(),l=M()<.5?-1:1;if(q<.5)vai(s,'mor',l*(1+M()*4),2.2+M()*3.4,.6,{q:M()*6,am:1+M()*1.6});else if(q<.7)vai(s,'ouro',l*(2.6+M()*2.6),.7,.62);else if(q<.86){vai(s,'tnt',l*(2.6+M()*2),.55,.62);for(let i=0;i<2;i++)vai(s+M()*2,'mor',l*(3+M()*2),2+M()*2,.6,{q:i*3,am:.6})}else vai(s,'mor',0,3+M()*2,.6,{q:M()*6,am:4})}
   for(const s of[60,120,175,215])vai(s,'pedra',0,.8,1.2);L.push({t0:37,t1:48,k:'toupa',r:1.9,hp:1e9,s0:0,ax:0,ay:2.6});return L},
  pose(j,a,t){if(a.k==='toupa'){const s=j.dist+13+sin(j.t*.9)*2;a.p.set(trilho(s)+sin(j.t*1.7)*3.4,2.4+abs(sin(j.t*3))*1.5,-s);a.ry=j.po.yaw;a.s=min(1,t*2)*(a.bate>j.t?1.12:1);return}a.p.set(trilho(a.s0)+a.ax+(a.am?sin(j.t*1.9+a.q)*a.am:0),a.ay+(a.am?sin(j.t*2.7+a.q)*.5:0),-a.s0);a.ry=j.po.yaw;a.rz=a.am?sin(j.t*16+a.id)*.25:0;a.s=a.k==='pedra'?1+(a.bate>j.t?.12:0):1},
  vale:a=>a.k==='mor'?2:a.k==='ouro'?4:1,golpe(j,c,a){return a.k==='pedra'||a.k==='toupa'},
  acertou(j,c,a){if(a.k==='tnt'){j.explode(a.p,3.5);for(const b of j.al)if(b!==a&&!b.fora&&b.on&&b.k!=='toupa'&&b.k!=='pedra'&&b.p.distanceTo(a.p)<5.5)j.g.pega(j,c,b)}if(a.k==='pedra'){j.explode(a.p,2);marca(j,c,3,a.p)}},
  escapou(j,a){if(a.k==='pedra'){j.explode(a.p,2.5);j.po.trem=1.2;j.aviso('Bateu na pedra! −3',1.4);for(const c of j.corpos)if(j.meu(c))marca(j,c,-3,c.eu?null:undefined)}},
  antes(j){const s=j.dist=j.t*j.vel,P=j.po;P.base.set(trilho(s),2.5+sin(s*2)*.03,-s);P.yaw=-Math.atan(.225*cos((s+5)*.045));P.rola=-cos(s*.045)*.03;j.luzT.position.set(P.base.x,4,-s-7);if(j.t>36.5&&!j.av1){j.av1=1;j.aviso('A toupeira gigante! Atira tudo!',2.2);j.som('poder')}},assento:c=>f.grupo(peca('assento'+c,()=>f.grupo([f.caixa(1.3,.8,1.6,c),0,.35],[f.cilindro(.25,.25,1.5,0x333a4a),0,0,-.5,0,0,PI/2],[f.cilindro(.25,.25,1.5,0x333a4a),0,0,.5,0,0,PI/2])))}],
 cria(j){const g=j.g;j.ambienteOk=1;const L=g.prep(j,A.prng(j.int(1,1e9)));posto(j,{arma:g.arma,assento:g.assento,...g.posto});j.bl=balas(j,40);const ct={};L.forEach((a,i)=>{a.id=i;a.p=V();a.i=ct[a.k]=(ct[a.k]??-1)+1;a.hp??=1});j.al=L.filter(a=>a.i<j.lt[a.k].count);j.al.forEach((a,i)=>a.id=i);j.pronto=0;j.balas_=g.pente;j.seq=0;j.ult=0;j.luzTiro=0},
 pega(j,c,a){if(a.fora)return;const g=j.g,n=g.vale(a,j);a.fora=true;a.qt=j.t;if(j.meu(c)){j.manda('h',[c.id,a.id]);if(a.k!=='pedra')marca(j,c,n,a.p.clone());if(c.eu){if(n<0){j.seq=0;j.tremor(.6)}else if(g.combo&&++j.seq%5===0){j.ponto(3,a.p.clone().setY(a.p.y+1));j.aviso(j.seq+' seguidos! +3',1);j.som('poder')}if(n<0)j.explode(a.p,1.6)}}j.fagulhas(a.p,n<0?0xff3b3b:c.cor,14,6);if(!c.eu)j.som('tic');g.acertou?.(j,c,a)},
 bate(j,c,a,n=1){a.hp-=n;a.bate=j.t+.1;j.fagulhas(a.p.clone().add(V(rd(-1,1),rd(-1,1),1)),c.cor,6,5);if(j.meu(c)){if(a.k==='toupa')marca(j,c,1,c.eu?a.p.clone().add(V(rd(-1,1),1,0)):null);c.fb=(c.fb||0)+1;c.fa_=a;if(!c.fq||j.t>c.fq){c.fq=j.t+.35;j.manda('g',[c.id,a.id,c.fb]);c.fb=0}}if(a.hp<=0&&j.meu(c))this.pega(j,c,a)},
 evento(j,n,d,_,de){if(!Array.isArray(d))return;const c=j.corpo(d[0]);if(!c)return;if(n==='h'){const a=j.al[d[1]];if(a){tiroG(j,c,a.p,1);this.pega(j,c,a)}}else if(n==='g'){const a=j.al[d[1]];if(a){tiroG(j,c,a.p,1);a.hp-=lim(d[2]|0,0,9);a.bate=j.t+.1}}else if(n==='t')tiroG(j,c,V(+d[1]||0,+d[2]||0,+d[3]||0),1);else if(n==='n'&&j.g.numeros){const q=j.cub.get(d[1]);if(q)tiroG(j,c,q.p,1);j.g.conta(j,c,d[1]|0)}},
 passo(j,dt){const g=j.g,P=j.po;g.antes?.(j,dt);postoPasso(j,dt);const at=j.at=[];
  for(const a of j.al){const t=j.t-a.t0,L=j.lt[a.k];if(t<0)continue;if(a.fora){const q=(j.t-a.qt)/.45;if(q<1)L.por(a.i,a.p.x,a.p.y+(a.dy||0)*(1-q)+sin(q*PI)*.5,a.p.z,(a.ry||0)+q*4,(a.s||1)*(1-q),q*2);else if(a.on){L.tira(a.i);a.on=false}continue}if(j.t>=a.t1){if(a.on){L.tira(a.i);a.on=false;g.escapou?.(j,a)}continue}g.pose(j,a,t);a.on=true;L.por(a.i,a.p.x,a.p.y+(a.dy||0),a.p.z,a.ry||0,a.s||1,0,a.rz||0,(a.s||1)*(a.sy||1));if(a.cor!==undefined)L.pinta(a.i,a.cor);at.push(a)}
  g.quadro?.(j,dt,at);
  if(g.pente&&!j.acabou&&(j.aperta('acao2')||j.balas_<=0&&dispara(j))&&!(j.rec>j.t)&&j.balas_<g.pente){j.rec=j.t+.8;j.balas_=0;j.som('clique')}if(j.rec&&j.t>j.rec){j.rec=0;j.balas_=g.pente;j.som('tic')}
  if(!g.luz&&dispara(j)&&j.t>j.pronto&&!(j.trava>j.t)&&!j.rec){j.pronto=j.t+g.cad;P.coice=1;j.som('tiro');if(g.pente)j.balas_--;if(g.atira)g.atira(j);else{const m=mirado(j,at);if(m){tiroG(j,j.eu,m.p);if(g.golpe?.(j,j.eu,m.a))this.bate(j,j.eu,m.a);else this.pega(j,j.eu,m.a)}else{const p=P.o.clone().addScaledVector(P.d,18);tiroG(j,j.eu,p);j.seq=0;j.manda('t',[j.eu.id,N2(p.x),N2(p.y),N2(p.z)])}}}
  P.ret.anel.material.color.set(j.trava>j.t||j.rec?0x888888:j.eu.cor);
  for(const c of j.corpos)if(c.bot&&j.meu(c)){if(g.robo){g.robo(j,c,at,dt);continue}c.prox??=1+rd(1.5);if(c.al&&(c.al.fora||j.t>c.al.t1))c.al=null;if(!c.al&&j.t>c.prox-.5){const b=at.filter(a=>g.vale(a,j)>0);c.al=b.length?um(b):null;if(!c.al)c.prox=j.t+.6}if(c.al){c.mv=c.al.p.clone();if(j.t>c.prox){c.prox=j.t+rd(1,2.3);tiroG(j,c,c.al.p);if(Math.random()<.72){if(g.golpe?.(j,c,c.al))this.bate(j,c,c.al);else this.pega(j,c,c.al)}c.al=null}}}
  j.bl.passo(dt,b=>b.t>b.fim);
  j.placa(j.pontos+(j.pontos===1?' ponto':' pontos')+(g.pente?'  '+(j.rec?'recarregando…':'●'.repeat(j.balas_)+'○'.repeat(g.pente-j.balas_)):'')+(j.extra?'  '+j.extra:''))},
 desenha(j){postoVe(j)}});
function tiroG(j,c,p,rede){const o=boca(j,c),d=p.distanceTo(o),T=max(.05,d/95);if(rede){c.dados[0]=p.x;c.dados[1]=p.y;c.dados[2]=p.z}c.golpe=j.t+.12;j.bl.nova({p:o,v:p.clone().sub(o).divideScalar(T),fim:T,cor:c.cor,s:c.eu?.8:1.1})}
