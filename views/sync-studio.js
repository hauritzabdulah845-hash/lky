// Serialized into the admin page; all state is local to one editing session.
function openSyncStudio() {
  const course = studio.preview;
  const pages = course.slides;
  const source = field('listenAudio');
  const length = Number.isFinite(source.duration) ? source.duration : parseTimeInput(course.duration);
  if (!length || !course.audioUrl) return alert('请先上传音频，等待时长识别完成');
  source.pause();
  const dialog = field('syncRoom');
  dialog.oninput = e => e.stopPropagation();
  const audio = field('syncSound');
  const rail = field('syncRail');
  const note = field('syncNote');
  const average = () => pages.map((_,i)=>Math.round(length*i/pages.length));
  const defaults = average();
  let times = pages.map((p,i)=>p.start ?? defaults[i]);
  let auto = !course.slidesManualTimes;
  let marking = false, page = 0, busy = false;
  const history = [];
  const rows = pages.map((p,i)=>{
    const button = document.createElement('button');
    if (p.url) {
      const img = document.createElement('img');
      img.loading = 'lazy'; img.src = p.url; img.alt = '';
      button.append(img);
    }
    const label = document.createElement('span');
    button.append(label);
    button.onclick = ()=>select(i);
    return button;
  });
  rail.replaceChildren(...rows);
  function show(i) {
    page = i;
    rows.forEach((row,j)=>row.setAttribute('aria-current',String(i===j)));
    rows[i].scrollIntoView({block:'nearest',inline:'nearest'});
    const p = pages[i];
    const image = field('syncImage');
    if (image.parentElement) image.parentElement.hidden = !!p.markup;
    field('roomDeck').hidden = !p.markup;
    if (p.markup) paintDeck(field('roomDeck'),p.markup);
    image.hidden = !p.url;
    if (p.url) image.src = p.url;
    field('syncText').textContent = p.url ? '' : [p.title,...(p.bullets || [])].join('\n');
    field('syncIndex').textContent = `${i+1} / ${pages.length}`;
    field('syncStart').value = fmtSec(times[i]);
    field('syncBefore').disabled = i===0;
    field('syncAfter').disabled = field('syncMark').disabled = i===pages.length-1;
  }
  function select(i) {
    if (i<0 || i>=pages.length) return;
    audio.currentTime = Math.min(times[i],length);
    show(i);
  }
  function conflict() {
    return times.findIndex((t,i)=> !Number.isFinite(t) || t<0 || t>=length || (i===0 ? t!==0 : t<=times[i-1]));
  }
  function render() {
    const bad = conflict();
    rows.forEach((row,i)=>{
      row.lastChild.textContent = `第 ${i+1} 页 · ${fmtSec(times[i])}`;
      row.classList.toggle('invalid',i===bad);
    });
    field('syncUndo').disabled = !history.length;
    field('syncMode').textContent = marking ? '切回同步试听' : '边听边标记';
    note.textContent = bad>=0 ? `第 ${bad+1} 页时间冲突：首屏从 0 秒开始，后续须递增且早于音频结束。` : marking ? '标记模式 · 不自动翻页，听到下一页时按 Enter。' : '同步试听 · 点左侧页码定位音频，或开启边听边标记。';
    show(page);
  }
  function remember() { history.push({times:times.slice(),page,auto,marking}); }
  function mark() {
    if (page+1>=pages.length) return;
    const now = Math.floor(audio.currentTime);
    if (now<=times[page] || now>=length) {note.textContent='请在本页开始至少一秒后、音频结束前标记。';return;}
    remember(); marking=true; auto=false;
    times[++page]=now;
    render();
  }
  function undo() {
    if (!history.length) return;
    ({times,page,auto,marking}=history.pop());
    render();
  }
  function follow() {
    if (marking || conflict()>=0) return;
    let i=0;
    while (i+1<times.length && times[i+1]<=audio.currentTime) i++;
    if (page!==i) show(i);
  }
  function close() {
    if (busy || (history.length && !confirm('放弃本次未保存的同步调整？'))) return;
    audio.pause(); audio.removeAttribute('src'); audio.load();
    dialog.close();
  }
  async function save() {
    if (busy || conflict()>=0) return render();
    busy=true; audio.pause(); dialog.inert=true;
    try {
      const ok = await saveSlideTimes(pages.map((p,i)=>({slideId:p.id,start:times[i]})),auto);
      if (ok) history.length=0;
      else return;
    } catch (err) { note.textContent=err.message; return; }
    finally {dialog.inert=false; busy=false;}
    close();
    if (studio.stageId) toast('时间已暂存，请点击「保存修改」更新线上课程');
  }
  const seek = delta => {audio.currentTime=Math.max(0,Math.min(length,audio.currentTime+delta));};
  field('syncBefore').onclick=()=>select(page-1);
  field('syncAfter').onclick=()=>select(page+1);
  field('syncBack').onclick=()=>seek(-5);
  field('syncForward').onclick=()=>seek(5);
  field('syncMode').onclick=()=>{marking=!marking;follow();render();note.focus();};
  field('syncMark').onclick=mark;
  field('syncStart').onchange=e=>{
    const t=parseTimeInput(e.target.value);
    if(t===null){e.target.value=fmtSec(times[page]);note.textContent='请填写分:秒或秒数';return;}
    remember(); times[page]=t;auto=false;render();
  };
  field('syncAverage').onclick=()=>{remember();times=average();auto=true;marking=false;render();};
  field('syncUndo').onclick=undo;
  field('syncExit').onclick=close;
  field('syncSave').onclick=save;
  field('syncSave').textContent=course.published || studio.stageId ? '暂存同步设置' : '保存同步设置';
  dialog.oncancel=e=>{e.preventDefault();close();};
  dialog.onkeydown=e=>{
    if(e.target.matches('input,audio,select,textarea') || busy) return;
    const action=(e.ctrlKey||e.metaKey) ? ({s:save,z:undo})[e.key] : ({' ':()=>audio.paused?audio.play():audio.pause(),Enter:mark,ArrowLeft:()=>seek(-5),ArrowRight:()=>seek(5)})[e.key];
    if(!action || (e.target.closest('button') && ['Enter',' '].includes(e.key))) return;
    e.preventDefault(); if(!e.repeat) action();
  };
  audio.ontimeupdate=audio.onseeked=follow;
  audio.src=course.audioUrl;
  dialog.showModal();render();note.focus();
}
module.exports = openSyncStudio;
