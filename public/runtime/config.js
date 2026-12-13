/* We Help! settings.
 * Leave supabaseUrl / supabaseAnonKey empty to run in LOCAL mode (data stays on each device).
 * Fill them in (Supabase dashboard → Project Settings → API) to sync all iPads and the board.
 * The anon key is meant to be public: every table is protected by row-level security and team sign-in.
 * A device can also be connected from Portal → Setup without editing this file.
 */
window.WEHELP_CONFIG = {
  // Team project dreams-team, hard-coded (Dec 13): every device that opens the site is connected, no Setup → Sync or #setup link needed.
  supabaseUrl: 'https://ozlysudtjslyozldfujp.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im96bHlzdWR0anNseW96bGRmdWpwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyMDEzMTcsImV4cCI6MjExMjc3NzMxN30.mGLJrFKGg-GbkllfYQNL5BRkphbtsowNeA8a3H80Yz0',
  sessionDate: '2026-12-01',
  // Pinned class (Dec 13): every device works in this one room, whatever room it had saved before. Set to null to
  // go back to choosing rooms on /start/.
  pinnedClass: { site: 'San Agustín', date: '2026-12-14', className: 'Kindergarten' }
};
(function(){ // a class link from "Set up a class" (/start/): #setup=<base64url JSON { sb: { url, key }, bp: 0|1 }>
  // Applies the team database connection (if this device has none yet) and the class settings, then drops the hash.
  var m = /[#&]setup=([A-Za-z0-9_-]+)/.exec(location.hash); if(!m) return;
  try{
    var j = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')))));
    if(j.sb && j.sb.url && j.sb.key && !localStorage.getItem('dreams-platform:wehelp-connect:v1'))
      localStorage.setItem('dreams-platform:wehelp-connect:v1', JSON.stringify({ url: j.sb.url, key: j.sb.key }));
    if(j.bp !== undefined){ var st = JSON.parse(localStorage.getItem('dreams-platform:settings:v2') || '{}'); st.byPart = !!j.bp;
      localStorage.setItem('dreams-platform:settings:v2', JSON.stringify(st)); }
    if(j.cls && j.cls.site && /^\d{4}-\d{2}-\d{2}$/.test(j.cls.date)) localStorage.setItem('dreams-platform:class:v1', JSON.stringify(j.cls));
  }catch(e){}
  try{ history.replaceState(null, '', location.pathname + location.search); }catch(e){}
})();
(function(){ // the room (class) this device works in: one saved session per school/site and date (Set up a class).
  // None chosen: the session for the configured date, exactly as before.
  try{ var c = window.WEHELP_CONFIG.pinnedClass || JSON.parse(localStorage.getItem('dreams-platform:class:v1') || 'null');
    if(window.WEHELP_CONFIG.pinnedClass) localStorage.setItem('dreams-platform:class:v1', JSON.stringify(c));
    if(c && c.site && /^\d{4}-\d{2}-\d{2}$/.test(c.date) && !window.WEHELP_CONFIG.demo){
      window.WEHELP_CONFIG.classRoom = { site: String(c.site), date: c.date, className: c.className || '' };
      window.WEHELP_CONFIG.sessionDate = c.date;
      // its own board channel, so two rooms on the same day never move each other's board
      window.WEHELP_CONFIG.boardTopic = 'board-' + c.date + '-' + String(c.site).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40); } }catch(e){}
})();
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
