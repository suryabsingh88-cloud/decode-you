/* Meta Pixel for decode.staynatural.world. One file, loaded on every page. */
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init','1000851008718220');
fbq('track','PageView');
/* InitiateCheckout: any click on a Register button that goes to the Decode You booking page */
document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a');
  if(!a)return;
  var h=a.getAttribute('href')||'';
  if(h.indexOf('service-page/decode-you')>-1&&/register/i.test(a.textContent)){
    fbq('track','InitiateCheckout',{value:19.00,currency:'GBP',content_name:'Decode You workshop'});
  }
},true);
