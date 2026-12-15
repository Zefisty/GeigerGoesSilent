// Optional cloud adapter. No fake auth: a real provider must be explicitly configured by the owner.
(() => {
  let adapter=null,user=null,status='offline';
  const setAdapter=(candidate)=>{if(!candidate||typeof candidate.signIn!=='function'||typeof candidate.signOut!=='function'||typeof candidate.load!=='function'||typeof candidate.save!=='function')throw new Error('Cloud adapter must implement signIn, signOut, load and save.');adapter=candidate;status='ready';return true;};
  const signIn=async()=>{if(!adapter){status='unavailable';throw new Error('Cloud sync is not configured.');}user=await adapter.signIn();status=user?'signed-in':'offline';return user;};
  const signOut=async()=>{if(adapter)await adapter.signOut();user=null;status='offline';};
  const load=async()=>{if(!adapter||!user)throw new Error('Sign in before loading cloud save.');return adapter.load(user.id);};
  const save=async(data)=>{if(!adapter||!user)throw new Error('Sign in before saving to cloud.');status='syncing';try{const result=await adapter.save(user.id,data);status='synced';return result;}catch(error){status='error';throw error;}};
  window.GeigerCloud={configure:setAdapter,signIn,signOut,load,save,state:()=>({status,user:user?{id:user.id,name:user.name||user.displayName||''}:null})};
})();
