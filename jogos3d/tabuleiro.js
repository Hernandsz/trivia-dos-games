// Tabuleiro 3D: (A) regras puras, sem tela; (B) a tela. Carregue depois do nucleo.js.
const G=typeof window!=='undefined'?window:globalThis,A=G.ARENA||(G.ARENA={}),TAB=A.TAB={};
const N2=x=>Math.round(x*100)/100,lim=(v,a,b)=>Math.max(a,Math.min(b,v));

// ================= (A) REGRAS =================
// ---- Mapas: uma volta principal e trilhas que saem dela e voltam ----
// Tipos: i início, a azul, v vermelha, e evento, l loja, d duelo, s sorte, b presente
const curva=(P,fecha)=>{const n=P.length,o=[],p=i=>fecha?P[(i+n)%n]:P[lim(i,0,n-1)];for(let i=0;i<(fecha?n:n-1);i++)for(let k=0;k<24;k++){const t=k/24,[a,b,c,d]=[p(i-1),p(i),p(i+1),p(i+2)];o.push([0,1,2].map(e=>.5*(2*b[e]+(c[e]-a[e])*t+(2*a[e]-5*b[e]+4*c[e]-d[e])*t*t+(3*b[e]-a[e]-3*c[e]+d[e])*t*t*t)))}o.push([...p(fecha?0:n-1)]);return o};
const reta=(P,fecha)=>fecha?[...P,P[0]]:P;
const reparte=(L,n)=>{ // n+1 pontos igualmente espaçados
  const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);let tot=0;for(let i=1;i<L.length;i++)tot+=d(L[i-1],L[i]);const o=[],p=tot/n;let ac=0,al=0;for(let i=1;i<L.length&&o.length<=n;i++){const s=d(L[i-1],L[i]);while(al<=ac+s+1e-6&&o.length<=n){const k=s?(al-ac)/s:0;o.push([0,1,2].map(e=>L[i-1][e]+(L[i][e]-L[i-1][e])*k));al+=p}ac+=s}while(o.length<=n)o.push(L.at(-1));return o};
function mapa(m){const f=m.reto?reta:curva,casas=[],n=m.tipos.length,V=reparte(f(m.volta,true),n);
  for(let i=0;i<n;i++)casas.push({x:N2(V[i][0]),y:N2(V[i][1]),z:N2(V[i][2]),t:m.tipos[i],v:[(i+1)%n]});
  const perto=p=>{let b=0,e=1e9;for(let i=0;i<n;i++){const q=Math.hypot(casas[i].x-p[0],casas[i].z-p[1]);if(q<e){e=q;b=i}}return b};
  m.saidas={};m.trilhas.forEach((T,ti)=>{const a=perto(T.de),b=perto(T.para),ca=casas[a],cb=casas[b],P=reparte(f([[ca.x,ca.y,ca.z],...T.pts,[cb.x,cb.y,cb.z]],false),T.tipos.length+1),i0=casas.length;
    for(let i=0;i<T.tipos.length;i++)casas.push({x:N2(P[i+1][0]),y:N2(P[i+1][1]),z:N2(P[i+1][2]),t:T.tipos[i],v:[i===T.tipos.length-1?b:i0+i+1],r:ti+1});
    ca.v.push(i0);m.saidas[a]=[{c:ca.v[0],nome:T.reto||'Caminho principal',custo:0},{c:i0,nome:T.nome,custo:T.custo||0}]});
  delete m.volta;delete m.tipos;m.casas=casas;return m}
TAB.mapas=[
  mapa({id:'pirata',nome:'Ilha do Papagaio Rouco',desc:'Areia, uma caverna cheia de azar e um navio cheio de presentes.',evento:'Canhão do navio',eventoDesc:'O canhão atira você para outra casa da ilha.',
    volta:[[-15,0,2],[-12,0,9],[-4,0,11],[4,0,9],[11,0,10],[16,0,4],[15,0,-4],[8,0,-8],[0,0,-10],[-8,0,-8],[-14,0,-5]],tipos:'iaavasaebaavdalaaveabsavaadaevab',
    trilhas:[{nome:'Caverna do morro',reto:'Praia',de:[1,10],para:[0,-10],pts:[[1,.7,4],[0,1.2,-1],[-.5,.6,-6]],tipos:'vsvbva'},{nome:'Navio pirata',reto:'Trilha da mata',de:[14,7.5],para:[10,-7.5],pts:[[20,.5,8.5],[24.5,1,2],[21.5,.6,-6.5],[15.5,.3,-10.5]],tipos:'abaslbaasa'}]}),
  mapa({id:'doces',nome:'Reino do Pudim',desc:'Um coração de cobertura, um rio de caramelo e um rei bem folgado.',evento:'Imposto do Rei Pudim',eventoDesc:'O rei tira moedas de quem tem mais e entrega para você.',
    volta:[[13,0,2],[7.5,0,8],[0,0,12.5],[-7.5,0,8],[-13,0,2],[-15.5,0,-4],[-14,0,-9.5],[-9,0,-12],[-4,0,-10],[0,0,-5.5],[4,0,-10],[9,0,-12],[14,0,-9.5],[15.5,0,-4]],tipos:'iabavaseaavbadalaaveabsaavaebadv',
    trilhas:[{nome:'Rio de caramelo',reto:'Bosque de pirulitos',custo:3,de:[0,12.5],para:[0,-5.5],pts:[[0,.4,6],[0,.4,0]],tipos:'abavsa'},{nome:'Castelo de bolo',reto:'Vale do creme',de:[-9,-12],para:[9,-12],pts:[[-6,1.6,-15],[0,2.8,-16.5],[6,1.6,-15]],tipos:'vblbv'}]}),
  mapa({id:'vulcao',nome:'Vulcão Soneca',desc:'Suba até a cratera atrás de presentes, mas não acorde o vulcão.',evento:'Erupção',eventoDesc:'O vulcão acorda! Quem está nele escorrega até o pé do morro e perde moedas.',
    volta:[[-13,0,0],[-9,0,9],[0,0,13],[9,0,10],[16,0,9],[23,0,7],[25,0,0],[22,0,-7],[15,0,-8],[9,0,-10],[0,0,-13],[-9,0,-9]],tipos:'iaavabaedavaslaabveaadavbaeaasvaa',
    trilhas:[{nome:'Subir o vulcão',reto:'Dar a volta',de:[-12.5,3],para:[-3,-12],pts:[[-8.6,1.5,4.8],[-2,2.6,8.2],[5,3.6,5.6],[6.6,4.6,-.6],[2.6,5.6,-4.8],[-2.2,5.2,-5],[-3.4,2,-9]],tipos:'abvbslbvba'},{nome:'Ponte de pedra',reto:'Península',custo:3,de:[14,9.3],para:[14,-8],pts:[[13.6,.9,4],[13.6,.9,-3]],tipos:'avsva'}]}),
  mapa({id:'neon',nome:'Cidade Curto-Circuito',desc:'Avenidas de neon, um metrô suspenso e uma rede elétrica que vive dando defeito.',evento:'Pane geral',eventoDesc:'A cidade pisca e embaralha o lugar de todo mundo.',reto:true,
    volta:[[-15,0,9],[15,0,9],[15,0,-9],[6,0,-9],[6,0,-12],[-6,0,-12],[-6,0,-9],[-15,0,-9]],tipos:'iavabaseaadaavlabeavaasabavaedvaba',
    trilhas:[{nome:'Avenida do Beco',reto:'Orla de neon',de:[-3,9],para:[-3,-12],pts:[],tipos:'vbvsva'},{nome:'Metrô suspenso',reto:'Rua do mercado',custo:4,de:[15,0],para:[-15,0],pts:[[12,3.4,0],[-12,3.4,0]],tipos:'alb'}]})];
const MP=Object.fromEntries(TAB.mapas.map(m=>[m.id,m]));
TAB.mapa=id=>MP[id]||TAB.mapas[0];
const memo={};
const dist=(id,alvo)=>{const k=id+alvo;if(memo[k])return memo[k];const C=TAB.mapa(id).casas,D=C.map(()=>99);D[alvo]=0;for(let muda=true;muda;){muda=false;C.forEach((c,i)=>{for(const v of c.v)if(D[v]+1<D[i]){D[i]=D[v]+1;muda=true}})}return memo[k]=D};
TAB.dist=dist;

// ---- Itens, prêmios e sorte ----
TAB.CUSTO=20;
TAB.itens=[
  {nome:'Dado duplo',preco:5,desc:'Role dois dados nesta vez.'},
  {nome:'Dado de ouro',preco:9,desc:'Escolha o número que vai sair.'},
  {nome:'Armadilha',preco:4,desc:'Fica na sua casa. O próximo que passar paga até 8 moedas a você.'},
  {nome:'Ímã de moedas',preco:7,desc:'Puxa de 5 a 10 moedas de alguém.'},
  {nome:'Troca-troca',preco:6,desc:'Troca de lugar com alguém.'},
  {nome:'Foguete',preco:14,desc:'Voa até 3 casas antes do troféu.'},
  {nome:'Escudo',preco:5,desc:'Defende sozinho do próximo ataque.',passivo:true},
  {nome:'Gelo no pé',preco:5,desc:'O próximo dado de alguém só vai até 3.'}];
const SORTE=['Chuva de moedas para todos','Bolso cheio','Bolso furado','Presente surpresa','Todos pagam 3 para você','O troféu mudou de lugar','Ventania','Vaquinha para o último'];
TAB.sortes=SORTE;
const PREMIO=[10,7,5,4,3,2,2,2,1,1],BONUS=['Rei dos minigames','Pernas de aço','Maior azarado'];TAB.bonus=BONUS;
// Estado do jogador: c casa, m moedas, t troféus, i itens, e escudo, g gelo, x fora, s [minigames ganhos, casas andadas, azares]
const sorteia=e=>(e.s=(Math.imul(e.s,1664525)+1013904223)>>>0)/2**32;
const int=(e,a,b)=>a+Math.floor(sorteia(e)*(b-a+1));
const passo=(e,k,o)=>{const p={k,...o};e.passos.push(p);return p};
const dobro=e=>e.r>e.R-lim(Math.floor(e.R/3),1,3)&&e.R>1?2:1;TAB.dobro=e=>dobro(e)===2;
const da=(e,j,q)=>{const p=e.j[j];q=Math.max(-p.m,q);p.m+=q;return[j,q]};
const moedas=(e,g,x)=>passo(e,'moedas',{x,g:g.filter(([,q])=>q)});
const ativos=(e,fora=-1)=>e.j.map((_,i)=>i).filter(i=>i!==fora&&!e.j[i].x);
const custoMin=()=>Math.min(...TAB.itens.map(i=>i.preco));
function poeTrofeu(e){const C=TAB.mapa(e.m).casas,ok=[];let resto=[];C.forEach((c,i)=>{if(c.t!=='a'&&c.t!=='v'||i===e.tr||e.ar.some(a=>a[0]===i))return;resto.push(i);const D=dist(e.m,i),v=ativos(e).map(j=>D[e.j[j].c]);const m=v.length?Math.min(...v):9;if(m>=6&&m<=16)ok.push(i)});const L=ok.length?ok:resto;e.tr=L[int(e,0,L.length-1)]}
const novoJ=(id,m=10)=>({id,c:0,m,t:0,i:[],e:0,g:0,x:0,s:[0,0,0]});
TAB.inicio=(idMapa,jogadores,rodadas=8,semente=1)=>{const e={m:TAB.mapa(idMapa).id,n:0,r:1,R:Math.max(1,rodadas|0),s:semente>>>0,f:'vez',v:0,o:[],p:0,et:3,tr:-1,ar:[],aux:-1,j:jogadores.slice(0,10).map(p=>novoJ(p.id)),passos:[]};sorteia(e);sorteia(e);
  const o=e.j.map((_,i)=>i);for(let i=o.length;i>1;){const k=int(e,0,--i);[o[i],o[k]]=[o[k],o[i]]}e.o=o;poeTrofeu(e);passo(e,'inicio',{});if(o.length)passo(e,'vez',{j:o[0]});else e.f='mini';return e};
const quem=e=>e.o[e.v];

function proxima(e){e.p=0;e.et=3;e.aux=-1;e.usou=0;do e.v++;while(e.v<e.o.length&&e.j[quem(e)].x);if(e.v>=e.o.length){e.f='mini';passo(e,'mini',{r:e.r})}else{e.f='vez';passo(e,'vez',{j:quem(e)})}}
function protege(e,a){if(!e.j[a].e)return false;e.j[a].e=0;passo(e,'escudo',{j:a});return true}
function segue(e){const j=quem(e),J=e.j[j],C=TAB.mapa(e.m).casas;let an=null;
  for(;;){
    if(e.et===0){e.et=1;const k=e.ar.findIndex(a=>a[0]===J.c&&a[1]!==j);if(k>=0){const dono=e.ar[k][1];e.ar.splice(k,1);an=null;passo(e,'pego',{j,c:J.c,a:dono});if(!protege(e,j)){const q=Math.min(8,J.m);J.s[2]++;moedas(e,[da(e,j,-q),da(e,dono,q)],'armadilha')}}}
    if(e.et===1){e.et=2;if(e.tr===J.c&&J.m>=TAB.CUSTO){e.f='trofeu';return}}
    if(e.et===2){e.et=3;if(C[J.c].t==='l'&&J.i.length<3&&J.m>=custoMin()){e.f='loja';return}}
    if(e.p<=0)return pousa(e);
    const L=saidas(e,j);if(L.length>1){e.f='caminho';return}
    an=vai(e,L[0],an)}}
const saidas=(e,j)=>{const J=e.j[j],s=TAB.mapa(e.m).saidas[J.c];return s?s.filter(o=>o.custo<=J.m):[{c:TAB.mapa(e.m).casas[J.c].v[0],custo:0}]};
function vai(e,o,an){const j=quem(e),J=e.j[j];if(o.custo){moedas(e,[da(e,j,-o.custo)],'pedagio');an=null}if(!an)an=passo(e,'anda',{j,p:e.p,c:[]});J.c=o.c;J.s[1]++;an.c.push(o.c);e.p--;e.et=0;if(o.c===0){moedas(e,[da(e,j,5)],'volta');an=null}return an}
const voaPara=(e,L)=>{for(const[j,c]of L)e.j[j].c=c;return L};
function ganhaItem(e,j,x){if(e.j[j].i.length>=3)return moedas(e,[da(e,j,5)],'mochila');const i=int(e,0,7);if(i===6)e.j[j].e=1;else e.j[j].i.push(i);passo(e,'ganha',{j,i,x})}
function pousa(e){const j=quem(e),J=e.j[j],C=TAB.mapa(e.m).casas,t=C[J.c].t,d=dobro(e);
  if(t==='a')moedas(e,[da(e,j,3*d)],'azul');
  else if(t==='v'){J.s[2]++;moedas(e,[da(e,j,-3*d)],'vermelha')}
  else if(t==='b')ganhaItem(e,j,'presente');
  else if(t==='s')sorte(e,j);
  else if(t==='e')evento(e,j);
  else if(t==='d'){if(J.m>0&&ativos(e,j).some(i=>e.j[i].m>0)){e.f='duelo';return}moedas(e,[da(e,j,4)],'semduelo')}
  proxima(e)}
function sorte(e,j){const x=int(e,0,7),T=ativos(e);passo(e,'sorte',{j,x});
  if(x===0)moedas(e,T.map(i=>da(e,i,5)),'chuva');
  else if(x===1)moedas(e,[da(e,j,int(e,8,14))],'sorte');
  else if(x===2){e.j[j].s[2]++;moedas(e,[da(e,j,-Math.ceil(e.j[j].m/3))],'azar')}
  else if(x===3)ganhaItem(e,j,'sorte');
  else if(x===4){const g=ativos(e,j).map(i=>da(e,i,-3));let q=0;for(const[,k]of g)q-=k;g.push(da(e,j,q||3));moedas(e,g,'todos')}
  else if(x===5){const de=e.tr;poeTrofeu(e);passo(e,'trofeu',{de,c:e.tr})}
  else if(x===6){const c=int(e,1,TAB.mapa(e.m).casas.length-1);passo(e,'voa',{x:'vento',l:voaPara(e,[[j,c]])})}
  else{const u=TAB.pontos(e).filter(([id])=>!e.j.find(p=>p.id===id).x).at(-1),k=e.j.findIndex(p=>p.id===u?.[0]);if(k>=0)moedas(e,[da(e,k,8)],'ultimo')}}
function evento(e,j){const M=TAB.mapa(e.m),C=M.casas;passo(e,'evento',{j,x:e.m});
  if(e.m==='pirata'){let c;do c=int(e,1,C.length-1);while(c===e.j[j].c||C[c].t==='e');passo(e,'voa',{x:'canhao',l:voaPara(e,[[j,c]])});moedas(e,[da(e,j,3)],'pirata')}
  else if(e.m==='doces'){const O=ativos(e,j).sort((a,b)=>e.j[b].m-e.j[a].m)[0];if(O===undefined||!e.j[O].m)moedas(e,[da(e,j,6)],'rei');else if(!protege(e,O)){const q=Math.min(12,Math.max(3,Math.ceil(e.j[O].m*.3)),e.j[O].m);moedas(e,[da(e,O,-q),da(e,j,q)],'rei')}}
  else if(e.m==='vulcao'){const L=ativos(e).filter(i=>C[e.j[i].c].r===1),g=[];moedas(e,[da(e,j,4)],'vulcao');if(L.length){for(const i of L)if(!protege(e,i)){g.push(da(e,i,-6));e.j[i].s[2]++}passo(e,'voa',{x:'lava',l:voaPara(e,L.map(i=>[i,int(e,1,8)]))});moedas(e,g,'lava')}}
  else{const T=ativos(e),P=T.map(i=>e.j[i].c),k=T.length>1?int(e,1,T.length-1):0;if(k)passo(e,'voa',{x:'pane',l:voaPara(e,T.map((i,q)=>[i,P[(q+k)%P.length]]))});else passo(e,'voa',{x:'pane',l:voaPara(e,[[j,int(e,1,C.length-1)]])});moedas(e,[da(e,j,3)],'pane')}}
function rola(e,fixo){const j=quem(e),J=e.j[j],mx=J.g?3:6,v=fixo?[fixo]:e.usou===2?[int(e,1,mx),int(e,1,mx)]:[int(e,1,mx)];J.g=0;e.usou=0;let q=0;for(const a of v)q+=a;passo(e,'dado',{j,v,...(mx===3?{gelo:1}:{})});e.p=q;e.et=3;segue(e)}
function usa(e,i){const j=quem(e),J=e.j[j];const gasta=()=>J.i.splice(J.i.indexOf(i),1);
  if(i===0){gasta();e.usou=2;passo(e,'item',{j,i})}
  else if(i===1)e.f='numero';
  else if(i===2){gasta();e.usou=1;e.ar=e.ar.filter(a=>a[0]!==J.c);e.ar.push([J.c,j]);passo(e,'arma',{j,c:J.c})}
  else if(i===5){gasta();e.usou=1;const D=dist(e.m,e.tr);let c=e.tr,b=1e9;const C=TAB.mapa(e.m).casas;for(let q=3;q>0&&c===e.tr;q--)C.forEach((_,k)=>{if(D[k]===q){const w=Math.hypot(C[k].x-C[J.c].x,C[k].z-C[J.c].z);if(w<b){b=w;c=k}}});passo(e,'item',{j,i});passo(e,'voa',{x:'foguete',l:voaPara(e,[[j,c]])})}
  else{e.f='alvo';e.aux=i}}
function ataca(e,a){const j=quem(e),J=e.j[j],i=e.aux;J.i.splice(J.i.indexOf(i),1);e.usou=1;e.aux=-1;e.f='vez';passo(e,'item',{j,i,a});if(protege(e,a))return;
  if(i===3){const q=Math.min(e.j[a].m,int(e,5,10));moedas(e,[da(e,a,-q),da(e,j,q)],'ima')}
  else if(i===4)passo(e,'voa',{x:'troca',l:voaPara(e,[[j,e.j[a].c],[a,J.c]])});
  else{e.j[a].g=1;passo(e,'gelo',{j:a})}}
function duela(e,a){const j=quem(e),q=Math.min(10*dobro(e),e.j[j].m,e.j[a].m);let x,y,k=0;do{x=int(e,1,6);y=int(e,1,6)}while(x===y&&++k<20);if(x===y)y=x===1?2:x-1;const g=x>y?j:a,p=x>y?a:j;e.j[p].s[2]++;passo(e,'duelo',{j,a,x,y,q,v:g});moedas(e,[da(e,p,-q),da(e,g,q)],'duelo');proxima(e)}

const podeUsar=(e,j,i)=>i!==6&&!(i>=3&&i!==5&&!alvos(e,j,i).length)&&!(i===1&&e.j[j].g);
const alvos=(e,j,i)=>ativos(e,j).filter(a=>i===3||i===-1?e.j[a].m>0:i===4?e.j[a].c!==e.j[j].c:!e.j[a].g);
// De quem é a vez e o que pode fazer. Botões com i mostram o item; com a, o alvo; com c, a casa.
TAB.opcoes=e=>{const r={id:null,f:e.f,texto:'',botoes:[]};if(e.f==='mini'||e.f==='fim')return r;const j=quem(e),J=e.j[j],B=r.botoes;r.id=J.id;
  if(e.f==='vez'){r.texto=J.g?'Seu pé está gelado: o dado só vai até 3.':'Sua vez!';B.push({acao:'rola',texto:e.usou===2?'Rolar 2 dados':'Rolar o dado'});if(!e.usou)for(const i of[...new Set(J.i)])if(podeUsar(e,j,i))B.push({acao:'item:'+i,texto:TAB.itens[i].nome,i,dica:TAB.itens[i].desc})}
  else if(e.f==='caminho'){r.texto=`Para onde? ${e.p===1?'Falta 1 casa':'Faltam '+e.p+' casas'}.`;for(const o of saidas(e,j)){const d=dist(e.m,e.tr)[o.c]+1;B.push({acao:'vai:'+o.c,texto:o.nome+(o.custo?` (${o.custo} moedas)`:''),c:o.c,dica:d===1?'O troféu está na próxima casa':`Troféu a ${d} casas`})}}
  else if(e.f==='trofeu'){r.texto='Você chegou ao troféu!';B.push({acao:'compra',texto:`Comprar troféu (${TAB.CUSTO} moedas)`},{acao:'nao',texto:'Agora não'})}
  else if(e.f==='loja'){r.texto=`Lojinha: você tem ${J.m} moedas.`;for(let k=0;k<8;k++)if(lojaTem(e,J.c,k)&&TAB.itens[k].preco<=J.m&&!(k===6&&J.e))B.push({acao:'leva:'+k,texto:`${TAB.itens[k].nome} (${TAB.itens[k].preco})`,i:k,dica:TAB.itens[k].desc});B.push({acao:'nao',texto:'Sair da loja'})}
  else if(e.f==='numero'){r.texto='Que número você quer?';for(let k=1;k<=6;k++)B.push({acao:'num:'+k,texto:String(k)});B.push({acao:'volta',texto:'Voltar'})}
  else{const du=e.f==='duelo',i=du?-1:e.aux;r.texto=du?'Duelo de dados! Contra quem?':TAB.itens[i].nome+': em quem?';for(const a of alvos(e,j,i))B.push({acao:'alvo:'+a,texto:e.j[a].id,a,dica:du||i===3?e.j[a].m+(e.j[a].m===1?' moeda':' moedas'):''});if(!du)B.push({acao:'volta',texto:'Voltar'})}
  return r};
// Cada loja vende 4 itens, que mudam a cada rodada
const lojaTem=(e,c,k)=>(k+c+e.r)%2===0||k===(c+e.r)%8;
const copia=e=>{const c=JSON.parse(JSON.stringify(e));c.passos=[];c.n++;return c};
TAB.age=(e0,id,acao)=>{const op=TAB.opcoes(e0);if(op.id===null||op.id!==id||!op.botoes.some(b=>b.acao===acao))return e0;
  const e=copia(e0),j=quem(e),J=e.j[j],[a,x]=acao.split(':'),n=+x;
  if(a==='rola')rola(e);else if(a==='item')usa(e,n);else if(a==='num'){J.i.splice(J.i.indexOf(1),1);e.f='vez';rola(e,n)}
  else if(a==='volta'){e.f='vez';e.aux=-1}
  else if(a==='vai'){e.f='vez';const o=saidas(e,j).find(o=>o.c===n);vai(e,o,null);segue(e)}
  else if(a==='compra'){const de=e.tr;J.t++;passo(e,'compra',{j,c:de,g:[da(e,j,-TAB.CUSTO)]});poeTrofeu(e);passo(e,'trofeu',{de,c:e.tr});e.f='vez';segue(e)}
  else if(a==='nao'){e.f='vez';segue(e)}
  else if(a==='leva'){const g=[da(e,j,-TAB.itens[n].preco)];if(n===6)J.e=1;else J.i.push(n);passo(e,'ganha',{j,i:n,x:'loja',g});e.f='vez';segue(e)}
  else if(a==='alvo'){if(e.f==='duelo')duela(e,n);else ataca(e,n)}
  return e};
// Depois do minigame: [[id, posição]...]; posição 1 é o primeiro (se houver 0, conta a partir de 0). Empates podem repetir a posição.
TAB.premia=(e0,pos=[])=>{if(e0.f!=='mini')return e0;const e=copia(e0),d=dobro(e),b=pos.some(p=>+p[1]===0)?0:1,g=[],visto=new Set();
  for(const[id,p]of pos){const j=e.j.findIndex(q=>q.id===id),k=Math.floor(+p-b);if(j<0||visto.has(j)||!Number.isFinite(k)||k<0)continue;visto.add(j);if(k===0)e.j[j].s[0]++;g.push(da(e,j,(PREMIO[k]??1)*d))}
  passo(e,'premio',{g,r:e.r});
  if(e.r>=e.R){BONUS.forEach((_,x)=>{const m=Math.max(0,...e.j.map(p=>p.s[x]));if(!m)return;const w=e.j.map((p,i)=>i).filter(i=>e.j[i].s[x]===m).sort((a,b)=>e.j[a].t-e.j[b].t||e.j[a].m-e.j[b].m||a-b)[0];e.j[w].t++;passo(e,'bonus',{j:w,x,q:m})});
    e.f='fim';const v=TAB.pontos(e)[0];passo(e,'fim',{j:e.j.findIndex(p=>p.id===v?.[0])});return e}
  e.r++;e.v=-1;passo(e,'rodada',{r:e.r,d:dobro(e)});proxima(e);return e};
TAB.pontos=e=>e.j.map((p,i)=>[p.id,p.t,p.m,i]).sort((a,b)=>b[1]-a[1]||b[2]-a[2]||a[3]-b[3]).map(p=>p.slice(0,3));
// Jogada automática para quem demorou ou saiu
TAB.auto=e=>{const op=TAB.opcoes(e),B=op.botoes;if(!B.length)return null;const j=quem(e),J=e.j[j],D=dist(e.m,e.tr),tem=a=>B.some(b=>b.acao===a),alvo=()=>B.filter(b=>b.a!==undefined).sort((a,b)=>e.j[b.a].t-e.j[a.a].t||e.j[b.a].m-e.j[a.a].m)[0];
  if(e.f==='vez'){const d=D[J.c],rico=J.m>=TAB.CUSTO;if(tem('item:5')&&rico&&d>5)return'item:5';if(tem('item:1')&&rico&&d<=6&&d>0)return'item:1';if(tem('item:0')&&rico&&d>4)return'item:0';for(const i of[3,7,2])if(tem('item:'+i))return'item:'+i;if(tem('item:4')){const m=ativos(e,j).some(a=>e.j[a].c!==J.c&&D[e.j[a].c]+4<d);if(rico&&m)return'item:4'}return'rola'}
  if(e.f==='numero')return'num:'+lim(D[J.c],1,6);
  if(e.f==='caminho')return B.slice().sort((a,b)=>D[a.c]-D[b.c])[0].acao;
  if(e.f==='trofeu')return'compra';
  if(e.f==='loja'){const p=J.m>=TAB.CUSTO+5?B.filter(b=>b.i!==undefined&&J.m-TAB.itens[b.i].preco>=TAB.CUSTO):J.m<15&&J.i.length<2?B.filter(b=>b.i!==undefined&&TAB.itens[b.i].preco<=5):[];return p[0]?.acao||'nao'}
  if(e.f==='alvo'&&e.aux===4){const p=B.filter(b=>b.a!==undefined).sort((a,b)=>D[e.j[a.a].c]-D[e.j[b.a].c])[0];return p?.acao||'volta'}
  return alvo()?.acao||B.at(-1).acao};
// Quem sai da sala é pulado; quem volta (ou chega depois) continua jogando
TAB.sai=(e0,id)=>{const k=e0.j.findIndex(p=>p.id===id);if(k<0||e0.j[k].x||e0.f==='fim')return e0;const e=copia(e0);e.j[k].x=1;if(e.f!=='mini'&&quem(e)===k)proxima(e);else if((e.f==='alvo'||e.f==='duelo')&&!alvos(e,quem(e),e.f==='duelo'?-1:e.aux).length){if(e.f==='duelo')proxima(e);else{e.f='vez';e.aux=-1}}return e};
TAB.entra=(e0,{id})=>{const k=e0.j.findIndex(p=>p.id===id);if(e0.f==='fim'||k>=0&&!e0.j[k].x||k<0&&e0.j.length>=10)return e0;const e=copia(e0);if(k>=0)e.j[k].x=0;else{const m=e.j.map(p=>p.m).sort((a,b)=>a-b);e.j.push(novoJ(id,m.length?m[m.length>>1]:10));e.o.push(e.j.length-1)}return e};
// Duração da animação de cada passo, em ms
const DUR={inicio:3400,rodada:1700,vez:550,dado:1250,moedas:750,compra:2300,trofeu:1500,ganha:1100,item:900,arma:600,pego:900,escudo:900,voa:1200,gelo:800,duelo:2900,sorte:1900,evento:1900,premio:2200,bonus:2400,fim:3200,mini:900};
const PASSO=270,durDe=p=>p.k==='anda'?PASSO*p.c.length:p.k==='moedas'&&!p.g.length?150:DUR[p.k]||300;
// Quanto tempo (ms) a tela leva para mostrar os passos deste estado: use para não apressar ninguém
TAB.tempo=e=>e.passos.reduce((s,p)=>s+durDe(p),0);

// ================= (B) TELA =================
const TIPO={i:['Início',0xfff6ea],a:['Moedas',0x2f7fe6],v:['Perde moedas',0xe03b3b],e:['Evento',0x2fae62],l:['Lojinha',0xff9f1c],d:['Duelo',0x8a55e6],s:['Sorte',0xe04fa8],b:['Presente',0x12a7a0]};
const CJ=['#ffd23f','#4db5ff','#ff6b5a','#5fd46b','#f58ad7','#ff9f1c','#7ff0dc','#a98bff','#fff6ea','#9be04a'];
const D_ITEM=['M2 9h11v11H2zM11 3h11v11h-7V7h-4z','M4 3h16l1 1v16l-1 1H4l-1-1V4zM12 6l-1.8 4-4.200.500 3.100 3L8.300 18 12 15.700 15.700 18l-.8-4.500 3.100-3-4.200-.5z','M2 18h20v3H2zM3 17l3-9 3 9zM9 17l3-9 3 9zM15 17l3-9 3 9z','M4 3h5v9a3 3 0 0 0 6 0V3h5v9a8 8 0 0 1-16 0z','M8 3 2 8l6 5V9.500h12v-3H8zM16 11l6 5-6 5v-3.500H4v-3h12z','M12 1c4 3 5 8 4 13H8C7 9 8 4 12 1zM7 11l-4 5v4l4-3zM17 11l4 5v4l-4-3zM10 16h4l-2 7z','M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5z','M11 2h2v20h-2zM2.800 7.900l1-1.700 17.300 10-1 1.700zM20.100 6.200l1 1.700-17.300 10-1-1.700z'];
const D={trofeu:'M7 3h10v2h4v3a4 4 0 0 1-4 4 5 5 0 0 1-4 3v3h3v3H8v-3h3v-3a5 5 0 0 1-4-3 4 4 0 0 1-4-4V5h4zM5 7v1a2 2 0 0 0 2 2V7zM19 7h-2v3a2 2 0 0 0 2-2z',sacola:'M7 8V7a5 5 0 0 1 10 0v1h4l-1 13H4L3 8zM9 8h6V7a3 3 0 0 0-6 0z',presente:'M3 8h8v5H3zM13 8h8v5h-8zM4 14h7v8H4zM13 14h7v8h-7zM12 7C7 7 6 2 9 2c2 0 3 3 3 5 0-2 1-5 3-5 3 0 2 5-3 5z',trevo:'M4 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0zM12 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0zM4 15a4 4 0 1 0 8 0a4 4 0 1 0 -8 0zM12 15a4 4 0 1 0 8 0a4 4 0 1 0 -8 0zM11 11h2l3 11h-2.500z',espada:'M3 3h4l9 9 2-2 2 2-2.500 2.500L21 18l-3 3-3.500-3.500L12 20l-2-2 2-2L3 7z',bandeira:'M5 2h2v20H5zM8 3h12l-3 4.500L20 12H8z',mapa:'M2 5l6-2 8 2.500L22 3v16l-6 2.500L8 19l-6 2zM8 5v12l1 .3V5.300zM15 7.300v12l1 .2V7.500z',cheia:'M3 3h7v3H6v4H3zM14 3h7v7h-3V6h-4zM3 14h3v4h4v3H3zM18 14h3v7h-7v-3h4z'};
const svg=(d,c='')=>`<svg viewBox="0 0 24 24" class="${c}" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${d}"/></svg>`,MOE='<i class="moe" aria-hidden="true"></i>';
const CSS=`.tb{position:relative;width:100%;aspect-ratio:16/9;min-height:340px;max-height:calc(100vh - 150px);background:#0d0908;border-radius:12px;overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:none;font:600 15px/1.25 Rubik,sans-serif;color:#fff6ea;text-align:left}
.tb canvas{position:absolute;inset:0;width:100%!important;height:100%!important;display:block;border-radius:0;touch-action:none;cursor:grab}.tb svg{width:18px;height:18px;flex:none;display:block}.tb p{margin:0}
.tb .moe{display:inline-block;width:15px;height:15px;border-radius:50%;background:#ffc926;box-shadow:inset 0 0 0 3px #d98e00;flex:none}
.tbC{position:absolute;right:10px;top:10px;display:flex;gap:8px;align-items:center}.tbC b{font:400 16px Bungee,Impact,sans-serif;background:#17110fd9;padding:9px 13px;border-radius:10px;white-space:nowrap}.tbC b.x2{background:#ffd23f;color:#17110f}
.tb .tbC button{min-height:0;width:40px;height:40px;padding:0;display:grid;place-items:center;background:#17110fd9;color:#fff6ea;box-shadow:none;border:0;border-radius:10px;cursor:pointer}.tb .tbC button[aria-pressed=true]{background:#ffd23f;color:#17110f}
.tbP{position:absolute;left:10px;top:10px;margin:0;padding:0;list-style:none;display:grid;gap:4px;width:206px;pointer-events:none}
.tbP li{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:0 9px;align-items:center;background:#17110fd9;border-left:7px solid var(--c);border-radius:8px;padding:4px 9px 4px 8px;min-height:26px}
.tbP li.vez{background:#40312c;outline:2px solid var(--c)}.tbP li.fora{opacity:.4}.tbP .n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tbP .t,.tbP .q{display:flex;gap:4px;align-items:center;font-variant-numeric:tabular-nums}.tbP .t{color:#ffd23f}.tbP .q{min-width:39px}.tbP .it{grid-column:1/-1;display:flex;gap:5px;color:#e6d8ca}.tbP .it svg{width:15px;height:15px}
.tbP.mt li{min-height:0;padding-block:2px;font-size:14px}.tbP.mt .it{display:none}
.tbM{position:absolute;inset:20% 0 auto;margin:auto;width:fit-content;max-width:min(560px,88%);text-align:center;pointer-events:none;background:#17110fe6;border-radius:16px;padding:12px 24px 14px;border-bottom:6px solid var(--c,#ffd23f);animation:tbm .22s ease-out}.tbM[hidden]{display:none}
.tbM b{display:block;font:400 clamp(22px,4vw,40px)/1.1 Bungee,Impact,sans-serif;text-wrap:balance}.tbM p{font-size:clamp(15px,1.8vw,18px);margin-top:5px;text-wrap:balance}.tbM svg{width:44px;height:44px;margin:0 auto 6px;color:var(--c,#ffd23f)}
.tbM .du{display:grid;grid-template-columns:1fr auto 1fr;gap:18px;align-items:center;min-width:300px}.tbM .du span{font-size:18px;overflow:hidden;text-overflow:ellipsis}.tbM .du i{display:grid;place-items:center;margin:8px auto 0;width:74px;height:74px;border-radius:14px;background:#fff6ea;color:#17110f;font:400 44px Bungee,Impact,sans-serif}.tbM .du .g i{background:#ffd23f}
@keyframes tbm{from{transform:scale(.7);opacity:0}}
.tbD{position:absolute;inset:auto 10px 12px;display:grid;justify-items:center;gap:8px;pointer-events:none}.tbD>p{background:#17110fd9;border-radius:10px;padding:7px 14px;font-size:16px;text-align:center}
.tbB{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;pointer-events:auto;max-width:900px}.tbB:empty{display:none}
.tb .tbB button{min-height:52px;padding:8px 16px;border:0;border-radius:12px;background:#fff6ea;color:#17110f;font:700 16px/1.15 Rubik,sans-serif;box-shadow:0 4px 0 #b9a48f;cursor:pointer;display:flex;gap:10px;align-items:center;text-align:left;max-width:280px;touch-action:manipulation}
.tb .tbB button:active{transform:translateY(3px);box-shadow:0 1px 0 #b9a48f}.tb .tbB button:focus-visible,.tb .tbC button:focus-visible{outline:3px solid #4db5ff;outline-offset:2px}.tb .tbB .pri{background:#ffd23f;box-shadow:0 4px 0 #b07f00;font:400 20px/1.1 Bungee,Impact,sans-serif;padding-inline:24px}.tb .tbB button[style]{border-left:9px solid var(--c)}
.tbB small{display:block;font:500 13px/1.25 Rubik,sans-serif;color:#5d4a40;margin-top:2px}
@media(max-width:640px){.tb{aspect-ratio:auto;height:min(76vh,640px);max-height:none}.tbP{width:auto;right:10px;top:58px;grid-template-columns:1fr 1fr}.tbP li{font-size:13px;padding:2px 6px;gap:0 6px;min-height:22px}.tbP .it{display:none}.tbP .q{min-width:0}.tbM{top:34%;padding:10px 16px}.tb .tbB button{padding:6px 11px;font-size:15px;max-width:47%;min-height:48px}.tb .tbB .pri{max-width:100%;font-size:18px}.tbB.mu small{display:none}.tbM .du{min-width:240px;gap:10px}}
@media(max-height:480px){.tb{max-height:none;height:calc(100vh - 20px)}.tbP{width:180px}.tbP li{padding-block:1px;min-height:0;font-size:13px}.tbP .it{display:none}.tb .tbB button{min-height:44px;padding-block:5px}.tbM{top:12%}}
:fullscreen .tb{max-height:none;height:100vh;aspect-ratio:auto}
@media(prefers-reduced-motion:reduce){.tbM{animation:none}}`;
const MOT={azul:'',vermelha:'',pedagio:'Pedágio pago',volta:'Passou pelo início!',armadilha:'Caiu na armadilha!',semduelo:'Ninguém para duelar: moedas de consolo',mochila:'Mochila cheia: virou moedas',chuva:'Chuva de moedas!',todos:'Todo mundo pagou!',ultimo:'Uma ajuda para o último',lava:'A lava queimou uns bolsos!',ima:'O ímã puxou as moedas!',rei:'Presente do rei!'};

// Junta muitas peças paradas em uma ou duas malhas só (cor por vértice): o mapa inteiro custa poucos desenhos
function assa(raiz,THREE){raiz.updateMatrixWorld(true);const inv=raiz.matrixWorld.clone().invert(),M=new THREE.Matrix4(),NM=new THREE.Matrix3(),v=new THREE.Vector3(),B=[{p:[],n:[],c:[]},{p:[],n:[],c:[]}];
  raiz.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,m=o.material,b=B[m.emissiveIntensity>.6&&m.emissive?.getHex()?1:0],P=g.attributes.position,N=g.attributes.normal,I=g.index;M.multiplyMatrices(inv,o.matrixWorld);NM.getNormalMatrix(M);const n=I?I.count:P.count,c=m.color;
    const base=b.p.length;for(let i=0;i<n;i++){const k=I?I.getX(i):i;v.fromBufferAttribute(P,k).applyMatrix4(M);b.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,k).applyMatrix3(NM).normalize();b.n.push(v.x,v.y,v.z);b.c.push(c.r,c.g,c.b)}
    if(M.determinant()<0)for(let i=base;i<b.p.length;i+=9)for(let k=0;k<3;k++){const t=b.p[i+k];b.p[i+k]=b.p[i+3+k];b.p[i+3+k]=t}});
  const G=new THREE.Group();B.forEach((b,i)=>{if(!b.p.length)return;const g=new THREE.BufferGeometry();for(const[k,a]of[['position',b.p],['normal',b.n],['color',b.c]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,3));const m=new THREE.Mesh(g,i?new THREE.MeshBasicMaterial({vertexColors:true}):new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.8,metalness:.03}));m.castShadow=!i;m.receiveShadow=!i;G.add(m)});return G}

// ---- Cenários ----
const CENA={
  pirata:{ceu:[0x43b7f0,0xe2f8ff],luz:1.1,mar:['#2496cf','#5cc4ec'],fita:[0xe8c98a,0x8a7a68,0xa8703c],pilar:0x9a7a58},
  doces:{ceu:[0xffa6cf,0xfff0f7],luz:1.05,mar:['#ffb3d1','#ffd9e8'],fita:[0xfff0dc,0xc9802f,0xf2d7a6],pilar:0xe8b98a},
  vulcao:{ceu:[0x35131a,0xb4472a],luz:1.25,mar:['#e8420e','#ffb01f'],brasa:true,fita:[0x8a7468,0x5a4640,0x9a9088],pilar:0x4a3a38},
  neon:{ceu:[0x070414,0x3f1a70],luz:1.15,mar:['#0d0922','#2c1c66'],fita:[0x2f2a55,0x4a2a55,0x3a4a6a],pilar:0x3b3566}};
function monta(M,THREE,f,cena){
  const C=M.casas,T=CENA[M.id],E=new THREE.Group(),vivos=[],r=A.prng(M.id.length*977+5);r();r();
  const poe=(m,x=0,y=0,z=0,ry=0,s)=>{m.position.set(x,y,z);if(ry)m.rotation.y=ry;if(s)m.scale.multiplyScalar(s);E.add(m);return m},cx=(w,h,d,cor,x,y,z,o)=>{const m=f.caixa(1,1,1,cor,o);m.scale.set(w,h,d);return poe(m,x,y,z)},disco=(R,h,cor,x,topo,z,n=18,o)=>{const m=f.cilindro(1,1,1,cor,o,n);m.scale.set(R,h,R);return poe(m,x,topo-h/2,z)};
  const solta=(g,fn)=>{const a=assa(g,THREE);a.position.copy(g.userData.pos||new THREE.Vector3);a.traverse(m=>m.castShadow=false);cena.add(a);vivos.push(t=>fn(a,t));return a};
  const longe=(x,z,d)=>C.every(c=>Math.hypot(c.x-x,c.z-z)>d),n0=C.filter(c=>!c.r).length,dentro=(x,z)=>{let k=false;for(let i=0,j=n0-1;i<n0;j=i++){const a=C[i],b=C[j];if(a.z>z!==b.z>z&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)k=!k}return k};
  const usados=[];const espalha=(n,d,fn,onde=dentro)=>{for(let i=0,k=0;i<n&&k<n*30;k++){const x=-20+r()*48,z=-20+r()*36;if(!onde(x,z)||!longe(x,z,d)||usados.some(u=>Math.hypot(u[0]-x,u[1]-z)<(u[2]+d)*.55))continue;usados.push([x,z,d]);fn(x,z);i++}};
  const beira=(x,z)=>!dentro(x,z)&&C.some(c=>c.r!==2&&!c.y&&Math.hypot(c.x-x,c.z-z)<3.2);
  // Ilha feita de discos em volta das casas, em camadas
  const ilha=(cam,pula)=>{for(const[R,topo,h,cor,rec]of cam){C.forEach((c,i)=>{if(!pula?.(c))disco(R,h,cor,c.x,topo,c.z)});for(let x=-24;x<=30;x+=2.6)for(let z=-20;z<=18;z+=2.6)if(dentro(x,z)&&(!rec||longe(x,z,rec)))disco(rec?Math.min(R,2.3):R,h,cor,x,topo,z,12)}};
  const miolo=(cor,topo,d)=>{for(let x=-24;x<=30;x+=1.9)for(let z=-20;z<=18;z+=1.9)if(dentro(x,z)&&longe(x,z,d))disco(1.9,.5,cor,x+r()*.3,topo,z+r()*.3,11)};
  if(M.id==='pirata'){
    ilha([[4.7,-.75,1.4,0xd9b871],[3.5,0,1,0xf5dfa4]],c=>c.r===2);miolo(0x62bb4a,.14,2.7);
    // Morro com arco de pedra
    for(const[x,z,s]of[[-3.6,-1.5,3],[3.9,-2.2,3.2],[-3.8,-5,2.2],[3.6,2,2],[-3.2,2.2,1.7]]){const p=f.pedra(s,0x7f8a70);poe(p,x,s*.25,z);poe(f.pedra(s*.55,0x6cae52),x,s*.95,z)}
    poe(f.pedra(1.4,0x8a8f84),-2,1.6,-1.2);poe(f.pedra(1.4,0x8a8f84),2,1.6,-1.2);const ar=f.pedra(1.7,0x757c70);ar.scale.set(4,.9,1.6);poe(ar,0,4,-1.2);
    for(const s of[-1,1]){cx(.12,1,.12,0x7a4a2a,1.6*s,.9,5.2);poe(f.esfera(.17,0xff8a1c,{brilho:1.4},6),1.6*s,1.5,5.2)}
    espalha(13,2.2,(x,z)=>poe(f.palmeira(.85+r()*.5),x,0,z,r()*6));espalha(9,2.4,(x,z)=>poe(f.palmeira(.8+r()*.4),x,-.1,z,r()*6),beira);espalha(9,1.7,(x,z)=>poe(f.pedra(.6+r()*.7,0x9a9486),x,.1,z,r()*6));
    espalha(2,2.1,(x,z)=>{poe(f.bau(),x,.1,z,r());for(let i=0;i<5;i++)poe(f.cilindro(.2,.2,.07,0xffc926,{brilho:.3},8),x-.9+r()*1.8,.2,z+.7+r()*.4)});espalha(4,1.6,(x,z)=>poe(f.caixote(.8),x,.4,z,r()));
    // Píer e navio
    C.forEach((c,i)=>{if(c.r!==2)return;for(let k=-2;k<=2;k++)cx(.5,.12,2.7,k%2?0xa8703c:0xb98048,c.x+k*.54,c.y-.1,c.z);for(const[a,b]of[[1.2,1.2],[-1.2,1.2],[1.2,-1.2],[-1.2,-1.2]]){const p=f.cilindro(.13,.13,2.6,0x6b4526,{},6);poe(p,c.x+a,c.y-1.2,c.z+b)}});
    const nv=new THREE.Group(),q=(m,x,y,z,rx=0,ry=0,rz=0)=>{m.position.set(x,y,z);m.rotation.set(rx,ry,rz);nv.add(m);return m},k=(w,h,d,cor,x,y,z,rx,ry,rz)=>{const m=f.caixa(1,1,1,cor);m.scale.set(w,h,d);return q(m,x,y,z,rx,ry,rz)};
    k(3.6,1.5,8,0x7a4526,0,.2,0);k(3.9,.35,8.4,0xa8652f,0,1,0);k(3.2,.12,7.8,0xd6a56a,0,1.16,0);k(3.7,1.5,2.2,0x8f5530,0,1.8,3.2);k(3.9,.2,2.4,0xffc926,0,2.6,3.2);const pr=q(f.cone(1.9,3.4,0x7a4526,{},4),0,.3,-5.5,-Math.PI/2,0,0);pr.scale.set(.95,1,.45);q(f.cilindro(.09,.14,3.4,0xd6a56a,{},6),0,1.9,-6.4,-1.2);
    for(const[z,h]of[[-1.8,6],[1.4,7]]){q(f.cilindro(.13,.18,h,0x6b4526,{},7),0,1+h/2,z);k(3.8,.12,.12,0x6b4526,0,h*.92,z);k(3.5,h*.42,.1,0xfff3dc,0,h*.68,z-.12,.08);k(3.5,.35,.12,0xe03b3b,0,h*.68,z-.16,.08);k(3.5,.35,.12,0xe03b3b,0,h*.5,z-.12,.08)}k(1.2,.7,.05,0x17110f,.6,8.1,1.4);k(.25,.25,.07,0xffffff,.6,8.15,1.4);
    for(const z of[-2.6,-.4]){const c=q(f.cilindro(.2,.26,1.3,0x2b2b33,{},9),-1.7,1.55,z,0,0,Math.PI/2-.15)}
    nv.userData.pos=new THREE.Vector3(28.6,-.7,1);solta(nv,(a,t)=>{a.position.y=-.7+Math.sin(t*1.1)*.13;a.rotation.z=Math.sin(t*.9)*.035;a.rotation.x=Math.sin(t*.7)*.02});M._boca=[26.6,1.6,.5];
    // Papagaio rouco rodeando a ilha
    const pa=f.grupo([f.esfera(.35,0xe03b3b,{},8)],[f.esfera(.25,0x2fae62,{},7),0,.3,-.25],[f.cone(.1,.3,0xffc926,{},5),0,.28,-.55,-Math.PI/2],[f.caixa(1.5,.07,.4,0x2f7fe6),0,.1,.05],[f.caixa(.2,.06,.7,0xffd23f),0,-.05,.5]);solta(pa,(a,t)=>{const g=-t*.35;a.position.set(Math.cos(g)*11,6.5+Math.sin(t*2)*.4,Math.sin(g)*8-1);a.rotation.set(0,-g+Math.PI,Math.sin(t*9)*.25)})}
  else if(M.id==='doces'){
    ilha([[4.6,-.75,1.5,0x7a4326],[3.7,-.12,.7,0xfff3e2],[3.3,0,.5,0xff9cc8]],c=>c.r===2);miolo(0xffc2de,.1,2.8);
    for(const c of C)if(c.r===1)disco(1.9,.5,0xb8641b,c.x,.13,c.z,16,{roughness:.15});for(let z=-4;z<11;z+=1.4)disco(1.5,.5,0xb8641b,0,.12,z,14,{roughness:.15});
    const pir=(x,z)=>{const h=1.6+r()*1.6,cor=A.CORES[Math.floor(r()*8)];poe(f.cilindro(.08,.08,h,0xffffff,{},6),x,h/2,z);const a=poe(f.cilindro(.8,.8,.24,cor,{},16),x,h+.6,z);a.rotation.set(Math.PI/2-.2,0,0);const b=poe(f.toro(.42,.09,0xffffff,{},14),x,h+.65,z+.13);b.rotation.x=-.2},bala=(x,z)=>{const g=poe(f.esfera(.7,A.CORES[Math.floor(r()*8)],{roughness:.3},9),x,.15,z);g.scale.y=.85},ben=(x,z)=>{for(let i=0;i<7;i++)poe(f.cilindro(.13,.13,.32,i%2?0xffffff:0xe03b3b,{},8),x,.16+i*.31,z);const t=poe(f.toro(.32,.13,0xe03b3b,{},12),x+.32,2.3,z);t.scale.set(1,1,1)},cup=(x,z)=>{poe(f.cilindro(.75,.55,.8,0xc9802f,{},12),x,.45,z);poe(f.esfera(.8,[0xfff3e2,0xffc2de,0xa8e8d8][Math.floor(r()*3)],{},9),x,1,z).scale.y=.75;poe(f.esfera(.2,0xe03b3b,{roughness:.2},7),x,1.7,z)};
    espalha(9,2.1,pir);espalha(7,1.8,cup);espalha(6,1.7,ben);espalha(12,1.5,bala);espalha(7,1.9,pir,beira);espalha(9,2,bala,beira);
    // Castelo de bolo e o Rei Pudim
    const X=0,Z=-21;disco(9,2,0x7a4326,X,-.3,Z+1,24);disco(8.2,.6,0xff9cc8,X,0,Z+1,24);[[4.6,2.4,0xfff3e2],[3.5,2.2,0xffb3d1],[2.4,2,0xa8e8d8]].reduce((y,[R,h,cor])=>{disco(R,h,cor,X,y+h,Z,22);disco(R+.14,.4,0xffffff,X,y+h+.06,Z,22);for(let i=0;i<14;i++){const a=i/14*6.283;poe(f.esfera(.26,i%2?0xe03b3b:0xffd23f,{roughness:.3},6),X+Math.cos(a)*(R-.1),y+h+.2,Z+Math.sin(a)*(R-.1))}return y+h},0);
    for(const[x,z]of[[-4.8,1],[4.8,1]]){poe(f.cilindro(1.1,1.2,5,0xffd9a0,{},12),X+x,2.5,Z+z);poe(f.cone(1.5,2.4,0xe04fa8,{},12),X+x,6.2,Z+z);poe(f.esfera(.25,0xffd23f,{brilho:.8},7),X+x,7.5,Z+z);cx(.6,1,.1,0x7a4326,X+x,3.2,Z+z+1.12)}cx(1.6,2,.2,0x7a4326,X,1,Z+4.6);poe(f.toro(.85,.16,0xffffff,{},14),X,2,Z+4.62);
    const rei=f.grupo([f.cilindro(.95,1.35,1.3,0xf0b04a,{roughness:.35},16),0,.65],[f.cilindro(1,1,.25,0x9a4a14,{roughness:.2},16),0,1.38],[f.caixa(.16,.3,.08,0x17110f),-.35,.85,1.14],[f.caixa(.16,.3,.08,0x17110f),.35,.85,1.14],[f.caixa(.5,.1,.08,0x9a2a2a),0,.45,1.24],[f.cilindro(.55,.45,.4,0xffc926,{metalness:.4,brilho:.2},7),0,1.68],[f.esfera(.13,0xe03b3b,{},6),0,1.7,.55]);for(let i=0;i<5;i++)rei.add((()=>{const m=f.cone(.13,.35,0xffc926,{},4);m.position.set(Math.cos(i*1.257)*.45,2,Math.sin(i*1.257)*.45);return m})());rei.userData.pos=new THREE.Vector3(X,6.65,Z);solta(rei,(a,t)=>{const s=1+Math.sin(t*3)*.05;a.scale.set(1.35/s,1.35*s,1.35/s);a.rotation.y=Math.sin(t*.8)*.3})}
  else if(M.id==='vulcao'){
    ilha([[4.4,-.6,1.6,0x33252a],[3.4,0,1,0x6a5650]]);miolo(0x5a4844,.08,2.6);
    // Cone por anéis
    const R=y=>10.6-1.05*y;for(let y=0;y<6.8;y+=.8){const m=f.cilindro(1,1.09,.82,y>5.4?0x3a2a2c:y>3?0x4b3836:0x57443f,{},22);m.scale.set(R(y+.8),1,R(y+.8));poe(m,0,y+.4,0,y)}
    disco(2.8,.3,0xffa21a,0,7.32,0,18,{brilho:1.2});disco(2,.3,0xffe05a,0,7.38,0,14,{brilho:1.5});for(let i=0;i<13;i++){const a=i/13*6.283;poe(f.pedra(1+r()*.5,0x33252a),Math.cos(a)*3.2,7.35,Math.sin(a)*3.2)}
    for(const a of[2.5,-.35,3.9])for(let y=6.6;y>.4;y-=.55){const q=R(y)+.12,g=a+Math.sin(y*1.7)*.09;if(!C.some(c=>c.r===1&&Math.hypot(c.x-Math.cos(g)*q,c.z-Math.sin(g)*q)<1.5&&Math.abs(c.y-y)<1.3)){const b=f.caixa(1,1,1,y%1.1<.55?0xff5a14:0xff8a1c,{brilho:1.1});b.scale.set(.5,.75,.55+r()*.35);poe(b,Math.cos(g)*q,y,Math.sin(g)*q,-g).rotation.z=.75;}}
    espalha(16,1.9,(x,z)=>poe(f.pedra(.8+r()*1.2,0x3a2a2c),x,.2,z,r()*6),(x,z)=>dentro(x,z)&&Math.hypot(x,z)>12||beira(x,z));espalha(8,1.8,(x,z)=>poe(f.cristal([0xff7a3a,0xffc04a][r()*2|0],1+r()),x,.6,z,r()),(x,z)=>dentro(x,z)&&Math.hypot(x,z)>12||beira(x,z));
    espalha(8,1.8,(x,z)=>{const g=f.grupo([f.cilindro(.1,.2,1.6,0x241a1c,{},6),0,.8],[f.cilindro(.04,.09,.9,0x241a1c,{},5),.3,1.5,0,0,0,-.8],[f.cilindro(.04,.09,.8,0x241a1c,{},5),-.28,1.3,0,0,0,.9]);poe(g,x,0,z,r()*6)},beira);
    for(const c of C)if(c.r===2)disco(1.7,1.2,0x9a9088,c.x,c.y-.12,c.z,9);
    // Cara sonolenta no morro
    const cara=new THREE.Group();for(const s of[-1,1]){const o=f.caixa(1,1,1,0x17110f);o.scale.set(1.2,.2,.2);o.position.set(s*1.25,0,0);o.rotation.z=s*.12;cara.add(o)}const bo=f.esfera(.45,0x17110f,{},8);bo.position.set(0,-1,0);bo.scale.set(1,.8,.5);cara.add(bo);cara.userData.pos=new THREE.Vector3(.2,5.6,5.55);const ca=solta(cara,(a,t)=>{a.scale.y=1+Math.sin(t*1.5)*.12});ca.rotation.x=-.75;
    for(let i=0;i<10;i++){const a=i/10*6.283+.2,q=42+r()*16;poe(f.pedra(4+r()*4,0x2b1c20),Math.cos(a)*q,-1.5,Math.sin(a)*q-4)}}
  else{
    for(const[x,z,w,d]of[[0,0,36,24],[0,-9.500,18,11]]){cx(w,1,d,0x2c2358,x,-.5,z);cx(w+.5,.15,d+.5,0x8a3cff,x,-.72,z,{brilho:1})}
    const jan=[0xffe08a,0x7ff0ff,0xff8ae0];const predio=(x,z,w,h,cor)=>{cx(w,h,w,cor,x,h/2,z);for(let y=.9;y<h-.4;y+=1.1){const c=jan[r()*3|0];cx(w*.8,.35,w+.06,c,x,y,z,{brilho:.75});if(r()<.7)cx(w+.06,.35,w*.8,c,x,y,z,{brilho:.75})}cx(w+.14,.12,w+.14,jan[r()*3|0],x,h-.05,z,{brilho:1});cx(w-.12,.14,w-.12,cor,x,h+.03,z);if(r()<.5)cx(w*.4,.5,w*.35,0x4a3a80,x+w*.15,h+.3,z-w*.1)};
    espalha(9,2.7,(x,z)=>predio(x,z,1.9+r()*.8,1.6+r()*2.6,[0x2b2257,0x37255f,0x20305c][r()*3|0]),(x,z)=>dentro(x,z)&&Math.abs(z)>1.8);
    espalha(10,1.6,(x,z)=>{const c=[0x3affc8,0xff4fd8][r()*2|0];poe(f.cilindro(.07,.09,1.7,0x5a4a8a,{},6),x,.85,z);for(let i=0;i<5;i++){const l=f.cone(.12,.9,c,{brilho:.8},4),a=i*1.257;l.rotation.set(Math.sin(a)*1.8,0,-Math.cos(a)*1.8);poe(l,x+Math.cos(a)*.4,1.75,z+Math.sin(a)*.4)}});
    for(let i=0;i<24;i++){const a=Math.PI+i/23*Math.PI,q=27+r()*11;predio(Math.cos(a)*q*1.15,Math.sin(a)*q-3,3+r()*2.5,6+r()*13,[0x1d1640,0x251a4d,0x182348][r()*3|0])}
    for(const c of C)if(c.r===2)cx(3,.3,2.6,0x3a4a6a,c.x,c.y-.2,c.z);for(let x=-12;x<=12;x+=6){cx(.35,3.1,.35,0x3b3566,x,1.55,.9);cx(.35,3.1,.35,0x3b3566,x,1.55,-.9)}for(const z of[-1.5,1.5])cx(24.500,.12,.14,0x4dd6ff,0,3.250,z,{brilho:.9});
    const tr=new THREE.Group();for(let i=0;i<3;i++){const a=f.caixa(1,1,1,0xe6e9f5);a.scale.set(2.3,1,1);a.position.set(i*2.5,.6,0);const b=f.caixa(1,1,1,0xffd23f,{brilho:1});b.scale.set(1.9,.35,1.05);b.position.set(i*2.5,.75,0);tr.add(a,b)}solta(tr,(a,t)=>{a.position.set(17-(t*7%60),3.250,-2.2);a.visible=Math.abs(a.position.x)<17});
    for(let k=0;k<3;k++){const ca=f.carro([0xff4fd8,0x3affc8,0xffd23f][k]);const lu=f.caixa(1.1,.08,2,0x7ff0ff,{brilho:1.2});lu.position.y=.2;ca.add(lu);solta(ca,(a,t)=>{const g=t*(.22+k*.05)+k*2.1,R=17+k*2;a.position.set(Math.cos(g)*R*1.15,5.5+k*1.6,Math.sin(g)*R*.65-6);a.rotation.y=Math.atan2(Math.sin(g)*R*1.15,-Math.cos(g)*R*.65)+0})}}
  // Trilhas entre as casas, pilares e casas
  const feitos=new Set();C.forEach((c,i)=>{for(const v of c.v){const d=C[v],k=i+'>'+v;if(feitos.has(k))continue;feitos.add(k);const dx=d.x-c.x,dy=d.y-c.y,dz=d.z-c.z,L=Math.hypot(dx,dy,dz),tr=Math.max(c.r||0,d.r||0),b=f.caixa(1,1,1,T.fita[tr]);b.scale.set(M.id==='neon'?1.3:.95,.1,L);b.position.set((c.x+d.x)/2,(c.y+d.y)/2+.05,(c.z+d.z)/2);b.rotation.set(-Math.asin(dy/L),Math.atan2(dx,dz),0,'YXZ');E.add(b);
      if(M.id==='neon')for(const s of[-.62,.62]){const l=f.caixa(1,1,1,[0x3affc8,0xff4fd8,0x4dd6ff][tr],{brilho:1});l.scale.set(.07,.12,L);const q=Math.atan2(dx,dz);l.position.set((c.x+d.x)/2+Math.cos(q)*s,(c.y+d.y)/2+.06,(c.z+d.z)/2-Math.sin(q)*s);l.rotation.copy(b.rotation);E.add(l)}
      // Setinha do sentido
      if(!tr||c.r===d.r||d.r&&!c.r){const s=f.cone(.2,.42,0xfff6ea,{},3);s.position.set((c.x+d.x)/2,(c.y+d.y)/2+.13,(c.z+d.z)/2);s.rotation.set(Math.PI/2,0,0);const h=new THREE.Group();h.position.copy(s.position);s.position.set(0,0,0);h.rotation.set(-Math.asin(dy/L),Math.atan2(dx,dz),0,'YXZ');h.add(s);s.scale.z=.3;E.add(h)}}
    if(c.y>.25&&M.id!=='neon'&&!(M.id==='pirata'&&c.r===2)){const p=f.cilindro(.8,1.1,1,T.pilar,{},10);p.scale.y=c.y+.6;poe(p,c.x,(c.y-.6)/2,c.z)}
    const cor=TIPO[c.t][1],a=f.cilindro(1.02,1.12,.2,0xfff6ea,{},22);poe(a,c.x,c.y+.08,c.z);const b=f.cilindro(.94,.98,.1,cor,{},22);poe(b,c.x,c.y+.2,c.z)});
  const g=assa(E,THREE);cena.add(g);
  // Mar
  const cv=document.createElement('canvas');cv.width=cv.height=256;const x=cv.getContext('2d');x.fillStyle=T.mar[0];x.fillRect(0,0,256,256);x.strokeStyle=T.mar[1];x.lineWidth=M.id==='neon'?2:7;x.lineCap='round';if(M.id==='neon'){x.strokeRect(0,0,256,256);x.strokeRect(0,0,128,128);x.strokeRect(128,128,128,128)}else for(let i=0;i<9;i++){const a=20+r()*190,b=14+i*27,w=18+r()*34;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+w/2,b-11,a+w,b);x.stroke()}
  const tx=new THREE.CanvasTexture(cv);tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(46,46);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;const mar=new THREE.Mesh(new THREE.PlaneGeometry(420,420),T.brasa?new THREE.MeshBasicMaterial({map:tx}):new THREE.MeshLambertMaterial({map:tx}));mar.rotation.x=-Math.PI/2;mar.position.y=M.id==='neon'?-2:-1.25;cena.add(mar);if(M.id!=='neon')vivos.push(t=>{tx.offset.set(t*.03,Math.sin(t*.35)*.2)});
  // Fumaça do vulcão
  if(M.id==='vulcao'){const n=9,m=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshLambertMaterial({color:0x6b5a5e,transparent:true,opacity:.45,depthWrite:false}),n),Q=new THREE.Matrix4();m.frustumCulled=false;cena.add(m);vivos.push(t=>{for(let i=0;i<n;i++){const k=(t*.12+i/n)%1,s=.5+k*2.2*(1-k*.4);Q.makeScale(s,s,s).setPosition(Math.sin(i*2.1+t*.3)*.6+k*2.5,7.6+k*8,Math.cos(i*1.7)*.5-k*1.5);m.setMatrixAt(i,Q)}m.instanceMatrix.needsUpdate=true})}
  return{vivos,estatico:g}}

TAB.abre=(el,casa={})=>{
  const THREE=A.THREE,f=A.f,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),esc=casa.esc||(s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';')),nick=id=>{try{return casa.nick?.(id)||id}catch{return id}},beep=(h,d)=>{if(!cego&&!fechado)try{casa.beep?.(h,d)}catch{}};
  const raiz=document.createElement('div');raiz.className='tb';raiz.innerHTML=`<style>${CSS}</style><ol class="tbP"></ol><div class="tbC"><b></b><button type="button" class="m" aria-label="Ver o mapa todo" aria-pressed="false">${svg(D.mapa)}</button><button type="button" class="t" aria-label="Tela cheia">${svg(D.cheia)}</button></div><div class="tbM" role="status" hidden></div><div class="tbD"><p></p><div class="tbB"></div></div>`;el.replaceChildren(raiz);
  const $=s=>raiz.querySelector(s),eP=$('.tbP'),eR=$('.tbC b'),eM=$('.tbM'),eX=$('.tbD>p'),eB=$('.tbB');
  let R=null;try{R=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});R.setPixelRatio(lim(devicePixelRatio||1,1,1.5));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;raiz.prepend(R.domElement)}catch(e){console.error('[tabuleiro]',e)}
  const cv=R?.domElement;let cena,cam=new THREE.PerspectiveCamera(42,16/9,.5,500),M=null,vivos=[],E=null,eu=null,vis=null,B=[],fila=[],atual=null,tempo=0,fechado=false,pend=0,mapaOn=false,cego=false,ultN=-1,caro=0,quadros=0,larg=0,opc=null,realce=[];
  const lixo=new Set(),copias=new Map(),prop=x=>{if(!copias.has(x))copias.set(x,x.clone());return copias.get(x)},meu=o=>{o.traverse(m=>{if(m.isMesh){if(m.geometry)m.geometry=prop(m.geometry);if(!m.material.map)m.material=prop(m.material);m.castShadow=false}});return o};
  const limpa=()=>{if(!cena)return;const tira=o=>{o.geometry?.dispose();for(const m of[o.material].flat())if(m){m.map?.dispose();m.dispose()}if(o.isInstancedMesh)o.dispose()};cena.traverse(tira);for(const o of lixo)o.traverse(tira);for(const x of copias.values())x.dispose();lixo.clear();copias.clear();cena=null};
  const nomeJ=j=>nick(E.j[j]?.id??'?'),corJ=j=>CJ[j%10],hex=j=>A.CORES?A.CORES[j%10]:0xffd23f;

  // ---- Montagem da cena ----
  let atlas,trofeu,feixe,dados=[],arms=new Map(),part,sombras,aneis,setas,gelos,bolha;
  function pintaAtlas(d){const c=atlas.image,x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);const S=128,evt={pirata:'!',doces:'!',vulcao:'!',neon:'!'};Object.keys(TIPO).forEach((t,i)=>{const X=i%4*S,Y=(i>>2)*S;x.save();x.translate(X,Y);x.fillStyle='#'+TIPO[t][1].toString(16).padStart(6,'0');x.fillRect(0,0,S,S);x.fillStyle=t==='i'?'#17110f':'#fff';const dd={i:D.bandeira,l:D.sacola,d:D.espada,s:D.trevo,b:D.presente}[t];if(dd){x.translate(26,26);x.scale(3.16,3.16);x.fill(new Path2D(dd),'evenodd')}else{x.font=`900 ${t==='e'?104:66}px Rubik,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(t==='e'?evt[M.id]:(t==='a'?'+':'−')+3*d,S/2,S/2+6)}x.restore()});atlas.needsUpdate=true}
  function novaCena(id){limpa();M=TAB.mapa(id);cena=new THREE.Scene();const T=CENA[M.id];
    const s=new THREE.Mesh(new THREE.SphereGeometry(240,16,12),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new THREE.Color(T.ceu[0])},b:{value:new THREE.Color(T.ceu[1])}},vertexShader:'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float h;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.05,.5,h)),1.);\n#include <colorspace_fragment>\n}'}));cena.add(s);cena.fog=new THREE.Fog(T.ceu[1],70,210);
    cena.add(new THREE.HemisphereLight(M.id==='neon'?0xb9a8ff:0xffffff,M.id==='doces'?0xffc2de:0x8a7a70,1.35*T.luz));const sol=new THREE.DirectionalLight(M.id==='vulcao'?0xffc09a:0xfff1d6,2*T.luz);sol.position.set(16,34,18);sol.castShadow=true;sol.shadow.mapSize.set(2048,2048);Object.assign(sol.shadow.camera,{left:-32,right:32,top:30,bottom:-30,near:1,far:100});sol.shadow.bias=-.002;sol.shadow.normalBias=.05;cena.add(sol);
    vivos=monta(M,THREE,f,cena).vivos;if(R){R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true}
    // Desenhos das casas: um só plano com todos os círculos
    const cn=document.createElement('canvas');cn.width=512;cn.height=256;atlas=new THREE.CanvasTexture(cn);atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=8;const P=[],U=[],K=Object.keys(TIPO);for(const c of M.casas){const i=K.indexOf(c.t),u=i%4/4+.125,w=1-((i>>2)/2+.25);for(let k=0;k<20;k++)for(const q of[null,k+1,k]){const a=q===null?0:q/20*6.2832,r=q===null?0:1;P.push(c.x+Math.cos(a)*r*.9,c.y+.262,c.z-Math.sin(a)*r*-.9);U.push(u+Math.cos(a)*r*.115,w-Math.sin(a)*r*.23)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));const mt=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:atlas,side:THREE.DoubleSide,toneMapped:false}));cena.add(mt);
    // Troféu
    const o={metalness:.35,roughness:.3,brilho:.35},tg=f.grupo([f.cilindro(.5,.24,.62,0xffc926,o,14),0,.95],[f.cilindro(.1,.1,.35,0xffc926,o,8),0,.5],[f.cilindro(.34,.42,.2,0x7a4326,{},12),0,.25],[f.toro(.24,.06,0xffc926,o,12),-.5,1],[f.toro(.24,.06,0xffc926,o,12),.5,1],[f.estrela(0xffffff,.24),0,.98,.45],[f.estrela(0xffffff,.24),0,.98,-.45]);trofeu=assa(tg,THREE);trofeu.traverse(m=>{m.castShadow=false;if(m.material){m.material.emissive=new THREE.Color(0x6b4300)}});trofeu.scale.setScalar(1.25);cena.add(trofeu);
    feixe=new THREE.Mesh(new THREE.CylinderGeometry(.75,.95,14,18,1,true),new THREE.MeshBasicMaterial({color:0xffe27a,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false,fog:false}));cena.add(feixe);
    // Dados
    dados=[0,1].map(()=>{const c=document.createElement('canvas');c.width=768;c.height=128;const m=new THREE.Mesh(new THREE.BoxGeometry(1.15,1.15,1.15),new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(c),roughness:.4}));m.material.map.colorSpace=THREE.SRGBColorSpace;const uv=m.geometry.attributes.uv;for(let i=0;i<24;i++)uv.setX(i,((i>>2)+uv.getX(i))/6);m.visible=false;cena.add(m);return m});for(const d of dados)pintaDado(d,'n');
    arms.clear();
    part={m:new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.17),new THREE.MeshBasicMaterial(),260),p:[],i:0};part.m.frustumCulled=false;for(let i=0;i<260;i++){part.p.push({v:0,p:V(),q:V(),g:14});part.m.setMatrixAt(i,new THREE.Matrix4().makeScale(0,0,0));part.m.setColorAt(i,new THREE.Color(0xffffff))}cena.add(part.m);
    sombras=new THREE.InstancedMesh(new THREE.CircleGeometry(.5,16).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.3,depthWrite:false}),12);sombras.frustumCulled=false;cena.add(sombras);
    aneis=new THREE.InstancedMesh(new THREE.RingGeometry(1.1,1.42,30).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,toneMapped:false,side:THREE.DoubleSide,depthWrite:false}),12);aneis.frustumCulled=false;aneis.count=0;aneis.setColorAt(0,new THREE.Color());cena.add(aneis);
    setas=new THREE.InstancedMesh(new THREE.ConeGeometry(.5,1,4).rotateX(Math.PI),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),12);setas.frustumCulled=false;setas.count=0;setas.setColorAt(0,new THREE.Color());cena.add(setas);
    gelos=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.75,.9),new THREE.MeshStandardMaterial({color:0x9fe0ff,transparent:true,opacity:.65,roughness:.1}),12);gelos.frustumCulled=false;gelos.count=0;cena.add(gelos);
    bolha=new THREE.Mesh(new THREE.SphereGeometry(1.35,18,12),new THREE.MeshBasicMaterial({color:0x7fd0ff,transparent:true,opacity:.4,depthWrite:false}));bolha.visible=false;cena.add(bolha);
    B=[];const C=M.casas,mx=(k,s)=>s*Math.max(...C.map(c=>s*c[k]));M._c=V((mx('x',1)+mx('x',-1))/2,0,(mx('z',1)+mx('z',-1))/2);M._hx=(mx('x',1)-mx('x',-1))/2+2;M._hz=(mx('z',1)-mx('z',-1))/2+2.5;cam.position.set(0,40,40);camO.copy(M._c);camP.copy(cam.position);camOk=false}
  function pintaDado(d,tipo){if(d.tipo===tipo)return;d.tipo=tipo;const c=d.material.map.image,x=c.getContext('2d'),[a,b]={n:['#fff6ea','#17110f'],g:['#9fe0ff','#0d3a66'],o:['#ffc926','#5a3200']}[tipo];
    [1,6,2,5,3,4].forEach((n,i)=>{x.fillStyle=b;x.fillRect(i*128,0,128,128);x.fillStyle=a;x.beginPath();x.roundRect(i*128+4,4,120,120,22);x.fill();x.fillStyle=b;const L={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]}[n];for(const k of L){x.beginPath();x.arc(i*128+32+k%3*32,32+(k/3|0)*32,n===1?20:13,0,7);x.fill()}});d.material.map.needsUpdate=true}
  const FACE={1:[1,0,0],6:[-1,0,0],2:[0,1,0],5:[0,-1,0],3:[0,0,1],4:[0,0,-1]},qf=new THREE.Quaternion(),qg=new THREE.Quaternion();
  const viraDado=(d,v,k)=>{const n=cam.position.clone().sub(d.position).normalize();qf.setFromUnitVectors(V(...FACE[v]),n);d.quaternion.slerp(qf,k)};
  function novoBoneco(j){const p=E.j[j];let t=null;try{t=casa.rosto?.(p.id)||null}catch{}const g=meu(f.boneco(hex(j),t));g.traverse(m=>{if(m.isMesh&&m.material.map)m.material.fog=m.material.toneMapped=false});g.scale.setScalar(.92);const n=f.texto(nick(p.id).slice(0,14),{alt:.62,cor:corJ(j)});n.material.depthTest=false;n.material.fog=n.material.toneMapped=false;n.renderOrder=5;cena.add(g,n);return{g,n,t,nick:nick(p.id),pos:V(),chao:0,ry:0,anim:null,fase:j*1.7}}
  function tiraBoneco(b){cena.remove(b.g,b.n);lixo.add(b.n);b.t?.dispose?.()}

  // ---- Efeitos ----
  const cor0=new THREE.Color();
  const fagulhas=(p,cor,n=20,fo=5,g=13)=>{if(cego)return;for(let i=0;i<n;i++){const k=part.i=(part.i+1)%260,q=part.p[k];q.v=.7+Math.random()*.6;q.g=g;q.p.copy(p);q.q.set((Math.random()-.5)*fo*2,Math.random()*fo*1.5,(Math.random()-.5)*fo*2);part.m.setColorAt(k,cor0.set(Array.isArray(cor)?cor[i%cor.length]:cor))}part.m.instanceColor.needsUpdate=true};
  const festa=['#ffd23f','#ff6b5a','#4db5ff','#5fd46b','#f58ad7'];let flut=[];
  const flutua=(p,t,cor)=>{if(cego||flut.length>14)return;const m=f.texto(t,{cor,alt:.95});m.material.depthTest=false;m.material.fog=m.material.toneMapped=false;m.renderOrder=8;m.position.copy(p);m.position.y+=2.6;cena.add(m);flut.push({m,v:1.3})};
  let numero=null,numeros=new Map();const mostraNum=n=>{if(numero)numero.visible=false;numero=null;if(n===null)return;if(!numeros.has(n)||numeros.get(n).parent!==cena){const m=f.texto(String(n),{alt:1.35,cor:'#ffd23f',tam:90});m.material.depthTest=false;m.material.fog=m.material.toneMapped=false;m.renderOrder=7;numeros.set(n,m);cena.add(m)}numero=numeros.get(n);numero.visible=true};
  const banner=(t,s='',cor='',ic='')=>{eM.hidden=true;eM.offsetWidth;eM.style.setProperty('--c',cor||'#ffd23f');eM.innerHTML=(ic?svg(ic):'')+`<b>${t}</b>`+(s?`<p>${s}</p>`:'');eM.hidden=false},semBanner=()=>{eM.hidden=true};
  const diz=t=>{if(eX.textContent!==t)eX.textContent=t;eX.hidden=!t};

  // ---- Lugares ----
  const casaPos=(c,o)=>{const q=M.casas[c];return(o||V()).set(q.x,q.y+.26,q.z)};
  function lugar(j,o){const c=vis.c[j];casaPos(c,o);const L=[];for(let i=0;i<vis.c.length;i++)if(vis.c[i]===c&&!E.j[i]?.x)L.push(i);const at=L.includes(vis.vez);if(j===vis.vez){if(L.length>1)o.z+=.35;return o}if(L.length<2)return o;const Q=L.filter(i=>i!==vis.vez),k=Q.indexOf(j),n=Q.length,a=at?Math.PI*(1+(k+.5)/n):(k+.5)/n*6.2832+.4,r=at?lim(.95+n*.08,1,1.6):lim(.62+n*.09,.7,1.45);o.x+=Math.cos(a)*r;o.z+=Math.sin(a)*r;return o}
  const tmp=V();const assenta=()=>B.forEach((b,j)=>{b.anim=null;lugar(j,b.pos);b.chao=b.pos.y});
  const alvoCam=V(),camP=V(),camO=V();let trem=0,camOk=false,foco={t:'mapa'},pan=V(),zoom=1;
  function camera(dt){const w=raiz.clientWidth||16,h=raiz.clientHeight||9,asp=w/h,tan=Math.tan(cam.fov*Math.PI/360);if(cam.aspect!==asp){cam.aspect=asp;cam.updateProjectionMatrix()}
    let o,d,n;const mapaV=mapaOn||foco.t==='mapa';if(mapaV){const top={vulcao:3.5,doces:3.5,neon:0}[M.id]??1;d=Math.max(M._hx/(tan*asp),(M._hz*.86+top)/tan)+3;o=alvoCam.copy(M._c);o.y+=top*.6;if(asp>=1&&!mapaOn)o.z+=.5;n=[0,.8,.6]}
    else{const p=foco.t==='jog'&&B[foco.j]?B[foco.j].pos:foco.p||M._c;o=alvoCam.copy(p);o.y=(foco.t==='jog'&&B[foco.j]?B[foco.j].chao:p.y)+.9;d=(foco.d||13)*Math.max(1,1.15/asp);n=[0,.62,.785]}
    o.add(pan);d*=zoom;const q=tmp.set(o.x+n[0]*d,o.y+n[1]*d,o.z+n[2]*d),k=camOk?1-Math.exp(-(mapaV?3.2:4.6)*dt):1;camOk=true;camP.lerp(q,k);camO.lerp(o,k);cam.position.copy(camP);if(trem>0){cam.position.x+=(Math.random()-.5)*trem;cam.position.y+=(Math.random()-.5)*trem;trem=Math.max(0,trem-dt*1.4)}cam.lookAt(camO);cam.updateMatrixWorld()}

  // ---- Animação dos passos ----
  const suave=u=>u*u*(3-2*u);
  function salta(j,de,ate,u,alt){const b=B[j];if(!b)return;b.anim='salta';b.pos.lerpVectors(de,ate,u);b.pos.y+=Math.sin(u*Math.PI)*alt;b.chao=de.y+(ate.y-de.y)*u;const dx=ate.x-de.x,dz=ate.z-de.z;if(dx*dx+dz*dz>.01)b.ry=gira(b.ry,Math.atan2(-dx,-dz),.35)}
  const gira=(a,b,k)=>{let d=(b-a)%6.28318;if(d>Math.PI)d-=6.28318;if(d<-Math.PI)d+=6.28318;return a+lim(d,-k,k)};
  function ganhos(g){for(const[j,q]of g||[]){if(!vis.m[j]&&vis.m[j]!==0)continue;vis.m[j]=Math.max(0,vis.m[j]+q);if(q&&B[j]){flutua(B[j].pos,(q>0?'+':'−')+Math.abs(q),q>0?'#ffd23f':'#ff8a7a');if(q>0)fagulhas(B[j].pos.clone().setY(B[j].pos.y+1.2),'#ffc926',10,3)}}if(g?.length){const s=g.some(([,q])=>q>0);s?(beep(988,.07),setTimeout(()=>beep(1319,.12),70)):beep(180,.2)}painel()}
  const temDado=(j,n,tipo)=>{dados.forEach((d,i)=>{d.visible=i<n;if(i<n)pintaDado(d,tipo)});vis.dado=n?j:-1};
  const PASSOS={
    inicio(){foco={t:'mapa'};banner(esc(M.nome),esc(M.desc));[523,659,784,1047].forEach((h,i)=>setTimeout(()=>beep(h,.14),i*110));return{passo(u){pan.set(Math.sin(u*3.1)*2,0,0);zoom=1.25-u*.25},fim(){pan.set(0,0,0);zoom=1;semBanner()}}},
    rodada(p){foco={t:'mapa'};vis.r=p.r;const novo=p.d>1&&vis.d<2;vis.d=p.d;if(novo)pintaAtlas(2);painel();banner(p.r===E.R?'Última rodada!':'Rodada '+p.r,p.d>1?'Moedas em dobro nas casas, nos duelos e nos minigames!':p.r+' de '+E.R);[440,660].forEach((h,i)=>setTimeout(()=>beep(h,.14),i*130));return{fim:semBanner}},
    vez(p){vis.vez=p.j;foco={t:'jog',j:p.j,d:13};pan.set(0,0,0);zoom=1;painel();if(E.j[p.j]?.id===eu){beep(660,.1);setTimeout(()=>beep(880,.14),110)}return{}},
    dado(p){foco={t:'jog',j:p.j,d:10};temDado(p.j,p.v.length,p.gelo?'g':'n');const b=B[p.j];let bateu=false,som=0;const tot=p.v.reduce((a,c)=>a+c,0);return{passo(u,dt){b.anim='dado';b.ry=gira(b.ry,Math.PI,.2);const base=casaPos(vis.c[p.j]).y;b.pos.y=base+(u>.34&&u<.62?Math.sin((u-.34)/.28*Math.PI)*.95:0);if(!bateu){som+=dt;if(som>.09){som=0;beep(300+Math.random()*300,.03)}if(u>=.48){bateu=true;dados.forEach((d,i)=>d.visible&&fagulhas(d.position,'#fff6ea',14,4));trem=.12;beep(520,.08);setTimeout(()=>beep(300+tot*70,.18),70);mostraNum(tot)}}if(bateu)p.v.forEach((v,i)=>viraDado(dados[i],v,Math.min(1,dt*16)));vis.gira=!bateu},fim(){b.pos.y=casaPos(vis.c[p.j]).y;temDado(-1,0);vis.gira=true;mostraNum(tot)}}},
    anda(p){foco={t:'jog',j:p.j,d:12.5};const de=[B[p.j].pos.clone()];for(const c of p.c)de.push(casaPos(c));let k=-1;const n=p.c.length;mostraNum(p.p);return{passo(u){const q=Math.min(n-1,Math.floor(u*n));while(k<q){k++;vis.c[p.j]=p.c[k];mostraNum(p.p-k);beep(420+(k%5)*45,.05)}salta(p.j,de[q],de[q+1],Math.min(1,u*n-q),.75)},fim(){vis.c[p.j]=p.c.at(-1);B[p.j].pos.copy(de[n]);B[p.j].chao=de[n].y;B[p.j].anim=null;mostraNum(p.p-n||null);fagulhas(de[n],'#fff6ea',5,2)}}},
    moedas(p){if(p.g.length>1&&!['armadilha','ima','duelo','rei'].includes(p.x))foco={t:'mapa'};else if(p.g[0])foco={t:'jog',j:p.g.find(([,q])=>q>0)?.[0]??p.g[0][0],d:12};ganhos(p.g);const m=p.x==='semduelo'||p.x==='volta'||!p.g.length?MOT[p.x]:MOT[p.x];if(m&&p.g.length)diz(m);else if(!p.g.length)diz('Bolso vazio: nada a perder!');if(p.x==='chuva')for(const[j]of p.g)fagulhas(B[j].pos.clone().setY(B[j].pos.y+4),'#ffc926',14,2);return{}},
    compra(p){foco={t:'jog',j:p.j,d:9};mostraNum(null);const de=trofeu.position.clone();let fez=false;banner(esc(nomeJ(p.j))+' pegou um troféu!','',corJ(p.j),D.trofeu);[523,659,784,1047,1319].forEach((h,i)=>setTimeout(()=>beep(h,.16),i*120));return{passo(u,dt){vis.trLivre=true;B[p.j].anim='festa';const q=B[p.j].pos;trofeu.position.lerpVectors(de,tmp.set(q.x,q.y+2.5,q.z),suave(Math.min(1,u*1.8)));trofeu.scale.setScalar(1.25*(u>.8?1-(u-.8)*5:1)+.001);if(u>.5&&!fez){fez=true;fagulhas(q.clone().setY(q.y+2.5),festa,60,6)}},fim(){vis.t[p.j]++;ganhos(p.g);vis.trLivre=false;vis.tr=-1;semBanner();B[p.j].anim=null}}},
    trofeu(p){vis.tr=-1;const a=casaPos(p.de),b=casaPos(p.c);foco={t:'ponto',p:trofeu.position,d:17};diz('O troféu mudou de lugar!');beep(700,.1);return{passo(u){vis.trLivre=true;trofeu.scale.setScalar(1.25*Math.min(1,u*4));const k=suave(lim((u-.1)/.75,0,1));trofeu.position.lerpVectors(a,b,k);trofeu.position.y+=.25+Math.sin(k*Math.PI)*5},fim(){vis.trLivre=false;vis.tr=p.c;trofeu.scale.setScalar(1.25);fagulhas(b,'#ffd23f',24,4);beep(990,.15)}}},
    ganha(p){foco={t:'jog',j:p.j,d:10};const I=TAB.itens[p.i];if(p.g)ganhos(p.g);banner(esc(I.nome),(E.j[p.j].id===eu?'Agora é seu. ':'')+esc(I.desc),corJ(p.j),D_ITEM[p.i]);fagulhas(B[p.j].pos.clone().setY(B[p.j].pos.y+1.5),festa,16,4);beep(660,.08);setTimeout(()=>beep(990,.14),90);return{passo(){B[p.j].anim='festa'},fim(){semBanner();B[p.j].anim=null}}},
    item(p){foco={t:'jog',j:p.a??p.j,d:12};const I=TAB.itens[p.i];banner(esc(I.nome)+'!',p.a!==undefined?`${esc(nomeJ(p.j))} mirou em ${esc(nomeJ(p.a))}`:esc(nomeJ(p.j)),corJ(p.j),D_ITEM[p.i]);beep(494,.08);setTimeout(()=>beep(740,.12),80);return{fim:semBanner}},
    arma(p){armadilha(p.c,p.j);fagulhas(casaPos(p.c),'#c9ccd6',12,3);beep(240,.08);diz(esc(nomeJ(p.j))&&nomeJ(p.j)+' deixou uma armadilha.');return{}},
    pego(p){foco={t:'jog',j:p.j,d:10};mostraNum(null);banner('Armadilha!','Era de '+esc(nomeJ(p.a)),corJ(p.a),D_ITEM[2]);trem=.35;beep(120,.25);const b=B[p.j];return{passo(u){b.anim='tonto'},fim(){tiraArm(p.c);b.anim=null;semBanner()}}},
    escudo(p){foco={t:'jog',j:p.j,d:11};diz('O escudo de '+nomeJ(p.j)+' defendeu!');beep(880,.08);setTimeout(()=>beep(660,.16),80);return{passo(u){bolha.visible=true;bolha.position.copy(B[p.j].pos);bolha.position.y+=1;bolha.scale.setScalar(.6+u*.6);bolha.material.opacity=.55*(1-u)},fim(){bolha.visible=false}}},
    gelo(p){foco={t:'jog',j:p.j,d:11};vis.g[p.j]=1;fagulhas(B[p.j].pos.clone().setY(B[p.j].pos.y+.6),'#9fe0ff',26,4);beep(1400,.1);setTimeout(()=>beep(1000,.16),90);diz('O pé de '+nomeJ(p.j)+' congelou!');return{}},
    voa(p){const L=p.l,de=L.map(([j])=>B[j]?B[j].pos.clone():V()),novo=vis.c.slice();for(const[j,c]of L)novo[j]=c;vis.c=novo;const ate=L.map(([j])=>lugar(j,V())),alt={canhao:8,vento:6,lava:7,pane:3,foguete:9,troca:4}[p.x]||5;foco=L.length>1?{t:'mapa'}:{t:'jog',j:L[0]?.[0],d:20};mostraNum(null);
      if(p.x==='canhao'){fagulhas(de[0],['#fff6ea','#8a8a92'],30,6);trem=.4;beep(90,.3)}else if(p.x==='lava'){trem=.8;beep(70,.4);fagulhas(V(0,8,0),['#ff5a14','#ffb01f','#ffe05a'],90,10)}else if(p.x==='pane'){beep(200,.1);setTimeout(()=>beep(900,.1),120);setTimeout(()=>beep(300,.2),240)}else if(p.x==='vento'){beep(260,.2);fagulhas(de[0],'#e4f5ff',24,6)}else beep(500,.2);
      return{passo(u){const k=suave(u);L.forEach(([j],i)=>{salta(j,de[i],ate[i],k,alt);B[j].anim=p.x==='foguete'?'foguete':'voa';if(p.x!=='pane'&&Math.random()<.4)fagulhas(B[j].pos,p.x==='lava'||p.x==='foguete'?'#ff8a1c':'#fff6ea',1,1)});vis.pisca=p.x==='pane'&&u<.75},fim(){vis.pisca=false;L.forEach(([j],i)=>{B[j].pos.copy(ate[i]);B[j].chao=ate[i].y;B[j].anim=null;fagulhas(ate[i],'#fff6ea',10,3)});trem=Math.max(trem,.12);beep(200,.08)}}},
    duelo(p){foco={t:'jog',j:p.j,d:15};mostraNum(null);let par=false;banner('','');eM.innerHTML=`<p>Duelo valendo ${p.q} ${p.q===1?'moeda':'moedas'}</p><div class="du"><div><span></span><i>?</i></div><b>x</b><div><span></span><i>?</i></div></div>`;const[a,b]=eM.querySelectorAll('.du>div');a.firstChild.textContent=nomeJ(p.j);b.firstChild.textContent=nomeJ(p.a);let q=0;return{passo(u,dt){if(u<.55){q+=dt;if(q>.07){q=0;a.lastChild.textContent=1+Math.floor(Math.random()*6);b.lastChild.textContent=1+Math.floor(Math.random()*6);beep(300+Math.random()*250,.03)}}else if(!par){par=true;a.lastChild.textContent=p.x;b.lastChild.textContent=p.y;(p.v===p.j?a:b).classList.add('g');[523,784].forEach((h,i)=>setTimeout(()=>beep(h,.16),i*130));const w=document.createElement('p');w.textContent=nomeJ(p.v)+' venceu!';eM.append(w);fagulhas(B[p.v].pos.clone().setY(B[p.v].pos.y+2),festa,30,5)}B[p.j].anim='festa'},fim(){semBanner();B[p.j].anim=null}}},
    sorte(p){foco={t:'jog',j:p.j,d:11};mostraNum(null);banner('…','Trevo da sorte','#e04fa8',D.trevo);const t=eM.querySelector('b');let q=1,k=0,ok=false;return{passo(u,dt){if(u<.55){q+=dt;if(q>.1){q=0;t.textContent=SORTE[k++%8];beep(400+k*25,.03)}}else if(!ok){ok=true;t.textContent=SORTE[p.x];beep(p.x===2?180:880,.2)}},fim:semBanner}},
    evento(p){mostraNum(null);banner(esc(M.evento)+'!',esc(M.eventoDesc),'#2fae62');foco=p.x==='pirata'?{t:'jog',j:p.j,d:13}:p.x==='doces'?{t:'ponto',p:V(0,5,-17),d:16}:p.x==='vulcao'?{t:'ponto',p:V(0,5,0),d:27}:{t:'mapa'};[330,415,494].forEach((h,i)=>setTimeout(()=>beep(h,.14),i*120));let q=0;return{passo(u,dt){q+=dt;if(p.x==='vulcao'){trem=.3;if(q>.12){q=0;fagulhas(V(0,7.6,0),['#ff5a14','#ffb01f','#ffe05a'],10,7);beep(60+Math.random()*30,.12)}}else if(p.x==='neon'){vis.pisca=Math.sin(u*60)>0}},fim(){vis.pisca=false;semBanner()}}},
    mini(p){vis.vez=-1;foco={t:'mapa'};mostraNum(null);painel();diz('Hora do minigame!');[523,659,784].forEach((h,i)=>setTimeout(()=>beep(h,.12),i*90));return{}},
    premio(p){foco={t:'mapa'};vis.vez=-1;const L=[...p.g].sort((a,b)=>b[1]-a[1]).slice(0,3);banner('Prêmios do minigame',L.map(([j,q])=>`${esc(nomeJ(j))} +${q}`).join(', ')||'Ninguém pontuou desta vez');let ok=false;return{passo(u){if(u>.25&&!ok){ok=true;ganhos(p.g)}},fim(){if(!ok)ganhos(p.g);semBanner()}}},
    bonus(p){foco={t:'jog',j:p.j,d:10};vis.vez=-1;const T=[`${p.q} ${p.q===1?'minigame vencido':'minigames vencidos'}`,`${p.q} ${p.q===1?'casa andada':'casas andadas'}`,`${p.q} ${p.q===1?'azar':'azares'} na partida`][p.x];banner(BONUS[p.x],`${esc(nomeJ(p.j))} ganha um troféu bônus: ${T}`,corJ(p.j),D.trofeu);[659,784,1047].forEach((h,i)=>setTimeout(()=>beep(h,.15),i*130));let ok=false;return{passo(u){B[p.j].anim='festa';if(u>.4&&!ok){ok=true;fagulhas(B[p.j].pos.clone().setY(B[p.j].pos.y+2),festa,44,6)}},fim(){vis.t[p.j]++;painel();B[p.j].anim=null;semBanner()}}},
    fim(p){if(p.j<0)return{};foco={t:'jog',j:p.j,d:8.5};banner(esc(nomeJ(p.j))+' venceu!',`${E.j[p.j].t} ${E.j[p.j].t===1?'troféu':'troféus'} e ${E.j[p.j].m} moedas`,corJ(p.j),D.trofeu);[523,523,784,1047].forEach((h,i)=>setTimeout(()=>beep(h,.22),i*170));let q=1;return{passo(u,dt){B[p.j].anim='festa';q+=dt;if(q>.35){q=0;fagulhas(B[p.j].pos.clone().add(V((Math.random()-.5)*4,3.5,0)),festa,30,5)}}}}};
  function armadilha(c,j){tiraArm(c);const g=new THREE.Group(),cor=hex(j);for(let i=0;i<8;i++){const a=i/8*6.2832,d=f.cone(.13,.42,0xd6d9e4,{metalness:.4},4);d.position.set(Math.cos(a)*.62,.22,Math.sin(a)*.62);d.rotation.set(-Math.sin(a)*.5,0,Math.cos(a)*.5);g.add(d)}const t=f.toro(.62,.07,cor,{},16);t.rotation.x=Math.PI/2;t.position.y=.06;g.add(t);const m=assa(g,THREE);m.traverse(x=>x.castShadow=false);casaPos(c,m.position);cena.add(m);arms.set(c,m)}
  function tiraArm(c){const m=arms.get(c);if(m){cena.remove(m);m.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});arms.delete(c)}}

  // ---- Painel e botões ----
  let ultP='';
  function painel(){if(!E)return;const o=vis.m.map((_,i)=>i).sort((a,b)=>vis.t[b]-vis.t[a]||vis.m[b]-vis.m[a]||a-b);
    const h=o.map(i=>{const p=E.j[i];return`<li style="--c:${corJ(i)}" class="${i===vis.vez?'vez ':''}${p.x?'fora':''}"><span class="n">${esc(nick(p.id))}${p.id===eu?' (você)':''}</span><span class="t">${svg(D.trofeu)}${vis.t[i]}</span><span class="q">${MOE}${vis.m[i]}</span>${p.i.length||p.e||p.g?`<span class="it">${p.i.map(k=>svg(D_ITEM[k])).join('')}${p.e?`<span style="color:#7fd0ff">${svg(D_ITEM[6])}</span>`:''}${p.g?`<span style="color:#9fe0ff">${svg(D_ITEM[7])}</span>`:''}</span>`:''}</li>`}).join('');
    if(h!==ultP){ultP=h;eP.innerHTML=h;eP.classList.toggle('mt',o.length>6)}const t=`Rodada ${vis.r} de ${E.R}${vis.d>1?', em dobro':''}`;if(eR.textContent!==t){eR.textContent=t;eR.classList.toggle('x2',vis.d>1)}}
  const animando=()=>!!(atual||fila.length);
  let ultB='';
  function botoes(){if(!E)return;const livre=!animando()&&!pend,op=livre?opc:null,meus=op&&op.id===eu&&op.id!==null;realce=[];
    if(livre){const v=op.id===null?-1:E.j.findIndex(p=>p.id===op.id);
      if(op.f==='mini')diz('Hora do minigame!');else if(op.f==='fim')diz('Fim de jogo!');else if(meus)diz(op.texto);else diz({vez:'Vez de '+nick(op.id),caminho:nick(op.id)+' está escolhendo o caminho',trofeu:nick(op.id)+' chegou ao troféu!',loja:nick(op.id)+' está na lojinha',numero:nick(op.id)+' está usando o dado de ouro',alvo:nick(op.id)+' está escolhendo um alvo',duelo:nick(op.id)+' vai chamar alguém para um duelo'}[op.f]);
      if(op.f==='vez'&&v>=0){temDado(v,E.usou===2?2:1,E.j[v].g?'g':'n');foco={t:'jog',j:v,d:12}}
      if(op.f==='caminho'){foco={t:'jog',j:v,d:17};op.botoes.forEach((b,i)=>realce.push({c:b.c,cor:CJ[i],acao:b.acao}))}
      if((op.f==='alvo'||op.f==='duelo')&&meus){foco={t:'mapa'};for(const b of op.botoes)if(b.a!==undefined)realce.push({c:E.j[b.a].c,j:b.a,cor:corJ(b.a),acao:b.acao})}}
    const h=meus?op.botoes.map((b,i)=>{const cor=b.c!==undefined?CJ[i]:b.a!==undefined?corJ(b.a):'',t=b.a!==undefined?nick(b.texto):b.texto,pri=['rola','compra'].includes(b.acao)||b.acao.startsWith('num:');return`<button type="button" data-a="${esc(b.acao)}"${cor?` style="--c:${cor}"`:''}${pri?' class="pri"':''}>${b.i!==undefined?svg(D_ITEM[b.i]):''}<span>${esc(t)}${b.dica?`<small>${esc(b.dica)}</small>`:''}</span></button>`}).join(''):'';
    if(h!==ultB){ultB=h;eB.innerHTML=h;eB.classList.toggle('mu',(op?.botoes.length||0)>4)}}
  function escolhe(a){if(pend||animando()||opc?.id!==eu||!opc.botoes.some(b=>b.acao===a))return;beep(600,.05);pend=performance.now();temDado(-1,0);botoes();try{casa.age?.(a)}catch(e){console.error('[tabuleiro]',e)}}
  eB.onclick=e=>{const b=e.target.closest('button');if(b)escolhe(b.dataset.a)};
  const tecla=e=>{if(!raiz.isConnected||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target?.matches?.('input,textarea,select'))return;const L=opc?.botoes||[];if((e.code==='Space'||e.code==='Enter')&&opc?.id===eu&&!animando()&&!pend){if(e.target?.closest?.('button')&&raiz.contains(e.target))return;if(['vez','trofeu'].includes(opc.f)){e.preventDefault();escolhe(L[0].acao)}}else if(/^(Digit|Numpad)[1-9]$/.test(e.code)&&opc?.id===eu){const b=L[+e.code.slice(-1)-1];if(b)escolhe(b.acao)}else if(e.code==='KeyM')$('.m').click()};
  addEventListener('keydown',tecla);
  $('.m').onclick=()=>{mapaOn=!mapaOn;pan.set(0,0,0);zoom=1;$('.m').setAttribute('aria-pressed',mapaOn)};
  $('.t').onclick=()=>{document.fullscreenElement?document.exitFullscreen():(casa.tela?.()||raiz.parentElement).requestFullscreen?.()?.catch?.(()=>{})};
  // Arrastar move a vista; tocar numa casa ou boneco em destaque escolhe
  const dedos=new Map();let andou=0,pinca=0;
  if(cv){cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',()=>{R.shadowMap.needsUpdate=true});
    cv.onpointerdown=e=>{dedos.set(e.pointerId,[e.clientX,e.clientY]);if(dedos.size===1)andou=0;pinca=0;try{cv.setPointerCapture(e.pointerId)}catch{}};
    cv.onpointermove=e=>{const d=dedos.get(e.pointerId);if(!d)return;const dx=e.clientX-d[0],dy=e.clientY-d[1];d[0]=e.clientX;d[1]=e.clientY;andou+=Math.abs(dx)+Math.abs(dy);if(dedos.size===1){if(andou<8)return;const k=camP.distanceTo(camO)*.0016;pan.x=lim(pan.x-dx*k,-26,26);pan.z=lim(pan.z-dy*k*1.3,-22,22)}else{const[a,b]=[...dedos.values()],q=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinca)zoom=lim(zoom*pinca/q,.55,2.2);pinca=q}};
    cv.onpointerup=cv.onpointercancel=e=>{const um=dedos.size===1;dedos.delete(e.pointerId);if(e.type==='pointerup'&&um&&andou<8&&realce.length){const r=cv.getBoundingClientRect();let m=null,md=46;for(const q of realce){const p=(q.j!==undefined?B[q.j].pos.clone():casaPos(q.c));p.y+=.6;p.project(cam);const d=Math.hypot((p.x+1)/2*r.width+r.left-e.clientX,(1-p.y)/2*r.height+r.top-e.clientY);if(d<md){md=d;m=q}}if(m)escolhe(m.acao)}};
    cv.onwheel=e=>{e.preventDefault();zoom=lim(zoom*(e.deltaY>0?1.1:.9),.55,2.2)};cv.oncontextmenu=e=>e.preventDefault()}

  // ---- Estado ----
  const visao=e=>({m:e.j.map(p=>p.m),t:e.j.map(p=>p.t),c:e.j.map(p=>p.c),g:e.j.map(p=>p.g),r:e.r,d:TAB.dobro(e)?2:1,vez:e.f==='mini'||e.f==='fim'?-1:e.o[e.v],tr:e.tr,dado:-1,gira:true,trLivre:false,pisca:false});
  function encaixa(){ // vai direto ao estado, sem animação
    const d=vis?.d;vis=visao(E);if(d!==vis.d)pintaAtlas(vis.d);assenta();semBanner();temDado(-1,0);bolha.visible=false;pan.set(0,0,0);zoom=1;trofeu.scale.setScalar(1.25);const T=new Set(E.ar.map(a=>a[0]));for(const c of[...arms.keys()])if(!T.has(c))tiraArm(c);for(const[c,j]of E.ar)if(!arms.has(c))armadilha(c,j);
    mostraNum(E.p>0&&E.f!=='mini'&&E.f!=='fim'?E.p:null);foco=vis.vez>=0?{t:'jog',j:vis.vez,d:12}:E.f==='fim'?{t:'jog',j:E.j.findIndex(p=>p.id===TAB.pontos(E)[0]?.[0]),d:9}:{t:'mapa'};opc=TAB.opcoes(E);painel();botoes()}
  function bonecos(){while(B.length>E.j.length)tiraBoneco(B.pop());E.j.forEach((p,j)=>{let t=null;try{t=casa.rosto?.(p.id)||null}catch{}const b=B[j];if(!b||b.t!==t||b.nick!==nick(p.id)||b.id!==p.id){const n=novoBoneco(j);n.id=p.id;if(b){n.pos.copy(b.pos);n.chao=b.chao;n.ry=b.ry;tiraBoneco(b)}else if(vis?.c[j]!==undefined){lugar(j,n.pos);n.chao=n.pos.y}B[j]=n}})}
  const zera=()=>{atual=null;fila=[]};
  function mostra(e,meuId){if(fechado||!e?.j)return;eu=meuId;const novo=!M||M.id!==e.m||!cena;const seg=E&&!novo&&e.n===ultN+1&&vis;
    if(!novo&&E&&e.n===ultN&&e.j.length===E.j.length){if(!animando()){E=e;opc=TAB.opcoes(e);bonecos();painel();botoes()}return}
    if(novo){zera();numeros.clear();vis=null;novaCena(e.m)}
    const mudou=e.n!==ultN;ultN=e.n;if(mudou)pend=0;
    if(seg){const ex=fila.filter(x=>x.fim).length+(atual?1:0);if(ex>3){zera();E=e;bonecos();encaixa();return}
      fila.push({ini:e});for(const p of e.passos)fila.push({p,e});fila.push({fim:e});opc=null;botoes();return}
    zera();E=e;vis=null;const k=e.passos[0]?.k;
    if(k==='premio'||k==='inicio'){vis=visao(e);vis.vez=-1;if(k==='premio'&&e.f!=='fim'){vis.r=e.r-1;vis.d=TAB.dobro({...e,r:e.r-1})?2:1}for(const p of e.passos){for(const[j,q]of p.g||[])vis.m[j]-=q;if(p.k==='bonus')vis.t[p.j]--}pintaAtlas(vis.d);bonecos();assenta();for(const[c,j]of e.ar)armadilha(c,j);painel();foco={t:'mapa'};for(const p of e.passos)fila.push({p,e});fila.push({fim:e});opc=null;botoes()}
    else{bonecos();encaixa()}}
  // Um lance começa: acerta quem está no jogo (alguém pode ter entrado agora)
  function prepara(e){E=e;while(vis.m.length<e.j.length){const p=e.j[vis.m.length];vis.m.push(p.m);vis.t.push(p.t);vis.c.push(p.c);vis.g.push(p.g)}bonecos()}
  function avanca(ms){let resto=ms;for(let i=0;i<200&&resto>0;i++){
      if(!atual){if(!fila.length)break;const q=fila.shift();if(q.ini){prepara(q.ini);continue}if(q.fim){E=q.fim;const ff=foco;bonecos();encaixa();if(vis.vez<0&&E.f==='fim')foco=ff;continue}let a={};try{a=PASSOS[q.p.k]?.(q.p)||{}}catch(x){console.error('[tabuleiro]',q.p,x)}atual={a,d:Math.max(1,durDe(q.p)),t:0}}
      const s=Math.min(resto,atual.d-atual.t);atual.t+=s;resto-=s;const fimP=atual.t>=atual.d-1e-6;try{atual.a.passo?.(Math.min(1,atual.t/atual.d),s/1000);if(fimP)atual.a.fim?.()}catch(x){console.error('[tabuleiro]',x)}if(fimP){atual=null;if(!fila.length)botoes()}else break}
    if(pend&&performance.now()-pend>4000){pend=0;botoes()}}
  const Q=new THREE.Matrix4(),pz=V(),q0=new THREE.Quaternion(),es=V(),eu3=new THREE.Euler();
  function pinta(dt){if(!cena)return;tempo+=dt;const t=tempo;for(const v of vivos)v(t);
    B.forEach((b,j)=>{const x=E.j[j]?.x;b.g.visible=b.n.visible=!x&&!(vis.pisca&&Math.sin(t*50)>0);if(!b.anim){lugar(j,tmp);b.pos.lerp(tmp,1-Math.exp(-9*dt));b.chao=b.pos.y;b.ry=gira(b.ry,Math.PI,dt*7)}
      const p=b.g.p,vz=j===vis.vez&&!atual;b.g.position.copy(b.pos);b.g.rotation.set(0,b.ry,0);let br=0,pe=0,z=0;if(b.anim==='salta'){br=-2.4;pe=.6}else if(b.anim==='voa'||b.anim==='foguete'){z=1.5;b.g.rotation.x=b.anim==='voa'?t*9:-.9;pe=.3}else if(b.anim==='festa'){br=-2.7+Math.sin(t*16)*.4;b.g.position.y+=Math.abs(Math.sin(t*8))*.45}else if(b.anim==='tonto'){b.g.rotation.z=Math.sin(t*30)*.25;br=-1.6}else if(b.anim==='dado')br=b.pos.y>b.chao+.05?-3:-1;else{br=vz?-.3+Math.sin(t*4)*.3:Math.sin(t*2+b.fase)*.12;b.g.position.y+=vz?Math.abs(Math.sin(t*4))*.12:0}
      p.be.rotation.set(br,0,-z);p.bd.rotation.set(b.anim==='festa'?-2.7-Math.sin(t*16)*.4:br,0,z);p.pe.rotation.x=pe;p.pd.rotation.x=-pe;p.corpo.scale.y=1+Math.sin(t*3+b.fase)*.025;
      b.n.position.set(b.pos.x,b.pos.y+2.15+(vis.dado===j?-.02:0),b.pos.z);const L=cam.position.distanceTo(b.pos)*.0021;if(b.n.material.map){const im=b.n.material.map.image,h=lim(L*22,.42,1.5)*(j===vis.vez?1:raiz.clientWidth<640?.6:.68);b.n.renderOrder=j===vis.vez?6:5;b.n.scale.set(h*im.width/im.height,h,1)}
      Q.makeTranslation(b.pos.x,(b.anim==='salta'||b.anim==='voa'?b.chao:casaPos(vis.c[j],pz).y)+.02,b.pos.z);if(x)Q.makeScale(0,0,0);sombras.setMatrixAt(j,Q)});sombras.count=B.length;sombras.instanceMatrix.needsUpdate=true;
    let n=0;B.forEach((b,j)=>{if(vis.g[j]&&!E.j[j].x)gelos.setMatrixAt(n++,Q.makeTranslation(b.pos.x,b.pos.y+.36,b.pos.z))});gelos.count=n;gelos.instanceMatrix.needsUpdate=true;
    if(!vis.trLivre&&vis.tr>=0){casaPos(vis.tr,trofeu.position);trofeu.position.y+=.35+Math.sin(t*2.2)*.15;trofeu.scale.setScalar(1.25);if(B.some((b,j)=>vis.c[j]===vis.tr))trofeu.position.y+=2.5}trofeu.rotation.y=t*1.6;feixe.visible=!vis.trLivre&&vis.tr>=0;if(feixe.visible){casaPos(vis.tr,feixe.position);feixe.position.y+=7;feixe.material.opacity=.17+Math.sin(t*3)*.05}
    if(vis.dado>=0&&B[vis.dado]){const p=B[vis.dado],dois=dados[1].visible;dados.forEach((d,i)=>{if(!d.visible)return;d.position.set(p.pos.x+(dois?(i?.8:-.8):0),p.chao+3.25+(vis.gira?Math.sin(t*3+i)*.08:0),p.pos.z);if(vis.gira){const v=atual?17:3.2;eu3.set(dt*v,dt*v*.8,dt*v*.35);d.quaternion.multiply(qg.setFromEuler(eu3))}})}
    if(numero){const j=vis.vez>=0?vis.vez:-1,b=B[j];numero.visible=!!b&&!(vis.dado>=0);if(b)numero.position.set(b.pos.x,b.chao+3.5,b.pos.z)}
    n=0;for(const q of realce){const p=q.j!==undefined?pz.copy(B[q.j].pos):casaPos(q.c,pz),s=1+Math.sin(t*6)*.1;aneis.setMatrixAt(n,Q.compose(es.set(p.x,p.y+.06,p.z),q0,tmp.set(s,1,s)));aneis.setColorAt(n,cor0.set(q.cor));setas.setMatrixAt(n,Q.compose(es.set(p.x,p.y+(q.j!==undefined?3.1:1.6)+Math.sin(t*6)*.2,p.z),q0,tmp.set(1,1,1)));setas.setColorAt(n,cor0);n++}aneis.count=setas.count=n;if(n){aneis.instanceMatrix.needsUpdate=setas.instanceMatrix.needsUpdate=true;aneis.instanceColor.needsUpdate=setas.instanceColor.needsUpdate=true}
    let vivas=false;part.p.forEach((q,i)=>{if(q.v<=0)return;vivas=true;q.v-=dt;q.q.y-=q.g*dt;q.p.addScaledVector(q.q,dt);const s=q.v>0?Math.min(1,q.v*2.5):0;part.m.setMatrixAt(i,Q.makeScale(s,s,s).setPosition(q.p))});if(vivas)part.m.instanceMatrix.needsUpdate=true;
    flut=flut.filter(q=>{q.v-=dt;q.m.position.y+=dt*1.5;q.m.material.opacity=lim(q.v*2,0,1);if(q.v>0)return true;cena.remove(q.m);q.m.material.map.dispose();q.m.material.dispose();return false});
    camera(dt);if(!R)return;const w=raiz.clientWidth,h=raiz.clientHeight;if(!w||!h)return;if(w+'x'+h!==larg){larg=w+'x'+h;R.setSize(w,h,false)}R.render(cena,cam)}
  // Laço próprio; com a aba escondida o relógio de apoio termina as animações
  let ult=performance.now(),rq=0,ultQ=ult;
  const quadro=()=>{if(fechado)return;rq=requestAnimationFrame(quadro);const n=performance.now(),dt=n-ult;ult=ultQ=n;cego=false;try{avanca(dt);pinta(Math.min(.1,dt/1000))}catch(e){if(!quadro.e){quadro.e=1;console.error('[tabuleiro]',e)}}
    // Máquina lenta: baixa a resolução uma vez
    quadros++;if(dt>30)caro++;if(quadros>=90){if(caro>55&&R&&R.getPixelRatio()>1){R.setPixelRatio(1);larg=''}else if(caro>75&&R&&R.getPixelRatio()===1){R.setPixelRatio(.75);larg=''}quadros=caro=0}};
  const rel=setInterval(()=>{const n=performance.now();if(n-ultQ>250){cego=true;avanca(n-ult);ult=n}},100);
  rq=requestAnimationFrame(quadro);
  return{mostra,animando,el:raiz,
    fecha(){if(fechado)return;fechado=true;cancelAnimationFrame(rq);clearInterval(rel);removeEventListener('keydown',tecla);zera();try{for(const b of B)b.t?.dispose?.();limpa()}catch(e){console.error(e)}if(R){R.dispose();R.forceContextLoss()}raiz.remove()},
    // Só para teste: avança e desenha na hora, mesmo com a aba escondida
    _passa(ms=0,passo=33){cego=false;for(let i=0;i<ms;i+=passo){avanca(passo);pinta(passo/1000)}ult=performance.now();pinta(.001);return R?{...R.info.render,geo:R.info.memory.geometries,tex:R.info.memory.textures}:null},_escolhe:escolhe,_foto(q=.8){pinta(.001);return cv.toDataURL('image/jpeg',q)}}};
