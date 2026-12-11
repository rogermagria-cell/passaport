'use strict';
// GitHub Pages serves the interface. Repository issues record confirmed visits.
const PassaportShared = (() => {
  const owner = 'rogermagria-cell';
  const repo = 'passaport';
  const cacheKey = 'passaport:' + owner + '/' + repo + ':confirmed:v1';
  let seed, allowed, pending, lastCheck = 0;
  const issueTitle = /^Passaport · (Roger|Sergi) · ([A-Z]{2})$/;

  function combine(records) {
    const sets = {Roger:new Set(seed.Roger), Sergi:new Set(seed.Sergi)};
    for (const [player, code] of records) {
      if (Object.hasOwn(sets, player) && allowed.has(code)) sets[player].add(code);
    }
    return Object.fromEntries(Object.entries(sets).map(([p,c]) => [p,[...c].sort()]));
  }
  function configure(initial, countries) {
    seed=initial; allowed=new Set(countries.map(c=>c.code));
    try { return combine(JSON.parse(localStorage.getItem(cacheKey) || '[]')); }
    catch { return combine([]); }
  }
  async function fetchConfirmed(){
    const records=[];
    let url='https://api.github.com/repos/'+owner+'/'+repo+'/issues?state=all&per_page=100';
    while(url){
      const response=await fetch(url, {headers:{Accept:'application/vnd.github+json'}});
      if(!response.ok)throw new Error('GitHub '+response.status);
      for(const issue of await response.json()){
        if(issue.pull_request)continue;
        const trusted = issue.user.login===owner || issue.author_association==='COLLABORATOR' ||
          issue.labels.some(l=>l.name==='visita-validada');
        const match=issueTitle.exec(issue.title);
        if(trusted && match && allowed.has(match[2]))records.push(match.slice(1));
      }
      const next=/<(https:\/\/api\.github\.com\/[^>]+)>; rel="next"/.exec(response.headers.get('Link')||'');
      url=next?.[1];
    }
    try {localStorage.setItem(cacheKey,JSON.stringify(records));} catch {}
    return combine(records);
  }
  async function refresh(force=false){
    if(pending)return pending;
    if(!force && Date.now()-lastCheck<90000)return null;
    lastCheck=Date.now();
    pending=fetchConfirmed();
    try{return await pending;}finally{pending=null;}
  }
  function link(player, code){
    if(!['Roger','Sergi'].includes(player)||!allowed.has(code))throw new Error('Selecció no vàlida');
    const url=new URL('https://github.com/'+owner+'/'+repo+'/issues/new');
    url.searchParams.set('title','Passaport · '+player+' · '+code);
    url.searchParams.set('body','Visita de '+player+' a '+nameOf(code)+'. Publica aquesta visita per actualitzar el marcador.');
    return url.href;
  }
  return {configure,refresh,link};
})();
