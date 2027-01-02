(() => {
  const $ = (q, el = document) => el.querySelector(q);
  const all = (q, el = document) => Array.from(el.querySelectorAll(q));
  const root = document.documentElement.dataset.root;
  const article = $('.prose');
  const icon = name => '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  const go = url => root + url;
  const node = (tag, text) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    return el;
  };
  function setTheme(light) {
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    const label = light ? 'Switch to dark theme' : 'Switch to light theme';
    $('#theme').setAttribute('aria-label', label);
    $('#theme').title = label;
  }
  setTheme(document.documentElement.dataset.theme === 'light');
  $('#theme').onclick = () => {
    setTheme(document.documentElement.dataset.theme !== 'light');
    try { localStorage.setItem('cj-palette', document.documentElement.dataset.theme); } catch {}
  };
  const nav = $('#sidebar'), narrow = matchMedia('(max-width:900px)');
  function showMenu(open) {
    nav.classList.toggle('open', open);
    $('#scrim').hidden = !open;
    $('#openNav').setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
    $('.mast').inert = open;
    $('main').inert = open;
    if (open) $('#closeNav').focus();
    else if (narrow.matches) $('#openNav').focus();
  }
  $('#openNav').onclick = () => showMenu(true);
  $('#scrim').onclick = $('#closeNav').onclick = () => showMenu(false);
  narrow.onchange = () => showMenu(false);
  nav.onclick = e => { if (narrow.matches && e.target.closest('a')) showMenu(false); };
  const current = $('[aria-current="page"]', nav);
  if (current && !narrow.matches && current.offsetTop > nav.clientHeight - 110)
    nav.scrollTop = current.offsetTop - nav.clientHeight / 2;

  if (article.classList.contains('overview')) {
    const banner = node('div'), shortcuts = node('div');
    banner.className = 'overview-banner';
    shortcuts.className = 'shortcuts';
    banner.append($('.topic-art', article), $('h1', article), $('p', article));
    for (const [id, label, path] of [['bolt','Installation','installation'],['command','Quickstart','quickstart']]) {
      const link = node('a');
      link.className = 'shortcut';
      link.href = go('docs/' + path + '/');
      link.innerHTML = icon(id) + label + icon('next');
      shortcuts.append(link);
    }
    article.prepend(banner, shortcuts);
  }
  else if ($('.topic-art', article)) {
    const head = node('div');
    head.className = 'article-heading';
    head.append($('h1', article), $('.topic-art', article));
    article.prepend(head);
  }
  all('table', article).forEach(table => {
    const wrap = node('div');
    wrap.className = 'table-scroll';
    wrap.tabIndex = 0;
    table.before(wrap);
    wrap.append(table);
  });
  all('pre', article).forEach(pre => {
    const text = pre.textContent, bar = node('div'), copy = node('button');
    let box = pre.parentElement;
    if (!box.classList.contains('highlight')) {
      box = node('div'); box.className = 'highlight'; pre.before(box); box.append(pre);
    }
    pre.tabIndex = 0;
    const lang = Array.from(box.classList).find(name=>name.startsWith('language-'))?.slice(9);
    const language = ({xml:'XML',java:'Java',json:'JSON',bash:'Bash',sh:'Shell',python:'Python',yaml:'YAML',text:'Text',properties:'Properties',sql:'SQL'})[lang] || lang || 'Example';
    bar.className = 'code-top';
    copy.className = 'copy';
    copy.innerHTML = icon('copy') + '<span aria-live="polite">Copy</span>';
    let timer;
    copy.onclick = async () => {
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; }
      catch {
        const range = document.createRange(), sel = getSelection();
        range.selectNodeContents(pre); sel.removeAllRanges(); sel.addRange(range);
        try { ok = document.execCommand('copy'); } catch {}
        if (ok) sel.removeAllRanges();
      }
      $('span', copy).textContent = ok ? 'Copied' : 'Selected';
      clearTimeout(timer);
      timer = setTimeout(() => $('span', copy).textContent = 'Copy', 2000);
    };
    const label = node('span',language);
    label.insertAdjacentHTML('afterbegin', icon('command'));
    const wrap = node('button');
    wrap.className = 'line-wrap';
    wrap.innerHTML = icon('wrap');
    wrap.title = 'Wrap long lines';
    wrap.setAttribute('aria-label', wrap.title);
    wrap.setAttribute('aria-pressed', 'false');
    wrap.onclick = () => wrap.setAttribute('aria-pressed', pre.classList.toggle('wrapped'));
    bar.append(label, wrap, copy);
    pre.before(bar);
  });
  const headings = all('h2[id],h3[id]', article);
  all('[data-outline]').forEach(outline => {
    for (const heading of headings) {
      const a = node('a', heading.textContent.replace(/¶$/, ''));
      a.href = '#' + heading.id;
      if (heading.tagName === 'H3') a.className = 'sub';
      a.onclick = () => { $('.compact-toc').open = false; };
      outline.append(a);
    }
    if (!headings.length) outline.parentElement.hidden = true;
  });
  const rail = $('.rail'), sections = all('nav a',rail);
  let last = -2;
  function highlight() {
    const index = headings.filter(h => h.getBoundingClientRect().top < 145).length - 1;
    if (index === last) return;
    last = index;
    sections.forEach((a,i) => i === index ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
    const a = sections[index];
    if (a && (a.offsetTop - rail.scrollTop > rail.clientHeight - 65 || a.offsetTop < rail.scrollTop))
      rail.scrollTop = Math.max(0,a.offsetTop - rail.clientHeight/2);
  }
  window.addEventListener('scroll',highlight,{passive:true});highlight();
  if (location.hash) {
    let id = location.hash.slice(1);
    try { id = decodeURIComponent(id); } catch {}
    const target = document.getElementById(id);
    if (target) document.fonts.ready.then(() => target.scrollIntoView());
  }

  const search = $('#search'), query = $('#query'), hits = $('#hits'), status = $('#count');
  if (!/mac|iphone|ipad/i.test(navigator.platform)) $('#find kbd').textContent = 'Ctrl K';
  let entries, focused = 0;
  const clean = html => {
    const t=node('template'); t.innerHTML=html;
    return t.content.textContent.replace(/\s+/g,' ').trim();
  };
  async function openSearch(){
    if (nav.classList.contains('open')) showMenu(false);
    if (!search.open) search.showModal();
    query.focus(); query.select();
    if (!entries) {
      status.textContent = 'Loading documentation…';
      try {
        const data = window.cjIndex || await (await fetch(go('search/search_index.json'))).json();
        const pages = new Map(data.docs.filter(d=>!d.location.includes('#')).map(d=>[d.location,clean(d.title)]));
        entries = data.docs.map(d => {
          const title = clean(d.title), text = clean(d.text), page = pages.get(d.location.split('#')[0]);
          return {title, text, page, path:d.location, lower:title.toLowerCase(), body:text.toLowerCase()};
        });
      } catch { status.textContent = 'Could not load the search index. Try again when connected.'; return; }
    }
    filter();
  }
  function select(i) {
    const links = all('a',hits);
    if (!links.length) return;
    focused = (i+links.length)%links.length;
    for (const [j,a] of links.entries()) j===focused ? a.setAttribute('aria-current','true') : a.removeAttribute('aria-current');
    links[focused].scrollIntoView({block:'nearest'});
  }
  function markText(el,str,word) {
    const i = str.toLowerCase().indexOf(word);
    if (i < 0 || !word) el.textContent = str;
    else el.append(str.slice(0,i), node('mark',str.slice(i,i+word.length)), str.slice(i+word.length));
  }
  function filter(){
    if (!entries) return;
    const term = query.value.toLowerCase().trim(), words = term.split(/\s+/);
    const list = term ? entries.filter(e => words.every(w=>e.lower.includes(w)||e.body.includes(w)))
      .map(e=>({...e,score: (e.lower===term?1000:0) + (e.lower.includes(term)?100:0) +
        (e.body.includes(term)?20:0) + words.filter(w=>e.lower.includes(w)).length*10 + (e.path.includes('#')?0:4)}))
      .sort((a,b)=>b.score-a.score)
      : entries.filter(e=>['docs/installation/','docs/quickstart/','docs/concepts/runtimes/','docs/cli/','docs/platform/','docs/migration/'].includes(e.path));
    hits.replaceChildren();
    status.textContent = !term ? 'Popular pages' : list.length ? list.length + (list.length===1?' result':' results') : 'No matches. Try a runtime name or an API class.';
    for (const e of list) {
      const a = node('a'), title = node('span'), excerpt = node('small');
      const i = Math.max(0,e.body.indexOf(words[0])-36);
      markText(title,(e.page && e.page!==e.title?e.page+'  /  ':'')+e.title,words[0]);
      markText(excerpt,(i?'…':'')+e.text.slice(i,i+120)+(i+120<e.text.length?'…':''),words[0]);
      a.href=go(e.path);a.onclick=()=>search.close();a.append(title,excerpt);hits.append(a);
    }
    hits.scrollTop=0;select(0);
  }
  $('#find').onclick = openSearch;
  $('#cancel').onclick = () => search.close();
  search.onclick = e => {if (e.target===search) search.close();};
  query.oninput = filter;
  query.onkeydown = e => {
    if (['ArrowDown','ArrowUp','Enter'].includes(e.key)) {
      e.preventDefault();
      if(e.key==='Enter') $('a[aria-current]',hits)?.click();
      else select(focused + (e.key==='ArrowDown'?1:-1));
    }
  };
  document.addEventListener('keydown',e=>{
    if (e.key === 'Escape') {
      if (search.open) { e.preventDefault(); search.close(); }
      else if (nav.classList.contains('open')) showMenu(false);
      return;
    }
    if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase()==='k') || (e.key==='/' && !search.open)) {
      e.preventDefault(); openSearch();
    }
  });
})();
