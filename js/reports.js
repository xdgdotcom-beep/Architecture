/* =========================================================
   REPORTS.JS — Site Visit Reports
   ========================================================= */
window.ToolModules = window.ToolModules || {};

window.ToolModules.reports = (function(){

  function render(){
    const root = document.getElementById('sectionsRoot');
    const section = Utils.el('div', {id:'section-reports', class:'section'});
    section.innerHTML = `
      <div class="title-block">
        <div class="tb-cell tb-main"><div class="tb-label">Tool</div><div class="tb-value">Site Visit Reports</div></div>
        <div class="tb-cell"><div class="tb-label">Sheet</div><div class="tb-value">13 / DOCS</div></div>
        <div class="tb-cell"><div class="tb-label">Brand</div><div class="tb-value" data-brand-name>Greyscale Designs</div></div>
      </div>
      <div class="section-head">
        <h2>Site Visit Reports</h2>
        <p>Log site visit observations, work progress, and issues found — export each report as a clean PDF.</p>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div class="card-header"><div class="card-title">New report</div></div>
          <div class="stack">
            <div class="row">
              <div class="field"><label>Project name</label><input type="text" id="repProject" placeholder="e.g. Residence at Kakkanad"></div>
              <div class="field"><label>Visit date</label><input type="date" id="repDate"></div>
            </div>
            <div class="row">
              <div class="field"><label>Visited by</label><input type="text" id="repVisitor" placeholder="e.g. Site Engineer name"></div>
              <div class="field"><label>Weather / site condition</label><input type="text" id="repWeather" placeholder="e.g. Clear, dry"></div>
            </div>
            <div class="field"><label>Work observed / progress</label><textarea id="repProgress" rows="3" placeholder="Describe work completed since last visit"></textarea></div>
            <div class="field"><label>Issues / observations</label><textarea id="repIssues" rows="3" placeholder="Any defects, delays, or safety concerns noted"></textarea></div>
            <div class="field"><label>Action items / follow-up</label><textarea id="repActions" rows="2" placeholder="What needs to happen before next visit"></textarea></div>
            <button class="btn btn-primary btn-block" id="repSaveBtn">Save Report</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Saved reports</div></div>
          <div id="repList" class="stack"></div>
        </div>
      </div>
    `;
    root.appendChild(section);
    document.getElementById('repDate').value = Utils.todayStr();
    section.querySelector('#repSaveBtn').addEventListener('click', saveReport);
    renderList();
  }

  function saveReport(){
    const project = document.getElementById('repProject').value;
    if(!project.trim()){ Toast.show('Enter a project name', 'error'); return; }

    const report = {
      id: Store.uid(),
      project,
      date: document.getElementById('repDate').value || Utils.todayStr(),
      visitor: document.getElementById('repVisitor').value,
      weather: document.getElementById('repWeather').value,
      progress: document.getElementById('repProgress').value,
      issues: document.getElementById('repIssues').value,
      actions: document.getElementById('repActions').value,
      ref: Utils.docNumber('SVR'),
    };
    const reports = Store.get('site_reports', []);
    reports.unshift(report);
    Store.set('site_reports', reports);
    renderList();
    Toast.show('Site visit report saved');

    ['repProject','repVisitor','repWeather','repProgress','repIssues','repActions'].forEach(id=>{
      document.getElementById(id).value = '';
    });
    document.getElementById('repDate').value = Utils.todayStr();
  }

  function renderList(){
    const reports = Store.get('site_reports', []);
    const list = document.getElementById('repList');
    if(!reports.length){
      list.innerHTML = `<div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg><h4>No reports yet</h4><p>Save your first site visit report.</p></div>`;
      return;
    }
    list.innerHTML = reports.map(r=>`
      <div class="card" style="padding:14px;">
        <div class="flex-between" style="margin-bottom:8px;">
          <div>
            <strong style="font-size:13.5px;">${Utils.escape(r.project)}</strong>
            <div class="text-secondary mono" style="font-size:11px;">${r.ref} · ${Utils.niceDate(r.date)}</div>
          </div>
          <button class="btn btn-ghost btn-sm" data-pdf="${r.id}">PDF</button>
        </div>
        ${r.progress ? `<p style="font-size:12.5px;margin-bottom:4px;"><b>Progress:</b> ${Utils.escape(r.progress).slice(0,140)}${r.progress.length>140?'…':''}</p>` : ''}
        ${r.issues ? `<p style="font-size:12.5px;color:var(--brick-600);"><b>Issues:</b> ${Utils.escape(r.issues).slice(0,140)}${r.issues.length>140?'…':''}</p>` : ''}
      </div>
    `).join('');
    list.querySelectorAll('[data-pdf]').forEach(btn=>{
      btn.addEventListener('click', ()=>{
        const r = reports.find(x=>x.id === btn.dataset.pdf);
        if(r) generatePdf(r);
      });
    });
  }

  function generatePdf(r){
    PDFExport.generate({
      docType: 'Site Visit Report',
      docNumber: r.ref,
      date: Utils.niceDate(r.date),
      meta: [
        {label:'Project', value: r.project},
        {label:'Visited by', value: r.visitor || '—'},
        {label:'Condition', value: r.weather || '—'},
      ],
      columns: ['Section','Details'],
      rows: [
        ['Work observed / progress', r.progress || '—'],
        ['Issues / observations', r.issues || '—'],
        ['Action items / follow-up', r.actions || '—'],
      ],
      filename: `site-report-${r.ref}.pdf`
    });
  }

  return { init: render };
})();
