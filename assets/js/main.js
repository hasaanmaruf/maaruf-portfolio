(function(){
window.sendMessage=function(d){return fetch('/api/contact',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(d)}).then(function(r){return r.json().catch(function(){return{}}).then(function(j){return{ok:r.ok&&j.stored===true,error:r.ok?'':j.error}})}).catch(function(){return{ok:false}})};
var $=function(s,r){return(r||document).querySelector(s)},$$=function(s,r){return[].slice.call((r||document).querySelectorAll(s))};
var page=document.currentScript.dataset.page,fine=matchMedia('(hover:hover) and (pointer:fine)').matches,once=0,io;
function init(){
 var hd=$('.hd');function sc(){var h=$('.hd');h&&h.classList.toggle('sc',scrollY>30)}sc();if(!once)addEventListener('scroll',sc,{passive:true});
 var bg=$('.bg');bg&&bg.addEventListener('click',function(){$('.hd').classList.toggle('open')});$$('.nv a').forEach(function(a){a.addEventListener('click',function(){$('.hd').classList.remove('open')})});
 if(io)io.disconnect();io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;var t=e.target;t.classList.add('in');io.unobserve(t);$$('.num',t).forEach(count)})},{threshold:.15});
 $$('.rv').forEach(function(el,i){el.style.transitionDelay=(i%4)*70+'ms';io.observe(el)});
 function count(n){var to=+n.dataset.n,t0=performance.now();(function f(t){var p=Math.min((t-t0)/1600,1);n.textContent=Math.round(to*(1-Math.pow(1-p,3)));p<1&&requestAnimationFrame(f)})(t0)}
 $$('.card').forEach(function(c){c.addEventListener('mousemove',function(e){var r=c.getBoundingClientRect();c.style.setProperty('--mx',e.clientX-r.left+'px');c.style.setProperty('--my',e.clientY-r.top+'px')})});
 if(fine){$$('.tilt').forEach(function(f){var w=f.parentNode;w.addEventListener('mousemove',function(e){var r=w.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;f.style.transform='rotateY('+x*14+'deg) rotateX('+-y*14+'deg)'});w.addEventListener('mouseleave',function(){f.style.transform=''})});
  $$('.mag').forEach(function(b){b.addEventListener('mousemove',function(e){var r=b.getBoundingClientRect();b.style.transform='translate('+(e.clientX-r.left-r.width/2)*.25+'px,'+(e.clientY-r.top-r.height/2)*.35+'px) scale(1.05)'});b.addEventListener('mouseleave',function(){b.style.transform=''})})}
 var rt=$('.rot');clearInterval(window._rt);if(rt){var w=[];try{w=JSON.parse(rt.dataset.w)}catch(e){}var i=0;if(w.length>1)window._rt=setInterval(function(){rt.classList.add('o');setTimeout(function(){i=(i+1)%w.length;rt.textContent=w[i];rt.classList.remove('o')},350)},2200)}
 var tr=$('.tr');clearInterval(window._sl);if(tr){var n=tr.children.length,k=0,dots=$$('.dots i');var go=function(j){k=(j+n)%n;tr.style.transform='translateX(-'+k*100+'%)';dots.forEach(function(d,x){d.classList.toggle('on',x==k)})};
  var auto=function(){clearInterval(window._sl);window._sl=setInterval(function(){go(k+1)},6000)};go(0);auto();
  $('.pv').onclick=function(){go(k-1);auto()};$('.nx').onclick=function(){go(k+1);auto()};dots.forEach(function(d,x){d.onclick=function(){go(x);auto()}});
  var sx=0;tr.parentNode.addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});tr.parentNode.addEventListener('touchend',function(e){var d=e.changedTouches[0].clientX-sx;if(Math.abs(d)>45){go(k+(d<0?1:-1));auto()}})}
 var cf=$('.cfm');if(cf){var rl={name:function(v){return v.trim().length<2?'Please enter your name.':''},email:function(v){return/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())?'':'Please enter a valid email address.'},whatsapp:function(v){return!v.trim()||/^\+?[\d\s\-()]{7,20}$/.test(v.trim())?'':'Please enter a valid WhatsApp number.'},service:function(v){return v?'':'Please choose a service.'},message:function(v){return v.trim().length<10?'Please write at least 10 characters.':''}};
  var els=$$('[name]',cf).filter(function(e){return rl[e.name]&&e.type!='hidden'});
  function chk(e){var m=rl[e.name](e.value),f=e.closest('.fld');f.classList.toggle('bad',!!m);$('.err',f).textContent=m;e.setAttribute('aria-invalid',!!m);return!m}
  els.forEach(function(e){e.addEventListener('blur',function(){chk(e)});['input','change'].forEach(function(t){e.addEventListener(t,function(){if(e.closest('.fld').classList.contains('bad'))chk(e)})})});
  var bt=$('button[type=submit]',cf),fe=$('.fe',cf),ok=$('.ok'),busy=0;
  cf.addEventListener('submit',function(ev){ev.preventDefault();if(busy)return;var bad=els.filter(function(e){return!chk(e)});if(bad.length){bad[0].focus();bad[0].scrollIntoView({behavior:'smooth',block:'center'});return}
   var d={};$$('[name]',cf).forEach(function(e){d[e.name]=e.value.trim()});busy=1;fe.hidden=true;bt.disabled=true;bt.textContent='Sending…';
   window.sendMessage(d).then(function(r){busy=0;bt.disabled=false;bt.textContent=bt.dataset.t;
    if(r.ok){cf.hidden=true;ok.hidden=false;$('h3',ok).focus();ok.scrollIntoView({behavior:'smooth',block:'center'})}
    else{fe.textContent=r.error||"Your message couldn't be sent because the contact server isn't connected yet.";fe.hidden=false}})});
  $('.again',ok).addEventListener('click',function(){cf.reset();$$('.fld.bad',cf).forEach(function(f){f.classList.remove('bad');$('.err',f).textContent=''});ok.hidden=true;cf.hidden=false;els[0].focus()})}
 var ft=$('#feat');if(ft){var fb=$('.fb',ft),cards=$$('.tc');function pick(c){cards.forEach(function(x){x.classList.toggle('on',x===c);x.setAttribute('aria-pressed',x===c)});
  fb.classList.add('fd');setTimeout(function(){$('.ft-tag',ft).textContent=$('.rt',c).textContent;$('.ft-q',ft).textContent=$('.rq',c).textContent;$('.ft-n',ft).textContent=$('.rn',c).textContent;$('.ft-r',ft).textContent=$('.rr',c).textContent;var a=$('.av',ft),b=$('.av',c);a.textContent=b.textContent;a.style.background=b.style.background;fb.classList.remove('fd')},260);ft.scrollIntoView({behavior:'smooth',block:'start'})}
  cards.forEach(function(c){c.addEventListener('click',function(){pick(c)});c.addEventListener('keydown',function(e){if(e.key=='Enter'||e.key==' '){e.preventDefault();pick(c)}})})}
 $$('.vd[data-id]').forEach(function(v){function pl(){var f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+v.dataset.id+'?autoplay=1&rel=0';f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.title='Video';v.innerHTML='';v.appendChild(f);v.classList.add('pg');v.removeAttribute('role');v.removeAttribute('tabindex')}v.addEventListener('click',pl);v.addEventListener('keydown',function(e){if(e.key=='Enter'||e.key==' '){e.preventDefault();pl()}})});
 var vw=$('.vw');if(vw){var last=null;function op(c){last=c;var im=$('img',vw);im.src=$('.shot img',c).getAttribute('src');im.alt=$('h3',c).textContent;$('.vt h3',vw).textContent=$('h3',c).textContent;$('.vt p',vw).textContent=$('p',c).textContent;vw.classList.add('on');vw.setAttribute('aria-hidden','false');document.documentElement.style.overflow='hidden';$('.vx',vw).focus()}
  window._cv=function(){var v=$('.vw');if(!v||!v.classList.contains('on'))return;v.classList.remove('on');v.setAttribute('aria-hidden','true');document.documentElement.style.overflow='';last&&last.focus()};
  $$('.wk').forEach(function(c){c.addEventListener('click',function(){op(c)});c.addEventListener('keydown',function(e){if(e.key=='Enter'||e.key==' '){e.preventDefault();op(c)}})});
  vw.addEventListener('click',function(e){if(e.target===vw||e.target.classList.contains('vb')||e.target.closest('.vx'))window._cv()})}
 if(!once)document.addEventListener('keydown',function(e){if(e.key=='Escape'&&window._cv)window._cv();if(e.key=='Tab'&&$('.vw.on')){e.preventDefault();$('.vx').focus()}});
 once=1}
function cursor(){if(!fine)return;document.documentElement.classList.add('cur');var d=$('#cd'),r=$('#cr'),x=0,y=0,rx=0,ry=0;
 addEventListener('mousemove',function(e){x=e.clientX;y=e.clientY;d.style.transform='translate('+x+'px,'+y+'px)'});
 (function l(){rx+=(x-rx)*.15;ry+=(y-ry)*.15;r.style.transform='translate('+rx+'px,'+ry+'px)';requestAnimationFrame(l)})();
 document.addEventListener('mouseover',function(e){r.classList.toggle('h',!!e.target.closest('a,button'))})}
function start(){var p=$('#pre');requestAnimationFrame(function(){p&&p.classList.add('off');document.documentElement.classList.add('go')})}
function boot(){var done=0,gen=page=='cat:'||page=='member:',pg=page=='cat:'?'cat:'+((location.pathname.match(/work-([^\/]+?)(?:\.html)?$/)||[])[1]||''):page=='member:'?'member:'+((location.pathname.match(/team-([^\/]+?)(?:\.html)?$/)||[])[1]||''):page;
 function fin(){if(done++)return;init();cursor();start()}
 var CK='hm_c1',cache=null;try{cache=JSON.parse(localStorage.getItem(CK)||'null')}catch(e){}
 function save(j){try{localStorage.setItem(CK,JSON.stringify({hash:j.hash,content:j.content}))}catch(e){}}
 function put(d,h){var a=$('#app');a.innerHTML=Render.page(pg,d);a.dataset.h=h||'';$('#theme').textContent=Render.theme(d.theme);document.title=Render.titleOf(pg,d);
  var ic=$('link[rel=icon]');if(d.site.favicon){if(!ic){ic=document.createElement('link');ic.rel='icon';document.head.appendChild(ic)}ic.href=d.site.favicon}else if(ic)ic.remove();var pb=$('#pre b');if(pb)pb.textContent=d.site.initials;if(done)init()}
 var a0=$('#app');if(cache&&cache.hash&&cache.content&&(!a0.innerHTML.trim()||cache.hash!==a0.dataset.h)){try{put(cache.content,cache.hash)}catch(e){}}
 var warm=!!(cache&&cache.hash&&a0.innerHTML.trim());if(warm)fin();else setTimeout(fin,gen?4000:900);
 fetch('/api/version',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(v){var a=$('#app'),need=!a.innerHTML.trim();
  if(v&&v.hash&&(need||v.hash!==a.dataset.h))return fetch('/api/content',{cache:'no-store'}).then(function(r){return r.json()}).then(function(j){put(j.content,j.hash);save(j)});
  if(!v&&need)return fetch('content/content.json').then(function(r){return r.json()}).then(function(j){put(j,'')})}).catch(function(){}).then(fin)}
function lbInit(){
 var lb=document.createElement('div');lb.className='lb';lb.setAttribute('role','dialog');lb.setAttribute('aria-modal','true');lb.setAttribute('aria-hidden','true');
 lb.innerHTML='<div class="lbb"></div><button class="lbx" type="button" aria-label="Close">&times;</button><button class="lbn lbp" type="button" aria-label="Previous">&#8249;</button><button class="lbn lbq" type="button" aria-label="Next">&#8250;</button><div class="lbc"><div class="lbm"></div><p class="lbt"></p></div>';
 document.body.appendChild(lb);
 var box=$('.lbm',lb),cap=$('.lbt',lb),pv=$('.lbp',lb),nx=$('.lbq',lb),list=[],ix=0,from=null;
 function show(i){ix=(i+list.length)%list.length;var d=list[ix].dataset,k=d.k,r=d.r||'16:9',src=d.s,el;
  box.innerHTML='';box.className='lbm '+(k=='img'?'ri':k=='shot'?'rs':(r=='9:16'?'r916':r=='1:1'?'r11':'r169'));
  if(k=='img'||k=='shot'){el=document.createElement('img');el.src=src;el.alt=d.t||''}
  else if(k=='video'){el=document.createElement('video');el.src=src;el.controls=true;el.autoplay=true;el.playsInline=true}
  else{el=document.createElement('iframe');el.src=k=='yt'?'https://www.youtube-nocookie.com/embed/'+src+'?autoplay=1&rel=0&playsinline=1':src;el.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';el.allowFullscreen=true;el.title=d.t||'Video'}
  box.appendChild(el);cap.textContent=d.t||'';pv.hidden=nx.hidden=list.length<2}
 function open(t){from=t;var g=t.closest('.wg,.swg,.xg');list=g?[].slice.call(g.querySelectorAll('[data-lb]')):[t];show(Math.max(0,list.indexOf(t)));
  lb.classList.add('on');lb.setAttribute('aria-hidden','false');document.documentElement.style.overflow='hidden';$('.lbx',lb).focus()}
 function close(){if(!lb.classList.contains('on'))return;lb.classList.remove('on');lb.setAttribute('aria-hidden','true');box.innerHTML='';document.documentElement.style.overflow='';from&&from.focus&&from.focus()}
 document.addEventListener('click',function(e){
  var t=e.target.closest('[data-lb]');if(t){e.preventDefault();open(t)}});
 lb.addEventListener('click',function(e){if(e.target.classList.contains('lbb')||e.target.closest('.lbx')||e.target===$('.lbc',lb))close()});
 pv.addEventListener('click',function(){show(ix-1)});nx.addEventListener('click',function(){show(ix+1)});
 document.addEventListener('keydown',function(e){if(!lb.classList.contains('on'))return;if(e.key=='Escape')close();else if(e.key=='ArrowLeft'&&list.length>1)show(ix-1);else if(e.key=='ArrowRight'&&list.length>1)show(ix+1);else if(e.key=='Tab'){e.preventDefault();$('.lbx',lb).focus()}})}
function adminInit(){
 addEventListener('keydown',function(e){if(e.ctrlKey&&e.shiftKey&&e.altKey&&(e.code=='KeyA'||String(e.key).toLowerCase()=='a')){e.preventDefault();location.href='/admin/'}});
 var n=0,t0=0;document.addEventListener('click',function(e){if(!e.target.closest('.cp'))return;var now=Date.now();if(now-t0>2500)n=0;t0=now;if(++n>=7){n=0;location.href='/admin/'}})}
lbInit();adminInit();boot()})();
