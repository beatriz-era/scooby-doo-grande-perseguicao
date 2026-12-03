"use strict";
// ============ CONFIGURAÇÕES: mude os números aqui para ajustar o jogo ============
// W e H = tamanho da tela do jogo; SX = posição horizontal do Scooby.
const W=800,H=450,SX=230;                       // tela e posição horizontal do Scooby
const FONT='"Press Start 2P",ui-monospace,Menlo,monospace';
const GRAVIDADE=0.62,FORCA_PULO=-13.2;          // física do pulo
const PONTOS={biscoito:10,fase:300};            // pontuação (igual em todas as fases): 10 por biscoito + 300 por fase
const ESTRELAS={duas:.4,tres:.75};              // % dos biscoitos da fase: 1 biscoito = 1 estrela, 40% = 2, 75% = 3
// quantos arquivos images/<nome>_00.png existem de cada sprite
const IMG_COUNT={walk:16,run:7,jump:10,daphne:17,fred:9,shaggy:18,velma:14,zombie:17,ghost:7,dino:10,barrel:8,ball:8,ext:8,cookie:1,down:1,bg_lab:1,bg_park:1,bg_ship:1};
// Cada fase: sp = velocidade, seg = duração aproximada (s), gapMin/gapMax = espaço entre obstáculos (em "quadros" de corrida:
// menor = obstáculos mais juntos = mais difícil). A velocidade ainda sobe um pouco ao longo da fase.
// LEVELS = as 3 fases. n=nome, v=vilão, o=obstáculo, bg=cenário, gf=altura do chão (0 a 1), fr=amigos que aparecem no final.
const LEVELS=[
 {n:'Circo',vilao:'Zumbi',dif:'FÁCIL',cor:'#7ee081',bg:'bg_park',gf:.885,sky:'#1b1030',v:'zombie',vf:[0,1,2,3,4,9,10,11,12,13,14,15,16],vs:2.5,vy:0,
  o:'ball',os:1.15,ow:46,oh:42,sp:6,seg:75,gapMin:80,gapMax:120,music:'circus_1',fr:['shaggy'],txt:'Salsicha!'},
 {n:'Porão do Navio',vilao:'Dinossauro',dif:'MÉDIA',cor:'#f2a93b',bg:'bg_ship',gf:.915,sky:'#111',v:'dino',vf:[0,1,2,3,4,5,6,7,8,9],vs:2.6,vy:0,
  o:'barrel',os:2.3,ow:60,oh:50,sp:7,seg:90,gapMin:62,gapMax:95,music:'basemant_3',fr:['velma'],txt:'Velma!'},
 {n:'Laboratório',vilao:'Fantasma',dif:'DIFÍCIL',cor:'#ff4d6d',bg:'bg_lab',gf:.86,sky:'#222',v:'ghost',vf:[0,1,2,3,4,5,6],vs:2.4,vy:-55,
  o:'ext',os:1.4,ow:46,oh:42,sp:8,seg:105,gapMin:50,gapMax:75,music:'labs_2',fr:['daphne','fred'],txt:'Daphne e Fred!'}
];
for(const l of LEVELS)l.len=l.sp*60*l.seg;      // tamanho do percurso = velocidade x quadros
// Arquivos de áudio reais (pasta audio/). Se faltar algum, o jogo continua e avisa na tela VOLUME.
const AUDIO_FILES={menu:'menu.mp3',circus_1:'circus_1.mp3',basemant_3:'basemant_3.mp3',labs_2:'labs_2.mp3',
 cookie:'collection_cookies.mp3',impact:'impact.mp3',game_over:'game_over.mp3',victory:'victory.mp3',click:'Menu_bottom.mp3'};
// MUSICAS = quais áudios são músicas de fundo (os outros são efeitos).
const MUSICAS=['menu','circus_1','basemant_3','labs_2'];
// Página de personagens (só a turma). img = sprite original do projeto.
const TURMA=[
 {n:'SCOOBY-DOO',k:'walk',s:2.2,d:'Cão medroso e guloso. Perdido da turma, vira herói por um Scooby Snack!'},
 {n:'SALSICHA',k:'shaggy',d:'Melhor amigo do Scooby. Vive com fome e com medo, mas é leal até o fim.'},
 {n:'VELMA',k:'velma',d:'O cérebro da turma. Sem os óculos ela não acha as pistas!'},
 {n:'FRED',k:'fred',d:'Líder da equipe e mestre das armadilhas. Sempre tem um plano.'},
 {n:'DAPHNE',k:'daphne',d:'Elegante e corajosa. Se mete em encrenca, mas sabe se virar.'}
];
