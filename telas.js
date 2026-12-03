"use strict";
// ============ DESENHO: sprites, cenário, HUD e todas as telas ============
const RED=new Map();   // cópias avermelhadas dos frames do Scooby (feitas só uma vez)
// copiaVermelha: cria uma cópia do sprite com tom vermelho (efeito ao bater), mantendo os pixels.
function copiaVermelha(img){let c=RED.get(img);if(!c){c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d');
 x.drawImage(img,0,0);x.globalCompositeOperation='source-atop';x.fillStyle='rgba(255,40,40,.6)';x.fillRect(0,0,c.width,c.height);RED.set(img,c)}return c}
// desenha um sprite com a base centralizada em (x,y); sem suavização = pixel art nítida
function sp(img,x,y,s,flip,alpha){
 if(!img||img.complete===false||!img.width)return;const w=img.width*s,h=img.height*s;
 g.save();if(alpha!=null)g.globalAlpha=alpha;g.translate(Math.round(x),Math.round(y));if(flip)g.scale(-1,1);g.drawImage(img,Math.round(-w/2),Math.round(-h),Math.round(w),Math.round(h));g.restore()}
// cenário contínuo: imagem + espelho numa faixa só (sem emendas)
const STRIPS={};
function strip(k){if(STRIPS[k])return STRIPS[k];const im=IM[k][0];if(!im.width)return null;
 const tw=Math.round(im.width*H/im.height),c=document.createElement('canvas');c.width=tw*2;c.height=H;const x=c.getContext('2d');x.imageSmoothingEnabled=false;
 x.drawImage(im,0,0,tw,H);x.save();x.translate(tw*2,0);x.scale(-1,1);x.drawImage(im,0,0,tw,H);x.restore();return STRIPS[k]=c}
// drawBG: desenha o cenário rolando; bgx é o quanto ele já andou.
function drawBG(l){g.fillStyle=l.sky;g.fillRect(0,0,W,H);const s=strip(l.bg);if(!s)return;
 const off=Math.floor(bgx)%s.width;g.drawImage(s,-off,0);if(off>s.width-W)g.drawImage(s,s.width-off,0)}
// T: escreve texto com sombra preta (texto, x, y, tamanho, cor, alinhamento).
function T(s,x,y,sz,col,al){g.font=sz+'px '+FONT;g.textAlign=al||'left';g.fillStyle='#000';g.fillText(s,x+2,y+2);g.fillStyle=col||'#fff7e0';g.fillText(s,x,y)}
// panel: caixa escura com borda laranja. shade: escurece a tela toda. estrelas: monta ★★☆.
function panel(x,y,w,h){g.fillStyle='rgba(10,6,24,.86)';g.fillRect(x,y,w,h);g.strokeStyle='#f2a93b';g.lineWidth=3;g.strokeRect(x,y,w,h)}
function estrelas(n){return '★'.repeat(n)+'☆'.repeat(3-n)}
function shade(a){g.fillStyle='rgba(10,6,24,'+a+')';g.fillRect(0,0,W,H)}
// scooby: escolhe o quadro certo (pulo, andar ou correr) e desenha; 'vermelho' usa a cópia avermelhada.
function scooby(x,y,mode,vermelho){
 let a,i;
 if(air){a=IM.jump;const p=Math.min(.999,airT/42);i=Math.max(1,Math.min(a.length-2,Math.floor(p*(a.length-2))+1))}
 else if(mode=='walk'){a=IM.walk;i=Math.floor(t*.18)%a.length}
 else{a=IM.run;i=Math.floor(t*.35*((speed||lv.sp)/6)+.5)%a.length}
 const sq=(down&&!air&&S=='play')?.82:1;
 let img=a[i];if(vermelho&&img.width)img=copiaVermelha(img);
 if(sq!=1){g.save();g.translate(x,y);g.scale(1,sq);sp(img,0,0,2.7);g.restore()}else sp(img,x,y,2.7)}
// ---- botões ----
// drawButtons: desenha todos os botões da tela; o selecionado fica laranja.
function drawButtons(){
 btns=buttons();if(sel>=btns.length)sel=0;
 btns.forEach((b,i)=>{const f=i==sel;
  if(b.draw){b.draw(b,f);return}
  g.fillStyle=f?'#f2a93b':'rgba(10,6,24,.9)';g.fillRect(b.x,b.y,b.w,b.h);g.strokeStyle=f?'#fff7e0':'#f2a93b';g.lineWidth=3;g.strokeRect(b.x,b.y,b.w,b.h);
  g.font='12px '+FONT;g.textAlign='center';g.fillStyle=f?'#14101f':'#fff7e0';g.fillText(b.t,b.x+b.w/2,b.y+b.h/2+5)})}
// desenhaFase: desenha uma linha da tela FASES (vilão, dificuldade, estrelas e recorde).
function desenhaFase(b,f){
 const l=LEVELS[b.i],r=Records[b.i];
 g.fillStyle=f?'rgba(60,40,10,.95)':'rgba(10,6,24,.9)';g.fillRect(b.x,b.y,b.w,b.h);g.strokeStyle=f?'#fff7e0':l.cor;g.lineWidth=3;g.strokeRect(b.x,b.y,b.w,b.h);
 const im=IM[l.v][l.vf[0]];sp(im,b.x+60,b.y+b.h-8,Math.min(1.3,56/(im.height||56)));
 T('FASE '+(b.i+1)+' - '+l.n.toUpperCase(),b.x+120,b.y+28,13);T('Vilão: '+l.vilao,b.x+120,b.y+50,9,'#fff');T('Dificuldade: '+l.dif,b.x+120,b.y+66,9,l.cor);
 T(r?estrelas(r.estrelas):'☆☆☆',b.x+b.w-14,b.y+30,18,'#f2c94c','right');T(r?'Recorde '+r.tempo.toFixed(1)+'s':'Sem recorde',b.x+b.w-14,b.y+56,8,'#fff','right')}
// ---- jogo ----
// drawGame: desenha a fase em camadas: cenário > biscoitos > obstáculos > amigos > vilão > Scooby > HUD.
function drawGame(){
 drawBG(lv);const base=gy();
 for(const c of cks){const b=Math.sin(t*.1+c.x*.02)*3;sp(IM.cookie[0],c.x,c.y+b+10,.75)}   // Scooby Snack (images/cookie_00.png)
 for(const o of obs){const a=IM[lv.o],f=Math.floor(o.f)%a.length;
  if(lv.o=='ext')sp(a[f],o.x,base-26+a[f].height*lv.os/2,lv.os);else sp(a[f],o.x,base+4,lv.os)}
 if(stage!='run')lv.fr.forEach((n,i)=>sp(IM[n][0],fx+i*70,base+6,1.05,true));
 const vf=lv.vf,vi=vf[Math.floor(t*.22*lv.sp/6)%vf.length],fl=lv.v=='ghost'?Math.sin(t*.08)*10:0;
 sp(IM[lv.v][vi],vx,base+8+lv.vy+fl,lv.vs,false,lv.v=='ghost'?.88:1);
 scooby(SX,sy+4,(stage=='end'&&speed<3)?'walk':'run',S=='hit'||S=='over');
 // HUD
 g.fillStyle='rgba(10,6,24,.6)';g.fillRect(0,0,W,40);
 sp(IM.cookie[0],34,36,.7);T('x'+cookies,56,27,14);T('PONTOS '+String(score).padStart(5,'0'),W/2,27,14,'#fff7e0','center');
 T(levelT.toFixed(1)+'s',W-16,27,12,'#fff7e0','right');
 const p=Math.min(1,dist/lv.len);g.fillStyle='#3b2f5c';g.fillRect(150,44,500,6);g.fillStyle='#f2a93b';g.fillRect(150,44,500*p,6);
 T('FASE '+(L+1)+': '+lv.n.toUpperCase(),W/2,68,10,'#fff7e0','center');
 if(S=='play'){g.fillStyle='rgba(10,6,24,.7)';g.fillRect(W-48,46,40,32);g.fillStyle='#fff7e0';g.fillRect(W-36,53,6,18);g.fillRect(W-24,53,6,18)}
 if(S=='play'&&dist<420&&Math.floor(ui/15)%2==0)T('PEGUE OS SCOOBY SNACKS!',W/2,H-34,11,'#f2c94c','center');
 T('↑/W/ESPAÇO: PULAR   ↓/S: DESCER   Q: PAUSA   R: RECOMEÇAR',W/2,H-8,8,'#fff7e0','center')}
// fundoMenu: cenário escurecido que fica atrás dos menus.
function fundoMenu(){lv=LEVELS[0];drawBG(lv);shade(.55);air=false}
// draw: desenha a tela certa conforme o estado S (menu, fases, personagens, ranking, volume, final ou jogo).
function draw(){
 if(loaded<total){g.fillStyle='#14101f';g.fillRect(0,0,W,H);T('CARREGANDO...',W/2,H/2,16,'#fff','center');return}
 // Cada bloco abaixo desenha uma tela; os botões vêm de drawButtons().
 if(S=='menu'){fundoMenu();
  T('SCOOBY-DOO',W/2,66,40,'#f2a93b','center');T('A GRANDE PERSEGUIÇÃO',W/2,102,18,'#fff7e0','center');
  sy=gy();speed=6;scooby(120,H*.82,'run');['shaggy','velma','daphne','fred'].forEach((n,i)=>sp(IM[n][0],590+i*50,H*.82+8,.7,true));
  T('Scooby se perdeu da turma! Fuja dos vilões e pegue os Scooby Snacks.',W/2,130,9,'#fff','center');drawButtons()}
 else if(S=='levels'){fundoMenu();T('FASES',W/2,64,28,'#f2a93b','center');drawButtons()}
 else if(S=='chars'){fundoMenu();T('A TURMA',W/2,52,26,'#f2a93b','center');
  TURMA.forEach((c,i)=>{const x=24+i*152,im=c.k=='walk'?IM.walk[0]:IM[c.k][0];panel(x,70,144,300);
   sp(im,x+72,190,c.s||Math.min(1.3,110/(im.height||110)));T(c.n,x+72,214,9,'#f2a93b','center');
   const pal=c.d.split(' ');let linha='',y=236;for(const w of pal){const tt=linha?linha+' '+w:w;g.font='8px '+FONT;
    if(g.measureText(tt).width>128&&linha){T(linha,x+8,y,8,'#fff');y+=14;linha=w}else linha=tt}T(linha,x+8,y,8,'#fff')});drawButtons()}
 else if(S=='rank'){fundoMenu();panel(120,70,560,310);T('RANKING',W/2,58,26,'#f2a93b','center');
  const cor=['#f2c94c','#d0d0d8','#d08b4c'];
  if(!Rank.list.length)T('Ainda sem pontuações. Complete uma aventura!',W/2,230,10,'#fff','center');
  Rank.list.forEach((e,i)=>{const y=106+i*27,c=cor[i]||'#fff7e0';if(e.id==ultimoId){g.fillStyle='rgba(242,169,59,.25)';g.fillRect(128,y-17,544,24)}
   T((i+1)+'º',150,y,i<3?14:11,c);T(e.nome,215,y,i<3?14:11,c);T(e.biscoitos+' biscoitos',470,y,8,'#fff','right');T(e.pontos+' pts',655,y,i<3?14:11,c,'right')});drawButtons()}
 else if(S=='volume'){fundoMenu();panel(130,70,540,290);T('VOLUME',W/2,116,24,'#f2a93b','center');
  g.fillStyle='#3b2f5c';g.fillRect(SLIDER.x,SLIDER.y,SLIDER.w,SLIDER.h);const v=Aud.muted?0:Aud.vol;g.fillStyle=Aud.muted?'#6b5b8a':'#f2a93b';g.fillRect(SLIDER.x,SLIDER.y,SLIDER.w*v,SLIDER.h);
  g.fillStyle='#fff7e0';g.fillRect(SLIDER.x+SLIDER.w*v-4,SLIDER.y-6,8,SLIDER.h+12);
  T(Aud.muted?'MUDO':Math.round(Aud.vol*100)+'%',W/2,160,12,'#fff','center');T('← → ajustam o volume (músicas e efeitos)',W/2,338,8,'#fff','center');
  if(Aud.missing.length)T('Áudio ausente: '+[...new Set(Aud.missing)].join(', '),W/2,354,7,'#ff4d6d','center');drawButtons()}
 else if(S=='win'){lv=LEVELS[0];drawBG(lv);shade(.6);T('A TURMA ESTÁ REUNIDA!',W/2,70,24,'#f2a93b','center');
  const b=H*.66;['shaggy','velma','daphne','fred'].forEach((n,i)=>sp(IM[n][0],330+i*85,b,1.05,true));air=false;speed=0;scooby(170,b+4,'walk');
  T('Scooby cruzou o circo, o navio e o laboratório e encontrou todo mundo!',W/2,350,9,'#fff','center');
  T('PONTOS TOTAIS '+score+'   BISCOITOS '+runCookies,W/2,372,11,'#fff7e0','center');drawButtons()}
 else{ // telas de jogo
  drawGame();
  if(S=='pause'){shade(.6);panel(70,110,660,230);T('PAUSA',W/2,165,24,'#f2a93b','center');drawButtons()}
  if(S=='over'){shade(.35);panel(70,90,660,250);T('GAME OVER',W/2,150,26,'#ff4d6d','center');T('Pontos: '+score+'   Biscoitos da fase: '+cookies,W/2,195,11,'#fff','center');
   T('Tempo: '+levelT.toFixed(1)+'s',W/2,222,10,'#fff7e0','center');drawButtons()}
  if(S=='reunion'&&Math.floor(ui/20)%2)T('FASE COMPLETA!',W/2,H/2-30,22,'#f2a93b','center');
  if(S=='clear'){shade(.7);panel(70,40,660,370);const r=resultado;T('FASE '+(L+1)+' COMPLETA!',W/2,84,22,'#f2a93b','center');
   T(estrelas(r.estrelas),270,138,30,'#f2c94c','center');T('Scooby encontrou '+lv.txt,270,168,10,'#fff','center');
   T('Tempo: '+r.tempo.toFixed(1)+'s   Biscoitos: '+r.cookies+'/'+r.cTotal,270,196,10,'#fff','center');
   T('Recorde da fase: '+Records[L].tempo.toFixed(1)+'s '+(r.novo?'NOVO!':''),270,222,9,r.novo?'#7ee081':'#fff7e0','center');
   T('+'+r.pts+' pontos (total '+score+')',270,248,10,'#fff','center');
   ['shaggy','velma','daphne','fred'].forEach((n,i)=>sp(IM[n][0],510+i*52,270,.62,true));air=false;
   scooby(640,282,'walk');drawButtons()}}
 if(fade>0){g.fillStyle='rgba(0,0,0,'+fade+')';g.fillRect(0,0,W,H)}}   // transição suave entre telas

// ---- Laço principal: fica AQUI (último arquivo carregado) para que draw() já exista quando começar ----
let last=performance.now();
function loop(n){const d=Math.min(3,(n-last)/16.667);last=n;update(d);draw();requestAnimationFrame(loop)}
requestAnimationFrame(loop);
Aud.musica('menu');   // se o navegador bloquear o som, ele começa no primeiro clique/tecla
