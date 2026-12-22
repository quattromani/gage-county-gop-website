(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const canvas = byId('map');
  if (typeof atlas === 'undefined' ||
      typeof schools === 'undefined' || typeof boundaries === 'undefined' || typeof representatives === 'undefined') {
    byId('panel').hidden = true;
    document.querySelector('.nav').hidden = true;
    canvas.hidden = true;
    byId('status').className = 'error';
    announce('The map could not load. Reload or use the contact directory in the government guide.');
    return;
  }
  const ctx = canvas.getContext('2d');
  const compact = matchMedia('(max-width: 850px), (max-height: 540px)');
  const checks = [...document.querySelectorAll('[data-layer]')];
  const controls = Object.fromEntries(checks.map(c => [c.dataset.layer, c]));
  const on = key => controls[key].checked;
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const ink = '#173d34', river = '#257da6', paper = '#fffdf1';
  // Local equirectangular coordinates in miles at the county's central latitude.
  const project = ([lon, lat]) => [(lon + 96.69) * 52.87, (40.262 - lat) * 69];
  const finder = byId('addressSearch');
  const parcelScale = 88;
  const embedded = window.self !== window.top;
  const notice = byId('mapNotice');
  if (embedded) {
    document.documentElement.classList.add('embedded');
    // Same-origin guide uses the workspace control above the map. No address messaging.
    const host = window.frameElement?.ownerDocument.getElementById('guide-address');
    if (host) host.replaceChildren(finder);
  }
  // A fixed card inside the map can be below the parent page's fold.
  function revealResult(panel) {
    const frame = window.frameElement;
    if (!frame) return;
    const bounds = frame.getBoundingClientRect();
    if (bounds.top + panel.getBoundingClientRect().bottom > window.parent.innerHeight ||
        bounds.bottom < panel.offsetHeight + 100) {
      frame.scrollIntoView({block:'end',behavior:'instant'});
    }
  }

  let loadingParcels = false;
  function parcelDataReady() {
    if (typeof detail !== 'undefined') return true;
    if (loadingParcels) return false;
    loadingParcels = true;
    const script = document.createElement('script');
    notice.textContent = 'Loading parcel outlines…';
    notice.hidden = false;
    script.src = 'data/detail.js';
    script.onerror = () => {
      loadingParcels = false;
      controls.parcels.checked = false;
      notice.textContent = 'Outlines unavailable. Turn on Parcel outlines to retry.';
      setTimeout(()=>{ if (!loadingParcels) notice.hidden=true; }, 6000);
      drawSoon();
    };
    script.onload = () => {
      if (typeof detail === 'undefined') return script.onerror();
      notice.hidden = true;
      drawSoon();
    };
    document.head.append(script);
    return false;
  }

  let width, height, dpr, cx, cy, fit, scale, frame, selected, hover;
  let center = [0, 0];
  let boxes, markers, badges;
  const screen = ([x,y]) => [cx + (x-center[0])*scale, cy + (y-center[1])*scale];
  const world = (x,y) => [center[0] + (x-cx)/scale, center[1] + (y-cy)/scale];

  function prepare({geometry, properties}) {
    const path = new Path2D();
    const {type, coordinates} = geometry;
    const lines = type === 'Point' ? [[coordinates]] :
      type === 'LineString' ? [coordinates] :
      type === 'MultiPolygon' ? coordinates.flat() : coordinates;
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (const line of lines) {
      line.forEach((p,i) => {
        const [x,y] = project(p);
        if (i) path.lineTo(x,y);
        else path.moveTo(x,y);
        left = Math.min(left,x);
        right = Math.max(right,x);
        top = Math.min(top,y);
        bottom = Math.max(bottom,y);
      });
      if (type.endsWith('Polygon')) path.closePath();
    }
    return {path, lines, left, right, top, bottom,
      mid: [(left+right)/2, (top+bottom)/2], ...properties};
  }
  const map = Object.fromEntries(Object.entries({...atlas,...boundaries,schools}).map(([k,v]) => [k,v.features.map(prepare)]));
  const county = map.county[0];
  const places = [...map.places].sort((a,b) => {
    const rank = p => p.kind === 'city' ? 0 : p.kind === 'village' ? 1 : 2;
    return rank(a) - rank(b);
  });
  const date = new Date(county.parcelDate + 'T00:00:00Z').toLocaleDateString('en-US',
    {month:'long', day:'numeric', year:'numeric', timeZone:'UTC'});
  byId('vintage').textContent = county.parcels.toLocaleString('en-US') + ' parcel outlines dated ' + date;
  // District and ward selections stay independent of base-map visibility.
  const {supervisors, council, sources} = representatives;
  const boardColor = '#523567', wardColor = '#005264';
  const boardFill = ['','#f5b589','#c4a0df','#f1cf62','#ed9578','#49baa0','#91c0ee','#9bce92'];
  const wardFill = ['','#8cb6ed','#ffae77','#d6a2dc','#5bb99a'];
  const areaSelect = byId('area');
  const active = () => on('districts') || on('wards') || on('schools');
  const formatDate = value => new Date(value + 'T12:00:00Z').toLocaleDateString('en-US',
    {month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});
  byId('verified').textContent = formatDate(representatives.verified);
  for (const a of document.querySelectorAll('[data-source]')) {
    a.href = sources[a.dataset.source];
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  let identified;

  const schoolInk='#873815';
  const schoolTints=['#80b9e5','#eeaa55','#a6c27d','#d3a2df','#eeaa55','#68c4c0','#db89a1','#8cabe3','#eeaa55'];
  function paintSchools(paint,visible,outlines) {
    const selectedSchool=identified?.schools;
    const combined=on('districts') || on('wards');
    function render(area,index) {
      if (!visible(area)) return;
      const picked=area===selectedSchool;
      if (!outlines) {
        const opacity=picked ? 'b8' : selectedSchool ? '26' : combined ? '66' : '91';
        paint([area],null,1,schoolTints[index]+opacity);
      } else {
        const size=picked ? 3.4 : 2;
        paint([area],paper,size+1.4);
        paint([area],schoolInk,size,null,picked ? [] : [1,4]);
      }
    }
    map.schools.forEach((area,i)=>{ if (area!==selectedSchool) render(area,i); });
    if (selectedSchool) render(selectedSchool,map.schools.indexOf(selectedSchool));
  }
  function schoolLabels() {
    for (const area of map.schools) {
      const [cx,cy]=screen(project(area.point));
      const name=area.label;
      ctx.font='bold 12px Arial';
      const w=ctx.measureText(name).width+14;
      // Keep the label inside its own district and clear of towns and other badges.
      const offsets=[[0,0],[0,-22],[0,22],[-28,0],[28,0],[-28,-22],[28,-22],[-28,22],[28,22],[0,44],[0,-44],[-34,-24],[34,-24]];
      const offset=offsets.find(([dx,dy])=>{
        const x=cx+dx,y=cy+dy;
        return x>=0 && y>=0 && x<=width && y<=height &&
          at('schools',world(x,y))===area && room(x,y,w,21);
      });
      if (!offset) continue;
      const x=cx+offset[0],y=cy+offset[1],point=world(x,y);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x-w/2,y-10,w,20,4);
      ctx.fillStyle=schoolInk;
      ctx.fill();
      ctx.lineWidth=1.3;
      ctx.strokeStyle=paper;
      ctx.stroke();
      ctx.fillStyle='white';
      ctx.fillText(name,x,y+1);
      ctx.restore();
      badges.push({x,y,w,point});
    }
  }

  function paintAreas(paint, layer, outlines) {
    for (const key of ['districts','wards']) {
      if (!on(key)) continue;
      const isWard = key === 'wards';
      const color = isWard ? wardColor : boardColor;
      const fills = isWard ? wardFill : boardFill;
      const items=layer(key);
      // Paint the selected stroke last so the neighboring polygon cannot cover it.
      items.sort((a,b)=>Number(a===identified?.[key])-Number(b===identified?.[key]));
      for (const area of items) {
        const picked = identified?.[key] === area;
        if (!outlines) {
          const alpha = on('schools') ? (picked ? '38' : '1c') : picked ? 'ad' : !isWard && on('wards') ? '48' : '78';
          paint([area],null,1,fills[area.number]+alpha);
        } else {
          // A pale casing separates boundary strokes from streets beneath.
          const size = picked ? 3.6 : isWard ? 2.6 : 2.1;
          const dash = isWard ? [7,5] : [];
          paint([area],paper,size+1.6,null,dash);
          paint([area],color,size,null,dash);
        }
      }
    }
  }
  function at(key, point) {
    const [x,y] = point;
    ctx.save();
    ctx.resetTransform();
    const match = map[key].find(a => x>=a.left && x<=a.right && y>=a.top && y<=a.bottom &&
      ctx.isPointInPath(a.path,x,y,'evenodd'));
    ctx.restore();
    return match;
  }
  function badge(lon,lat,urban=false) {
    const point = project([lon,lat]);
    const [x,y] = screen(point);
    if (x<0 || x>width || y<0 || y>height) return;
    const d = on('districts') && at('districts',point);
    const w = urban && on('wards') && at('wards',point);
    const parts = [];
    if (d) parts.push(['D'+d.number,boardColor]);
    if (w) parts.push(['W'+w.number,wardColor]);
    const size = scale<50 ? 27 : 32;
    const total = parts.length*size;
    if (!total || !room(x,y,total,23)) return;
    badges.push({x,y,point,w:total});
    ctx.save();
    ctx.translate(x-total/2,y);
    ctx.font='bold 13px Arial';
    ctx.lineWidth=1.5;
    for (const [text,color] of parts) {
      ctx.fillStyle=color;
      ctx.strokeStyle='#fffef9';
      ctx.beginPath();
      ctx.roundRect(0,-11,size,22,5);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle='#fff';
      ctx.fillText(text,size/2,1);
      ctx.translate(size,0);
    }
    ctx.restore();
  }
  function areaLabels() {
    if (on('districts')) {
      badge(-96.563,40.408);
      badge(-96.855,40.364);
      badge(-96.716,40.199);
      badge(-96.558,40.151);
      badge(-96.833,40.131);
    }
    if (scale>=35) {
      badge(-96.753,40.296,true);
      badge(-96.736,40.279,true);
      badge(-96.719,40.269,true);
      badge(-96.743,40.251,true);
      if (on('districts')) badge(-96.772,40.264,true);
    }
  }
  function appendContact(container, number) {
    const {phone, email} = representatives.contacts[number];
    const actions = document.createElement('div');
    actions.className = 'contact-actions';
    for (const [text,href] of [[phone,'tel:+1'+phone.replace(/\D/g,'')],['Email supervisor','mailto:'+email]]) {
      const link = document.createElement('a');
      link.textContent = text;
      link.href = href;
      actions.append(link);
    }
    container.append(actions);
  }

  const setAddress = typeof addressSearch==='function' ?
    addressSearch(finder, locateAddress, ()=>{ if (identified?.address) reset(); }) : ()=>{};
  function locateAddress(entry) {
    const point=project([entry.lon,entry.lat]);
    if (compact.matches) togglePanel(false);
    canvas.focus({preventScroll:true});
    showAreas(at('districts',point),at('wards',point),point,at('schools',point),entry);
    scale=clamp(Math.min(width,height)*2,740,1700);
    center=[...point];
    // Leave the marker in the open part of the map above the contact card.
    positionAddress();
  }
  function positionAddress() {
    const card=byId('selection').getBoundingClientRect();
    const [x,y]=identified.point;
    if (height<530 && width>550) center=[x+(cx-(width+card.right)/2)/scale,y];
    else {
      const top=compact.matches ? 90 : 20;
      center=[x,y+(cy-(top+card.top)/2)/scale];
    }
  }
  function showAreas(districts, wards, point, school, address=null) {
    select(null);
    identified = {districts,wards,point,schools:school,address};
    const panel = byId('selection');
    const content = byId('selected');
    panel.classList.add('representation');
    content.replaceChildren();
    if (address) {
      const label=address.name+', '+address.town;
      setAddress(label);
      const heading=document.createElement('div');
      heading.className='address-heading';
      heading.textContent=label;
      if (address.approx) heading.append(Object.assign(document.createElement('small'),
        {textContent:'Approximate location within the parcel'}));
      content.append(heading);
    }
    panel.scrollTop=0;
    function row(title,url,names) {
      const group = document.createElement('div');
      const link = document.createElement('a');
      link.href=url; link.rel='noopener noreferrer'; link.target='_blank'; link.textContent=title;
      const strong = document.createElement('strong');
      strong.textContent=names;
      group.append(link,strong);
      content.append(group);
    }
    if (districts) {
      const n=districts.number;
      row('Gage County Supervisor District '+n,sources.county,supervisors[n]);
      appendContact(content.lastChild,n);
    }
    if (wards) {
      const n=wards.number;
      row('Beatrice City Council Ward '+n,sources.city,council[n].join(' and '));
    }
    if (school) row('School district '+school.number,sources.schools,school.name);
    if (!point && districts && [2,7].includes(districts.number))
      content.lastChild.append(Object.assign(document.createElement('small'),{textContent:'Includes part of Beatrice Ward 3.'}));
    if (!point && wards?.number===3)
      content.lastChild.append(Object.assign(document.createElement('small'),{textContent:'Spans supervisor districts 2 and 7.'}));
    panel.hidden=false;
    revealResult(panel);
    announce([...content.querySelectorAll('.address-heading,a,strong,div:not(.address-heading) > small')].map(el=>el.textContent).join('. '));
    drawSoon();
  }
  function fitAreas(items) {
    const left=Math.min(...items.map(a=>a.left)), right=Math.max(...items.map(a=>a.right));
    const top=Math.min(...items.map(a=>a.top)), bottom=Math.max(...items.map(a=>a.bottom));
    center=[(left+right)/2,(top+bottom)/2];
    const sideSpace = compact.matches ? (height<530 ? 220 : 46) : 448;
    scale=Math.max(fit,Math.min((width-sideSpace)/(right-left),(height-(height<530 ? 110 : 190))/(bottom-top)));
    if (compact.matches) togglePanel(false);
    canvas.focus();
    drawSoon();
  }
  function showCity() {
    select(null);
    fitAreas(map.wards);
    announce('Beatrice. Select an area to see its representatives.');
  }
  function updateLayers(key) {
    if (!identified?.address) select(null);
    byId('areas').hidden=!active();
    const schoolsOnly=on('schools') && !on('districts') && !on('wards');
    byId('showCity').hidden=schoolsOnly;
    byId('areaHint').textContent=schoolsOnly ? 'Click or tap your area to find your school district.' :
      representatives.instruction;
    areaSelect.setAttribute('aria-label',schoolsOnly ? 'Find a school district' : 'Find a district or ward');
    areaSelect.replaceChildren(new Option(schoolsOnly ? 'Select a school district' : 'Select a district or ward',''));
    if (on('districts')) {
      for (const d of map.districts) {
        const n=d.number;
        areaSelect.add(new Option('District '+n+' / '+supervisors[n],'districts-'+n));
      }
    }
    if (on('wards')) {
      for (const w of map.wards) areaSelect.add(new Option('Beatrice Ward '+w.number,'wards-'+w.number));
    }
    if (on('schools')) {
      const options=document.createElement('optgroup');
      options.label='School districts';
      for (const school of map.schools) options.append(new Option(school.name,'schools-'+school.number));
      areaSelect.append(options);
    }
    if (key==='wards' && on('wards') && !identified?.address) showCity();
    else if (key && on(key) && compact.matches) {
      togglePanel(false);
      canvas.focus();
    }
    drawSoon();
  }
  byId('showCity').onclick=()=>{ select(null); controls.wards.checked=true; updateLayers('wards'); };
  areaSelect.onchange=()=>{
    const value=areaSelect.value;
    if (!value) return select(null);
    const key=value.split('-')[0];
    const area=map[key].find(a=>key+'-'+a.number===value);
    fitAreas([area]);
    showAreas(key==='districts' && area,key==='wards' && area,null,key==='schools' && area);
    areaSelect.value=value;
  };

  function drawSoon() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    dpr = Math.min(3, devicePixelRatio);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const phone = width <= 520 && height >= 530;
    const topBar = compact.matches && height >= 530;
    const inset = compact.matches ? (height < 530 && width >= 550 ? 175 : 0) : 260;
    cx = (width + inset)/2;
    cy = height/2 + (topBar ? 18 : 0);
    document.documentElement.style.setProperty('--center', cx+'px');
    const sideRoom = phone ? 74 : compact.matches ? 148 : 204;
    const next = Math.max(1, Math.min((width - inset - sideRoom)/24,
      (height - (topBar ? 192 : height < 530 ? 68 : 118))/36.2));
    if (!scale || scale === fit) scale = next;
    fit = next;
    if (identified?.address) positionAddress();
    drawSoon();
  }
  function coordinates([x,y]) {
    byId('coords').textContent = (40.262-y/69).toFixed(5) + '° N   ' + (96.69-x/52.87).toFixed(5) + '° W';
  }
  function draw() {
    frame = null;
    scale = clamp(scale,fit,3200);
    center[0] = clamp(center[0],county.left,county.right);
    center[1] = clamp(center[1],county.top,county.bottom);
    const [x0,y0] = world(-8,-8), [x1,y1] = world(width+8,height+8);
    const visible = a => a.right>x0 && a.left<x1 && a.top<y1 && a.bottom>y0;
    const layer = name => map[name].filter(visible);
    const sections = layer('sections');
    const towns = layer('townships');
    const highways = layer('highways');
    const streams = layer('streams');
    const streets = scale >= 55 ? layer('streets') : [];
    const water = layer('water').filter(w => w.area * scale * scale > 2600000);
    const showParcels = on('parcels') && scale >= parcelScale;
    byId('parcelZoom').hidden = !on('parcels') || showParcels;
    byId('minus').disabled = scale <= fit;
    byId('plus').disabled = scale >= 3200;
    const miles = [10,5,2,1,.5,.25,.125,.05,.025,.01].find(n => n*scale<=112) || .01;
    byId('scale').style.setProperty('--length', miles*scale+'px');
    byId('scale').textContent = miles<.25 ? Math.round(miles*5280)+' ft' : miles+' mi';
    coordinates(hover ? world(...hover) : center);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle = '#e8ebdf';
    ctx.fillRect(0,0,width,height);
    ctx.save();
    ctx.translate(...screen([0,0]));
    ctx.scale(scale,scale);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    function paint(items, color, size, fill, dash = []) {
      ctx.fillStyle = fill || 'transparent';
      ctx.strokeStyle = color || 'transparent';
      ctx.lineWidth = size/scale;
      ctx.setLineDash(dash.map(d => d/scale));
      for (const item of items) {
        if (fill) ctx.fill(item.path,'evenodd');
        if (color) ctx.stroke(item.path);
      }
    }
    if (scale < 100) {
      if (on('roads')) paint(map.context_roads,'#f9faf1',1);
      if (on('water')) paint(map.context_linearwater,'#bed3cf',1.2);
    }
    paint(layer('neighbors'),'#b5bdab',1,null,[5,6]);
    paint([county],'#52615140',7,'#fcf8e9');
    ctx.save();
    ctx.clip(county.path);
    if (on('places')) {
      paint(layer('places'),'#80987c',1,'#d1dec3');
      paint(layer('parks'),'#69916c',1.2,'#bace9f');
    }
    if (active()) paintAreas(paint,layer,false);
    if (on('schools')) paintSchools(paint,visible,false);
    if (on('sections')) paint(sections, scale < 44 ? '#acac915e' : '#8b937d',scale < 44 ? .68 : 1.1);
    if (on('townships')) paint(towns,'#506b59',1.15,null,[5,3]);
    if (showParcels && parcelDataReady()) {
      map.parcels ??= detail.parcels.features.map(prepare);
      paint(layer('parcels'),'#82674ec9',scale < 180 ? .7 : 1.08);
    }
    if (on('water')) {
      paint(water,'#6eaec2',.65,'#99cadd');
      paint(streams,scale < 50 ? '#80b5c9' : '#5a9ebe',scale < 50 ? 1.05 : 1.6);
      paint(streams.filter(s=>s.name==='Big Blue River'),river,scale < 50 ? 2.65 : 3.4);
    }
    ctx.restore();
    paint([county],ink,2.2);
    if (on('roads')) {
      const sw = clamp(scale*.009,1.6,14);
      paint(streets,'#b6ad96',sw+1);
      paint(streets,'#fffef5',sw);
      for (const us of [false,true]) {
        const routes = highways.filter(h => (h.type==='US')===us);
        const size = clamp(scale*.012,us ? 3.7 : 2.5,18);
        paint(routes,us ? '#a65524' : '#be7940',size+1.3);
        paint(routes,us ? '#ffbd66' : '#ffda94',size);
      }
    }
    if (active()) paintAreas(paint,layer,true);
    if (on('schools')) paintSchools(paint,visible,true);
    if (selected?.s) paint([selected],'#a34a1a',2.4,'#ffa42728');
    ctx.restore();
    boxes = [];
    markers = [];
    badges = [];
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    margins(towns);
    if (active()) areaLabels();
    const points=on('places') ? communityPoints() : [];
    if (on('schools')) schoolLabels();
    if (on('places')) communities(points);
    if (on('water')) waterLabels(streams,water);
    if (on('roads')) routeLabels(highways);
    if (on('roads') && scale >= 155) streetLabels(streets);
    if (on('townships') && scale >= 46) {
      for (const t of towns) {
        const [x,y] = screen(t.mid);
        label('T'+t.t+'N  R'+t.r+'E',x,y,'bold 12px Arial','#49614f',14);
      }
    }
    if (on('sections') && scale >= (active() ? 32 : 20)) {
      for (const section of sections) {
        const [x,y] = screen(section.mid);
        const size = scale < 25 ? 9 : scale < 38 ? 10 : scale < 90 ? 12 : 15;
        label(section.s,x,y,size+'px Arial',scale<25 ? '#7a7c68' : '#596457',size,0,scale<25 ? '#fcf8e985' : paper);
      }
    }
    if (identified?.address) {
      const [x,y]=screen(identified.point);
      ctx.beginPath(); ctx.arc(x,y,19,0,2*Math.PI);
      ctx.fillStyle='#0065ee30'; ctx.fill();
      ctx.beginPath(); ctx.arc(x,y,9,0,2*Math.PI);
      ctx.fillStyle='#0967df'; ctx.fill();
      ctx.lineWidth=3; ctx.strokeStyle='#fff'; ctx.stroke();
    } else if (identified?.point) {
      ctx.beginPath(); ctx.arc(...screen(identified.point),5,0,Math.PI*2);
      ctx.fillStyle=ink; ctx.fill(); ctx.strokeStyle='white'; ctx.lineWidth=2; ctx.stroke();
    }
    if (selected && !selected.s) {
      const [x,y] = screen(project(selected.point));
      ctx.beginPath(); ctx.arc(x,y,12,0,Math.PI*2);
      ctx.strokeStyle = '#a34818'; ctx.lineWidth = 2.5; ctx.stroke();
    }
  }
  function room(x,y,w,h) {
    if (x+w/2 < 0 || x-w/2 > width || y+h/2 < 0 || y-h/2 > height) return false;
    if (boxes.some(b => Math.abs(b.x-x)<(b.w+w)/2+3 && Math.abs(b.y-y)<(b.h+h)/2+3)) return false;
    boxes.push({x,y,w,h});
    return true;
  }
  function label(text,x,y,font,color,h,angle=0,halo=paper) {
    ctx.font = font;
    const w = ctx.measureText(text).width;
    const a = Math.abs(Math.sin(angle)), b = Math.abs(Math.cos(angle));
    if (!room(x,y,b*w+a*h,b*h+a*w)) return false;
    ctx.save(); ctx.translate(x,y); ctx.rotate(angle);
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = halo;
    ctx.fillStyle = color;
    ctx.strokeText(text,0,0);
    ctx.fillText(text,0,0);
    ctx.restore();
    return true;
  }
  function margins(towns) {
    const font = '600 11px Arial', color = '#506251', bg = '#e8ebdf';
    const [left,top] = screen([county.left,county.top]);
    const [right,bottom] = screen([county.right,county.bottom]);
    if (on('townships')) {
      for (const t of towns) {
        const [x,y] = screen(t.mid);
        if (t.t===6) label('R'+t.r+'E',x,top-14,font,color,12,0,bg);
        if (t.r===5) label('T'+t.t+'N',left-19,y,font,color,12,0,bg);
      }
    }
    if (scale>fit*1.45 || width<670 || height<520) return;
    const names = [
      ['SALINE',left-67,top+(bottom-top)/6,-1],
      ['JEFFERSON',left-67,bottom-(bottom-top)/3,-1],
      ['JOHNSON',right+67,top+(bottom-top)/4,1],
      ['PAWNEE',right+67,bottom-(bottom-top)/4,1],
      ['LANCASTER',cx,top-40,0],['KANSAS',cx,bottom+30,0]
    ];
    for (const [name,x,y,r] of names) {
      if (r && (x < 345 && !compact.matches || x > width-77)) continue;
      const text = name === 'KANSAS' ? name : name+' COUNTY';
      label(text.split('').join(' '),x,y,'11px Arial','#667663',12,r*Math.PI/2,bg);
    }
  }
  function communityPoints() {
    const points = [];
    for (const p of places) {
      const minor = p.kind === 'locality' || p.kind === 'CDP';
      if (minor && (scale < 17 || (scale < 26 && !['Rockford','Holmesville','Ellis'].includes(p.name))) && p !== selected) continue;
      const [x,y] = screen(project(p.point));
      if (x < -5 || x > width+5 || y < -5 || y > height+5) continue;
      const seat = p.name === 'Beatrice';
      const radius = seat ? 5.5 : minor ? 2.4 : 3.6;
      boxes.push({x,y,w:radius*2,h:radius*2});
      ctx.beginPath();
      ctx.arc(x,y,radius,0,Math.PI*2);
      ctx.fillStyle = ink; ctx.fill();
      ctx.lineWidth = 1.6; ctx.strokeStyle = paper; ctx.stroke();
      if (seat) {
        ctx.beginPath(); ctx.arc(x,y,7,0,Math.PI*2);
        ctx.strokeStyle = ink; ctx.lineWidth = 1.3; ctx.stroke();
      }
      markers.push({x,y,p,w:14,h:14});
      points.push({p,x,y,minor,seat});
    }
    return points;
  }
  function communities(points) {
    const small = scale < 15;
    for (const {p,x,y,minor,seat} of points) {
      const size = (seat ? 21 : p.kind==='city' ? 16 : minor ? 13 : 15) - (small ? 2 : 0);
      const font = (minor ? 'italic ' : 'bold ')+size+'px Georgia';
      ctx.font=font;
      const w=ctx.measureText(p.name).width;
      const side = p.point[0]>-96.55 || ['Blue Springs','Odell'].includes(p.name) || (p.name==='Clatonia' && scale>24) ? -1 : 1;
      const offset = (w/2+(seat ? 12 : 8))*side;
      const dy = p.name==='Blue Springs' ? -5 : p.name==='Wymore' ? 6 : ['Clatonia','Ellis','Rockford'].includes(p.name) ? -10 : 0;
      for (const [dx,oy] of [[offset,dy],[-offset,dy],[0,-17],[0,17],[offset,-16],[-offset,16],[offset,16],[-offset,-16]]) {
        if (x+dx-w/2<2 || x+dx+w/2>width-2 || y+oy<size/2 || y+oy>height-size/2) continue;
        if (label(p.name,x+dx,y+oy,font,ink,size)) {
          markers.push({x:x+dx,y:y+oy,p,w,h:size});
          break;
        }
      }
    }
    if (scale >= 42) {
      const [x,y] = screen(map.parks[0].mid);
      label('Homestead National Historical Park', x,y-13,'italic 14px Georgia','#385f40',14);
    }
  }
  // Sample by screen distance so long rural road segments get labels even between vertices.
  function candidates(line, step, padding=20) {
    const points = [];
    let [x,y] = screen(project(line[0]));
    for (let i=1;i<line.length;i++) {
      const [u,v] = screen(project(line[i]));
      if (Math.max(x,u)>0 && Math.min(x,u)<width && Math.max(y,v)>0 && Math.min(y,v)<height) {
        const n = Math.max(1,Math.ceil(Math.hypot(u-x,v-y)/step));
        for (let j=0;j<n;j++) {
          const a=x+(u-x)*(j+.5)/n, b=y+(v-y)*(j+.5)/n;
          if (a>padding && b>padding && a<width-padding && b<height-padding)
            points.push([a,b,Math.atan((v-y)/(u-x)) || 0]);
        }
      }
      x=u; y=v;
    }
    return points;
  }
  function along(item,spacing,put) {
    const used=[];
    for (const line of item.lines) {
      const points=candidates(line,30);
      const mid=Math.floor(points.length/2);
      for (let i=0;i<points.length;i++) {
        const [x,y,a]=points[mid+(i%2 ? -1 : 1)*Math.ceil(i/2)];
        if (used.every(([u,v])=> Math.hypot(x-u,y-v)>spacing) && put(x,y,a)) used.push([x,y]);
      }
    }
  }
  function routeLabels(routes) {
    const small=scale<15;
    for (const route of [...routes].sort((a,b)=>Number(b.type==='US')-Number(a.type==='US'))) {
      const us=route.type==='US';
      if (scale < 46 && (route.name.length>3 || route.right-route.left+route.bottom-route.top<2.5)) continue;
      if (scale < 24 && route.name==='112' && route.bottom>17) continue;
      const w=route.name.length*7+9, h=small ? 15 : 18;
      along(route,scale < 24 ? (route.name==='77' ? 12 : 18)*scale : 360,(x,y)=>{
        if (scale < 24 && (y<screen([0,county.top])[1]+11 || y>screen([0,county.bottom])[1]-12)) return false;
        if (!room(x,y,w+3,h+3)) return false;
        ctx.save(); ctx.translate(x,y);
        ctx.fillStyle = us ? '#fffef9' : '#ffe1a6';
        ctx.strokeStyle = us ? '#543b2a' : '#97531d';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        if (us) {
          ctx.moveTo(-w/2,-h/2); ctx.lineTo(0,-h/2+1); ctx.lineTo(w/2,-h/2);
          ctx.lineTo(w/2,1); ctx.quadraticCurveTo(w/2,h/2,0,h/2+2);
          ctx.quadraticCurveTo(-w/2,h/2,-w/2,1); ctx.closePath();
        } else ctx.roundRect(-w/2,-h/2,w,h,4);
        ctx.fill(); ctx.stroke();
        ctx.font = 'bold '+(small ? 10 : 12)+'px Arial';
        ctx.fillStyle = '#432f20';
        ctx.fillText(route.name,0,1); ctx.restore();
        return true;
      });
    }
  }
  function waterLabels(streams,water) {
    const named = new Set();
    for (const item of water) {
      if (!item.name || (scale < 48 && item.name !== 'Rockford Lake')) continue;
      const [x,y]=screen(item.mid);
      if (!label(item.name,x,y+13,'italic 13px Georgia','#155f83',13))
        label(item.name,x,y-14,'italic 13px Georgia','#155f83',13);
    }
    for (const item of [...streams].sort((a,b)=> Number(b.name==='Big Blue River')-Number(a.name==='Big Blue River'))) {
      const big=item.name==='Big Blue River';
      if (named.has(item.name) || (!big && (scale<32 || (item.right-item.left+item.bottom-item.top)*scale<150))) continue;
      along(item,550,(x,y,a)=>{
        if (named.has(item.name)) return false;
        const angle=big && scale<55 ? .62 : a;
        const ok=label(item.name,x+Math.sin(angle)*11,y-Math.cos(angle)*11,
          'italic '+(big ? scale<17 ? 13 : 16 : 13)+'px Georgia','#155f83',15,angle);
        if (ok) named.add(item.name);
        return ok;
      });
    }
  }
  function streetLabels(streets) {
    const done = new Set();
    for (const street of streets) {
      if (!street.name || done.has(street.name) || /Hwy/.test(street.name)) continue;
      if ((street.right-street.left+street.bottom-street.top)*scale < 84) continue;
      along(street,470,(x,y,a)=>{
        if (boxes.some(b => Math.abs(b.x-x)<43 && Math.abs(b.y-y)<25)) return false;
        const ok=label(street.name,x,y,'12px Arial','#5c574c',13,a);
        if (ok) done.add(street.name);
        return ok;
      });
    }
  }

  function announce(text) { byId('status').textContent = text }
  function zoom(factor,x=cx,y=cy) {
    const before=world(x,y);
    scale=clamp(scale*factor,fit,3200);
    const after=world(x,y);
    center=[center[0]+before[0]-after[0],center[1]+before[1]-after[1]];
    if (scale===fit) center=[0,0];
    announce('One mile spans '+Math.round(scale)+' pixels.'+(scale>=parcelScale && on('parcels') ? ' Parcel outlines visible.' : ''));
    drawSoon();
  }
  function togglePanel(open) {
    byId('tools').hidden=!open;
    byId('fold').setAttribute('aria-expanded',String(open));
    drawSoon();
  }
  function select(item, focus=false, point=null) {
    identified=null;
    setAddress('');
    areaSelect.value='';
    byId('selection').classList.remove('representation');
    selected=item;
    byId('community').value=item?.name || '';
    byId('selection').hidden=!item;
    if (item) {
      const text=item.s ? 'Section '+item.s+'  /  T'+item.t+'N  R'+item.r+'E' : item.name;
      byId('selected').textContent=text;
      revealResult(byId('selection'));
      announce(text);
      if (item.s) {
        byId('town').value=item.t;
        byId('range').value=item.r;
        byId('section').value=item.s;
      }
      if (focus) {
        center=item.s ? [...item.mid] : project(item.point);
        scale=item.s ? Math.min(460,width*.65,height*.62) :
          clamp(Math.min(width,height)/Math.max(1.25,item.right-item.left,item.bottom-item.top)*.74,110,520);
        if (compact.matches) togglePanel(false);
        canvas.focus();
      }
    }
    drawSoon();
  }
  function pick(x,y) {
    const badgeHit = badges.find(b => Math.abs(b.x-x)<=b.w/2 && Math.abs(b.y-y)<=11);
    const point=badgeHit?.point || world(x,y);
    const d=on('districts') && at('districts',point);
    const w=on('wards') && at('wards',point);
    const school=on('schools') && at('schools',point);
    if (d || w || school) return showAreas(d,w,point,school);
    const hit=markers.find(m=>Math.abs(x-m.x)<=m.w/2 && Math.abs(y-m.y)<=m.h/2);
    if (hit) return select(hit.p,true);
    select(on('sections') ? at('sections',point) : null);
  }
  function reset() {
    select(null);
    center=[0,0]; scale=fit;
    announce('Entire county');
    drawSoon();
  }
  for (const p of map.places) byId('community').add(new Option(p.name,p.name));
  byId('community').onchange=e=>{
    if (!e.target.value) return reset();
    controls.places.checked=true;
    select(places.find(p=>p.name===e.target.value),true);
  };
  for (const [id,first,last,suffix] of [['town',1,6,'N'],['range',5,8,'E'],['section',1,36,'']]) {
    for (let i=first;i<=last;i++) byId(id).add(new Option(i+suffix,i));
  }
  byId('lookup').onsubmit=e=>{
    e.preventDefault();
    controls.sections.checked=true;
    select(map.sections.find(s=>s.t===+byId('town').value && s.r===+byId('range').value && s.s===+byId('section').value),true);
  };
  for (const check of checks) check.onchange=()=>{
    if (['districts','wards','schools'].includes(check.dataset.layer)) return updateLayers(check.dataset.layer);
    if (selected && !on(selected.s ? 'sections' : 'places')) select(null);
    drawSoon();
  };
  byId('about').onclick=()=>byId('guide').closest('dialog').showModal();
  byId('fold').onclick=()=>togglePanel(byId('tools').hidden);
  byId('plus').onclick=()=>zoom(2);
  byId('minus').onclick=()=>zoom(.5);
  byId('reset').onclick=reset;
  byId('close').onclick=()=>{ select(null); canvas.focus() };
  byId('parcelZoom').onclick=()=>{
    if (selected?.s) center=[...selected.mid];
    zoom(180/scale);
    if (compact.matches) togglePanel(false);
    canvas.focus();
  };
  canvas.onkeydown=e=>{
    const moves={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if (moves[e.key]) center=center.map((v,i)=>v+moves[e.key][i]*90/scale);
    else if (['+','='].includes(e.key)) zoom(2);
    else if (e.key==='-') zoom(.5);
    else if (e.key==='Home') reset();
    else if (e.key==='Enter') pick(cx,cy);
    else if (e.key==='Escape') select(null);
    else return;
    e.preventDefault();
    drawSoon();
  };
  canvas.addEventListener('wheel',e=>{
    if (embedded && !e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode ? 16 : 1),-240,240)*.0035),e.clientX,e.clientY);
  },{passive:false});
  canvas.ondblclick=e=>zoom(2,e.clientX,e.clientY);
  const pointers=new Map();
  let start;
  function gesture() {
    const [a,b]=pointers.values();
    return b ? [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])] : [...a,0];
  }
  canvas.onpointerdown=e=>{
    if (e.button!==0) return;
    if (compact.matches) togglePanel(false);
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    start=pointers.size===1 ? gesture() : null;
  };
  canvas.onpointermove=e=>{
    const x=e.clientX, y=e.clientY;
    hover=[x,y]; coordinates(world(x,y));
    if (!pointers.has(e.pointerId)) return;
    if (embedded && e.pointerType==='touch' && pointers.size===1) {
      if (start && Math.hypot(x-start[0],y-start[1])>4) start=null;
      pointers.set(e.pointerId,[x,y]);
      return;
    }
    if (start && Math.hypot(x-start[0],y-start[1])>4) start=null;
    const [u,v,d]=gesture();
    pointers.set(e.pointerId,[x,y]);
    const [a,b,l]=gesture();
    center[0]+=(u-a)/scale;
    center[1]+=(v-b)/scale;
    if (d && l) zoom(l/d,a,b);
    drawSoon();
  };
  canvas.onpointerup=e=>{
    if (pointers.delete(e.pointerId) && start) pick(e.clientX,e.clientY);
    start=null;
  };
  canvas.onpointercancel=e=>{ pointers.delete(e.pointerId); start=null };
  canvas.onpointerleave=()=>{ hover=null; coordinates(center) };
  window.addEventListener('resize',resize);
  compact.onchange=()=>togglePanel(!compact.matches);
  togglePanel(!compact.matches);
  resize();
  if (active()) updateLayers();
})();
