/* =========================================================
   PROGRESS.JS — Project Progress Dashboard
   ========================================================= */
window.ToolModules = window.ToolModules || {};

window.ToolModules.progress = (function(){

  const STATUSES = ['Planning','In Progress','On Hold','Completed'];

  function render(){
    const root = document.getElementById('sectionsRoot');
    const section = Utils.el('div', {id:'section-progress', class:'section'});
    section.innerHTML = `
      <div class="title-block">
        <div class="tb-cell tb-main"><div class="tb-label">Tool</div><div class="tb-value">Project Progress</div></div>
        <div class="tb-cell"><div class="tb-label">Sheet</div><div class="tb-value">01 / PROGRESS</div></div>
        <div class="tb-cell"><div class="tb-label">Storage</div><div class="tb-value">Local (this device)</div></div>
      </div>
      <div class="section-head">
        <h2>Project Progress Dashboard</h2>
        <p>Track stage, completion percentage, and key dates for every active project.</p>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-header"><div class="card-title">Add / update project</div></div>
        <div class="row">
          <div class="field"><label>Project name</label><input type="text" id="prjName" placeholder="e.g. Residence at Kakkanad"></div>
          <div class="field"><label>Client</label><input type="text" id="prjClient" placeholder="Client name"></div>
        </div>
        <div class="row">
          <div class="field"><label>Status</label><select id="prjStatus">${STATUSES.map(s=>`<option>${s}</option>`).join('')}</select></div>
          <div class="field"><label>Completion %</label><input type="number" id="prjPct" min="0" max="100" value="0" step="5"></div>
          <div class="field"><label>Target completion date</label><input type="date" id="prjDate"></div>
        </div>
        <button class="btn btn-primary" id="prjAddBtn" style="margin-top:6px;">Add Project</button>
      </div>

      <div class="grid grid-2" id="prjCards"></div>
    `;
    root.appendChild(section);
    section.querySelector('#prjAddBtn').addEventListener('click', addProject);
    renderCards();
  }

  function addProject(){
    const name = document.getElementById('prjName').value.trim();
    if(!name){ Toast.show('Enter a project name', 'error'); return; }
    const project = {
      id: Store.uid(),
      name,
      client: document.getElementById('prjClient').value,
      status: document.getElementById('prjStatus').value,
      pct: parseInt(document.getElementById('prjPct').value) || 0,
      targetDate: document.getElementById('prjDate').value,
    };
    const projects = Store.get('progress_projects', []);
    projects.unshift(project);
    Store.set('progress_projects', projects);

    document.getElementById('prjName').value = '';
    document.getElementById('prjClient').value = '';
    document.getElementById('prjPct').value = '0';
    document.getElementById('prjDate').value = '';

    renderCards();
    Toast.show('Project added');
  }

  function updateProject(id, field, value){
    const projects = Store.get('progress_projects', []);
    const p = projects.find(x=>x.id===id);
    if(p){
      p[field] = field === 'pct' ? parseInt(value)||0 : value;
      Store.set('progress_projects', projects);
    }
  }

  function removeProject(id){
    let projects = Store.get('progress_projects', []);
    projects = projects.filter(p=>p.id!==id);
    Store.set('progress_projects', projects);
    renderCards();
  }

  function statusColor(status){
    const map = {'Planning':'#9AA0AE','In Progress':'#2D6A6E','On Hold':'#C7943D','Completed':'#4A7C59'};
    return map[status] || '#9AA0AE';
  }

  function renderCards(){
    const projects = Store.get('progress_projects', []);
    const wrap = document.getElementById('prjCards');
    if(!projects.length){
      wrap.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 17L9 11L13 15L21 7"/></svg><h4>No projects tracked yet</h4><p>Add a project above to start tracking progress.</p></div>`;
      return;
    }
    wrap.innerHTML = projects.map(p=>`
      <div class="card">
        <div class="flex-between" style="margin-bottom:10px;">
          <div>
            <strong style="font-size:14.5px;">${Utils.escape(p.name)}</strong>
            <div class="text-secondary" style="font-size:11.5px;">${Utils.escape(p.client||'No client linked')}</div>
          </div>
          <button class="btn btn-danger btn-sm" data-remove="${p.id}">✕</button>
        </div>
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
          <select data-field="status" data-id="${p.id}" style="flex:1;">
            ${STATUSES.map(s=>`<option ${s===p.status?'selected':''}>${s}</option>`).join('')}
          </select>
          <input type="date" data-field="targetDate" data-id="${p.id}" value="${p.targetDate||''}" style="flex:1;padding:9px 10px;border:1px solid var(--border);border-radius:6px;background:var(--bg);color:var(--text-primary);font-size:13px;">
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="flex:1;height:8px;background:var(--bg-sunken);border-radius:6px;overflow:hidden;">
            <div style="height:100%;width:${p.pct}%;background:${statusColor(p.status)};border-radius:6px;transition:width .3s;"></div>
          </div>
          <input type="number" data-field="pct" data-id="${p.id}" value="${p.pct}" min="0" max="100" step="5" style="width:60px;padding:6px 8px;border:1px solid var(--border);border-radius:6px;background:var(--bg);color:var(--text-primary);font-size:12.5px;">
          <span style="font-size:12px;color:var(--text-secondary);">%</span>
        </div>
      </div>
    `).join('');

    wrap.querySelectorAll('[data-field]').forEach(input=>{
      input.addEventListener('change', ()=>{
        updateProject(input.dataset.id, input.dataset.field, input.value);
        if(input.dataset.field === 'pct' || input.dataset.field === 'status') renderCards();
      });
    });
    wrap.querySelectorAll('[data-remove]').forEach(btn=>{
      btn.addEventListener('click', ()=> removeProject(btn.dataset.remove));
    });
  }

  return { init: render };
})();
