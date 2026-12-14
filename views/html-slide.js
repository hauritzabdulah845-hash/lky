// Shared by the three players. Never insert course markup into the host document.
module.exports = function renderHtmlSlide(host, markup) {
  const previous = host.querySelector('iframe[data-deck]');
  if (previous && host.deckMarkup === markup) return;
  host.deckMarkup = markup;
  if (previous) previous.remove();
  if (!markup) return;
  const template = document.createElement('template');
  template.innerHTML = markup;
  template.content.querySelectorAll('script,iframe,object,embed,link,base,meta,form,template,foreignObject,audio,video').forEach(el=>el.remove());
  for (const el of template.content.querySelectorAll('*')) {
    for (const attr of Array.from(el.attributes)) {
      if (/^(on|href$|xlink:href$|srcdoc$|action$|target$|ping$)/i.test(attr.name)) el.removeAttribute(attr.name);
    }
  }
  const frame = document.createElement('iframe');
  frame.dataset.deck = 'true';
  frame.title = 'HTML 课件';
  frame.setAttribute('sandbox','');
  frame.referrerPolicy = 'no-referrer';
  frame.style.cssText='display:block;border:none;width:1280px;height:720px;transform-origin:top left;position:absolute;top:0;left:0;pointer-events:none';
  frame.srcdoc = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'"><style>body{margin:0;background:white}html,body{overflow:hidden}</style>` + template.innerHTML;
  host.style.cssText='position:relative;aspect-ratio:16/9;width:100%;height:auto;overflow:hidden';
  host.append(frame);
  const fit = ()=>{frame.style.transform='scale('+host.clientWidth/1280+')';};
  if (!host.deckObserver) {
    host.deckObserver = new ResizeObserver(()=>{
      const current = host.querySelector('iframe[data-deck]');
      if(current) current.style.transform='scale('+host.clientWidth/1280+')';
    });
    host.deckObserver.observe(host);
  }
  fit();
};
