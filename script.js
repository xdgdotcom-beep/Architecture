/* =========================================================
   SCRIPT.JS — App controller: nav, theme, loading sequence
   Built by XD Enterprises
   ========================================================= */

const SECTION_META = {
  dashboard:  { title: 'Dashboard',            sheet: 'SHEET 00 — OVERVIEW' },
  progress:   { title: 'Project Progress',     sheet: 'SHEET 01 — PROGRESS' },
  area:       { title: 'Area Calculator',      sheet: 'SHEET 02 — CALC' },
  material:   { title: 'Material Estimator',   sheet: 'SHEET 03 — CALC' },
  cost:       { title: 'Construction Cost Estimator', sheet: 'SHEET 04 — CALC' },
  paint:      { title: 'Paint Calculator',     sheet: 'SHEET 05 — CALC' },
  tile:       { title: 'Tile Calculator',      sheet: 'SHEET 06 — CALC' },
  stair:      { title: 'Stair Calculator',     sheet: 'SHEET 07 — CALC' },
  roofing:    { title: 'Roofing Calculator',   sheet: 'SHEET 08 — CALC' },
  unit:       { title: 'Unit Converter',       sheet: 'SHEET 09 — CALC' },
  boq:        { title: 'BOQ Generator',        sheet: 'SHEET 10 — DOCS' },
  quote:      { title: 'Quote Generator',      sheet: 'SHEET 11 — DOCS' },
  invoice:    { title: 'Invoice Generator',    sheet: 'SHEET 12 — DOCS' },
  reports:    { title: 'Site Visit Reports',   sheet: 'SHEET 13 — DOCS' },
  clients:    { title: 'Client Management',    sheet: 'SHEET 14 — MGMT' },
  attendance: { title: 'Employee Attendance',  sheet: 'SHEET 15 — MGMT' },
  expenses:   { title: 'Expense Tracker',      sheet: 'SHEET 16 — MGMT' },
  settings:   { title: 'Settings',             sheet: 'SHEET 17 — SYSTEM' },
};

function navigateTo(sectionId){
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  const target = document.getElementById('section-' + sectionId);
  if(target) target.classList.add('active');

  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  const navBtn = document.querySelector(`.nav-item[data-section="${sectionId}"]`);
  if(navBtn) navBtn.classList.add('active');

  const meta = SECTION_META[sectionId];
  if(meta){
    document.getElementById('topbarTitle').textContent = meta.title;
    document.getElementById('topbarSheet').textContent = meta.sheet;
  }

  // Close sidebar on mobile after navigation
  if(window.innerWidth <= 900){
    document.getElementById('sidebar').classList.remove('open');
  }

  // Let each module refresh its view when navigated to
  if(window.ToolModules && window.ToolModules[sectionId] && window.ToolModules[sectionId].onShow){
    try{
      window.ToolModules[sectionId].onShow();
    }catch(err){
      console.error(`Module "${sectionId}" failed during onShow:`, err);
    }
  }
  Store.set('last_section', sectionId);
}

function initNav(){
  document.querySelectorAll('.nav-item[data-section]').forEach(btn=>{
    btn.addEventListener('click', ()=> navigateTo(btn.dataset.section));
  });
  document.getElementById('menuToggle').addEventListener('click', ()=>{
    document.getElementById('sidebar').classList.toggle('open');
  });
  document.addEventListener('click', (e)=>{
    const sidebar = document.getElementById('sidebar');
    const toggle = document.getElementById('menuToggle');
    if(window.innerWidth <= 900 && sidebar.classList.contains('open')){
      if(!sidebar.contains(e.target) && e.target !== toggle && !toggle.contains(e.target)){
        sidebar.classList.remove('open');
      }
    }
  });
}

function initTheme(){
  const saved = Store.get('theme', 'light');
  document.body.setAttribute('data-theme', saved);
  updateThemeIcon(saved);
  document.getElementById('themeToggle').addEventListener('click', ()=>{
    const cur = document.body.getAttribute('data-theme');
    const next = cur === 'light' ? 'dark' : 'light';
    document.body.setAttribute('data-theme', next);
    Store.set('theme', next);
    updateThemeIcon(next);
  });
}
function updateThemeIcon(theme){
  document.getElementById('themeIconSun').style.display = theme === 'light' ? 'block' : 'none';
  document.getElementById('themeIconMoon').style.display = theme === 'dark' ? 'block' : 'none';
}

function runLoadingSequence(callback){
  const bar = document.getElementById('loaderBar');
  const screen = document.getElementById('loading-screen');
  let pct = 0;
  const steps = [18, 42, 67, 88, 100];
  let i = 0;
  const tick = ()=>{
    pct = steps[i];
    bar.style.width = pct + '%';
    i++;
    if(i < steps.length){
      setTimeout(tick, 220 + Math.random()*180);
    }else{
      setTimeout(()=>{
        screen.classList.add('hidden');
        document.getElementById('app').classList.add('ready');
        callback();
      }, 320);
    }
  };
  setTimeout(tick, 200);
}

document.addEventListener('DOMContentLoaded', ()=>{
  initNav();
  initTheme();
  Brand.apply();

  // Initialize every tool module (each appends its section + wires its own events).
  // Each module is isolated in its own try/catch so one broken module (e.g. a charting
  // library that failed to load) never prevents the rest of the app from working.
  if(window.ToolModules){
    Object.entries(window.ToolModules).forEach(([name, mod])=>{
      try{
        if(mod.init) mod.init();
      }catch(err){
        console.error(`Module "${name}" failed to initialize:`, err);
      }
    });
  }

  runLoadingSequence(()=>{
    const last = Store.get('last_section', 'dashboard');
    navigateTo(document.getElementById('section-' + last) ? last : 'dashboard');
  });
});

window.addEventListener('beforeunload', ()=>{
  // localStorage writes are synchronous & already persisted on every change —
  // this is a no-op safeguard slot for future flush logic.
});
