// Exemplos da base: sumô numa plataforma que encolhe, e corrida de moedas.
const A=window.ARENA,{f,V,lim}=A;
A.jogo({base:'sumo',cat:'Luta',tipo:'sobrevive',dur:60,bots:3,op:{vel:6.5,pulo:8.5},
 variacoes:[
  {id:'ilha',nome:'Sumô na ilha',como:'Empurre os outros para fora! Ande com WASD ou setas, espaço pula, Shift dá o empurrão. A ilha vai encolhendo.',tema:'agua',cor:0x6cc04a},
  {id:'gelo',nome:'Sumô no gelo',como:'Tudo escorrega! Shift empurra, espaço pula. Não caia na água gelada.',tema:'neve',cor:0xbfe8ff,gelo:true},
  {id:'lava',nome:'Sumô do vulcão',como:'Shift empurra, espaço pula. Bolas de fogo caem nas marcas vermelhas: saia de perto!',tema:'lava',cor:0x6b4a44,fogo:true}],
 cria(j){const g=j.g;j.ambiente(g.tema,{y:-7,raio:30});j.queda=-6;j.camera={...j.camera,modo:'segue',dist:11,alt:10};
  j.pedacos=[];for(let a=0;a<4;a++){const r=9-a*2;const m=f.cilindro(r,r*.92,1.2,a%2?g.cor:0xf2e3c2,{},32);j.poe(m,0,-.6-a*.004,0);j.pedacos.push({m,r})}
  j.raio0=9;j.marcas=[];j.prox=4;for(const c of j.corpos){j.lugar(c,6);if(g.gelo)c.escorrega=.12;c.pronto=0}},
 bot(j,c,dt){const a=j.perto(c.pos,x=>x!==c);const centro=V(-c.pos.x,0,-c.pos.z);if(Math.hypot(c.pos.x,c.pos.z)>j.raio0-2)c.quer.copy(centro);else if(a)c.quer.set(a.c.pos.x-c.pos.x,0,a.c.pos.z-c.pos.z);if(a&&a.d<1.7&&j.R()<.04)this.soco(j,c)},
 soco(j,c){if(c.pronto>j.t)return;c.pronto=j.t+.7;c.golpe=j.t+.3;const d=V(-Math.sin(c.ry),0,-Math.cos(c.ry));c.vel.addScaledVector(d,4);if(c.eu)j.som('tiro');for(const o of j.corpos)if(o!==c&&o.vivo){const q=o.pos.clone().sub(c.pos);if(q.length()<2&&q.normalize().dot(d)>.35){j.empurra(o,d.x*13,4,d.z*13);j.fagulhas(o.pos.clone().setY(o.pos.y+1),0xffffff,8)}}},
 passo(j,dt){const g=j.g;if(j.aperta('acao2')&&j.eu.vivo)this.soco(j,j.eu);
  const n=Math.min(3,Math.floor(j.t/14));j.pedacos.forEach((p,i)=>{if(i<n){p.m.position.y-=dt*6}else if(i===n&&j.t%14>11&&n<3)p.m.position.x=Math.sin(j.t*40)*.08});j.raio0=9-n*2;
  // o chão redondo é tratado aqui, porque a física pronta só conhece caixas
  for(const c of j.corpos)if(c.vivo&&j.meu(c)&&Math.hypot(c.pos.x,c.pos.z)<j.raio0+.1&&c.pos.y<=0&&c.pos.y>-.9&&c.vel.y<=0){c.pos.y=0;c.vel.y=0;c.chao=true}
  if(g.fogo&&j.t>j.prox){j.prox+=Math.max(.5,1.7-j.t*.025);const a=j.rand(6.28),r=j.rand(j.raio0-1),m=f.toro(1.5,.09,0xff3b1a,{brilho:1.5});m.rotation.x=Math.PI/2;j.poe(m,Math.cos(a)*r,.08,Math.sin(a)*r);const b=j.poe(f.bloco20(.6,0xff7a1a,{brilho:1}),m.position.x,18,m.position.z);j.marcas.push({m,b})}
  j.marcas=j.marcas.filter(q=>{q.b.position.y-=dt*13;if(q.b.position.y>.4)return true;j.explode(q.b.position,2.2);for(const c of j.corpos)if(c.vivo&&j.meu(c)){const d=c.pos.clone().sub(q.m.position).setY(0);if(d.length()<2.2){d.normalize();j.empurra(c,d.x*13,7,d.z*13)}}j.some(q.m);j.some(q.b);return false})}});
