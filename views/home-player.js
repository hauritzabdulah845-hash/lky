const {safeAudioUrl,safeMediaUrl}=require('./course');
const {escapeHtml:esc}=require('../lib/markdown');

function mountLessons(lessons){
  const byId=id=>document.getElementById(id);
  const audio=byId('lessonAudio'), mini=byId('lessonMini'), card=byId('lessonCard');
  let index=0, visible=true, started=false, resume=0;
  const key='zhixun_course_progress';
  function progress(){try{return JSON.parse(localStorage.getItem(key))||{};}catch{return {};}}
  function save(){
    if(!audio.currentTime || !started) return;
    const {id,title}=lessons[index];
    try{
      const all=progress(),pos=Math.floor(audio.currentTime);
      all[id]={pos,duration:Math.floor(audio.duration||0),ts:Date.now(),done:audio.ended,title};
      localStorage.setItem(key,JSON.stringify(all));
      localStorage.setItem('zhixun_course_pos_'+id,String(audio.ended?0:pos));
    }catch{}
  }
  function update(){
    mini.hidden=visible||!started;
    byId('miniToggle').textContent=audio.paused?'▶':'Ⅱ';
    byId('lessonToggle').textContent=audio.paused?'▶':'Ⅱ';
    byId('listenNow').textContent=!audio.paused?'Ⅱ 暂停收听':audio.ended?'▶ 再听一遍':resume||audio.currentTime?'▶ 继续收听':index===0?'▶ 免费听新人第一课':'▶ 免费收听本节';
  }
  function select(i){
    save(); started=false; audio.pause(); index=i;
    const c=lessons[i],state=progress()[c.id];
    resume=state&&!state.done?Number(state.pos)||0:0;
    audio.src=c.url;
    byId('lessonTitle').textContent=byId('miniName').textContent=c.title;
    byId('lessonLink').href=byId('miniName').href='/course/'+encodeURIComponent(c.id);
    byId('lessonNumber').textContent='第 '+String(i+1).padStart(2,'0')+' 课 · '+(c.slides?'音频 + 同步课件':'音频课程');
    byId('lessonArt').src=c.cover||byId('lessonArt').dataset.fallback;
    card.classList.toggle('customArt',!!c.cover);
    byId('lessonMessage').textContent='';
    update();
  }
  audio.onloadedmetadata=()=>{if(resume>0&&resume<audio.duration)audio.currentTime=resume;};
  function toggle(){
    if(audio.paused)audio.play().catch(e=>{if(e.name!=='AbortError')byId('lessonMessage').textContent='未能播放，请打开完整课程重试。';});
    else audio.pause();
  }
  audio.onplay=()=>{started=true;byId('lessonMessage').textContent='';update();};
  audio.onpause=()=>{save();update();};
  audio.onended=()=>{save();byId('lessonMessage').textContent='本节已听完，去目录选择下一课。';update();};
  window.addEventListener('pagehide',save);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save();});
  byId('lessonToggle').onclick=byId('miniToggle').onclick=byId('listenNow').onclick=toggle;
  byId('miniClose').onclick=()=>{audio.pause();started=false;update();};
  const all=progress();
  let latest=0,when=0;
  lessons.forEach((c,i)=>{
    const p=all[c.id];
    if(p&&p.ts>when){latest=p.done?(i+1)%lessons.length:i;when=p.ts;}
    const btn=byId('lessonRow'+i);
    if(btn){
      if(p?.done)btn.textContent='✓ 已听完';else if(p?.pos)btn.textContent='继续听';
      btn.onclick=()=>{if(i!==index)select(i);toggle();};
    }
  });
  select(latest);
  if(window.IntersectionObserver)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();}).observe(card);
}
module.exports=function homePlayer(courses,photo){
  const lessons=courses.filter(c=>c.published!==false&&c.series==='新人课程'&&safeAudioUrl(c.audioUrl)).map(c=>({id:c.id,title:c.title,url:safeAudioUrl(c.audioUrl),cover:safeMediaUrl(c.coverUrl),duration:c.duration||'',slides:!!c.slides?.length}));
  if(!lessons.length)return null;
  return {
    card:`<div id="lessonCard"><div class="lessonPoster"><img id="lessonArt" data-fallback="${photo}" alt=""><div class="lessonBrand">链客云光哥 · 实战讲解<strong>新人必修课</strong></div><button id="lessonToggle" aria-label="播放或暂停新人课程">▶</button></div>
    <div class="lessonInfo"><small id="lessonNumber"></small><a id="lessonTitle" href="/course">${esc(lessons[0].title)}</a><audio id="lessonAudio" controls preload="metadata"></audio><p id="lessonMessage" role="status"></p><a id="lessonLink" class="text-link" href="/course">打开完整课程 →</a></div></div>`,
    list:`<section id="newLessons"><div class="container"><h2 class="sec-title">第一次来？从这里开始</h2><p>新人课程 · ${lessons.length} 节可收听</p>${lessons.slice(0,4).map((c,i)=>`<div class="lessonLine"><b>0${i+1}</b><a href="/course/${encodeURIComponent(c.id)}">${esc(c.title)}<small>${esc(c.duration)}${c.slides?' · 同步课件':''}</small></a><button id="lessonRow${i}" class="btn btn-ghost">▶ 试听</button></div>`).join('')}<a class="text-link" href="/course">查看全部新人课程 →</a></div></section>
    <div id="lessonMini" hidden><button id="miniToggle" aria-label="播放或暂停">▶</button><a id="miniName"></a><button id="miniClose" aria-label="关闭播放器">×</button></div>
    <script>(${mountLessons.toString()})(${JSON.stringify(lessons).replace(/</g,'\\u003c')})</script>`
  };
};
