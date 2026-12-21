/* Meta Pixel for decode.staynatural.world, loaded on every page.
   The pixel only loads after the visitor clicks "Accept" on the cookie banner (UK GDPR / PECR).
   The choice is kept for 180 days; "Cookie settings" at the bottom left reopens the banner. */
(function(){
  var KEY='sn_cookie_consent', DAYS=180;
  function getChoice(){
    try{
      var v=JSON.parse(localStorage.getItem(KEY)||'null');
      if(v&&v.t&&(Date.now()-v.t)<DAYS*864e5)return v.c;
    }catch(e){}
    return null;
  }
  function setChoice(c){ try{localStorage.setItem(KEY,JSON.stringify({c:c,t:Date.now()}));}catch(e){} }

  var loaded=false;
  function loadPixel(){
    if(loaded)return; loaded=true;
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init','1000851008718220');
    window.fbq('track','PageView');
  }

  /* InitiateCheckout: a click on a Register button that goes to the Decode You booking page (only once the pixel is loaded) */
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a');
    if(!a||!window.fbq)return;
    var h=a.getAttribute('href')||'';
    if(h.indexOf('service-page/decode-you')>-1&&/register/i.test(a.textContent)){
      window.fbq('track','InitiateCheckout',{value:19.00,currency:'GBP',content_name:'Decode You workshop'});
    }
  },true);

  var css='#sn-cc{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483646;max-width:560px;margin:0 auto;background:#FAF6EE;color:#2D3A24;border:1px solid #556B3E;border-radius:14px;box-shadow:0 8px 28px rgba(0,0,0,.18);padding:18px 18px 16px;font:15px/1.5 Jost,Arial,sans-serif}'+
    '#sn-cc p{margin:0 0 12px}#sn-cc a{color:#C85A17}'+
    '#sn-cc .b{display:flex;gap:10px;flex-wrap:wrap}'+
    '#sn-cc button{flex:1 1 140px;min-height:44px;border-radius:999px;font:600 15px Jost,Arial,sans-serif;cursor:pointer;border:2px solid #2D3A24}'+
    '#sn-cc .acc{background:#2D3A24;color:#FAF6EE}#sn-cc .rej{background:transparent;color:#2D3A24}'+
    '#sn-cs{position:fixed;left:12px;bottom:12px;z-index:2147483645;background:#FAF6EE;color:#2D3A24;border:1px solid #556B3E;border-radius:999px;padding:6px 12px;font:13px Jost,Arial,sans-serif;cursor:pointer;opacity:.85}';

  /* Keep the banner and the Cookie settings button above a page's fixed bottom booking bar (.bar) */
  function barOffset(){
    var b=document.querySelector('.bar');
    if(!b)return 0;
    var cs=getComputedStyle(b);
    if(cs.position!=='fixed'||cs.display==='none')return 0;
    return b.offsetHeight||0;
  }
  function showBanner(){
    if(document.getElementById('sn-cc'))return;
    var d=document.createElement('div');
    d.id='sn-cc'; d.setAttribute('role','dialog'); d.setAttribute('aria-label','Cookie choices');
    d.innerHTML='<p>We use essential cookies so this site works. With your OK, we also use marketing cookies (Meta Pixel) to see how our adverts perform. You can change your choice any time. <a href="https://www.staynatural.world/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a></p>'+
      '<div class="b"><button type="button" class="rej">Reject</button><button type="button" class="acc">Accept</button></div>';
    var o=barOffset(); if(o)d.style.bottom=(o+12)+'px';
    document.body.appendChild(d);
    d.querySelector('.acc').onclick=function(){ setChoice('yes'); d.remove(); loadPixel(); showSettings(); };
    d.querySelector('.rej').onclick=function(){ setChoice('no'); d.remove(); showSettings(); };
  }
  function showSettings(){
    if(document.getElementById('sn-cs'))return;
    var s=document.createElement('button');
    s.id='sn-cs'; s.type='button'; s.textContent='Cookie settings';
    s.onclick=function(){ s.remove(); showBanner(); };
    var o=barOffset(); if(o)s.style.bottom=(o+8)+'px';
    document.body.appendChild(s);
  }
  function start(){
    var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
    var c=getChoice();
    if(c==='yes'){ loadPixel(); showSettings(); }
    else if(c==='no'){ showSettings(); }
    else { showBanner(); }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start); else start();
})();
