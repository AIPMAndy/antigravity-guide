'use strict';
(() => {
  const STORAGE = 'andy-antigravity-guide-progress-v1';
  const items = [...document.querySelectorAll('input[data-key]')];
  const dayCount = document.querySelectorAll('.day-checkbox').length;
  const lessonCount = document.querySelectorAll('.lesson-checkbox').length;
  const toast = document.getElementById('toast');
  let noticeTimer = null;
  const notify = (message) => { toast.textContent = message; toast.classList.add('show'); clearTimeout(noticeTimer); noticeTimer = setTimeout(()=>toast.classList.remove('show'), 2800); };
  const undoButton=document.getElementById('undoProgress'),resetButton=document.getElementById('resetProgress');
  let undoState=null;
  const currentState = () => Object.fromEntries(items.map(x => [x.dataset.key, x.checked]));
  const saveState=()=>{try{localStorage.setItem(STORAGE,JSON.stringify(currentState()));return true;}catch{return false;}};
  const setUndo=state=>{undoState=state;undoButton.hidden=state===null;};
  const replaceProgress=(next,message)=>{setUndo(currentState());applyState(next);notify(saveState()?message+'，可撤销。':message+'，但本机保存失败，请导出备份。');};
  const applyState = state => { items.forEach(x => {x.checked = state[x.dataset.key] === true;}); drawProgress(); };
  const drawProgress = () => {
    const done = items.filter(x=>x.checked).length;
    const percent = Math.round(100 * done / items.length);
    document.getElementById('progressRing').style.background = `conic-gradient(#3c6cf3 ${percent*3.6}deg,#e8eefb 0deg)`;
    document.getElementById('progressValue').textContent = percent + '%';
    document.getElementById('progressRing').setAttribute('aria-valuenow', String(percent));
    resetButton.disabled=done===0;
    document.getElementById('progressSubtitle').textContent = `${done} / ${items.length} 项已完成（${dayCount} 天 + ${lessonCount} 章）`;
  };
  try {const saved=JSON.parse(localStorage.getItem(STORAGE) || '{}'); if(saved && typeof saved==='object' && !Array.isArray(saved)) applyState(saved);} catch {notify('浏览器本地进度不可读取；仍可手动打卡并导出');}
  items.forEach(box=>box.addEventListener('change',()=>{setUndo(null);drawProgress();if(!saveState())notify('当前浏览器无法保存，建议手动导出进度');}));
  undoButton.addEventListener('click',()=>{if(undoState===null)return;const state=undoState;setUndo(null);applyState(state);notify(saveState()?'已撤销上次进度修改':'已恢复当前界面，保存失败，请导出备份');(resetButton.disabled?document.getElementById('exportProgress'):resetButton).focus({preventScroll:true});});
  drawProgress();
  const downloadText = (name,body,type) => {const blob=new Blob([body],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);};
  document.getElementById('exportProgress').addEventListener('click',()=>{downloadText('antigravity-progress.json',JSON.stringify({version:1,exportedAt:new Date().toISOString(),checked:currentState()},null,2),'application/json;charset=utf-8');notify('进度文件已导出');});
  document.getElementById('importProgress').addEventListener('click',()=>document.getElementById('progressFile').click());
  document.getElementById('progressFile').addEventListener('change',async e=>{
    const file=e.target.files?.[0];if(!file)return;
    try{
      if(file.size>100000)throw Error('文件过大');
      const parsed=JSON.parse(await file.text());
      if(parsed?.version!==1||!parsed.checked||typeof parsed.checked!=='object'||Array.isArray(parsed.checked))throw Error('格式不匹配');
      const keys=new Set(items.map(x=>x.dataset.key)),safe={};
      for(const [k,v] of Object.entries(parsed.checked)){if(keys.has(k)){if(typeof v!=='boolean')throw Error('非布尔型进度');safe[k]=v;}}
      if(!Object.keys(safe).length)throw Error('没有可识别的课程进度');
      if(items.some(x=>x.checked)&&!confirm('导入将替换当前学习进度。是否继续？导入后可撤销。')){notify('未替换现有学习进度');return;}
      replaceProgress(safe,'进度已导入');
    }catch(err){notify('导入失败：'+err.message);}finally{e.target.value='';}
  });
  resetButton.addEventListener('click',()=>{if(!items.some(x=>x.checked))return;if(!confirm('清空当前学习打卡？清空后可立即撤销，不会删除项目文件。'))return;replaceProgress({},'本机打卡已清空');undoButton.focus({preventScroll:true});});
  async function copyText(text){try{if(navigator.clipboard?.writeText && window.isSecureContext){await navigator.clipboard.writeText(text);}else{const field=document.createElement('textarea');field.value=text;field.setAttribute('readonly','');field.style.position='fixed';field.style.left='-9999px';document.body.append(field);field.select();const ok=document.execCommand('copy');field.remove();if(!ok)throw Error('请手动复制');}notify('已复制到剪贴板');}catch{notify('复制失败，请选择文本手动复制');}}
  document.querySelectorAll('[data-copy]').forEach(button=>button.addEventListener('click',()=>copyText(button.dataset.copy)));
  document.getElementById('wechatCopy').addEventListener('click',()=>copyText('AIPMAndy'));
  const initFilters=prefix=>{
    const container=document.getElementById(prefix+'Filters'),input=document.getElementById(prefix+'Search'),
      cards=[...document.getElementById(prefix+'List').children],empty=document.getElementById(prefix+'Empty'),
      count=document.getElementById(prefix+'Count'),reset=document.getElementById(prefix+'Reset');
    const buttons=[...container.querySelectorAll('button')];let tag='全部';
    const syncTag=()=>buttons.forEach(b=>{const active=b.dataset.filter===tag;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
    const filter=()=>{const q=input.value.trim().toLocaleLowerCase('zh-CN');let visible=0;
      cards.forEach(card=>{const found=(tag==='全部'||card.dataset.tag===tag)&&(!q||card.dataset.search.toLocaleLowerCase('zh-CN').includes(q));card.hidden=!found;if(found)visible++;});
      empty.hidden=visible!==0;const label=visible+' / '+cards.length+' 项';if(count.textContent!==label)count.textContent=label;reset.hidden=!q&&tag==='全部';};
    buttons.forEach(btn=>btn.addEventListener('click',()=>{tag=btn.dataset.filter;syncTag();filter();}));
    input.addEventListener('input',filter);
    reset.addEventListener('click',()=>{tag='全部';input.value='';syncTag();filter();input.focus({preventScroll:true});});
    filter();
  };
  initFilters('lesson');initFilters('prompt');
  let output='',snapshot='';
  const fields=['genGoal','genOutcome','genRules'].map(id=>document.getElementById(id));
  const result=document.getElementById('genResult'),copyGenerated=document.getElementById('copyGenerated'),status=document.getElementById('genStatus');
  const signature=()=>JSON.stringify(fields.map(x=>x.value.trim()));
  const showStatus=message=>{status.textContent=message;status.hidden=!message;};
  const invalidate=()=>{output='';snapshot='';copyGenerated.disabled=true;result.hidden=true;document.getElementById('genOutput').textContent='';};
  fields.forEach(field=>field.addEventListener('input',()=>{if(output&&signature()!==snapshot){invalidate();showStatus('输入已修改，请重新生成任务书。');}}));
  document.getElementById('generatePrompt').addEventListener('click',()=>{const goal=document.getElementById('genGoal').value.trim(),outcome=document.getElementById('genOutcome').value.trim(),rules=document.getElementById('genRules').value.trim();if(!goal||!outcome||!rules){invalidate();showStatus('请补齐目标、验收和限制条件。');fields.find(x=>!x.value.trim())?.focus({preventScroll:true});return;}output=`你是负责项目交付的工程师。请遵循“先审查、再规划、最小改动、执行验证、回顾交付”的流程。\n\n【1. 用户与目标】\n${goal}\n\n【2. 验收标准】\n${outcome}\n\n【3. 限制与禁止动作】\n${rules}\n\n【4. 输入与输出】\n先盘点当前目录与已有依赖，列出实际会读写的文件，并补充我尚未说明的输入输出。\n\n【5. 执行规则】\n在我确认前只读分析，不执行未知脚本、联网、删除、提交、发布或接触秘密。每次只修改明确相关文件，给出可审查 diff。\n\n【6. 交付与证明】\n提供启动命令、测试步骤、实际执行结果、截图/日志证据、未验证项与回滚方法。如果条件不足，停止并说明缺失信息。`;snapshot=signature();document.getElementById('genOutput').textContent=output;result.hidden=false;copyGenerated.disabled=false;showStatus('任务书已生成，可复制。');});
  copyGenerated.addEventListener('click',()=>{if(!output||signature()!==snapshot){invalidate();showStatus('输入已修改，请重新生成任务书。');return;}copyText(output);});
  // No analytics, API requests, cookies, or remote storage in this site.
})();


/* Bilingual task reader. The share link only carries the selected public example. */
;(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const root = document.documentElement;
  const langKey = 'antigravity-guide.language';
  const params = new URLSearchParams(location.search);
  let saved = '';
  try { saved = localStorage.getItem(langKey) } catch {}
  const requested = params.get('lang');
  const valid = lang => ['zh', 'en'].includes(lang);
  let english = valid(requested) ? requested === 'en' : valid(saved) ? saved === 'en' :
      !/^zh(?:-|$)/i.test(navigator.language || 'zh');
  const t = (zh, en) => english ? en : zh;
  const current = new Map();
  const pick = (key, options) => {
    const index = options.indexOf(params.get(key));
    return index < 0 ? 0 : index;
  };
  const status = one('.book-pop');
  let delay;
  function say(message) {
    status.textContent = message;
    clearTimeout(delay);
    delay = setTimeout(() => { status.textContent = '' }, 3000);
  }
  const manual = one('.manual-copy');
  async function copy(value, result) {
    try {
      await navigator.clipboard.writeText(value);
      say(result || t('已复制，可直接粘贴','Copied to clipboard'));
    } catch {
      const field = manual.querySelector('textarea');
      field.value = value;
      field.rows = value.length < 50 ? 1 : 5;
      if (!manual.open) manual.showModal();
      field.focus();
      field.select();
    }
  }
  function choose(selector,fn) {
    const items = all(selector);
    return items.map((item,i) => {
      item.addEventListener('click', () => {
        items.forEach((el,j) => el.setAttribute('aria-pressed', String(j===i)));
        fn(i);
      });
      return item;
    });
  }
  const lang = one('.book-lang');
  const menu = one('.book-more');
  const toggle = one('.book-menu');
  function openMenu(show) {
    menu.hidden = !show;
    menu.classList.toggle('open', show);
    toggle.setAttribute('aria-expanded', String(show));
    toggle.querySelector('path').setAttribute('d', show ? 'M5 5l14 14M5 19L19 5' : 'M3 7h18M3 12h18M3 17h18');
    toggle.setAttribute('aria-label',show ? t('关闭菜单','Close menu') : t('打开菜单','Open menu'));
  }
  toggle.addEventListener('click', () => openMenu(menu.hidden));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !menu.hidden) {
      openMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!toggle.contains(event.target) && !menu.hidden) openMenu(false);
    const wx = event.target.closest('.book-wechat, [data-copy-wechat], [data-wechat], [data-copy="wechat"], [data-copy="AIPMAndy"], #wechatCopy');
    if (wx) {
      event.preventDefault();
      event.stopImmediatePropagation();
      copy('AIPMAndy', t('已复制微信号 AIPMAndy','WeChat ID copied · AIPMAndy'));
    }
  },true);
  document.addEventListener('focusin', e => {
    if (!menu.hidden && !one('.book-bar').contains(e.target)) openMenu(false);
  });
  matchMedia('(min-width:1024px)').addEventListener('change', () => openMenu(false));
  one('.book-share').addEventListener('click', () => {
    const address = new URL(document.querySelector('link[rel="canonical"]').href);
    current.forEach((value,key) => address.searchParams.set(key,value));
    address.searchParams.set('lang', t('zh','en'));
    copy(address.href,t('已复制分享链接','Share link copied'));
  });
  all('[data-lesson-copy]').forEach(button => button.addEventListener('click', () => {
    copy(button.closest('.practice').querySelector('p').innerText);
  }));
  function showTarget(id) {
    const el = document.getElementById(id);
    if (!el) return;
    if (id==='edition' || el.closest('.original-source,.book-end')) root.classList.add('show-source');
    if (el.matches('details')) el.open = true;
    const detail = el.querySelector('details.lesson-detail');
    if (detail) detail.open = true;
    const trigger = el.querySelector('.team-trigger');
    if (trigger?.getAttribute('aria-expanded') === 'false') trigger.click();
  }
  document.addEventListener('click',event => {
    const anchor = event.target.closest('a[href^="#"]');
    if (anchor) showTarget(anchor.hash.slice(1));
  });
  window.addEventListener('hashchange',() => showTarget(location.hash.slice(1)));
  function jumpTo(id) {
    showTarget(id);
    const node = document.getElementById(id);
    if (!node) return;
    if (location.hash !== '#'+id) location.hash = id;
    node.tabIndex = -1;
    node.focus({preventScroll:true});
    node.scrollIntoView({block:'start'});
  }
  const waypoints = [
  [
    "01",
    "安装与启动",
    "Launch",
    "只打开空白练习目录，先确认文件访问范围。",
    "Open a clean practice folder and confirm the file access scope."
  ],
  [
    "03",
    "写任务书",
    "Plan",
    "写出目标、材料和限制，定义一次可检查的结果。",
    "Specify the goal, inputs, limits and one testable outcome."
  ],
  [
    "05",
    "做一个落地页",
    "Build a page",
    "用虚构信息做静态页面，手机上能读完并找到联系入口。",
    "Use fictional content. Make the contact link easy to reach on a phone."
  ],
  [
    "08",
    "浏览器验收",
    "Verify",
    "检查窄屏、键盘和空状态，记录每一步的实际结果。",
    "Check small screens, keyboard access and empty states. Record the outcome."
  ],
  [
    "06",
    "做一个筛选工具",
    "Build a filter",
    "用十条模拟岗位测试关键词、无结果提示和清空操作。",
    "Test keyword matches, empty results and reset with ten sample job posts."
  ]
];

  const routes = ['page','filter'];
  const stops = ['launch','plan','build','test'];
  let project = pick('project',routes);
  let step = stops.includes(params.get('step')) ? pick('step',stops) : 2;
  const mission = choose('.missions button', i => {project=i;step=2;renderTask()});
  const pins = choose('.waypoint',i => {step=i;renderTask()});
  function renderTask() {
    current.set('project',routes[project]);
    current.set('step',stops[step]);
    mission.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===project)));
    one('#project-name').textContent = ['01 / LANDING PAGE','02 / JOB FILTER'][project];
    const route = [waypoints[0],waypoints[1],waypoints[project ? 4 : 2],waypoints[3]];
    pins.forEach((b,i) => {
      b.setAttribute('aria-pressed',String(step===i));
      b.setAttribute('aria-label',b.textContent.trim() + ' · ' + t(route[i][1],route[i][2]));
    });
    const [id,zh,en,note,explanation] = route[step];
    one('#station-title').textContent = id + '  /  ' + t(zh,en);
    one('#station-note').textContent = t(note,explanation);
    one('#open-station').href = '#chapter-' + id;
  }
  one('#open-station').addEventListener('click', () => {
    if (!one('#lessonReset').hidden) one('#lessonReset').click();
  });

  // The companion index points to the same roles, chapter IDs and templates as the full edition.
  const entries = [
  [
    "First launch",
    "Start in a clean practice folder and confirm which files the agent can see. Stop before installing software or opening unrelated files."
  ],
  [
    "Workspace boundaries",
    "List files that may be read, those that may be edited and those outside the task. Define the process for requesting additional access."
  ],
  [
    "Write a task brief",
    "Draft a TASK.md with audience, outcome, inputs, restrictions, tests and handoff criteria. List missing details before starting."
  ],
  [
    "Read a codebase",
    "Identify the entry point, key modules and dependencies of a sample project. Cite paths without running unfamiliar scripts."
  ],
  [
    "Landing page",
    "Build a local page for a fictional résumé service. Explain who it serves and how to make contact. Test at 375 px and keep it unpublished."
  ],
  [
    "Job filter",
    "Use ten sample job postings to build a keyword filter. Show the result count, handle zero matches and provide a reset button."
  ],
  [
    "Reproduce a bug",
    "Document expected and actual behavior. Create a small failing test and propose the minimal fix. Wait for review before editing."
  ],
  [
    "Browser checks",
    "Test keyboard navigation, a small screen and an empty search. Record what you expected and what actually happened for each case."
  ],
  [
    "Sensitive information",
    "Check that your materials contain no real client records or secrets. Review dependencies and identify how to undo the change."
  ],
  [
    "GitHub Pages",
    "Verify relative links and the publishing folder. Draft a checklist for testing and rollback. Stop before publication."
  ],
  [
    "Project handoff",
    "Write a README with startup steps, checks, known limitations and maintenance ownership. Ask someone to try it from a clean folder."
  ],
  [
    "Monthly project",
    "Choose a user need and a measurable outcome. Build a small example, request feedback and record which change helped."
  ]
];
  const finder = one('#index-search');
  const list = one('#index-results');
  const more = one('#index-more');
  const tally = one('#index-tally');
  let limit = 5;
  function node(tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
  }
  function renderIndex() {
    const query = finder.value.trim().toLowerCase();
    const hits = entries.map(([title,brief],index)=>({title,brief,index})).filter(row =>
      (row.title+' '+row.brief).toLowerCase().includes(query)
    );
    const fragment = document.createDocumentFragment();
    hits.slice(0,limit).forEach(({title,brief,index}) => {
      const detail = document.createElement('details');
      const n = String(index+1).padStart(2,'0');
      const heading = node('summary',title);
      heading.prepend(node('span',n));
      const intro = node('p',brief);
      const action = node('button','Copy exercise');
      action.type='button';
      action.addEventListener('click',() => copy(title+'\n\n'+brief));
      const original = node('a','Full version in Chinese ↗');
      original.href='#chapter-'+n;
      original.addEventListener('click',()=>{if(!one('#lessonReset').hidden)one('#lessonReset').click()});
      detail.append(heading,intro,action,original);
      fragment.append(detail);
    });
    list.replaceChildren(fragment);
    tally.textContent = hits.length ? hits.length + ' of ' + entries.length : 'No matches. Try a shorter term.';
    more.hidden = hits.length <= limit;
    more.textContent = 'Show all '+hits.length;
  }
  finder.addEventListener('input',()=>{limit=5;renderIndex()});
  one('#index-clear').addEventListener('click',()=>{
    finder.value='';
    limit=5;
    renderIndex();
    finder.focus();
  });
  more.addEventListener('click',()=>{
    limit=entries.length;
    renderIndex();
    list.querySelectorAll('summary')[5]?.focus();
  });
  renderIndex();

  // This exercise runs entirely on this page, including feedback and reset.
  const checkForm = one('#practice-check form');
  const result = checkForm.querySelector('.feedback');
  checkForm.addEventListener('submit', event => {
    event.preventDefault();
    const v = Object.fromEntries(new FormData(checkForm));
    const matches = Number(v.term)===3 && Number(v.empty)===0 && Number(v.all)===10;
    result.textContent = matches ? "Correct. The three data roles match. Madrid returns no results, and Clear restores all ten jobs. These are three acceptance tests for the filter." : "Try again. Check titles as well as cities. A search with no matches differs from clearing the search.";
    if (result.getBoundingClientRect().bottom > innerHeight) result.scrollIntoView({block:'nearest'});
  });
  checkForm.addEventListener('input', () => { result.textContent = '' });
  checkForm.addEventListener('reset', () => {
    result.textContent = '';
    checkForm.querySelector('input,select').focus();
  });
  all('.to-index,.end-index,.read-return a').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      link.closest('dialog')?.close();
      jumpTo('field-index');
    });
  });

  const title = document.title;
  const desc = one('meta[name="description"]');
  const summary = desc.content;
  function localize() {
    root.lang = t('zh-CN','en');
    lang.lang = t('en','zh-CN');
    lang.setAttribute('aria-label',t('EN · Switch to English','中文 · 切换到中文'));
    document.title = t(title,lang.dataset.title);
    desc.content = t(summary,lang.dataset.description);
    openMenu(false);
    all('[data-zh-label]').forEach(el => el.setAttribute('aria-label', t(el.dataset.zhLabel,el.dataset.enLabel)));
    renderTask();
  }
  lang.addEventListener('click', () => {
    english = !english;
    const code = t('zh','en');
    try { localStorage.setItem(langKey,code) } catch {}
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang',code);
      try {history.replaceState(history.state,'',url)} catch {}
    }
    root.classList.toggle('show-source',!!one('.original-source') && scrollY > one('.colophon').offsetTop);
    localize();
  });
  localize();
  if (location.hash) requestAnimationFrame(() => {
    const id = location.hash.slice(1);
    showTarget(id);
    document.getElementById(id)?.scrollIntoView({block:'start',behavior:'instant'});
  });
})();
