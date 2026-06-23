/* =========================================================
   DASHBOARD.JS
   ========================================================= */
window.ToolModules = window.ToolModules || {};

window.ToolModules.dashboard = (function(){

  const TILES = [
    {id:'area', label:'Area Calculator', sub:'Compute plot & built-up area', color:'teal', icon:'M4 4H20V20H4Z M4 9H20 M9 4V20'},
    {id:'material', label:'Material Estimator', sub:'Cement, sand, steel & brick qty', color:'brick', icon:'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z'},
    {id:'cost', label:'Cost Estimator', sub:'Rough construction budget', color:'ochre', icon:'M12 7v10M9.5 9.5a2.5 2.5 0 0 1 2.5-1.5h1a2 2 0 1 1 0 4h-2a2 2 0 1 0 0 4h1a2.5 2.5 0 0 0 2.5-1.5'},
    {id:'boq', label:'BOQ Generator', sub:'Bill of quantities, exportable', color:'teal', icon:'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z'},
    {id:'quote', label:'Quote Generator', sub:'Client-ready project quotes', color:'green', icon:'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6'},
    {id:'invoice', label:'Invoice Generator', sub:'Billing with PDF export', color:'brick', icon:'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z'},
    {id:'clients', label:'Client Management', sub:'Track contacts & projects', color:'ochre', icon:'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2'},
    {id:'expenses', label:'Expense Tracker', sub:'Log project expenditure', color:'green', icon:'M2 6H22V19H2Z'},
  ];

  function colorVars(c){
    const map = {
      teal:   {bg:'var(--teal-100)', fg:'var(--teal-600)'},
      brick:  {bg:'var(--brick-100)', fg:'var(--brick-600)'},
      ochre:  {bg:'var(--ochre-100)', fg:'#8A6620'},
      green:  {bg:'var(--green-100)', fg:'var(--green-500)'},
    };
    return map[c] || map.teal;
  }

  function computeStats(){
    const clients = Store.get('clients', []);
    const expenses = Store.get('expenses', []);
    const invoices = Store.get('invoices', []);
    const projects = Store.get('progress_projects', []);

    const totalExpense = expenses.reduce((s,e)=> s + (Number(e.amount)||0), 0);
    const totalInvoiced = invoices.reduce((s,i)=> s + (Number(i.total)||0), 0);
    const activeProjects = projects.filter(p => p.status !== 'Completed').length;

    return {
      clientCount: clients.length,
      totalExpense,
      totalInvoiced,
      activeProjects,
      totalProjects: projects.length
    };
  }

  function render(){
    const root = document.getElementById('sectionsRoot');
    if(document.getElementById('section-dashboard')) { refresh(); return; }

    const section = Utils.el('div', {id:'section-dashboard', class:'section active'});

    section.innerHTML = `
      <div class="title-block">
        <div class="tb-cell tb-main">
          <div class="tb-label">Workspace</div>
          <div class="tb-value" data-brand-name>Greyscale Designs</div>
        </div>
        <div class="tb-cell">
          <div class="tb-label">Sheet</div>
          <div class="tb-value">00 / OVERVIEW</div>
        </div>
        <div class="tb-cell">
          <div class="tb-label">Date</div>
          <div class="tb-value">${Utils.niceDate(Utils.todayStr())}</div>
        </div>
      </div>

      <div class="section-head">
        <h2>Welcome back</h2>
        <p>Here's what's happening across your projects today.</p>
      </div>

      <div class="grid grid-4" id="dashStats" style="margin-bottom:24px;"></div>

      <div class="grid dashboard-chart-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Expense overview</div>
              <div class="card-sub">Last 6 logged entries by category</div>
            </div>
          </div>
          <canvas id="dashExpenseChart" height="160"></canvas>
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Project status</div>
              <div class="card-sub">Across all tracked projects</div>
            </div>
          </div>
          <canvas id="dashStatusChart" height="160"></canvas>
        </div>
      </div>

      <div class="card-title" style="margin-bottom:14px;">Quick access</div>
      <div class="grid grid-4" id="dashTiles"></div>
    `;

    root.appendChild(section);

    const tilesWrap = section.querySelector('#dashTiles');
    TILES.forEach(t=>{
      const cv = colorVars(t.color);
      const tile = Utils.el('div', {class:'tool-tile', onclick: ()=> navigateTo(t.id)});
      tile.innerHTML = `
        <div class="tile-icon" style="background:${cv.bg};color:${cv.fg};">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="${t.icon}"/></svg>
        </div>
        <h4>${t.label}</h4>
        <p>${t.sub}</p>
      `;
      tilesWrap.appendChild(tile);
    });

    refresh();
  }

  function statCard(label, value, color, iconPath){
    const cv = colorVars(color);
    return `
      <div class="stat-card">
        <div class="stat-icon" style="background:${cv.bg};color:${cv.fg};">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="${iconPath}"/></svg>
        </div>
        <div class="stat-value">${value}</div>
        <div class="stat-label">${label}</div>
      </div>
    `;
  }

  let expenseChart, statusChart;

  function refresh(){
    const s = computeStats();
    const statsRoot = document.getElementById('dashStats');
    if(statsRoot){
      statsRoot.innerHTML =
        statCard('Active projects', s.activeProjects, 'teal', 'M3 17L9 11L13 15L21 7 M21 7H15M21 7V13') +
        statCard('Total clients', s.clientCount, 'ochre', 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z') +
        statCard('Total invoiced', Utils.fmtMoney(s.totalInvoiced), 'green', 'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6') +
        statCard('Total expenses', Utils.fmtMoney(s.totalExpense), 'brick', 'M2 6H22V19H2Z');
    }

    // Expense by category chart
    const expenses = Store.get('expenses', []);
    const catTotals = {};
    expenses.forEach(e=>{
      catTotals[e.category] = (catTotals[e.category]||0) + (Number(e.amount)||0);
    });
    const expCanvas = document.getElementById('dashExpenseChart');
    if(expCanvas && typeof Chart !== 'undefined'){
      if(expenseChart) expenseChart.destroy();
      const labels = Object.keys(catTotals);
      expenseChart = new Chart(expCanvas, {
        type: 'bar',
        data: {
          labels: labels.length ? labels : ['No data yet'],
          datasets: [{
            data: labels.length ? Object.values(catTotals) : [0],
            backgroundColor: '#C75D3D',
            borderRadius: 6,
            maxBarThickness: 38
          }]
        },
        options: {
          plugins:{legend:{display:false}},
          scales:{ y:{beginAtZero:true, grid:{color:'rgba(150,150,150,.12)'}}, x:{grid:{display:false}} }
        }
      });
    } else if(expCanvas){
      expCanvas.replaceWith(Utils.el('p', {class:'text-secondary', style:'font-size:12px;'}, ['Chart library unavailable — showing data in stats above only.']));
    }

    // Project status chart
    const projects = Store.get('progress_projects', []);
    const statusCount = {'Planning':0,'In Progress':0,'On Hold':0,'Completed':0};
    projects.forEach(p=> statusCount[p.status] = (statusCount[p.status]||0)+1 );
    const statusCanvas = document.getElementById('dashStatusChart');
    if(statusCanvas && typeof Chart !== 'undefined'){
      if(statusChart) statusChart.destroy();
      const hasData = projects.length > 0;
      statusChart = new Chart(statusCanvas, {
        type: 'doughnut',
        data: {
          labels: hasData ? Object.keys(statusCount) : ['No projects yet'],
          datasets: [{
            data: hasData ? Object.values(statusCount) : [1],
            backgroundColor: hasData ? ['#9AA0AE','#2D6A6E','#C7943D','#4A7C59'] : ['#E3DDCF'],
            borderWidth: 0
          }]
        },
        options: {
          plugins:{legend:{position:'bottom', labels:{boxWidth:10, font:{size:11}}}},
          cutout:'62%'
        }
      });
    } else if(statusCanvas){
      statusCanvas.replaceWith(Utils.el('p', {class:'text-secondary', style:'font-size:12px;'}, ['Chart library unavailable — showing data in stats above only.']));
    }
  }

  return { init: render, onShow: refresh };
})();
