// Base 3D dos minigames: cena, física, bonecos, câmera, controles, som e jogadores ao vivo.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const V3=THREE.Vector3, V=(x=0,y=0,z=0)=>new V3(x,y,z), lim=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,k)=>a+(b-a)*k;
const CORES=[0xffd23f,0x4db5ff,0xff6b5a,0x5fd46b,0xf58ad7,0xff9f1c,0x7ff0dc,0xa98bff,0xfff6ea,0x9be04a];
const AR=window.ARENA={THREE,V,lim,mix,CORES,jogos:{},ordem:[],casa:null,atual:null};
const prng=s=>()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/2**32;
const br=(n,c=1)=>Number(n).toFixed(c).replace('.',',');
AR.br=br;AR.prng=prng;

// ---- Registro dos jogos: um motor (base) e suas variações ----
const FMT={
  sobrevive:()=>v=>br(v)+' s vivo',
  chegada:()=>v=>v>1000?'chegou em '+br(2000-v,2)+' s':Math.floor(v/10)+'% do caminho',
  pontos:u=>v=>{const n=Math.round(v*10)/10;return String(n).replace('.',',')+' '+(Math.abs(n)===1?u[0]:u[1])},
  erro:u=>v=>'erro de '+br(-v)+' '+u[1],
  times:()=>v=>v>0?'time venceu por '+v:v<0?'time perdeu por '+-v:'empate'};
AR.jogo=b=>{for(const v of b.variacoes){const g={dur:45,tipo:'pontos',unid:['ponto','pontos'],bots:3,fisica:true,...b,...v,base:b.base,id:b.base+'_'+v.id};delete g.variacoes;
  if(AR.jogos[g.id])throw Error('id repetido: '+g.id);g.fmt??=FMT[g.tipo](g.unid);AR.jogos[g.id]=g;AR.ordem.push(g.id)}};

// ---- Desenho: um só renderizador para todos os jogos ----
let ren=null;
function renderer(){if(ren)return ren;ren=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});ren.setPixelRatio(escala());ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFShadowMap;ren.toneMapping=THREE.ACESFilmicToneMapping;ren.toneMappingExposure=1;ren.domElement.className='c3d';return ren}

// ---- Peças prontas ----
const MAT=new Map();
const mat=(cor,o={})=>{const k=cor+JSON.stringify(o);if(!MAT.has(k)){const{brilho,...r}=o;MAT.set(k,new THREE.MeshStandardMaterial({color:cor,flatShading:true,roughness:.75,metalness:.05,...(brilho?{emissive:cor,emissiveIntensity:brilho}:{}),...r}))}return MAT.get(k)};
const GEO=new Map();const geo=(k,f)=>{if(!GEO.has(k))GEO.set(k,f());return GEO.get(k)};
const malha=(g,cor,o)=>{const m=new THREE.Mesh(g,cor?.isMaterial?cor:mat(cor,o));m.castShadow=m.receiveShadow=true;return m};
const f=AR.f={mat,malha,geo,
  caixa:(w,h,d,cor,o)=>malha(geo(`c${w},${h},${d}`,()=>new THREE.BoxGeometry(w,h,d)),cor,o),
  esfera:(r,cor,o,n=12)=>malha(geo(`e${r},${n}`,()=>new THREE.SphereGeometry(r,n,Math.ceil(n*.7))),cor,o),
  bloco20:(r,cor,o)=>malha(geo(`i${r}`,()=>new THREE.IcosahedronGeometry(r,0)),cor,o),
  cilindro:(r1,r2,h,cor,o,n=14)=>malha(geo(`y${r1},${r2},${h},${n}`,()=>new THREE.CylinderGeometry(r1,r2,h,n)),cor,o),
  cone:(r,h,cor,o,n=10)=>malha(geo(`k${r},${h},${n}`,()=>new THREE.ConeGeometry(r,h,n)),cor,o),
  toro:(r,e,cor,o,n=20)=>malha(geo(`t${r},${e},${n}`,()=>new THREE.TorusGeometry(r,e,8,n)),cor,o),
  plano:(w,d,cor,o)=>{const m=malha(geo(`p${w},${d}`,()=>new THREE.PlaneGeometry(w,d)),cor,o);m.rotation.x=-Math.PI/2;return m},
  grupo:(...p)=>{const g=new THREE.Group();for(const x of p){if(Array.isArray(x)){const[m,a=0,b=0,c=0,rx=0,ry=0,rz=0]=x;m.position.set(a,b,c);m.rotation.set(rx,ry,rz);g.add(m)}else g.add(x)}return g},
  arvore(t=1,cor=0x3fa34d){const g=f.grupo([f.cilindro(.16,.24,1.1,0x7a4a2a,{},7),0,.55],[f.cone(1.05,1.5,cor,{},7),0,1.6],[f.cone(.8,1.3,cor,{},7),0,2.4],[f.cone(.5,1,cor,{},7),0,3.1]);g.scale.setScalar(t);return g},
  palmeira(t=1){const g=f.grupo([f.cilindro(.13,.22,3,0xa9743f,{},7),0,1.5]);for(let i=0;i<6;i++){const l=f.cone(.28,1.9,0x3db35a,{},4);l.position.set(Math.cos(i*1.05)*.8,2.95,Math.sin(i*1.05)*.8);l.rotation.set(Math.sin(i*1.05)*1.8,0,-Math.cos(i*1.05)*1.8);g.add(l)}g.scale.setScalar(t);return g},
  pedra:(t=1,cor=0x8b8f98)=>{const m=f.bloco20(.7,cor);m.scale.set(t*1.2,t*.8,t);m.rotation.y=t*7;return m},
  nuvem(t=1){const g=f.grupo([f.esfera(1,0xffffff,{},8)],[f.esfera(.75,0xffffff,{},8),1,-.1],[f.esfera(.7,0xffffff,{},8),-1,-.15],[f.esfera(.55,0xffffff,{},8),.4,.5]);g.scale.setScalar(t);g.traverse(m=>m.castShadow=false);return g},
  moeda(){const g=f.grupo([f.cilindro(.38,.38,.1,0xffc926,{metalness:.5,roughness:.3,brilho:.25},18),0,0,0,Math.PI/2]);return g},
  estrela(cor=0xffd23f,r=.5){const m=malha(geo('s'+r,()=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI/2,q=i%2?r*.45:r;s[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q)}return new THREE.ExtrudeGeometry(s,{depth:r*.3,bevelEnabled:false}).center()}),cor,{brilho:.4});return m},
  cristal:(cor=0x7ff0dc,t=1)=>{const m=malha(geo('oc',()=>new THREE.OctahedronGeometry(.5)),cor,{brilho:.45,roughness:.2});m.scale.set(t*.7,t*1.3,t*.7);return m},
  bomba:()=>f.grupo([f.esfera(.42,0x23232b,{roughness:.3})],[f.cilindro(.1,.1,.16,0x888888),0,.44],[f.esfera(.08,0xff7a1a,{brilho:2},6),0,.58]),
  caixote:(t=1)=>f.grupo([f.caixa(t,t,t,0xb9793f)],[f.caixa(t*1.04,t*.14,t*1.04,0x8a5528),0,t*.4],[f.caixa(t*1.04,t*.14,t*1.04,0x8a5528),0,-t*.4]),
  carro(cor=0xff4a4a){const r=()=>f.cilindro(.3,.3,.22,0x1b1b20,{},12),g=f.grupo([f.caixa(1.2,.42,2.2,cor),0,.5],[f.caixa(1,.4,1.05,0x9fd8ff,{roughness:.2}),0,.88,.1],[f.caixa(.96,.08,1,cor),0,1.1,.1],[f.caixa(.22,.14,.06,0xfff3b0,{brilho:1}),.38,.55,-1.12],[f.caixa(.22,.14,.06,0xfff3b0,{brilho:1}),-.38,.55,-1.12]);g.rodas=[];for(const[x,z]of[[.62,-.7],[-.62,-.7],[.62,.7],[-.62,.7]]){const w=r();w.rotation.z=Math.PI/2;w.position.set(x,.3,z);g.add(w);g.rodas.push(w)}return g},
  nave(cor=0x4db5ff){return f.grupo([f.cone(.45,1.7,cor,{},8),0,0,0,-Math.PI/2],[f.caixa(2,.08,.7,0xe6e9f2),0,0,.35],[f.esfera(.28,0x9fd8ff,{roughness:.1},8),0,.22,-.1],[f.cilindro(.2,.26,.3,0x444a5a,{},8),0,0,.95,Math.PI/2])},
  barco(cor=0xff6b5a){return f.grupo([f.caixa(1.3,.5,2.4,cor),0,.1],[f.cone(.66,1,cor,{},4),0,.1,-1.6,-Math.PI/2,Math.PI/4],[f.caixa(1.1,.1,2.2,0xf2d7a6),0,.38],[f.caixa(.7,.5,.6,0xffffff),0,.65,.5])},
  casa(cor=0xffd9a0,t=1){const g=f.grupo([f.caixa(2.4,1.8,2.4,cor),0,.9],[f.cone(2.1,1.3,0xc9473b,{},4),0,2.45,0,0,Math.PI/4],[f.caixa(.6,1.1,.1,0x6b3f22),0,.55,1.22],[f.caixa(.5,.5,.1,0x9fd8ff,{brilho:.3}),.75,1.1,1.22]);g.scale.setScalar(t);return g},
  predio(w=3,h=8,cor=0x5a6378){const g=f.grupo([f.caixa(w,h,w,cor),0,h/2]);for(let y=1;y<h-.5;y+=1.3){const j=f.caixa(w*.8,.5,w+.06,0xffe9a0,{brilho:.5});j.position.y=y;j.castShadow=false;g.add(j)}return g},
  bandeira(cor=0xff3b3b,h=3){return f.grupo([f.cilindro(.06,.06,h,0xeeeeee,{},6),0,h/2],[f.caixa(1.1,.7,.05,cor),.58,h-.4])},
  cogumelo(cor=0xff4a4a,t=1){const g=f.grupo([f.cilindro(.25,.32,.7,0xfff0d8,{},9),0,.35],[f.esfera(.7,cor,{},10),0,.8],[f.esfera(.14,0xffffff,{},6),.4,1.2,.35],[f.esfera(.14,0xffffff,{},6),-.35,1.25,.3]);g.children[1].scale.y=.65;g.scale.setScalar(t);return g},
  bau:()=>f.grupo([f.caixa(1.2,.6,.8,0x9a5b28),0,.3],[f.cilindro(.4,.4,1.2,0xb56d32,{},10),0,.6,0,0,0,Math.PI/2],[f.caixa(.22,.3,.1,0xffc926,{brilho:.3}),0,.55,.42]),
  galinha(){return f.grupo([f.esfera(.42,0xffffff,{},9),0,.5],[f.esfera(.24,0xffffff,{},8),0,.98,-.3],[f.cone(.08,.22,0xff9f1c,{},5),0,.96,-.6,-Math.PI/2],[f.caixa(.06,.16,.18,0xff3b3b),0,1.22,-.3],[f.cilindro(.03,.03,.25,0xff9f1c,{},5),.13,.1],[f.cilindro(.03,.03,.25,0xff9f1c,{},5),-.13,.1])},
  foguete(cor=0xff5a5a){return f.grupo([f.cilindro(.5,.5,1.8,0xf4f4f8,{},12),0,1.2],[f.cone(.5,.9,cor,{},12),0,2.55],[f.esfera(.2,0x4db5ff,{brilho:.4},8),0,1.6,.45],[f.caixa(.1,.7,.6,cor),.55,.55],[f.caixa(.1,.7,.6,cor),-.55,.55],[f.caixa(.6,.7,.1,cor),0,.55,-.55])},
  texto(t,{cor='#fff6ea',fundo='',tam=64,alt=.6}={}){const c=document.createElement('canvas'),x=c.getContext('2d'),fo=`800 ${tam}px Rubik,sans-serif`;x.font=fo;c.width=Math.ceil(x.measureText(t).width)+tam*.6;c.height=Math.ceil(tam*1.4);x.font=fo;x.textAlign='center';x.textBaseline='middle';if(fundo){x.fillStyle=fundo;x.beginPath();x.roundRect(0,0,c.width,c.height,tam*.35);x.fill()}else{x.lineWidth=tam*.16;x.lineJoin='round';x.strokeStyle='#17110f';x.strokeText(t,c.width/2,c.height/2)}x.fillStyle=cor;x.fillText(t,c.width/2,c.height/2);const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthWrite:false}));s.scale.set(alt*c.width/c.height,alt,1);return s},
  // Quadro com texto, para parede ou chão
  placa(t,w=2,h=1,{cor='#17110f',fundo='#ffd23f'}={}){const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const x=c.getContext('2d');x.fillStyle=fundo;x.fillRect(0,0,512,c.height);x.fillStyle=cor;x.textAlign='center';x.textBaseline='middle';let z=c.height*.7;x.font=`800 ${z}px Rubik,sans-serif`;const m=x.measureText(t).width;if(m>470)z*=470/m;x.font=`800 ${z}px Rubik,sans-serif`;x.fillText(t,256,c.height/2);const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tx,side:THREE.DoubleSide}))},
  // Boneco articulado, com a foto do jogador na cabeça
  boneco(cor,rosto){const pele=mat(cor),esc=mat(new THREE.Color(cor).multiplyScalar(.62).getHex()),g=new THREE.Group(),P=(w,h,d,m,x,y,z)=>{const p=new THREE.Group(),b=malha(geo(`c${w},${h},${d}`,()=>new THREE.BoxGeometry(w,h,d)),m);b.position.y=-h/2;p.position.set(x,y,z);p.add(b);g.add(p);return p};
    const corpo=f.caixa(.62,.62,.4,pele);corpo.position.y=.82;g.add(corpo);const cab=f.caixa(.66,.6,.6,pele);cab.position.y=1.44;g.add(cab);
    if(rosto){const r=new THREE.Mesh(geo('ros',()=>new THREE.PlaneGeometry(.58,.54)),new THREE.MeshBasicMaterial({map:rosto,transparent:true}));r.position.set(0,1.44,-.306);r.rotation.y=Math.PI;g.add(r);const c=r.clone();c.position.z=.306;c.rotation.y=0;c.scale.setScalar(.8);g.add(c)}else for(const x of[-.15,.15]){const o=f.caixa(.1,.16,.04,0x17110f);o.position.set(x,1.46,-.31);g.add(o)}
    g.p={corpo,cab,be:P(.2,.56,.24,esc,-.42,1.1,0),bd:P(.2,.56,.24,esc,.42,1.1,0),pe:P(.25,.52,.28,esc,-.17,.52,0),pd:P(.25,.52,.28,esc,.17,.52,0)};return g}};

// ---- Cenários: céu, névoa, luz e enfeites em volta ----
const TEMAS={campo:[0x6ec6ff,0xd8f3ff,0x6cc04a,1,'arvores'],floresta:[0x4aa3a0,0xcdeee0,0x3f8f46,.9,'arvores'],deserto:[0xffb35c,0xffe8b8,0xe8bf73,1.1,'pedras'],neve:[0x9cc9f0,0xf2f8ff,0xf4f8ff,1,'pinheiros'],praia:[0x43b7f0,0xd9f6ff,0xf3dc9c,1.1,'palmeiras'],
  lava:[0x2b0d12,0x7a1f14,0x4a2a26,.75,'pedras'],caverna:[0x120f1c,0x2b2440,0x4b4560,.7,'cristais'],noite:[0x0c1330,0x2c3a72,0x35506a,.65,'arvores'],neon:[0x0b0620,0x3a1466,0x1c1336,.7,'neon'],espaco:[0x04040f,0x15123a,0x3b3f5c,.85,'estrelas'],
  cidade:[0x7db8e8,0xe6eef5,0x6b7280,1,'predios'],doce:[0xff9fd0,0xffeaf6,0xffc1e0,1.05,'doces'],agua:[0x2e9be6,0xbfeaff,0x2a86c9,1.05,'nuvens'],por:[0xff7043,0xffd9a0,0xb0794a,.95,'nuvens'],estadio:[0x274690,0x9cc3ff,0x3fae49,1.05,'torcida'],ceu:[0x4aa8ff,0xe4f5ff,0xffffff,1.05,'nuvens']};

const SOM={pulo:[[420,.08],[640,.1,.05]],moeda:[[988,.07],[1319,.14,.06]],ponto:[[660,.08],[880,.12,.07]],erro:[[180,.25,0,'sawtooth']],bate:[[110,.16,0,'sawtooth'],[70,.2,.03,'square']],tiro:[[900,.05],[300,.08,.03]],tic:[[1000,.04]],vitoria:[[523,.12],[659,.12,.1],[784,.12,.2],[1047,.25,.3]],queda:[[500,.1],[350,.12,.09],[200,.2,.2]],poder:[[330,.07],[494,.07,.06],[659,.07,.12],[988,.14,.18]],clique:[[600,.05]]};

// ---- Entrada: teclado, mouse e toque ----
const NOMES={KeyW:'cima',ArrowUp:'cima',KeyS:'baixo',ArrowDown:'baixo',KeyA:'esq',ArrowLeft:'esq',KeyD:'dir',ArrowRight:'dir',Space:'acao',KeyJ:'acao',ShiftLeft:'acao2',ShiftRight:'acao2',KeyK:'acao2',KeyE:'acao2'};
const digita=e=>e.target?.matches?.('input,textarea');
addEventListener('keydown',e=>{const j=AR.atual;if(!j||digita(e)||e.ctrlKey||e.metaKey||e.altKey)return;const n=NOMES[e.code]||(/^Digit[1-9]$/.test(e.code)?e.code.slice(5):/^Key/.test(e.code)?e.code.slice(3):'');if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();if(!n)return;if(!e.repeat)j.novas.add(n);j.teclas.add(n);if(n==='acao'||n==='acao2'||n.length===1)return;j.stick=null});
addEventListener('keyup',e=>{const j=AR.atual,n=NOMES[e.code]||(/^Digit/.test(e.code)?e.code.slice(5):e.code.slice(3));if(j)j.teclas.delete(n)});
addEventListener('blur',()=>AR.atual?.teclas.clear());
document.addEventListener('mousemove',e=>{const j=AR.atual;if(j&&document.pointerLockElement===ren?.domElement){j.rato.dx+=e.movementX;j.rato.dy+=e.movementY}});
const toque=()=>matchMedia('(pointer:coarse)').matches;
const HTML=g=>`<div class="a3"><div class="a3h"><b class="a3p"></b><span class="a3l"></span></div><div class="a3m"></div><button class="a3f" type="button" aria-label="Tela cheia">⛶</button>${toque()?`<div class="a3s"><i></i></div><div class="a3b"><button type="button" data-b="acao2">${g.botao2||'B'}</button><button type="button" data-b="acao">${g.botao||'A'}</button></div>`:''}</div>`;

// ---- Uma partida ----
function cria(el,g,op){
  const R=renderer(),cena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(55,16/9,.1,400),rand=prng(op.seed);rand();rand();
  const j={g,v:g,THREE,V,f,lim,mix,cena,cam,R:rand,rand:(a=1,b)=>b===undefined?rand()*a:a+rand()*(b-a),int:(a,b)=>a+Math.floor(rand()*(b-a+1)),sorteia:a=>a[Math.floor(rand()*a.length)],embaralha:a=>{a=[...a];for(let i=a.length;i>1;){const k=Math.floor(rand()*i--);[a[i],a[k]]=[a[k],a[i]]}return a},
    t:0,dur:g.dur,treino:op.treino,rid:op.rid,pontos:0,acabou:false,corpos:[],solidos:[],queda:-14,op:{vel:7,acel:55,freio:45,ar:.55,pulo:9,grav:24,...g.op},camera:{modo:'segue',dist:10,alt:7,olha:1,suave:6,giro:0,fov:55,...g.camera},yaw:0,pitch:.15,
    teclas:new Set,novas:new Set,rato:{x:0,y:0,dx:0,dy:0,baixo:false,clicou:false,soltou:false},stick:null,limpar:[],fx:[],saldo:[0,0],dado:{}};
  const hud=el.querySelector('.a3'),qp=hud.querySelector('.a3p'),ql=hud.querySelector('.a3l'),qm=hud.querySelector('.a3m');hud.prepend(R.domElement);
  const cv=R.domElement;
  // Controles
  const NDC=e=>{const r=cv.getBoundingClientRect();j.rato.x=(e.clientX-r.left)/r.width*2-1;j.rato.y=1-(e.clientY-r.top)/r.height*2};let ult=null;
  cv.onpointerdown=e=>{e.preventDefault();document.activeElement?.blur?.();NDC(e);ult=[e.clientX,e.clientY];j.rato.baixo=j.rato.clicou=true;try{cv.setPointerCapture(e.pointerId)}catch{}if(['primeira','ombro'].includes(j.camera.modo)&&e.pointerType==='mouse'&&document.pointerLockElement!==cv)cv.requestPointerLock?.()?.catch?.(()=>{})};
  cv.onpointermove=e=>{if(document.pointerLockElement===cv)return;NDC(e);if(ult&&j.rato.baixo){j.rato.dx+=(e.clientX-ult[0])*1.6;j.rato.dy+=(e.clientY-ult[1])*1.6}ult=[e.clientX,e.clientY]};
  cv.onpointerup=cv.onpointercancel=()=>{j.rato.baixo=false;j.rato.soltou=true};cv.oncontextmenu=e=>e.preventDefault();
  hud.querySelector('.a3f').onclick=()=>{const t=AR.casa.tela?.()||hud;document.fullscreenElement?document.exitFullscreen():t.requestFullscreen?.().catch(()=>{})};
  const st=hud.querySelector('.a3s');if(st){const b=st.firstElementChild,mv=e=>{const r=st.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2),m=Math.max(1,Math.hypot(x,y));if(!j.stick){}j.stick={x:x/m,y:-y/m};b.style.transform=`translate(${x/m*34}px,${y/m*34}px)`;for(const[n,c]of[['dir',x>.5],['esq',x<-.5],['cima',y<-.5],['baixo',y>.5]]){if(c&&!j.teclas.has('_'+n)){j.novas.add(n);j.teclas.add('_'+n)}else if(!c)j.teclas.delete('_'+n)}};
    st.onpointerdown=e=>{e.preventDefault();st.setPointerCapture(e.pointerId);mv(e)};st.onpointermove=e=>{if(st.hasPointerCapture(e.pointerId))mv(e)};st.onpointerup=st.onpointercancel=()=>{j.stick=null;b.style.transform='';for(const n of['dir','esq','cima','baixo'])j.teclas.delete('_'+n)};
    for(const q of hud.querySelectorAll('[data-b]')){q.onpointerdown=e=>{e.preventDefault();q.setPointerCapture(e.pointerId);j.novas.add(q.dataset.b);j.teclas.add(q.dataset.b)};q.onpointerup=q.onpointercancel=()=>j.teclas.delete(q.dataset.b)}}
  j.segura=n=>!j.acabou&&(j.teclas.has(n)||j.teclas.has('_'+n));j.aperta=n=>!j.acabou&&j.novas.has(n);
  j.eixo=()=>{if(j.acabou)return{x:0,y:0};if(j.stick)return j.stick;const h=n=>j.teclas.has(n)?1:0,x=h('dir')-h('esq'),y=h('cima')-h('baixo'),m=Math.hypot(x,y)||1;return{x:x/m,y:y/m}};
  j.direcao=()=>{const a=j.eixo(),g=['primeira','ombro'].includes(j.camera.modo)?j.yaw:j.camera.giro,s=Math.sin(g),c=Math.cos(g);return V(a.x*c-a.y*s,0,-a.x*s-a.y*c)};
  const ray=new THREE.Raycaster();j.raio=()=>{ray.setFromCamera(new THREE.Vector2(j.camera.modo==='primeira'||j.camera.modo==='ombro'?0:j.rato.x,j.camera.modo==='primeira'||j.camera.modo==='ombro'?0:j.rato.y),cam);return ray};
  j.noPlano=(y=0)=>{const r=j.raio().ray,k=(y-r.origin.y)/r.direction.y;return k>0&&k<500?r.origin.clone().addScaledVector(r.direction,k):null};
  j.mira=(objs,fundo=true)=>j.raio().intersectObjects(objs,fundo)[0]||null;
  // Som e efeitos
  j.som=(n,vol=1)=>{if(j.mudo)return;if(n==='explode'||n==='vento'||n==='agua'){const a=AR.casa.audio?.();if(!a)return;const d=n==='explode'?.5:.3,b=a.createBuffer(1,a.sampleRate*d,a.sampleRate),c=b.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=(Math.random()*2-1)*(1-i/c.length)**2;const s=a.createBufferSource(),q=a.createBiquadFilter(),v=a.createGain();q.frequency.value=n==='explode'?500:n==='agua'?1400:2600;v.gain.value=.28*vol;s.buffer=b;s.connect(q).connect(v).connect(a.destination);s.start();return}if(typeof n==='number')return AR.casa.beep(n,.1);for(const[h,d,at,ty]of SOM[n]||[])AR.casa.beep(h,d,at,ty)};
  j.aviso=(t,s=1.6)=>{qm.textContent=t;qm.style.animation='none';qm.offsetWidth;qm.style.animation='';j._av=j.t+s};
  let hudT='';j.placa=t=>{t=String(t);if(t!==hudT)qp.textContent=hudT=t};
  const pg=geo('fag',()=>new THREE.TetrahedronGeometry(.13));
  j.fagulhas=(p,cor=0xffd23f,n=14,fo=6)=>{if(j.mudo&&!j.foto)return;n=Math.min(n,60);if(j.fx.length>24)return;const m=new THREE.InstancedMesh(pg,new THREE.MeshBasicMaterial({color:cor,transparent:true}),n),q=[];for(let i=0;i<n;i++)q.push([p.x,p.y,p.z,(Math.random()-.5)*fo*2,Math.random()*fo*1.3,(Math.random()-.5)*fo*2]);m.frustumCulled=false;cena.add(m);const M=new THREE.Matrix4();j.fx.push({m,ate:j.t+.8,passo(dt,k){q.forEach((a,i)=>{a[4]-=14*dt;a[0]+=a[3]*dt;a[1]+=a[4]*dt;a[2]+=a[5]*dt;M.makeScale(k,k,k).setPosition(a[0],a[1],a[2]);m.setMatrixAt(i,M)});m.instanceMatrix.needsUpdate=true}})};
  j.onda=(p,cor=0xffffff,r=3)=>{const m=new THREE.Mesh(geo('onda',()=>new THREE.RingGeometry(.8,1,28)),new THREE.MeshBasicMaterial({color:cor,transparent:true,side:THREE.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.copy(p);cena.add(m);j.fx.push({m,ate:j.t+.5,vida:.5,passo(dt,k){m.scale.setScalar(Math.max(.01,r*(1-k)));m.material.opacity=k}})};
  j.explode=(p,r=3)=>{j.fagulhas(p,0xff8a1c,26,r*2.6);j.onda(p.clone().setY(p.y+.1),0xffd23f,r);const m=new THREE.Mesh(geo('exp',()=>new THREE.IcosahedronGeometry(1,1)),new THREE.MeshBasicMaterial({color:0xffb040,transparent:true}));m.position.copy(p);cena.add(m);j.fx.push({m,ate:j.t+.35,vida:.35,passo(dt,k){m.scale.setScalar(r*(1-k*.7));m.material.opacity=k}});j.tremor(.35);j.som('explode')};
  j.flutua=(p,t,cor='#ffd23f')=>{if(j.fx.length>30)return;const m=f.texto(t,{cor,alt:.7});m.position.copy(p);m.position.y+=1.6;cena.add(m);j.fx.push({m,ate:j.t+.9,passo(dt,k){m.position.y+=dt*1.6;m.material.opacity=Math.min(1,k*2)}})};
  let trem=0;j.tremor=x=>trem=Math.max(trem,x);
  j.some=o=>{o?.parent?.remove(o)};
  j.poe=(m,x=0,y=0,z=0)=>{m.position.set(x,y,z);cena.add(m);return m};
  // Física: caixas (podem girar em Y e se mover) e bonecos cilíndricos
  j.solido=(m,w,h,d,o={})=>{const s={m,w:w/2,h:h/2,d:d/2,on:true,px:m.position.x,py:m.position.y,pz:m.position.z,pr:m.rotation.y,dx:0,dy:0,dz:0,dr:0,...o};j.solidos.push(s);m.solido=s;return s};
  j.bloco=(x,y,z,w,h,d,cor=0x8a94a6,o={})=>{const{solido,...mo}=o,m=f.caixa(w,h,d,cor,mo);j.poe(m,x,y,z);j.solido(m,w,h,d,solido);return m};
  j.tiraSolido=m=>{j.solidos=j.solidos.filter(s=>s.m!==m)};
  j.chao=(w,d,cor=0x6cc04a,y=0)=>j.bloco(0,y-.5,0,w,1,d,cor);
  j.ambiente=(tema='campo',o={})=>{const[a,b,c,luz,enf]=TEMAS[tema]||TEMAS.campo;const s=new THREE.Mesh(new THREE.SphereGeometry(300,16,12),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new THREE.Color(a)},b:{value:new THREE.Color(b)}},vertexShader:'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float h;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.05,.55,h)),1.);\n#include <colorspace_fragment>\n}'}));cena.add(s);j.ceu=s;
    cena.fog=new THREE.Fog(b,o.nevoa??55,(o.nevoa??55)*3.2);cena.add(new THREE.HemisphereLight(b,c,1.05*luz));const sol=new THREE.DirectionalLight(0xfff1d6,2.1*luz);sol.position.set(14,26,12);sol.castShadow=true;sol.shadow.mapSize.set(1024,1024);const q=o.sombra||26;Object.assign(sol.shadow.camera,{left:-q,right:q,top:q,bottom:-q,near:1,far:90});sol.shadow.bias=-.002;cena.add(sol,sol.target);j.sol=sol;if(AR.nivel()>=2)sol.castShadow=false;j.corChao=c;
    if(o.enfeite===false)return;const r0=o.raio||32,y0=o.y??0,n=o.n??26,r=prng(77);const mk={arvores:()=>f.arvore(1+r()*1.3,r()<.5?0x3fa34d:0x57b84f),pinheiros:()=>f.arvore(1+r()*1.4,0xdff0fa),palmeiras:()=>f.palmeira(1+r()*.7),pedras:()=>f.pedra(1+r()*3,tema==='lava'?0x3a2422:0xc79055),cristais:()=>f.cristal([0x7ff0dc,0xa98bff,0xf58ad7][Math.floor(r()*3)],2+r()*4),neon:()=>f.predio(2+r()*3,5+r()*14,0x261a4d),estrelas:()=>f.bloco20(.3+r()*2.2,[0x8b7fd6,0x5a6fb8,0xb8885a][Math.floor(r()*3)]),predios:()=>f.predio(4+r()*3,8+r()*16,[0x8793a8,0xa88f7f,0x6f86a8][Math.floor(r()*3)]),doces:()=>r()<.5?f.cogumelo(CORES[Math.floor(r()*10)],1.5+r()*2):f.arvore(1+r(),0xff8ac4),nuvens:()=>f.nuvem(1.5+r()*3),torcida:()=>f.caixa(1.4,1.2+r(),1.4,CORES[Math.floor(r()*10)])}[enf];
    for(let i=0;i<n;i++){const m=mk(),g=i/n*6.283+r()*.2,q=r0+r()*r0*.8,ar=enf==='nuvens'||enf==='estrelas';m.position.set(Math.cos(g)*q,ar?y0-8+r()*22:y0,Math.sin(g)*q);m.traverse(x=>x.castShadow=false);cena.add(m)}
    if(!['nuvens','estrelas'].includes(enf)&&o.terreno!==false){const p=f.plano(600,600,c);p.position.y=y0-.06;p.castShadow=false;cena.add(p)}};
  const col=(c,s)=>{ // empurra o boneco para fora da caixa
    const m=s.m,cs=Math.cos(m.rotation.y),sn=Math.sin(m.rotation.y),dx=c.pos.x-m.position.x,dz=c.pos.z-m.position.z,lx=dx*cs-dz*sn,lz=dx*sn+dz*cs,topo=m.position.y+s.h,base=m.position.y-s.h;
    if(Math.abs(lx)>s.w+c.r||Math.abs(lz)>s.d+c.r||c.pos.y>=topo+.02||c.pos.y+c.h<=base)return;
    const qx=lim(lx,-s.w,s.w),qz=lim(lz,-s.d,s.d),ex=lx-qx,ez=lz-qz,e2=ex*ex+ez*ez;if(e2>c.r*c.r)return;
    const sobe=topo-c.pos.y;if(s.fantasma){s.toca?.(c);return}
    if((c.vel.y<=.01+(s.dy>0?s.dy*60:0))&&sobe<=Math.max(.45,-c.vel.y*.035+.12)){c.pos.y=topo;if(c.vel.y<0)c.vel.y=s.mola?s.mola:0;if(s.mola)j.som('pulo');else{c.chao=true;c.sobre=s}s.toca?.(c);return}
    if(s.passa)return; // plataforma que só segura por cima
    if(c.vel.y>0&&c.pos.y+c.h-base<.35&&c.pos.y+c.h*.6<base){c.pos.y=base-c.h;c.vel.y=0;return}
    let nx,nz,p;if(e2>1e-8){const e=Math.sqrt(e2);nx=ex/e;nz=ez/e;p=c.r-e}else{const a=s.w-Math.abs(lx),b=s.d-Math.abs(lz);if(a<b){nx=Math.sign(lx)||1;nz=0;p=a+c.r}else{nx=0;nz=Math.sign(lz)||1;p=b+c.r}}
    const wx=nx*cs+nz*sn,wz=-nx*sn+nz*cs;c.pos.x+=wx*p;c.pos.z+=wz*p;const vn=c.vel.x*wx+c.vel.z*wz;if(vn<0){c.vel.x-=wx*vn;c.vel.z-=wz*vn}c.parede=s;s.toca?.(c)};
  j.anda=(c,d,dt,o=j.op)=>{const a=(c.chao?1:o.ar)*(d.lengthSq()>.01?o.acel:o.freio)*(c.escorrega??1),kx=d.x*o.vel*(c.rapidez??1)-c.vel.x,kz=d.z*o.vel*(c.rapidez??1)-c.vel.z,m=Math.hypot(kx,kz),t=c.tonto>j.t?.08:1;if(m>0){const q=Math.min(1,a*t*dt/m);c.vel.x+=kx*q;c.vel.z+=kz*q}if(d.lengthSq()>.01)c.ry=gira(c.ry,Math.atan2(-d.x,-d.z),dt*14)};
  j.pula=(c,v=j.op.pulo)=>{if(c.chao||j.t-(c.saiu??-9)<.1){c.vel.y=v;c.chao=false;c.saiu=-9;if(c.eu)j.som('pulo');return true}return false};
  j.cai=(c,dt,grav=j.op.grav)=>{if(c.sobre&&c.chao){const s=c.sobre;if(s.on){const x=c.pos.x-s.m.position.x,z=c.pos.z-s.m.position.z,a=s.dr;c.pos.x+=s.dx+(a?x*(Math.cos(a)-1)+z*Math.sin(a):0);c.pos.z+=s.dz+(a?z*(Math.cos(a)-1)-x*Math.sin(a):0);c.pos.y+=s.dy;c.ry+=a}}
    const era=c.chao;c.vel.y-=grav*dt;c.pos.addScaledVector(c.vel,dt);c.chao=false;c.sobre=null;c.parede=null;for(const s of j.solidos)if(s.on)col(c,s);if(era&&!c.chao&&c.vel.y<=0){for(const s of j.solidos)if(s.on&&!s.mola&&!s.fantasma){const y=c.pos.y;c.pos.y-=.12;col(c,s);if(c.chao)break;c.pos.y=y}if(!c.chao)c.saiu=j.t}
    if(c.pos.y<j.queda&&c.vivo){if(g.caiu)g.caiu(j,c);else j.elimina(c)}};
  // Jogadores
  const novo=(id,nick,cor,o)=>{const c={id,nick,cor,pos:V(),vel:V(),ry:0,r:.42,h:1.7,chao:false,vivo:true,quer:V(),pts:0,dados:[],tonto:0,time:0,...o};c.malha=g.malha?g.malha(j,c):f.boneco(cor,AR.casa.rosto?.(id));cena.add(c.malha);if(!c.eu){c.nome=f.texto(nick,{alt:.42});cena.add(c.nome)}else if(g.seta!==false){c.nome=f.texto('▼',{cor:'#ffd23f',alt:.5});cena.add(c.nome)}j.corpos.push(c);return c};
  const eu=AR.casa.eu(),gente=op.treino?[eu]:AR.casa.gente().slice().sort((a,b)=>a.id<b.id?-1:1);if(!gente.some(p=>p.id===eu.id))gente.push(eu);
  const nb=g.bots?Math.max(0,Math.min(g.bots,4-gente.length)):0;j.humanos=gente.length;
  gente.forEach((p,i)=>{const c=novo(p.id,p.nick,CORES[i%10],{eu:p.id===eu.id,local:p.id===eu.id,time:g.times?i%2:0,ordem:i});if(c.eu)j.eu=c});
  for(let i=0;i<nb;i++)novo('bot'+i,['Bot Zé','Bot Lia','Bot Tonho'][i],CORES[(gente.length+i)%10],{bot:true,ordem:gente.length+i,time:g.times?(gente.length+i)%2:0});
  j.outros=()=>j.corpos.filter(c=>!c.eu);j.vivos=()=>j.corpos.filter(c=>c.vivo);j.corpo=id=>j.corpos.find(c=>c.id===id);
  j.dono=()=>op.treino||(AR.casa.gente().map(p=>p.id).filter(id=>j.corpo(id)&&!j.corpo(id).saiuSala).sort()[0]||eu.id)===eu.id;
  j.meu=c=>c.eu||(c.bot&&j.ehDono);
  j.lugar=(c,raio=5)=>{const a=c.ordem/j.corpos.length*6.283;c.pos.set(Math.cos(a)*raio,.02,Math.sin(a)*raio);c.ry=Math.atan2(c.pos.x,c.pos.z)};
  j.perto=(p,filtro=()=>true)=>{let m=null,d=1e9;for(const c of j.corpos)if(c.vivo&&filtro(c)){const q=c.pos.distanceToSquared(p);if(q<d){d=q;m=c}}return m&&{c:m,d:Math.sqrt(d)}};
  // Rede
  const N=(x,n=2)=>+Number(x||0).toFixed(n);let fichas=12,envio=0;
  const espera=[];j.manda=(n,d)=>{if(op.treino)return;if(fichas<1||espera.length){if(espera.length<150)espera.push([n,d]);return}fichas--;AR.casa.manda({k:'e',rid:op.rid,n,d})};
  const escoa=()=>{while(espera.length&&fichas>=1){const[n,d]=espera.shift();fichas--;AR.casa.manda({k:'e',rid:op.rid,n,d})}};
  j.empurra=(c,x,y,z,tonto=.35)=>{if(j.meu(c)||op.treino){c.vel.x+=x;c.vel.y+=y;c.vel.z+=z;if(y>0){c.chao=false;c.saiu=-9}c.tonto=j.t+tonto;if(c.eu){j.tremor(.25);j.som('bate')}}else j.manda('_emp',[c.id,N(x),N(y),N(z),N(tonto)])};
  j.avisaCorpo=(c,n,d)=>{if(j.meu(c)||op.treino)g.evento?.(j,n,d,c,j.eu);else j.manda('_c',[c.id,n,d])};
  j.ouve=(id,m)=>{const de=j.corpo(id);if(!de||de.eu)return;if(m.k==='a'&&Array.isArray(m.p)){const q=(c,p,off=0)=>{if(p.length<6||p.slice(0,6).some(x=>!Number.isFinite(x)))return;const n=performance.now();const dt=Math.max(.05,(n-(c.em||0))/1000);const a=V(p[0],p[1],p[2]);c.velr=c.em&&dt<1?a.clone().sub(c.alvo).divideScalar(dt).clampLength(0,40):V();{const s=c.em?a.distanceTo(c.alvo):0;if(!c.em||s>2.5&&s/dt>60){c.pos.copy(a);c.velr.set(0,0,0)}}c.alvo=a;c.em=n;c.ryr=p[3];const e=p[4]|0;const v=!!(e&1);if(c.vivo&&!v){c.vivo=false;g.morreu?.(j,c)}else if(!c.vivo&&v&&g.renasce)c.vivo=true;c.chao=!!(e&2);c.pts=p[5];c.dados=p.slice(6,12).map(x=>Number.isFinite(x)?x:0)};
      q(de,m.p);if(Array.isArray(m.b)&&!j.ehDono)for(const b of m.b){const c=Array.isArray(b)&&j.corpo('bot'+(b[0]|0));if(c)q(c,b.slice(1))}
      if(m.s!==undefined&&!j.ehDono){if(Array.isArray(m.t)&&m.t.length===2)j.saldo=m.t.map(Number);if(m.s&&g.recebe)g.recebe(j,m.s)}}
    else if(m.k==='e'&&typeof m.n==='string'){if(m.n==='_emp'&&Array.isArray(m.d)){const c=j.corpo(m.d[0]);if(c&&j.meu(c)&&c.vivo&&m.d.slice(1).every(Number.isFinite))j.empurra(c,lim(m.d[1],-40,40),lim(m.d[2],-20,30),lim(m.d[3],-40,40),lim(m.d[4],0,4))}
      else if(m.n==='_c'&&Array.isArray(m.d)){const c=j.corpo(m.d[0]);if(c&&j.meu(c))g.evento?.(j,m.d[1],m.d[2],c,de)}
      else if(m.n==='_gol'&&j.ehDono)j.gol(m.d[0]|0,m.d[1]|0);else g.evento?.(j,m.n,m.d,null,de)}};
  const envia=()=>{const P=c=>[N(c.pos.x),N(c.pos.y),N(c.pos.z),N(c.ry),(c.vivo?1:0)+(c.chao?2:0),N(c.pts),...c.dados.slice(0,6).map(x=>N(x))],m={k:'a',rid:op.rid,p:P(j.eu)};if(j.ehDono){const b=j.corpos.filter(c=>c.bot);if(b.length)m.b=b.map(c=>[+c.id.slice(3),...P(c)]);m.s=g.estado?g.estado(j):0;m.t=j.saldo}AR.casa.manda(m)};
  // Pontos e fim
  j.ponto=(n=1,p)=>{if(j.acabou)return;j.pontos=Math.max(0,j.pontos+n);j.eu.pts=j.pontos;j.som(n>0?'ponto':'erro');if(p!==null)j.flutua(p||j.eu.pos,(n>0?'+':'')+n,n>0?'#ffd23f':'#ff8a7a')};
  j.gol=(t,n=1)=>{if(j.ehDono){j.saldo[t]+=n}else j.manda('_gol',[t,n])};
  j.valor=()=>{if(g.valor)return g.valor(j);if(g.tipo==='sobrevive')return j.t;if(g.tipo==='chegada')return lim((g.progresso?.(j)||0),0,1)*999;if(g.tipo==='times')return j.saldo[j.eu.time]-j.saldo[1-j.eu.time];if(g.tipo==='erro')return j.erro===undefined?null:-j.erro;return j.pontos};
  j.termina=v=>{if(j.acabou)return;v=v===undefined?j.valor():v;j.acabou=true;if(!op.treino)envia();AR.casa.acaba(v)};
  j.chegou=()=>{if(j.acabou)return;j.som('vitoria');j.fagulhas(j.eu.pos,0xffd23f,40,9);j.aviso('Chegou!');j.termina(2000-j.t)};
  j.elimina=c=>{if(!c.vivo||!(j.meu(c)||op.treino))return;c.vivo=false;j.fagulhas(c.pos,c.cor,20);if(c.eu){j.som('queda');if(g.tipo==='sobrevive'||g.fimAoCair){j.aviso('Eliminado!');j.termina()}}g.morreu?.(j,c)};
  // Animação do boneco
  const poe=(c,dt)=>{const m=c.malha;m.visible=c.vivo||!!g.mostraMortos;if(c.nome){c.nome.visible=m.visible;c.nome.position.set(c.pos.x,c.pos.y+(c.altNome||2.25)+(c.eu?Math.sin(j.t*5)*.1:0),c.pos.z)}if(!m.visible)return;m.position.copy(c.pos);m.rotation.y=c.ry;if(!m.p)return;const p=m.p,v=c.eu||c.local||c.bot&&j.ehDono?Math.hypot(c.vel.x,c.vel.z):c.velr?Math.hypot(c.velr.x,c.velr.z):0;c.fase=(c.fase||0)+v*dt*2.1;const a=Math.sin(c.fase)*Math.min(1,v/5)*.95;
    if(c.pose==='voa'){p.be.rotation.z=-1.4;p.bd.rotation.z=1.4;p.pe.rotation.x=p.pd.rotation.x=.5;return}p.be.rotation.z=p.bd.rotation.z=0;
    if(!c.chao&&g.fisica){p.be.rotation.x=p.bd.rotation.x=-2.6;p.pe.rotation.x=.5;p.pd.rotation.x=-.4}else{p.pe.rotation.x=a;p.pd.rotation.x=-a;p.be.rotation.x=-a;p.bd.rotation.x=a}
    if(c.pose==='senta'){p.pe.rotation.x=p.pd.rotation.x=1.45;p.be.rotation.x=p.bd.rotation.x=1}if(c.golpe>j.t)p.bd.rotation.x=1.7*Math.sin((c.golpe-j.t)*9);if(c.carrega)p.be.rotation.x=p.bd.rotation.x=1.6;if(c.tonto>j.t)m.rotation.z=Math.sin(j.t*30)*.18;else m.rotation.z=0};
  const camPos=V(),camOlha=V();let camOk=false;
  const camera=dt=>{const k=j.camera,a=j.eu.vivo||!j.foco?j.eu:j.foco,p=j.foco3||a.pos,s=camOk?1-Math.exp(-k.suave*dt):1;if(cam.fov!==k.fov){cam.fov=k.fov;cam.updateProjectionMatrix()}
    if(k.modo==='livre'){if(trem>0){cam.position.x+=(Math.random()-.5)*trem;cam.position.y+=(Math.random()-.5)*trem;trem-=dt*1.5}return}let q,o;
    if(k.modo==='fixa'){q=V(...(k.pos||[0,14,14]));o=V(...(k.alvo||[0,0,0]))}
    else if(k.modo==='cima'){q=V(p.x*(k.solta?0:1),k.alt+(k.solta?0:p.y),p.z*(k.solta?0:1)+k.alt*.18);o=V(p.x*(k.solta?0:1),k.solta?0:p.y,p.z*(k.solta?0:1))}
    else if(k.modo==='lado'){q=V(p.x+(k.frente||0),p.y+k.alt*.35,(k.z||0)+k.dist);o=V(p.x+(k.frente||0),p.y+k.olha,k.z||0)}
    else if(k.modo==='primeira'||k.modo==='ombro'){const sn=k.sens||.0024;j.yaw-=j.rato.dx*sn;j.pitch=lim(j.pitch+(k.modo==='primeira'?-1:1)*j.rato.dy*sn,k.modo==='primeira'?-1.4:-.5,1.3);j.rato.dx=j.rato.dy=0;const d=V(-Math.sin(j.yaw),0,-Math.cos(j.yaw));if(k.modo==='primeira'){cam.position.set(p.x,p.y+(k.olho||1.5),p.z);cam.rotation.set(j.pitch,j.yaw,0,'YXZ');if(trem>0){cam.rotation.z=(Math.random()-.5)*trem*.1;trem-=dt*1.5}return}
      q=V(p.x-d.x*k.dist*Math.cos(j.pitch),p.y+k.olha+k.dist*Math.sin(j.pitch)+.4,p.z-d.z*k.dist*Math.cos(j.pitch));o=V(p.x+d.x*3,p.y+k.olha+.5,p.z+d.z*3);camPos.copy(q);camOlha.copy(o);camOk=true}
    else if(k.modo==='tras'){const d=V(-Math.sin(a.ry),0,-Math.cos(a.ry));q=V(p.x-d.x*k.dist,p.y+k.alt*.5,p.z-d.z*k.dist);o=V(p.x+d.x*4,p.y+k.olha,p.z+d.z*4)}
    else{q=V(p.x+Math.sin(k.giro)*k.dist,p.y+k.alt,p.z+Math.cos(k.giro)*k.dist);o=V(p.x,p.y+k.olha,p.z)}
    camPos.lerp(q,s);camOlha.lerp(o,s);if(!camOk){camPos.copy(q);camOlha.copy(o);camOk=true}cam.position.copy(camPos);if(trem>0){cam.position.x+=(Math.random()-.5)*trem;cam.position.y+=(Math.random()-.5)*trem;trem-=dt*1.5}cam.lookAt(camOlha);j.rato.dx=j.rato.dy=0};
  j.colide=true;
  function passo(dt){j.t+=dt;j.dt=dt;fichas=Math.min(12,fichas+dt*10);for(const s of j.solidos){const p=s.m.position;s.dx=p.x-s.px;s.dy=p.y-s.py;s.dz=p.z-s.pz;s.dr=s.m.rotation.y-s.pr;if(Math.abs(s.dx)+Math.abs(s.dz)+Math.abs(s.dy)>3)s.dx=s.dy=s.dz=0;s.px=p.x;s.py=p.y;s.pz=p.z;s.pr=s.m.rotation.y}
    if(j.novas.size===0&&j.stick===undefined)j.stick=null;
    for(const c of j.corpos){if(!c.vivo)continue;const local=c.eu||(c.bot&&j.ehDono)||(op.treino&&c.bot);
      if(!local){if(c.em){const id=Math.min(.3,(performance.now()-c.em)/1000+(c.velr.lengthSq()>150?.07:0)),k=1-Math.exp(-(12+c.velr.length()*.6)*dt);c.pos.lerp(c.alvo.clone().addScaledVector(c.velr,id),k);c.vel.copy(c.velr);c.ry=gira(c.ry,c.ryr,dt*12)}continue}
      if(c.bot)g.bot?.(j,c,dt);if(!g.fisica)continue;
      if(c.eu)c.quer=j.acabou?V():j.direcao();else if(c.quer.lengthSq()>1)c.quer.normalize();
      if(!c.preso)j.anda(c,c.quer,dt);if(c.eu&&j.op.pulo&&j.aperta('acao')&&!g.semPulo)c.buf=j.t+.12;if(c.eu&&c.buf>j.t&&j.pula(c))c.buf=0;if(c.pulaJa){j.pula(c);c.pulaJa=false}
      if(!c.preso)j.cai(c,dt)}
    if(g.fisica&&j.colide)for(const a of j.corpos)if(a.vivo&&(a.eu||a.bot&&j.ehDono))for(const b of j.corpos)if(b!==a&&b.vivo){const dx=a.pos.x-b.pos.x,dz=a.pos.z-b.pos.z,d=Math.hypot(dx,dz),r=a.r+b.r;if(d<r&&d>.001&&Math.abs(a.pos.y-b.pos.y)<1.4){const p=(r-d)*.5;a.pos.x+=dx/d*p;a.pos.z+=dz/d*p}}
    g.passo?.(j,dt);j.novas.clear();j.rato.clicou=j.rato.soltou=false;
    j.fx=j.fx.filter(e=>{const k=(e.ate-j.t)/(e.vida||.8);if(k<=0){cena.remove(e.m);e.m.material.map?.dispose();e.m.material.dispose();e.m.dispose?.();return false}e.passo(dt,Math.min(1,k));return true});
    if(g.tipo==='sobrevive'&&!op.treino&&!j.acabou&&j.humanos>1&&!j.corpos.some(c=>!c.eu&&!c.bot&&c.vivo)){j._so??=j.t;if(j.t-j._so>1.2){j.aviso('Último de pé!');j.som('vitoria');j.termina()}}}
  let hudQ=0,larg=0;
  j.avanca=(tot,max=2)=>{escoa();j.ehDono=j.dono();const ids=new Set(op.treino?[eu.id]:AR.casa.gente().map(p=>p.id));for(const c of j.corpos)if(!c.bot&&!c.eu){if(ids.has(c.id)||c.em&&performance.now()-c.em<4000){c.some=0;if(c.saiuSala){c.saiuSala=false;c.vivo=c.viv0!==false}}else if(!c.saiuSala&&(c.some=(c.some||0)+tot)>6){c.saiuSala=true;c.viv0=c.vivo;c.vivo=false}}tot=Math.min(max,tot);while(tot>1e-4){const dt=Math.min(1/60,tot);tot-=dt;passo(dt)}
    if(!op.treino&&performance.now()-envio>(AR.casa.ritmo?.()||120)){envio=performance.now();envia()}};
  j.desenha=dt=>{for(const c of j.corpos)poe(c,dt);if(j.sol){const p=j.foco3||j.eu.pos;j.sol.position.set(p.x+14,p.y+26,p.z+12);j.sol.target.position.copy(p)}if(!j.eu.vivo&&j.acabou&&g.tipo==='sobrevive')j.foco=j.corpos.find(c=>c.vivo)||j.eu;camera(dt);if(j.ceu)j.ceu.position.copy(cam.position);g.desenha?.(j,dt);
    if(j._av&&j.t>j._av){qm.textContent='';j._av=0}if(performance.now()-hudQ>250){hudQ=performance.now();if(!g.hudProprio)j.placa(g.tipo==='sobrevive'?br(j.acabou?j._fimT??=j.t:j.t)+' s':g.tipo==='times'?`${j.saldo[0]} x ${j.saldo[1]}`:g.tipo==='pontos'?FMT.pontos(g.unid)(j.pontos):g.tipo==='chegada'?Math.floor(lim(g.progresso?.(j)||0,0,1)*100)+'%':'');
      const L=[...j.corpos].filter(c=>j.corpos.length>1).sort((a,b)=>b.vivo-a.vivo||b.pts-a.pts).slice(0,8).map(c=>`<i style="--c:#${c.cor.toString(16).padStart(6,'0')}"${c.vivo?'':' class="m"'}>${AR.casa.esc(c.nick)}${g.tipo==='pontos'?' <b>'+Math.round(c.pts*10)/10+'</b>':''}</i>`).join('');if(ql._h!==L){ql._h=L;ql.innerHTML=L}
      const w=hud.clientWidth,h=hud.clientHeight;if(w&&h&&w+'x'+h!==larg){larg=w+'x'+h;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}}
    R.render(cena,cam)};
  j.fecha=()=>{g.fecha?.(j);for(const q of j.limpar)q();cena.traverse(o=>{if(o.isMesh||o.isSprite||o.isPoints||o.isLine){if(!o.geometry||[...GEO.values()].includes(o.geometry)){}else o.geometry.dispose();for(const m of[o.material].flat())if(m&&![...MAT.values()].includes(m)){if(!m.map?.fixa)m.map?.dispose?.();m.dispose()}if(o.isInstancedMesh)o.dispose()}});if(document.pointerLockElement===cv)document.exitPointerLock()};
  // Começo
  j.ehDono=j.dono();g.cria(j);for(const c of j.corpos){c.local=c.eu;if(g.fisica&&!c.pos.lengthSq())j.lugar(c)}if(!cena.children.some(x=>x.isLight))j.ambiente('campo');for(const s of j.solidos){s.px=s.m.position.x;s.py=s.m.position.y;s.pz=s.m.position.z;s.pr=s.m.rotation.y}
  return j}
const gira=(a,b,k)=>{let d=(b-a)%6.28318;if(d>Math.PI)d-=6.28318;if(d<-Math.PI)d+=6.28318;return a+lim(d,-k,k)};AR.gira=gira;

let ultimo=0;
AR.fecha=()=>{if(AR.atual){const j=AR.atual;AR.atual=null;try{j.fecha()}catch(e){console.error(e)}}};
AR.monta=(el,id,op)=>{AR.fecha();el.innerHTML=HTML(AR.jogos[id]);ultimo=performance.now();const j=cria(el,AR.jogos[id],op);AR.atual=j;try{j.avanca(.001)}catch(e){falha(e)}return j};
let ruim=null;const falha=e=>{if(ruim===AR.atual)return;ruim=AR.atual;console.error('[arena]',AR.atual?.g.id,e);AR.erro=(AR.atual?.g.id||'')+': '+(e.stack||e);AR.casa.falha?.(AR.erro)};
function roda(desenha){const j=AR.atual;if(!j||j.manual)return;const n=performance.now(),dt=(n-ultimo)/1000;ultimo=n;try{j.avanca(dt);if(desenha)j.desenha(Math.min(.1,dt))}catch(e){falha(e)}}
let nivel=0,lentos=0,vistos=0,ultQ=0;try{nivel=Math.min(3,+localStorage.qual3d||0)}catch{}
const escala=()=>[Math.max(1,Math.min(1.5,devicePixelRatio||1)),1,.8,.6][nivel];AR.nivel=n=>{if(n!==undefined){nivel=n;if(ren)ren.setPixelRatio(escala())}return nivel};
function vigia(){const n=performance.now(),dt=n-ultQ;ultQ=n;const j=AR.atual;if(!j||j.manual||j.t<2||dt>400||document.hidden)return;vistos++;if(dt>27)lentos++;if(vistos<90)return;if(lentos>45&&nivel<3){nivel++;try{localStorage.qual3d=nivel}catch{}ren.setPixelRatio(escala())}if(nivel>=2&&j.sol)j.sol.castShadow=false;vistos=lentos=0}
(function quadro(){requestAnimationFrame(quadro);vigia();roda(true)})();
setInterval(()=>{if(performance.now()-ultimo>120)roda(false)},60); // aba escondida continua valendo
AR.info=()=>({...ren?.info.render});
AR.webgl=(()=>{try{const c=document.createElement('canvas');return!!(c.getContext('webgl2'))}catch{return false}})();
// Ficha que o resto do jogo entende
AR.ficha=id=>{const g=AR.jogos[id];return{nome:g.nome,como:g.como,dur:g.dur,fmt:g.fmt,arena:id,cat:g.cat,zero:g.tipo==='pontos',html:()=>'',init(s){const el=document.querySelector('#view .mini,.mini');if(!AR.webgl){el.innerHTML='<p>Seu navegador não conseguiu abrir o 3D.</p>';return}s.j=AR.monta(el,id,{seed:s.seed,treino:s.treino,rid:s.rid})},tick(){},valor(s){return s.j?s.j.valor():null},...(g.tipo==='times'&&!g.valor?{junta:r=>{const j=AR.atual;return j&&j.g===g?r.map(e=>{const c=j.corpo(e[0]);return c?[e[0],j.saldo[c.time]-j.saldo[1-c.time],e[2]]:e}):r}}:{})}};
