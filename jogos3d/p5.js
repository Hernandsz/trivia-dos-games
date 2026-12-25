// Pacote 5: ESPORTES. Futebol, faltas, basquete, minigolfe, boliche, quadra com bola compartilhada e atletismo.
const A=window.ARENA,{f,V,lim,mix,THREE,CORES}=A;
const PI=Math.PI,hip=Math.hypot,RM=Math.random,N2=x=>+x.toFixed(2);
const TC=[0xff5a4a,0x3d8bff],TN=['VERMELHO','AZUL'],TT=['#ff8a7a','#8fc0ff'];
const M4=new THREE.Matrix4(),Q4=new THREE.Quaternion(),E3=new THREE.Euler(),P3=V(),S3=V(),EIXO=V();
const frente=c=>V(-Math.sin(c.ry),0,-Math.cos(c.ry));
const rumo=(x,z)=>Math.atan2(-x,-z);
const base=(j,tema,o={})=>{j.ambiente(tema,{enfeite:false,...o});if(o.enfeite===undefined&&o.solo!==false){const p=f.plano(600,600,o.solo??j.corChao);p.position.y=(o.y??0)-.06;p.castShadow=false;j.cena.add(p)}};
// Muitas peças iguais num desenho só
const muitos=(j,geo,mat,n,sombra=true)=>{const m=new THREE.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.castShadow=sombra;m.receiveShadow=true;j.cena.add(m);
  m.por=(i,x,y,z,s=1,rx=0,ry=0,rz=0)=>{Array.isArray(s)?S3.set(...s):S3.set(s,s,s);M4.compose(P3.set(x,y,z),Q4.setFromEuler(E3.set(rx,ry,rz)),S3);m.setMatrixAt(i,M4);m.instanceMatrix.needsUpdate=true};
  m.tinge=(i,c)=>{m.setColorAt(i,new THREE.Color(c));m.instanceColor.needsUpdate=true};for(let i=0;i<n;i++)m.por(i,0,-99,0,.001);return m};
const cubo=()=>f.geo('p5cubo',()=>new THREE.BoxGeometry(1,1,1)),branco=()=>f.mat(0xffffff,{roughness:.77});
// Várias caixas coloridas paradas: [x,y,z,w,h,d,cor,ry]
const caixas=(j,l)=>{const m=muitos(j,cubo(),branco(),l.length);l.forEach((q,i)=>{m.por(i,q[0],q[1],q[2],[q[3],q[4],q[5]],0,q[7]||0,0);m.tinge(i,q[6])});return m};
// Chão pintado: desenha em metros, com o centro em 0,0
const pintado=(j,w,d,des,{y=.012,x=0,z=0}={})=>{const e=Math.min(40,1400/Math.max(w,d)),c=document.createElement('canvas');c.width=Math.round(w*e);c.height=Math.round(d*e);const t=c.getContext('2d');t.scale(e,e);t.translate(w/2,d/2);t.lineWidth=.12;t.strokeStyle='#fff';des(t);const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshStandardMaterial({map:tx,roughness:.95}));m.rotation.x=-PI/2;m.receiveShadow=true;m.position.set(x,y,z);j.cena.add(m);return m};
const listras=(t,w,d,a,b,n=10)=>{for(let i=0;i<n;i++){t.fillStyle=i%2?a:b;t.fillRect(-w/2+i*w/n,-d/2,w/n+.05,d)}};
const circ=(t,x,z,r,cheio)=>{t.beginPath();t.arc(x,z,r,0,7);cheio?t.fill():t.stroke()};
// Arquibancada com torcida que pula: lados = n (fundo), o, e, s
const torcida=(j,w,d,lados='noe',fil=3,o={})=>{const deg=[],g=[],y0=o.y||0;for(const l of lados)for(let k=0;k<fil;k++){const r=k*1.15,L=(l==='n'||l==='s'?w:d)+2,cx=l==='o'?-w/2-r-.6:l==='e'?w/2+r+.6:0,cz=l==='n'?-d/2-r-.6:l==='s'?d/2+r+.6:0,h=.7+k*.75,ver=l==='o'||l==='e';deg.push([cx,y0+h/2-.05,cz,ver?1.15:L,h,ver?L:1.15,k%2?0x5a6480:0x6d7898]);const n=Math.floor(L/1.05);for(let i=0;i<n;i++)if(RM()<.86)g.push([ver?cx:cx-L/2+(i+.5)*L/n,y0+h,ver?cz-L/2+(i+.5)*L/n:cz])}
  caixas(j,deg);const gs=[0,1,2].map(q=>g.filter((_,i)=>i%3===q));j.tor=gs.map(l=>{const m=muitos(j,cubo(),branco(),l.length*2,false);l.forEach((p,i)=>{m.por(i*2,p[0],p[1]+.4,p[2],[.6,.8,.45]);m.tinge(i*2,CORES[Math.floor(RM()*10)]);m.por(i*2+1,p[0],p[1]+1.02,p[2],[.42,.42,.42]);m.tinge(i*2+1,[0xf1c9a0,0xc98d5e,0x8a5a3a,0xffdcb8][Math.floor(RM()*4)])});return m});j.festa=.2};
const vibra=(j,dt)=>{if(!j.tor)return;j.festa=Math.max(.18,j.festa-dt*.45);j.tor.forEach((m,i)=>m.position.y=Math.abs(Math.sin(j.t*(5+i*.7)+i*2))*.45*j.festa)};
// Barra de força ao lado do jogador
const medidor=(j,w=1.8)=>{const mk=(c,n)=>{const m=new THREE.Mesh(f.geo('p5bar',()=>new THREE.PlaneGeometry(1,1)),new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true,fog:false,toneMapped:false}));m.renderOrder=n;return m};const g=new THREE.Group(),a=mk(0x17110f,50),z=mk(0x2fd65a,51),b=mk(0xffd23f,52),p=mk(0xffffff,53);a.scale.set(w+.14,.42,1);g.add(a,z,b,p);g.visible=false;j.cena.add(g);
  return{g,mostra(x,y,zz,v,za=0,zb=0,t=1){v=lim(v,0,1);g.visible=true;g.position.set(x,y,zz);g.scale.setScalar(t);g.quaternion.copy(j.cam.quaternion);b.scale.set(Math.max(.01,v*w),.13,1);b.position.x=(v-1)*w/2;b.material.color.setHSL(.15-.15*v,1,.55);z.visible=zb>za;z.scale.set(Math.max(.01,zb-za)*w,.32,1);z.position.x=((za+zb)/2-.5)*w;p.scale.set(.07,.42,1);p.position.x=(v-.5)*w},some(){g.visible=false}}};
// Bonecos com camisa do time e cabeça da cor do jogador
const deTime=(j,c)=>{const g=f.boneco(TC[c.time],A.casa.rosto?.(c.id));g.p.cab.material=f.mat(c.cor);const a=f.toro(.62,.05,TC[c.time],{brilho:.7},24);a.rotation.x=PI/2;a.position.y=.05;a.castShadow=false;g.add(a);return g};
// Texturas de bola
const texBola=(tipo,cor)=>{const c=document.createElement('canvas');c.width=256;c.height=128;const t=c.getContext('2d'),R=(k,a,b,w,h)=>{t.fillStyle=k;t.fillRect(a,b,w,h)};
  if(tipo==='fut'){R('#fff',0,0,256,128);t.fillStyle='#1c1c24';const p=[[0,90],[0,-90]];for(let i=0;i<5;i++)p.push([i*72,26.6],[i*72+36,-26.6]);for(const[lo,la]of p){if(Math.abs(la)>80){t.fillRect(0,la>0?0:117,256,11);continue}for(const q of[0,256]){t.beginPath();t.ellipse(lo/360*256+q,64-la/180*128,15/Math.cos(la*PI/180),14,0,0,7);t.fill()}}}
  else if(tipo==='praia'){['#ff5a4a','#fff','#ffd23f','#fff','#3d8bff','#fff'].forEach((k,i)=>R(k,i*43,0,43,128))}
  else if(tipo==='bask'){R('#e8782a',0,0,256,128);t.strokeStyle='#33190c';t.lineWidth=4;t.strokeRect(-5,64,300,200);for(const x of[0,64,128,192,256]){t.beginPath();t.moveTo(x,0);t.lineTo(x,128);t.stroke()}}
  else if(tipo==='volei'){R('#fff8e0',0,0,256,128);R('#ffd23f',0,0,256,34);R('#3d8bff',0,94,256,34);t.strokeStyle='#c9b98a';t.lineWidth=2;for(let i=0;i<9;i++){t.beginPath();t.moveTo(i*32,0);t.lineTo(i*32+16,128);t.stroke()}}
  else if(tipo==='ovo'){R(cor||'#7ff0dc',0,0,256,128);for(let i=0;i<8;i++)R('#ffffff66',i*32,0,14,128)}
  else{R(cor||'#8a5cff',0,0,256,128);t.fillStyle='#ffffff55';for(let i=0;i<40;i++){t.beginPath();t.arc(i*67%256,i*41%128,5+i%7,0,7);t.fill()}}
  const x=new THREE.CanvasTexture(c);x.colorSpace=THREE.SRGBColorSpace;return x};
const matBola=(tipo,cor)=>new THREE.MeshStandardMaterial({map:texBola(tipo,cor),roughness:.45});
const esfG=()=>f.geo('p5esf',()=>new THREE.SphereGeometry(1,20,14));
const bolaM=(r,tipo,cor)=>{const m=new THREE.Mesh(esfG(),matBola(tipo,cor));m.scale.setScalar(r);m.castShadow=true;return m};
const gira3=(m,v,r,dt)=>{const s=hip(v.x,v.z);if(s>.05)m.rotateOnWorldAxis(EIXO.set(v.z/s,0,-v.x/s),s*dt/r)};
const sombraM=(j,r,cor=0x000000,op=.3)=>{const m=new THREE.Mesh(f.geo('p5disco',()=>new THREE.CircleGeometry(1,22)),new THREE.MeshBasicMaterial({color:cor,transparent:true,opacity:op,depthWrite:false}));m.rotation.x=-PI/2;m.scale.setScalar(r);j.cena.add(m);return m};
// Rede de gol / quadra
const redeG=(w,h,p=.32)=>f.geo(`p5rede${w},${h}`,()=>{const v=[];for(let x=0;x<=w+.01;x+=p)v.push(x-w/2,0,0,x-w/2,h,0);for(let y=0;y<=h+.01;y+=p)v.push(-w/2,y,0,w/2,y,0);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));return g});
const rede=(w,h,cor=0xffffff,op=.55)=>new THREE.LineSegments(redeG(w,h),new THREE.LineBasicMaterial({color:cor,transparent:true,opacity:op}));
// Trave com a boca virada para +z local
const trave=(w,h,p,cor=0xffffff)=>{const o={brilho:.25},g=f.grupo([f.cilindro(.11,.11,h,cor,o,8),-w/2,h/2],[f.cilindro(.11,.11,h,cor,o,8),w/2,h/2],[f.cilindro(.11,.11,w+.2,cor,o,8),0,h,0,0,0,PI/2],[rede(w,h),0,0,-p],[rede(p,h),-w/2,0,-p/2,0,PI/2],[rede(p,h),w/2,0,-p/2,0,PI/2],[rede(w,p),0,h,-p,PI/2]);return g};
// Empurrão de ombro, igual em vários jogos
const ombrada=(j,c,{alc=1.9,fo=11,av=6,esp=.9,tonto=.5,sobe=3.5}={})=>{if((c.omb||0)>j.t||c.tonto>j.t||!c.vivo)return false;c.omb=j.t+esp;c.golpe=j.t+.3;const d=frente(c);c.vel.x+=d.x*av;c.vel.z+=d.z*av;if(c.eu)j.som('tiro');j.manda('g',c.id);let a=false;for(const o of j.corpos)if(o!==c&&o.vivo&&!(j.g.times&&o.time===c.time)){const x=o.pos.x-c.pos.x,z=o.pos.z-c.pos.z,q=hip(x,z)||1;if(q<alc&&Math.abs(o.pos.y-c.pos.y)<1.6&&(x*d.x+z*d.z)/q>.2){j.empurra(o,d.x*fo,sobe,d.z*fo,tonto);j.fagulhas(V(o.pos.x,o.pos.y+1,o.pos.z),0xffffff,8);a=true}}return a};
const comum=(j,n,d)=>{if(n==='g'){const c=j.corpo(d);if(c)c.golpe=j.t+.3;return true}return false};
const poeira=(j,p,cor,n,fo)=>j.fagulhas(V(p.x,p.y,p.z),cor,n,fo);
const fala=(j,k,quando,txt,s=2.2)=>{j._fl??={};if(!j._fl[k]&&j.t>=quando){j._fl[k]=true;j.aviso(txt,s);j.som('poder');return true}return false};
const faltam=j=>j.dur-j.t;

// ---- Bola compartilhada: todos simulam, quem toca manda, o dono confirma ----
const bCria=(j,n,o)=>{j.simB=o.passo;j.bs=[];for(let i=0;i<n;i++){const m=j.poe(o.malha(i)),b={i,p:V(),v:V(),off:V(),r:o.r,m,s:sombraM(j,o.r*.9),esp:0,env:0,k:0,mk:-1,ult:-1,parada:0,x:0};j.bs.push(b)}return j.bs};
const bPoe=(j,b,x,y,z,vx,vy,vz,lat)=>{const a=b.p.clone().add(b.off);b.p.set(x,y,z);b.v.set(vx,vy,vz);for(let t=lat;t>.001;t-=1/60)j.simB(j,b,Math.min(t,1/60),true);b.off.copy(a).sub(b.p);if(b.off.lengthSq()>30)b.off.set(0,0,0)};
const bToque=(j,b,c,forte)=>{b.ult=c.ordem;if(j.treino)return;if(!forte&&j.t<b.env)return;b.env=j.t+.17;b.k=1+Math.floor(RM()*9000);b.mk=b.k;b.esp=j.ehDono?0:j.t+(forte?.6:.4);j.manda('b',[b.i,N2(b.p.x),N2(b.p.y),N2(b.p.z),N2(b.v.x),N2(b.v.y),N2(b.v.z),c.ordem,b.k])};
const bEvento=(j,d)=>{if(!Array.isArray(d)||d.length<9||!d.every(Number.isFinite))return;const b=j.bs?.[d[0]];if(!b||b.parada>j.t)return;if(j.ehDono&&hip(b.p.x-d[1],b.p.z-d[3])>7)return;if(!j.ehDono&&j.t<b.esp)return;bPoe(j,b,d[1],d[2],d[3],d[4],d[5],d[6],.07);b.ult=d[7];b.k=d[8]};
const bEstado=j=>j.bs.flatMap(b=>[N2(b.p.x),N2(b.p.y),N2(b.p.z),N2(b.v.x),N2(b.v.y),N2(b.v.z),b.k,b.ult,N2(b.x)]);
const bRecebe=(j,l)=>{if(!Array.isArray(l)||!l.every(Number.isFinite))return;j.bs.forEach((b,i)=>{const q=l.slice(i*9,i*9+9);if(q.length<9)return;b.x=q[8];if(j.t<b.esp&&q[6]!==b.mk)return;b.esp=0;b.k=q[6];b.ult=q[7];bPoe(j,b,q[0],q[1],q[2],q[3],q[4],q[5],.08)})};
const bZera=(b,x,y,z)=>{b.p.set(x,y,z);b.v.set(0,0,0);b.off.set(0,0,0);b.esp=0;b.k=0;b.ult=-1};
const bDesenha=(j,dt,solo=()=>0)=>{for(const b of j.bs){b.off.multiplyScalar(Math.exp(-11*dt));b.m.position.copy(b.p).add(b.off);gira3(b.m.userData.gira||b.m,b.v,b.r,dt);const h=solo(b.p.x,b.p.z);b.s.visible=b.m.visible&&b.p.y>h-.2;b.s.position.set(b.m.position.x,h+.035,b.m.position.z);b.s.scale.setScalar(b.r*(.9+Math.min(1,Math.max(0,b.p.y-h)*.06)))}};
const maisPerto=(j,p,time=-1)=>{let m=null,d=1e9;for(const c of j.corpos)if(c.vivo&&(time<0||c.time===time)){const q=hip(c.pos.x-p.x,c.pos.z-p.z)+Math.max(0,c.tonto-j.t)*4;if(q<d){d=q;m=c}}return m&&{c:m,d}};

// ==== 1. FUTEBOL ====
const futSolo=(j,x,z)=>j.g.id==='p5fut_nuvens'?(Math.abs(x)<j.W&&Math.abs(z)<j.D&&!(Math.abs(Math.abs(x)-5)<1.5&&Math.abs(z)<1.6)?0:-99):0;
const futBola=(j,b,dt,mudo)=>{const g=j.g,W=j.W,D=j.D,p=b.p,v=b.v,r=b.r;v.y-=20*dt;p.addScaledVector(v,dt);const h=futSolo(j,p.x,p.z);
  if(p.y<h+r&&p.y>h-.6){p.y=h+r;if(v.y<-2){v.y*=-(g.quica||.52);if(!mudo&&v.y>2.5)j.som(140,.5)}else v.y=0;const k=Math.exp(-(g.atrito||.75)*dt);v.x*=k;v.z*=k}else{const k=Math.exp(-.12*dt);v.x*=k;v.z*=k}
  if(g.id==='p5fut_nuvens')return;const bate=(n)=>{if(!mudo&&n>5){j.som(170);poeira(j,p,0xffffff,5,3)}};
  if(Math.abs(p.z)>D-r&&Math.abs(p.x)<=W+.2){p.z=Math.sign(p.z)*(D-r);if(v.z*p.z>0){bate(Math.abs(v.z));v.z*=-.78}}
  const s=Math.sign(p.x)||1;
  if(g.gol){const G=g.gol/2,gz=j.golZ||0,dz=p.z-gz;
    if(Math.abs(p.x)>W-r){if(Math.abs(dz)<G&&p.y<g.golH+.1){if(Math.abs(dz)>G-r&&Math.abs(p.x)<W+.15){p.z=gz+Math.sign(dz)*(G-r);v.z*=-.6}
        if(Math.abs(p.x)>W+.1){if(Math.abs(dz)>G-r){p.z=gz+Math.sign(dz)*(G-r);v.z*=-.3}if(Math.abs(p.x)>W+1.9-Math.min(r,1.2)){p.x=s*(W+1.9-Math.min(r,1.2));v.x*=-.15;v.z*=.5}if(p.y>g.golH-r&&r<g.golH/2){p.y=g.golH-r;v.y=Math.min(0,v.y)}}}
      else if(Math.abs(p.x)<W+.7||Math.abs(dz)>=G){p.x=s*(W-r);if(v.x*s>0){bate(Math.abs(v.x));v.x*=-.78}}}}
  else if(Math.abs(p.x)>W-r){p.x=s*(W-r);if(v.x*s>0){bate(Math.abs(v.x));v.x*=-.8}}
  if(j.pinos)for(const q of j.pinos){const x=p.x-q.x,z=p.z-q.z,d=hip(x,z)||.01;if(d<q.r+r&&p.y<2.4){const nx=x/d,nz=z/d,vn=v.x*nx+v.z*nz;p.x=q.x+nx*(q.r+r);p.z=q.z+nz*(q.r+r);if(vn<0){v.x-=nx*vn*2;v.z-=nz*vn*2}const m=hip(v.x,v.z)||1,k=Math.max(13,Math.min(20,m*1.15))/m;v.x*=k;v.z*=k;if(!mudo){q.luz=1;j.som(700+q.x*30);poeira(j,p,0xffd23f,8,5)}}}};
const futLugar=(j,c)=>{const n=Math.floor(c.ordem/2),s=c.time?1:-1;c.pos.set(s*(3.4+Math.floor(n/3)*3),.02,[0,-3.4,3.4][n%3]);c.vel.set(0,0,0);c.ry=c.time?PI/2:-PI/2};
const futGol=(j,time,ult,val,pos)=>{const c=j.corpos.find(q=>q.ordem===ult),contra=c&&c.time!==time;j.festa=1.6;j.aviso(j.g.festa||(c?(contra?'GOL CONTRA de ':'GOL de ')+c.nick+'!':'GOL do '+TN[time]+'!'),1.8);j.som('vitoria');j.tremor(.5);for(let i=0;i<3;i++)j.fagulhas(V(pos[0],1+i,pos[1]+i-1),i%2?0xffffff:TC[time],26,9);j.onda(V(pos[0],.1,pos[1]),TC[time],6);if(val>1)j.flutua(V(pos[0],1.5,pos[1]),'+'+val,TT[time])};
A.jogo({base:'p5fut',cat:'Esporte',tipo:'times',times:2,dur:60,bots:3,semPulo:true,botao:'Chutar',botao2:'Carrinho',op:{vel:7.8,acel:62,freio:42,pulo:8.2},camera:{modo:'segue',dist:11.5,alt:12.5,suave:4.5,fov:52,olha:0},malha:deTime,
 variacoes:[
  {id:'classico',nome:'Futebol de Arena',como:'Marque mais gols que o outro time! WASD corre, espaço chuta (sem a bola, pula), Shift dá carrinho. A estrela dá um superchute.',W:14,D:8.5,gol:5.4,golH:2.7,r:.36,bola:'fut',super:true},
  {id:'gigante',nome:'Bolão de Praia',como:'A bola é maior que você! Empurre com o corpo até o gol. Shift dá uma trombada forte, espaço pula. Não fique na frente dela!',W:15,D:9,gol:9,golH:5.2,r:1.55,bola:'praia',quica:.7,atrito:.35,peso:true,botao:'Pular',botao2:'Trombada'},
  {id:'fliperama',nome:'Futebol Fliperama',como:'Os gols andam e os pinos rebatem a bola com tudo! Espaço chuta, Shift dá carrinho. Mire na hora certa.',W:14,D:8.5,gol:4.4,golH:2.6,r:.38,bola:'neon',atrito:.4,anda:true},
  {id:'bomba',nome:'Bola-Bomba',como:'Não tem gol: tem pavio! Quando a bomba explode, perde o time dono daquele lado. Espaço chuta para longe, Shift dá carrinho.',W:12,D:7.5,r:.45,bola:'bomba',atrito:.9,bomba:true},
  {id:'nuvens',nome:'Futebol nas Nuvens',como:'Campo sem parede! Faça a bola cair do lado do rival para marcar. Espaço chuta, Shift dá carrinho. Cuidado com os buracos.',W:12,D:7,r:.4,bola:'fut',atrito:.95}],
 cria(j){const g=j.g,W=j.W=g.W,D=j.D=g.D,k=g.id.slice(6);j.golZ=0;j.M=A.prng(j.int(1,1e9));j.pausa=0;j.foco3=V();
  const linhas=(a,b,cor='#ffffffcc')=>pintado(j,W*2,D*2,t=>{listras(t,W*2,D*2,a,b,12);t.strokeStyle=cor;t.strokeRect(-W+.1,-D+.1,W*2-.2,D*2-.2);t.beginPath();t.moveTo(0,-D);t.lineTo(0,D);t.stroke();circ(t,0,0,2.4);t.fillStyle=cor;circ(t,0,0,.2,1);if(g.gol)for(const s of[-1,1]){t.strokeRect(s<0?-W+.1:W-3.1,-g.gol/2-1,3,g.gol+2)}else{for(const s of[-1,1]){t.fillStyle=s<0?'#ff5a4a44':'#3d8bff44';t.fillRect(s<0?-W:0,-D,W,D*2)}}},{y:.02});
  if(k!=='nuvens'){j.chao(W*2+8,D*2+4,k==='gigante'?0xf3dc9c:k==='fliperama'?0x1c1336:k==='bomba'?0x8a8f9c:0x3fae49);
   const pw=(x,z,w,d)=>{const m=j.bloco(x,2,z,w,4,d,0xbfe6ff,{transparent:true,opacity:.0});m.visible=false;return m};pw(0,-D-.5,W*2+8,1);pw(0,D+.5,W*2+8,1);
   if(g.gol){const L=D-g.gol/2;if(!g.anda)for(const s of[-1,1])for(const q of[-1,1])pw(s*(W+.5),q*(g.gol/2+L/2),1,L);for(const s of[-1,1])pw(s*(W+2.6),0,1,D*2)}else for(const s of[-1,1])pw(s*(W+.5),0,1,D*2);
   const cor=k==='fliperama'?0x7a3cff:k==='gigante'?0xff9f1c:k==='bomba'?0xffd23f:0xf4f6ff,L=[];for(const z of[-1,1])L.push([0,.3,z*(D+.15),W*2+.6,.6,.3,cor]);for(const s of[-1,1])if(g.gol&&!g.anda){const q=D-g.gol/2;for(const z of[-1,1])L.push([s*(W+.15),.3,z*(g.gol/2+q/2),.3,.6,q,TC[s<0?0:1]])}else if(!g.gol)L.push([s*(W+.15),.3,0,.3,.6,D*2,TC[s<0?0:1]]);caixas(j,L)}
  if(k==='classico'){base(j,'estadio');linhas('#3da748','#48b653');torcida(j,W*2+5,D*2+2,'noe',4);for(const s of[-1,1]){const p=f.grupo([f.cilindro(.15,.25,11,0x9aa3b5,{},8),0,5.5],[f.caixa(3,1.4,.3,0xfff6d8,{brilho:1.4}),0,11]);j.poe(p,s*17,0,-14).rotation.y=-s*.4}}
  if(k==='gigante'){base(j,'praia',{enfeite:'palmeiras',raio:24,n:14});linhas('#f1d995','#f6e2a8');for(let i=0;i<6;i++){const u=f.grupo([f.cilindro(.06,.06,2.6,0xffffff,{},6),0,1.3],[f.cone(1.7,.8,CORES[i],{},8),0,2.7],[f.caixa(1,.12,2,CORES[(i+3)%10]),1.4,.2,.4]);j.poe(u,-15+i*6,0,-D-3.2)}j.tor=null}
  if(k==='fliperama'){base(j,'neon',{enfeite:'neon',raio:34,n:16});linhas('#3a2590','#472fa8','#7ff0dc');j.pinos=[];for(const[x,z]of[[0,-4.6],[0,4.6],[-6,0],[6,0]]){const m=f.grupo([f.cilindro(.95,1.05,.9,0x3a1f80),0,.45],[f.cilindro(.75,.95,.35,0xff4fd8,{brilho:1},16),0,1.05],[f.esfera(.35,0xffd23f,{brilho:1.2},10),0,1.35]);j.poe(m,x,0,z);const h=f.caixa(1.5,1.2,1.5,0xffffff);h.visible=false;j.poe(h,x,.6,z);j.solido(h,1.5,1.2,1.5);j.pinos.push({x,z,r:1,m,luz:0})}}
  if(k==='bomba'){base(j,'cidade',{enfeite:'predios',y:-14,raio:30,n:14});linhas('#767c8c','#7e8494');const L=[];for(let i=0;i<9;i++){L.push([-W+i*W/4,1.3,-D-.6,.12,2.6,.12,0x4a4f5e])}L.push([0,2.55,-D-.6,W*2,.1,.1,0x4a4f5e],[-6,1.2,-D-2.4,4,2.4,2,0xa8584a],[7,.9,-D-2.4,3,1.8,2,0x5e7a94],[2,1.6,-D-2.6,1.6,3.2,1.6,0xc7b48a]);caixas(j,L);const r=rede(W*2,2.5,0xffffff,.3);j.poe(r,0,0,-D-.6)}
  if(k==='nuvens'){base(j,'ceu',{enfeite:'nuvens',raio:24,y:-6,n:12});j.queda=-9;linhas('#58c46a','#6bd07b');const c=0xb98a5a;for(const[x,w]of[[-9.25,5.5],[0,7],[9.25,5.5]])j.bloco(x,-.5,0,w,1,D*2,c);for(const s of[-1,1])for(const z of[-1,1])j.bloco(s*5,-.5,z*4.3,3,1,5.4,c);for(const s of[-1,1]){const b=f.caixa(3,.06,3.2,0x2a6db8);j.poe(b,s*5,.035,0);const q=f.toro(1.7,.12,0xffd23f,{brilho:.6},4);q.rotation.set(-PI/2,0,PI/4);q.scale.set(1.3,1.35,1);j.poe(q,s*5,.06,0)}for(let i=0;i<7;i++)j.poe(f.nuvem(2.2),-12+i*4,-2,(i%2?1:-1)*4)}
  if(g.gol){j.gols=[-1,1].map(s=>{const m=trave(g.gol,g.golH,1.9,TC[s<0?0:1]);j.poe(m,s*W,0,0);m.rotation.y=s<0?PI/2:-PI/2;return m})}
  bCria(j,1,{r:g.r,passo:futBola,malha:()=>{if(g.bomba){const m=f.bomba();m.scale.setScalar(1.1);j.pavio=m.children[2];return m}return bolaM(g.r,g.bola)}});bZera(j.bs[0],0,g.r+1.5,0);
  if(g.bomba){j.bs[0].x=9;j.anel=sombraM(j,2,0xff3b1a,.35)}
  if(g.super){j.est=f.estrela(0xffd23f,.6);j.poe(j.est,0,-9,0);j.estN=0;j.estT=7}
  for(const c of j.corpos){futLugar(j,c);c.semB=0;c.chB=0}},
 caiu(j,c){c.pos.set((c.time?1:-1)*(9+RM()*1.5),5,RM()*6-3);c.vel.set(0,0,0);c.tonto=j.t+.4;if(c.eu){j.som('queda');j.aviso('Caiu! De volta ao jogo.',1)}},
 chuta(j,c,b){const g=j.g,d=frente(c),sp=c.sup;let q=sp?31:19.5,sobe=sp?3:4.4;if(g.bomba){q=17;sobe=7}if(g.gol){const s=c.time?-1:1,x=s*(j.W+.6)-b.p.x,z=j.golZ-b.p.z,m=hip(x,z)||1;if((d.x*x+d.z*z)/m>.5)d.lerp(V(x/m,0,z/m),.6).normalize()}
  c.sup=false;b.p.y=Math.max(b.p.y,b.r+.05);b.v.set(d.x*q+c.vel.x*.15,sobe,d.z*q+c.vel.z*.15);c.semB=j.t+.38;c.chB=0;c.golpe=j.t+.28;poeira(j,b.p,sp?0xff7a1a:0xffffff,sp?26:9,sp?9:4);if(sp){b.fogo=j.t+1.2;j.tremor(.4)}if(c.eu)j.som('bate');bToque(j,b,c,true)},
 carrinho(j,c){const g=j.g;if((c.omb||0)>j.t)return;const p=g.peso;ombrada(j,c,{alc:2,fo:p?10:9,av:p?8:9.5,esp:p?.8:1.1,tonto:.75,sobe:3});c.semB=0;if(p){const b=j.bs[0],x=b.p.x-c.pos.x,z=b.p.z-c.pos.z,q=hip(x,z)||1,d=frente(c);if(q<b.r+1.5&&(x*d.x+z*d.z)/q>.1){b.v.x+=x/q*9;b.v.z+=z/q*9;b.v.y=Math.max(b.v.y,5);j.som('bate');poeira(j,c.pos,0xffe8a0,14,5);bToque(j,b,c,true)}}},
 bot(j,c,dt){const g=j.g;c.pensa=(c.pensa||0)-dt;if(c.pensa>0)return;c.pensa=.1+RM()*.12;const b=j.bs[0],s=c.time?-1:1,gx=s*j.W,lado=maisPerto(j,b.p,c.time),meu=lado&&lado.c===c,d=hip(b.p.x-c.pos.x,b.p.z-c.pos.z);let x,z;
  if(meu||d<2){if(d<1.7&&!g.peso){x=gx-c.pos.x;z=(j.golZ||0)-c.pos.z+(Math.sin(j.t*2+c.ordem)*3);const fr=frente(c);if(fr.x*s>.3&&(Math.abs(gx-c.pos.x)<9||g.bomba||RM()<.12)&&RM()<.45)this.chuta(j,c,b)}
   else{const vx=b.p.x+b.v.x*.25,vz=b.p.z+b.v.z*.25,ax=gx-vx,az=(j.golZ||0)-vz,m=hip(ax,az)||1,af=(g.peso?b.r+.5:.8);x=vx-ax/m*af-c.pos.x;z=vz-az/m*af-c.pos.z;if(g.peso&&(c.pos.x-b.p.x)*s>0){z+=(c.pos.z>b.p.z?1:-1)*2.4;x-=s*2}if(g.peso&&d<b.r+1.4&&(b.p.x-c.pos.x)*s>0&&RM()<.2)this.carrinho(j,c)}}
  else{x=b.p.x*.45-s*j.W*.42-c.pos.x;z=b.p.z*.55+(c.ordem%4<2?1.6:-1.6)-c.pos.z;const r=j.perto(c.pos,o=>o.time!==c.time);if(r&&r.d<1.8&&RM()<.07)this.carrinho(j,c)}
  if(g.id==='p5fut_nuvens'){const px=c.pos.x+Math.sign(x)*1.4,pz=c.pos.z+Math.sign(z)*1;if(futSolo(j,px,c.pos.z)<0){x=0;z=c.pos.z>=0?3:-3}if(futSolo(j,c.pos.x,pz)<0)z=-Math.sign(c.pos.z)}
  c.quer.set(x,0,z);if(c.quer.length()<.5)c.quer.set(0,0,0)},
 passo(j,dt){const g=j.g,b=j.bs[0],e=j.eu;
  if(g.anda)j.golZ=Math.sin(j.t*.75)*3.6;
  if(!j.acabou&&j.pausa<j.t){if(j.aperta('acao')){if(g.peso)j.pula(e);else e.chB=j.t+.22;e.pul=true}if(j.aperta('acao2'))this.carrinho(j,e)}
  const pt=b.p,per=maisPerto(j,pt);
  for(const c of j.corpos){if(!c.vivo||!j.meu(c)||b.parada>j.t)continue;const x=pt.x-c.pos.x,z=pt.z-c.pos.z,d=hip(x,z)||.01,alt=pt.y+b.r>c.pos.y&&pt.y-b.r<c.pos.y+1.75;c.rapidez=1;
   if(c.chB>j.t&&d<1.55+b.r&&alt&&c.tonto<j.t){this.chuta(j,c,b);continue}
   if(c.pul){c.pul=false;if(d>2.4+b.r&&!g.peso){j.pula(c);c.chB=j.t+.5}}
   const pega=!g.peso&&c.semB<j.t&&c.tonto<j.t&&per&&per.c===c&&pt.y<c.pos.y+1.1&&alt;
   if(pega&&d<1.05+b.r){const fr=frente(c),k=1-Math.exp(-15*dt),tx=c.pos.x+fr.x*(.62+b.r),tz=c.pos.z+fr.z*(.62+b.r);b.v.x=mix(b.v.x,c.vel.x+(tx-pt.x)*10,k);b.v.z=mix(b.v.z,c.vel.z+(tz-pt.z)*10,k);if(b.v.y>2)b.v.y*=.8;c.rapidez=.9;c.tem=j.t;bToque(j,b,c,false)}
   else if(alt&&d<c.r+b.r){const nx=x/d,nz=z/d,vn=(b.v.x-c.vel.x)*nx+(b.v.z-c.vel.z)*nz;if(c.tem>j.t-.1)c.semB=j.t+.4;
    if(g.peso){const vb=-(b.v.x*nx+b.v.z*nz);if(vb>7.5&&c.tonto<j.t){j.empurra(c,-nx*9,6,-nz*9,.9);poeira(j,c.pos,0xffe8a0,16,6);continue}const f0=(c.r+b.r-d);c.pos.x-=nx*f0*.75;c.pos.z-=nz*f0*.75;pt.x+=nx*f0*.25;pt.z+=nz*f0*.25;if(vn<0){const q=Math.min(-vn*1.25,60*dt+2.2);b.v.x+=nx*q;b.v.z+=nz*q;bToque(j,b,c,false)}}
    else{pt.x=c.pos.x+nx*(c.r+b.r);pt.z=c.pos.z+nz*(c.r+b.r);if(vn<0){b.v.x-=nx*vn*1.35;b.v.z-=nz*vn*1.35;if(vn<-6)b.v.y=Math.max(b.v.y,2.5);bToque(j,b,c,vn<-5)}}}
   else if(g.peso&&d<b.r+.2&&c.pos.y>pt.y&&c.pos.y<pt.y+b.r+.15&&c.vel.y<=0){c.vel.y=9;c.pos.y=pt.y+b.r+.16;b.v.x+=c.vel.x*.3;b.v.z+=c.vel.z*.3;if(c.eu)j.som('pulo');bToque(j,b,c,false)}}
  if(b.parada<j.t)futBola(j,b,dt);
  if(b.p.y<-14&&!j.ehDono)b.v.set(0,0,0);
  const fim=faltam(j)<15,val=fim?2:1;if(faltam(j)<15)fala(j,'dobro',j.dur-15,g.bomba?'Pavio curto: vale 2!':'Reta final: GOL VALE 2!');
  if(g.bomba){if(b.parada<j.t){b.x-=dt;const r=b.x;if(Math.floor(r*(r<3?6:2))!==Math.floor((r+dt)*(r<3?6:2))&&r>0)j.som(r<3?1100:760,.6)}}
  if(j.ehDono&&b.parada<j.t&&!j.fimJogo){let t=-1;
   if(g.gol&&Math.abs(b.p.x)>j.W+b.r*.55&&Math.abs(b.p.z-j.golZ)<g.gol/2)t=b.p.x>0?0:1;
   else if(g.bomba&&b.x<=0)t=b.p.x>0?0:1;else if(g.id==='p5fut_nuvens'&&b.p.y<-3)t=b.p.x>0?0:1;
   if(t>=0){const pos=[N2(b.p.x),N2(b.p.z)];j.gol(t,val);b.parada=j.t+4;j.volta=j.t+(g.gol?1.7:1);j.manda('gol',[t,b.ult,val,...pos]);this.fez(j,t,b.ult,val,pos)}
   }
  if(j.ehDono&&j.volta&&j.t>j.volta){j.volta=0;const x=g.gol?0:(RM()-.5)*2;bZera(b,x,g.r+3,(RM()-.5)*3);if(g.bomba)b.x=fim?3.5+RM()*2.5:6+RM()*4;j.manda('meio',[N2(b.p.x),N2(b.p.z),N2(b.x)]);this.meio(j)}
  if(g.super){if(j.est.position.y>-5){j.est.rotation.y+=dt*3;for(const c of j.corpos)if(c.vivo&&j.meu(c)&&hip(c.pos.x-j.est.position.x,c.pos.z-j.est.position.z)<1.1){j.manda('est',[c.ordem,j.estN]);this.estrela(j,c)}}else if(j.t>j.estT){j.estN++;j.poe(j.est,(j.M()-.5)*14,.9,(j.M()-.5)*11);j.som('poder')}}
  if(j.pinos)for(const q of j.pinos){q.luz=Math.max(0,q.luz-dt*3);q.m.scale.set(1+q.luz*.25,1-q.luz*.2,1+q.luz*.25)}},
 estrela(j,c){c.sup=true;j.fagulhas(j.est.position,0xffd23f,20);j.est.position.y=-9;j.estT=j.t+9;if(c.eu){j.som('poder');j.aviso('SUPERCHUTE pronto!',1.4)}else j.flutua(c.pos,'Superchute!')},
 fez(j,t,ult,val,pos){const g=j.g;if(g.bomba){j.explode(V(pos[0],.6,pos[1]),4);j.bs[0].m.visible=false;for(const c of j.corpos)if(c.vivo&&j.meu(c)){const x=c.pos.x-pos[0],z=c.pos.z-pos[1],d=hip(x,z)||1;if(d<4.5)j.empurra(c,x/d*13,8,z/d*13,.8)}j.aviso('BUM! Ponto do '+TN[t]+'!',1.5);j.som('vitoria')}else futGol(j,t,ult,val,pos)},
 meio(j){const b=j.bs[0];b.m.visible=true;b.parada=0;if(j.g.gol)for(const c of j.corpos)if(j.meu(c)){futLugar(j,c);c.semB=0;c.tonto=0}j.som(880);j.onda(V(b.p.x,.1,b.p.z),0xffffff,3)},
 evento(j,n,d,c,de){if(comum(j,n,d))return;if(n==='b')bEvento(j,d);else if(!Array.isArray(d))return;else if(n==='gol'){j.bs[0].parada=j.t+3;j.bs[0].esp=0;this.fez(j,d[0],d[1],d[2],[d[3],d[4]])}else if(n==='meio'){bZera(j.bs[0],d[0],j.g.r+3,d[1]);j.bs[0].x=d[2];this.meio(j)}else if(n==='est'&&j.est){const q=j.corpos.find(o=>o.ordem===d[0]);if(q&&j.est.position.y>-5){this.estrela(j,q);if(!q.eu)q.sup=j.ehDono&&q.bot}}},
 estado:bEstado,recebe(j,l){if(j.bs[0].parada>j.t){return}bRecebe(j,l)},
 desenha(j,dt){vibra(j,dt);const b=j.bs[0],e=j.eu,g=j.g;bDesenha(j,dt,(x,z)=>Math.max(-50,futSolo(j,x,z)));
  if(j.gols)for(const m of j.gols)m.position.z=j.golZ;
  if(b.fogo>j.t&&RM()<.4)j.fagulhas(b.m.position,0xff7a1a,4,2);
  if(g.bomba){const r=b.x,q=r<3?1+Math.abs(Math.sin(r*12))*.35:1+Math.abs(Math.sin(r*4))*.08;b.m.scale.setScalar(1.1*q);j.pavio.scale.setScalar(1+RM());j.anel.visible=b.m.visible;j.anel.position.set(b.p.x,.05,b.p.z);j.anel.scale.setScalar(1.2+(r<3?1.4*Math.abs(Math.sin(r*12)):.4))}
  const bx=lim(b.m.position.x,-j.W,j.W),bz=lim(b.m.position.z,-j.D,j.D),k=1-Math.exp(-5*dt);j.foco3.x=mix(j.foco3.x,lim(e.pos.x*.55+bx*.45,-j.W+6,j.W-6),k);j.foco3.z=mix(j.foco3.z,lim(e.pos.z*.55+bz*.45,-j.D+5,j.D-4.5),k);j.foco3.y=0}});

