// Optional v11.5 systems: kept data-driven so old saves remain valid.
(() => {
  const WEATHER = {
    clear:{name:'Ясно',description:'Холодный воздух и чистая видимость.',duration:6,modifiers:{}},
    rain:{name:'Дождь',description:'Мокрый грунт глушит шаги, но портит обзор.',duration:4,modifiers:{accuracy:-.03}},
    fog:{name:'Туман',description:'Дальность видимости резко падает.',duration:3,modifiers:{accuracy:-.08,evasion:.04}},
    storm:{name:'Гроза',description:'Разряды гуляют по старым конструкциям.',duration:2,modifiers:{radPerTrip:2,accuracy:-.06}},
    wind:{name:'Сильный ветер',description:'Пыль забивает оптику и дыхание.',duration:5,modifiers:{stamina:-2}},
    radstorm:{name:'Радиационный шторм',description:'Дозиметр захлёбывается треском. Пережди или возвращайся.',duration:2,modifiers:{radPerTrip:8,radResist:-.05}}
  };
  const MUTATION_STAGES=[
    {id:0,name:'Человек',description:'Организм не заражён.',benefits:{},penalties:{}},
    {id:1,name:'Первые симптомы',description:'Лихорадка и странный голод. Лечение ещё возможно.',benefits:{},penalties:{healthRegen:-1}},
    {id:2,name:'Развитие заражения',description:'Организм меняется. Можно сдерживать процесс или принять его.',benefits:{radResist:.08},penalties:{reputation:-1}},
    {id:3,name:'Зомбифицированный',description:'Ты сохранил разум, но Зона узнаёт в тебе своего.',benefits:{radResist:.2,biologicalResist:.35},penalties:{social:-12,healing:-.15}}
  ];
  const KITS={
    soldier:{combat:{name:'Боевой комплект',description:'Дополнительные патроны и защита для прямого контакта.',items:{bandage:1,ammo918:8},money:-80}},
    technician:{field:{name:'Полевой комплект',description:'Инструменты и детектор для осторожного исследования.',items:{tools:1,echoDetector:1},money:-120}},
    hunter:{scout:{name:'Охотничий комплект',description:'Запас еды и боеприпасов для дальнего маршрута.',items:{bread:1,ammo1270:4},money:-40}},
    scavenger:{salvage:{name:'Комплект сборщика',description:'Детали и усиленный рюкзак для тяжёлой добычи.',items:{parts:2,milPack:1},money:-160}},
    medic:{rescue:{name:'Спасательный комплект',description:'Аптечка и антирад для помощи группе.',items:{medkit:1,antirad:1},money:-100}},
    rookie:{balanced:{name:'Универсальный комплект',description:'Небольшой запас лечения и еды без специализации.',items:{bandage:1,canned:1},money:0}}
  };
  const MODS={
    optic:{name:'Коллиматор',slot:'optic',description:'+6% точности, +0.2 кг',effect:{accuracy:.06},weight:.2,cost:600},
    extended:{name:'Увеличенный магазин',slot:'magazine',description:'+4 к магазину, -0.1 к темпу',effect:{magazine:4,fireRate:-.1},weight:.3,cost:900},
    barrel:{name:'Точный ствол',slot:'barrel',description:'+4% точности, -1 урон',effect:{accuracy:.04,damage:-1},weight:.4,cost:750},
    stock:{name:'Амортизирующий приклад',slot:'stock',description:'+5% уклонения при стрельбе',effect:{evasion:.05},weight:.6,cost:850}
  };
  const RARE_EXPEDITIONS=[
    {id:'silent_lab',name:'Тихая лаборатория',rarity:'rare',location:'yantar',minDepth:4,description:'Сигнал исследовательской группы приходит на одной частоте.',reward:{items:['blueprint_optic'],xp:90}},
    {id:'missing_expedition',name:'Исчезнувшая экспедиция',rarity:'very_rare',location:'redforest',minDepth:6,description:'Следы пропавшей группы ведут глубже, чем отмечено на карте.',reward:{xp:180,quest:'missing_expedition_1'}}
  ];
  const clamp=(n,min,max,d=0)=>Number.isFinite(Number(n))?Math.max(min,Math.min(max,Number(n))):d;
  function weatherFresh(location='cordon'){return {id:'clear',location,startedAt:0,endsAt:6,forecast:['clear','rain','fog','wind','storm']};}
  function weatherNormalize(raw,location='cordon'){const w=weatherFresh(location);if(!raw||typeof raw!=='object')return w;const id=WEATHER[raw.id]?raw.id:'clear';return {...w,...raw,id,location:typeof raw.location==='string'?raw.location:location,startedAt:clamp(raw.startedAt,0,999999,0),endsAt:clamp(raw.endsAt,1,999999,6),forecast:Array.isArray(raw.forecast)?raw.forecast.filter(x=>WEATHER[x]).slice(0,8):w.forecast};}
  function nextWeather(state){const loc=state.player.location;const ids=Object.keys(WEATHER);const id=ids[Math.floor(Math.random()*ids.length)];const d=WEATHER[id];state.weather={id,location:loc,startedAt:state.worldClock,endsAt:state.worldClock+d.duration,forecast:ids.slice(0,5)};return state.weather;}
  function tick(state,before){if(!state.weather)state.weather=weatherFresh(state.player.location);state.weather.location=state.player.location;if(state.worldClock>=state.weather.endsAt){const old=state.weather.id;nextWeather(state);if(state.feedback)state.feedback.serial=(state.feedback.serial||0)+1;state.log.push(`Погода меняется: ${WEATHER[state.weather.id].name}.`);state.log=state.log.slice(-10);return old!==state.weather.id; }return false;}
  function mutationFresh(){return {stage:0,exposure:0,choice:null,lastChange:0,symptomsSeen:[]};}
  function mutationNormalize(raw){const m=mutationFresh();if(!raw||typeof raw!=='object')return m;return {...m,stage:clamp(raw.stage,0,3,0),exposure:clamp(raw.exposure,0,100,0),choice:['resist','suppress','accept'].includes(raw.choice)?raw.choice:null,lastChange:clamp(raw.lastChange,0,999999,0),symptomsSeen:Array.isArray(raw.symptomsSeen)?[...new Set(raw.symptomsSeen.filter(x=>typeof x==='string'))].slice(-20):[]};}
  function expose(state,amount=1){const m=state.mutation||(state.mutation=mutationFresh());if(m.stage>=3)return m;m.exposure=clamp(m.exposure+Math.max(0,amount),0,100);if(m.exposure>=25&&m.stage<1)m.stage=1;if(m.exposure>=60&&m.stage<2)m.stage=2;return m;}
  function choose(state,choice){if(!['resist','suppress','accept'].includes(choice))return false;const m=state.mutation||(state.mutation=mutationFresh());m.choice=choice;if(choice==='resist'){m.exposure=Math.max(0,m.exposure-25);m.stage=Math.min(m.stage,1);}if(choice==='suppress'){m.exposure=Math.max(0,m.exposure-10);}if(choice==='accept'&&m.stage>=2)m.stage=3;return true;}
  function kitsFor(background){return KITS[background]||KITS.rookie;}
  window.ZoneRPGExpansion={WEATHER,MUTATION_STAGES,KITS,MODS,RARE_EXPEDITIONS,weatherFresh,weatherNormalize,nextWeather,tick,mutationFresh,mutationNormalize,expose,choose,kitsFor};
})();
