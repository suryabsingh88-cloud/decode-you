(() => {
 const scenes=[...document.querySelectorAll('.living-art')], button=document.getElementById('motionToggle'), pref=matchMedia('(prefers-reduced-motion: reduce)');
 if(!scenes.length)return;
 let paused=pref.matches;
 const observer='IntersectionObserver' in window ? new IntersectionObserver(entries=>{for(const e of entries)e.target.classList.toggle('is-view',e.isIntersecting);},{threshold:.01}) : null;
 function sync(){document.body.classList.toggle('motion-paused',paused||document.hidden||pref.matches);if(button){button.setAttribute('aria-pressed',String(paused));button.textContent=paused?'Resume illustration motion':'Pause ink & illustration motion';button.hidden=pref.matches;}}
 scenes.forEach(e=>observer?observer.observe(e):e.classList.add('is-view'));
 button?.addEventListener('click',()=>{paused=!paused;sync()});
 pref.addEventListener?.('change',()=>{paused=pref.matches;sync()});
 document.addEventListener('visibilitychange',sync);
 sync();
})();