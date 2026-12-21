/* The numerical tables come from independent, exact SageMath computations. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id), M=globalThis.ParkingMath, DATA=globalThis.PARKING_DATA;
  if(!DATA) { $('input-error').textContent='The exact data file is missing. Keep data.js beside index.html.'; return; }
  const format=x=>String(x).replace(/\B(?=(\d{3})+(?!\d))/g,',');
  const part=parts=>'('+parts.join(', ')+')';
  const num=s=>s.includes('/')?s.split('/').map(Number).reduce((a,b)=>a/b):Number(s);
  const maxDegree = Math.max(...Object.keys(DATA.degrees).map(Number));
  const views = ['parking', 'ordinary', 'algebra', 'triples', 'paths'];
  let n=5,view='parking',basis='odd',a=[2,1,1,3,3],colors=[0,1,0,1,0];
  let events=M.trace(a),step=0,playing=false,timer=null,selected=0,path=[],pathStep=0,pathTimer=null;
  $('degree').innerHTML=Array.from({length:maxDegree},(_,i)=>`<option value="${i+1}">${i+1}</option>`).join('');
  $('degree').value=n;
  const rows=()=>DATA.degrees[n][basis];
  function error(text='') {$('input-error').textContent=text;}
  function stop() {clearTimeout(timer);timer=null;playing=false;$('play').textContent='Play';}
  function stopPath() {clearInterval(pathTimer);pathTimer=null;$('animate-path').textContent='Animate path';}
  function syncURL() {
    const hash=new URLSearchParams({n,view,basis});
    try{history.replaceState(null,'','#'+hash);}catch(_){}
  }
  function setView(next) {
    stop();stopPath();view=next;error();
    for(const name of views) {
      $(name+'-view').hidden=name!==view;$(name+'-controls').hidden=name!==view;
    }
    document.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('active',b.dataset.view===view);b.setAttribute('aria-pressed',String(b.dataset.view===view));});
    $('chapter-ref').textContent={parking:'STANLEY · SECTION 4',ordinary:'PARKING REPRESENTATION',algebra:'STANLEY · SECTIONS 2 & 3',triples:'HAMAKER–KIM · SECTION 3',paths:'STANLEY · COROLLARY 3.6'}[view];
    if(view==='ordinary')ParkingExplorations.renderOrdinary(n);
    if(view==='algebra')renderAlgebra();if(view==='paths')drawPath();syncURL();
  }
  function setDegree(value) {
    stop();stopPath();n=Math.max(1,Math.min(maxDegree,Number(value)));$('degree').value=n;
    a=n===3?[2,1,1]:n===6?[3,1,1,2,4,3]:Array.from({length:n},(_,i)=>Math.max(1,Math.ceil((i+1)/2)));
    if(n===5)a=[2,1,1,3,3];
    colors=a.map((_,i)=>i%2);step=0;events=M.trace(a);selected=0;
    $('preferences').value=a.join(', ');path=M.randomPath(n);pathStep=path.length;
    $('path-input').value=path.join(' ');error();renderAll();syncURL();
  }
  function renderStats() {
    $('dimension').textContent=format(DATA.degrees[n].dimension);$('schroeder').textContent=format(DATA.degrees[n].schroeder);
    $('path-count').textContent=`${format(DATA.degrees[n].schroeder)} paths`;
    $('decrease').disabled=n===1;$('increase').disabled=n===maxDegree;
  }
  function renderColors() {
    $('color-controls').innerHTML=colors.map((c,i)=>`<button class="${c?'red':''}" data-car="${i}" aria-label="Car ${i+1}: ${c?'red':'blue'}. Change color." aria-pressed="${Boolean(c)}">C${i+1} · ${c?'R':'B'}</button>`).join('');
    $('color-controls').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
      colors[Number(b.dataset.car)]^=1;renderColors();renderParking();renderBlock();
    }));
  }
  const unit=()=>780/n;
  const xpos=space=>60+(space-.5)*unit();
  function makeStreet() {
    let svg='<rect x="30" y="144" width="840" height="106" rx="7" fill="#f2f6f8"/><path d="M30 190H870" stroke="#d1dfe5" stroke-width="2" stroke-dasharray="12 10"/><text x="34" y="118" class="svg-label">Arrival lane · cars move to the right</text>';
    for(let i=1;i<=n;i++) {
      const w=unit()*.83;
      svg+=`<rect id="spot-${i}" x="${xpos(i)-w/2}" y="232" width="${w}" height="53" rx="5" fill="#fff" stroke="#c8d8df" stroke-width="1.5"/><text x="${xpos(i)}" y="308" text-anchor="middle" class="svg-label">${i}</text>`;
    }
    svg+='<text x="34" y="44" class="svg-label">Waiting cars</text>';
    for(let i=0;i<n;i++) {
      const w=Math.min(54,unit()*.7);
      svg+=`<g class="car" id="car-${i}" style="transform:translate(${xpos(i+1)}px,78px)"><rect x="${-w/2}" y="-18" width="${w}" height="34" rx="8"/><rect x="${-w*.25}" y="-13" width="${w*.5}" height="8" rx="2" fill="white" opacity=".3"/><circle cx="${-w*.32}" cy="17" r="4" fill="#183240"/><circle cx="${w*.32}" cy="17" r="4" fill="#183240"/><text text-anchor="middle" y="9">${i+1}</text></g>`;
    }
    $('parking-svg').innerHTML=svg;
  }
  function renderParking() {
    const done=events.slice(0,step),positions=new Map(),last=done.at(-1);
    for(const e of done)if(e.kind==='parked')positions.set(e.car,e.space);
    for(let i=0;i<n;i++) {
      const g=$('car-'+i);if(!g)continue;
      let x=xpos(i+1),y=78;
      if(positions.has(i)){x=xpos(positions.get(i));y=257;}
      else if(last&&last.car===i){x=Math.min(870,xpos(last.space));y=183;}
      g.style.transform=`translate(${x}px,${y}px)`;
      g.querySelector('rect').setAttribute('fill',colors[i]?'#bf4d5c':'#367ba5');
      g.setAttribute('aria-label',`Car ${i+1}, ${colors[i]?'red':'blue'}, preference ${a[i]}`);
    }
    for(let i=1;i<=n;i++) {
      const active=last?.space===i&&last.kind==='occupied';
      $('spot-'+i).setAttribute('stroke',active?'#bf4d5c':'#c8d8df');
      $('spot-'+i).setAttribute('fill',active?'#fbedef':'#fff');
    }
    const ok=M.isParking(a),status=$('parking-result');status.textContent=ok?'Parking function':'Parking fails';status.classList.toggle('failure',!ok);
    $('step-count').textContent=`${step} / ${events.length} events`;
    $('step').disabled=step===events.length;
    let text='Ready. Car 1 starts at space '+a[0]+'.';
    if(last)text=last.kind==='occupied'?`Car ${last.car+1} finds space ${last.space} occupied and continues right.`:last.kind==='parked'?`Car ${last.car+1} parks in space ${last.space}.`:`Car ${last.car+1} has passed the last space. The sequence fails.`;
    if(step===events.length&&ok)text+=' All '+n+' cars have parked.';
    $('parking-status').textContent=text;
    $('criterion').innerHTML=[...a].sort((x,y)=>x-y).map((b,i)=>`<span class="${b>i+1?'bad':''}">${b}<small>≤ ${i+1} ${b<=i+1?'✓':'×'}</small></span>`).join('');
  }
  function renderBlock() {
    if(!M.isParking(a)) {
      $('block-key').textContent='This sequence is outside the parking-function set.';$('block-size').textContent='';$('member-count').textContent='';$('block-members').textContent='Load a parking function to inspect its naive block.';return;
    }
    const key=M.blockKey(a,colors),parts=key.map(x=>x.count).sort((a,b)=>b-a),size=M.blockSize(parts),members=M.blockMembers(a,colors);
    $('block-key').innerHTML=key.map(k=>`<span class="key-item">${k.value} × ${k.count} · first <span class="${k.color?'red':'blue'}-text">${k.color?'R':'B'}</span></span>`).join('');
    $('block-size').innerHTML=`Type <strong>${part(parts)}</strong> · <strong>${format(size)} elements</strong>`;
    $('member-count').textContent=`Showing ${members.length} of ${format(size)}`;
    $('block-members').innerHTML=members.map(m=>`<div class="member ${m.a.every((x,i)=>x===a[i]&&m.colors[i]===colors[i])?'current':''}" aria-label="${m.a.map((v,i)=>v+(m.colors[i]?' red':' blue')).join(', ')}">${m.a.map((v,i)=>`<span class="${m.colors[i]?'red':'blue'}-text">${v}</span>`).join('')}</div>`).join('');
  }
  function doStep() {if(step<events.length){step++;renderParking();}if(step>=events.length)stop();}
  function play() {
    if(playing){stop();return;}
    if(step===events.length){step=0;renderParking();}
    playing=true;$('play').textContent='Pause';
    function tick(){if(!playing)return;doStep();if(playing)timer=setTimeout(tick,Number($('speed').value));}
    timer=setTimeout(tick,150);
  }
  function loadPreferences() {
    const raw=$('preferences').value.trim();
    if(!/^\d+(?:[\s,]+\d+)*$/.test(raw)){error('Enter integers separated by commas or spaces.');return;}
    const next=raw.split(/[\s,]+/).map(Number);
    if(next.length!==n||next.some(x=>x<1||x>n)){error(`Enter exactly ${n} preferences, each between 1 and ${n}.`);return;}
    error();stop();a=next;events=M.trace(a);step=0;makeStreet();renderParking();renderBlock();
  }
  function monomial(parts) {
    if(basis==='strict')return `P<sub>(${parts.join(',')})</sub>`;
    const mult=new Map();parts.forEach(k=>mult.set(k,(mult.get(k)||0)+1));
    return [...mult].map(([k,m])=>`${basis==='power'?'p':'P'}<sub>${k}</sub>${m>1?`<sup>${m}</sup>`:''}`).join(' ');
  }
  const oddFormula = `<math display="block" aria-label="c lambda equals 2 to the ell times the product from j equals zero to ell minus two of n plus ell minus one minus 2 j, divided by the product of m i factorial from i equals one to n">
    <msub><mi>c</mi><mi>λ</mi></msub><mo>=</mo>
    <mfrac>
      <mrow>
        <msup><mn>2</mn><mi>ℓ</mi></msup>
        <munderover><mo>∏</mo><mrow><mi>j</mi><mo>=</mo><mn>0</mn></mrow><mrow><mi>ℓ</mi><mo>−</mo><mn>2</mn></mrow></munderover>
        <mo>(</mo><mi>n</mi><mo>+</mo><mi>ℓ</mi><mo>−</mo><mn>1</mn><mo>−</mo><mn>2</mn><mi>j</mi><mo>)</mo>
      </mrow>
      <mrow>
        <munderover><mo>∏</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mi>n</mi></munderover>
        <msub><mi>m</mi><mi>i</mi></msub><mo>!</mo>
      </mrow>
    </mfrac>
  </math>`;
  const configs={
    odd:{label:'THEOREM 3.4',title:'The independent odd generators',formula:oddFormula,hint:'λ has odd parts, ℓ is its number of parts, and mᵢ is the number of parts equal to i. The numerator’s product is 1 when ℓ = 1.',scope:'Each coefficient counts Hamaker and Kim’s sorted odd shifted triples of shape λ. Each triple contributes one product Vλ = Pλ₁ ⋯ Pλℓ.'},
    strict:{label:'THEOREM 2.4',title:'The strict Schur P basis',formula:'[P<sub>λ</sub>] SH<sub>n</sub> = 2<sup>ℓ(λ)</sup> P<sub>λ</sub>(1<sup>n+1</sup>) / (n + 1)',hint:'λ has distinct parts. Pλ is one Schur P-function, not a product of row functions.',scope:'The diagram is a shifted Young diagram. The coefficient of the single-row Pₙ is rₙ; the sum of all coefficients in this basis need not equal rₙ.'},
    power:{label:'THEOREM 2.1',title:'The surviving power sums',formula:'[p<sub>λ</sub>] SH<sub>n</sub> = 2<sup>ℓ(λ)</sup> (n + 1)<sup>ℓ(λ)−1</sup> / z<sub>λ</sub>',hint:'Only partitions with odd parts survive. Rational coefficients include the normalization zλ.',scope:'The scalar-product dimension comes only from the term indexed by (1,…,1), multiplied by n!. Coefficient sums here have no asserted block interpretation.'},
    naive:{label:'EQUATION (3.1) · SECTION 4',title:'The naive all-generator expansion',formula:'d<sub>λ</sub> = 2<sup>ℓ</sup> ∏<sub>j=0</sub><sup>ℓ−2</sup>(n − j) / ∏ m<sub>i</sub>!',hint:'All partitions are allowed. This is the displayed all-generator expression, which is not unique because even Pᵢ are dependent.',scope:'Here the coefficients do count the naive colored blocks. Even multiplicities are allowed in these blocks.'}
  };
  function renderAlgebra() {
    const cfg=configs[basis],terms=rows();selected=Math.min(selected,terms.length-1);
    $('basis-hint').textContent=cfg.hint;$('theorem-label').textContent=cfg.label;$('expansion-title').textContent=cfg.title;
    $('formula').innerHTML=cfg.formula;$('expansion-scope').textContent=cfg.scope;$('term-count').textContent=terms.length+' terms';
    const action = $('odd-triple-link');
    action.hidden = basis !== 'odd';
    $('shift-power-example').hidden = basis !== 'power';
    $('polynomial').innerHTML=`SH<sub>${n}</sub> = `+terms.map(t=>`${format(t.coefficient)} ${monomial(t.partition)}`).join(' + ');
    drawChart();renderTerm();
  }
  function drawChart() {
    const terms=rows(),log=$('log-scale').checked,max=Math.max(...terms.map(t=>num(t.coefficient)));
    $('coefficient-chart').innerHTML=terms.map((t,i)=>{
      const value=num(t.coefficient),width=100*(log?Math.log1p(value)/Math.log1p(max):value/max);
      return `<button class="chart-row ${i===selected?'active':''}" data-index="${i}" aria-pressed="${i===selected}"><span class="chart-label">${part(t.partition)}</span><span class="bar-track" aria-hidden="true"><span class="bar" style="width:${width}%"></span></span><span class="chart-value">${format(t.coefficient)}</span></button>`;
    }).join('');
    $('coefficient-chart').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{selected=Number(b.dataset.index);drawChart();renderTerm();}));
  }
  function renderTerm() {
    const term=rows()[selected],parts=term.partition;
    $('selected-kind').textContent=basis==='strict'?'A STRICT PARTITION':basis==='naive'?'A NAIVE MULTIPLICITY TYPE':'AN ODD PARTITION';
    $('selected-partition').textContent='λ = '+part(parts);
    const ell=parts.length,largest=basis==='strict'?Math.max(...parts.map((k,i)=>k+i)):parts[0];
    const cell=Math.min(30,370/largest,170/ell),offsetX=12,offsetY=10;
    let svg='';
    parts.forEach((k,i)=>{for(let j=0;j<k;j++)svg+=`<rect x="${offsetX+(j+(basis==='strict'?i:0))*cell}" y="${offsetY+i*cell}" width="${cell-3}" height="${cell-3}" rx="3" fill="${i%2?'#c5e7df':'#77b7a7'}"/>`;});
    $('partition-svg').innerHTML=svg;
    let detail=`<div class="detail-row"><span>Coefficient of ${basis==='strict'?'Pλ':basis==='power'?'pλ':'Vλ'}</span><strong>${format(term.coefficient)}</strong></div>`;
    if(basis==='odd'||basis==='naive') {
      const c=BigInt(term.coefficient),size=BigInt(term.blockSize);
      detail+=`<div class="detail-row"><span>${basis==='odd'?'Size of the block indexed by one sorted triple':'Size of each naive block'}</span><strong>${format(size)}</strong></div><div class="detail-row"><span>Contribution to the dimension · coefficient × size</span><strong>${format(c*size)}</strong></div><p class="detail-note">${basis==='odd'?'One sorted triple fixes its sorted list, aggregate signs and matching.':'Established naive block rule · even parts are permitted.'}</p>`;
    }else if(basis==='strict') {
      detail+=`<p class="detail-note">${parts.length===1?'This single-row coefficient equals rₙ.':'This is one strict Schur P-function.'}</p><p class="hint">${configs.strict.hint}</p>`;
    }else {
      const {power, z} = DATA.degrees[n].ordinary.find(row => String(row.partition) === String(parts));
      detail+=`<div class="detail-row"><span>Ordinary PF coefficient</span><strong>${format(power)}</strong></div><div class="detail-row"><span>Shift multiplier · 2 raised to the number of parts</span><strong>${format(2n**BigInt(ell))}</strong></div>`;
      const [cn,cd='1']=term.coefficient.split('/');
      detail+=`<div class="detail-row"><span>zλ · centralizer factor</span><strong>${format(z)}</strong></div><div class="detail-row"><span>Corresponding character value · zλ × coefficient</span><strong>${format(BigInt(cn)*BigInt(z)/BigInt(cd))}</strong></div>`;
    }
    $('term-detail').innerHTML=detail;
  }
  function drawPath() {
    const cell=370/n,left=140,bottom=420;
    const point=(x,y)=>[left+x*cell,bottom-y*cell];
    let svg='';
    for(let k=0;k<=n;k++) {
      const [x,y]=point(k,k);svg+=`<path d="M${left} ${y}H${left+370}M${x} ${bottom}V${bottom-370}" stroke="#e2eaed" fill="none"/>`;
      svg+=`<text x="${x}" y="${bottom+28}" text-anchor="middle" class="axis-label">${k}</text><text x="${left-20}" y="${y+5}" text-anchor="end" class="axis-label">${k}</text>`;
    }
    svg+=`<path d="M${left} ${bottom}L${left+370} ${bottom-370}" stroke="#9ab9b2" stroke-width="2" stroke-dasharray="6 6"/>`;
    let x=0,y=0,coords=[point(0,0)],diagonals=0;
    for(const s of path.slice(0,pathStep)){if(s==='N')y++;else if(s==='E')x++;else{x++;y++;diagonals++;}coords.push(point(x,y));}
    svg+=`<polyline points="${coords.map(q=>q.join(',')).join(' ')}" fill="none" stroke="#007e75" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
    for(const [px,py]of coords)svg+=`<circle cx="${px}" cy="${py}" r="4" fill="#007e75"/>`;
    svg+='<text x="325" y="475" text-anchor="middle" class="svg-label">East</text><text x="36" y="235" class="svg-label">North</text>';
    $('path-svg').innerHTML=svg;$('path-status').textContent=`${pathStep} / ${path.length} steps · ${diagonals} diagonal steps drawn · endpoint (${x}, ${y}).`;
  }
  function renderAll() {
    renderStats();renderColors();makeStreet();renderParking();renderBlock();renderAlgebra();drawPath();
    if(view==='ordinary')ParkingExplorations.renderOrdinary(n);
  }
  document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
  document.querySelectorAll('[data-preset]').forEach(b=>b.addEventListener('click',()=>setDegree(b.dataset.preset)));
  $('degree').addEventListener('change',e=>setDegree(e.target.value));$('decrease').addEventListener('click',()=>setDegree(n-1));$('increase').addEventListener('click',()=>setDegree(n+1));
  $('load-preferences').addEventListener('click',loadPreferences);$('preferences').addEventListener('keydown',e=>{if(e.key==='Enter')loadPreferences();});
  $('fail-example').addEventListener('click',()=>{$('preferences').value=Array(n).fill(n===1?1:2).join(', ');loadPreferences();if(n===1)error('Every allowed length-one sequence succeeds. Try size 2 or larger for a failure.');});
  $('play').addEventListener('click',play);$('step').addEventListener('click',()=>{stop();doStep();});$('reset').addEventListener('click',()=>{stop();step=0;renderParking();});
  $('open-shifted').addEventListener('click', () => {
    basis = 'power'; selected = 0; $('basis').value = basis; setView('algebra');
    $('expansion-title').focus();
  });
  $('odd-triple-link').addEventListener('click', () => {
    setView('triples'); $('triple-example').focus();
  });
  $('basis').addEventListener('change',e=>{basis=e.target.value;selected=0;renderAlgebra();syncURL();});$('log-scale').addEventListener('change',drawChart);
  $('download-data').addEventListener('click',()=>{
    const blob=new Blob([JSON.stringify({paper:DATA.paper,n,basis,terms:rows()},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`shifted-parking-n${n}-${basis}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  $('load-path').addEventListener('click',()=>{try{const next=M.parsePath($('path-input').value,n);stopPath();path=next;pathStep=path.length;error();drawPath();}catch(e){error(e.message);}});
  $('random-path').addEventListener('click',()=>{stopPath();path=M.randomPath(n);pathStep=path.length;$('path-input').value=path.join(' ');error();drawPath();});
  $('animate-path').addEventListener('click',()=>{
    if(pathTimer){stopPath();return;}pathStep=0;drawPath();$('animate-path').textContent='Pause path';
    pathTimer=setInterval(()=>{pathStep++;drawPath();if(pathStep===path.length)stopPath();},350);
  });
  window.addEventListener('keydown',e=>{if(e.code==='Space'&&view==='parking'&&e.target===document.body){e.preventDefault();play();}});
  const initial=new URLSearchParams(location.hash.slice(1));
  if(['odd','strict','power','naive'].includes(initial.get('basis')))basis=initial.get('basis');$('basis').value=basis;
  const initialN=Number(initial.get('n'));setDegree(Number.isInteger(initialN)&&initialN>=1&&initialN<=maxDegree?initialN:5);
  setView(views.includes(initial.get('view'))?initial.get('view'):'parking');
})();
