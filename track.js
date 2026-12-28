/* Visitor log for decode.staynatural.world (loaded by meta-pixel.js).
   No "Accept": one anonymous count per page view (page, source, city, device). No ID, nothing stored on the device.
   "Accept": one row per visit (time spent, clicks, and the visitor's name only if they give it in a form or personal link).
   "Don't count me" (or ?nocount): nothing is sent. */
(function(){
  if(window.snTrack)return;
  var API='https://qvmpsdcgbmcnummanepr.supabase.co/functions/v1/hit';
  var KEY='sb_publishable_0cMAv1EVDhnCFiD75bi-3g_EiKhLA3n';
  var live=location.hostname==='decode.staynatural.world';
  function get(s,k){try{return window[s].getItem(k);}catch(e){return null;}}
  function set(s,k,v){try{if(v===null)window[s].removeItem(k);else window[s].setItem(k,v);}catch(e){}}
  function off(){return get('localStorage','sn_no_count')==='1';}
  function send(body){
    if(!live||off())return;
    try{fetch(API,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',apikey:KEY},body:JSON.stringify(body)}).catch(function(){});}catch(e){}
  }
  function uuid(){
    if(window.crypto&&crypto.randomUUID)return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g,function(){return (Math.random()*16|0).toString(16);});
  }
  var q=new URLSearchParams(location.search);
  function source(){
    var u=q.get('utm_source');
    if(u)return u;
    if(q.get('fbclid'))return 'Facebook or Instagram';
    var h='';try{h=new URL(document.referrer).hostname.replace(/^www\./,'');}catch(e){}
    if(!h)return 'Direct';
    return h===location.hostname?'Inside the site':h;
  }
  var w=window.innerWidth, device=w<700?'Phone':w<1100?'Tablet':'Computer';
  var page=location.pathname.replace(/index\.html$/,'').replace(/\.html$/,'')||'/';
  var from=source(), campaign=q.get('utm_campaign')||'';
  send({t:'count',page:page,source:from,device:device});

  var on=false,id=uuid(),visitor=null,returning=false,name=window.snP||'',actions=[],seconds=0,scroll=0,last=Date.now(),dirty=false,playing=0;
  function act(type,label){
    if(!on||actions.length>=50)return;
    actions.push({type:type,label:String(label).replace(/\s+/g,' ').trim().slice(0,100),at:new Date().toISOString()});
    dirty=true;
  }
  function flush(){
    if(!on||!dirty)return;
    send({t:'visit',id:id,visitor:visitor,returning:returning,page:page,source:from,campaign:campaign,device:device,
      seconds:Math.round(seconds),scroll:scroll,name:name,actions:actions.splice(0)});
    dirty=false;
  }
  setInterval(function(){
    if(on&&document.visibilityState==='visible'&&(playing>0||Date.now()-last<120000)){seconds+=1;dirty=true;}
  },1000);
  setInterval(flush,15000);
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')flush();else last=Date.now();});
  window.addEventListener('pagehide',flush);
  ['pointerdown','keydown','scroll','touchstart','mousemove'].forEach(function(n){window.addEventListener(n,function(){last=Date.now();},{passive:true});});
  window.addEventListener('scroll',function(){
    var h=document.documentElement.scrollHeight-window.innerHeight;
    var p=h>0?Math.min(100,Math.round(window.scrollY/h*100)):100;
    if(p>scroll){scroll=p;dirty=true;}
  },{passive:true});
  function where(a){
    var h=a.getAttribute('href')||'';
    if(/^mailto:/i.test(h))return 'email';
    if(/^tel:/i.test(h))return 'phone';
    if(/wa\.me|whatsapp/i.test(h))return 'WhatsApp';
    if(h.charAt(0)==='#')return h;
    try{var u=new URL(h,location.href);return (u.hostname===location.hostname?'':u.hostname)+u.pathname;}catch(e){return '';}
  }
  /* Only button and link wording is read, never what someone types. */
  document.addEventListener('click',function(e){
    var el=e.target.closest&&e.target.closest('a,button,summary,[role="button"]');
    if(!el||el.closest('#sn-cc,#sn-cs'))return;
    var label=el.getAttribute('aria-label')||el.textContent||'';
    act('click',label.replace(/\s+/g,' ').trim().slice(0,60)+(el.tagName==='A'?' → '+where(el):''));
    if(el.tagName==='A')flush();
  },true);
  document.addEventListener('submit',function(e){
    if(!on)return;
    var n=e.target.querySelector&&e.target.querySelector('input[autocomplete="name"]');
    if(n&&n.value.trim())name=n.value.trim().slice(0,80);
    act('form','Sent a form'); flush();
  },true);
  document.addEventListener('play',function(e){
    if(e.target.muted||e.target.autoplay)return;
    playing++; act('play',e.target.tagName==='VIDEO'?'Played a video':'Played audio');
  },true);
  ['pause','ended'].forEach(function(n){document.addEventListener(n,function(e){if(!e.target.muted&&!e.target.autoplay&&playing>0)playing--;},true);});

  window.snTrack={
    consent:function(yes){
      if(yes&&!off()){
        visitor=get('localStorage','sn_vid');
        /* "returning" = seen before in an earlier browser session */
        if(!visitor){visitor=uuid();set('localStorage','sn_vid',visitor);set('sessionStorage','sn_new','1');}
        returning=get('sessionStorage','sn_new')!=='1';
        on=true; dirty=true; last=Date.now(); flush();
      }else{ on=false; actions=[]; set('localStorage','sn_vid',null); }
    }
  };
})();
