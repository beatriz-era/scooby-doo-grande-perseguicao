"use strict";
// ============ ÁUDIO: músicas (em loop) e efeitos, com volume geral e mudo ============
// Aud = o "painel de som": guarda volume, mudo e todos os sons carregados. Cada função abaixo é um botão desse painel.
const Aud={vol:.7,muted:false,missing:[],a:{},atual:null,pendente:null,
 // init: carrega os arquivos da pasta audio/ e avisa no console se algum estiver faltando.
 init(){const v=Store.get('scooby_audio',{vol:.7,muted:false});this.vol=v.vol;this.muted=v.muted;
  for(const k in AUDIO_FILES){const a=new Audio('audio/'+AUDIO_FILES[k]);a.preload=MUSICAS.includes(k)?'metadata':'auto';
   a.addEventListener('error',()=>{this.missing.push(AUDIO_FILES[k]);console.warn('Áudio ausente: audio/'+AUDIO_FILES[k])});
   if(MUSICAS.includes(k))a.loop=true;this.a[k]=a}this.aplica()},
 // aplica: coloca o volume atual em todos os sons (a música fica um pouco mais baixa que os efeitos).
 aplica(){for(const k in this.a)this.a[k].volume=this.muted?0:this.vol*(MUSICAS.includes(k)?.6:1)},
 // salva: guarda volume e mudo no navegador, para lembrar na próxima vez.
 salva(){Store.set('scooby_audio',{vol:this.vol,muted:this.muted})},
 // setVol: muda o volume (de 0 a 1); mexer no volume tira do mudo.
 setVol(v){this.vol=Math.max(0,Math.min(1,Math.round(v*100)/100));if(this.vol>0)this.muted=false;this.aplica();this.salva()},
 // toggleMudo: liga ou desliga o mudo.
 toggleMudo(){this.muted=!this.muted;this.aplica();this.salva()},
 // fx: toca um efeito sonoro desde o começo (biscoito, impacto, vitória...).
 fx(k){const a=this.a[k];if(!a)return;a.currentTime=0;a.play().catch(()=>{})},
 // musica: troca a música de fundo (em loop). Se o navegador bloquear o som, guarda em 'pendente'.
 musica(k){if(this.atual===k)return;if(this.atual)this.a[this.atual].pause();this.atual=k;const a=this.a[k];
  a.currentTime=0;a.play().then(()=>this.pendente=null).catch(()=>this.pendente=k)},   // navegadores bloqueiam som antes do 1º clique
 // parar: para a música atual.
 parar(){if(this.atual)this.a[this.atual].pause();this.atual=null},
 // desbloqueia: chamado no 1º clique ou tecla; toca a música que estava esperando.
 desbloqueia(){if(this.pendente){const k=this.pendente;this.pendente=null;this.atual=null;this.musica(k)}}};
