(() => {
  const engine=window.ZoneRPGEngine,root=document.getElementById('app');
  function syncExpansionControls(){const s=engine.getState();if(s.mode==='character'&&!root.querySelector('[data-mutation-controls]')&&s.mutation?.stage>0){const host=root.querySelector('.character-summary');if(host){const box=document.createElement('div');box.dataset.mutationControls='';box.className='mutation-controls';box.innerHTML='<strong>Заражение</strong><p>'+window.ZoneRPGExpansion.MUTATION_STAGES[s.mutation.stage].description+'</p><button class="tiny-button" data-action="mutationChoice" data-value="resist">Сопротивляться</button><button class="tiny-button" data-action="mutationChoice" data-value="suppress">Сдерживать</button><button class="tiny-button" data-action="mutationChoice" data-value="accept">Принять</button>';host.appendChild(box);}}}
  function syncWeaponModControls(){const s=engine.getState();if(s.mode!=='character'||document.querySelector('[data-weapon-mod-controls]'))return;const host=root.querySelector('.character-summary');if(!host)return;const weapons=s.inventory.filter(row=>s.items[row.id]?.type==='weapon');if(!weapons.length)return;const box=document.createElement('div');box.dataset.weaponModControls='';box.className='weapon-mod-controls';box.innerHTML='<strong>Модификации оружия</strong>'+weapons.map(row=>{const ref=row.instanceId||row.id;return '<div class="weapon-mod-row"><span>'+s.items[row.id].name+'</span>'+Object.entries(window.ZoneRPGExpansion.MODS).map(([id,mod])=>'<button class="tiny-button" data-action="installMod" data-value="'+ref+'" data-extra="'+id+'">'+mod.name+' · '+mod.cost+' ₽</button>').join('')+'</div>';}).join('');host.appendChild(box);}
  function syncCharacterCreation(){const s=engine.getState();if(s.mode!=='background'||typeof root.querySelector!=='function')return;root.querySelectorAll('.background-card').forEach(card=>{if(!card.querySelector('[data-character-name]')){const input=document.createElement('input');input.type='text';input.maxLength=24;input.required=true;input.placeholder='Имя персонажа';input.setAttribute('aria-label','Имя персонажа');input.dataset.characterName='';card.insertBefore(input,card.querySelector('.loadout-list')||card.querySelector('[data-action="startGame"]'));}card.querySelectorAll('.loadout-button').forEach(button=>{if(button.nextElementSibling?.classList.contains('loadout-contents'))return;const [backgroundId,kitId]=button.dataset.value.split('|');const kit=window.ZoneRPGExpansion.kitFor(backgroundId,kitId);if(kit){const details=document.createElement('small');details.className='loadout-contents';details.textContent='Содержимое: '+Object.entries(kit.items||{}).map(([id,n])=>(s.items[id]?.name||id)+' ×'+n).join(', ');button.after(details);}});});}
  function syncTreatmentControls(){const s=engine.getState();if(s.mode!=='character'||!s.mutation?.stage||typeof root.querySelector!=='function'||root.querySelector('[data-infection-treatment]'))return;const host=root.querySelector('.mutation-controls');if(host){const button=document.createElement('button');button.className='tiny-button';button.dataset.action='treatInfection';button.dataset.infectionTreatment='';button.textContent='Лечить заражение';host.appendChild(button);}}
  function syncInstalledMods(){const s=engine.getState();if(s.mode!=='character'||typeof root.querySelector!=='function')return;root.querySelectorAll('.weapon-mod-row').forEach(row=>{const first=row.querySelector('[data-action="installMod"]');const ref=first?.dataset.value;if(!ref)return;const mods=s.weaponMods?.[ref]||{};Object.values(mods).forEach(modId=>{if(row.querySelector('[data-remove-mod="'+modId+'"]'))return;const b=document.createElement('button');b.className='tiny-button';b.dataset.action='removeMod';b.dataset.value=ref;b.dataset.extra=modId;b.dataset.removeMod=modId;b.textContent='Снять '+(window.ZoneRPGExpansion.MODS[modId]?.name||modId);row.appendChild(b);});});}
  const render=()=>{const s=engine.getState();window.ZoneRPGUI.render(s);if(typeof root.querySelector==='function'){syncExpansionControls();syncWeaponModControls();syncCharacterCreation();syncTreatmentControls();syncInstalledMods();}};
  function run(name,value,extra){engine.action(name,value,extra);}
  function focusPlayerName(select=false){const input=root.querySelector?.('.player-name-input');input?.focus();if(select)input?.select();}
  function cancelPlayerName(){window.ZoneRPGUI.cancelPlayerNameEdit();render();}
  function confirmPlayerName(){
    const ui=window.ZoneRPGUI;if(!ui.isPlayerNameEditing())return;
    const result=window.ZoneRPGState.validatePlayerName(ui.playerNameDraft());
    if(!result.ok){ui.setPlayerNameError(result.error);render();focusPlayerName();return;}
    ui.cancelPlayerNameEdit();run('renamePlayer',result.value);
  }
  function activate(el){const a=el.dataset.action,v=el.dataset.value,x=el.dataset.extra;
    if(a==='mutationChoice'){engine.mutationChoice(v);render();return;}
    if(a==='treatInfection'){engine.treatInfection();render();return;}
    if(a==='installMod'){engine.installWeaponMod(v,x);render();return;}
    if(a==='removeMod'){engine.removeWeaponMod(v,x);render();return;}
    if(a==='rareExpedition'){run(a,v);return;}
    if(a==='startGame'){const card=typeof el.closest==='function'?el.closest('.background-card'):null;const input=card?.querySelector('[data-character-name]');const name=input?.value?.trim();if(!input){run('startGame',v);return;}const check=window.ZoneRPGState.validatePlayerName(name);if(!check.ok){input?.focus();input?.setCustomValidity(check.error);return;}input?.setCustomValidity('');window.ZoneRPGPendingName=check.value;run('startGame',v);return;}
    if(['load','newGame','eventReturn'].includes(a))window.ZoneRPGFieldJournalUI.setCopyStatus('');
    if(a==='pinQuest'||a==='dismissExpeditionSummary'){run(a,v);return;}
    if(a==='copyExpeditionSummary'){
      const text=window.ZoneRPGFieldJournal.summaryText(engine.getState());
      const done=message=>{window.ZoneRPGFieldJournalUI.setCopyStatus(message);render();};
      if(!navigator.clipboard?.writeText){done('Скопируй текст из поля ниже.');return;}
      navigator.clipboard.writeText(text).then(()=>done('Итог скопирован.'),()=>done('Скопируй текст из поля ниже.'));return;
    }
    if(a==='close'&&engine.getState().expeditionReturn&&engine.getState().mode==='play'){run('dismissExpeditionSummary');return;}
    if(a==='editPlayerName'){if(engine.getState().mode!=='character')return;window.ZoneRPGUI.beginPlayerNameEdit(engine.getState());render();focusPlayerName(true);return;}
    if(a==='confirmPlayerName'){confirmPlayerName();return;}
    if(a==='restPicker'||a==='restPickerBack'){
      const s=engine.getState();if(a==='restPicker'&&(s.mode!=='play'||s.event||s.combat||s.expedition.active||s.travelTo))return;
      window.ZoneRPGUI.setRestPicker(a==='restPicker');render();return;
    }
    if(a==='restChoice'){
      const s=engine.getState();if(!window.ZoneRPGUI.isRestPickerOpen()||s.mode!=='play'||s.event||s.combat||s.expedition.active||s.travelTo||!['short','camp'].includes(v))return;
      run(v==='short'?'breath':'rest');const after=engine.getState();window.ZoneRPGUI.setRestPicker(after.worldClock===s.worldClock,after.log.at(-1)||'');render();return;
    }
    if(a==='close'&&window.ZoneRPGUI.isRestPickerOpen()){window.ZoneRPGUI.setRestPicker(false);render();return;}
    if(a==='savePicker'||a==='savePickerBack'){if(engine.getState().mode!=='menu')return;window.ZoneRPGUI.setSavePicker(a==='savePicker'&&engine.getState().hasSave);render();return;}
    if(a==='close'&&engine.getState().mode==='menu'&&window.ZoneRPGUI.isSavePickerOpen()){window.ZoneRPGUI.setSavePicker(false);render();return;}
    if(a==='databaseTab'){window.ZoneRPGUI.setDatabaseTab(v);run('readJournal',v);render();return;}
    if(a==='home'){run('mainMenu');return;}
    if(a==='panel'){if(engine.getState().expeditionReturn)run('dismissExpeditionSummary');if(v==='menu'){run('openPanel','pause');return;}run('openPanel',v);if(v==='encyclopedia')run('readJournal',window.ZoneRPGUI.getDatabaseTab());return;}
    if(a==='travelPanel'){run('openPanel','map');return;}
    if(a==='close'){run('closePanel');return;}
    if(a==='save'){run('save');return;}if(a==='notebook'||a==='news'){run(a,v,x);return;}
    if(['dismissHint','resetTutorial','mute','defend','zoneAction','zonePOI','zoneStudy','zoneService'].includes(a)){run(a,v,x);return;}
    if(a==='livingAction'||a==='storyAction'||a==='claimStoryRewards'||a==='questSearch'||a==='joinFaction'||a==='leaveFaction'||a==='researchQuest'){run(a,v,x);return;}
    if(a==='attack'||a==='aim'||a==='reload'||a==='flee'||a==='newGame'||a==='startGame'||a==='breath'||a==='load'||a==='deleteSave'||a==='deletePrompt'||a==='acceptQuest'||a==='turnIn'||a==='event'||a==='eventReturn'||a==='travel'||a==='explore'||a==='use'||a==='equipGear'||a==='equipSlot'||a==='equipWeapon'||a==='equipArmor'||a==='unequipSlot'||a==='switchWeapon'||a==='artifact'||a==='drop'||a==='buy'||a==='sell'||a==='rest'||a==='mainMenu'||a==='resume'||a==='npcAction'||a==='investAttribute'){run(a,v,x);return;}
    if(a==='combat'){if(v==='items')run('openPanel','combatItems');else if(v==='weapons')run('openPanel','combatWeapons');else if(v.startsWith('use:')){run('combatUse',v.slice(4));if(engine.getState().mode!=='dead')run('openPanel','combat');}else if(v.startsWith('weapon:')){run('equipWeapon',v.slice(7));run('openPanel','combat');}else run(v);return;}
    if(a==='saveInfo'){run('save');return;}
  }
  root.addEventListener('click',e=>{if(window.ZoneRPGUI.isPlayerNameEditing()&&!e.target.closest('[data-player-name-editor]'))cancelPlayerName();const el=e.target.closest('[data-action]');if(!el||el.disabled)return;e.preventDefault();window.ZoneRPGAudio?.unlock();if(['attack','reload','buy','sell','turnIn','acceptQuest'].includes(el.dataset.action)){el.disabled=true;setTimeout(()=>{if(el.isConnected)el.disabled=false;},180);}activate(el);});
  root.addEventListener('input',e=>{if(e.target.matches?.('.player-name-input')){window.ZoneRPGUI.updatePlayerNameDraft(e.target.value);return;}const item=e.target.dataset.shopQuantity;if(item){const row=engine.getState().shop?.stock.find(x=>x.id===item);if(!row)return;const qty=Math.max(1,Math.min(Number(e.target.max),Math.floor(Number(e.target.value)||1)));window.ZoneRPGUI.setShopQuantity(item,qty);const card=e.target.closest('[data-shop-item]');if(card){card.querySelector('output').textContent=String(qty);card.querySelector('.shop-total').textContent='Итого: '+(row.price*qty)+' ₽';card.querySelector('[data-action="buy"]').dataset.extra=String(qty);}return;}const name=e.target.dataset.setting;if(!['volume','musicVolume','effectsVolume'].includes(name))return;engine.action('setSetting',{key:name,value:Number(e.target.value),live:true});});
  root.addEventListener('change',e=>{const name=e.target.dataset.setting;if(!name)return;let value=e.target.value;if(value==='true')value=true;else if(value==='false')value=false;else if(['scale','volume','musicVolume','effectsVolume'].includes(name))value=Number(value);run('setSetting',{key:name,value});});
  window.addEventListener('keydown',e=>{const target=e.target;if(window.ZoneRPGUI.isPlayerNameEditing()&&!e.isComposing){if(e.key==='Escape'){e.preventDefault();cancelPlayerName();root.querySelector?.('[data-action="editPlayerName"]')?.focus();return;}if(e.key==='Enter'&&target?.matches('.player-name-input')){e.preventDefault();confirmPlayerName();return;}}if(target?.matches('input,select,textarea,[contenteditable="true"]'))return;const k=e.key.toLowerCase();if(k==='escape'){const s=engine.getState();if(window.ZoneRPGUI.isRestPickerOpen()){window.ZoneRPGUI.setRestPicker(false);render();e.preventDefault();return;}if(s.mode==='menu'&&window.ZoneRPGUI.isSavePickerOpen()){window.ZoneRPGUI.setSavePicker(false);render();e.preventDefault();return;}if(s.mode==='menu'||s.mode==='dead')return;if(s.expeditionReturn&&s.mode==='play'){run('dismissExpeditionSummary');e.preventDefault();return;}if(s.mode==='play'){run('openPanel','pause');}else if(s.mode==='combatItems'||s.mode==='combatWeapons')run('openPanel','combat');else run('closePanel');e.preventDefault();return;}if(['i','m','j','c'].includes(k)){const s=engine.getState();if(!['play','event'].includes(s.mode)||s.combat)return;run('openPanel',({i:'inventory',m:'map',j:'quests',c:'character'})[k]);e.preventDefault();}});
  document.addEventListener?.('click',e=>{if(window.ZoneRPGUI.isPlayerNameEditing()&&!e.target.closest('[data-player-name-editor]')&&!e.target.closest('[data-action="editPlayerName"]'))cancelPlayerName();});
  engine.onChange(render);render();
})();
