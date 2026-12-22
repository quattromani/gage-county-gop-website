// All matching stays in this document. The index contains no account or parcel IDs.
function addressSearch(finder, choose, clear) {
  finder.hidden=false;
  const input = finder.querySelector('#address');
  const list = finder.querySelector('#suggestions');
  const message = finder.querySelector('#searchMessage');
  const status = finder.querySelector('#searchStatus');
  const cancel = finder.querySelector('#clearAddress');
  const groups = {
    n:'north', s:'south', e:'east', w:'west', st:'street', rd:'road', ave:'avenue',
    ln:'lane', dr:'drive', cir:'circle', blvd:'boulevard', pkwy:'parkway', hwy:'highway',
    ct:'court', pl:'place', trl:'trail'
  };
  const aliases = new Map(Object.entries(groups).map(([abbr, word])=>[word,abbr]));
  function normalize(value) {
    return value.toLowerCase().replace(/\./g,'').replace(/[^a-z0-9/]+/g,' ').trim()
      .replace(/\s+68\d{3}(?: \d{4})?$/,'').replace(/\s+(?:nebraska|ne)$/,'')
      .replace(/(\d)(th|rd|st|nd)\b/g,'$1').replace(/\bunited states\b/g,'us')
      .replace(/\bst (hwy|highway)\b/g,'state hwy')
      .replace(/\b([a-z]+)\b/g,word=>aliases.get(word) || word);
  }
  let index, matches=[], active=-1;
  function buildIndex() {
    return addresses.map(([name,town,lon,lat,approx])=>{
      const street=normalize(name);
      const city=normalize(town);
      const variants=new Set([street]);
      // The land file frequently omits "Street" on town lots.
      if (street.endsWith(' st')) variants.add(street.slice(0,-3));
      else if (approx && town!=='Gage County' && !/\b(rd|blvd|cir|ave|dr|ln|ct|pl|pkwy|trl|hwy)\b/.test(street))
        variants.add(street+' st');
      if (street.includes('hwy')) {
        variants.add(street.replace(/\b(?:state|us) hwy\b/,'hwy'));
        variants.add(street.replace(/\b(us|state) hwy\b/,'$1'));
      }
      const keys=[];
      for (const variant of variants) {
        const road=variant.slice(variant.indexOf(' ')+1);
        for (const key of [variant,road]) {
          keys.push(key+' '+city);
          const full=key.replace(/\b[a-z]+\b/g,w=>groups[w] || w);
          if (full!==key) keys.push(full+' '+city);
        }
      }
      return {name,town,lon,lat,approx,street,keys};
    });
  }
  function search(query) {
    // Keep matching as a visitor types the long form of an abbreviated suffix.
    const last=query.split(' ').at(-1);
    const queries=[query];
    if (last.length>=2) {
      for (const [word,abbr] of aliases) {
        if (word.startsWith(last)) queries.push(query.slice(0,-last.length)+abbr);
      }
    }
    const best=[], rest=[];
    for (const entry of index) {
      if (!entry.keys.some(k=>queries.some(q=>k.startsWith(q)))) continue;
      if (entry.street===query || entry.keys.includes(query)) best.push(entry);
      else if (rest.length<7) rest.push(entry);
    }
    return best.concat(rest).slice(0,7);
  }
  function hide() {
    input.setAttribute('aria-expanded','false');
    input.removeAttribute('aria-activedescendant');
    list.hidden=message.hidden=true;
    status.textContent='';
    matches=[];
    active=-1;
  }
  function setValue(value) {
    hide();
    input.value=value;
    cancel.hidden=!value;
  }
  function suggest() {
    hide();
    cancel.hidden=!input.value;
    const query=normalize(input.value);
    if (query.length<2) return;
    if (typeof addresses!=='undefined') {
      index ??= buildIndex();
      matches=search(query);
    }
    if (!matches.length) {
      message.textContent=index ? 'No match. Try just the house number and street, or select the location on the map.' :
        'Addresses are unavailable. Select the location on the map.';
      message.hidden=false;
      status.textContent=message.textContent;
      return;
    }
    list.replaceChildren();
    for (const [i,entry] of matches.slice(0,6).entries()) {
      const option=finder.ownerDocument.createElement('li');
      option.id='suggestion-'+i;
      option.setAttribute('role','option');
      option.setAttribute('aria-selected','false');
      const street=finder.ownerDocument.createElement('b');
      street.textContent=entry.name;
      const town=finder.ownerDocument.createElement('span');
      town.textContent=entry.town+(entry.approx ? ' · Approximate' : '');
      option.append(street,town);
      option.onclick=()=>choose(entry);
      list.append(option);
    }
    list.hidden=false;
    list.scrollTop=0;
    input.setAttribute('aria-expanded','true');
    status.textContent=(matches.length>6 ? 'More than six matches. Keep typing to narrow the list.' :
      matches.length===1 ? 'One match.' : matches.length+' matches.')+' Use the arrow keys and Enter to choose.';
  }
  // Keep focus on the combobox while selecting with a mouse or screen reader.
  list.onmousedown=e=>e.preventDefault();
  input.oninput=()=>{
    // Clear a previous marker before showing a new or unmatched query.
    const value=input.value, start=input.selectionStart, end=input.selectionEnd;
    clear();
    if (value!==input.value) {
      input.value=value;
      input.setSelectionRange(start,end);
    }
    suggest();
  };
  input.onfocus=()=>{ input.select(); suggest(); };
  input.onblur=hide;
  input.onkeydown=e=>{
    if (e.isComposing) return;
    if (e.key==='Escape') {
      e.preventDefault();
      if (!list.hidden || !message.hidden) hide();
      else cancel.click();
    } else if (e.key==='Enter') {
      e.preventDefault();
      if (list.hidden) suggest();
      if (active>=0 || matches.length===1) choose(matches[Math.max(active,0)]);
      else if (matches.length) status.textContent='Choose a match with the arrow keys or keep typing.';
    } else if (e.key==='ArrowDown' || e.key==='ArrowUp') {
      e.preventDefault();
      if (list.hidden) suggest();
      if (list.hidden) return;
      const count=list.children.length;
      active=e.key==='ArrowDown' ? (active+1)%count : active<=0 ? count-1 : active-1;
      for (const option of list.children) option.setAttribute('aria-selected',String(option===list.children[active]));
      const item=list.children[active];
      input.setAttribute('aria-activedescendant',item.id);
      item.scrollIntoView({block:'nearest'});
    }
  };
  cancel.onclick=()=>{
    clear();
    setValue('');
    input.focus();
  };
  return setValue;
}
