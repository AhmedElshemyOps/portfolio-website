import('/portfolio-links.js').catch(()=>{});
(() => {
 const footer=document.querySelector('.footlegal');
 function button(text,act){const b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',act);return b}
 const top=button('Back to top',()=>{window.scrollTo(0,0);const heading=document.querySelector('main h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}});
 footer?.append(top);
 const preserved=document.body.hasAttribute('data-portfolio-page');
 const article=document.querySelector('.reading-body') || (preserved && (document.querySelector('main .article-body') || document.querySelector('main')));
 if(!article)return;
 const side=document.querySelector('.reading-side details');
 if(side) enableSectionFinder(side);
 function enableSectionFinder(contents){
   const original=contents.querySelector(':scope > nav, :scope > ol');
   if(!original)return;
   const links=Array.from(original.querySelectorAll('a[href^="#"]'))
     .filter(link=>document.getElementById(link.hash.slice(1)));
   if(links.length<8)return;
   const finder=document.createElement('div');
   finder.className='section-finder';
   const label=document.createElement('label');
   label.textContent='Find a section';
   const input=document.createElement('input');
   input.type='search';
   input.autocomplete='off';
   label.append(input);
   const status=document.createElement('span');
   status.setAttribute('role','status');
   const results=document.createElement('ul');
   results.setAttribute('aria-label','Matching sections');
   results.hidden=true;
   finder.append(label,status,results);
   original.before(finder);
   function updateMatches(){
     const terms=input.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
     original.hidden=terms.length>0;
     results.hidden=!terms.length;
     results.replaceChildren();
     status.textContent='';
     if(!terms.length)return;
     const matches=links.filter(link=>terms.every(term=>link.textContent.toLocaleLowerCase().includes(term)));
     for(const link of matches){
       const item=document.createElement('li');
       const target=document.createElement('a');
       target.href=link.getAttribute('href');
       target.textContent=link.textContent;
       item.append(target);
       results.append(item);
     }
     status.textContent=matches.length ? matches.length+' matching section'+(matches.length===1?'':'s') : 'No matching sections. Try another word.';
   }
   results.addEventListener('click',event=>{
     const link=event.target.closest('a');
     if(!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
     const heading=document.getElementById(link.hash.slice(1));
     if(!heading)return;
     event.preventDefault();
     location.hash=link.hash;
     heading.tabIndex=-1;
     heading.focus({preventScroll:true});
     heading.scrollIntoView({block:'start'});
   });
   input.addEventListener('input',updateMatches);
   input.addEventListener('keydown',event=>{
     if(event.key==='Escape' && input.value){
       event.preventDefault();
       input.value='';
       updateMatches();
     }
   });
 }
 if(side && matchMedia('(max-width:800px)').matches)side.open=false;
 const panel=document.createElement('div');panel.className='read-tools';
 const head=document.querySelector('.reader-head,.article-page-header,main .series-hero,main .discovery-hero,main h1');if(head)head.after(panel);else article.prepend(panel);
 function pref(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{}}
 const font=button('Larger text',()=>{const on=!article.classList.contains('big-type');article.classList.toggle('big-type',on);font.setAttribute('aria-pressed',on);pref('aq-large',String(on))});
 const large=pref('aq-large')==='true';article.classList.toggle('big-type',large);font.setAttribute('aria-pressed',large);
 const focus=button('Focus mode',()=>{const on=document.body.classList.toggle('focus-reading');focus.setAttribute('aria-pressed',on)});focus.setAttribute('aria-pressed','false');
 panel.append(font,focus,button('Print article',()=>window.print()));
 const progress=document.createElement('progress');progress.className='reading-progress';progress.max=1;progress.setAttribute('aria-label','Reading progress');if(preserved || !document.querySelector('.article-progress-track'))document.body.prepend(progress);
 function update(){const r=article.getBoundingClientRect();progress.value=Math.max(0,Math.min(1,(innerHeight-r.top)/r.height))}
 addEventListener('scroll',update,{passive:true});addEventListener('resize',update);update();
 const key='aq-section:'+location.pathname;const last=pref(key);
 if(!location.hash && last && document.getElementById(last)){const a=document.createElement('a');a.href='#'+last;a.textContent='Resume at saved section';panel.append(a)}
 const headings=article.querySelectorAll('h2[id]');const items=side?Array.from(side.querySelectorAll('a[href^="#"]')):[];
 if('IntersectionObserver' in window){const obs=new IntersectionObserver(entries=>{for(const e of entries){if(!e.isIntersecting)continue;pref(key,e.target.id);for(const l of items){if(l.hash.slice(1)===e.target.id)l.setAttribute('aria-current','location');else l.removeAttribute('aria-current')}}},{rootMargin:'0px 0px -60% 0px'});headings.forEach(h=>obs.observe(h))}
 for(const img of article.querySelectorAll('figure img')){if(img.closest('a'))continue;const a=document.createElement('a');a.href=img.src;a.target='_blank';a.rel='noopener';a.setAttribute('aria-label','Enlarge '+(img.alt||'diagram'));img.replaceWith(a);a.append(img)}
 const slug=document.querySelector('[data-reader-slug]')?.dataset.readerSlug || location.pathname.replace(/index\.html$/, '').split('/').filter(Boolean).pop();
 const canonical=document.querySelector('link[rel=canonical]')?.href;
 if(canonical && new URL(canonical).hostname==='ahmedqualityops.com'){const share=document.createElement('a');share.href=canonical;share.dataset.publicPermalink='';share.textContent='Public article link';panel.append(share)}
 fetch('/article-media.json').then(r=>r.ok?r.json():{}).then(index=>{
 const list=index[slug];if(!list?.length)return;
 const section=document.createElement('section');section.id='article-videos';section.className='video-companion';
 const title=document.createElement('h2');title.textContent='Watch alongside this article';section.append(title);
 const frameBox=document.createElement('div');const external=document.createElement('a');
 const selector=document.createElement('select');selector.setAttribute('aria-label','Choose a companion video');
 list.forEach((v,i)=>selector.add(new Option((v.short?'Short · ':'Video · ')+v.title,String(i))));
 function show(){const v=list[Number(selector.value)||0];frameBox.className='video-stage '+(v.short?'vertical':'wide');const play=button('Play '+(v.short?'Short':'video')+' · '+v.title,()=>{const player=document.createElement('iframe');player.src='https://www.youtube-nocookie.com/embed/'+v.id+'?autoplay=1';player.title=v.title;player.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';player.allowFullscreen=true;player.referrerPolicy='strict-origin-when-cross-origin';frameBox.replaceChildren(player)});play.style.backgroundImage='linear-gradient(0deg,rgba(12,32,25,.93),rgba(12,32,25,.15)),url(https://i.ytimg.com/vi/'+v.id+'/hqdefault.jpg)';frameBox.replaceChildren(play);external.href='https://www.youtube.com/watch?v='+v.id;external.textContent='Watch on YouTube'}
 selector.addEventListener('change',show);if(list.length>1)section.append(selector);section.append(frameBox,external);show();
 const old=Array.from(article.querySelectorAll('h2')).find(h=>h.textContent==='Watch alongside this article');
 if(old && !preserved){if(old.nextElementSibling?.tagName==='UL')old.nextElementSibling.remove();old.replaceWith(section)}else{const end=article.querySelector('#further-reading');if(end)end.before(section);else article.append(section)}
 const jump=document.createElement('a');jump.href='#article-videos';jump.textContent='Watch video'+(list.length>1?'s':'');panel.prepend(jump);if(location.hash==='#article-videos')section.scrollIntoView()
 }).catch(()=>{});
})();

document.addEventListener('click', event => {
  const anchor = event.target.closest?.('a[href]');
  if (!anchor || !window.AhmedAnalytics) return;
  const url = new URL(anchor.href, location.href);
  let name;
  if (url.protocol === 'mailto:' || url.protocol === 'tel:' || url.hostname === 'wa.me') name = 'contact_click';
  else if (url.pathname.endsWith('/Ahmed-Mahmoud-CV.pdf')) name = 'cv_download';
  else if (url.pathname.startsWith('/live-demos/')) name = 'demo_open';
  if (name) window.AhmedAnalytics.event(name, {page_path: location.pathname});
});
