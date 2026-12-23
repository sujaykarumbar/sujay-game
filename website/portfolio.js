'use strict';
const $=id=>document.getElementById(id);
const {github,email,personal,studio,developer,projects,work,skills}=catalog;
const frame=document.querySelector('iframe'),dialog=$('details'),content=$('modal-content');
const zones={
 about:['About me','Sky Penthouse'],projects:['Projects','Civic Museum'],
 agency:['WebMorph','Grand Hotel · Agency'],work:['Agency work','Botanical Atrium'],
 skills:['Skills','NovaTech HQ'],contact:['Contact','Cinema Café'],
 journey:['Education & journey','Sky Penthouse'],directory:['Portfolio','Sujay S G']
};
const out=(url,label,main=false)=>`<a class="entry-link ${main?'main-link':''}" href="${url}" target="_blank" rel="noopener noreferrer">${label} <span aria-hidden="true">↗</span></a>`;
const jump=(id,label)=>`<button class="entry-link" data-zone="${id}">${label} →</button>`;
const tags=list=>'<div class="tag-list">'+list.map(s=>'<span class="tag">'+s+'</span>').join('')+'</div>';
const picture=p=>typeof p.art==='number'?
 `<div aria-label="${p.name} illustration" role="img" class="panel-art tile-art" style="background-position:${p.art%3*50}% ${p.art>2?100:0}%"></div>`:
 `<img src="assets/${p.art}" class="panel-art ${p.contain?'contain':''}" style="object-position:50% ${100*(p.focus||.5)}%" alt="${p.name}">`;
function links(p){
 return `<div class="link-set">${p.live?out(p.live,'Visit website',true):''}${out(github+'/'+p.repo,'GitHub',!p.live)}${p.extra?out(github+'/'+p.extra,'Mobile project'):''}</div>`
}
function collection(key,arr){
 return `<div class="shelf">${arr.map((p,i)=>`<article class="entry">
   <button class="entry-head" data-zone="${key}:${i}" aria-label="Explore ${p.name}">${picture(p)}
   <span class="entry-title"><small>${p.title}</small><strong>${p.name}</strong></span></button>
   <p>${p.desc}</p>${links(p)}</article>`).join('')}</div>`
}
function detail(key,i){
 const list=catalog[key],p=list[i];
 return `<article class="feature">${picture(p)}
 <div><h4>${p.title}</h4><p class="lead">${p.desc}</p><p>${p.detail}</p>${tags(p.tech)}${links(p)}</div></article>
 <nav class="folio-pages" aria-label="Browse exhibits"><button data-zone="${key}:${(i+list.length-1)%list.length}">← Previous</button>
 <button data-zone="${key}">All ${key==='work'?'work':'projects'}</button><button data-zone="${key}:${(i+1)%list.length}">Next →</button></nav>`
}
function skillCard(s){
 return `<article class="entry">${picture(s)}<div class="entry-title"><small>${s.title}</small><strong>${s.name}</strong></div>
 <p>${s.desc}</p><div class="skill-detail">${tags(s.tech)}
 ${s.zone?jump(s.zone,'See agency work'):jump('projects:'+s.project,'See '+projects[s.project].name)}</div></article>`
}
const pages={
 directory:()=>`<div class="link-set top-links">${out(personal,'Personal portfolio',true)}${out(studio,'WebMorph Studio')}${out(developer,'Developer portfolio')}</div><div class="browse-grid">${Object.entries(zones).slice(0,6).map(([id,[name,place]],i)=>`<button class="browse-item" data-zone="${id}"><span>0${i+1}</span><span><strong>${name}</strong><small>${place}</small></span></button>`).join('')}</div>`,
 about:()=>`<div class="bio"><img src="assets/sujay.webp" alt="Sujay S G"><div><h4>WebMorph founder · India</h4><h3>I’m Sujay S G.</h3>
 <p>I’m studying Artificial Intelligence and Machine Learning for my B.E. and building WebMorph, my digital studio. I also go by Sujay Karkera.</p>
 <p>I like projects that start with a practical question. Can a phone help a fleet understand driving risk? Can a camera recognise a sign as someone makes it? Those questions led me to SafeDrive AI and SignBridge.</p>
 <div class="link-set">${out(personal,'Personal portfolio',true)}${out(developer,'Developer portfolio')}</div></div></div>
 <div class="link-set">${jump('journey','Education & journey')}${jump('projects','Browse projects')}${jump('contact','Get in touch')}</div>`,
 journey:()=>`<div class="story"><section><h4>Education</h4><h3>B.E. in Artificial Intelligence &amp; Machine Learning</h3><p>My engineering studies cover machine learning, statistics, databases and software development. I’m working towards a career in data science.</p></section>
 <section><h4>Applied research</h4><h3>Smart mobility and accessibility</h3><p>In my final-year project, I’m exploring driving risk with smartphone sensors and road images. In SignBridge, I’m working with live video and Indian Sign Language.</p>${jump('projects','View projects')}</section>
 <section><h4>Studio practice</h4><h3>From an idea to a working site</h3><p>At WebMorph I lead product engineering, from choosing the architecture to building the interface, integrating APIs and deploying the result.</p>${jump('agency','Explore WebMorph')}</section></div>`,
 projects:()=>collection('projects',projects)+`<div class="link-set">${out(github+'?tab=repositories','All repositories')}${out(personal,'Personal portfolio')}</div>`,
 agency:()=>`<div class="studio-intro">${picture({art:2,name:'WebMorph Studio'})}<div><h4>Digital studio</h4><h3>WebMorph</h3><p>I founded WebMorph to design and build websites, apps and AI tools for businesses. I lead engineering, from the first prototype to deployment.</p>
 <div class="link-set">${out(studio,'Agency portfolio',true)}${jump('work','Explore all seven websites')}${out(github+'/WebMorph','Studio GitHub')}</div></div></div>
 <div class="disciplines"><section><h3>Design &amp; web</h3><p>Brand sites, legal portfolios, online catalogues, booking flows and responsive interfaces.</p></section>
 <section><h3>Apps &amp; infrastructure</h3><p>Mobile products, SaaS dashboards, databases, authentication and API integrations.</p></section>
 <section><h3>AI &amp; creative</h3><p>Chatbots, document search, automated workflows, video and motion graphics.</p></section></div>
 <div class="link-set">${out(developer,'Founder portfolio')}${out('mailto:'+email+'?subject=WebMorph%20project','Discuss a project')}</div>`,
 work:()=>`<div class="link-set top-links">${out(studio,'WebMorph portfolio',true)}${jump('agency','About the agency')}</div>`+collection('work',work),
 skills:()=>`<div class="shelf">${skills.map(skillCard).join('')}</div><div class="link-set">${out(github+'/Invoice-management-system','Docker & SQL project')}${jump('journey','Education & journey')}</div>`,
 contact:()=>`<div class="profile-line"><img src="assets/sujay.webp" alt=""><div><h3>Sujay Karkera</h3>For internships, collaborations and WebMorph enquiries</div></div>
 <div class="contact-list">${[['Email',email,'mailto:'+email],['LinkedIn','Sujay Karkera','https://www.linkedin.com/in/sujay-karkera-376274379/'],['GitHub','@sujaykarumbar',github],['Instagram','@sujay.karkera','https://www.instagram.com/sujay.karkera/'],['Personal portfolio','sujaykarkera-liart.vercel.app',personal],['WebMorph Studio','Agency portfolio',studio]].map(([k,v,url])=>`<a class="contact-link" href="${url}" target="_blank" rel="noopener noreferrer"><strong>${k}</strong><span>${v} ↗</span></a>`).join('')}</div><div class="link-set"><button id="copy-email" class="entry-link">Copy email</button>${out('mailto:'+email+'?subject=WebMorph%20project','Start a project')}</div>`
};
let room=-1;
function openPanel(route){
 if(typeof route!=='string'||!/^([a-z]+)(:\d+)?$/.test(route))return;
 const [id,idx]=route.split(':'),i=Number(idx);
 if(!Object.hasOwn(pages,id))return;
 const item=idx!==undefined&&['work','skills','projects'].includes(id)&&catalog[id][i];
 if(idx!==undefined&&!item)return;
 $('modal-label').textContent=zones[id][1]+(item?'  /  '+(i+1)+' of '+catalog[id].length:'');
 $('modal-title').textContent=item?item.name:zones[id][0];
 $('modal-reward').textContent='';
 $('return').textContent=room<0?'Return to city':'Return to room';
 content.innerHTML=item?(id==='skills'?'<div class="single-skill">'+skillCard(item)+jump('skills','All skills')+'</div>':detail(id,i)):pages[id]();
 if(!dialog.open)dialog.showModal();
 content.scrollTop=0;$('close').focus({preventScroll:true});
}
document.addEventListener('click',async e=>{
 const z=e.target.closest('[data-zone]');
 if(z){openPanel(z.dataset.zone);return}
 if(e.target.closest('#copy-email')){
   try {await navigator.clipboard.writeText(email);$('modal-reward').textContent='Email copied'}
   catch{$('modal-reward').textContent=email}
 }
});
$('directory').onclick=()=>openPanel('directory');
$('close').onclick=$('return').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
window.addEventListener('message',e=>{
 if(e.source!==frame.contentWindow||e.origin!==location.origin)return;
 if(e.data?.type==='room')room=e.data.index;
 else openPanel(e.data)
});
new MutationObserver(()=>frame.contentWindow.postMessage({type:'dialog',open:dialog.open},location.origin)).observe(dialog,{attributes:true,attributeFilter:['open']});
dialog.addEventListener('close',()=>frame.focus());
