/* Autoscuole Gasparella - cookie consent + statistiche (Microsoft Clarity, Google Analytics 4) */
(function(){
  var KEY = 'sdi_cookie';
  var CLARITY_ID = 'zs4j1qz7lz';
  var GA_ID = 'GTM-P27X22KZ'; // Google tag GA4: contenitore GTM-XXXX oppure Measurement ID G-XXXX
  // Prefisso per far funzionare i link anche dalle pagine in sottocartella (es. legale/)
  var BASE = /\/legale\//.test(location.pathname) ? '../' : '';
  function get(){ try { return localStorage.getItem(KEY); } catch(e){ return null; } }
  function set(v){ try { localStorage.setItem(KEY, v); } catch(e){} }
  function loadClarity(){
    if (!CLARITY_ID || window.__clarityLoaded) return; window.__clarityLoaded = 1;
    (function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",CLARITY_ID);
  }
  function loadGA(){
    if (!GA_ID || window.__gaLoaded) return; window.__gaLoaded = 1;
    window.dataLayer = window.dataLayer || []; function gtag(){ dataLayer.push(arguments); } window.gtag = gtag; gtag('js', new Date());
    var s = document.createElement('script'); s.async = 1;
    s.src = (/^GTM-/.test(GA_ID) ? 'https://www.googletagmanager.com/gtm.js?id=' : 'https://www.googletagmanager.com/gtag/js?id=') + GA_ID;
    document.head.appendChild(s);
    if (/^G-/.test(GA_ID)) gtag('config', GA_ID, { anonymize_ip: true });
  }
  function enable(){ loadClarity(); loadGA(); }
  function banner(){
    if (document.getElementById('ck-bar')) return;
    var d = document.createElement('div'); d.id = 'ck-bar';
    d.setAttribute('style','position:fixed;left:16px;right:16px;bottom:16px;z-index:99999;max-width:520px;margin:0 auto;background:#141416;color:#fff;border-radius:14px;padding:16px 18px;box-shadow:0 18px 50px -12px rgba(0,0,0,.5);font:400 .9rem/1.45 system-ui,Segoe UI,Arial,sans-serif');
    d.innerHTML = '<div style="margin-bottom:12px">Usiamo cookie per statistiche anonime su come viene usato il sito (Microsoft Clarity e Google Analytics): ci aiutano a migliorarlo. <a href="' + BASE + 'legale/cookie-policy.html" style="color:#4db8ff">Cookie policy</a>.</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button id="ck-ok" style="flex:1;min-width:120px;border:0;border-radius:9px;padding:10px 14px;background:#1280C2;color:#fff;font:inherit;font-weight:700;cursor:pointer">Accetta</button><button id="ck-no" style="flex:1;min-width:120px;border:1px solid rgba(255,255,255,.3);border-radius:9px;padding:10px 14px;background:transparent;color:#fff;font:inherit;font-weight:600;cursor:pointer">Solo necessari</button></div>';
    document.body.appendChild(d);
    document.getElementById('ck-ok').onclick = function(){ set('yes'); d.remove(); enable(); };
    document.getElementById('ck-no').onclick = function(){ set('no'); d.remove(); };
  }
  // riapri le scelte da un link con id/classe "cookie-settings"
  function wireReopen(){ document.querySelectorAll('#cookie-settings,.cookie-settings').forEach(function(a){ a.addEventListener('click', function(e){ e.preventDefault(); try{ localStorage.removeItem(KEY); }catch(err){} banner(); }); }); }
  function start(){ var v = get(); if (v === 'yes'){ enable(); } else if (v !== 'no'){ banner(); } wireReopen(); }
  if (document.readyState === 'loading'){ document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();
