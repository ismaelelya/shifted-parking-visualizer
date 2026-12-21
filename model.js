(function (root) {
  'use strict';
  const factorial = n => { let x = 1n; for (let i = 2; i <= n; i++) x *= BigInt(i); return x; };
  function partitions(n, max = n, odd = false) {
    if (n === 0) return [[]];
    const out = [];
    for (let k = Math.min(n, max); k >= 1; k--) {
      if (odd && k % 2 === 0) continue;
      for (const rest of partitions(n-k, k, odd)) out.push([k, ...rest]);
    }
    return out;
  }
  function coefficient(n, parts, naive = false) {
    const ell = parts.length;
    let value = 2n ** BigInt(ell);
    for (let j = 0; j < ell-1; j++) value *= BigInt(naive ? n-j : n+ell-1-2*j);
    const mult = new Map();
    parts.forEach(k => mult.set(k, (mult.get(k) || 0)+1));
    let den = 1n;
    for (const m of mult.values()) den *= factorial(m);
    if (value % den !== 0n) throw new Error('Nonintegral coefficient');
    return value/den;
  }
  function blockSize(parts) {
    const n = parts.reduce((a,b) => a+b, 0);
    return 2n**BigInt(n-parts.length)*factorial(n)/parts.reduce((a,k)=>a*factorial(k),1n);
  }
  function schroeder(n) {
    const r = [1n];
    for (let k=1;k<=n;k++) {
      let v=r[k-1];
      for(let i=0;i<k;i++) v+=r[i]*r[k-1-i];
      r.push(v);
    }
    return r[n];
  }
  const isParking = a => [...a].sort((x,y)=>x-y).every((b,i)=>b>=1 && b<=i+1);
  function trace(a) {
    const occupied=new Set(), events=[];
    for(let car=0;car<a.length;car++) {
      let space=a[car];
      while(space<=a.length && occupied.has(space)) events.push({car,space:space++,kind:'occupied'});
      if(space>a.length) {events.push({car,space,kind:'failed'}); break;}
      occupied.add(space); events.push({car,space,kind:'parked'});
    }
    return events;
  }
  function blockKey(a, colors) {
    const map=new Map();
    a.forEach((v,i)=> { if(!map.has(v)) map.set(v,{value:v,count:0,color:colors[i]}); map.get(v).count++; });
    return [...map.values()].sort((a,b)=>a.value-b.value);
  }
  function blockMembers(a, colors, limit=24) {
    const key=blockKey(a,colors), counts=new Map(key.map(x=>[x.value,x.count]));
    const first=new Map(key.map(x=>[x.value,x.color])), out=[];
    function visit(word, cols, seen) {
      if(out.length>=limit) return;
      if(word.length===a.length) {out.push({a:[...word],colors:[...cols]});return;}
      for(const [value,count] of counts) {
        if(!count) continue;
        counts.set(value,count-1);
        const choices=seen.has(value)?[0,1]:[first.get(value)];
        for(const color of choices) visit([...word,value],[...cols,color],new Set([...seen,value]));
        counts.set(value,count);
      }
    }
    visit([],[],new Set());return out;
  }
  function oddTripleChecks(preferences, signs, arcs) {
    const counts = new Map(), products = new Map();
    preferences.forEach((value, i) => {
      counts.set(value, (counts.get(value) || 0) + 1);
      products.set(value, (products.get(value) || 1) * signs[i]);
    });
    const endpoints = arcs.flat();
    const disjoint = new Set(endpoints).size === endpoints.length
      && arcs.every(([left, right]) => left < right);
    const opposite = arcs.every(([left, right]) => products.get(left) === -products.get(right));
    const gapFree = arcs.every(([left, right]) => {
      for (let value = left; value <= right; value++) if (!counts.has(value)) return false;
      return true;
    });
    const pairs = arcs.flatMap((arc, i) => arcs.slice(i + 1).map(other => [arc, other]));
    const ordered = pairs.map(([first, second]) => first[0] < second[0]
      ? [first, second] : [second, first]);
    const noncrossing = ordered.every(([[a,b],[c,d]]) => !(a < c && c < b && b < d));
    const nested = ordered.every(([[a,b],[c,d]]) => !(a < c && d < b)
      || products.get(a) === products.get(c));
    return {counts, products, checks: {
      parking: isParking(preferences),
      odd: [...counts.values()].every(count => count % 2 === 1),
      matching: disjoint && noncrossing,
      opposite,
      gapFree,
      nested
    }};
  }
  function randomPath(n, random=Math.random) {
    const memo=new Map();
    function count(x,y) {
      if(x>n||y>n||x>y)return 0;
      if(x===n&&y===n)return 1;
      const k=`${x},${y}`;
      if(!memo.has(k))memo.set(k,count(x,y+1)+count(x+1,y)+count(x+1,y+1));
      return memo.get(k);
    }
    let x=0,y=0;const steps=[];
    while(x<n||y<n) {
      const options=[['N',0,1],['E',1,0],['D',1,1]].map(([s,dx,dy])=>({s,dx,dy,w:count(x+dx,y+dy)}));
      let r=random()*count(x,y), chosen=options.find(o=>{r-=o.w;return r<0;});
      if(!chosen)chosen=options.filter(o=>o.w).at(-1);
      x+=chosen.dx;y+=chosen.dy;steps.push(chosen.s);
    }
    return steps;
  }
  function parsePath(text,n) {
    const steps=text.toUpperCase().replace(/[\s,]/g,'').split('');
    let x=0,y=0;
    for(const s of steps) {
      if(!['N','E','D'].includes(s))throw new Error('Use only N, E, and D.');
      if(s==='N')y++;else if(s==='E')x++;else{x++;y++;}
      if(x>y)throw new Error('The path goes below the diagonal.');
      if(x>n||y>n)throw new Error(`The path leaves the ${n} × ${n} square.`);
    }
    if(x!==n||y!==n)throw new Error(`The path must end at (${n}, ${n}).`);
    return steps;
  }
  const api={factorial,partitions,coefficient,blockSize,schroeder,isParking,trace,blockKey,blockMembers,oddTripleChecks,randomPath,parsePath};
  root.ParkingMath=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
