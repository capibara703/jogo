/* Arte procedural da cripta. Coordenadas e colisões pertencem ao game.js. */
(function(global){
  'use strict';
  const cache=new Map();
  const atlasImage=new Image(),fireSheet=new Image(),heroSheet=new Image(),scenerySheet=new Image();let atlasCanvas=null;
  atlasImage.onload=()=>{atlasCanvas=document.createElement('canvas');atlasCanvas.width=atlasImage.naturalWidth;atlasCanvas.height=atlasImage.naturalHeight;atlasCanvas.getContext('2d').drawImage(atlasImage,0,0)};
  atlasImage.src='assets/atlas-masmorra.png?v=texture-fix-1';
  fireSheet.src='assets/sprites-tochas-fogo.png?v=fire-animation-1';
  heroSheet.onload=()=>['knight','mage','archer'].forEach(drawHeroPortraitFromSheet);
  heroSheet.src='assets/sprites-personagens-rpg.png?v=hero-sprites-1';
  scenerySheet.src='assets/sprites-cenarios-masmorra.png?v=scenery-1';
  const atlasSprites={
    floors:[[20,62,110,120],[20,62,110,120],[20,62,110,120],[20,62,110,120],[384,62,111,120],[20,62,110,120],[20,62,110,120],[20,62,110,120]],
    wall:[505,62,125,120],edge:[505,62,125,120],obstacle:[525,275,100,160],chest:[1238,315,84,122],open:[1335,315,84,122],torch:[946,286,69,122],stairs:[1070,715,112,150],trapSpikes:[754,522,130,103],trapRing:[896,526,110,100],trapPlate:[1018,526,94,94]
  };
  const scenerySprites={
    redBanner:[16,261,96,138,15,23,-0.5,-7],cage:[221,235,76,166,17,25,-.5,-9],statue:[306,250,74,151,17,24,-.5,-8],hoodedStatue:[383,249,81,153,17,24,-.5,-8],gargoyle:[475,257,82,144,18,23,-1,-7],pillar:[576,251,66,149,14,25,1,-9],
    stonePile:[18,467,91,111,22,20,-3,-4],debris:[142,495,77,84,22,18,-3,-2],bones:[245,495,48,63,18,13,-1,2],redMushrooms:[374,466,58,94,13,18,1,-2],purpleMushrooms:[458,471,50,46,14,16,1,0],web:[532,472,84,88,20,20,-2,-2],barrel:[1271,278,57,123,14,20,1,-4],shelf:[1445,276,75,125,17,21,-.5,-5],portalSigil:[1212,468,107,110,16,16,0,0]
  };
  function drawAtlasSprite(ctx,kind,sx,sy,variant=0){if(!atlasCanvas)return false;let source;if(kind==='floor'||kind==='passage')source=atlasSprites.floors[variant%atlasSprites.floors.length];else source=atlasSprites[kind];if(!source)return false;ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(atlasCanvas,source[0],source[1],source[2],source[3],Math.floor(sx),Math.floor(sy),16,16);ctx.restore();return true}
  function drawScenery(ctx,kind,x,y,alpha=1){if(!scenerySheet.complete||!scenerySheet.naturalWidth)return false;const source=scenerySprites[kind];if(!source)return false;ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha=alpha;ctx.drawImage(scenerySheet,source[0],source[1],source[2],source[3],Math.floor(x+source[6]),Math.floor(y+source[7]),source[4],source[5]);ctx.restore();return true}
  function drawAtlasTorch(ctx,x,y,time,seed){if(!fireSheet.complete||!fireSheet.naturalWidth)return false;const frame=Math.floor((time*8+seed)%6),flameCenters=[28,30,30,31.5,34.5,38],flameX=x+8-flameCenters[frame]*14/58;ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(fireSheet,1416,245,50,63,Math.floor(x+1),Math.floor(y+2),14,14);ctx.drawImage(fireSheet,28+frame*68,196,58,50,Math.floor(flameX),Math.floor(y-12),14,14);ctx.restore();return true}
  function drawMagicFire(ctx,x,y,time,alpha=1){if(!fireSheet.complete||!fireSheet.naturalWidth)return false;const frame=Math.floor(time*10)%3;ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha=alpha;ctx.drawImage(fireSheet,1245+frame*92,860,80,115,Math.floor(x-14),Math.floor(y-18),28,34);ctx.restore();return true}
  const heroFrames={knight:{rows:[78,174,266],height:86,walk:[410,472,540,610,677],attack:[758,844,930,1006],attackWidth:76},mage:{rows:[428,524,616],height:86,walk:[411,475,541,610,674],attack:[766,839,930,1003],attackWidth:74},archer:{rows:[768,849,928],height:78,walk:[413,482,545,613,679],attack:[763,850,930,1016],attackWidth:78}};
  function heroSource(classId,pose,time,facing,progress){const config=heroFrames[classId]||heroFrames.knight,row=facing==='up'?2:facing==='down'?0:1;let x=210,width=58;if(pose==='walk')x=config.walk[Math.floor(time*10)%config.walk.length];else if(pose==='attack'){x=config.attack[Math.min(3,Math.floor(Math.max(0,Math.min(1,progress))*4))];width=config.attackWidth}else if(pose==='hurt')x=1115;else x=210+(Math.floor(time*3)%3)*68;return{x,y:config.rows[row],width,height:config.height,flip:facing==='left'}}
  function drawHeroPortraitFromSheet(classId){if(!heroSheet.complete||!heroSheet.naturalWidth)return;const target=document.getElementById(classId+'Sprite');if(!target)return;const portrait=target.getContext('2d'),frame=heroSource(classId,'idle',.3,'down',0);portrait.clearRect(0,0,target.width,target.height);portrait.imageSmoothingEnabled=false;portrait.drawImage(heroSheet,frame.x,frame.y,frame.width,frame.height,12,3,72,106)}
  function drawSheetHero(ctx,x,y,classId,pose,time,facing,progress){if(!heroSheet.complete||!heroSheet.naturalWidth)return false;const frame=heroSource(classId,pose,time,facing,progress);ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(Math.round(x),Math.round(y));if(frame.flip)ctx.scale(-1,1);ctx.drawImage(heroSheet,frame.x,frame.y,frame.width,frame.height,-8,-14,16,22);ctx.restore();return true}
  const hash=(x,y)=>((Math.imul(x+17,374761393)^Math.imul(y+31,668265263))>>>0);
  function sprite(kind,variant){
    const key=kind+':'+variant;
    if(cache.has(key))return cache.get(key);
    const tile=document.createElement('canvas');tile.width=tile.height=32;
    const c=tile.getContext('2d');
    const p=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    const line=(points,color)=>{c.strokeStyle=color;c.lineWidth=1;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x+.5,y+.5):c.moveTo(x+.5,y+.5));c.stroke()};
    if(kind==='passage'){
      // Mantém a mesma pedra e as mesmas juntas, com marcas suaves de desgaste no trajeto.
      const base=sprite('floor',variant);
      c.drawImage(base,0,0);
      if(variant%2===0){
        p(5,8,3,1,'#354846');p(22,22,4,1,'#354846');
        p(12,5,1,2,'#273d3d');p(19,25,2,1,'#334744');
      }else{
        p(4,23,3,1,'#334744');p(24,9,3,1,'#334744');
        p(14,26,2,1,'#273d3d');p(8,6,1,2,'#354846');
      }
    }else if(kind==='floor'){
      p(0,0,32,32,'#172a2b');
      const shades=['#2b3e3e','#304343','#293b3c','#354645','#2e4140','#283c3d'];
      // Juntas irregulares, bordas gastas e sulcos nas lajes.
      const columns=variant%3===0?1:2,slabWidth=32/columns;
      for(let row=0;row<2;row++)for(let col=0;col<columns;col++){
        const x=col*slabWidth,y=row*16,n=hash(variant+col,row+variant);
        p(x+1,y+1,slabWidth-1,15,shades[n%shades.length]);
        p(x+2,y+1,slabWidth-4,1,'#4b5a52');p(x+1,y+2,1,12,'#3e514c');
        p(x+2,y+15,slabWidth-2,1,'#142728');p(x+slabWidth-1,y+3,1,12,'#1d3031');
        for(let i=0;i<5;i++){const q=hash(n%997,i);p(x+2+q%12,y+2+(q>>>8)%12,1+(q%2),1,i%2?'#233737':'#3d4d47')}
        if(n%3===0)line([[x+9,y+2],[x+8,y+6],[x+11,y+8],[x+10,y+12]],'#182d2e');
        if(n%5===0){p(x+1,y+10,3,3,'#344637');p(x+3,y+13,4,1,'#3f5139')}
      }
      if(variant%5===0){p(3,22,7,3,'#222e2b');p(4,21,4,2,'#615b40');p(6,25,2,2,'#777054');p(25,8,3,2,'#202e2c')}
      if(variant%7===0){line([[20,23],[25,23],[27,25]],'#788071');p(20,22,2,3,'#7f8270');p(26,24,2,3,'#7f8270')}
      if(variant===11||variant===19){p(0,0,9,12,'#303c30');p(1,2,10,7,'#394234');p(0,12,5,7,'#2c382d');p(4,5,4,2,'#55543b');p(1,10,3,2,'#55543b');line([[9,0],[12,4],[10,8],[13,11]],'#152a2c')}
    }else if(kind==='wall'||kind==='edge'){
      p(0,0,32,32,'#102224');
      for(let row=0;row<4;row++){
        const offset=row%2?-8:0;
        for(let x=offset;x<32;x+=16){const n=hash(variant+x,row);p(x+1,row*8+1,15,7,n%2?'#283e3d':'#2d4340');p(x+2,row*8+1,13,1,'#43564d');p(x+1,row*8+2,1,5,'#354d46');p(x+2,row*8+7,14,1,'#172d2d');if(n%3===0)p(x+9,row*8+3,3,1,'#3a5047')}
      }
      if(variant%4===0){line([[5,0],[8,6],[7,11],[12,15],[10,22],[14,29]],'#182b28');line([[7,0],[10,6],[9,11],[14,15]],'#465043');p(12,12,3,2,'#405039')}
      if(variant===7||variant===13){
        line([[0,0],[18,8],[27,17]],'#65766a');line([[0,0],[8,22],[14,30]],'#65766a');line([[0,0],[22,24]],'#65766a');
        line([[10,4],[9,9],[4,12]],'#52665b');line([[17,8],[14,15],[8,20]],'#52665b');line([[23,13],[20,21],[13,27]],'#425a51');
      }
      if(kind==='edge'){
        p(0,23,32,2,'#526052');p(0,25,32,3,'#304940');p(0,28,32,2,'#152d2c');p(0,30,32,2,'#0c2022');
        p(3,24,10,1,'#6b7060');p(18,24,12,1,'#626c58');
        if(variant%3===0){
          // Nicho em arco gótico, confinado ao bloco sólido da parede.
          p(9,3,14,21,'#102528');p(7,9,2,15,'#536153');p(23,9,2,15,'#344e47');
          line([[8,9],[11,5],[16,2],[21,5],[24,9]],'#677363');
          line([[11,12],[13,8],[16,5],[19,8],[21,12]],'#2c4741');
          p(12,12,2,11,'#3e554c');p(19,12,2,11,'#334c45');p(15,13,2,10,'#233d3b');
        }
      }
    }else if(kind==='obstacle'){
      p(4,25,26,6,'#101f22');
      if(variant%2===0){
        // Sarcófago de pedra com cruz, moldura e musgo.
        p(5,6,23,23,'#172d2d');p(6,4,20,23,'#354c47');p(8,2,16,23,'#59675a');
        p(9,3,13,1,'#84907a');p(8,5,1,17,'#6f7c68');p(23,5,2,19,'#283f3b');
        p(11,6,10,16,'#374f48');p(12,7,8,1,'#273f3b');
        p(15,9,2,10,'#75816a');p(12,12,8,2,'#75816a');p(16,10,1,8,'#a09e7a');
        p(6,24,20,2,'#223b37');p(7,26,19,2,'#4c5e4e');p(6,20,4,3,'#455b3c');p(21,25,5,2,'#4b603f');
      }else{
        // Coluna brisée e blocos de alvenaria no mesmo obstáculo.
        p(4,23,24,6,'#233a38');p(6,22,20,3,'#536657');p(9,8,14,15,'#3f554c');
        p(10,7,12,3,'#7a8067');p(10,11,2,10,'#667460');p(15,10,2,12,'#293f3b');p(20,10,2,12,'#283e39');
        p(6,5,18,3,'#526757');p(9,3,12,2,'#788270');p(5,24,5,4,'#6b7560');p(25,24,4,3,'#53644d');
        line([[23,3],[28,6],[25,13]],'#6b7561');
      }
    }else if(kind.startsWith('hero-')){
      const mage=kind==='hero-mage',archer=kind==='hero-archer';
      const dark=mage?'#34304d':archer?'#263f34':'#2d3c43',mid=mage?'#645575':archer?'#4b6450':'#6b7a79',light=mage?'#9b84aa':archer?'#81916b':'#afb7a0';
      p(7,27,19,4,'#122227');p(9,24,5,5,'#3b302b');p(19,24,5,5,'#3b302b');
      p(7,12,18,14,dark);p(10,12,12,12,mid);p(7,14,3,8,mid);p(23,14,3,8,dark);
      p(11,13,3,10,light);p(20,14,2,10,dark);p(10,22,13,2,'#9a7849');p(16,22,2,2,'#dfc57c');
      p(10,3,13,10,dark);p(12,2,9,2,mid);p(11,4,11,3,light);p(12,7,9,5,'#ba9970');p(13,8,7,2,'#232c2e');p(14,11,5,1,'#d0b38a');
      if(mage){p(10,2,13,5,mid);p(13,0,7,3,light);p(8,6,17,2,dark);p(27,6,2,24,'#79603b');p(25,5,6,4,'#b59b60');p(27,3,2,4,'#d0bae3');p(15,15,3,5,'#c6b486')}
      else if(archer){p(10,2,13,4,mid);p(9,5,3,8,dark);p(21,5,3,8,dark);line([[27,9],[30,13],[31,21],[28,27]],'#c6ab70');line([[27,9],[28,27]],'#786a49');p(13,15,7,1,'#a28d59')}
      else{p(10,4,13,3,light);p(15,3,2,10,'#89978b');p(9,14,4,4,light);p(21,14,4,4,light);p(26,10,2,14,'#c7c9ac');p(24,23,6,2,'#c29f5c');p(26,25,2,4,'#715237');p(5,17,5,8,'#596b68');p(5,18,1,6,'#aeb39a')}
    }else if(kind==='chest'||kind==='open'){
      const woods=variant%3===0?['#56351f','#87532b','#a86d35','#c08a49']:variant%3===1?['#49301f','#79502d','#9c6636','#b98043']:['#4d321d','#82502a','#a36a32','#bd8240'];
      p(3,26,27,5,'#102325');
      // Caixa principal: tábuas distintas, contorno escuro e bordas gastas.
      p(4,14,24,14,'#30221b');p(5,15,22,11,woods[1]);p(6,16,20,8,woods[0]);
      for(let x=7,index=0;x<26;x+=5,index++){
        p(x,16,3,9,woods[1+index%3]);p(x+3,16,1,9,'#4a3020');
        p(x+1,18+(index%3),2,1,woods[3]);p(x+1,22-(index%2),1,1,'#5a3821');
      }
      p(5,24,22,2,'#39271b');p(6,26,20,1,'#b27a3d');p(7,15,2,11,'#d0a24f');p(23,15,2,11,'#8e612f');
      p(5,14,22,2,'#d7aa58');p(6,14,20,1,'#f0cc79');
      // Ferragens laterais e fecho continuam visíveis quando a tampa abre.
      p(7,16,2,8,'#e4bd67');p(8,16,1,8,'#9b7138');p(23,16,2,8,'#c3984e');p(24,16,1,8,'#71502c');
      if(kind==='chest'){
        // Tampa fechada com topo facetado, veio da madeira e fivela frontal.
        p(4,8,24,8,'#302018');p(5,9,22,5,woods[1]);p(7,8,18,1,'#f0cb78');
        p(6,10,20,1,woods[3]);p(6,12,20,1,woods[0]);p(8,11,5,1,'#c08a49');p(19,10,5,1,'#c08a49');
        p(5,14,22,2,'#d7aa58');p(6,14,20,1,'#f0cc79');
        p(14,13,5,7,'#d9ad58');p(15,14,3,4,'#f2d17e');p(16,15,1,2,'#553920');p(16,18,1,2,'#302018');
        p(8,8,2,2,'#f4d88d');p(22,8,2,2,'#b47a39');
      }else{
        // Tampa levantada, interior vazio e abertura escura claramente exposta.
        p(4,3,24,7,'#2b1d18');p(5,4,22,4,woods[1]);p(7,3,18,1,'#f0cb78');
        p(6,5,20,1,woods[3]);p(6,7,20,1,woods[0]);p(5,8,22,2,'#d5a957');p(6,8,20,1,'#f0cc79');
        p(6,10,20,4,'#171b19');p(8,10,16,2,'#241a16');p(9,11,14,2,'#100f10');
        p(5,13,22,2,'#d7aa58');p(6,13,20,1,'#f0cc79');
        p(14,14,5,6,'#c69545');p(15,15,3,4,'#e4bd67');p(16,16,1,2,'#4b3420');
        p(8,4,2,2,'#d6a755');p(22,4,2,2,'#b47a39');
      }
    }else if(kind==='stairs'){
      p(2,2,28,29,'#14282a');p(2,2,2,28,'#697362');p(28,2,2,28,'#344d45');
      for(let i=0;i<5;i++){const y=4+i*5;p(5,y,22,3,'#56665a');p(5,y,22,1,'#87907a');p(5,y+3,22,2,'#203735')}
    }else if(kind==='altar'){
      p(3,24,26,7,'#102328');p(5,8,22,20,'#3d4b47');p(7,5,18,20,'#596254');p(8,6,16,2,'#93917b');
      p(10,10,12,11,'#263f3c');line([[16,11],[20,15],[16,20],[12,15],[16,11]],'#bb8057');p(15,13,3,5,'#e6b474');
      p(4,25,24,3,'#75806a');p(7,28,18,2,'#324b43');
    }
    cache.set(key,tile);return tile;
  }
  function draw(ctx,kind,x,y,sx,sy){const variant=hash(x,y)%24;if(drawAtlasSprite(ctx,kind,sx,sy,variant))return;ctx.drawImage(sprite(kind,variant),Math.floor(sx),Math.floor(sy),16,16)}
  function torch(ctx,x,y,time,seed){
    const flick=Math.sin(time*7+seed)*.8+Math.sin(time*13+seed)*.3;
    const glow=ctx.createRadialGradient(x+8,y+5,1,x+8,y+5,36+flick);
    glow.addColorStop(0,'rgba(255,205,119,.28)');glow.addColorStop(.35,'rgba(231,159,66,.14)');glow.addColorStop(1,'rgba(220,148,61,0)');
    ctx.fillStyle=glow;ctx.fillRect(x-30,y-32,76,76);
    if(drawAtlasTorch(ctx,x,y,time,seed))return;
    const p=(dx,dy,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.floor(x+dx),Math.floor(y+dy),w,h)};
    p(4,12,9,2,'#10262a');p(7,6,2,7,'#a08247');p(5,10,6,1,'#d2ad63');
    for(const dx of [4,8,11]){p(dx,5,1,6,'#e3ce94');p(dx,3+flick,2,3,'#e99739');p(dx,2+flick,1,3,'#fff0ad')}
    if(Math.floor(time*3+seed)%4===0)p(8+Math.sin(time)*3,1-(time*4+seed)%7,1,1,'#e4b568');
  }
  function hero(ctx,x,y,classId,pose='idle',time=0,facing='down',attackProgress=0){
    if(drawSheetHero(ctx,x,y,classId,pose,time,facing,attackProgress))return;
    const walking=pose==='walk',attack=pose==='attack',hurt=pose==='hurt',step=walking?Math.sin(time*11):0;
    const bob=walking?Math.round(Math.sin(time*22)*1):pose==='idle'?Math.round(Math.sin(time*3)*.35):0;
    ctx.fillStyle='rgba(3,12,17,.5)';ctx.beginPath();ctx.ellipse(x,y+6,7,2.5,0,0,Math.PI*2);ctx.fill();
    ctx.save();
    if(facing==='left'||facing==='right'){
      ctx.translate(Math.round(x),Math.round(y+bob));ctx.scale(facing==='left'?-1:1,1);
      ctx.drawImage(sprite('hero-'+classId,0),-8,-9,16,16);
      const pixel=(px,py,color)=>{ctx.fillStyle=color;ctx.fillRect(px,py,2,2)};
      if(walking){pixel(-4,5+Math.round(step*2),'#342a2a');pixel(2,5-Math.round(step*2),'#493536');pixel(-6,0-Math.round(step*2),'#d6bf8e');pixel(4,0+Math.round(step*2),'#75867a')}
      if(attack){ctx.strokeStyle=classId==='mage'?'#d7aaff':'#ffe0a0';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,10,-.9,.9);ctx.stroke()}
      if(hurt){ctx.fillStyle='rgba(255,94,83,.38)';ctx.fillRect(-7,-9,14,15)}
      ctx.restore();return;
    }
    const windup=attack&&attackProgress<.28,followThrough=attack&&attackProgress>.72;
    const lean=attack?(windup?-2:followThrough?1:Math.round(Math.sin((attackProgress-.28)/.44*Math.PI)*2)):0;
    ctx.translate(Math.round(x+lean),Math.round(y+bob));
    ctx.drawImage(sprite('hero-'+classId,0),-8,-9,16,16);
    const pixel=(px,py,color)=>{ctx.fillStyle=color;ctx.fillRect(px,py,2,2)};
    if(walking){pixel(-4,5+Math.round(step*2),'#342a2a');pixel(2,5-Math.round(step*2),'#493536');pixel(-6,0-Math.round(step*2),'#d6bf8e');pixel(4,0+Math.round(step*2),'#75867a')}
    if(attack){
      const strike=Math.max(0,Math.min(1,(attackProgress-.28)/.44));
      const armX=windup?5:5+Math.round(strike*3),armY=windup?-1:followThrough?2:-3;
      pixel(armX,armY,classId==='mage'?'#9b84aa':classId==='archer'?'#81916b':'#afb7a0');
      if(classId==='knight'){
        ctx.save();ctx.translate(armX+2,armY+1);ctx.rotate(windup?-.9:followThrough?.8:-1.35+strike*2.7);
        ctx.fillStyle='#d9e0d7';ctx.fillRect(0,-1,2,9);ctx.fillStyle='#edcf83';ctx.fillRect(-1,5,4,2);ctx.fillStyle='#765035';ctx.fillRect(0,7,2,3);ctx.restore();
      }else if(classId==='mage'){
        ctx.strokeStyle='#88603c';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(7,4);ctx.lineTo(windup?5:9,followThrough?0:-7);ctx.stroke();
        const orb=windup?'#ac75dc':followThrough?'#fff0bd':'#d9a5ff';ctx.fillStyle=orb;ctx.fillRect(windup?4:8,followThrough?-2:-9,3,3);
        if(!windup){ctx.fillStyle='rgba(200,147,255,.55)';ctx.fillRect(8,-11,1,1);ctx.fillRect(11,-7,1,1)}
      }else{
        ctx.strokeStyle='#d9c58f';ctx.lineWidth=1;ctx.beginPath();ctx.arc(8,0,5,windup?-.9:-.45,followThrough?-.65:1.15);ctx.stroke();
        ctx.strokeStyle='#b49a67';ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(windup?5:12,followThrough?-4:2);ctx.stroke();
        if(!windup){ctx.fillStyle='#f1dba0';ctx.fillRect(11,-5,2,1)}
      }
      if(!windup){ctx.strokeStyle=classId==='mage'?'rgba(205,157,255,.8)':'rgba(255,224,160,.8)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,11,-1.1+strike*.3,1+strike*.6);ctx.stroke()}
    }
    if(hurt){ctx.fillStyle='rgba(255,94,83,.38)';ctx.fillRect(-7,-9,14,15)}
    ctx.restore();
  }
  global.DungeonArt=Object.freeze({draw,torch,hero,drawMagicFire,drawScenery});
})(window);
