"use strict";
// ============ SALVAMENTO NO NAVEGADOR (localStorage) ============
// Store = ler e gravar dados no navegador (localStorage). O try/catch evita erro se o navegador bloquear.
const Store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},
 set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
// Ranking: top 10, maior pontuação primeiro. Nunca é apagado ao iniciar partida nova.
const Rank={list:Store.get('scooby_ranking_v2',[]),
 // add: insere uma pontuação, ordena da maior para a menor e mantém só as 10 melhores.
 add(nome,pontos,biscoitos){const e={nome,pontos,biscoitos,id:Date.now()};this.list.push(e);
  this.list.sort((a,b)=>b.pontos-a.pontos||a.id-b.id);this.list=this.list.slice(0,10);Store.set('scooby_ranking_v2',this.list);return e.id}};
// Recordes por fase: {melhor tempo, melhor nº de estrelas}
const Records=Store.get('scooby_recordes_v1',{});
// salvaRecorde: guarda o melhor tempo e as melhores estrelas da fase; devolve true se bateu o recorde de tempo.
function salvaRecorde(i,tempo,estrelas){const r=Records[i]||{tempo:1e9,estrelas:0};const novo=tempo<r.tempo;
 Records[i]={tempo:Math.min(r.tempo,tempo),estrelas:Math.max(r.estrelas,estrelas)};Store.set('scooby_recordes_v1',Records);return novo}
