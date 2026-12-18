/* fwllis accounts: Supabase login (Google + email link) + progress sync for study hub */
(function(){
const URL_='https://xcdwbsxovjyoooqqemmy.supabase.co', KEY='sb_publishable_yPaNIcGe-pakXOuGumL2QQ__lQi2bB5';
if(!window.supabase){console.warn('supabase-js missing');return}
const sb=window.supabase.createClient(URL_,KEY,{auth:{persistSession:true,detectSessionInUrl:true,flowType:'pkce'}});
window.fwllisSB=sb;
const ready=sb.auth.getSession().then(r=>r.data.session).catch(()=>null);
/* db shim used by the study hub: DB.doc(path).get()/.set(obj) */
window.claude=window.claude||{};
window.claude.use=async function(name){
  if(name!=='db')return null;
  const s=await ready; if(!s)return null;
  const uid=s.user.id;
  return {doc(path){const app='studyhub:'+path;return{
    async get(){const {data,error}=await sb.from('progress').select('data').eq('user_id',uid).eq('app',app).maybeSingle();if(error)throw error;return{exists:!!data,data:()=>data?data.data:null,metadata:{}}},
    async set(obj){const {error}=await sb.from('progress').upsert({user_id:uid,app,data:obj,updated_at:new Date().toISOString()});if(error)throw error}
  }}};
};
/* owner gets the full private version of the study hub */
async function maybeFull(s){
  if(window.FWLLIS_FULL||!document.documentElement.dataset.fwllisStudy&&!/\/study\/?$/.test(location.pathname))return;
  try{const {data,error}=await sb.storage.from('private').download('studyhub-full.html');if(error||!data)return;
    const html=await data.text();window.FWLLIS_FULL=1;document.open();document.write(html);document.close();}catch(e){}
}
/* tiny login pill */
const css=`.fwl-pill{position:fixed;right:14px;bottom:14px;z-index:99999;font:600 15px Fredoka,system-ui,sans-serif}
.fwl-pill>button,.fwl-box button{font:inherit;cursor:pointer;border:3px solid #62464e;border-radius:999px;background:#fff;color:#2c3a5e;padding:9px 16px;box-shadow:3px 3px 0 #62464e}
.fwl-box{position:absolute;right:0;bottom:56px;width:270px;background:#fff;color:#2c3a5e;border:3px solid #62464e;border-radius:22px;box-shadow:5px 5px 0 #62464e;padding:16px;display:grid;gap:10px}
.fwl-box input{font:inherit;border:2px solid #d4e4f8;border-radius:14px;padding:9px 12px}
.fwl-box[hidden]{display:none}.fwl-box small{color:#617399;font-weight:500}.fwl-g{background:#ffd66e!important}`;
function ui(s){
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  const w=document.createElement('div');w.className='fwl-pill';document.body.appendChild(w);
  if(s){const n=(s.user.user_metadata&&(s.user.user_metadata.full_name||'').split(' ')[0])||s.user.email.split('@')[0];
    w.innerHTML=`<button title="log out">🐾 ${n} · log out</button>`;
    w.firstChild.onclick=async()=>{await sb.auth.signOut();location.reload()};return}
  w.innerHTML=`<button>🐾 log in</button><div class="fwl-box" hidden>
  <b>log in to save your progress ✨</b>
  <button class="fwl-g">🔵 continue with Google</button>
  <small>or get a login link by email</small>
  <input type="email" placeholder="you@email.com"><button class="fwl-e">✉️ send link</button><small class="fwl-m"></small></div>`;
  const box=w.querySelector('.fwl-box');w.firstChild.onclick=()=>box.hidden=!box.hidden;
  const back=location.origin+location.pathname;
  w.querySelector('.fwl-g').onclick=()=>sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:back}});
  w.querySelector('.fwl-e').onclick=async()=>{const e=w.querySelector('input').value.trim(),m=w.querySelector('.fwl-m');if(!e)return;
    m.textContent='sending…';const {error}=await sb.auth.signInWithOtp({email:e,options:{emailRedirectTo:back}});
    m.textContent=error?'oops: '+error.message:'check your email for the link 💌'};
}
ready.then(s=>{const go=()=>{ui(s);if(s)maybeFull(s)};document.readyState==='loading'?addEventListener('DOMContentLoaded',go):go()});
sb.auth.onAuthStateChange((ev)=>{if(ev==='SIGNED_IN'&&!sessionStorage.fwlIn){sessionStorage.fwlIn=1;location.reload()}if(ev==='SIGNED_OUT')sessionStorage.removeItem('fwlIn')});
})();
