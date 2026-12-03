/* Dungeon RPG: mapa Canvas, movimentação e geração procedural por andar. */
(function (global) {
  'use strict';
  const canvas=document.getElementById('dungeonCanvas'),ctx=canvas.getContext('2d',{alpha:false});
  const minimapCanvas=document.getElementById('minimapCanvas'),minimapCtx=minimapCanvas.getContext('2d');
  const shopImage=new Image();shopImage.src='assets/loja-masmorra.png';
  const enemyAtlasSheet=new Image(),enemyDamageSheet=new Image(),enemyWalkSheet=new Image(),kingSkeletonSheet=new Image(),guardianSheet=new Image(),dungeonMonsterSheet=new Image(),wraithSprite=new Image(),sixSevenSprite=new Image();let enemyAnimations=null,guardianAnimations=null,dungeonMonsterAnimations=null;
  enemyAtlasSheet.onload=buildEnemyAnimations;enemyDamageSheet.onload=buildEnemyAnimations;enemyWalkSheet.onload=buildEnemyAnimations;
  kingSkeletonSheet.onload=buildEnemyAnimations;
  guardianSheet.onload=()=>{const frames=bounds=>bounds.map(frame=>transparentAtlasFrame(guardianSheet,frame));guardianAnimations={idle:frames([[276,72,94,120],[390,72,94,120],[510,72,94,120],[632,72,94,120],[276,196,94,120],[390,196,94,120],[510,196,94,120],[632,196,94,120]]),walk:frames([[804,65,100,125],[922,65,100,125],[1040,65,100,125],[1158,65,100,125],[1276,65,100,125],[1394,65,100,125],[804,183,100,125],[922,183,100,125],[1040,183,100,125],[1158,183,100,125],[1276,183,100,125],[1394,183,100,125]]),attack:frames([[25,395,95,120],[145,395,95,120],[265,395,95,120],[385,395,95,120],[505,395,95,120]]),hurt:frames([[925,395,100,120],[1045,395,100,120],[1165,395,100,120],[1285,395,100,120],[1405,395,100,120]]),death:frames([[24,600,100,140],[148,600,100,140],[272,600,100,140],[396,600,100,140],[520,600,100,140],[644,600,100,140],[768,600,100,140]])}};
  dungeonMonsterSheet.onload=buildDungeonMonsterAnimations;
  enemyAtlasSheet.src='assets/atlas-monstros-pixelados-rpg-alpha.png';enemyDamageSheet.src='assets/monstros-receber-dano-morte-alpha.png';enemyWalkSheet.src='assets/sprites-monstros-direcionais-alpha.png';kingSkeletonSheet.src='assets/rei-esqueletro-sheet.png';guardianSheet.src='assets/guardiao-arcano-spritesheet.png';dungeonMonsterSheet.src='assets/monstros-masmorra-transparent.png';wraithSprite.src='assets/espectro-abissal.png?v=1';sixSevenSprite.src='assets/six-seven-sprite.png?v=1';
  const game={canvas,ctx,width:320,height:216,time:0,running:true,playing:false,systems:[],player:null,floor:1,seed:0,rooms:[],inventory:[],groundItems:[],enemies:[],attackKey:'j'};
  const TILE=16,MAP_W=64,MAP_H=48,ENEMY_WALK_FRAME_COUNT=3,keys=new Set(),camera={x:0,y:0};
  let map=[],explored=[],protectedTiles=[],torches=[],trapStates=[],scenery=[],openedChests=[],tookDamageThisFloor=false,random=Math.random,combatEffects=[],playerAttackTimer=0,playerAttackDuration=.2,attackCooldown=0,defenseCooldown=0,skillCooldowns=[0,0,0,0],dodgeCooldown=0,dodgeTimer=0,guardTimer=0,damageFlash=0,restoringRun=false,resourceHudTimer=0,baseStats=null,attributes={strength:0,vitality:0,intellect:0,dexterity:0},equipment={weapon:null,armor:null,shield:null,accessory:null},attributePoints=0,skillPoints=0,mageAim={x:0,y:1},archerAim={x:0,y:1},warriorAim={x:0,y:1},unlockedSkills=[true,false,false,false],groundItems=[],itemSequence=0;
  const player={x:0,y:0,radius:5,speed:76,facing:'down',health:100,maxHealth:100,mana:20,maxMana:20,xp:0,level:1,invulnerable:0};
  const ENEMY_TYPES={
    goblin:{name:'Goblin',health:34,damage:8,speed:43,range:20,detect:135,ai:'flank',color:'#6e9c50',accent:'#d6bc72',xp:13},
    skeleton:{name:'Esqueleto',health:42,damage:10,speed:31,range:22,detect:120,ai:'patrol',color:'#d5c8a5',accent:'#f0dfb8',xp:16},
    slime:{name:'Slime',health:26,damage:5,speed:27,range:17,detect:92,ai:'hop',color:'#69bc73',accent:'#b5e884',xp:9},
    spider:{name:'Aranha Gigante',health:32,damage:7,speed:52,range:17,detect:115,ai:'pounce',color:'#4f354f',accent:'#b56372',xp:15},
    orc:{name:'Orc',health:82,damage:16,speed:24,range:24,detect:150,ai:'brute',color:'#8a5748',accent:'#d7a05d',xp:27},
    ghost:{name:'Fantasma',health:58,damage:12,speed:28,range:76,detect:175,ai:'caster',color:'#27345e',accent:'#7cdcff',xp:25},
    bat:{name:'Morcego',health:24,damage:8,speed:58,range:16,detect:135,ai:'pounce',color:'#4c285e',accent:'#d28aff',xp:14},
    demon:{name:'Demônio',health:88,damage:17,speed:30,range:24,detect:170,ai:'brute',color:'#7e2634',accent:'#ff9b43',xp:34},
    sixSeven:{name:'Six Seven',health:68,damage:13,speed:35,range:68,detect:165,ai:'sixSeven',color:'#543a83',accent:'#76e4d1',xp:31},
    arcaneGuardian:{name:'Guardião Arcano',health:94,damage:16,speed:24,range:86,detect:190,ai:'caster',color:'#30244f',accent:'#55caff',xp:42},
    skeletonKing:{name:'Rei Esqueleto',health:390,damage:22,speed:27,range:104,detect:300,ai:'caster',color:'#211b35',accent:'#b478ff',xp:240}
  };
  const ABILITIES={
    knight:[['Golpe Giratório',12,4],['Postura de Guarda',8,7],['Investida Heroica',15,6],['Grito de Guerra',18,10]],
    mage:[['Explosão Arcana',16,3],['Nova Mística',24,7],['Proteção Etérea',14,9],['Passo Dimensional',20,8]],
    archer:[['Flecha Perfurante',10,2.5],['Chuva de Flechas',20,7],['Armadilha',14,8],['Passo Ágil',12,5]]
  };
  const SKILL_DESCRIPTIONS={
    knight:['Gira a espada e atinge inimigos próximos.','Reduz o dano recebido por alguns instantes.','Avança e golpeia o primeiro inimigo no caminho.','Atordoa e enfraquece inimigos ao redor.'],
    mage:['Projeta energia arcana contra um alvo distante.','Libera uma explosão em volta do mago.','Cria uma barreira que reduz o dano recebido.','Teleporta para frente e evita ataques por um instante.'],
    archer:['Dispara uma flecha de longo alcance.','Atinge inimigos em uma ampla área.','Arma uma armadilha que fere inimigos próximos.','Dá um passo rápido e evita ataques.']
  };
  const RARITIES={common:{name:'Comum',multiplier:1,color:'#c9c0b2'},uncommon:{name:'Incomum',multiplier:1.35,color:'#72c985'},rare:{name:'Raro',multiplier:1.8,color:'#6eafff'},epic:{name:'Épico',multiplier:2.4,color:'#c17cf3'},legendary:{name:'Lendário',multiplier:3.2,color:'#f1bd58'}};
  const SHOP_SLOT_DATA={weapon:{label:'Arma',stats:{attack:3}},armor:{label:'Armadura',stats:{health:14,defense:1}},shield:{label:'Escudo',stats:{defense:3,health:5}},accessory:{label:'Acessório',stats:{mana:14,attack:1}}};
  const SHOP_RARITY_PRICES={common:45,uncommon:75,rare:120,epic:200,legendary:350};
  const SHOP_CATALOG=[{id:'potion-health',type:'consumable',effect:'health',rarity:'common',name:'Poção de vida',description:'Restaura até 45 pontos de vida.',price:22},{id:'potion-mana',type:'consumable',effect:'mana',rarity:'common',name:'Poção de mana',description:'Restaura até 45 pontos de mana.',price:22}];
  const SHOP_STAT_NAMES={attack:'ataque',defense:'defesa',health:'vida',mana:'mana'};
  for(const [slot,data] of Object.entries(SHOP_SLOT_DATA))for(const [rarity,rarityData] of Object.entries(RARITIES)){const multiplier=rarityData.multiplier,description=Object.entries(data.stats).map(([stat,value])=>'+'+Math.max(1,Math.round(value*multiplier))+' '+SHOP_STAT_NAMES[stat]).join(' · ');SHOP_CATALOG.push({id:slot+'-'+rarity,type:'equipment',slot,rarity,name:data.label+' · '+rarityData.name,description,price:SHOP_RARITY_PRICES[rarity]})}
  function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
  function randomSeed(){try{const seed=new Uint32Array(1);global.crypto.getRandomValues(seed);return seed[0]||1}catch(error){return((Date.now()^Math.floor(Math.random()*0xffffffff))>>>0)||1}}
  function seededRandom(seed){let value=seed>>>0;return function(){value=(value+0x6D2B79F5)>>>0;let t=value;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
  function randInt(min,max){return min+Math.floor(random()*(max-min+1))}
  function itemId(){return'item-'+Date.now().toString(36)+'-'+(++itemSequence).toString(36)}
  function rollRarity(){const roll=random();return roll<.02?'legendary':roll<.08?'epic':roll<.20?'rare':roll<.45?'uncommon':'common'}
  function makePotion(kind){const mana=kind==='mana';return{id:itemId(),type:'consumable',effect:mana?'mana':'health',value:mana?45:45,name:mana?'Poção de mana':'Poção de vida',rarity:'common'}}
  function makeEquipment(slot,rarity=rollRarity()){
    const names={weapon:['Espada','Cajado','Arco'],armor:['Armadura','Manto','Couraça'],shield:['Escudo','Broquel','Égide'],accessory:['Anel','Amuleto','Pingente']},stat={weapon:{attack:3},armor:{health:14,defense:1},shield:{defense:3,health:5},accessory:{mana:14,attack:1}},chosen=names[slot]||names.weapon,mult=RARITIES[rarity].multiplier,stats={};Object.entries(stat[slot]||stat.weapon).forEach(([key,value])=>stats[key]=Math.max(1,Math.round(value*mult)));return{id:itemId(),type:'equipment',slot,rarity,name:chosen[randInt(0,chosen.length-1)]+' '+['do Vigia','das Profundezas','da Aurora','dos Antigos'][randInt(0,3)],stats}
  }
  function makeLootItem(){if(random()<.38)return makePotion(random()<.5?'mana':'health');return makeEquipment(['weapon','armor','shield','accessory'][randInt(0,3)])}
  function normalizeItem(item){if(item&&typeof item==='object'&&item.id)return{rarity:'common',...item};const text=String(item||'Espólio');if(/po[cç][aã]o de mana/i.test(text))return makePotion('mana');if(/po[cç][aã]o de vida|elixir/i.test(text))return makePotion('health');return{id:itemId(),type:'material',name:text,rarity:'common'}}
  function recomputeStats(healIncreases=false){if(!baseStats||!game.player)return;const oldHealth=player.maxHealth,oldMana=player.maxMana,gear=Object.values(equipment).filter(Boolean).reduce((sum,item)=>{Object.entries(item.stats||{}).forEach(([key,value])=>sum[key]=(sum[key]||0)+value);return sum},{ });player.maxHealth=Math.max(1,baseStats.health+attributes.vitality*10+(gear.health||0));player.maxMana=Math.max(0,baseStats.mana+attributes.intellect*12+(gear.mana||0));game.player.attack=Math.max(1,baseStats.attack+attributes.strength*2+attributes.dexterity+(gear.attack||0));game.player.defense=Math.max(0,baseStats.defense+Math.floor(attributes.vitality/2)+(gear.defense||0));game.player.health=player.maxHealth;game.player.mana=player.maxMana;if(healIncreases){player.health=Math.min(player.maxHealth,player.health+Math.max(0,player.maxHealth-oldHealth));player.mana=Math.min(player.maxMana,player.mana+Math.max(0,player.maxMana-oldMana))}else{player.health=Math.min(player.health,player.maxHealth);player.mana=Math.min(player.mana,player.maxMana)}}
  function allocateAttribute(name){if(attributePoints<1||!Object.prototype.hasOwnProperty.call(attributes,name))return false;attributePoints--;attributes[name]++;recomputeStats(true);notifyPlayer();game.onProgressionChanged&&game.onProgressionChanged();game.onWorldChanged&&game.onWorldChanged();game.onMessage&&game.onMessage('Atributo aumentado: '+name+'.');return true}
  function unlockSkill(index){if(!Number.isInteger(index)||index<0||index>3||unlockedSkills[index])return false;if(index>0&&!unlockedSkills[index-1]){game.onMessage&&game.onMessage('Desbloqueie a habilidade anterior primeiro.');return false}if(skillPoints<1){game.onMessage&&game.onMessage('Você precisa de um ponto de habilidade.');return false}skillPoints--;unlockedSkills[index]=true;notifyPlayer();game.onProgressionChanged&&game.onProgressionChanged();game.onWorldChanged&&game.onWorldChanged();game.onMessage&&game.onMessage('Habilidade desbloqueada: '+ABILITIES[game.player.id][index][0]+'.');return true}
  function useInventoryItem(id){const index=game.inventory.findIndex(item=>item.id===id);if(index<0)return false;const item=game.inventory[index];if(item.type!=='consumable')return false;const target=item.effect==='mana'?player.mana:player.health,max=item.effect==='mana'?player.maxMana:player.maxHealth;if(target>=max){game.onMessage&&game.onMessage('Esse recurso já está cheio.');return false}if(item.effect==='mana')player.mana=Math.min(max,player.mana+item.value);else player.health=Math.min(max,player.health+item.value);game.inventory.splice(index,1);notifyPlayer();game.onInventoryChanged&&game.onInventoryChanged();game.onWorldChanged&&game.onWorldChanged();game.onMessage&&game.onMessage(item.name+' utilizado.');return true}
  function usePotionHotkey(){if(!game.playing)return false;const needs=[];if(player.health<player.maxHealth)needs.push('health');if(player.mana<player.maxMana)needs.push('mana');for(const effectType of needs){const potion=game.inventory.find(item=>item&&item.type==='consumable'&&item.effect===effectType);if(potion)return useInventoryItem(potion.id)}game.onMessage&&game.onMessage(needs.length?'Você não tem uma poção para esse recurso.':'Vida e mana já estão cheias.');return false}
  function defend(){if(!game.playing||defenseCooldown>0)return false;const classId=game.player&&game.player.id,duration=classId==='knight'?2:classId==='mage'?1.7:1.4,color=classId==='mage'?'#bb91ff':classId==='archer'?'#9bd7ff':'#a8d8ff';guardTimer=Math.max(guardTimer,duration);defenseCooldown=2.1;effect(player.x,player.y-12,'DEFESA',color,.65);combatEffects.push({kind:'knightGuard',x:player.x,y:player.y,life:.72,maxLife:.72,color});return true}
  function equipInventoryItem(id){const index=game.inventory.findIndex(item=>item.id===id),item=game.inventory[index];if(!item||item.type!=='equipment')return false;const previous=equipment[item.slot];if(previous)game.inventory.push(previous);equipment[item.slot]=item;game.inventory.splice(index,1);recomputeStats(true);notifyPlayer();game.onInventoryChanged&&game.onInventoryChanged();game.onWorldChanged&&game.onWorldChanged();game.onMessage&&game.onMessage(item.name+' equipado.');return true}
  function unequipItem(slot){if(!equipment[slot])return false;game.inventory.push(equipment[slot]);equipment[slot]=null;recomputeStats();notifyPlayer();game.onInventoryChanged&&game.onInventoryChanged();game.onWorldChanged&&game.onWorldChanged();return true}
  function carveRoom(target,room){for(let y=room.y;y<room.y+room.h;y++)for(let x=room.x;x<room.x+room.w;x++)target[y][x]=0}
  function roomOverlaps(room,rooms){return rooms.some(other=>room.x<other.x+other.w+2&&room.x+room.w+2>other.x&&room.y<other.y+other.h+2&&room.y+room.h+2>other.y)}
  function fallbackRooms(){const result=[];for(let row=0;row<3;row++)for(let col=0;col<3;col++)result.push({x:3+col*21,y:3+row*14,w:randInt(8,11),h:randInt(7,9),type:'normal'});return result}
  function generateFloor(){
    tookDamageThisFloor=false;
    random=seededRandom((game.seed^Math.imul(game.floor,0x9e3779b9))>>>0);
    map=Array.from({length:MAP_H},()=>Array(MAP_W).fill(1));protectedTiles=Array.from({length:MAP_H},()=>Array(MAP_W).fill(false));
    const bossFloor=game.floor===10,target=Math.min(23,11+game.floor),rooms=[];
    if(bossFloor)rooms.push({x:20,y:15,w:24,h:18,type:'boss'});
    else{for(let tries=0;tries<900&&rooms.length<target;tries++){const room={x:randInt(2,MAP_W-14),y:randInt(2,MAP_H-12),w:randInt(7,12),h:randInt(6,10),type:'normal'};if(room.x+room.w>=MAP_W-2||room.y+room.h>=MAP_H-2||roomOverlaps(room,rooms))continue;rooms.push(room)}if(rooms.length<8)rooms.splice(0,rooms.length,...fallbackRooms())}
    rooms.forEach(room=>carveRoom(map,room));
    const center=room=>({x:room.x+Math.floor(room.w/2),y:room.y+Math.floor(room.h/2)});
    function carveCorridor(a,b,horizontalFirst){let x=a.x,y=a.y;const mark=(cx,cy)=>{if(cx<1||cy<1||cx>=MAP_W-1||cy>=MAP_H-1)return;map[cy][cx]=0;protectedTiles[cy][cx]=true};mark(x,y);if(horizontalFirst){while(x!==b.x){x+=Math.sign(b.x-x);mark(x,y)}while(y!==b.y){y+=Math.sign(b.y-y);mark(x,y)}}else{while(y!==b.y){y+=Math.sign(b.y-y);mark(x,y)}while(x!==b.x){x+=Math.sign(b.x-x);mark(x,y)}}}
    // Prim gera uma árvore de ligações: cada nova sala recebe um corredor
    // a uma sala já ligada, garantindo acesso ao conjunto inteiro.
    const connected=new Set([0]);while(connected.size<rooms.length){let best=null;for(const from of connected){for(let to=0;to<rooms.length;to++){if(connected.has(to))continue;const a=center(rooms[from]),b=center(rooms[to]),distance=Math.abs(a.x-b.x)+Math.abs(a.y-b.y);if(!best||distance<best.distance)best={from,to,a,b,distance}}}connected.add(best.to);carveCorridor(best.a,best.b,random()<.5)}
    const start=rooms[0],startCenter=bossFloor?{x:start.x+4,y:center(start).y}:center(start);if(!bossFloor)start.type='start';
    // A sala mais distante vira o final; o baú fica em uma sala separada.
    const distances=new Map([[0,0]]);for(const index of connected){if(index===0)continue;const c=center(rooms[index]);distances.set(index,Math.abs(c.x-startCenter.x)+Math.abs(c.y-startCenter.y))}
    let bossIndex=0;if(!bossFloor){bossIndex=1;for(let i=2;i<rooms.length;i++)if(distances.get(i)>distances.get(bossIndex))bossIndex=i;rooms[bossIndex].type='boss'}
    let chestCount,treasure,chestRooms,rewardRoom=null;
    if(bossFloor){chestCount=randInt(2,3);treasure={room:rooms[0]};const room=rooms[0],spots=[[room.x+2,room.y+2],[room.x+room.w-3,room.y+2],[room.x+2,room.y+room.h-3],[room.x+room.w-3,room.y+room.h-3]];for(let i=spots.length-1;i>0;i--){const j=randInt(0,i);[spots[i],spots[j]]=[spots[j],spots[i]]}chestRooms=spots.slice(0,chestCount).map(([x,y])=>({x,y,room}))}
    else{const treasureCandidates=rooms.map((room,index)=>({room,index})).filter(item=>item.index!==0&&item.index!==bossIndex);chestCount=randInt(2,3);treasure=treasureCandidates.splice(randInt(0,treasureCandidates.length-1),1)[0];chestRooms=[treasure];treasure.room.type='treasure';while(chestRooms.length<chestCount&&treasureCandidates.length){const reward=treasureCandidates.splice(randInt(0,treasureCandidates.length-1),1)[0];reward.room.type='reward';if(!rewardRoom)rewardRoom=reward.room;chestRooms.push(reward)}}
    rooms.forEach(room=>{const c=center(room);protectedTiles[c.y][c.x]=true});
    for(const chestRoom of chestRooms){const chestCenter=chestRoom.x!==undefined?chestRoom:center(chestRoom.room);map[chestCenter.y][chestCenter.x]=5;protectedTiles[chestCenter.y][chestCenter.x]=true}
    const boss=rooms[bossIndex],bossCenter=center(boss);map[bossCenter.y][bossCenter.x]=7;
    const stairs={x:boss.x+boss.w-2,y:boss.y+boss.h-2};if(stairs.x===bossCenter.x&&stairs.y===bossCenter.y)stairs.x--;
    map[stairs.y][stairs.x]=!bossFloor&&game.floor%2===0?8:4;protectedTiles[stairs.y][stairs.x]=true;
    // Pilares e entulho ficam longe de corredores e das salas importantes.
    const regular=rooms.filter(room=>room.type==='normal');let placed=0,wanted=Math.min(36,3+game.floor*2);
    for(let tries=0;tries<wanted*30&&placed<wanted&&regular.length;tries++){const room=regular[randInt(0,regular.length-1)],x=randInt(room.x+2,room.x+room.w-3),y=randInt(room.y+2,room.y+room.h-3);if(map[y][x]!==0||protectedTiles[y][x])continue;map[y][x]=2;placed++}
    // Recheck after obstacles so a generated floor can never seal a route.
    if(!allRoomsReachable(rooms)){for(let y=0;y<MAP_H;y++)for(let x=0;x<MAP_W;x++)if(map[y][x]===2)map[y][x]=0}
    placeTraps(rooms,startCenter);placeScenery(rooms,startCenter);
    game.rooms=rooms.map(room=>({...room}));game.startRoom={...start};game.bossRoom={...boss};game.treasureRoom={...treasure.room};game.rewardRoom=rewardRoom?{...rewardRoom}:null;game.stairs={...stairs};
    explored=Array.from({length:MAP_H},()=>Array(MAP_W).fill(false));const spawn=bossFloor?startCenter:center(start);player.x=spawn.x*TILE+8;player.y=spawn.y*TILE+8;player.facing='right';camera.x=0;camera.y=0;
    torches=[];openedChests=[];rooms.forEach(room=>{const picks=[[room.x+1,room.y+1],[room.x+room.w-2,room.y+1],[room.x+1,room.y+room.h-2],[room.x+room.w-2,room.y+room.h-2]];picks.forEach(([x,y])=>{if(map[y][x]===0&&random()<.55)torches.push([x,y])})});groundItems=[];spawnEnemies();reveal();if(!restoringRun)game.onFloorChange&&game.onFloorChange(game.floor);
  }
  function placeTraps(rooms,startCenter){trapStates=[];const candidates=rooms.filter(room=>room.type!=='start'),wanted=game.floor===10?0:Math.min(14,2+game.floor*2);let placed=0;for(let tries=0;tries<wanted*40&&placed<wanted&&candidates.length;tries++){const room=candidates[randInt(0,candidates.length-1)],x=randInt(room.x+1,room.x+room.w-2),y=randInt(room.y+1,room.y+room.h-2);if(map[y][x]!==0||protectedTiles[y][x]||Math.abs(x-startCenter.x)+Math.abs(y-startCenter.y)<4||trapStates.some(trap=>Math.abs(trap.x-x)+Math.abs(trap.y-y)<3))continue;const tile=9+randInt(0,2);map[y][x]=tile;trapStates.push({x,y,tile,cooldown:0});placed++}}
  function placeScenery(rooms,startCenter){
    scenery=[];const common=['stonePile','debris','bones','redMushrooms','purpleMushrooms','web','barrel','shelf'];
    for(const room of rooms){if(room.type==='start')continue;const count=room.type==='boss'?4:room.type==='treasure'||room.type==='reward'?4:3,pool=room.type==='boss'?['statue','hoodedStatue','gargoyle','pillar','redBanner','cage']:room.type==='treasure'||room.type==='reward'?['redBanner','cage','shelf','pillar','barrel']:common,candidates=[];
      for(let y=room.y+1;y<room.y+room.h-1;y++)for(let x=room.x+1;x<room.x+room.w-1;x++){const edge=x===room.x+1||x===room.x+room.w-2||y===room.y+1||y===room.y+room.h-2;if(!edge||map[y][x]!==0||protectedTiles[y][x]||Math.abs(x-startCenter.x)+Math.abs(y-startCenter.y)<4||scenery.some(item=>Math.hypot(item.x-x,item.y-y)<3))continue;candidates.push({x,y})}
      for(let placed=0;placed<count&&candidates.length;placed++){const available=candidates.filter(spot=>!scenery.some(item=>Math.hypot(item.x-spot.x,item.y-spot.y)<3));if(!available.length)break;const spot=available[randInt(0,available.length-1)];candidates.splice(candidates.indexOf(spot),1);const kind=pool[randInt(0,pool.length-1)];map[spot.y][spot.x]=15;scenery.push({...spot,kind})}
    }
  }
  function allRoomsReachable(rooms){const start=roomCenter(rooms[0]),seen=new Set([start.y*MAP_W+start.x]),queue=[start];for(let i=0;i<queue.length;i++){const p=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p.x+dx,y=p.y+dy,key=y*MAP_W+x;if(x<0||y<0||x>=MAP_W||y>=MAP_H||seen.has(key)||map[y][x]===1||map[y][x]===2)continue;seen.add(key);queue.push({x,y})}}return rooms.every(room=>{const c=roomCenter(room);return seen.has(c.y*MAP_W+c.x)})}
  function roomCenter(room){return{x:room.x+Math.floor(room.w/2),y:room.y+Math.floor(room.h/2)}}
  function spawnEnemies(){
    game.enemies=[];const rooms=game.rooms.filter(room=>room.type!=='start'),types=Object.keys(ENEMY_TYPES).filter(kind=>kind!=='skeletonKing'),scale=1+Math.min(game.floor-1,20)*.12;
    if(game.floor===10){const room=game.bossRoom,base=ENEMY_TYPES.skeletonKing,x=room.x+room.w-5,y=room.y+Math.floor(room.h/2),health=Math.round(base.health*scale);game.enemies.push({id:'skeleton-king-floor-10',kind:'skeletonKing',name:base.name,x:x*TILE+8,y:y*TILE+8,home:{...room},elite:true,radius:8,maxHealth:health,health,damage:Math.round(base.damage*scale),speed:base.speed,range:base.range,detect:base.detect,ai:base.ai,xp:base.xp,state:'patrol',facing:'left',moveDirection:'left',motion:'idle',animationSpeed:7,walkFrame:0,walkAnimationTimer:0,patrolX:x*TILE+8,patrolY:y*TILE+8,patrolTimer:2,attackTimer:1.4,animation:0,hitFlash:0,deathTimer:0,stun:0});return}
    const count=Math.min(5+game.floor*3,rooms.length*2,28);
    for(let i=0;i<count;i++){const room=rooms[i%rooms.length],kind=room.type==='boss'?'arcaneGuardian':types[(i+game.floor-1)%types.length],base=ENEMY_TYPES[kind];let x=room.x+Math.floor(room.w/2),y=room.y+Math.floor(room.h/2);for(let attempt=0;attempt<20;attempt++){const nx=randInt(room.x+1,room.x+room.w-2),ny=randInt(room.y+1,room.y+room.h-2);if(map[ny][nx]===0&&!game.enemies.some(enemy=>Math.hypot(enemy.x/TILE-nx,enemy.y/TILE-ny)<1.5)){x=nx;y=ny;break}}game.enemies.push({id:kind+'-'+i,kind,name:base.name,x:x*TILE+8,y:y*TILE+8,home:{...room},radius:kind==='arcaneGuardian'?7:kind==='spider'?6:5,maxHealth:Math.round(base.health*scale),health:Math.round(base.health*scale),damage:Math.round(base.damage*scale),speed:base.speed,range:base.range,detect:base.detect,ai:base.ai,xp:Math.round(base.xp*scale),state:'patrol',facing:'down',moveDirection:'down',motion:'idle',animationSpeed:8,walkFrame:0,walkAnimationTimer:0,patrolX:x*TILE+8,patrolY:y*TILE+8,patrolTimer:randInt(1,3),attackTimer:randInt(0,2),animation:random()*6,hitFlash:0,deathTimer:0,stun:0})}
  }
  function reveal(){const cx=Math.floor(player.x/TILE),cy=Math.floor(player.y/TILE),radius=6;for(let y=Math.max(0,cy-radius);y<=Math.min(MAP_H-1,cy+radius);y++)for(let x=Math.max(0,cx-radius);x<=Math.min(MAP_W-1,cx+radius);x++){const dx=x-cx,dy=y-cy;if(dx*dx+dy*dy<=radius*radius)explored[y][x]=true}}
  function solidAt(px,py){const tx=Math.floor(px/TILE),ty=Math.floor(py/TILE);if(tx<0||ty<0||tx>=MAP_W||ty>=MAP_H)return true;const tile=map[ty][tx];return tile===1||tile===2}
  function collides(x,y){const r=player.radius;if(solidAt(x-r,y-r)||solidAt(x+r,y-r)||solidAt(x-r,y+r)||solidAt(x+r,y+r))return true;return game.enemies.some(enemy=>enemy.state!=='dead'&&Math.hypot(x-enemy.x,y-enemy.y)<r+enemy.radius)}
  function updateTraps(dt){const tx=Math.floor(player.x/TILE),ty=Math.floor(player.y/TILE);for(const trap of trapStates){if(trap.cooldown>0)trap.cooldown=Math.max(0,trap.cooldown-dt);if(trap.cooldown===0&&(tx!==trap.x||ty!==trap.y)&&map[trap.y]&&map[trap.y][trap.x]===trap.tile+3)map[trap.y][trap.x]=trap.tile}const tile=map[ty]&&map[ty][tx];if(tile>=9&&tile<=11){map[ty][tx]=tile+3;const trap=trapStates.find(entry=>entry.x===tx&&entry.y===ty);if(trap)trap.cooldown=1.2;hurtPlayer(Math.max(1,Math.round(8+game.floor*1.5)),'Armadilha');effect(player.x,player.y-7,'ARMADILHA!','#ff9875',.55)}}
  function advanceFloor(){const bonusXp=tookDamageThisFloor?0:25+game.floor*10;if(bonusXp){addExperience(bonusXp);game.onMessage&&game.onMessage('Andar concluído sem sofrer dano: +'+bonusXp+' XP!')}game.floor++;generateFloor();game.onMessage&&game.onMessage(game.floor===10?'Andar 10: derrote o Rei Esqueleto para liberar o portal da arena.':'Andar '+game.floor+': a masmorra ficou mais perigosa. Encontre o baú e o portal.')}
  function interact(){const tx=Math.floor(player.x/TILE),ty=Math.floor(player.y/TILE);let chest=null;for(const [dx,dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const x=tx+dx,y=ty+dy;if(y>=0&&x>=0&&x<MAP_W&&y<MAP_H&&map[y][x]===5){chest={x,y};break}}if(chest){map[chest.y][chest.x]=6;openedChests.push([chest.x,chest.y]);const rewards=['Poção de vida','Fragmento arcano','Bolsa de ouro','Elixir de vigor'];const reward=rewards[randInt(0,rewards.length-1)];game.inventory.push(reward);game.onMessage&&game.onMessage('Baú aberto: '+reward+'!');game.onWorldChanged&&game.onWorldChanged();return}if(Math.abs(tx-game.stairs.x)+Math.abs(ty-game.stairs.y)<=1){advanceFloor();return}game.onMessage&&game.onMessage('Aproxime-se de um baú ou do portal para interagir.')}
  function interact(){const nearby=groundItems.find(item=>Math.hypot(item.x-player.x,item.y-player.y)<=22);if(nearby){groundItems.splice(groundItems.indexOf(nearby),1);game.inventory.push(nearby.item);game.onMessage&&game.onMessage('Coletado: '+nearby.item.name+'.');game.onInventoryChanged&&game.onInventoryChanged();game.onWorldChanged&&game.onWorldChanged();return}const tx=Math.floor(player.x/TILE),ty=Math.floor(player.y/TILE);let chest=null;for(const [dx,dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const x=tx+dx,y=ty+dy;if(y>=0&&x>=0&&x<MAP_W&&y<MAP_H&&map[y][x]===5){chest={x,y};break}}if(chest){const openChest=()=>{if(map[chest.y][chest.x]!==5)return false;map[chest.y][chest.x]=6;openedChests.push([chest.x,chest.y]);const item=makeLootItem();game.inventory.push(item);game.onMessage&&game.onMessage('Baú aberto: '+item.name+' ('+RARITIES[item.rarity].name+').');game.onInventoryChanged&&game.onInventoryChanged();game.onWorldChanged&&game.onWorldChanged();return true;};if(game.onChestChallenge)game.onChestChallenge(openChest, game.floor+":"+chest.x+":"+chest.y);else openChest();return}if(Math.abs(tx-game.stairs.x)+Math.abs(ty-game.stairs.y)<=1){if(game.floor===10&&game.enemies.some(enemy=>enemy.kind==="skeletonKing"&&enemy.state!=="dead")){game.onMessage&&game.onMessage("Derrote o Rei Esqueleto para liberar o portal.");return}if(game.floor%2===0&&game.floor!==10){if(game.onShopRequested)game.onShopRequested();else game.onMessage&&game.onMessage("A loja estÃ¡ fechada.")}else advanceFloor();return}game.onMessage&&game.onMessage('Aproxime-se de um item, baú ou do portal para interagir.')}
  function facingVector(){return player.facing==='up'?{x:0,y:-1}:player.facing==='down'?{x:0,y:1}:player.facing==='left'?{x:-1,y:0}:{x:1,y:0}}
  function clearShot(x1,y1,x2,y2){const steps=Math.ceil(Math.hypot(x2-x1,y2-y1)/(TILE/4));for(let i=1;i<steps;i++){const t=i/steps;if(solidAt(x1+(x2-x1)*t,y1+(y2-y1)*t))return false}return true}
  function rangedEndpoint(x,y,direction,distance){const steps=Math.ceil(distance/3);for(let i=1;i<=steps;i++){const traveled=Math.min(distance,i*3),px=x+direction.x*traveled,py=y+direction.y*traveled;if(solidAt(px,py))return{x:x+direction.x*Math.max(0,traveled-3),y:y+direction.y*Math.max(0,traveled-3),blocked:true}}return{x:x+direction.x*distance,y:y+direction.y*distance,blocked:false}}
  function effect(x,y,text,color='#fff0bd',life=.65){combatEffects.push({x,y,text,color,life,maxLife:life})}
  function notifyPlayer(){if(game.onPlayerState)game.onPlayerState({classId:game.player&&game.player.id,health:player.health,maxHealth:player.maxHealth,mana:player.mana,maxMana:player.maxMana,xp:player.xp,totalXp:totalExperience(),level:player.level,nextXp:player.level*40})}
  function addExperience(amount){player.xp+=amount;while(player.xp>=player.level*40){player.xp-=player.level*40;player.level++;player.maxHealth+=8;player.maxMana+=5;game.player.attack+=2;player.health=Math.min(player.maxHealth,player.health+18);player.mana=Math.min(player.maxMana,player.mana+12);game.onMessage&&game.onMessage('Nível '+player.level+' alcançado! Vida, mana e ataque aumentaram.')}notifyPlayer()}
  function defeatEnemy(enemy,damage){if(enemy.state==='dead')return;enemy.health-=damage;enemy.hitFlash=.18;const push=playerAttackTimer>0?4:0,fx=facingVector();enemy.x+=fx.x*push;enemy.y+=fx.y*push;effect(enemy.x,enemy.y-8,'-'+damage,'#ffe0a3',.55);if(enemy.health<=0){enemy.health=0;enemy.state='dead';enemy.deathTimer=.58;effect(enemy.x,enemy.y,enemy.xp+' XP','#b6e88e',.9);addExperience(enemy.xp);if(random()<.3){const drop=['Poção de vida','Poção de mana','Bolsa de ouro'][randInt(0,2)];game.inventory.push(drop);game.onMessage&&game.onMessage(enemy.name+' derrotado: '+enemy.xp+' XP e '+drop+'.')}else game.onMessage&&game.onMessage(enemy.name+' derrotado: '+enemy.xp+' XP.');game.onWorldChanged&&game.onWorldChanged()}}
  function notifyPlayer(){const state={classId:game.player&&game.player.id,health:player.health,maxHealth:player.maxHealth,mana:player.mana,maxMana:player.maxMana,xp:player.xp,totalXp:totalExperience(),level:player.level,nextXp:player.level*40,gold:game.inventoryGold||0,attack:game.player&&game.player.attack,defense:game.player&&game.player.defense,attributes:{...attributes},attributePoints,skillPoints,unlockedSkills:unlockedSkills.slice(),cooldowns:skillCooldowns.slice()};game.onPlayerState&&game.onPlayerState(state);game.onProgressionChanged&&game.onProgressionChanged(state)}
  function addExperience(amount){player.xp+=amount;while(player.xp>=player.level*40){player.xp-=player.level*40;player.level++;attributePoints+=3;skillPoints++;baseStats.health+=8;baseStats.mana+=5;baseStats.attack+=2;recomputeStats(true);game.onMessage&&game.onMessage('Nível '+player.level+'! +3 pontos de atributo e +1 ponto de habilidade.')}notifyPlayer()}
  function defeatEnemy(enemy,damage){if(enemy.state==='dead')return;enemy.health-=damage;enemy.hitFlash=.18;const push=playerAttackTimer>0?4:0,fx=facingVector();enemy.x+=fx.x*push;enemy.y+=fx.y*push;effect(enemy.x,enemy.y-8,'-'+damage,'#ffe0a3',.55);if(enemy.health<=0){enemy.health=0;enemy.state='dead';enemy.deathTimer=.58;effect(enemy.x,enemy.y,enemy.xp+' XP','#b6e88e',.9);const goldReward=Math.max(3,Math.round(enemy.xp*.6+game.floor*2));game.inventoryGold=(game.inventoryGold||0)+goldReward;addExperience(enemy.xp);effect(enemy.x,enemy.y-14,'+'+goldReward+' OURO','#ffd875',.85);if(random()<.42){const item=makeLootItem();groundItems.push({id:'drop-'+item.id,item,x:enemy.x,y:enemy.y});game.onMessage&&game.onMessage(enemy.name+' derrotado: '+enemy.xp+' XP e '+goldReward+' OURO. Um item caiu no chão.')}else game.onMessage&&game.onMessage(enemy.name+' derrotado: '+enemy.xp+' XP e '+goldReward+' OURO.');game.onWorldChanged&&game.onWorldChanged()}}
  function damageEnemies(range,multiplier,all,stun=0,aim=null){const f=aim||facingVector(),targets=game.enemies.filter(enemy=>enemy.state!=='dead'&&Math.hypot(enemy.x-player.x,enemy.y-player.y)<=range+(range<=40?(enemy.radius||5):0)&&clearShot(player.x,player.y,enemy.x,enemy.y)).filter(enemy=>{const dx=enemy.x-player.x,dy=enemy.y-player.y,d=Math.hypot(dx,dy)||1;return all||((dx*f.x+dy*f.y)/d>.35)}).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y));if(!all)targets.splice(1);for(const enemy of targets){if(stun)enemy.stun=Math.max(enemy.stun,stun);defeatEnemy(enemy,Math.max(1,Math.round(game.player.attack*multiplier)))}return targets.length}
  function attack(){if(!game.playing||attackCooldown>0)return;attackCooldown=.34;playerAttackDuration=.28;playerAttackTimer=playerAttackDuration;const id=game.player.id,range=id==='archer'?88:id==='mage'?112:29,mult=id==='mage'?1.05:id==='archer'?.9:1,f=id==='mage'?mageAim:id==='archer'?archerAim:facingVector();let target=null;if(id==='mage'||id==='archer'){target=game.enemies.filter(enemy=>enemy.state!=='dead'&&Math.hypot(enemy.x-player.x,enemy.y-player.y)<=range+(range<=40?(enemy.radius||5):0)&&clearShot(player.x,player.y,enemy.x,enemy.y)).filter(enemy=>{const dx=enemy.x-player.x,dy=enemy.y-player.y,d=Math.hypot(dx,dy)||1;return(dx*f.x+dy*f.y)/d>.35}).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0]||null}const endpoint=rangedEndpoint(player.x+f.x*9,player.y+f.y*9,f,range-9),endX=target?target.x:endpoint.x,endY=target?target.y:endpoint.y;combatEffects.push({kind:id==='knight'?'slash':id==='mage'?'arcane':'arrow',x:player.x+f.x*9,y:player.y+f.y*9,tx:endX,ty:endY,fx:f.x,fy:f.y,life:.42,maxLife:.42});const hits=damageEnemies(range,mult,false,0,id==='mage'||id==='archer'?f:null);if(!hits&&id==='mage')effect(endX,endY,'✦','#c99bff',.3)}
  function castSkill(index){if(!game.playing||skillCooldowns[index]>0)return;const id=game.player.id,skills=ABILITIES[id]||ABILITIES.knight,[name,cost,cooldown]=skills[index];if(player.mana<cost){game.onMessage&&game.onMessage('Mana insuficiente para '+name+'.');return}player.mana-=cost;skillCooldowns[index]=cooldown;playerAttackDuration=.36;playerAttackTimer=playerAttackDuration;let hits=0;switch(id+':'+index){case'knight:0':hits=damageEnemies(48,1.55,true);combatEffects.push({kind:'knightSpin',x:player.x,y:player.y,life:.46,maxLife:.46,color:'#f2cc78'});break;case'knight:1':guardTimer=2.5;effect(player.x,player.y,'GUARDA','#a8d8ff',.8);combatEffects.push({kind:'knightGuard',x:player.x,y:player.y,life:.9,maxLife:.9,color:'#a8d8ff'});break;case'knight:2':{const f=warriorAim;for(let i=0;i<8;i++){const nx=player.x+f.x*8,ny=player.y+f.y*8;if(collides(nx,ny))break;player.x=nx;player.y=ny}player.invulnerable=Math.max(player.invulnerable,.3);hits=damageEnemies(78,1.45,false,0,f);combatEffects.push({kind:'knightCharge',x:player.x,y:player.y,fx:f.x,fy:f.y,life:.4,maxLife:.4,color:'#e4c477'});break}case'knight:3':hits=damageEnemies(66,.8,true,1.2);combatEffects.push({kind:'knightShout',x:player.x,y:player.y,life:.52,maxLife:.52,color:'#dfb766'});break;case'mage:0':hits=damageEnemies(150,1.8,false);{const f=facingVector();combatEffects.push({kind:'mageBurst',x:player.x+f.x*34,y:player.y+f.y*34,life:.48,maxLife:.48,color:'#cf91ff'})}break;case'mage:1':hits=damageEnemies(62,1.65,true);combatEffects.push({kind:'mageNova',x:player.x,y:player.y,life:.58,maxLife:.58,color:'#d4a0ff'});break;case'mage:2':guardTimer=3.2;effect(player.x,player.y,'WARD','#c99bff',.9);combatEffects.push({kind:'mageWard',x:player.x,y:player.y,life:1.05,maxLife:1.05,color:'#b894f5'});break;case'mage:3':{const f=facingVector();for(let i=0;i<12;i++){const nx=player.x+f.x*7,ny=player.y+f.y*7;if(collides(nx,ny))break;player.x=nx;player.y=ny}player.invulnerable=.55;effect(player.x,player.y,'✦','#c99bff',.5);break}case'archer:0':{const f=archerAim;hits=damageEnemies(150,1.45,false,0,f);const target=game.enemies.filter(e=>e.state!=='dead'&&Math.hypot(e.x-player.x,e.y-player.y)<=150&&clearShot(player.x,player.y,e.x,e.y)).filter(e=>{const dx=e.x-player.x,dy=e.y-player.y,d=Math.hypot(dx,dy)||1;return(dx*f.x+dy*f.y)/d>.35}).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0];combatEffects.push({kind:'arrowPierce',x:player.x+f.x*9,y:player.y+f.y*9,tx:target?target.x:player.x+f.x*150,ty:target?target.y:player.y+f.y*150,fx:f.x,fy:f.y,life:.34,maxLife:.34});break}case'archer:1':{const f=archerAim,aimAngle=Math.atan2(f.y,f.x);hits=damageEnemies(145,1.1,true);for(let i=0;i<9;i++){const angle=aimAngle+i*Math.PI*2/9+game.time*1.7,dist=22+(i%3)*12;combatEffects.push({kind:'arrowRain',x:player.x+Math.cos(angle)*dist-f.x*22,y:player.y+Math.sin(angle)*dist-f.y*22,tx:player.x+Math.cos(angle)*dist,ty:player.y+Math.sin(angle)*dist,life:.35+(i%3)*.06,maxLife:.35+(i%3)*.06,delay:i*.025})}break}case'archer:2':trapTimer=5;combatEffects.push({kind:'archerTrap',x:player.x,y:player.y,life:1.15,maxLife:1.15,color:'#c99a5d'});combatEffects.push({kind:'trap',x:player.x,y:player.y,life:5,maxLife:5});break;case'archer:3':dodgeTimer=.22;dodgeCooldown=0;player.invulnerable=.4;break}effect(player.x,player.y-14,name,'#ffe0a3',.75);if(!hits&&index!==1&&!(id==='mage'&&index>1)&&!(id==='archer'&&index>1))game.onMessage&&game.onMessage(name+'!');notifyPlayer()}
  function dodge(){if(!game.playing||dodgeCooldown>0)return;dodgeCooldown=1.15;dodgeTimer=.22;player.invulnerable=.38;effect(player.x,player.y,'ESQUIVA','#b9dfff',.4)}
  function hurtPlayer(amount,source){if(player.invulnerable>0)return;const defense=game.player.defense||0,reduction=guardTimer>0?.65:1,damage=Math.max(1,Math.round((amount-defense*.32)*reduction));player.health=Math.max(0,player.health-damage);tookDamageThisFloor=true;player.invulnerable=.72;damageFlash=.22;effect(player.x,player.y-9,'-'+damage,'#ff7772',.65);game.onMessage&&game.onMessage(source+' ataca você!');notifyPlayer();if(player.health<=0){game.playing=false;keys.clear();game.onMessage&&game.onMessage('Você caiu na masmorra. Escolha como continuar.')}}
  function enemySolid(enemy,x,y){const r=enemy.radius;if(solidAt(x-r,y-r)||solidAt(x+r,y-r)||solidAt(x-r,y+r)||solidAt(x+r,y+r))return true;if(Math.hypot(x-player.x,y-player.y)<r+player.radius+1)return true;return game.enemies.some(other=>other!==enemy&&other.state!=='dead'&&Math.hypot(x-other.x,y-other.y)<r+other.radius+1)}
  function direction8(dx,dy){const directions=['right','down-right','down','down-left','left','up-left','up','up-right'],index=(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8;return directions[index]}
  function cardinalFacing(direction,dx,dy){if(!direction.includes('-'))return direction;return Math.abs(dx)>=Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up')}
  function updateEnemies(dt){for(let i=game.enemies.length-1;i>=0;i--){const enemy=game.enemies[i];enemy.animation+=dt;enemy.hitFlash=Math.max(0,enemy.hitFlash-dt);enemy.attackTimer-=dt;enemy.patrolTimer-=dt;enemy.stun=Math.max(0,enemy.stun-dt);if(enemy.state==='dead'){enemy.motion='idle';enemy.deathTimer-=dt;if(enemy.deathTimer<=0)game.enemies.splice(i,1);continue}if(enemy.stun>0){enemy.state='stunned';enemy.motion='idle';continue}const dx=player.x-enemy.x,dy=player.y-enemy.y,distance=Math.hypot(dx,dy)||1,canSee=distance<enemy.detect&&clearShot(enemy.x,enemy.y,player.x,player.y);if(canSee){if(!(enemy.state==='attack'&&enemy.attackFlash>0))enemy.state='chase'}else if(enemy.state!=='patrol'&&enemy.state!=='attack')enemy.state='patrol';let mx=0,my=0;if(enemy.state==='patrol'){if(enemy.patrolTimer<=0||Math.hypot(enemy.patrolX-enemy.x,enemy.patrolY-enemy.y)<6){enemy.patrolX=(enemy.home.x+randInt(1,enemy.home.w-2))*TILE+8;enemy.patrolY=(enemy.home.y+randInt(1,enemy.home.h-2))*TILE+8;enemy.patrolTimer=randInt(1,3)}const vx=enemy.patrolX-enemy.x,vy=enemy.patrolY-enemy.y,len=Math.hypot(vx,vy)||1;mx=vx/len;my=vy/len}else if(enemy.state==='chase'){if(enemy.ai==='caster'){if(distance>enemy.range*.76){mx=dx/distance;my=dy/distance}else if(distance<37){mx=-dx/distance;my=-dy/distance}}else if(enemy.ai==='sixSeven'){if(distance>48){mx=dx/distance;my=dy/distance}else{const sway=Math.sin(enemy.animation*3)*.55;mx=-dy/distance*sway;my=dx/distance*sway}}else{let speed=enemy.speed;if(enemy.ai==='pounce'&&distance>42)speed*=1.45;mx=dx/distance;my=dy/distance;if(enemy.ai==='flank'){const sway=Math.sin(enemy.animation*4)*.32;mx+=-my*sway;my+=mx*sway}}}
      if(distance<=enemy.range&&enemy.attackTimer<=0&&clearShot(enemy.x,enemy.y,player.x,player.y)){enemy.state='attack';enemy.moveDirection=Math.abs(dx)>=Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');enemy.facing=enemy.moveDirection;enemy.attackTimer=enemy.ai==='caster'?1.7:enemy.ai==='sixSeven'?1.35:enemy.kind==='orc'?1.55:.95;enemy.attackFlash=.28;if(enemy.ai==='caster'&&distance>58)combatEffects.push({kind:'bolt',x:enemy.x,y:enemy.y,tx:player.x,ty:player.y,color:enemy.kind==='darkMage'?'#ff7548':ENEMY_TYPES[enemy.kind].accent||'#d9a1ff',life:.24,maxLife:.24});else if(enemy.ai==='sixSeven')combatEffects.push({kind:'sixSevenWave',x:enemy.x,y:enemy.y,fx:dx/distance,fy:dy/distance,color:ENEMY_TYPES[enemy.kind].accent,life:.42,maxLife:.42});else combatEffects.push({kind:'enemySlash',x:enemy.x,y:enemy.y,fx:dx/distance,fy:dy/distance,color:ENEMY_TYPES[enemy.kind].accent,life:.25,maxLife:.25});hurtPlayer(enemy.damage,enemy.name)}else if(enemy.state==='attack'&&enemy.attackFlash<=0)enemy.state=canSee?'chase':'patrol';const speed=enemy.speed*(enemy.ai==='hop'?(1+Math.sin(enemy.animation*8)*.18):1),step=speed*dt,nx=enemy.x+mx*step,ny=enemy.y+my*step;let movedX=0,movedY=0;if(!enemySolid(enemy,nx,enemy.y)){enemy.x=nx;movedX=mx*step}if(!enemySolid(enemy,enemy.x,ny)){enemy.y=ny;movedY=my*step}if(movedX||movedY){const startingWalk=enemy.motion!=='walk',missingWalkState=!Number.isInteger(enemy.walkFrame)||!Number.isFinite(enemy.walkAnimationTimer);enemy.motion='walk';enemy.moveDirection=direction8(movedX,movedY);enemy.facing=cardinalFacing(enemy.moveDirection,movedX,movedY);if(startingWalk||missingWalkState){enemy.walkFrame=0;enemy.walkAnimationTimer=0}enemy.walkAnimationTimer+=dt;const frameDuration=1/Math.max(1,enemy.animationSpeed||8);while(enemy.walkAnimationTimer>=frameDuration){enemy.walkAnimationTimer-=frameDuration;enemy.walkFrame=(enemy.walkFrame+1)%ENEMY_WALK_FRAME_COUNT}}else{enemy.motion='idle';enemy.walkFrame=0;enemy.walkAnimationTimer=0}if(enemy.state==='attack'&&enemy.attackFlash>0){enemy.moveDirection=Math.abs(dx)>=Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');enemy.facing=enemy.moveDirection}if(enemy.state==='attack')enemy.attackFlash=Math.max(0,(enemy.attackFlash||0)-dt)} }
  function update(dt){if(!game.playing)return;attackCooldown=Math.max(0,attackCooldown-dt);defenseCooldown=Math.max(0,defenseCooldown-dt);skillCooldowns=skillCooldowns.map(value=>Math.max(0,value-dt));playerAttackTimer=Math.max(0,playerAttackTimer-dt);dodgeCooldown=Math.max(0,dodgeCooldown-dt);dodgeTimer=Math.max(0,dodgeTimer-dt);guardTimer=Math.max(0,guardTimer-dt);damageFlash=Math.max(0,damageFlash-dt);player.invulnerable=Math.max(0,player.invulnerable-dt);player.mana=Math.min(player.maxMana,player.mana+dt*1.3);resourceHudTimer-=dt;if(resourceHudTimer<=0){resourceHudTimer=.12;game.onPlayerResources&&game.onPlayerResources({health:player.health,maxHealth:player.maxHealth,mana:player.mana,maxMana:player.maxMana,cooldowns:skillCooldowns.slice(),unlockedSkills:unlockedSkills.slice()})}let dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),dy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);if(dx&&dy){dx*=Math.SQRT1_2;dy*=Math.SQRT1_2}if(dx||dy){player.facing=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');const length=Math.hypot(dx,dy);archerAim={x:dx/length,y:dy/length};warriorAim={x:dx/length,y:dy/length}}if(dodgeTimer>0&&!dx&&!dy){const f=facingVector();dx=f.x;dy=f.y}const speed=player.speed*(dodgeTimer>0?3:1),step=speed*dt,nx=player.x+dx*step,ny=player.y+dy*step;if(!collides(nx,player.y))player.x=nx;if(!collides(player.x,ny))player.y=ny;reveal();updateEnemies(dt);for(let i=combatEffects.length-1;i>=0;i--){const fx=combatEffects[i];fx.life-=dt;if(fx.kind==='trap'){for(const enemy of game.enemies)if(enemy.state!=='dead'&&Math.hypot(enemy.x-fx.x,enemy.y-fx.y)<31&&Math.random()<dt*1.5)defeatEnemy(enemy,Math.max(1,Math.round(game.player.attack*.25)))}if(fx.life<=0)combatEffects.splice(i,1)}const maxX=MAP_W*TILE-game.width,maxY=MAP_H*TILE-game.height;camera.x=Math.round(Math.max(0,Math.min(maxX,player.x-game.width/2)));camera.y=Math.round(Math.max(0,Math.min(maxY,player.y-game.height/2)));game.systems.forEach(system=>system.update&&system.update(dt,game))}
  function drawFloor(x,y,sx,sy){global.DungeonArt.draw(ctx,'floor',x,y,sx,sy)}
  function drawWall(sx,sy,x,y){global.DungeonArt.draw(ctx,map[y+1]&&map[y+1][x]!==1?'edge':'wall',x,y,sx,sy)}
  function drawObstacle(sx,sy,x,y){global.DungeonArt.draw(ctx,'obstacle',x,y,sx,sy)}
  function drawTorch(tx,ty,now){global.DungeonArt.torch(ctx,tx*TILE-camera.x,ty*TILE-camera.y,now,tx+ty*7)}
  function roomContains(room,x,y){return x>=room.x&&y>=room.y&&x<room.x+room.w&&y<room.y+room.h}
  function isInRoom(x,y){return game.rooms.some(room=>roomContains(room,x,y))}
  function isDoorway(x,y){
    for(const room of game.rooms){
      if(!roomContains(room,x,y))continue;
      const exits=[];
      if(x===room.x)exits.push([-1,0]);if(x===room.x+room.w-1)exits.push([1,0]);
      if(y===room.y)exits.push([0,-1]);if(y===room.y+room.h-1)exits.push([0,1]);
      if(exits.some(([dx,dy])=>map[y+dy]&&map[y+dy][x+dx]===0&&!roomContains(room,x+dx,y+dy)))return true;
    }
    return false;
  }
  function drawShop(sx,sy){if(!shopImage.complete||!shopImage.naturalWidth)return;ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(shopImage,Math.floor(sx-20),Math.floor(sy-26),56,42);ctx.restore()}
  function transparentAtlasFrame(sheet,bounds){const [sx,sy,sw,sh]=bounds,frame=document.createElement('canvas');frame.width=sw;frame.height=sh;frame.getContext('2d').drawImage(sheet,sx,sy,sw,sh,0,0,sw,sh);return frame}
  function keyedAtlasFrame(sheet,bounds){const frame=transparentAtlasFrame(sheet,bounds),frameCtx=frame.getContext('2d'),pixels=frameCtx.getImageData(0,0,frame.width,frame.height),data=pixels.data;for(let i=0;i<data.length;i+=4){const r=data[i],g=data[i+1],b=data[i+2],max=Math.max(r,g,b),min=Math.min(r,g,b),saturation=max?((max-min)/max):0;if(saturation<.35&&max>38&&max<172)data[i+3]=0}frameCtx.putImageData(pixels,0,0);return frame}
  function buildDungeonMonsterAnimations(){if(!dungeonMonsterSheet.complete||!dungeonMonsterSheet.naturalWidth)return;const rows={goblin:[43,68],skeleton:[185,68],slime:[323,53],spider:[447,62],orc:[565,69],ghost:[695,72],bat:[832,53],demon:[932,68]},directions=['up','down','left','right'],attackDirections=['right','left','up','down'],animations={};for(const [kind,[y,height]] of Object.entries(rows)){const idle=directions.map((_,index)=>transparentAtlasFrame(dungeonMonsterSheet,[index*79,y,79,height])),walk=directions.map((_,index)=>transparentAtlasFrame(dungeonMonsterSheet,[316+index*75,y,74,height])),attack={};attackDirections.forEach((direction,index)=>{const x=615+index*230;attack[direction]=Array.from({length:kind==='ghost'?2:3},(_,frame)=>transparentAtlasFrame(dungeonMonsterSheet,[x+frame*57,y,55,height]))});animations[kind]={idle,walk,attack,hurt:idle,death:[idle[1]]}}dungeonMonsterAnimations=animations}
  function normalizeWalkFrames(directions){const allFrames=Object.values(directions).flat(),width=Math.max(...allFrames.map(frame=>frame.width)),height=Math.max(...allFrames.map(frame=>frame.height));return Object.fromEntries(Object.entries(directions).map(([direction,frames])=>[direction,frames.map(frame=>{const normalized=document.createElement('canvas');normalized.width=width;normalized.height=height;normalized.getContext('2d').drawImage(frame,Math.floor((width-frame.width)/2),height-frame.height);return normalized})]))}
  function normalizeEnemyAnimation(animation){const groups={idle:[animation.idle],attack:animation.attack,hurt:animation.hurt,death:animation.death};if(animation.idleFrames)groups.idleFrames=animation.idleFrames;for(const [direction,frames] of Object.entries(animation.walk))groups['walk:'+direction]=frames;const normalized=normalizeWalkFrames(groups),walk={};for(const direction of Object.keys(animation.walk))walk[direction]=normalized['walk:'+direction];const result={idle:normalized.idle[0],walk,attack:normalized.attack,hurt:normalized.hurt,death:normalized.death};if(animation.idleFrames)result.idleFrames=normalized.idleFrames;return result}
  function buildEnemyAnimations(){
    if(!enemyAtlasSheet.complete||!enemyAtlasSheet.naturalWidth||!enemyDamageSheet.complete||!enemyDamageSheet.naturalWidth||!enemyWalkSheet.complete||!enemyWalkSheet.naturalWidth||!global.MONSTER_WALK_FRAMES)return;
    const walkDirections=['down','down-right','right','up-right','up','up-left','left','down-left'];
    const atlasRows={
      goblin:{idle:[247,118,66,91],walk:[[364,120,69,89],[461,120,69,89]],attack:[[563,123,90,85],[680,129,88,79]]},
      skeleton:{idle:[1038,129,50,86],walk:[[1142,133,59,81],[1231,133,49,82]],attack:[[1327,130,61,84],[1416,127,106,87]]},
      slime:{idle:[234,379,93,73],walk:[[354,389,84,58],[460,387,85,60]],attack:[[572,386,82,63],[679,361,88,91]]},
      spider:{idle:[1041,402,95,67],walk:[[1166,404,66,61],[1242,408,70,57]],attack:[[1342,403,74,61],[1430,405,81,59]]},
      orc:{idle:[261,612,70,90],walk:[[378,612,71,90],[467,612,80,89]],attack:[[587,612,67,89],[678,612,89,89]]},
      darkMage:{idle:[1038,621,79,100],walk:[[1163,633,59,84],[1232,636,55,79]],attack:[[1326,630,64,90],[1396,644,52,57],[1443,653,64,60]]}
    };
    const damageRows={
      goblin:{hurt:[[452,65,87,85],[576,66,56,83],[652,58,67,91],[747,61,53,88],[838,67,57,83]],death:[[1146,106,85,45],[1257,113,81,36],[1342,77,94,73],[1440,75,60,73]]},
      skeleton:{hurt:[[478,207,62,89],[544,216,80,80],[656,207,64,89],[751,207,47,89],[847,216,54,81]],death:[[1146,238,94,61],[1244,258,94,42],[1342,258,94,41],[1440,272,57,28]]},
      slime:{hurt:[[452,364,88,54],[544,359,88,59],[636,348,88,72],[728,348,87,72],[825,357,83,63]],death:[[1148,351,92,80],[1244,362,94,70],[1342,371,94,57],[1440,382,61,46]]},
      spider:{hurt:[[452,487,88,65],[544,485,88,67],[636,482,88,68],[728,482,75,70],[825,491,73,61]],death:[[1149,495,91,56],[1270,499,68,52],[1342,498,94,53],[1440,508,70,44]]},
      orc:{hurt:[[452,610,88,81],[544,612,88,79],[636,607,88,84],[728,607,88,85],[820,607,64,75]],death:[[1146,618,85,73],[1251,631,87,60],[1342,660,94,32],[1440,660,70,34]]},
      darkMage:{hurt:[[482,743,58,74],[575,745,57,72],[636,742,88,75],[728,742,88,75],[820,755,14,37]],death:[[1146,742,94,75],[1244,742,94,75],[1342,762,94,55],[1440,749,45,68]]}
    };
    const animations={};
    for(const [kind,row] of Object.entries(atlasRows)){
      const idle=transparentAtlasFrame(enemyAtlasSheet,row.idle),walk=normalizeWalkFrames(Object.fromEntries(walkDirections.map(direction=>[direction,global.MONSTER_WALK_FRAMES[kind][direction].map(frame=>transparentAtlasFrame(enemyWalkSheet,frame))]))),attack=row.attack.map(frame=>transparentAtlasFrame(enemyAtlasSheet,frame));
      const damage=damageRows[kind],hurt=damage.hurt.map(frame=>transparentAtlasFrame(enemyDamageSheet,frame)),death=damage.death.map(frame=>transparentAtlasFrame(enemyDamageSheet,frame));
      animations[kind]={idle,walk,attack,hurt,death};
    }
    for(const kind of Object.keys(animations))animations[kind]=normalizeEnemyAnimation(animations[kind]);
    if(kingSkeletonSheet.complete&&kingSkeletonSheet.naturalWidth){
      const kingWalkRows=[[[295,77,100,93],[410,75,100,95],[525,74,100,96],[640,75,100,95],[755,79,100,91]],[[317,180,78,110],[410,180,100,110],[525,180,100,110],[640,180,100,110],[755,180,100,110]],[[322,300,73,110],[410,300,100,110],[525,300,100,110],[640,300,100,110],[755,300,100,110]]];
      const kingWalkFrames=kingWalkRows.map(row=>row.map(bounds=>keyedAtlasFrame(kingSkeletonSheet,bounds)));
      const walk={down:kingWalkFrames[0].slice(0,3), 'down-right':kingWalkFrames[0].slice(2,5),right:kingWalkFrames[1].slice(0,3),'up-right':kingWalkFrames[1].slice(2,5),up:kingWalkFrames[2].slice(0,3)};
      walk['up-left']=walk.up.map(frame=>frame);walk.left=walk.right.map(frame=>frame);walk['down-left']=walk['down-right'].map(frame=>frame);
      const kingAttackBounds=[[904,77,106,108],[1024,77,106,108],[1144,70,106,115],[1264,78,106,107],[1384,75,106,110],[904,224,106,101],[1024,229,106,96],[1144,229,106,96],[1264,231,106,94]];
      const kingHurtBounds=[[15,490,121,134],[169,480,146,149],[334,480,146,150],[499,498,146,134],[664,529,146,109]];
      const kingDeathBounds=[[908,507,80,133],[993,480,85,161],[1083,480,85,161],[1173,480,85,161],[1263,480,85,160],[1353,591,85,46],[1443,588,82,50]];
      animations.skeletonKing=normalizeEnemyAnimation({idle:kingWalkFrames[0][1],walk,attack:kingAttackBounds.map(bounds=>keyedAtlasFrame(kingSkeletonSheet,bounds)),hurt:kingHurtBounds.map(bounds=>keyedAtlasFrame(kingSkeletonSheet,bounds)),death:kingDeathBounds.map(bounds=>keyedAtlasFrame(kingSkeletonSheet,bounds))});
    }
    enemyAnimations=animations;
  }
  function drawGroundDrop(drop){
    const item=drop.item||{},rarity=RARITIES[item.rarity]||RARITIES.common,rarityIndex=Object.keys(RARITIES).indexOf(item.rarity),x=Math.round(drop.x-camera.x),y=Math.round(drop.y-camera.y)-Math.floor((Math.sin(game.time*7)+1)*1.5),pixel=(px,py,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(px,py,w,h)};
    ctx.save();ctx.translate(x,y);ctx.scale(.88,.88);ctx.imageSmoothingEnabled=false;
    ctx.fillStyle='rgba(3,8,9,.72)';ctx.beginPath();ctx.ellipse(0,6,6,2,0,0,Math.PI*2);ctx.fill();
    if(rarityIndex>=2){ctx.globalAlpha=.15+Math.sin(game.time*5)*.05;ctx.fillStyle=rarity.color;ctx.beginPath();ctx.arc(0,0,8+Math.sin(game.time*4)*.5,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
    ctx.shadowColor=rarity.color;ctx.shadowBlur=rarityIndex>=3?6:rarityIndex===2?4:0;
    ctx.beginPath();ctx.arc(0,0,6,0,Math.PI*2);ctx.fillStyle='#172024';ctx.fill();ctx.strokeStyle=rarity.color;ctx.lineWidth=1;ctx.stroke();ctx.shadowBlur=0;
    if(item.type==='consumable'){
      const liquid=item.effect==='mana'?'#559de5':'#e45c61',shade=item.effect==='mana'?'#356db1':'#b8444d';pixel(-2,-6,4,2,'#b28c50');pixel(-2,-4,4,2,'#e4dbc2');pixel(-3,-2,6,1,'#d9d8c4');pixel(-4,-1,8,6,'#20282b');pixel(-3,0,6,4,shade);pixel(-2,0,4,4,liquid);pixel(-2,0,1,3,'#fff0c8');pixel(-3,4,6,1,'#b28c50');pixel(-1,5,2,1,'#ead49b');
    }else if(item.slot==='weapon'){
      ctx.save();ctx.rotate(-.48);pixel(-2,-7,4,2,'#f2e3bd');pixel(-1,-5,3,7,'#9eafb0');pixel(-1,-5,1,6,'#f7f3d8');pixel(-4,1,8,2,'#b58b4d');pixel(-1,3,2,4,'#794b32');pixel(-2,6,4,1,'#e2c578');pixel(-1,-7,2,1,'#fff9df');ctx.restore();
    }else if(item.slot==='armor'){
      ctx.beginPath();ctx.moveTo(-5,-4);ctx.lineTo(-2,-6);ctx.lineTo(0,-4);ctx.lineTo(2,-6);ctx.lineTo(5,-4);ctx.lineTo(4,2);ctx.lineTo(0,6);ctx.lineTo(-4,2);ctx.closePath();ctx.fillStyle='#745b83';ctx.fill();ctx.strokeStyle='#e5d4bf';ctx.lineWidth=1;ctx.stroke();pixel(-3,-3,2,4,'#b0a0a5');pixel(1,-3,2,4,'#a896a6');pixel(-1,-2,2,6,rarity.color);pixel(-3,2,2,1,'#ead7b0');pixel(2,2,2,1,'#ead7b0');
    }else if(item.slot==='shield'){
      ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(5,-4);ctx.lineTo(4,2);ctx.lineTo(0,6);ctx.lineTo(-4,2);ctx.lineTo(-5,-4);ctx.closePath();ctx.fillStyle='#355e70';ctx.fill();ctx.strokeStyle='#e6ce95';ctx.lineWidth=1;ctx.stroke();pixel(-3,-3,2,4,'#63919a');pixel(1,-3,2,4,'#477987');pixel(-1,-4,2,8,rarity.color);pixel(-3,-1,6,2,'#f1d89b');pixel(-1,1,2,2,'#fff0c2');
    }else if(item.slot==='accessory'){
      ctx.beginPath();ctx.arc(0,0,4,0,Math.PI*2);ctx.strokeStyle='#a97839';ctx.lineWidth=3;ctx.stroke();ctx.beginPath();ctx.arc(0,0,3,0,Math.PI*2);ctx.strokeStyle=rarity.color;ctx.lineWidth=1.5;ctx.stroke();pixel(-2,-2,4,4,rarity.color);pixel(-1,-1,2,2,'#fff7ca');pixel(-1,3,2,1,'#e4c77d');
    }else{
      pixel(-3,-2,6,5,rarity.color);pixel(-2,-4,4,2,'#ffe5a0');pixel(-1,0,2,3,'#fff1c5');
    }
    if(rarityIndex>=3){const sparkle=Math.floor(game.time*8)%2;pixel(-8,-4+sparkle,2,2,rarity.color);pixel(6,2-sparkle,2,2,'#fff0bb')}
    ctx.restore();
  }
  function drawDungeon(now){
    rect(0,0,game.width,game.height,'#09080d');let shopPosition=null;
    const left=Math.max(0,Math.floor(camera.x/TILE)),top=Math.max(0,Math.floor(camera.y/TILE)),right=Math.min(MAP_W-1,Math.ceil((camera.x+game.width)/TILE)),bottom=Math.min(MAP_H-1,Math.ceil((camera.y+game.height)/TILE)),pcx=Math.floor(player.x/TILE),pcy=Math.floor(player.y/TILE);
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
      const sx=Math.floor(x*TILE-camera.x),sy=Math.floor(y*TILE-camera.y),tile=map[y][x],seen=explored[y][x],distance=(x-pcx)**2+(y-pcy)**2;
      if(!seen){rect(sx,sy,TILE,TILE,'#08070c');continue}
      if(tile===1)drawWall(sx,sy,x,y);
      else{
        const pathArt=tile===0?(isDoorway(x,y)||!isInRoom(x,y)?'passage':'floor'):'floor';global.DungeonArt.draw(ctx,pathArt,x,y,sx,sy);
        if(tile===2)drawObstacle(sx,sy,x,y);if(tile===4)global.DungeonArt.drawScenery(ctx,'portalSigil',sx,sy,distance>16?.62:1);if(tile===8)shopPosition={sx,sy,distance};
        if(tile===5||tile===6)global.DungeonArt.draw(ctx,tile===5?'chest':'open',x,y,sx,sy);if(tile===7)global.DungeonArt.draw(ctx,'altar',x,y,sx,sy);
        if(tile>=9&&tile<=14){const trapSprite=tile>=12?'trapPlate':tile===9?'trapSpikes':tile===10?'trapRing':'trapPlate';global.DungeonArt.draw(ctx,trapSprite,x,y,sx,sy)}
      }
      if(distance>16)rect(sx,sy,TILE,TILE,'rgba(5,18,22,.38)');
    }
    for(const prop of scenery)if(explored[prop.y]&&explored[prop.y][prop.x])global.DungeonArt.drawScenery(ctx,prop.kind,Math.round(prop.x*TILE-camera.x),Math.round(prop.y*TILE-camera.y),1)
    if(shopPosition){drawShop(shopPosition.sx,shopPosition.sy);if(shopPosition.distance>16){ctx.fillStyle='rgba(5,18,22,.38)';ctx.fillRect(shopPosition.sx-20,shopPosition.sy-26,56,42)}}
    for(const [tx,ty] of torches)if(explored[ty][tx]&&(tx-pcx)**2+(ty-pcy)**2<=36)drawTorch(tx,ty,now);
    for(const enemy of game.enemies){const ex=Math.floor(enemy.x/TILE),ey=Math.floor(enemy.y/TILE);if(explored[ey]&&explored[ey][ex]&&Math.hypot(enemy.x-player.x,enemy.y-player.y)<135)drawEnemy(enemy)}
    drawCombatEffects();drawPlayer(player.x-camera.x,player.y-camera.y);
    ctx.fillStyle='rgba(6,8,17,.20)';ctx.fillRect(0,0,game.width,game.height);
    const light=ctx.createRadialGradient(player.x-camera.x,player.y-camera.y,10,player.x-camera.x,player.y-camera.y,96);light.addColorStop(0,'rgba(242,188,125,.08)');light.addColorStop(.5,'rgba(9,13,23,.08)');light.addColorStop(1,'rgba(2,4,12,.48)');ctx.fillStyle=light;ctx.fillRect(0,0,game.width,game.height);
    if(damageFlash>0){ctx.fillStyle='rgba(180,35,42,'+(damageFlash*.35)+')';ctx.fillRect(0,0,game.width,game.height)}game.systems.forEach(system=>system.render&&system.render(ctx,game));
  }
  function drawEnemy(enemy){
    const x=Math.round(enemy.x-camera.x),y=Math.round(enemy.y-camera.y),base={
      ...ENEMY_TYPES[enemy.kind],
      slime:{color:'#65cf69',accent:'#b4ff75'},
      goblin:{color:'#4b9858',accent:'#edbd67'},
      skeleton:{color:'#e4d8bc',accent:'#f6e8c8'},
      orc:{color:'#a64f45',accent:'#edb34f'},
      spider:{color:'#62395f',accent:'#d36b8b'},
      darkMage:{color:'#302235',accent:'#ff7945'},sixSeven:{color:'#402b6d',accent:'#91fff0'}
    }[enemy.kind]||ENEMY_TYPES[enemy.kind];
    const dead=enemy.state==='dead',walking=enemy.state==='chase'||enemy.state==='patrol',step=walking?Math.round(Math.sin(enemy.animation*9)*2):0;
    const attack=enemy.state==='attack'&&enemy.attackFlash>0,stun=enemy.state==='stunned';
    const lunge=attack?Math.max(0,enemy.attackFlash/.28):0;
    const fx=enemy.facing==='left'?-1:enemy.facing==='right'?1:0,fy=enemy.facing==='up'?-1:enemy.facing==='down'?1:0;
    ctx.save();ctx.globalAlpha=dead?Math.max(0,enemy.deathTimer/.58):1;
    const p=(dx,dy,w,h,color)=>rect(x+dx-Math.round(fx*lunge*2),y+dy-Math.round(fy*lunge*2),w,h,enemy.hitFlash>0?'#fff1db':color);
    // Ground shadow separates each silhouette from the dungeon floor.
    const spriteSizes={slime:[20,16],goblin:[20,22],skeleton:[17,22],spider:[22,18],orc:[22,23],ghost:[18,23],bat:[20,16],demon:[22,23],darkMage:[20,22],sixSeven:[17,19],arcaneGuardian:[18,23],skeletonKing:[30,36]},[maxWidth,maxHeight]=spriteSizes[enemy.kind]||[16,18];
    const shadowWidth=enemy.kind==='skeletonKing'?16:enemy.kind==='arcaneGuardian'?12:enemy.kind==='slime'?8:enemy.kind==='skeleton'?8:enemy.kind==='goblin'?9:enemy.kind==='spider'?10:enemy.kind==='orc'?11:enemy.kind==='sixSeven'?11:10;
    p(-Math.floor(shadowWidth/2),10,shadowWidth,2,'#101719');
    if(enemy.elite){const boss=enemy.kind==='skeletonKing';ctx.save();ctx.globalAlpha=.62+Math.sin(enemy.animation*7)*.18;ctx.strokeStyle=boss?'#bd79ff':'#ff6470';ctx.shadowColor=boss?'#963bff':'#ff394c';ctx.shadowBlur=6;ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,y+3,boss?20:12,boss?11:8,0,0,Math.PI*2);ctx.stroke();ctx.restore()}
    if(enemy.kind==='darkMage'&&wraithSprite.complete&&wraithSprite.naturalWidth){
      const moving=enemy.motion==='walk',bob=Math.sin(enemy.animation*(moving?8:2.4))*(moving?1.2:.55),deadAlpha=dead?Math.max(0,enemy.deathTimer/.58):1;
      ctx.save();ctx.globalAlpha=deadAlpha;ctx.imageSmoothingEnabled=false;if(enemy.hitFlash>0)ctx.filter='brightness(2.2)';else if(attack)ctx.filter='brightness(1.25)';
      const cut={x:170,y:55,width:850,height:1270},scale=Math.min(20/cut.width,24/cut.height),width=cut.width*scale,height=cut.height*scale;
      ctx.drawImage(wraithSprite,cut.x,cut.y,cut.width,cut.height,Math.round(x-width/2),Math.round(y+12-height+bob),Math.ceil(width),Math.ceil(height));ctx.restore();
      if(attack){p(6,-3,2,2,'#ff9448');p(7,-5,1,1,'#fff0a1')}
      if(stun){p(-7,-14,2,2,'#ffe99b');p(5,-15,2,2,'#ffe99b')}
      if(!dead){p(-8,-15,16,3,'#17171a');p(-7,-14,14,1,'#493d36');rect(x-7,y-13,14*Math.max(0,enemy.health/enemy.maxHealth),1,enemy.health/enemy.maxHealth<.3?'#e45650':'#a5d678')}
      ctx.restore();return;
    }
    if(dungeonMonsterAnimations&&dungeonMonsterAnimations[enemy.kind]){
      const sprites=dungeonMonsterAnimations[enemy.kind],directionName=enemy.moveDirection||enemy.facing||'down',direction={down:'down','down-right':'right',right:'right','up-right':'right',up:'up','up-left':'left',left:'left','down-left':'left'}[directionName]||'down',directionIndex={up:0,down:1,left:2,right:3}[direction],attackDirection=directionName.includes('left')||directionName==='left'?'left':directionName.includes('right')||directionName==='right'?'right':directionName==='up'?'up':'down';
      const attackFrames=sprites.attack[attackDirection],frame=dead?sprites.death[0]:enemy.hitFlash>0?sprites.hurt[directionIndex]:attack?attackFrames[Math.min(attackFrames.length-1,Math.floor((1-enemy.attackFlash/.28)*attackFrames.length))]:enemy.motion==='walk'?sprites.walk[directionIndex]:sprites.idle[directionIndex],reference=sprites.idle[directionIndex],scale=Math.min(maxWidth/reference.width,maxHeight/reference.height),width=frame.width*scale,height=frame.height*scale,bob=enemy.motion==='walk'?Math.round(Math.sin(enemy.animation*12)*(enemy.kind==='slime'||enemy.kind==='bat'?2:1)):0,groundLine=y+12+bob,top=groundLine-height,barOffset=top-y-4;
      ctx.save();ctx.imageSmoothingEnabled=false;if(enemy.hitFlash>0)ctx.filter='brightness(1.8)';ctx.translate(x,0);ctx.drawImage(frame,-width/2,top,width,height);ctx.restore();
      if(stun){p(-8,barOffset-4,2,2,'#ffe99b');p(6,barOffset-5,2,2,'#ffe99b')}if(!dead){p(-8,barOffset,16,3,'#171719');p(-7,barOffset+1,14,1,'#493d36');rect(x-7,y+barOffset+1,14*Math.max(0,enemy.health/enemy.maxHealth),1,enemy.health/enemy.maxHealth<.3?'#e45650':'#a5d678')}ctx.restore();return;
    }
    if(enemy.kind==='arcaneGuardian'&&guardianAnimations){
      const directionIndex={down:0,'down-right':1,right:2,'up-right':3,up:4,'up-left':5,left:6,'down-left':7}[enemy.moveDirection||'down'],frame=dead?guardianAnimations.death[Math.min(guardianAnimations.death.length-1,Math.floor((1-enemy.deathTimer/.58)*guardianAnimations.death.length))]:enemy.hitFlash>0?guardianAnimations.hurt[Math.min(guardianAnimations.hurt.length-1,Math.floor((1-enemy.hitFlash/.18)*guardianAnimations.hurt.length))]:attack?guardianAnimations.attack[Math.min(guardianAnimations.attack.length-1,Math.floor((1-enemy.attackFlash/.28)*guardianAnimations.attack.length))]:walking?guardianAnimations.walk[directionIndex]:guardianAnimations.idle[Math.floor(enemy.animation*2)%guardianAnimations.idle.length];
      const scale=Math.min(maxWidth/frame.width,maxHeight/frame.height),width=frame.width*scale,height=frame.height*scale,groundLine=y+12,top=groundLine-height,barOffset=top-y-4;ctx.save();ctx.imageSmoothingEnabled=false;if(enemy.hitFlash>0)ctx.filter='brightness(1.8)';ctx.translate(x,0);if(enemy.facing==='left')ctx.scale(-1,1);ctx.drawImage(frame,-width/2,top,width,height);ctx.restore();
      if(stun){p(-8,barOffset-4,2,2,'#ffe99b');p(6,barOffset-5,2,2,'#ffe99b')}if(!dead){p(-8,barOffset,16,3,'#17171a');p(-7,barOffset+1,14,1,'#493d36');rect(x-7,y+barOffset+1,14*Math.max(0,enemy.health/enemy.maxHealth),1,enemy.health/enemy.maxHealth<.3?'#e45650':'#a5d678')}ctx.restore();return;
    }
    if(enemy.kind==='sixSeven'&&sixSevenSprite.complete&&sixSevenSprite.naturalWidth){
      const moving=enemy.motion==='walk',bob=moving?Math.round(Math.sin(enemy.animation*12)):Math.round(Math.sin(enemy.animation*2)*.35),width=18,height=17,groundLine=y+12+bob,top=groundLine-height,barOffset=top-y-4;
      ctx.save();ctx.imageSmoothingEnabled=false;if(enemy.hitFlash>0)ctx.filter='brightness(1.8)';ctx.translate(x,0);if(enemy.facing==='left')ctx.scale(-1,1);ctx.drawImage(sixSevenSprite,110,176,1026,904,-width/2,top,width,height);ctx.restore();
      if(stun){p(-8,barOffset-4,2,2,'#ffe99b');p(6,barOffset-5,2,2,'#ffe99b')}
      if(!dead){p(-8,barOffset,16,3,'#17171a');p(-7,barOffset+1,14,1,'#493d36');rect(x-7,y+barOffset+1,14*Math.max(0,enemy.health/enemy.maxHealth),1,enemy.health/enemy.maxHealth<.3?'#e45650':'#a5d678')}
      ctx.restore();return;
    }
    if(enemyAnimations&&enemyAnimations[enemy.kind]){
      const sprites=enemyAnimations[enemy.kind],moveDirection=enemy.moveDirection||enemy.facing||'down',moving=enemy.motion==='walk',moveFrame=moving?(enemy.walkFrame||0):0;
      let frame=null,flipSprite=false;
      if(dead){const progress=Math.min(.999,1-Math.max(0,enemy.deathTimer)/.58);frame=sprites.death[Math.floor(progress*sprites.death.length)];flipSprite=enemy.facing==='left'}
      else if(enemy.hitFlash>0){const progress=Math.min(.999,1-enemy.hitFlash/.18);frame=sprites.hurt[Math.floor(progress*sprites.hurt.length)];flipSprite=enemy.facing==='left'}
      else if(attack){const progress=Math.min(.999,1-enemy.attackFlash/.28);frame=sprites.attack[Math.floor(progress*sprites.attack.length)];flipSprite=enemy.facing==='left'}
      else if(moving)frame=sprites.walk[moveDirection][moveFrame%sprites.walk[moveDirection].length];
      else if(enemy.kind==='darkMage'&&sprites.idleFrames)frame=sprites.idleFrames[Math.floor(enemy.animation*2)%sprites.idleFrames.length];
      else frame=sprites.idle;
      if(frame&&frame.width&&frame.height){
        const scale=Math.min(maxWidth/frame.width,maxHeight/frame.height),width=frame.width*scale,height=frame.height*scale,walkBob=enemy.kind==='darkMage'&&moving?Math.round(Math.sin(enemy.animation*12)):0,groundLine=y+12+walkBob,top=groundLine-height,barOffset=Math.round(top-y-4);
        ctx.save();ctx.imageSmoothingEnabled=false;if(enemy.hitFlash>0)ctx.filter='brightness(1.8)';ctx.translate(x,0);if(flipSprite)ctx.scale(-1,1);ctx.drawImage(frame,Math.round(-width/2),Math.round(top),Math.ceil(width),Math.ceil(height));ctx.restore();
        if(stun){p(-7,barOffset-4,2,2,'#ffe99b');p(5,barOffset-5,2,2,'#ffe99b')}
        if(!dead){p(-8,barOffset,16,3,'#17171a');p(-7,barOffset+1,14,1,'#493d36');rect(x-7,y+barOffset+1,14*Math.max(0,enemy.health/enemy.maxHealth),1,enemy.health/enemy.maxHealth<.3?'#e45650':'#a5d678')}
        ctx.restore();return;
      }
    }
    if(enemy.kind==='slime'){
      const squash=Math.sin(enemy.animation*(enemy.ai==='hop'?9:3)),wide=6+Math.round(Math.max(0,-squash)*2),high=4-Math.round(Math.max(0,squash));
      p(-wide,-high+2,wide*2,high*2,base.color);p(-wide+2,-high,wide*2-4,high+2,base.color);
      p(-wide+2,-high+1,wide*2-4,2,base.accent);p(-3,-2,2,2,'#fff3d0');p(2,-2,2,2,'#fff3d0');p(-2,-1,1,1,'#172220');p(3,-1,1,1,'#172220');p(-4,2,8,2,'#398957');p(3,-high+2,2,1,'#e4ffd0');p(-5,1,2,1,'#66d68b');p(4,0,2,1,'#dcffc0');
    }else if(enemy.kind==='goblin'){
      p(-5,-7,10,6,'#18201b');p(-4,-8,8,5,base.color);p(-8,-5,5,3,base.accent);p(3,-5,5,3,base.accent);
      p(-3,-4,6,3,'#d9a876');p(-2,-2,1,2,'#f8e29b');p(2,-2,1,2,'#f8e29b');p(-3,0,6,2,'#34282a');p(-4,2,8,6,base.color);p(-2,2,4,5,'#a0b361');
      p(-5,2+step,2,5,'#d2bc75');p(3,2-step,2,5,'#d2bc75');p(-4,7+step,3,4,'#654a35');p(2,7-step,3,4,'#654a35');p(5,2,1,5,'#cdb179');p(6,1,2,2,'#e6cf8d');p(-4,5,2,1,'#5e3e32');p(-5,8,3,1,'#d8c17c');p(-2,-6,1,2,'#f5dda3');p(4,-6,1,2,'#f5dda3');p(-1,4,3,1,'#dbb849');p(0,3,1,3,'#795032');
    }else if(enemy.kind==='skeleton'){
      p(-5,-7,10,8,'#29282a');p(-4,-8,8,7,base.color);p(-3,-7,6,1,'#fff1ce');p(-2,-4,2,2,'#29242a');p(2,-4,2,2,'#29242a');p(-1,-4,1,2,'#ec9e68');p(1,-4,1,2,'#ec9e68');p(-3,-1,6,1,'#594638');p(-3,1,6,2,base.accent);
      p(-1,3,2,5,base.color);p(-5,2,2,5,base.color);p(3,2,2,5,base.color);p(-5,7+step,3,5,'#ddd0ae');p(2,7-step,3,5,'#ddd0ae');p(-2,3,1,1,'#66533d');p(1,3,1,1,'#66533d');p(-2,5,1,1,'#66533d');p(1,5,1,1,'#66533d');p(-2,7,1,1,'#66533d');p(1,7,1,1,'#66533d');p(-5,2,2,1,'#fff1d0');p(3,2,2,1,'#fff1d0');
      // Raised weapon during the attack windup and swing.
      const lift=attack?(enemy.attackFlash>.14?-5:3):0;p(6,2+lift,1,7,'#69442f');p(5,1+lift,3,2,'#c3a06a');p(5,0+lift,3,1,'#f0dbab');p(4,6+lift,4,1,'#d1c5a3');
    }else if(enemy.kind==='orc'){
      p(-7,-6,14,8,'#261c1a');p(-6,-7,12,8,base.color);p(-9,-5,4,5,base.accent);p(5,-5,4,5,base.accent);p(-4,-3,2,2,'#fff0b1');p(3,-3,2,2,'#fff0b1');p(-2,-3,2,4,'#392828');p(-5,1,10,7,'#785042');p(-4,2,3,2,'#b8694d');p(1,2,3,2,'#b8694d');p(-7,7+step,4,5,'#47312c');p(3,7-step,4,5,'#47312c');
      p(7,1,2,7,'#55402c');p(8,0,5,3,'#b68a50');p(9,-1,3,2,'#dfbd74');p(7,8,3,1,'#d9bf82');p(-5,3,3,3,'#563a37');p(2,3,3,3,'#563a37');p(-4,4,2,1,'#c69a60');p(3,4,2,1,'#c69a60');p(-3,-6,2,2,'#d9b76a');p(3,-6,2,2,'#d9b76a');p(-1,-1,2,1,'#f1c47b');
    }else if(enemy.kind==='sixSeven'){
      // Six Seven's hands alternate high and low as it winds up its wave attack.
      const gesture=Math.sin(enemy.animation*5),leftLift=Math.round(gesture*4),rightLift=Math.round(-gesture*4),glow=attack||stun;
      const pulse=glow ? .6+.4*Math.sin(enemy.animation*12) : .35,hands=glow&&pulse>.4?base.accent:'#a9f4e7';
      // Jagged crown, bright eyes, and a crooked grin make the face read at game scale.
      p(-6,-9,12,5,'#21182d');p(-5,-11,10,7,'#352653');p(-4,-10,2,2,'#9873c1');p(2,-11,2,2,'#9873c1');p(-3,-8,7,2,base.color);
      p(-4,-6,3,2,glow?'#fff2ae':'#9ef7ee');p(2,-6,3,2,glow?'#fff2ae':'#9ef7ee');p(-3,-4,2,1,'#25313a');p(2,-4,2,1,'#25313a');p(-2,-3,5,1,'#171724');p(-1,-2,1,1,'#f2c5a8');p(2,-2,1,1,'#f2c5a8');
      // Long sleeves and open palms keep the alternating Six Seven gesture clear.
      p(-8,-2,4,8,'#21182d');p(-7,-2+leftLift,3,7,'#624a93');p(-8,-3+leftLift,4,3,hands);p(-9,-4+leftLift,2,2,'#e7d6ac');p(-10,-2+leftLift,1,2,'#e7d6ac');p(-5,1+leftLift,2,2,base.accent);
      p(4,-2,4,8,'#21182d');p(5,-2+rightLift,3,7,'#624a93');p(5,-3+rightLift,4,3,hands);p(8,-4+rightLift,2,2,'#e7d6ac');p(9,-2+rightLift,1,2,'#e7d6ac');p(3,1+rightLift,2,2,base.accent);
      // Layered streetwear, a diagonal sash, and a pixel drawn 67 chest badge.
      p(-6,-1,12,11,'#21182d');p(-5,-1,10,10,'#392958');p(-4,0,2,7,'#68529a');p(3,0,2,7,'#281f42');p(-2,0,4,2,'#a78bd0');p(-4,7,8,2,'#171724');p(-5,3,10,1,'#e7bb68');p(3,2,2,5,'#4f9e9b');p(4,3,1,3,'#a7f3e3');
      // Six (left) and seven (right) in compact, readable pixel strokes.
      p(-3,1,2,1,'#e8d89c');p(-4,2,1,2,'#e8d89c');p(-3,3,2,1,'#fff0bd');p(-4,4,1,1,'#e8d89c');p(-3,4,2,1,'#e8d89c');
      p(0,1,3,1,'#aef5e9');p(2,2,1,1,'#aef5e9');p(1,3,1,1,'#d2fff3');p(1,4,1,1,'#aef5e9');p(1,5,1,1,'#aef5e9');
      p(-4,10,3,1,'#c7a5e5');p(2,10,3,1,'#c7a5e5');
      // Split boots and bright soles give the walk cycle a planted silhouette.
      p(-5,9+step,4,4,'#292038');p(2,9-step,4,4,'#292038');p(-5,11+step,3,1,'#a9f4e7');p(3,11-step,3,1,'#a9f4e7');p(-6,13+step,5,1,'#171724');p(2,13-step,5,1,'#171724');
      if(attack){const spark=Math.floor(enemy.animation*18)%2;p(-9,-6+leftLift,1,1,'#fff2ae');p(8,-6+rightLift,1,1,'#fff2ae');p(-10,-8+spark,1,1,base.accent);p(9,-8-spark,1,1,base.accent)}
    }else if(enemy.kind==='spider'){
      const swing=Math.round(Math.sin(enemy.animation*13)*2);
      for(let leg=0;leg<4;leg++){const side=leg<2?-1:1,row=leg%2,move=(row? -swing:swing)*(side<0?1:-1),sy=-4+row*6;p(side<0?-10+Math.max(0,-move):6+Math.max(0,move),sy+move,4,1,'#241c2b');p(side<0?-12+Math.max(0,-move):8+Math.max(0,move),sy+move+(row?2:-2),3,1,base.accent)}
      p(-6,-4,12,8,'#241b27');p(-5,-5,10,8,base.color);p(-4,-7,8,4,base.accent);p(-3,-2,2,2,'#fff0ec');p(2,-2,2,2,'#fff0ec');p(-2,-2,1,2,'#ff6477');p(3,-2,1,2,'#ff6477');p(-2,2,1,2,'#d9a5bf');p(1,2,1,2,'#d9a5bf');p(-3,4,2,1,'#d77c91');p(2,4,2,1,'#d77c91');p(-3,-5,1,1,'#f8c8d1');p(3,-5,1,1,'#f8c8d1');p(-1,0,2,2,'#793f5c');
    }else{
      // Dark mage: hood, face, layered robe and glowing staff.
      const glow=attack||stun;p(-6,-7,12,7,'#24202e');p(-5,-8,10,7,base.color);p(-3,-6,6,5,'#d4b68c');p(-2,-4,1,2,'#f0d0ff');p(2,-4,1,2,'#f0d0ff');p(-6,-1,12,9,'#30273f');p(-4,0,8,7,base.color);p(-2,1,4,5,'#413052');p(-5,7+step,4,5,'#282132');p(2,7-step,4,5,'#282132');
      p(7,-7,1,16,'#66482f');p(6,-8,3,3,glow?'#f0caff':'#8c69ac');p(7,-9,1,2,glow?'#fff3cc':base.accent);p(-1,2,2,2,glow?base.accent:'#9d73bb');p(-3,2,1,1,'#e4b7fa');p(2,4,1,1,'#a887ce');p(-2,7,4,1,'#c49a65');p(-4,5,1,2,'#e2ca90');p(3,5,1,2,'#e2ca90');p(7,7,2,1,'#b993d9');
    }
    if(stun){p(-7,-11,2,2,'#ffe99b');p(5,-12,2,2,'#ffe99b')}
    if(!dead){p(-8,-13,16,3,'#17171a');p(-7,-12,14,1,'#493d36');rect(x-7,y-11,14*Math.max(0,enemy.health/enemy.maxHealth),1,enemy.health/enemy.maxHealth<.3?'#e45650':'#a5d678');if(attack){p(-1,-17,2,3,base.accent);p(1,-15,2,1,base.accent)}}
    ctx.restore();
  }
  function drawCombatEffects(){
    for(const fx of combatEffects){const x=fx.x-camera.x,y=fx.y-camera.y,t=1-fx.life/fx.maxLife,fade=Math.max(0,fx.life/fx.maxLife);
      if(fx.kind==='sixSevenWave'){
        ctx.save();ctx.globalAlpha=fade;ctx.translate(x,y);ctx.rotate(Math.atan2(fx.fy,fx.fx));ctx.shadowColor=fx.color;ctx.shadowBlur=7;
        const reach=9+t*43;ctx.strokeStyle=fx.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,reach,-.48,.48);ctx.stroke();ctx.strokeStyle='#f5ffdc';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,reach-4,-.32,.32);ctx.stroke();ctx.fillStyle='#fff5bd';ctx.fillRect(Math.round(reach-1),-2,3,2);ctx.fillRect(Math.round(reach-1),1,3,2);ctx.restore();continue;
      }
      if(fx.kind==='knightSpin'){
        ctx.save();ctx.globalAlpha=fade;ctx.translate(x,y);ctx.rotate(t*Math.PI*2);ctx.shadowColor=fx.color;ctx.shadowBlur=8;
        ctx.strokeStyle='#f4d58d';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,12+t*10,-.9,2.1);ctx.stroke();
        ctx.strokeStyle='#fff1c2';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,16+t*8,.15,2.8);ctx.stroke();
        for(let i=0;i<4;i++){const a=i*Math.PI/2+t*2;ctx.fillStyle=i%2?'#fff3cf':'#d2a65d';ctx.fillRect(Math.round(Math.cos(a)*(18+t*8)),Math.round(Math.sin(a)*(18+t*8)),3,2)}ctx.restore();continue;
      }
      if(fx.kind==='knightGuard'){
        ctx.save();ctx.globalAlpha=fade;ctx.translate(x,y);const pulse=1+Math.sin(t*10)*1.5;ctx.shadowColor=fx.color;ctx.shadowBlur=9;
        ctx.strokeStyle='#b9ddf0';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,14+pulse,0,Math.PI*2);ctx.stroke();
        ctx.fillStyle='rgba(135,190,220,.16)';ctx.beginPath();ctx.moveTo(0,-11-pulse);ctx.lineTo(9,-7);ctx.lineTo(7,5);ctx.lineTo(0,11);ctx.lineTo(-7,5);ctx.lineTo(-9,-7);ctx.closePath();ctx.fill();
        ctx.strokeStyle='#effaff';ctx.lineWidth=1;ctx.stroke();ctx.fillStyle='#fff0bd';ctx.fillRect(-1,-5,2,10);ctx.fillRect(-4,-2,8,2);ctx.restore();continue;
      }
      if(fx.kind==='knightCharge'){
        ctx.save();ctx.globalAlpha=fade;ctx.translate(x,y);ctx.rotate(Math.atan2(fx.fy,fx.fx));ctx.shadowColor=fx.color;ctx.shadowBlur=8;
        for(let i=0;i<3;i++){const back=8+i*8+t*13;ctx.strokeStyle=i===0?'#fff0bd':'#d2a65d';ctx.lineWidth=i===0?2:1;ctx.beginPath();ctx.moveTo(-back,-7+i*3);ctx.lineTo(-back+5,0);ctx.lineTo(-back,7-i*3);ctx.stroke()}
        ctx.fillStyle='#fff3cf';ctx.fillRect(7,-2,5,4);ctx.restore();continue;
      }
      if(fx.kind==='knightShout'){
        ctx.save();ctx.globalAlpha=fade;ctx.translate(x,y);const radius=7+t*29;ctx.shadowColor=fx.color;ctx.shadowBlur=9;
        for(let ring=0;ring<2;ring++){ctx.strokeStyle=ring?'#fff0bd':'#c08d42';ctx.lineWidth=ring?1:2;ctx.beginPath();ctx.arc(0,0,radius-ring*5,ring?.25:0,Math.PI*2);ctx.stroke()}
        for(let i=0;i<8;i++){const a=i*Math.PI/4+t*.35,r=radius+3;ctx.save();ctx.rotate(a);ctx.fillStyle=i%2?'#f7df9f':'#fff4cf';ctx.fillRect(r,-1,4,2);ctx.restore()}ctx.restore();continue;
      }      if(fx.kind==='trap'){ctx.strokeStyle='#d8be74';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,8+t*12,0,Math.PI*2);ctx.stroke();continue}
      if(fx.kind==='bolt'){ctx.save();ctx.globalAlpha=fade;ctx.shadowColor=fx.color||'#d9a1ff';ctx.shadowBlur=9;ctx.strokeStyle=fx.color||'#efcaff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(fx.tx-camera.x,fx.ty-camera.y);ctx.stroke();ctx.fillStyle='#eafcff';ctx.fillRect(fx.tx-camera.x-2,fx.ty-camera.y-2,4,4);ctx.restore();continue}
      if(fx.kind==='slash'||fx.kind==='enemySlash'){
        const angle=Math.atan2(fx.fy,fx.fx),reach=fx.kind==='slash'?20:13,spread=(.75+t*.45)*(fx.kind==='slash'?1:.8);
        ctx.save();ctx.globalAlpha=fade;ctx.translate(x,y);ctx.rotate(angle);
        ctx.shadowColor=fx.color||'#ffe6a3';ctx.shadowBlur=8;ctx.strokeStyle=fx.color||'#fff0bd';ctx.lineWidth=fx.kind==='slash'?4:3;ctx.beginPath();ctx.arc(0,0,reach,-spread,spread);ctx.stroke();
        ctx.shadowBlur=0;ctx.strokeStyle='#fff8db';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,reach-2,-spread*.76,spread*.76);ctx.stroke();
        if(fx.kind==='slash'){ctx.strokeStyle='rgba(255,240,189,.7)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,reach+3,-spread*.55,spread*.55);ctx.stroke()}
        for(let i=0;i<3;i++){const a=(i-1)*.34;ctx.fillStyle=i===1?'#fff0b5':'#e5b970';ctx.fillRect(Math.round(Math.cos(a)*reach-1),Math.round(Math.sin(a)*reach-1),2,2)}ctx.restore();continue;
      }
      if(fx.kind==='arcane'){
        const px=x+(fx.tx-camera.x-x)*t,py=y+(fx.ty-camera.y-y)*t;
        ctx.save();ctx.globalAlpha=fade;ctx.translate(px,py);ctx.rotate(Math.atan2(fx.fy,fx.fx));ctx.shadowColor='#c893ff';ctx.shadowBlur=10;
        ctx.fillStyle='#d7a2ff';ctx.beginPath();ctx.moveTo(-3,-4);ctx.lineTo(5,0);ctx.lineTo(-3,4);ctx.lineTo(-1,0);ctx.closePath();ctx.fill();
        ctx.fillStyle='#fff1cb';ctx.fillRect(1,-1,3,2);ctx.fillStyle='#bb85ec';ctx.fillRect(-7,-2,2,2);ctx.fillRect(-10,1,2,2);
        ctx.globalAlpha=fade*.48;ctx.strokeStyle='#d5a2ff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(-14,0);ctx.stroke();ctx.restore();continue;
      }
      if(fx.kind==='arrow'){
        const px=x+(fx.tx-camera.x-x)*t,py=y+(fx.ty-camera.y-y)*t;
        ctx.save();ctx.globalAlpha=fade;ctx.translate(px,py);ctx.rotate(Math.atan2(fx.fy,fx.fx));ctx.shadowColor='#ffe6aa';ctx.shadowBlur=7;
        ctx.fillStyle='#f4dfab';ctx.fillRect(-2,-1,8,2);ctx.fillStyle='#9b7041';ctx.fillRect(-6,-1,4,2);ctx.fillStyle='#fff4d2';ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(4,-2);ctx.lineTo(4,2);ctx.fill();
        ctx.fillStyle='#c77c83';ctx.fillRect(-8,-3,2,2);ctx.fillRect(-8,2,2,2);ctx.restore();continue;
      }
      if(fx.kind==='mageBurst'){
        ctx.save();ctx.globalAlpha=fade;ctx.translate(x,y);const radius=4+t*18;ctx.shadowColor=fx.color;ctx.shadowBlur=12;
        ctx.fillStyle='rgba(177,107,235,.22)';ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle='#e9c5ff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,radius,-.2,Math.PI*1.65);ctx.stroke();
        ctx.strokeStyle='#a96be2';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,radius*.65,.5,Math.PI*1.8);ctx.stroke();
        for(let i=0;i<6;i++){const a=i*Math.PI/3+t*2;ctx.fillStyle=i%2?'#fff0ca':'#d9a0ff';ctx.fillRect(Math.round(Math.cos(a)*radius),Math.round(Math.sin(a)*radius),2,2)}ctx.restore();global.DungeonArt.drawMagicFire(ctx,x,y,game.time,fade);continue;
      }
      if(fx.kind==='mageNova'||fx.kind==='mageWard'){
        ctx.save();ctx.globalAlpha=fade;ctx.translate(x,y);const ward=fx.kind==='mageWard',radius=ward?10+Math.sin(t*12)*2:4+t*29;
        ctx.shadowColor=fx.color;ctx.shadowBlur=ward?11:8;ctx.strokeStyle=ward?'#dfc8ff':'#edcaff';ctx.lineWidth=ward?2:3;ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.stroke();
        ctx.strokeStyle=ward?'#9872d1':'#b47be6';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,radius*.72,Math.PI/5,Math.PI*1.7);ctx.stroke();
        for(let i=0;i<(ward?8:12);i++){const angle=i*Math.PI/(ward?4:6)+(ward?game.time*1.4:t*.8),r=radius+(ward?2:0);ctx.fillStyle=i%3?'#d8b0ff':'#fff1cb';ctx.fillRect(Math.round(Math.cos(angle)*r),Math.round(Math.sin(angle)*r),2,2)}
        if(ward){ctx.fillStyle='rgba(164,116,225,.12)';ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.fill()}ctx.restore();continue;
      }
      if(fx.kind==='mageBlink'){
        ctx.save();ctx.globalAlpha=fade;ctx.translate(x,y);ctx.rotate(t*2);ctx.shadowColor=fx.color;ctx.shadowBlur=9;ctx.strokeStyle='#d6acff';ctx.lineWidth=1;
        for(let i=0;i<4;i++){const a=i*Math.PI/2;ctx.beginPath();ctx.moveTo(Math.cos(a)*3,Math.sin(a)*3);ctx.lineTo(Math.cos(a)*(8+t*10),Math.sin(a)*(8+t*10));ctx.stroke();ctx.fillStyle='#fff0c9';ctx.fillRect(Math.round(Math.cos(a)*(7+t*8)),Math.round(Math.sin(a)*(7+t*8)),2,2)}ctx.restore();continue;
      }
      if(fx.kind==='arrowPierce'||fx.kind==='arrowRain'){
        const px=x+(fx.tx-camera.x-x)*t,py=y+(fx.ty-camera.y-y)*t,angle=Math.atan2(fx.ty-fx.y,fx.tx-fx.x);
        ctx.save();ctx.globalAlpha=fade;ctx.translate(px,py);ctx.rotate(angle);ctx.shadowColor='#ffe6aa';ctx.shadowBlur=6;
        ctx.fillStyle='#f5e4bc';ctx.fillRect(-4,-1,9,2);ctx.fillStyle='#9a6d3b';ctx.fillRect(-8,-1,5,2);
        ctx.fillStyle='#fff5d8';ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(4,-2);ctx.lineTo(4,2);ctx.fill();ctx.fillStyle='#b97880';ctx.fillRect(-8,-2,2,1);ctx.fillRect(-8,1,2,1);
        ctx.globalAlpha=fade*.4;ctx.strokeStyle='#e7cb90';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(-15,0);ctx.stroke();ctx.restore();continue;
      }
      if(fx.kind==='archerTrap'){
        ctx.save();ctx.globalAlpha=fade;ctx.translate(x,y);ctx.strokeStyle='#e2bd75';ctx.shadowColor='#d8a859';ctx.shadowBlur=5;ctx.lineWidth=1;
        const radius=5+t*10;ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.stroke();
        for(let i=0;i<8;i++){const a=i*Math.PI/4+t*.25;ctx.save();ctx.rotate(a);ctx.fillStyle=i%2?'#b7884f':'#f0d89b';ctx.fillRect(radius-1,-1,4,2);ctx.restore()}
        ctx.fillStyle='#eee0bc';ctx.fillRect(-2,-2,4,4);ctx.restore();continue;
      }
      if(fx.kind==='archerDodge'){
        ctx.save();ctx.globalAlpha=fade*.8;ctx.translate(x-fx.fx*t*18,y-fx.fy*t*18);ctx.rotate(Math.atan2(fx.fy,fx.fx));
        ctx.strokeStyle='#b9e6a1';ctx.shadowColor='#a7da91';ctx.shadowBlur=8;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-12,-5);ctx.lineTo(5,-5);ctx.moveTo(-14,0);ctx.lineTo(8,0);ctx.moveTo(-12,5);ctx.lineTo(5,5);ctx.stroke();
        ctx.fillStyle='#f3e3b4';ctx.fillRect(7,-1,4,2);ctx.restore();continue;
      }
      if(fx.kind==='shot'){ctx.save();ctx.globalAlpha=fade;ctx.strokeStyle='#e0cbff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+fx.fx*16,y+fx.fy*16);ctx.stroke();ctx.restore();continue}
      ctx.globalAlpha=fade;ctx.fillStyle=fx.color;ctx.font='bold 7px monospace';ctx.textAlign='center';ctx.fillText(fx.text,x,y-t*12);ctx.globalAlpha=1;
    }
  }
  function drawPlayer(x,y){ctx.save();if(player.invulnerable>0&&Math.floor(game.time*24)%2===0)ctx.globalAlpha=.5;const moving=keys.has('w')||keys.has('a')||keys.has('s')||keys.has('d')||keys.has('arrowup')||keys.has('arrowdown')||keys.has('arrowleft')||keys.has('arrowright');const pose=playerAttackTimer>0?'attack':player.invulnerable>.48?'hurt':moving?'walk':'idle';const attackProgress=playerAttackTimer>0?1-playerAttackTimer/playerAttackDuration:0;global.DungeonArt.hero(ctx,x,y,game.player&&game.player.id||'knight',pose,game.time,player.facing,attackProgress);ctx.restore()}
  function drawScene(){if(game.playing||game.networkChallengeActive||game.shopOpen){drawDungeon(game.time);return}rect(0,0,game.width,game.height,'#19151d');rect(12,18,296,137,'#2a252e');rect(21,29,278,118,'#17141b');rect(42,31,236,10,'#4b4143');for(let x=0;x<320;x+=20)rect(x,0,18,7,'#39313a');rect(0,151,320,29,'#211c22');const flicker=Math.floor(Math.sin(game.time*5)*2);[[49,78],[268,78]].forEach(([x,y])=>{rect(x-3,y+14,7,16,'#30252a');rect(x-1,y+9,3,8,'#c77b35');rect(x-2,y+7+flicker,5,4,'#f5c76c');rect(x,y+5+flicker,2,3,'#fff0a6')});game.systems.forEach(system=>system.render&&system.render(ctx,game))}
  function drawHeroSprite(target,kind){if(!target)return;const sprite=target.getContext('2d');sprite.imageSmoothingEnabled=false;sprite.clearRect(0,0,target.width,target.height);const u=8,px=(x,y,w,h,color)=>{sprite.fillStyle=color;sprite.fillRect(x*u,y*u,w*u,h*u)};if(kind==='knight'){px(4,1,4,1,'#777b82');px(3,2,6,2,'#aeb4ba');px(4,3,4,1,'#34333c');px(5,3,2,1,'#f0c56b');px(3,5,6,4,'#9ca5ae');px(2,5,2,3,'#737d89');px(8,5,2,3,'#737d89');px(4,5,4,3,'#536b7c');px(5,6,2,2,'#d9bd88');px(3,9,6,1,'#a8854f');px(3,10,2,2,'#737d89');px(7,10,2,2,'#737d89');px(2,12,3,1,'#55463f');px(7,12,3,1,'#55463f');px(10,4,1,6,'#d7dce0');px(9,3,3,1,'#c3914c');px(10,10,1,2,'#785331')}else if(kind==='mage'){px(3,2,6,1,'#4a376f');px(4,1,4,2,'#7654a6');px(5,0,2,2,'#bba0e4');px(4,3,4,2,'#e5bd91');px(4,4,1,1,'#31283a');px(7,4,1,1,'#31283a');px(2,6,8,5,'#513e78');px(3,6,6,4,'#8064ac');px(5,6,2,4,'#d6c0f1');px(4,10,4,1,'#bd9a56');px(3,11,2,2,'#4d3b70');px(7,11,2,2,'#4d3b70');px(10,3,1,10,'#805d3d');px(9,2,3,2,'#d4a75f');px(10,1,1,1,'#fff0ac');px(9,5,3,1,'#b89bea')}else{px(3,2,6,1,'#355b43');px(3,3,6,1,'#4d7950');px(4,3,4,2,'#e2b78a');px(4,4,1,1,'#302c32');px(7,4,1,1,'#302c32');px(2,6,8,4,'#4f7950');px(3,6,6,4,'#739153');px(5,6,2,4,'#d5c08b');px(3,10,2,2,'#526b50');px(7,10,2,2,'#526b50');px(2,12,3,1,'#5b4537');px(7,12,3,1,'#5b4537');px(10,3,1,10,'#76573b');px(8,3,1,1,'#d6c18b');px(9,2,2,1,'#d6c18b');px(8,1,2,1,'#d6c18b');px(7,0,2,1,'#d6c18b');px(6,0,1,1,'#b8c8a0')}}
  function resize(){const box=canvas.getBoundingClientRect(),dpr=Math.min(global.devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(box.width*dpr));canvas.height=Math.max(1,Math.round(box.height*dpr));ctx.imageSmoothingEnabled=false;ctx.setTransform(canvas.width/game.width,0,0,canvas.height/game.height,0,0);drawScene()}
  game.drawMinimap=function(){
    const scale=Math.min((minimapCanvas.width-4)/MAP_W,(minimapCanvas.height-4)/MAP_H),offsetX=(minimapCanvas.width-MAP_W*scale)/2,offsetY=(minimapCanvas.height-MAP_H*scale)/2;
    minimapCtx.clearRect(0,0,minimapCanvas.width,minimapCanvas.height);minimapCtx.fillStyle='#100d13';minimapCtx.fillRect(0,0,minimapCanvas.width,minimapCanvas.height);
    for(let y=0;y<MAP_H;y++)for(let x=0;x<MAP_W;x++)if(explored[y]&&explored[y][x]){minimapCtx.fillStyle=map[y][x]===1?'#4a4143':map[y][x]===2?'#b18b58':map[y][x]===8?'#e4ad4c':'#b6a98e';minimapCtx.fillRect(offsetX+x*scale,offsetY+y*scale,Math.ceil(scale),Math.ceil(scale))}
    const marker=(x,y,color,size=4)=>{const cx=offsetX+(x+.5)*scale,cy=offsetY+(y+.5)*scale;minimapCtx.fillStyle='#17121a';minimapCtx.fillRect(Math.round(cx-size/2)-1,Math.round(cy-size/2)-1,size+2,size+2);minimapCtx.fillStyle=color;minimapCtx.fillRect(Math.round(cx-size/2),Math.round(cy-size/2),size,size)};
    for(let y=0;y<MAP_H;y++)for(let x=0;x<MAP_W;x++)if(explored[y]&&explored[y][x]){const tile=map[y][x];if(tile===5)marker(x,y,'#ffd56f');else if(tile===6)marker(x,y,'#9a8461',3);else if(tile===4)marker(x,y,'#8be7ba',5);else if(tile===8)marker(x,y,'#e8a94f',5);else if(tile===7)marker(x,y,'#d78aff',4)}
    minimapCtx.fillStyle='#fff2a8';const px=offsetX+(Math.floor(player.x/TILE)+.5)*scale,py=offsetY+(Math.floor(player.y/TILE)+.5)*scale;minimapCtx.fillRect(Math.round(px-2),Math.round(py-2),4,4);
    minimapCtx.strokeStyle='#d3af71';minimapCtx.lineWidth=1;minimapCtx.strokeRect(.5,.5,minimapCanvas.width-1,minimapCanvas.height-1)
  };
  function frame(now){if(!game.running)return;const dt=Math.min(.05,Math.max(0,(now-(game.lastFrame||now))/1000));game.lastFrame=now;game.time=now/1000;update(dt);drawScene();if(game.playing)game.drawMinimap();global.requestAnimationFrame(frame)}
  game.startDungeon=function(character,state){game.networkKnowledge=state&&state.networkKnowledge?{...state.networkKnowledge}:{};restoringRun=!!state;game.seed=state&&Number.isFinite(state.seed)?state.seed:randomSeed();game.floor=state&&Number.isFinite(state.floor)?Math.max(1,state.floor):1;game.inventory=state&&Array.isArray(state.inventory)?state.inventory.slice():[];game.player={...(character||game.player||{id:'knight'})};player.maxHealth=state&&Number.isFinite(state.maxHealth)?state.maxHealth:(game.player.health||100);player.maxMana=state&&Number.isFinite(state.maxMana)?state.maxMana:(game.player.mana||20);game.player.health=player.maxHealth;game.player.mana=player.maxMana;if(state&&Number.isFinite(state.attack))game.player.attack=state.attack;player.health=state&&Number.isFinite(state.health)?Math.min(player.maxHealth,state.health):player.maxHealth;player.mana=state&&Number.isFinite(state.mana)?Math.min(player.maxMana,state.mana):player.maxMana;player.xp=state&&Number.isFinite(state.xp)?state.xp:0;player.level=state&&Number.isFinite(state.level)?state.level:1;player.invulnerable=0;attackCooldown=0;defenseCooldown=0;guardTimer=0;skillCooldowns=[0,0,0,0];dodgeCooldown=0;dodgeTimer=0;game.playing=true;generateFloor();if(state&&typeof state.tookDamageThisFloor==='boolean')tookDamageThisFloor=state.tookDamageThisFloor;if(state&&Array.isArray(state.enemies))game.enemies=state.enemies.filter(enemy=>enemy&&ENEMY_TYPES[enemy.kind]).map(enemy=>({...enemy,home:{...enemy.home}}));if(state&&Array.isArray(state.explored)&&state.explored.length===MAP_H)explored=state.explored.map(row=>Array.isArray(row)&&row.length===MAP_W?row.map(Boolean):Array(MAP_W).fill(false));if(state&&Array.isArray(state.openedChests)){openedChests=state.openedChests.map(chest=>chest.slice());for(const [x,y] of openedChests)if(map[y]&&map[y][x]===5)map[y][x]=6}if(state&&state.position&&Number.isFinite(state.position.x)&&Number.isFinite(state.position.y)&&!solidAt(state.position.x-player.radius,state.position.y-player.radius)&&!solidAt(state.position.x+player.radius,state.position.y+player.radius)){player.x=state.position.x;player.y=state.position.y;reveal()}keys.clear();game.lastFrame=0;restoringRun=false;game.onFloorChange&&game.onFloorChange(game.floor);notifyPlayer();return player};
  game.getShopCatalog=()=>SHOP_CATALOG.map(entry=>({...entry,rarityName:RARITIES[entry.rarity].name}));
  game.purchaseShopItem=index=>{const entry=SHOP_CATALOG[index];if(!entry)return{ok:false,reason:'invalid'};const gold=game.inventoryGold||0;if(gold<entry.price)return{ok:false,reason:'funds',price:entry.price,gold};const item=entry.type==='consumable'?makePotion(entry.effect):makeEquipment(entry.slot,entry.rarity);game.inventoryGold=gold-entry.price;game.inventory.push(item);notifyPlayer();game.onInventoryChanged&&game.onInventoryChanged();game.onWorldChanged&&game.onWorldChanged();game.onMessage&&game.onMessage(item.name+' comprado por '+entry.price+' ouro.');return{ok:true,item,gold:game.inventoryGold}};
  game.advanceFloor=advanceFloor;game.resumeDungeon=()=>{game.playing=true;keys.clear();game.lastFrame=0;reveal()};game.stopDungeon=()=>{game.playing=false;keys.clear()};game.getPosition=()=>({x:player.x,y:player.y,floor:game.floor});game.isSolid=solidAt;game.getRunState=()=>({networkKnowledge:{...game.networkKnowledge},seed:game.seed,floor:game.floor,tookDamageThisFloor,position:{x:player.x,y:player.y},inventory:game.inventory.slice(),health:player.health,maxHealth:player.maxHealth,mana:player.mana,maxMana:player.maxMana,xp:player.xp,totalXp:totalExperience(),level:player.level,attack:game.player&&game.player.attack,enemies:game.enemies.map(enemy=>({...enemy,home:{...enemy.home}})),openedChests:openedChests.map(chest=>chest.slice())});game.getDungeonSnapshot=()=>({seed:game.seed,floor:game.floor,map:map.map(row=>row.slice()),rooms:game.rooms.map(room=>({...room})),stairs:{...game.stairs},inventory:game.inventory.slice()});game.enemyTypes=ENEMY_TYPES;game.abilities=ABILITIES;game.attack=attack;game.useAbility=castSkill;game.dodge=dodge;game.registerSystem=system=>{if(system&&game.systems.indexOf(system)===-1)game.systems.push(system);return system};game.pause=()=>{game.running=false};game.resume=()=>{if(!game.running){game.running=true;game.lastFrame=0;global.requestAnimationFrame(frame)}};
  global.addEventListener('keydown',event=>{const key=event.key.toLowerCase();if(!game.playing)return;if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','e',' ','1','2','3','4','f','h',game.attackKey].includes(key)){event.preventDefault();if(key==='e'&&!event.repeat)interact();else if(key===' '&&!event.repeat)dodge();else if(key==='f'&&!event.repeat)defend();else if(key==='h'&&!event.repeat)usePotionHotkey();else if(key===game.attackKey&&!event.repeat)attack();else if(/^[1-4]$/.test(key)&&!event.repeat)castSkill(Number(key)-1);else keys.add(key)}});global.addEventListener('keyup',event=>keys.delete(event.key.toLowerCase()));global.addEventListener('blur',()=>keys.clear());
  canvas.addEventListener('pointermove',event=>{if(!game.playing||!['archer','knight'].includes(game.player?.id))return;const box=canvas.getBoundingClientRect(),cx=(event.clientX-box.left)*game.width/box.width,cy=(event.clientY-box.top)*game.height/box.height,dx=cx+camera.x-player.x,dy=cy+camera.y-player.y,length=Math.hypot(dx,dy);if(length>0){archerAim={x:dx/length,y:dy/length};warriorAim={x:dx/length,y:dy/length};if(Math.abs(dx)>Math.abs(dy))player.facing=dx<0?'left':'right';else player.facing=dy<0?'up':'down'}});
  canvas.addEventListener('click',event=>{if(!game.playing)return;const box=canvas.getBoundingClientRect(),cx=(event.clientX-box.left)*game.width/box.width,cy=(event.clientY-box.top)*game.height/box.height,dx=cx+camera.x-player.x,dy=cy+camera.y-player.y;if(Math.hypot(dx,dy)>0){const length=Math.hypot(dx,dy);mageAim={x:dx/length,y:dy/length};archerAim={x:dx/length,y:dy/length};warriorAim={x:dx/length,y:dy/length};if(Math.abs(dx)>Math.abs(dy))player.facing=dx<0?'left':'right';else player.facing=dy<0?'up':'down'}attack()});
  game.startDungeon=function(character,state){game.networkKnowledge=state&&state.networkKnowledge?{...state.networkKnowledge}:{};game.inventoryGold=state&&Number.isFinite(state.inventoryGold)?Math.max(0,Math.floor(state.inventoryGold)):0;restoringRun=!!state;game.seed=state&&Number.isFinite(state.seed)?state.seed:randomSeed();game.floor=state&&Number.isFinite(state.floor)?Math.max(1,state.floor):1;game.player={...(character||game.player||{id:'knight'})};baseStats=state&&state.baseStats?{...state.baseStats}:{health:state&&state.maxHealth||game.player.health||100,mana:state&&state.maxMana||game.player.mana||20,attack:state&&state.attack||game.player.attack||10,defense:game.player.defense||0};attributes=state&&state.attributes?{strength:0,vitality:0,intellect:0,dexterity:0,...state.attributes}:{strength:0,vitality:0,intellect:0,dexterity:0};attributePoints=state&&Number.isFinite(state.attributePoints)?state.attributePoints:0;skillPoints=state&&Number.isFinite(state.skillPoints)?state.skillPoints:0;unlockedSkills=state&&Array.isArray(state.unlockedSkills)?state.unlockedSkills.slice(0,4):state?[true,true,true,true]:[true,false,false,false];while(unlockedSkills.length<4)unlockedSkills.push(false);equipment=state&&state.equipment?{weapon:null,armor:null,shield:null,accessory:null,...state.equipment}:{weapon:null,armor:null,shield:null,accessory:null};game.inventory=state&&Array.isArray(state.inventory)?state.inventory.map(normalizeItem):[];groundItems=[];game.floor=state&&Number.isFinite(state.floor)?Math.max(1,state.floor):1;player.level=state&&Number.isFinite(state.level)?state.level:1;player.xp=state&&Number.isFinite(state.xp)?state.xp:0;player.maxHealth=0;player.maxMana=0;recomputeStats(false);player.health=state&&Number.isFinite(state.health)?Math.min(player.maxHealth,state.health):player.maxHealth;player.mana=state&&Number.isFinite(state.mana)?Math.min(player.maxMana,state.mana):player.maxMana;player.invulnerable=0;skillCooldowns=state&&Array.isArray(state.skillCooldowns)?state.skillCooldowns.slice(0,4):[0,0,0,0];while(skillCooldowns.length<4)skillCooldowns.push(0);attackCooldown=0;dodgeCooldown=state&&Number.isFinite(state.dodgeCooldown)?state.dodgeCooldown:0;dodgeTimer=0;game.inventory=game.inventory;game.playing=true;generateFloor();if(state&&typeof state.tookDamageThisFloor==='boolean')tookDamageThisFloor=state.tookDamageThisFloor;if(state&&Array.isArray(state.enemies))game.enemies=state.enemies.filter(enemy=>enemy&&ENEMY_TYPES[enemy.kind]).map(enemy=>({...enemy,home:{...enemy.home}}));if(state&&Array.isArray(state.explored)&&state.explored.length===MAP_H)explored=state.explored.map(row=>Array.isArray(row)&&row.length===MAP_W?row.map(Boolean):Array(MAP_W).fill(false));if(state&&Array.isArray(state.openedChests)){openedChests=state.openedChests.map(chest=>chest.slice());for(const [x,y] of openedChests)if(map[y]&&map[y][x]===5)map[y][x]=6}if(state&&Array.isArray(state.groundItems))groundItems=state.groundItems.map(drop=>({...drop,item:normalizeItem(drop.item)}));if(state&&state.position&&Number.isFinite(state.position.x)&&Number.isFinite(state.position.y)&&!solidAt(state.position.x-player.radius,state.position.y-player.radius)&&!solidAt(state.position.x+player.radius,state.position.y+player.radius)){player.x=state.position.x;player.y=state.position.y;reveal()}keys.clear();game.lastFrame=0;restoringRun=false;game.onFloorChange&&game.onFloorChange(game.floor);notifyPlayer();game.onInventoryChanged&&game.onInventoryChanged();return player};
  // XP acumulado usa os mesmos limites da progressao existente (nivel * 40).
  function totalExperience(){return player.xp+20*player.level*(player.level-1)}
  function loseExperience(amount){
    const previousTotal=totalExperience(),total=Math.max(0,previousTotal-amount);
    let remaining=total,level=1;
    while(remaining>=level*40){remaining-=level*40;level++}
    const lostLevels=Math.max(0,player.level-level);
    if(lostLevels){
      baseStats.health=Math.max(1,baseStats.health-lostLevels*8);
      baseStats.mana=Math.max(0,baseStats.mana-lostLevels*5);
      baseStats.attack=Math.max(1,baseStats.attack-lostLevels*2);
      attributePoints=Math.max(0,attributePoints-lostLevels*3);
      skillPoints=Math.max(0,skillPoints-lostLevels);
    }
    player.level=level;player.xp=remaining;recomputeStats(false);
    return{lost:previousTotal-total,levels:lostLevels,level};
  }
  function spawnElitePunishment(){
    const originX=Math.floor(player.x/TILE),originY=Math.floor(player.y/TILE),candidates=[];
    for(let radius=2;radius<=5;radius++)for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++)if(Math.abs(dx)+Math.abs(dy)===radius)candidates.push({x:originX+dx,y:originY+dy});
    for(let i=candidates.length-1;i>0;i--){const j=randInt(0,i);[candidates[i],candidates[j]]=[candidates[j],candidates[i]]}
    const spot=candidates.find(({x,y})=>x>0&&y>0&&x<MAP_W-1&&y<MAP_H-1&&map[y][x]===0&&clearShot(player.x,player.y,x*TILE+8,y*TILE+8)&&!game.enemies.some(enemy=>enemy.state!=='dead'&&Math.hypot(enemy.x/TILE-x,enemy.y/TILE-y)<1.5));
    if(!spot)return false;
    const kinds=Object.keys(ENEMY_TYPES).filter(kind=>kind!=="skeletonKing"),kind=kinds[randInt(0,kinds.length-1)],base=ENEMY_TYPES[kind],scale=1+Math.min(game.floor-1,20)*.12,x=spot.x*TILE+8,y=spot.y*TILE+8,home=game.rooms.find(room=>roomContains(room,spot.x,spot.y))||game.rooms[0];
    game.enemies.push({id:'elite-'+Date.now().toString(36)+'-'+randInt(0,9999),kind,name:'Elite '+base.name,elite:true,x,y,home:{...home},radius:kind==='spider'?7:6,maxHealth:Math.round(base.health*(2.5+scale)),health:Math.round(base.health*(2.5+scale)),damage:Math.round(base.damage*1.65),speed:base.speed*1.12,range:base.range,detect:320,ai:base.ai,xp:base.xp*3,state:'chase',facing:'down',moveDirection:'down',motion:'idle',animationSpeed:8,walkFrame:0,walkAnimationTimer:0,patrolX:x,patrolY:y,patrolTimer:1,attackTimer:.4,animation:random()*6,hitFlash:0,deathTimer:0,stun:0});
    return true;
  }
  game.applyChestFailurePenalty=function(){
    const choice=randInt(0,2);let result;
    if(choice===0){
      if(totalExperience()===0){const spawned=spawnElitePunishment();result=spawned?{type:'elite',message:'Um monstro de elite surgiu para atacar você.'}:{type:'floor-reset',message:'A masmorra se refez: você voltou ao primeiro andar.'};if(!spawned){game.floor=1;generateFloor()}}
      else{const loss=loseExperience(randInt(20,Math.max(40,player.level*40)));result={type:'xp',message:`Você perdeu ${loss.lost} XP${loss.levels?` e regrediu para o nível ${loss.level}.`:'.'}`}}
    }else if(choice===1){
      if(spawnElitePunishment())result={type:'elite',message:'Um monstro de elite surgiu e está caçando você.'};
      else if(totalExperience()>0){const loss=loseExperience(randInt(20,Math.max(40,player.level*40)));result={type:'xp',message:`Não havia espaço para o elite; você perdeu ${loss.lost} XP${loss.levels?` e regrediu para o nível ${loss.level}.`:'.'}`}}
      else{game.floor=1;generateFloor();result={type:'floor-reset',message:'A masmorra se refez: você voltou ao primeiro andar.'}}
    }else{
      game.floor=1;generateFloor();result={type:'floor-reset',message:'A masmorra se refez: você voltou ao primeiro andar.'};
    }
    notifyPlayer();game.onWorldChanged&&game.onWorldChanged();game.onMessage&&game.onMessage(result.message);return result;
  };
  // Reutiliza a progressão de combate e o saldo já salvo na aventura.
  game.rewardCorrectAnswer=function(chestId,questionId=null){
    if(typeof chestId!=='string'||!chestId)return false;
    const knowledge=game.networkKnowledge;
    const rewarded=knowledge.rewardedChests||{};
    if(Object.prototype.hasOwnProperty.call(rewarded,chestId))return false;
    knowledge.rewardedChests={...rewarded,[chestId]:{questionId}};
    game.inventoryGold=(game.inventoryGold||0)+20;
    addExperience(50);
    game.onWorldChanged&&game.onWorldChanged();
    return true;
  };
  game.getRunState=()=>({networkKnowledge:{...game.networkKnowledge},seed:game.seed,floor:game.floor,tookDamageThisFloor,position:{x:player.x,y:player.y},inventory:game.inventory.map(item=>({...item,stats:item.stats?{...item.stats}:undefined})),groundItems:groundItems.map(drop=>({...drop,item:{...drop.item,stats:drop.item.stats?{...drop.item.stats}:undefined}})),explored:explored.map(row=>row.slice()),equipment:Object.fromEntries(Object.entries(equipment).map(([slot,item])=>[slot,item?{...item,stats:item.stats?{...item.stats}:undefined}:null])),baseStats:{...baseStats},attributes:{...attributes},attributePoints,skillPoints,unlockedSkills:unlockedSkills.slice(),skillCooldowns:skillCooldowns.slice(),dodgeCooldown,inventoryGold:game.inventoryGold||0,health:player.health,maxHealth:player.maxHealth,mana:player.mana,maxMana:player.maxMana,xp:player.xp,totalXp:totalExperience(),level:player.level,attack:game.player&&game.player.attack,enemies:game.enemies.map(enemy=>({...enemy,home:{...enemy.home}})),openedChests:openedChests.map(chest=>chest.slice())});
  game.allocateAttribute=allocateAttribute;game.unlockSkill=unlockSkill;game.useInventoryItem=useInventoryItem;game.equipInventoryItem=equipInventoryItem;game.unequipItem=unequipItem;game.getProgression=()=>({classId:game.player&&game.player.id,level:player.level,xp:player.xp,nextXp:player.level*40,attributePoints,skillPoints,attributes:{...attributes},baseStats:{...baseStats},attack:game.player&&game.player.attack,defense:game.player&&game.player.defense,unlockedSkills:unlockedSkills.slice(),cooldowns:skillCooldowns.slice(),equipment:{...equipment}});game.rarities=RARITIES;game.skillDescriptions=SKILL_DESCRIPTIONS;
  game.useAbility=index=>{if(!unlockedSkills[index]){game.onMessage&&game.onMessage('Desbloqueie essa habilidade na árvore de talentos.');return false}castSkill(index);return true};
  game.registerSystem({update:updateTraps});
  game.registerSystem({render(){if(!game.playing)return;for(const drop of groundItems){const tx=Math.floor(drop.x/TILE),ty=Math.floor(drop.y/TILE);if(!explored[ty]||!explored[ty][tx]||Math.hypot(drop.x-player.x,drop.y-player.y)>140)continue;drawGroundDrop(drop)}}});
  global.addEventListener('keydown',event=>{const key=event.key.toLowerCase();if(game.playing&&/^[1-4]$/.test(key)&&!unlockedSkills[Number(key)-1]){event.preventDefault();event.stopImmediatePropagation();game.onMessage&&game.onMessage('Desbloqueie essa habilidade na árvore de talentos.')}},true);
  drawHeroSprite(document.getElementById('knightSprite'),'knight');drawHeroSprite(document.getElementById('mageSprite'),'mage');drawHeroSprite(document.getElementById('archerSprite'),'archer');global.addEventListener('resize',resize);resize();global.requestAnimationFrame(frame);global.DungeonGame=game;
})(window);
