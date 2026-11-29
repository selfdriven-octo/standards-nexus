/* standards.nexus app 1.0.0, after housing.nexus
   Every page: nav background on scroll, honeycomb hover.
   Edition pages: nav progress, register filters, coverage grid selection, shareable body links, JSON export. */
(function(){
  var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var nav=$('#nav'), filters=$('#filters'), bloom=$('#bloom');
  var calm=matchMedia('(prefers-reduced-motion: reduce)').matches;

  if(nav && filters) register();
  else if(nav) plainNav();
  if(bloom) honeycomb();

  // pages without a register, such as the home page: the nav only gains its background
  function plainNav(){
    var ticking=false;
    var onScroll=function(){ ticking=false; nav.classList.toggle('scrolled', scrollY>24); };
    addEventListener('scroll', function(){ if(!ticking){ ticking=true; requestAnimationFrame(onScroll); } }, {passive:true});
    onScroll();
  }

  function register(){
    var chapters=$$('.chapter'), pcs=$$('.pc'), label=$('.prog-label'), fin=$('#coverage');

    // nav: the six cells fill as each domain is reached
    var ticking=false;
    function onScroll(){
      ticking=false;
      var vh=innerHeight, cur=-1;
      nav.classList.toggle('scrolled', scrollY>24);
      chapters.forEach(function(c,i){ if(!c.hidden && c.getBoundingClientRect().top < vh*.55) cur=i; });
      var end=fin.getBoundingClientRect().top < vh*.55;
      pcs.forEach(function(p,i){ p.classList.toggle('done', i<=cur); p.classList.toggle('now', i===cur && !end); });
      nav.classList.toggle('complete', end);
      label.textContent = end ? 'Coverage' : (cur>=0 ? pcs[cur].getAttribute('data-t') : '');
    }
    addEventListener('scroll', function(){ if(!ticking){ ticking=true; requestAnimationFrame(onScroll); } }, {passive:true});
    addEventListener('resize', onScroll);
    onScroll();

    // register filters: body (b), access (a), terms of openness (o), text (q)
    var srcs=$$('.src'), seams=$$('.seam[data-for]'), chips=$$('.fb'),
        q=$('#q'), count=$('#count'), clearBtn=$('#clear'), none=$('#none'), pill=$('#pill'), pillT=$('#pill-t');
    var total=srcs.length, state={b:'', a:'', o:'', q:''}, codes={};
    chips.forEach(function(c){ if(c.getAttribute('data-g')==='b') codes[c.getAttribute('data-v')]=1; });

    function syncHash(){
      if(!history.replaceState) return;
      var cur=codes[location.hash.slice(1)] ? location.hash : '', want=state.b ? '#'+state.b : '';
      if(want!==cur) history.replaceState(null, '', want || location.pathname+location.search);
    }
    function apply(){
      var toks=state.q.toLowerCase().split(/\s+/).filter(Boolean), n=0;
      var active=!!(state.b || state.a || state.o || toks.length);
      srcs.forEach(function(el){
        var t=el.getAttribute('data-t');
        var ok=(!state.b || el.getAttribute('data-b')===state.b)
          && (!state.a || (' '+el.getAttribute('data-a')+' ').indexOf(' '+state.a+' ')>-1)
          && (!state.o || el.getAttribute('data-o')===state.o)
          && toks.every(function(k){ return t.indexOf(k)>-1; });
        el.hidden=!ok; if(ok) n++;
      });
      chapters.forEach(function(c){
        var all=$$('.src', c).length, hit=$$('.src:not([hidden])', c).length;
        c.hidden=!hit;
        $('.ch-count', c).textContent = active ? hit+' of '+all+' sources shown' : all+' sources';
      });
      seams.forEach(function(s){ s.hidden=document.getElementById(s.getAttribute('data-for')).hidden; });
      var parts=[];
      chips.forEach(function(c){
        var on=state[c.getAttribute('data-g')]===c.getAttribute('data-v');
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
        if(on) parts.push(c.getAttribute('data-n') || c.textContent);
      });
      if(toks.length) parts.push('“'+state.q.trim()+'”');
      count.textContent = active ? n+' of '+total+' sources' : total+' sources';
      clearBtn.hidden=!active;
      none.hidden = n>0;
      pillT.textContent=parts.join(' · ')+' · '+n+' of '+total;
      pill.hidden=!active;
      syncHash();
      onScroll();
    }
    function reset(){ state={b:'', a:'', o:'', q:''}; q.value=''; apply(); }
    chips.forEach(function(c){ c.addEventListener('click', function(){ var g=c.getAttribute('data-g'), v=c.getAttribute('data-v'); state[g]=(state[g]===v ? '' : v); apply(); }); });
    q.addEventListener('input', function(){ state.q=q.value; apply(); });
    filters.addEventListener('submit', function(e){ e.preventDefault(); });
    clearBtn.addEventListener('click', reset);
    $('#pill-x').addEventListener('click', reset);
    $('#none-x').addEventListener('click', reset);

    // coverage grid: a cell filters to its body and jumps to its domain
    $('#matrix').addEventListener('click', function(e){
      var b=e.target.closest('.mxb'); if(!b) return;
      state={b:b.getAttribute('data-b'), a:'', o:'', q:''}; q.value=''; apply();
      document.getElementById(b.getAttribute('data-to')).scrollIntoView({behavior: calm ? 'auto' : 'smooth', block:'start'});
    });

    // shareable links: /international/#ietf opens with the IETF and IANA selected
    function fromHash(){
      var h=location.hash.slice(1);
      if(h && codes[h] && state.b!==h){ state.b=h; apply(); $('#register').scrollIntoView({block:'start'}); }
    }
    addEventListener('hashchange', fromHash);
    fromHash();

    // take the register away as JSON
    var copy=$('#copy'), st=$('#copy-st'), ta=$('#json-out'), json=null;
    if(copy){
      if(window.fetch) fetch(copy.getAttribute('data-src')).then(function(r){ return r.ok ? r.text() : null; }).then(function(t){ json=t; }).catch(function(){});
      copy.addEventListener('click', function(){
        if(!json){ st.textContent='The file has not loaded yet. Use the download link instead.'; return; }
        var fail=function(){ ta.value=json; ta.hidden=false; ta.focus(); ta.select(); st.textContent='Copying is blocked in this browser. The JSON is below: select it and copy.'; };
        try{ navigator.clipboard.writeText(json).then(function(){ st.textContent='Copied '+total+' sources as JSON.'; }, fail); }catch(e){ fail(); }
      });
    }
  }

  // honeycomb: each sector pairs with a domain in the index where the page has one, and cells warm near the pointer
  function honeycomb(){
    var ix=$$('.index a');
    var hot=function(s){
      if(s) bloom.setAttribute('data-hot', s); else bloom.removeAttribute('data-hot');
      ix.forEach(function(a){ a.classList.toggle('hot', a.getAttribute('data-s')===s); });
    };
    ix.forEach(function(a){
      var s=a.getAttribute('data-s');
      a.addEventListener('mouseenter', function(){ hot(s); });
      a.addEventListener('mouseleave', function(){ hot(null); });
      a.addEventListener('focus', function(){ hot(s); });
      a.addEventListener('blur', function(){ hot(null); });
    });
    if(matchMedia('(hover: hover)').matches && !calm){
      var cells=$$('.cell', bloom).map(function(el){ return {el:el, x:+el.getAttribute('data-x'), y:+el.getAttribute('data-y'), s:el.getAttribute('data-s'), b:0}; });
      var pt=null, raf=0;
      var warm=function(){
        raf=0;
        var near=null, best=1e9;
        cells.forEach(function(c){
          var b=0;
          if(pt){ var d=Math.hypot(c.x-pt.x, c.y-pt.y); b=Math.max(0, 1-d/125); if(d<best){ best=d; near=c; } }
          if(b!==c.b){ c.b=b; c.el.style.setProperty('--b', b.toFixed(3)); }
        });
        var s=(pt && near && best<60) ? near.s : null;
        ix.forEach(function(a){ a.classList.toggle('hot', a.getAttribute('data-s')===s); });
      };
      bloom.addEventListener('pointermove', function(e){
        var m=bloom.getScreenCTM(); if(!m) return;
        var p=new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
        pt={x:p.x, y:p.y}; if(!raf) raf=requestAnimationFrame(warm);
      });
      bloom.addEventListener('pointerleave', function(){ pt=null; if(!raf) raf=requestAnimationFrame(warm); });
    }
  }
})();
