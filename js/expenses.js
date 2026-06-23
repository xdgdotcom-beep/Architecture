/* =========================================================
   EXPENSES.JS — Expense Tracker
   ========================================================= */
window.ToolModules = window.ToolModules || {};

window.ToolModules.expenses = (function(){

  const CATEGORIES = ['Materials','Labour','Transport','Equipment Rental','Permits & Fees','Site Office','Other'];

  function render(){
    const root = document.getElementById('sectionsRoot');
    const section = Utils.el('div', {id:'section-expenses', class:'section'});
    section.innerHTML = `
      <div class="title-block">
        <div class="tb-cell tb-main"><div class="tb-label">Tool</div><div class="tb-value">Expense Tracker</div></div>
        <div class="tb-cell"><div class="tb-label">Sheet</div><div class="tb-value">16 / MGMT</div></div>
        <div class="tb-cell"><div class="tb-label">Storage</div><div class="tb-value">Local (this device)</div></div>
      </div>
      <div class="section-head">
        <h2>Expense Tracker</h2>
        <p>Log project-related expenditure by category and project, and export for accounting.</p>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-header"><div class="card-title">Log an expense</div></div>
        <div class="row">
          <div class="field"><label>Date</label><input type="date" id="expDate"></div>
          <div class="field"><label>Project</label><input type="text" id="expProject" placeholder="e.g. Residence at Kakkanad"></div>
          <div class="field"><label>Category</label><select id="expCategory">${CATEGORIES.map(c=>`<option>${c}</option>`).join('')}</select></div>
        </div>
        <div class="row">
          <div class="field"><label>Description</label><input type="text" id="expDesc" placeholder="e.g. Cement 50 bags"></div>
          <div class="field"><label>Amount</label><div class="input-suffix-wrap"><input type="number" id="expAmount" step="0.01" placeholder="0.00"><span class="input-suffix">₹</span></div></div>
        </div>
        <button class="btn btn-primary" id="expAddBtn" style="margin-top:6px;">Add Expense</button>
      </div>

      <div class="grid grid-4" id="expStatCards" style="margin-bottom:18px;"></div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">All expenses</div>
          <div style="display:flex;gap:10px;">
            <select id="expFilterCategory" style="padding:8px 12px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text-primary);font-size:12.5px;">
              <option value="">All categories</option>
              ${CATEGORIES.map(c=>`<option>${c}</option>`).join('')}
            </select>
            <button class="btn btn-secondary btn-sm" id="expExportCsv">Export Excel</button>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Project</th><th>Category</th><th>Description</th><th>Amount</th><th></th></tr></thead>
            <tbody id="expBody"></tbody>
          </table>
        </div>
      </div>
    `;
    root.appendChild(section);

    document.getElementById('expDate').value = Utils.todayStr();
    section.querySelector('#expAddBtn').addEventListener('click', addExpense);
    section.querySelector('#expFilterCategory').addEventListener('change', ()=>renderList());
    section.querySelector('#expExportCsv').addEventListener('click', exportCsv);

    renderList();
    renderStats();
  }

  function addExpense(){
    const project = document.getElementById('expProject').value.trim();
    const amount = parseFloat(document.getElementById('expAmount').value);
    const desc = document.getElementById('expDesc').value.trim();
    if(!amount || amount <= 0){ Toast.show('Enter a valid amount', 'error'); return; }

    const expense = {
      id: Store.uid(),
      date: document.getElementById('expDate').value || Utils.todayStr(),
      project: project || '—',
      category: document.getElementById('expCategory').value,
      desc: desc || '—',
      amount,
    };
    const expenses = Store.get('expenses', []);
    expenses.unshift(expense);
    Store.set('expenses', expenses);

    document.getElementById('expProject').value = '';
    document.getElementById('expDesc').value = '';
    document.getElementById('expAmount').value = '';

    renderList();
    renderStats();
    Toast.show('Expense logged');
  }

  function removeExpense(id){
    let expenses = Store.get('expenses', []);
    expenses = expenses.filter(e=>e.id !== id);
    Store.set('expenses', expenses);
    renderList();
    renderStats();
  }

  function renderStats(){
    const expenses = Store.get('expenses', []);
    const total = expenses.reduce((s,e)=>s+e.amount,0);
    const thisMonth = expenses.filter(e=>{
      const d = new Date(e.date);
      const now = new Date();
      return d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear();
    }).reduce((s,e)=>s+e.amount,0);
    const byCategory = {};
    expenses.forEach(e=> byCategory[e.category] = (byCategory[e.category]||0)+e.amount);
    const topCat = Object.entries(byCategory).sort((a,b)=>b[1]-a[1])[0];

    document.getElementById('expStatCards').innerHTML = `
      <div class="stat-card"><div class="stat-icon" style="background:var(--brick-100);color:var(--brick-600);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="13" rx="2"/><circle cx="12" cy="12.5" r="3"/></svg></div><div class="stat-value">${Utils.fmtMoney(total)}</div><div class="stat-label">Total logged</div></div>
      <div class="stat-card"><div class="stat-icon" style="background:var(--teal-100);color:var(--teal-600);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg></div><div class="stat-value">${Utils.fmtMoney(thisMonth)}</div><div class="stat-label">This month</div></div>
      <div class="stat-card"><div class="stat-icon" style="background:var(--ochre-100);color:#8A6620;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/></svg></div><div class="stat-value">${topCat ? topCat[0] : '—'}</div><div class="stat-label">Top category</div></div>
      <div class="stat-card"><div class="stat-icon" style="background:var(--green-100);color:var(--green-500);"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/></svg></div><div class="stat-value">${expenses.length}</div><div class="stat-label">Entries logged</div></div>
    `;
  }

  function renderList(){
    const filterCat = document.getElementById('expFilterCategory')?.value || '';
    let expenses = Store.get('expenses', []);
    if(filterCat) expenses = expenses.filter(e=>e.category === filterCat);
    const body = document.getElementById('expBody');
    if(!expenses.length){
      body.innerHTML = `<tr><td colspan="6" class="text-secondary" style="text-align:center;padding:24px;">No expenses logged yet</td></tr>`;
      return;
    }
    body.innerHTML = expenses.map(e=>`
      <tr>
        <td class="mono">${Utils.niceDate(e.date)}</td>
        <td>${Utils.escape(e.project)}</td>
        <td><span class="badge badge-teal">${e.category}</span></td>
        <td>${Utils.escape(e.desc)}</td>
        <td class="mono">${Utils.fmtMoney(e.amount)}</td>
        <td><button class="btn btn-danger btn-sm" data-remove="${e.id}">✕</button></td>
      </tr>
    `).join('');
    body.querySelectorAll('[data-remove]').forEach(btn=>{
      btn.addEventListener('click', ()=> removeExpense(btn.dataset.remove));
    });
  }

  function exportCsv(){
    const expenses = Store.get('expenses', []);
    if(!expenses.length){ Toast.show('No expenses to export', 'error'); return; }
    const rows = [['Date','Project','Category','Description','Amount']];
    expenses.forEach(e=> rows.push([e.date, e.project, e.category, e.desc, e.amount]));
    Utils.downloadCSV('expenses.csv', rows);
  }

  return { init: render };
})();
