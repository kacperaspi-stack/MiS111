const fs=require('fs'),vm=require('vm');const S=__dirname+'/../src/';
vm.runInThisContext(fs.readFileSync(S+'1data.js','utf8')+fs.readFileSync(S+'2engine.js','utf8')+';globalThis.G=GameData;globalThis.E=CombatEngine');
const builds={ // wagi + preferowana klasa
 sila:{w:{str:4,agi:1,att:3,def:2,vit:3,cha:1,sta:3},cls:['axe','great','maul']},
 tarcza:{w:{str:3,agi:1,att:3,def:3,vit:3,cha:1,sta:2},cls:['short','broad','mace'],sh:1},
 zwinny:{w:{str:2,agi:4,att:3,def:1,vit:3,cha:1,sta:2},cls:['dagger'],sh:1},
 wlocz:{w:{str:3,agi:2,att:3,def:2,vit:3,cha:1,sta:2},cls:['spear'],sh:0},
 gadula:{t:.8,w:{str:3,agi:1,att:3,def:1,vit:3,cha:4,sta:2},cls:['mace','short'],sh:1}};
const N=+process.argv[2]||60;let maxT=0;
for(const [bn,b] of Object.entries(builds)){
 const rate=Array(12).fill(0).map(()=>[0,0]),rounds=Array(12).fill(0);let lossTot=0,done=0,lv=0;
 for(let r=0;r<N;r++){let pts=27,lvl=1,xp=0,gold=140+G.spread(b.w,pts).cha*12,gear={weapon:'w_kozik'},i=0,tries=0;
  while(i<12&&tries<80){tries++;
   const st=G.spread(b.w,pts),d0=E.derive({stats:st,gear,lvl});const disc=1-d0.discount/100;
   // zakupy: broń, pancerz, reszta
   for(let pass=0;pass<8;pass++){const cand=[...G.weapons,...G.armors].filter(x=>x.lvl<=lvl&&Math.round(x.price*disc)<=gold-30&&!Object.values(gear).includes(x.id)&&(x.slot!=='weapon'||b.cls.includes(x.cls)&&(x.req||0)<=st.str+1)&&(x.slot!=='shield'||b.sh));
    const val=(x)=>x.slot==='weapon'?(x.min+x.max)*.9:((x.armor||0)*1.3+(x.block||0)*.5+Object.values(x.bonus).reduce((a,c)=>a+c,0)*1.2);
    const best=cand.map(x=>({x,g:val(x)-(G.ALL[gear[x.slot]]?val(G.ALL[gear[x.slot]]):0)})).filter(o=>o.g>1).sort((p,q)=>q.g-p.g)[0];
    if(!best)break;const old=G.ALL[gear[best.x.slot]];if(old)gold+=Math.round(old.price*.5);gold-=Math.round(best.x.price*disc);gear[best.x.slot]=best.x.id;if(best.x.hands===2)delete gear.shield;}
   const belt=[];const pot=lvl>=4?'p_duzy':'p_maly';while(belt.length<2&&gold>=G.ALL[pot].price*disc){belt.push(pot);gold-=Math.round(G.ALL[pot].price*disc);}
   const f=G.foe(i),B=E.simulate({name:'P',stats:st,gear,lvl,belt,ai:{aggro:.9,taunt:b.t||.2,kite:.1,guard:.3,skill:.8}},E.foeSource(f),{pit:f.pit,seed:r*1000+i*77+tries*13});
   if(!B.over)console.log('NIE SKOŃCZONE',bn,i);maxT=Math.max(maxT,B.round);
   const rw=G.reward(f.lvl);rate[i][1]++;rounds[i]+=B.round;
   if(B.winner===0){rate[i][0]++;gold+=rw.gold+Math.round(rw.gold*.3*B.favor/100);xp+=rw.xp;i++;}else{xp+=rw.xp*.2;lossTot++;gold+=10;
     // trening na pokonanym
     if(i>0){const p=G.reward(G.foe(i-1).lvl);xp+=p.xp*.25;gold+=p.gold*.25;}}
   gold-=Math.min(gold,10+lvl*3);
   while(xp>=G.xpNeed(lvl)){xp-=G.xpNeed(lvl);lvl++;pts+=4;}
  } if(i===12)done++;lv+=lvl;}
 console.log(bn.padEnd(7),'ukończone',done+'/'+N,'porażek/grę',(lossTot/N).toFixed(1),'lvl',(lv/N).toFixed(1),'|',rate.map((r,i)=>Math.round(100*r[0]/Math.max(1,r[1]))+'%/'+Math.round(rounds[i]/Math.max(1,r[1]))+'r').join(' '));
}
console.log('najdłuższa walka (rund):',maxT);
