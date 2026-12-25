// Pacote 8: jogos de CABEÇA. Pisos, labirintos, salas, bombas, construção, multidões e memória.
const A=window.ARENA,{THREE,f,V,lim,mix}=A;
// ---- Sorteio igual para todos: um gerador por rodada, que não depende de quem jogou o quê ----
const gerador=s=>{const r=A.prng((s*2654435761)>>>0);r();r();r();return Object.assign(r,{i:(a,b)=>a+Math.floor(r()*(b-a+1)),de:a=>a[Math.floor(r()*a.length)],mistura(a){a=[...a];for(let i=a.length;i>1;){const k=Math.floor(r()*i--);[a[i],a[k]]=[a[k],a[i]]}return a}})};
const semear=j=>{const s=j.int(1,1e6);j.ger=n=>gerador(s+n*1013+1);return j.ger(0)};
const sorte=a=>a[Math.floor(Math.random()*a.length)];
const rgb=c=>'#'+c.toString(16).padStart(6,'0');
// ---- Peças repetidas numa malha só ----
const O3=new THREE.Object3D(),COR=new THREE.Color();
const inst=(j,g,m,n,sombra=true)=>{const q=new THREE.InstancedMesh(g,m,n);q.frustumCulled=false;q.castShadow=sombra;q.receiveShadow=true;O3.position.set(0,-999,0);O3.rotation.set(0,0,0);O3.scale.setScalar(.0001);O3.updateMatrix();for(let i=0;i<n;i++)q.setMatrixAt(i,O3.matrix);j.cena.add(q);return q};
const poe=(q,i,x,y,z,a=1,b=a,c=a,ry=0,rx=0,rz=0)=>{O3.position.set(x,y,z);O3.rotation.set(rx,ry,rz);O3.scale.set(a||1e-4,b||1e-4,c||1e-4);O3.updateMatrix();q.setMatrixAt(i,O3.matrix);q.instanceMatrix.needsUpdate=true};
const pinta=(q,i,c)=>{q.setColorAt(i,COR.set(c));q.instanceColor.needsUpdate=true};
const CUBO=()=>f.geo('c1,1,1',()=>new THREE.BoxGeometry(1,1,1)),PLANO=()=>f.geo('p8pl',()=>new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),CIL=()=>f.geo('y1,1,1,18',()=>new THREE.CylinderGeometry(1,1,1,18)),BOLA=()=>f.geo('p8bo',()=>new THREE.SphereGeometry(1,12,9)),ANEL=()=>f.geo('p8an',()=>new THREE.TorusGeometry(1,.08,6,28).rotateX(-Math.PI/2));
const BR=()=>f.mat(0xffffff),LUZ=()=>f.mat(0xffffff,{emissive:0xffffff,emissiveIntensity:.35});
// sólido sem desenho próprio (o desenho vem de uma malha repetida)
const fantas=(j,x,y,z,w,h,d,o)=>{const m=new THREE.Object3D();m.position.set(x,y,z);j.solido(m,w,h,d,o);return m};
// ---- Figuras desenhadas ----
const TEX=new Map(),textura=(k,fn,w=128,h=128)=>{if(!TEX.has(k)){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.fixa=true;TEX.set(k,t)}return TEX.get(k)};
const pol=(x,n,r,r2=r,a0=-Math.PI/2)=>{x.beginPath();for(let i=0;i<n;i++){const a=a0+i*6.2832/n,q=i%2?r2:r;x.lineTo(Math.cos(a)*q,Math.sin(a)*q)}x.closePath();x.fill()};
const SIMB=[
 ['estrela','#ffd23f',x=>pol(x,10,46,20)],
 ['coração','#ff4d6d',x=>{x.beginPath();x.moveTo(0,40);x.bezierCurveTo(-70,-8,-34,-58,0,-22);x.bezierCurveTo(34,-58,70,-8,0,40);x.fill()}],
 ['lua','#c9b6ff',x=>{x.beginPath();x.arc(0,0,42,.7,5.6);x.arc(20,0,32,5.2,1.1,true);x.closePath();x.fill()}],
 ['raio','#ff9f1c',x=>{x.beginPath();for(const[a,b]of[[8,-48],[-30,8],[-4,8],[-12,48],[30,-12],[4,-12],[20,-48]])x.lineTo(a,b);x.closePath();x.fill()}],
 ['gota','#37b6ff',x=>{x.beginPath();x.moveTo(0,-48);x.bezierCurveTo(50,14,30,44,0,44);x.bezierCurveTo(-30,44,-50,14,0,-48);x.fill()}],
 ['flor','#ff7ad9',x=>{for(let i=0;i<6;i++){x.beginPath();x.arc(Math.cos(i*1.047)*25,Math.sin(i*1.047)*25,18,0,7);x.fill()}x.fillStyle='#fff3b0';x.beginPath();x.arc(0,0,13,0,7);x.fill()}],
 ['trevo','#3ddc68',x=>{for(const[a,b]of[[0,-22],[-22,4],[22,4]]){x.beginPath();x.arc(a,b,21,0,7);x.fill()}x.fillRect(-5,4,10,42)}],
 ['cruz','#f4f4f8',x=>{x.fillRect(-15,-44,30,88);x.fillRect(-44,-15,88,30)}],
 ['anel','#2ee6c5',x=>{x.beginPath();x.arc(0,0,44,0,7);x.arc(0,0,22,0,7,true);x.fill()}],
 ['triângulo','#a4f03f',x=>pol(x,3,50)]];
const figura=(x,k,cx,cy,t,cor)=>{x.save();x.translate(cx,cy);x.scale(t/110,t/110);x.fillStyle=cor||SIMB[k][1];x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=6;SIMB[k][2](x);x.restore()};
const texSimb=k=>textura('s'+k,(x,w)=>figura(x,k,w/2,w/2,w*.84));
const texLetra=(t,cor='#17110f')=>textura('l'+t+cor,(x,w)=>{x.fillStyle=cor;x.textAlign='center';x.textBaseline='middle';x.font=`800 ${String(t).length>1?74:96}px Rubik,sans-serif`;x.fillText(t,w/2,w/2+5)});
const matTex=t=>new THREE.MeshLambertMaterial({map:t,transparent:true,depthWrite:false});
const escreve=(x,t,cx,cy,tam,cor='#fff6ea',larg=730)=>{x.textAlign='center';x.textBaseline='middle';x.font=`800 ${tam}px Rubik,sans-serif`;const m=x.measureText(t).width;if(m>larg)x.font=`800 ${tam*larg/m}px Rubik,sans-serif`;x.fillStyle=cor;x.fillText(t,cx,cy)};
// Telão 3D: um quadro com moldura, redesenhado só quando muda
const telao=(j,x,y,z,w=9,h=4.2,o={})=>{const c=document.createElement('canvas');c.width=768;c.height=Math.round(768*h/w);const cx=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,fog:false}));const g=new THREE.Group(),b=f.malha(CUBO(),o.cor||0x3a2a5c);b.scale.set(w+.5,h+.5,.35);b.position.z=-.22;g.add(b,q);if(o.pes!==false)for(const s of[-1,1]){const p=f.malha(CUBO(),0x55506a);p.scale.set(.4,y+4,.4);p.position.set(s*w*.4,-(y+4)/2-h*.4,-.3);g.add(p)}
  g.position.set(x,y,z);g.rotation.x=o.incl??-.12;g.rotation.y=o.ry||0;j.cena.add(g);return{g,c,mostra(fn,fundo='#1d1430'){cx.fillStyle=fundo;cx.fillRect(0,0,c.width,c.height);fn(cx,c.width,c.height);t.needsUpdate=true}}};
// ---- Empurrão, usado em quase todos ----
const soco=(j,c,fo=11,espera=.75)=>{if((c.soq||0)>j.t||!c.vivo)return null;c.soq=j.t+espera;c.golpe=j.t+.3;const d=V(-Math.sin(c.ry),0,-Math.cos(c.ry));c.vel.addScaledVector(d,3);if(c.eu)j.som('tiro');let pegou=null;for(const o of j.corpos)if(o!==c&&o.vivo&&Math.abs(o.pos.y-c.pos.y)<1.8){const q=o.pos.clone().sub(c.pos).setY(0);if(q.length()<2.1&&q.normalize().dot(d)>.3){j.empurra(o,d.x*fo,3.5,d.z*fo);j.fagulhas(o.pos.clone().setY(o.pos.y+1),0xffffff,8);pegou??=o}}return pegou};
const rumo=(c,x,z,perto=.25)=>{const dx=x-c.pos.x,dz=z-c.pos.z,d=Math.hypot(dx,dz);if(d<perto)c.quer.set(0,0,0);else c.quer.set(dx/d,0,dz/d);return d};
// Pisada: verdadeiro no instante em que o corpo cai de um pulo
const pisou=c=>{const a=c._ar||0;if(!c.chao){c._ar=Math.max(a,c.pos.y-(c._base??c.pos.y));return false}c._base=c.pos.y;c._ar=0;return a>.35};
const escurece=(j,k)=>{j.cena.traverse(o=>{if(o.isHemisphereLight){o.intensity*=k;j.hemi=o}});j.sol.intensity*=k};
// Piso de ladrilhos que caem, voltam, giram e mostram figuras
const piso=(j,nx,nz,l,figs,o={})=>{const n=nx*nz,esp=o.esp||.7,corpo=inst(j,CUBO(),BR(),n),cima=figs.map(t=>inst(j,PLANO(),matTex(t),n,false)),P={n,nx,nz,l,y:new Float32Array(n),fig:new Int16Array(n).fill(-1),fx:[],fz:[],giro:0,d:[],vira:new Float32Array(n)};
  for(let i=0;i<n;i++){P.fx[i]=(i%nx-(nx-1)/2)*l;P.fz[i]=(Math.floor(i/nx)-(nz-1)/2)*l;P.d[i]=fantas(j,P.fx[i],-esp/2,P.fz[i],l*(o.junta||1),esp,l*(o.junta||1));pinta(corpo,i,0xffffff)}
  P.cor=(i,c)=>pinta(corpo,i,c);P.x=i=>P.fx[i]*Math.cos(P.giro)+P.fz[i]*Math.sin(P.giro);P.z=i=>P.fz[i]*Math.cos(P.giro)-P.fx[i]*Math.sin(P.giro);
  P.em=p=>{const c=Math.cos(P.giro),s=Math.sin(P.giro),x=p.x*c-p.z*s,z=p.x*s+p.z*c,a=Math.floor(x/l+nx/2),b=Math.floor(z/l+nz/2);return a<0||b<0||a>=nx||b>=nz?-1:b*nx+a};
  P.pinta=()=>{for(let i=0;i<n;i++){const x=P.x(i),z=P.z(i),y=P.y[i],m=P.d[i];m.position.set(x,y-esp/2,z);m.rotation.y=P.giro;m.solido.on=y>-3;const v=P.vira[i];poe(corpo,i,x,y-esp/2,z,l*.95,esp,l*.95,P.giro);for(let k=0;k<cima.length;k++)if(k===P.fig[i])poe(cima[k],i,x,y+.02,z,l*.84*(1-v),1,l*.84,P.giro);else if(P['_'+k+'_'+i]!==0)poe(cima[k],i,0,-999,0,0);if(P.fig[i]>=0&&P._u?.[i]!==P.fig[i]){}for(let k=0;k<cima.length;k++)P['_'+k+'_'+i]=k===P.fig[i]?1:0}};
  P.pinta();return P};

// ==== 1. Piso com símbolos ====
{const CORN=[['VERMELHO',0xff4d4d,'#ff4d4d'],['AZUL',0x3d8bff,'#3d8bff'],['VERDE',0x35c95a,'#35c95a'],['AMARELO',0xffd23f,'#ffd23f'],['ROXO',0xa066ff,'#a066ff'],['LARANJA',0xff8c1a,'#ff8c1a']];
const PAL='GATO BOLA PIPA SAPO FOGO LUA CASA PATO RATO DADO MAPA NAVE VACA SUCO LIMA BOMBA PRAIA PEDRA TIGRE PEIXE FESTA CHAVE NUVEM MONSTRO FOGUETE JACARE PIPOCA PIRATA GIRAFA ZEBRA QUEIJO XADREZ'.split(' ');
const REG=[r=>['números PARES',x=>x%2===0],r=>['números ÍMPARES',x=>x%2===1],r=>{const n=r.i(9,14);return['MAIOR que '+n,x=>x>n]},r=>{const n=r.i(7,12);return['MENOR que '+n,x=>x<n]},r=>['múltiplo de 3',x=>x%3===0],r=>['múltiplo de 5',x=>x%5===0],r=>{const a=r.i(2,9),b=r.i(2,10);return[a+' + '+b+' = ?',x=>x===a+b]},r=>{const a=r.i(2,5),b=r.i(2,4);return[a+' x '+b+' = ?',x=>x===a*b]},r=>{const a=r.i(12,20),b=r.i(2,9);return[a+' - '+b+' = ?',x=>x===a-b]},r=>['termina em 1, 2 ou 3',x=>[1,2,3].includes(x%10)]];
A.jogo({base:'p8piso',cat:'Cabeça',tipo:'sobrevive',dur:58,bots:3,botao:'Pular',botao2:'Empurrar',op:{vel:7.6,pulo:8.6},
 variacoes:[
  {id:'simbolo',nome:'Chão de figuras',como:'O telão mostra uma figura: corra para um ladrilho igual antes de o resto cair! WASD anda, espaço pula, Shift empurra os outros.',tema:'ceu',nx:6,l:2.7},
  {id:'regra',nome:'Conta ou cai',como:'O telão manda uma regra ou conta. Fique num número que obedece; os outros despencam na lava! Espaço pula, Shift empurra.',tema:'lava',nx:6,l:2.7,num:true},
  {id:'memoria',nome:'Decore o chão',como:'Decore onde está cada figura: elas somem! Depois o telão pede uma. Vá para o lugar certo. Espaço pula, Shift empurra.',tema:'espaco',nx:5,l:3.1,mem:true},
  {id:'tinta',nome:'Tinta mentirosa',como:'O telão diz se vale a PALAVRA ou a cor da TINTA. Corra para essa cor no disco que gira! Espaço pula, Shift empurra.',tema:'neon',nx:6,l:2.6,tinta:true},
  {id:'teclado',nome:'Teclado gigante',como:'Escreva a palavra do telão PULANDO em cima de cada letra, na ordem. Espaço pula, Shift empurra. Cada palavra pronta vale bônus!',tipo:'pontos',unid:['ponto','pontos'],tema:'doce',nx:9,nz:3,l:2.5,tec:true,dur:55}],
 cria(j){const g=j.g,r=semear(j);j.queda=-9;j.ambiente(g.tema,{y:-12,raio:30,enfeite:true});j.camera={...j.camera,dist:14,alt:12,suave:5};j.foco3=V();
  const nx=g.nx,nz=g.nz||nx,m=nz*g.l/2;j.tel=telao(j,0,g.tec?3:2.9,-m*(g.tinta?1.42:1)-2.4,10,4.2);
  if(g.tec){j.camera={...j.camera,dist:10,alt:11};const le=r.mistura('ABCDEFGHIJLMNOPQRSTUVXZ'.split('')).slice(0,23);while(le.length<27)le.push('AEIO'[le.length-23]);j.letras=r.mistura(le);const un=[...new Set(j.letras)];j.P=piso(j,nx,nz,g.l,un.map(t=>texLetra(t)),{junta:.94});j.letras.forEach((t,i)=>{j.P.fig[i]=un.indexOf(t);j.P.cor(i,A.CORES[(i*3+(i/9|0))%10])});
   j.pals=r.mistura(PAL.filter(p=>[...p].every(l=>le.includes(l))));for(const c of j.corpos){c.p=0;c.q=0;c.pos.set((c.ordem-(j.corpos.length-1)/2)*1.6,.02,g.l)}this.palavra(j);j.queda=-7;j.base=inst(j,CUBO(),f.mat(0x7a3d6b),1);poe(j.base,0,0,-1.6,0,nx*g.l+1,1.2,nz*g.l+1);fantas(j,0,-1.6,0,nx*g.l+1,1.2,nz*g.l+1);return}
  j.figs=g.num?Array.from({length:21},(_,i)=>texLetra(i+1)):g.tinta?[]:SIMB.map((_,k)=>texSimb(k));j.P=piso(j,nx,nz,g.l,j.figs);
  // Todas as rodadas nascem aqui, iguais para todos
  let t=1.5;j.rod=[];for(let k=0;t<70;k++){const q=j.ger(k+1),n=j.P.n,boas=Math.max(1,(g.mem?6:9)-Math.floor(k*(g.mem?1:1.15))),ord=q.mistura([...Array(n).keys()]),certo=new Set(ord.slice(0,boas)),fig=[];let o={k,t0:t,certo,fig,boas};
   const ver=g.mem?Math.max(2.4,4.6-k*.3):0,cham=Math.max(g.mem?2.1:1.9,(g.num?5.6:4.8)-k*.38);o.t1=t+ver;o.t2=o.t1+cham;o.t3=o.t2+1.7;t=o.t3+1.1;
   if(g.num){let rg,sim,nao;do{rg=q.de(REG.slice(0,k<2?6:10))(q);sim=[];nao=[];for(let x=1;x<=21;x++)(rg[1](x)?sim:nao).push(x)}while(!sim.length);o.txt=rg[0];for(let i=0;i<n;i++)fig[i]=q.de(certo.has(i)?sim:nao)-1}
   else if(g.tinta){const a=q.i(0,5);let b=q.i(0,4);if(b>=a)b++;o.pal=a;o.cor=b;o.vale=k?q.i(0,1):1;const al=o.vale?b:a;for(let i=0;i<n;i++){let x=q.i(0,4);if(x>=al)x++;fig[i]=certo.has(i)?al:x}}
   else{const cj=q.mistura([...SIMB.keys()]).slice(0,g.mem?5:8);o.alvo=cj[0];for(let i=0;i<n;i++)fig[i]=certo.has(i)?cj[0]:cj[q.i(1,cj.length-1)];if(!g.mem&&k>=4&&k%2===0){o.troca=q.mistura([...Array(n).keys()])}}
   j.rod.push(o)}
  j.k=-1;for(const c of j.corpos)j.lugar(c,3.5);j.tel.mostra((x,w,h)=>escreve(x,'PREPARE-SE!',w/2,h/2,100,'#ffd23f'))},
 palavra(j){const c=j.eu,p=j.pals[c.p%j.pals.length];j.tel.mostra((x,w,h)=>{const n=p.length,t=Math.min(110,640/n);escreve(x,'PULE NAS LETRAS',w/2,46,40,'#c9b6ff');for(let i=0;i<n;i++){const X=w/2+(i-(n-1)/2)*(t+8);x.fillStyle=i<c.q?'#35c95a':i===c.q?'#ffd23f':'#4a3c6b';x.beginPath();x.roundRect(X-t/2,h*.55-t/2,t,t,12);x.fill();escreve(x,p[i],X,h*.55+4,t*.74,i<=c.q?'#17110f':'#fff6ea')}})},
 monta(j,o){const g=j.g,P=j.P;for(let i=0;i<P.n;i++){if(g.tinta)P.cor(i,CORN[o.fig[i]][1]);else{P.fig[i]=o.fig[i];P.cor(i,g.num?[0xffe3b0,0xffc98a][(i+(i/P.nx|0))%2]:g.mem?0x5a4fa0:[0x3d4f8f,0x4a5fa8][(i+(i/P.nx|0))%2])}}
  if(g.mem)j.tel.mostra((x,w,h)=>{escreve(x,'DECORE O CHÃO!',w/2,h/2,90,'#ffd23f')});else this.chama(j,o)},
 chama(j,o){const g=j.g;o.cham=true;j.som('poder');j.tel.mostra((x,w,h)=>{if(g.num){escreve(x,'FIQUE NO',w/2,60,44,'#ffb27a');escreve(x,o.txt,w/2,h*.6,120,'#fff6ea',w-50)}
   else if(g.tinta){escreve(x,o.vale?'VALE A COR DA TINTA':'VALE A PALAVRA ESCRITA',w/2,58,48,'#fff6ea');escreve(x,CORN[o.pal][0],w/2,h*.62,140,CORN[o.cor][2],w-50)}
   else{figura(x,o.alvo,w*.3,h/2,h*.78);escreve(x,SIMB[o.alvo][0].toUpperCase(),w*.7,h/2,70,SIMB[o.alvo][1],w*.5)}});j.aviso(g.num?o.txt:g.tinta?(o.vale?'Vale a TINTA!':'Vale a PALAVRA!'):SIMB[o.alvo][0].toUpperCase()+'!',2)},
 vale(j,o,i){return o.troca&&j.t>o.meio?o.certo.has(o.troca[i]):o.certo.has(i)},
 bot(j,c,dt){const g=j.g,P=j.P;if(g.tec){const p=j.pals[c.p%j.pals.length],i=j.letras.indexOf(p[c.q]);if((c.esp||0)>j.t){c.quer.set(0,0,0);return}if(rumo(c,P.x(i),P.z(i),.5)<.6&&c.chao){c.pulaJa=true;c.esp=j.t+.75+Math.random()*.7}return}
  const o=j.rod[j.k];if(!o)return;if(c.rk!==o.k+(o.troca&&j.t>o.meio?.5:0)){c.rk=o.k+(o.troca&&j.t>o.meio?.5:0);c.pensa=Math.max(j.t,o.t1)+.4+Math.random()*1.1;c.alvo8=-1}
  if(j.t<o.t1){if(Math.random()<.02)c.quer.set(Math.random()-.5,0,Math.random()-.5);return}if(j.t<c.pensa)return;if(c.alvo8<0){let m=1e9;const errado=Math.random()<.03+o.k*.02;for(let i=0;i<P.n;i++)if(this.vale(j,o,i)!==errado){const d=Math.hypot(P.x(i)-c.pos.x,P.z(i)-c.pos.z)+Math.random()*2;if(d<m){m=d;c.alvo8=i}}}
  if(j.t<o.t3){if(rumo(c,P.x(c.alvo8),P.z(c.alvo8),.5)<1.5&&Math.random()<.02)soco(j,c)}else rumo(c,0,0,3)},
 caiu(j,c){if(j.g.tec){c.pos.set(0,3,0);c.vel.set(0,0,0)}else j.elimina(c)},
 passo(j,dt){const g=j.g,P=j.P,e=j.eu;if(j.aperta('acao2')&&e.vivo)soco(j,e);if(e.vivo)j.foco3.set(e.pos.x*.55,Math.max(0,e.pos.y*.3),e.pos.z*.5-2.6);
  if(g.tec){const baixo=new Set;for(const c of j.corpos){if(!c.vivo)continue;const i=P.em(c.pos);if(i>=0&&c.pos.y<.4)baixo.add(i);if(!j.meu(c)||!pisou(c)||i<0)continue;const p=j.pals[c.p%j.pals.length];if(j.letras[i]===p[c.q]){c.q++;const fim=c.q>=p.length,v=(fim?4:1)*(j.t>40?2:1);j.onda(V(P.x(i),.1,P.z(i)),0xffffff,2);if(c.eu)j.ponto(v);else c.pts+=v;if(fim){c.p++;c.q=0;if(c.eu){j.som('vitoria');j.fagulhas(c.pos,0xffd23f,30,8);j.aviso(p+'!')}}if(c.eu)this.palavra(j)}else if(c.eu){j.som('tic');}}
   for(let i=0;i<P.n;i++)P.y[i]=mix(P.y[i],baixo.has(i)?-.22:0,Math.min(1,dt*14));if(j.t>40&&!j.dobro){j.dobro=true;j.aviso('Pontos em DOBRO!',2);j.som('poder')}P.pinta();return}
  if(g.tinta)P.giro=Math.max(0,j.t-1.5)*(.16+Math.min(.3,j.t*.006));
  while(j.rod[j.k+1]&&j.t>=j.rod[j.k+1].t0){const o=j.rod[++j.k];o.meio=o.t1+(o.t2-o.t1)*.45;this.monta(j,o)}
  const o=j.rod[j.k];if(!o){P.pinta();return}
  if(g.mem&&!o.cham&&j.t>=o.t1){for(let i=0;i<P.n;i++)P.fig[i]=-1;this.chama(j,o)}
  if(o.troca&&!o.trocou&&j.t>o.meio){o.trocou=true;j.aviso('TROCOU TUDO!');j.som('erro');j.tremor(.3);for(let i=0;i<P.n;i++)P.fig[i]=o.fig[o.troca[i]]}
  const falta=Math.ceil(o.t2-j.t);if(falta<=3&&falta>0&&o.tique!==falta){o.tique=falta;j.som('tic')}
  if(j.t>=o.t2&&!o.caiu){o.caiu=true;j.som('explode');j.tremor(.35);if(g.mem)for(let i=0;i<P.n;i++)P.fig[i]=o.fig[i]}
  for(let i=0;i<P.n;i++)P.y[i]=j.t<o.t2||this.vale(j,o,i)?0:j.t<o.t3?-Math.min(14,(j.t-o.t2)**2*16):-Math.max(0,1-(j.t-o.t3)/.8)*8;
  P.pinta()}})}

// ==== 2. Labirintos ====
{const labir=(r,n,m,furos=0,sala=true)=>{const L={n,m,e:Array(n*m).fill(false),s:Array(n*m).fill(false)},vis=Array(n*m).fill(false),p=[0];vis[0]=true;while(p.length){const c=p[p.length-1],x=c%n,y=c/n|0,o=[];if(x<n-1&&!vis[c+1])o.push(c+1);if(x&&!vis[c-1])o.push(c-1);if(y<m-1&&!vis[c+n])o.push(c+n);if(y&&!vis[c-n])o.push(c-n);if(!o.length){p.pop();continue}const d=r.de(o);if(d===c+1)L.e[c]=true;else if(d===c-1)L.e[d]=true;else if(d===c+n)L.s[c]=true;else L.s[d]=true;vis[d]=true;p.push(d)}
  for(let k=0;k<furos;k++){const c=r.i(0,n*m-1);if(r()<.5){if(c%n<n-1)L.e[c]=true}else if(c<n*(m-1))L.s[c]=true}if(sala){L.e[0]=L.e[n]=L.s[0]=L.s[1]=true}return L};
const viz=(L,c)=>{const o=[],n=L.n,x=c%n;if(L.e[c])o.push(c+1);if(x&&L.e[c-1])o.push(c-1);if(L.s[c])o.push(c+n);if(c>=n&&L.s[c-n])o.push(c-n);return o};
const dist=(L,g)=>{const D=Array(L.n*L.m).fill(99),q=[g];D[g]=0;for(let i=0;i<q.length;i++)for(const v of viz(L,q[i]))if(D[v]===99){D[v]=D[q[i]]+1;q.push(v)}D.max=Math.max(...D.filter(x=>x<99));return D};
const PX=(L,l,c)=>(c%L.n-(L.n-1)/2)*l,PZ=(L,l,c)=>((c/L.n|0)-(L.m-1)/2)*l,CEL=(L,l,p)=>lim(Math.floor(p.x/l+L.n/2),0,L.n-1)+L.n*lim(Math.floor(p.z/l+L.m/2),0,L.m-1);
const muros=(L,l,e)=>{const o=[],{n,m}=L,X=x=>(x-n/2)*l,Z=z=>(z-m/2)*l;for(let y=0;y<=m;y++){let a=-1;for(let x=0;x<=n;x++){const h=x<n&&(y===0||y===m||!L.s[(y-1)*n+x]);if(h&&a<0)a=x;if(!h&&a>=0){o.push([(X(a)+X(x))/2,Z(y),(x-a)*l+e,e]);a=-1}}}for(let x=0;x<=n;x++){let a=-1;for(let y=0;y<=m;y++){const h=y<m&&(x===0||x===n||!L.e[y*n+x-1]);if(h&&a<0)a=y;if(!h&&a>=0){o.push([X(x),(Z(a)+Z(y))/2,e*.98,(y-a)*l+e]);a=-1}}}return o};
const ergue=(j,L,l,h,cor,topo,y=0,e=.35)=>{const M=muros(L,l,e),q=inst(j,CUBO(),f.mat(cor),M.length),t=inst(j,CUBO(),f.mat(topo),M.length,false);M.forEach(([x,z,w,d],i)=>{poe(q,i,x,y+h/2,z,w,h,d);poe(t,i,x,y+h+.05,z,w+.1,.12,d+.1);fantas(j,x,y+h/2+1,z,w,h+2,d)});return[q,t]};
const chaveM=cor=>f.grupo([f.toro(.22,.07,cor,{brilho:.5}),0,.35],[f.caixa(.1,.55,.1,cor,{brilho:.5}),0,-.08],[f.caixa(.22,.09,.1,cor,{brilho:.5}),.12,-.3],[f.caixa(.16,.09,.1,cor,{brilho:.5}),.1,-.14]);
const CH=[0xff5a5a,0x4db5ff,0xffd23f];
A.jogo({base:'p8lab',cat:'Cabeça',tipo:'chegada',dur:60,bots:3,botao:'Pular',botao2:'Empurrar',op:{vel:7,pulo:8.6},
 variacoes:[
  {id:'escuro',nome:'Labirinto no escuro',como:'Primeira pessoa, só com sua lanterna! Ache a coluna de luz verde. Mouse olha, WASD anda e espaço pula para espiar por cima do muro.',op:{vel:6,pulo:9.4},seta:false},
  {id:'muda',nome:'O jardim que muda',como:'Chegue ao troféu no meio do jardim. A cada poucos segundos as cercas trocam de lugar! WASD anda, Shift empurra.'},
  {id:'chaves',nome:'Ladrões de chaves',como:'Junte as 3 chaves coloridas e corra para o cofre no centro. Shift empurra e ROUBA uma chave de quem estiver na sua frente!'},
  {id:'touro',nome:'O touro de pedra',como:'Pegue cristais no labirinto e fuja do touro! Se ele acertar você, 3 cristais se perdem. Shift empurra os outros na direção dele.',tipo:'pontos',unid:['cristal','cristais'],dur:55},
  {id:'torre',nome:'Torre dos buracos',como:'Ache o buraco de cada andar e despenque até o troféu lá embaixo. Os canos de vento azuis jogam você de volta para cima!'}],
 cria(j){const g=j.g,r=semear(j),id=g.id.slice(6);j.id=id;const N=id==='escuro'?8:id==='torre'?6:id==='touro'?8:9,l=3;j.l=l;j.lz=l;
  const junta=(c,x,z,y=.02)=>{const k=j.corpos.length,a=c.ordem/k*6.283;c.pos.set(x+Math.cos(a)*(k>1?1.5:0),y,z+Math.sin(a)*(k>1?1.5:0));c.rapidez=c.bot?.62+Math.random()*.16:1};
  if(id==='escuro'){j.ambiente('caverna',{enfeite:false,nevoa:7});escurece(j,.12);j.sol.castShadow=false;j.camera={...j.camera,modo:'primeira',fov:70,sens:.0026};const L=j.L=labir(r,N,N,5);j.alvo=N*N-1;j.D=dist(L,j.alvo);ergue(j,L,l,2.7,0x7a6f96,0xa89cc8);j.chao(N*l+4,N*l+4,0x5a5170);
   j.lam=new THREE.PointLight(0xffc98a,40,11,1.6);j.cena.add(j.lam);const x=PX(L,l,j.alvo),z=PZ(L,l,j.alvo);const co=new THREE.Mesh(new THREE.CylinderGeometry(.7,.7,40,16,1,true),new THREE.MeshBasicMaterial({color:0x46ff9a,transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false,fog:false}));j.poe(co,x,20,z);j.poe(new THREE.PointLight(0x46ff9a,30,9,1.6),x,1.8,z);
   const cr=[f.cristal(0x7ff0dc,1.1),f.cristal(0xf58ad7,1.1),f.cristal(0xa98bff,1.1)];for(let i=0;i<16;i++){const c=r.i(2,N*N-2),m=cr[i%3].clone();j.poe(m,PX(L,l,c)+(r()<.5?-1:1)*1.05,.4,PZ(L,l,c)+(r()<.5?-1:1)*1.05);m.rotation.z=r()-.5}
   j.pega=inst(j,PLANO(),new THREE.MeshBasicMaterial({color:0xffb35c,transparent:true,opacity:.6,depthWrite:false}),90,false);j.pn=0;j.ult=V(99);for(const c of j.corpos){junta(c,PX(L,l,0)+l/2,PZ(L,l,0)+l/2);if(!c.eu){const b=f.esfera(.16,c.cor,{brilho:2},8);b.position.set(.5,1.2,-.3);c.malha.add(b)}}j.yaw=-Math.PI*.75;return}
  if(id==='torre'){j.ambiente('por',{y:-26,raio:26});j.camera={...j.camera,dist:6,alt:15,suave:9};j.queda=-60;j.And=[];const H=7,cores=[[0xd98a5a,0xffd9a0,0xf0c48a],[0x6a8fd0,0xc8e0ff,0x9cb8e8],[0x5fae7a,0xd0ffd8,0x9cd8ac]];let ent=0;
   for(let a=0;a<3;a++){const L=labir(r,N,N,3,a===0),y=-a*H,De=dist(L,ent),longe=[...De.keys()].sort((p,q)=>De[q]-De[p]),bur=a<2?[longe[0]]:[],D=dist(L,longe[0]);let v=ent;const rota=new Set([ent]);while(v!==longe[0]){v=viz(L,v).find(x=>D[x]<D[v]);rota.add(v)}const vento=a?r.mistura([...De.keys()].filter(c=>!rota.has(c)&&De[c]>1)).slice(0,a+1):[];const ms=ergue(j,L,l,1.7,cores[a][0],cores[a][1],y);
    // piso em faixas, com o buraco aberto
    const fx=[];for(let q=0;q<N;q++){let s=-1;for(let x=0;x<=N;x++){const ok=x<N&&!bur.includes(q*N+x);if(ok&&s<0)s=x;if(!ok&&s>=0){fx.push([((s+x)/2-N/2)*l,(q-(N-1)/2)*l,(x-s)*l]);s=-1}}}const pi=inst(j,CUBO(),f.mat(cores[a][2]),fx.length);fx.forEach(([x,z,w],i)=>{poe(pi,i,x,y-.25,z,w,.5,l);fantas(j,x,y-.25,z,w,.5,l)});ms.push(pi);
    for(const c of bur){const m=f.toro(1.25,.12,0x17110f);m.rotation.x=Math.PI/2;j.poe(m,PX(L,l,c),y+.02,PZ(L,l,c));ms.push(m)}for(const c of vento){const m=f.grupo([f.cilindro(.9,.9,.16,0x2ee6ff,{brilho:.7}),0,.08],[f.cone(.4,.8,0xffffff,{brilho:.5}),0,.6]);j.poe(m,PX(L,l,c),y,PZ(L,l,c));ms.push(m)}
    j.And.push({L,D,y,vento,ms,alvo:longe[0]});ent=longe[0]}
   const u=j.And[2];j.trofeu=j.poe(f.grupo([f.cilindro(.7,.8,.5,0x8a5528),0,.25],[f.estrela(0xffd23f,.7),0,1.4]),PX(u.L,l,u.alvo),u.y,PZ(u.L,l,u.alvo));u.ms.push(j.trofeu);for(const c of j.corpos)junta(c,PX(u.L,l,0)+l/2,PZ(u.L,l,0)+l/2);return}
  const t=N*l;j.ambiente(id==='touro'?'deserto':id==='chaves'?'noite':'campo',{raio:26,y:0});j.camera={...j.camera,dist:id==='muda'?6:7,alt:id==='muda'?16:14,suave:9};j.chao(t+3,t+3,id==='touro'?0xdcb277:id==='chaves'?0x55618a:0x86cf66);
  if(id==='muda'){j.Ls=[];for(let k=0;k<11;k++){const L=labir(j.ger(k+5),N,N,12);L.D=dist(L,(N*N-1)/2);j.Ls.push(L)}j.L=j.Ls[0];j.k=0;j.par=[];for(let c=0;c<N*N;c++){if(c%N<N-1)j.par.push({c,e:1,x:PX(j.L,l,c)+l/2,z:PZ(j.L,l,c),w:.4,d:l+.3});if(c<N*(N-1))j.par.push({c,e:0,x:PX(j.L,l,c),z:PZ(j.L,l,c)+l/2,w:l+.3,d:.4})}j.cer=inst(j,CUBO(),f.mat(0x2f8f46),j.par.length);j.flo=inst(j,BOLA(),f.mat(0xff8ac4),j.par.length,false);for(const p of j.par){p.y=(p.e?j.L.e:j.L.s)[p.c]?-1.9:0;p.s=fantas(j,p.x,p.y+1.6,p.z,p.w,3.2,p.d)}
   for(const[x,z,w,d]of[[0,-t/2,t+.5,.5],[0,t/2,t+.5,.5],[-t/2,0,.5,t],[t/2,0,.5,t]])j.bloco(x,1,z,w,2,d,0x1f6f38);j.trofeu=j.poe(f.grupo([f.cilindro(.7,.9,.7,0xf4f4f8),0,.35],[f.estrela(0xffd23f,.75),0,1.7]),0,0,0);const q=[0,N-1,N*(N-1),N*N-1];for(const c of j.corpos){const p=q[c.ordem%4];junta(c,PX(j.L,l,p),PZ(j.L,l,p));c.pos.x=PX(j.L,l,p)+((c.ordem>>2)-1)*.8;c.pos.z=PZ(j.L,l,p)}return}
  const L=j.L=labir(r,N,N,id==='touro'?26:16,false);ergue(j,L,l,1.7,id==='touro'?0xb98650:0x39406b,id==='touro'?0xe8c890:0x7a86c8);
  if(id==='chaves'){const m=(N*N-1)/2;j.alvo=m;j.D=dist(L,m);const cant=r.mistura([N+1,2*N-2,N*(N-2)+1,N*(N-1)-2]);j.ini=cant[3];j.chs=cant.slice(0,3).map((c,i)=>{const k=chaveM(CH[i]);j.poe(k,PX(L,l,c),1,PZ(L,l,c));k.scale.setScalar(1.5);return{c,m:k,D:dist(L,c)}});j.cofre=j.poe(f.grupo([f.caixa(1.7,1.5,1.7,0x9aa3b8,{metalness:.5}),0,.75],[f.cilindro(.42,.42,.15,0xffd23f,{brilho:.4},16),0,1.56]),0,0,0);
   for(const c of j.corpos){junta(c,PX(L,l,j.ini),PZ(L,l,j.ini));c.pos.x=PX(L,l,j.ini)+(c.pos.x-PX(L,l,j.ini))*.6;c.pos.z=PZ(L,l,j.ini)+(c.pos.z-PZ(L,l,j.ini))*.6;c.dados=[0];c.ico=CH.map(k=>{const m=chaveM(k);m.scale.setScalar(.8);j.cena.add(m);return m})}return}
  // touro
  j.gem=inst(j,f.geo('oc',()=>new THREE.OctahedronGeometry(.5)),f.mat(0x35f0d0,{emissive:0x35f0d0,emissiveIntensity:.5}),30);j.gs=[];for(let i=0;i<30;i++)j.gs.push({v:0,t:0,...this.lugarGema(j,i,0)});
  const p=0x8c8478,to=f.grupo([f.caixa(1.3,1.1,1.9,p),0,1.15],[f.caixa(.95,.9,.8,0x6e675c),0,1.45,-1.2],[f.cone(.17,.8,0xfff6dc),.62,1.95,-1.3,-.7,0,-.6],[f.cone(.17,.8,0xfff6dc),-.62,1.95,-1.3,-.7,0,.6],[f.caixa(.16,.14,.06,0xff2a1a,{brilho:2}),.24,1.6,-1.62],[f.caixa(.16,.14,.06,0xff2a1a,{brilho:2}),-.24,1.6,-1.62]);to.pe=[];for(const[x,z]of[[.42,-.6],[-.42,-.6],[.42,.6],[-.42,.6]]){const q=f.caixa(.34,.7,.34,0x6e675c);q.position.set(x,.35,z);to.add(q);to.pe.push(q)}j.touro=j.poe(to,0,0,0);j.tv={x:0,z:0,ry:0};
  const q=[0,N-1,N*(N-1),N*N-1];for(const c of j.corpos){const p=q[c.ordem%4];c.pos.set(PX(L,l,p)+((c.ordem>>2)-1)*.8,.02,PZ(L,l,p));c.rapidez=c.bot?.8:1;c.imune=0}},
 lugarGema(j,i,v){const r=j.ger(500+i*40+v),c=r.i(0,j.L.n*j.L.m-1);return{x:PX(j.L,j.l,c)+(r()-.5)*1.3,z:PZ(j.L,j.l,c)+(r()-.5)*1.3,c}},
 andar(j,c){return lim(Math.round(-(c.pos.y-.3)/7),0,2)},
 vai(j,c,L,D){const at=CEL(L,j.l,c.pos);if(D[at]===0)return rumo(c,PX(L,j.l,at),PZ(L,j.l,at),.05);const o=viz(L,at);if(!o.length)return;if(c.ca!==at){c.ca=at;let b=o.reduce((a,b)=>D[b]<D[a]?b:a);if(Math.random()<.13)b=sorte(o);c.pv=b}if(!o.includes(c.pv))c.pv=o.reduce((a,b)=>D[b]<D[a]?b:a);rumo(c,PX(L,j.l,c.pv),PZ(L,j.l,c.pv),.1)},
 bot(j,c,dt){const id=j.id;if(c.fim){c.quer.set(0,0,0);return}if(id==='escuro')this.vai(j,c,j.L,j.D);else if(id==='muda')this.vai(j,c,j.L,j.L.D);else if(id==='torre'){const a=j.And[this.andar(j,c)];this.vai(j,c,a.L,a.D)}
  else if(id==='chaves'){const m=c.dados[0]|0,k=[0,1,2].filter(i=>!(m>>i&1)),at=CEL(j.L,j.l,c.pos);this.vai(j,c,j.L,k.length?j.chs[k.reduce((a,b)=>j.chs[b].D[at]<j.chs[a].D[at]?b:a)].D:j.D);if(Math.random()<.012)this.bate(j,c)}
  else{const at=CEL(j.L,j.l,c.pos);if(!(c.alvoG>=0)||j.gs[c.alvoG].t>j.t||Math.random()<.004){let m=1e9;j.gs.forEach((q,i)=>{const d=Math.hypot(q.x-c.pos.x,q.z-c.pos.z);if(q.t<=j.t&&d<m){m=d;c.alvoG=i}});c.DG=null}const q=j.gs[c.alvoG];if(!q)return;if(c.dgc!==q.c||!c.DG){c.DG=dist(j.L,q.c);c.dgc=q.c}if(at===q.c)rumo(c,q.x,q.z,.05);else this.vai(j,c,j.L,c.DG)}},
 progresso(j){const e=j.eu,at=j.L?CEL(j.L,j.l,e.pos):0;if(j.id==='torre'){const a=this.andar(j,e),q=j.And[a];return lim((a+1-q.D[CEL(q.L,j.l,e.pos)]/(q.D.max+1))/3,0,1)}if(j.id==='chaves'){const m=e.dados[0]|0;return((m&1)+(m>>1&1)+(m>>2&1)+(m===7?1-j.D[at]/(j.D.max+1):0))/4}const D=j.id==='muda'?j.L.D:j.D;return D?1-D[at]/(D.max+1):0},
 bate(j,c){const o=soco(j,c);if(o&&j.id==='chaves')j.avisaCorpo(o,'rouba',c.id)},
 evento(j,n,d,c){if(n==='rouba'&&c){const m=c.dados[0]|0,p=j.corpo(d);if(!m||!p||(c.salvo||0)>j.t)return;c.salvo=j.t+2;const k=[2,1,0].find(i=>m>>i&1);c.dados[0]=m&~(1<<k);if(c.eu){j.aviso('Roubaram sua chave!');j.som('erro')}j.avisaCorpo(p,'ganha',k)}
  else if(n==='ganha'&&c){c.dados[0]=(c.dados[0]|0)|1<<d;if(c.eu){j.aviso('Chave roubada!');j.som('poder')}}
  else if(n==='gema'&&Array.isArray(d))this.tira(j,d[0],d[1])
  else if(n==='bateu'){j.som('bate')}},
 tira(j,i,v){const q=j.gs?.[i];if(!q||q.v>v)return;Object.assign(q,this.lugarGema(j,i,v+1),{v:v+1,t:j.t+2})},
 estado(j){return j.tv?[+j.tv.x.toFixed(2),+j.tv.z.toFixed(2),+j.tv.ry.toFixed(2)]:0},recebe(j,s){if(j.tv&&s.length===3)j.tr=s},
 fim(j,c){if(c.eu){if(!j.acabou)j.chegou()}else if(!c.fim){c.fim=true;c.quer.set(0,0,0)}},
 passo(j,dt){const e=j.eu,id=j.id,l=j.l;if(j.aperta('acao2')&&e.vivo)this.bate(j,e);if(j.trofeu)j.trofeu.children[1].rotation.y+=dt*2.5;const meus=j.corpos.filter(c=>c.vivo&&j.meu(c));
  if(id==='escuro'){j.lam.position.set(e.pos.x,e.pos.y+1.9,e.pos.z);j.lam.intensity=36+Math.sin(j.t*13)*3+Math.sin(j.t*7.3)*3;if(e.pos.distanceTo(j.ult)>1.3){j.ult.copy(e.pos);poe(j.pega,j.pn++%90,e.pos.x,.03,e.pos.z,.28,1,.42,e.ry)}
   const q=j.t%11;const cl=j.t>5&&q<.5?(1-q/.5)*9:0;j.hemi.intensity=.13+cl*.35;if(q<dt&&j.t>5)j.som('explode',.4);for(const c of meus)if(j.D[CEL(j.L,l,c.pos)]===0&&Math.hypot(c.pos.x-PX(j.L,l,j.alvo),c.pos.z-PZ(j.L,l,j.alvo))<1.2)this.fim(j,c)}
  else if(id==='muda'){const P=5.5,k=Math.min(10,Math.floor(j.t/P));if(k!==j.k){j.k=k;j.L=j.Ls[k];j.som('vento');j.tremor(.25);for(const c of j.corpos)c.ca=-1}const px=j.Ls[Math.min(10,k+1)],avisa=j.t%P>P-1.3;j.par.forEach((p,i)=>{const h=(p.e?j.L.e:j.L.s)[p.c]?-1.9:0,h2=(p.e?px.e:px.s)[p.c]?-1.9:0;p.y=mix(p.y,h,1-Math.exp(-7*dt));const tr=avisa&&h!==h2?Math.sin(j.t*45)*.06+(h2===0?.25:0):0,y=p.y+tr;p.s.position.y=p.y+1.6;p.s.solido.on=p.y>-1.2;poe(j.cer,i,p.x+(h===0?tr:0),y+.8,p.z,p.w,1.7,p.d);poe(j.flo,i,p.x,y+1.72,p.z,.2)});for(const c of meus)if(Math.hypot(c.pos.x,c.pos.z)<1.3)this.fim(j,c)}
  else if(id==='chaves'){j.chs.forEach((k,i)=>{k.m.rotation.y+=dt*2;k.m.position.y=1+Math.sin(j.t*3+i)*.15;for(const c of meus)if(!(c.dados[0]>>i&1)&&Math.hypot(c.pos.x-k.m.position.x,c.pos.z-k.m.position.z)<1.2){c.dados[0]=(c.dados[0]|0)|1<<i;j.fagulhas(k.m.position,CH[i],20);c.salvo=j.t+2;if(c.eu){j.som('poder');j.aviso(c.dados[0]===7?'Corra para o cofre!':'Chave!')}}k.m.visible=!(e.dados[0]>>i&1)});j.cofre.children[1].rotation.y+=dt*(e.dados[0]===7?8:.5);for(const c of j.corpos){let n=0;c.ico.forEach((m,i)=>{m.visible=c.vivo&&!!(c.dados[0]>>i&1);if(m.visible){m.position.set(c.pos.x+(n++-.7)*.55,c.pos.y+2.9,c.pos.z);m.rotation.y=j.t*2}});if(j.meu(c)&&c.dados[0]===7&&Math.hypot(c.pos.x,c.pos.z)<1.5)this.fim(j,c)}}
  else if(id==='torre'){for(const c of meus){const a=this.andar(j,c),q=j.And[a];if(c.eu&&a!==j.anda8){if(j.anda8!==undefined&&a>j.anda8){j.som('queda');j.aviso(a===2?'Último andar!':'Andar '+(a+1))}j.anda8=a}if(a&&c.chao&&q.vento.includes(CEL(q.L,l,c.pos))&&Math.hypot(c.pos.x-PX(q.L,l,CEL(q.L,l,c.pos)),c.pos.z-PZ(q.L,l,CEL(q.L,l,c.pos)))<.95){j.fagulhas(c.pos,0x2ee6ff,24,8);c.pos.y=j.And[a-1].y+1;c.vel.set(0,6,0);const n=viz(j.And[a-1].L,CEL(q.L,l,c.pos))[0];if(j.And[a-1].alvo===CEL(q.L,l,c.pos)){c.pos.x=PX(q.L,l,n);c.pos.z=PZ(q.L,l,n)}if(c.eu){j.som('vento');j.aviso('Para cima!')}}if(a===2&&Math.hypot(c.pos.x-j.trofeu.position.x,c.pos.z-j.trofeu.position.z)<1.2)this.fim(j,c)}}
  else{const T=j.tv,bravo=j.t>32;if(bravo&&!j.bv){j.bv=true;j.aviso('O touro ficou FURIOSO!',2);j.som('explode');j.tremor(.4);j.touro.scale.setScalar(1.18)}
   if(j.ehDono&&j.t>2){if(j.tr){T.x=j.tr[0];T.z=j.tr[1];j.tr=null}const at=CEL(j.L,l,T);if(j.tpv===undefined||Math.hypot(T.x-PX(j.L,l,j.tpv),T.z-PZ(j.L,l,j.tpv))<.15){const a=j.perto(V(T.x,0,T.z),c=>!((c.imuneT||0)>j.t));if(a){const D=dist(j.L,CEL(j.L,l,a.c.pos)),o=viz(j.L,at);j.tpv=D[at]===0?at:o.reduce((a,b)=>D[b]<D[a]?b:a)}if(j.tpv===at){const o=viz(j.L,at);j.tpv=sorte(o)}}const dx=PX(j.L,l,j.tpv)-T.x,dz=PZ(j.L,l,j.tpv)-T.z,d=Math.hypot(dx,dz)||1,v=Math.min(d,(bravo?6.4:4.6)*dt);T.x+=dx/d*v;T.z+=dz/d*v;T.ry=A.gira(T.ry,Math.atan2(-dx,-dz),dt*9);for(const c of j.corpos)if(Math.hypot(c.pos.x-T.x,c.pos.z-T.z)<1.4)c.imuneT=j.t+3}
   else if(j.tr){const k=1-Math.exp(-10*dt);T.x=mix(T.x,j.tr[0],k);T.z=mix(T.z,j.tr[1],k);T.ry=A.gira(T.ry,j.tr[2],dt*9)}
   j.touro.position.set(T.x,Math.abs(Math.sin(j.t*9))*.12,T.z);j.touro.rotation.y=T.ry;j.touro.pe.forEach((p,i)=>p.rotation.x=Math.sin(j.t*12+(i%3?0:3))*.6);
   j.gs.forEach((q,i)=>{const v=q.t<=j.t;poe(j.gem,i,q.x,.65+Math.sin(j.t*3+i)*.1,q.z,v?.6:0,v?1:0,v?.6:0,j.t*2+i);if(v)for(const c of meus)if(Math.abs(c.pos.x-q.x)<.75&&Math.abs(c.pos.z-q.z)<.75){j.manda('gema',[i,q.v]);j.fagulhas(V(q.x,.7,q.z),0x35f0d0,8);if(c.eu)j.ponto(1);else c.pts++;this.tira(j,i,q.v);break}});
   for(const c of meus)if(c.imune<j.t&&Math.hypot(c.pos.x-T.x,c.pos.z-T.z)<1.35){c.imune=j.t+2;const d=c.pos.clone().sub(V(T.x,0,T.z)).setY(0).normalize();j.empurra(c,d.x*13,7,d.z*13,.8);j.fagulhas(c.pos,0x35f0d0,24);if(c.eu){j.ponto(-3);j.aviso('Chifrada!')}else c.pts=Math.max(0,c.pts-3)}}},
 desenha(j){if(j.id==='escuro'){j.eu.malha.visible=false}else if(j.id==='torre'){const a=this.andar(j,j.eu);j.And.forEach((q,i)=>{for(const m of q.ms)m.visible=i>=a});for(const c of j.corpos)if(!c.eu&&c.pos.y>j.eu.pos.y+3){c.malha.visible=false;if(c.nome)c.nome.visible=false}}}})}
