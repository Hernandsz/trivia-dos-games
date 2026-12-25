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
    trilhas:[{nome:'Caverna do morro',reto:'Praia',de:[1,10],para:[0,-10],pts:[[1,.7,4],[0,1.2,-1],[-.5,.6,-6]],tipos:'vsvbva'},{nome:'Navio pirata',reto:'Trilha da mata',de:[14,7.5],para:[10,-7.5],pts:[[20,.5,8.5],[24.5,1,2],[20.5,.5,-7]],tipos:'abaslbaasa'}]}),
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

//==TELA==
