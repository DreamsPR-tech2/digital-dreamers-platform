/* We Help! settings.
 * Leave supabaseUrl / supabaseAnonKey empty to run in LOCAL mode (data stays on each device).
 * Fill them in (Supabase dashboard → Project Settings → API) to sync all iPads and the board.
 * The anon key is meant to be public: every table is protected by row-level security and team sign-in.
 * A device can also be connected from Portal → Setup without editing this file.
 */
window.WEHELP_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: '',
  sessionDate: '2026-12-01'
};
(function(){ // per-device connection saved from Portal → Setup (used only when the values above are empty)
  try{ var o = JSON.parse(localStorage.getItem('dreams-platform:wehelp-connect:v1') || 'null');
    if(o && !window.WEHELP_CONFIG.supabaseUrl){ window.WEHELP_CONFIG.supabaseUrl = o.url; window.WEHELP_CONFIG.supabaseAnonKey = o.key; } }catch(e){}
})();
/* platform: LIVE DEMO build only (config.demo.js copied over this file by the demo site's deploy).
 * demo: true means rooms instead of team sign-in: a room code from ?room=ABCD is remembered on this device, every
 * device in the same room shares one fictional lesson, and the lesson date is today. Never set on the Dec 1 site. */
(function(){
  var C = window.WEHELP_CONFIG; if(!C.demo) return;
  var m = /[?&]room=([A-Za-z0-9]{3,8})(?:&|$)/.exec(location.search), r = m ? m[1].toUpperCase() : null;
  try{ if(r) localStorage.setItem('dreams-demo:room', r); else r = localStorage.getItem('dreams-demo:room'); }catch(e){}
  C.demoRoom = r || null;
  var d = new Date(), p = function(n){ return (n < 10 ? '0' : '') + n; };
  C.sessionDate = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
})();
