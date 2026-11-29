/* LIVE DEMO settings. The demo site's deploy copies this file over runtime/config.js (see .github/workflows/pages.yml).
 * It points at the separate demo Supabase project (fictional children only), never the Dec 1 team project.
 * The public (anon) key is meant to be public; the demo project's tables hold only fictional demo rooms. */
window.WEHELP_CONFIG = {
  supabaseUrl: '__DEMO_SUPABASE_URL__',
  supabaseAnonKey: '__DEMO_SUPABASE_ANON_KEY__',
  sessionDate: '2026-12-01',
  demo: true
};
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
