/* =========================================================
   CLIENTS.JS — Client Management
   ========================================================= */
window.ToolModules = window.ToolModules || {};

window.ToolModules.clients = (function(){

  function render(){
    const root = document.getElementById('sectionsRoot');
    const section = Utils.el('div', {id:'section-clients', class:'section'});
    section.innerHTML = `
      <div class="title-block">
        <div class="tb-cell tb-main"><div class="tb-label">Tool</div><div class="tb-value">Client Management</div></div>
        <div class="tb-cell"><div class="tb-label">Sheet</div><div class="tb-value">14 / MGMT</div></div>
        <div class="tb-cell"><div class="tb-label">Storage</div><div class="tb-value">Local (this device)</div></div>
      </div>
      <div class="section-head">
        <h2>Client Management</h2>
        <p>Track client contacts and link them to projects. Data is stored on this device/browser only.</p>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-header"><div class="card-title">Add client</div></div>
        <div class="row">
          <div class="field"><label>Name</label><input type="text" id="cliName" placeholder="Client name"></div>
          <div class="field"><label>Phone</label><input type="text" id="cliPhone" placeholder="Phone number"></div>
          <div class="field"><label>Email</label><input type="text" id="cliEmail" placeholder="Email address"></div>
        </div>
        <div class="row">
          <div class="field"><label>Project / interest</label><input type="text" id="cliProject" placeholder="e.g. 3BHK residence, Kakkanad"></div>
          <div class="field"><label>Status</label>
            <select id="cliStatus"><option>Lead</option><option>Active</option><option>Completed</option><option>Inactive</option></select>
          </div>
        </div>
        <div class="field"><label>Notes</label><textarea id="cliNotes" rows="2" placeholder="Any additional context"></textarea></div>
        <button class="btn btn-primary" id="cliAddBtn" style="margin-top:10px;">Add Client</button>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">All clients</div>
          <input type="text" id="cliSearch" placeholder="Search clients..." style="padding:8px 12px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text-primary);font-size:13px;width:220px;">
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Contact</th><th>Project</th><th>Status</th><th></th></tr></thead>
            <tbody id="cliBody"></tbody>
          </table>
        </div>
      </div>
    `;
    root.appendChild(section);
    section.querySelector('#cliAddBtn').addEventListener('click', addClient);
    section.querySelector('#cliSearch').addEventListener('input', Utils.debounce(()=>renderList(document.getElementById('cliSearch').value), 200));
    renderList();
  }

  function statusBadge(status){
    const map = {'Lead':'badge-ochre','Active':'badge-teal','Completed':'badge-green','Inactive':'badge-red'};
    return `<span class="badge ${map[status]||'badge-teal'}"><span class="badge-dot"></span>${status}</span>`;
  }

  function addClient(){
    const name = document.getElementById('cliName').value.trim();
    if(!name){ Toast.show('Enter a client name', 'error'); return; }
    const client = {
      id: Store.uid(),
      name,
      phone: document.getElementById('cliPhone').value,
      email: document.getElementById('cliEmail').value,
      project: document.getElementById('cliProject').value,
      status: document.getElementById('cliStatus').value,
      notes: document.getElementById('cliNotes').value,
      addedOn: Utils.todayStr(),
    };
    const clients = Store.get('clients', []);
    clients.unshift(client);
    Store.set('clients', clients);
    ['cliName','cliPhone','cliEmail','cliProject','cliNotes'].forEach(id=> document.getElementById(id).value = '');
    renderList();
    Toast.show('Client added');
  }

  function removeClient(id){
    let clients = Store.get('clients', []);
    clients = clients.filter(c=>c.id !== id);
    Store.set('clients', clients);
    renderList(document.getElementById('cliSearch').value);
    Toast.show('Client removed');
  }

  function renderList(filter=''){
    const clients = Store.get('clients', []);
    const f = filter.toLowerCase();
    const filtered = f ? clients.filter(c=> (c.name+c.project+c.phone+c.email).toLowerCase().includes(f)) : clients;
    const body = document.getElementById('cliBody');
    if(!filtered.length){
      body.innerHTML = `<tr><td colspan="5" class="text-secondary" style="text-align:center;padding:24px;">${clients.length?'No matching clients':'No clients added yet'}</td></tr>`;
      return;
    }
    body.innerHTML = filtered.map(c=>`
      <tr>
        <td><strong>${Utils.escape(c.name)}</strong></td>
        <td>
          <div style="font-size:12.5px;">${Utils.escape(c.phone||'—')}</div>
          <div class="text-secondary" style="font-size:11.5px;">${Utils.escape(c.email||'')}</div>
        </td>
        <td>${Utils.escape(c.project||'—')}</td>
        <td>${statusBadge(c.status)}</td>
        <td><button class="btn btn-danger btn-sm" data-remove="${c.id}">Remove</button></td>
      </tr>
    `).join('');
    body.querySelectorAll('[data-remove]').forEach(btn=>{
      btn.addEventListener('click', ()=> removeClient(btn.dataset.remove));
    });
  }

  return { init: render };
})();
