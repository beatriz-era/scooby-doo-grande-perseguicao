"use strict";
// ============ LÓGICA DO JOGO: estados, movimento, colisão, pontuação, entrada ============
// cv = o <canvas> do HTML; g = a "caneta" que desenha nele.
const cv=document.getElementById('c'),g=cv.getContext('2d');g.imageSmoothingEnabled=false;
// ---- Imagens (images/<nome>_00.png) ----
// Carrega todas as imagens: IM.run[0], IM.run[1]... 'loaded' conta quantas já chegaram (para mostrar CARREGANDO...).
const IM={};let loaded=0,total=0;
for(const k in IMG_COUNT){IM[k]=[];for(let i=0;i<IMG_COUNT[k];i++){total++;const im=new Image();im.onload=im.onerror=()=>loaded++;
 im.src='images/'+k+'_'+String(i).padStart(2,'0')+'.png';IM[k].push(im)}}
// Prepara os áudios.
Aud.init();
// ---- Estados: menu, levels, chars, rank, volume (telas) | play, pause, hit, reunion, clear, over, win (jogo) ----
// TELAS = estados que mostram menus com botões.
const TELAS=['menu','levels','chars','rank','volume','pause','over','clear','win'];
// S = estado atual; L = fase atual (0, 1, 2); lv = dados da fase; t e ui = relógios de animação; fade = escurecimento da transição.
let S='menu',L=0,lv=LEVELS[0],t=0,ui=0,fade=1;                 // t = relógio das animações, ui = relógio dos textos piscando
// Pontuação: score = total da aventura; scoreIni = total ao começar a fase (volta a ele ao tentar de novo); registrada = evita salvar duas vezes no ranking.
let score=0,scoreIni=0,runCookies=0,runCookiesIni=0,registrada=true,ultimoId=0;   // pontuação da aventura
// Fase atual: biscoitos pegos, biscoitos que apareceram, distância percorrida, velocidade e tempo.
let cookies=0,cTotal=0,dist=0,speed=0,levelT=0,resultado=null;                    // dados da fase atual
// Scooby (sy = altura, vy = velocidade vertical, air = no ar), obstáculos (obs), biscoitos (cks), vilão (vx) e cenário (bgx).
let sy=0,vy=0,air=false,airT=0,obs=[],cks=[],nextO=0,vx=-40,vtx=40,fx=0,stage='run',bgx=0,hitT=0,reT=0;
// hold = segurando o pulo; down = segurando "descer"; sel = botão selecionado; btns = botões da tela.
let hold=false,down=false,sel=0,btns=[];
// gy: altura do chão na tela, conforme o cenário da fase.
function gy(){return Math.round(H*lv.gf)}                                          // altura do chão
// vwid: largura típica do vilão (para posicioná-lo atrás do Scooby).
function vwid(){const a=IM[lv.v],ws=lv.vf.map(i=>a[i].width||40).sort((x,y)=>x-y);return ws[ws.length>>1]*lv.vs}
// go: troca de tela e ativa a transição escura.
function go(s){S=s;sel=0;fade=1}
// ---- Começar / reiniciar ----
// startLevel: zera tudo e começa a fase l (0, 1 ou 2).
function startLevel(l){
 L=l;lv=LEVELS[l];S='play';stage='run';dist=0;speed=lv.sp;sy=gy();vy=0;air=false;obs=[];cks=[];nextO=500;fx=0;bgx=0;
 cookies=0;cTotal=0;levelT=0;hitT=0;reT=0;hold=false;down=false;vtx=SX-34-vwid()/2;vx=vtx-90;fade=1;Aud.musica(lv.music)}
// startRun: começa uma aventura nova, com a pontuação zerada.
function startRun(l){score=0;scoreIni=0;runCookies=0;runCookiesIni=0;registrada=false;startLevel(l)}   // aventura nova
// restartLevel: "Tentar novamente" volta a fase ao início, com a pontuação de quando ela começou.
function restartLevel(){score=scoreIni;runCookies=runCookiesIni;startLevel(L)}                         // "tentar novamente": fase desde o início
// nextLevel: vai para a próxima fase; depois da 3ª mostra a tela final.
function nextLevel(){if(L<2){scoreIni=score;runCookiesIni=runCookies;startLevel(L+1)}else{registraPontos();go('win')}}
// toMenu: volta ao menu (e registra a pontuação no ranking, se houver).
function toMenu(){registraPontos();air=false;speed=6;down=hold=false;go('menu');Aud.musica('menu')}
// pause e resume: pausam e continuam o jogo.
function pause(){if(S=='play'){S='pause';sel=0}}
function resume(){if(S=='pause')S='play'}
// Ranking: registra no máximo UMA vez por aventura (flag "registrada")
function registraPontos(){
 if(registrada||score<=0)return;registrada=true;
 let nome=prompt('Seu apelido para o RANKING (até 12 letras):',Store.get('scooby_nome',''));
 nome=(nome||'').trim().slice(0,12)||'JOGADOR';Store.set('scooby_nome',nome);ultimoId=Rank.add(nome,score,runCookies)}
// ---- Fase ----
// spawn: cria um obstáculo e os biscoitos, e sorteia a distância até o próximo obstáculo.
function spawn(){
 const x=W+60;obs.push({x,w:lv.ow,h:lv.oh,f:0});
 const gap=speed*(lv.gapMin+Math.random()*(lv.gapMax-lv.gapMin));nextO=dist+gap;
 // biscoitos como no jogo original: um arco de 5 sobre o obstáculo + uma fileira de 3 no meio do espaço até o próximo
 for(let i=0;i<5;i++)cks.push({x:x+(i-2)*44,y:gy()-42-Math.sin(Math.PI*i/4)*92});
 for(let i=0;i<3;i++)cks.push({x:x+gap/2+(i-1)*44,y:gy()-42});
 cTotal+=8}
function colidiu(){   // regra definitiva: bateu = vermelho, congela, GAME OVER (sem vidas, sem segunda chance)
 S='hit';hitT=0;down=hold=false;Aud.fx('impact')}
// terminouFase: calcula as estrelas, soma os pontos, salva o recorde e inicia o reencontro com os amigos.
function terminouFase(){
 const r=cTotal?cookies/cTotal:0,estrelas=cookies==0?0:r>=ESTRELAS.tres?3:r>=ESTRELAS.duas?2:1,pts=PONTOS.fase+cookies*PONTOS.biscoito;score+=PONTOS.fase;   // os biscoitos já foram somados ao pegar
 
 const novo=salvaRecorde(L,levelT,estrelas);resultado={tempo:levelT,estrelas,pts,novo,cookies,cTotal};
 S='reunion';reT=0;speed=0;Aud.fx('victory')}
// update: roda a cada quadro (~60 vezes por segundo). d = tempo passado, para a velocidade ser igual em qualquer computador.
function update(d){
 ui+=d;if(fade>0)fade=Math.max(0,fade-.05*d);
 // Estado 'hit': tudo parado por um instante (Scooby vermelho) e depois vem o GAME OVER.
 if(S=='hit'){hitT+=d;if(hitT>28){S='over';sel=0;Aud.parar();Aud.fx('game_over')}return}     // tudo parado
 // Estado 'reunion': reencontro com os amigos; depois mostra o resultado.
 if(S=='reunion'){reT+=d;t+=d;if(reT>120){S='clear';sel=0}return}
 // Fora do jogo (nos menus) só o cenário anda.
 if(S!='play'){if(S!='pause'&&S!='over'&&S!='clear'){t+=d;bgx+=d*1.2}return}
 t+=d;levelT+=d/60;
 let dx=0;
 // Corrida: a velocidade sobe um pouco ao longo da fase. No fim (stage 'end') os amigos entram na tela.
 if(stage=='run'){const p=dist/lv.len;speed=lv.sp*(1+.15*p);dx=speed*d;dist+=dx;                 // dificuldade sobe aos poucos
  if(dist>=nextO&&dist<lv.len-1200)spawn();if(dist>=lv.len){stage='end';fx=W+120}}
 else{const r=fx-640,v=Math.min(lv.sp,r*.05+.25);speed=v;dx=Math.min(v*d,Math.max(0,r));if(r<=.5&&!air)terminouFase()}
 bgx+=dx;fx-=dx;
 // Pulo e gravidade: segurar o pulo sobe mais; segurar "descer" cai mais rápido.
 if(air){airT+=d;let gr=GRAVIDADE;if(down)gr*=3.2;else if(hold&&vy<0)gr*=.62;vy+=gr*d;if(vy>20)vy=20;sy+=vy*d;if(sy>=gy()){sy=gy();vy=0;air=false}}
 // Tudo se move para a esquerda na velocidade do cenário; o que saiu da tela é removido.
 for(const o of obs){o.x-=dx;o.f+=dx*.05}for(const c of cks)c.x-=dx;
 obs=obs.filter(o=>o.x>-100);cks=cks.filter(c=>c.x>-40);
 // sb = caixa do Scooby, usada para detectar colisão.
 const sb={x:SX-34,y:sy-48,w:68,h:46};
 // Colisão com obstáculo: encerra a tentativa na hora.
 for(const o of obs){const oy=gy()-o.h;if(sb.x<o.x+o.w/2-6&&sb.x+sb.w>o.x-o.w/2+6&&sb.y<oy+o.h-6&&sb.y+sb.h>oy+4){colidiu();return}}
 // Pegar biscoito: ele some, e o contador e os pontos sobem.
 for(let i=cks.length-1;i>=0;i--){const c=cks[i];if(Math.abs(c.x-SX)<44&&Math.abs(c.y-(sy-30))<44){cks.splice(i,1);cookies++;runCookies++;score+=PONTOS.biscoito;Aud.fx('cookie')}}   // biscoito some e o contador sobe
 vx+=(vtx-vx)*.06*d}
// ---- Botões de cada tela ----
// buttons: devolve a lista de botões da tela atual (t = texto, a = ação, x/y = posição, w/h = tamanho).
function buttons(){
 const col=(a,x,y,w,h,gap)=>a.map((b,i)=>({...b,x,y:y+i*gap,w,h}));
 switch(S){
 case 'menu':return col([{t:'JOGAR',a:()=>startRun(0)},{t:'FASES',a:()=>go('levels')},{t:'PERSONAGENS',a:()=>go('chars')},{t:'RANKING',a:()=>go('rank')},{t:'VOLUME',a:()=>go('volume')}],250,146,300,38,46);
 case 'levels':return[...LEVELS.map((l,i)=>({t:'',a:()=>startRun(i),draw:desenhaFase,i,x:80,y:92+i*84,w:640,h:74})),{t:'VOLTAR',a:toMenu,x:300,y:352,w:200,h:40}];
 case 'chars':case 'rank':return[{t:'VOLTAR AO MENU',a:()=>go('menu'),x:260,y:392,w:280,h:40}];
 case 'volume':return[{t:'-',a:()=>Aud.setVol(Aud.vol-.1),x:180,y:176,w:44,h:40},{t:'+',a:()=>Aud.setVol(Aud.vol+.1),x:576,y:176,w:44,h:40},
  {t:Aud.muted?'ATIVAR SOM':'SILENCIAR TUDO',a:()=>Aud.toggleMudo(),x:250,y:250,w:300,h:40},{t:'VOLTAR',a:()=>go('menu'),x:250,y:306,w:300,h:40}];
 case 'pause':return col([{t:'CONTINUAR A FASE',a:resume},{t:'VOLTAR AO MENU',a:toMenu}],230,215,340,44,56);
 case 'over':return col([{t:'TENTAR NOVAMENTE',a:restartLevel},{t:'VOLTAR AO MENU',a:toMenu}],230,250,340,44,56);
 case 'clear':return col([{t:L<2?'PRÓXIMA FASE':'VER O FINAL',a:nextLevel},{t:'VOLTAR AO MENU',a:toMenu}],250,300,300,40,50);
 case 'win':return[{t:'VER RANKING',a:()=>go('rank'),x:120,y:384,w:260,h:40},{t:'VOLTAR AO MENU',a:toMenu,x:420,y:384,w:260,h:40}]}
 return[]}
// clique: toca o som e executa a ação do botão.
function clique(i){if(!btns[i])return;Aud.fx('click');btns[i].a()}
// ---- Entrada (teclado e mouse/toque) ----
// NAV = setas para cima e para baixo nos menus; VOLTA = o que a tecla Esc faz em cada tela.
const NAV={ArrowUp:-1,KeyW:-1,ArrowDown:1,KeyS:1},VOLTA={levels:toMenu,chars:()=>go('menu'),rank:()=>go('menu'),volume:()=>go('menu'),pause:resume};
// menuNav: move a seleção entre os botões.
function menuNav(d){const n=btns.length;if(n)sel=(sel+d+n)%n}
// pressJump: faz o Scooby pular (só se estiver no chão).
function pressJump(){if(S=='play'&&stage=='run'&&!air){vy=FORCA_PULO;air=true;airT=0}hold=true}
// Teclado: nos menus navega e confirma; no jogo controla o Scooby.
addEventListener('keydown',e=>{
 Aud.desbloqueia();const c=e.code;
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyS','Enter','KeyQ','KeyR','Escape'].includes(c))e.preventDefault();
 if(TELAS.includes(S)){
  if(e.repeat&&c!='ArrowLeft'&&c!='ArrowRight')return;
  if(NAV[c])menuNav(NAV[c]);
  else if(S=='volume'&&(c=='ArrowLeft'||c=='ArrowRight'))Aud.setVol(Aud.vol+(c=='ArrowRight'?.05:-.05));
  else if(c=='Enter'||c=='Space')clique(sel);
  else if((c=='Escape'||c=='Backspace')&&VOLTA[S])VOLTA[S]();
  else if(c=='KeyQ'&&S=='pause')resume();
  return}
 if(e.repeat)return;
 if(c=='KeyQ'){pause();return}
 if(c=='KeyR'&&(S=='play'||S=='hit')){restartLevel();return}
 if(c=='ArrowDown'||c=='KeyS')down=true;else if(c=='ArrowUp'||c=='KeyW'||c=='Space'||c=='Enter')pressJump()});
// Soltar a tecla: para de descer e de segurar o pulo.
addEventListener('keyup',e=>{const c=e.code;if(c=='ArrowDown'||c=='KeyS')down=false;if(c=='ArrowUp'||c=='KeyW'||c=='Space')hold=false});
// Se a janela perder o foco, o jogo pausa.
addEventListener('blur',()=>{down=hold=false;pause()});
// pos: converte a posição do mouse/toque para as coordenadas do jogo (800x450).
function pos(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
// dentro: o ponto está dentro do retângulo?
function dentro(p,b){return p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h}
// SLIDER = área do controle deslizante de volume.
const SLIDER={x:240,y:182,w:320,h:28};let arrastando=false;
function slider(p){Aud.setVol((p.x-SLIDER.x)/SLIDER.w)}
// Mouse e toque: mover seleciona o botão e clicar executa. Durante o jogo, tocar na tela faz pular.
cv.addEventListener('pointermove',e=>{if(!TELAS.includes(S))return;const p=pos(e);if(arrastando)slider(p);btns.forEach((b,i)=>{if(dentro(p,b))sel=i})});
cv.addEventListener('pointerdown',e=>{e.preventDefault();Aud.desbloqueia();const p=pos(e);
 if(TELAS.includes(S)){if(S=='volume'&&dentro(p,{x:SLIDER.x-8,y:SLIDER.y-8,w:SLIDER.w+16,h:SLIDER.h+16})){arrastando=true;slider(p);return}
  for(let i=0;i<btns.length;i++)if(dentro(p,btns[i])){sel=i;clique(i);break}return}
 if(S=='play'&&dentro(p,{x:W-48,y:46,w:40,h:32})){pause();return}
 pressJump()});
addEventListener('pointerup',()=>{hold=false;arrastando=false});
