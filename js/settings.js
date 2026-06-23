/* =========================================================
   SETTINGS.JS — Branding, theme, and data management
   ========================================================= */
window.ToolModules = window.ToolModules || {};

window.ToolModules.settings = (function(){

  function render(){
    const root = document.getElementById('sectionsRoot');
    const section = Utils.el('div', {id:'section-settings', class:'section'});
    section.innerHTML = `
      <div class="title-block">
        <div class="tb-cell tb-main"><div class="tb-label">Tool</div><div class="tb-value">Settings</div></div>
        <div class="tb-cell"><div class="tb-label">Sheet</div><div class="tb-value">17 / SYSTEM</div></div>
        <div class="tb-cell"><div class="tb-label">Maker</div><div class="tb-value">XD Enterprises</div></div>
      </div>
      <div class="section-head">
        <h2>Settings</h2>
        <p>Configure branding, appearance, and manage your locally stored data.</p>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-header">
          <div>
            <div class="card-title">Workspace branding</div>
            <div class="card-sub">Choose which company name appears across the dashboard, documents, and exports.</div>
          </div>
        </div>
        <div class="grid grid-3" id="brandOptions"></div>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-header"><div class="card-title">Appearance</div></div>
        <div class="settings-row">
          <div class="settings-row-text">
            <h4>Dark mode</h4>
            <p>Switch between light (drafting paper) and dark theme.</p>
          </div>
          <label class="switch">
            <input type="checkbox" id="settingsThemeSwitch">
            <span class="switch-track"></span>
          </label>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-header"><div class="card-title">Data management</div></div>
        <div class="settings-row">
          <div class="settings-row-text">
            <h4>Auto-save</h4>
            <p>All entries are saved automatically to this browser's local storage as you work.</p>
          </div>
          <span class="badge badge-green"><span class="badge-dot"></span>Active</span>
        </div>
        <div class="settings-row">
          <div class="settings-row-text">
            <h4>Export all data</h4>
            <p>Download a full backup of clients, projects, invoices, quotes, and logs as JSON.</p>
          </div>
          <button class="btn btn-secondary btn-sm" id="exportAllBtn">Export Backup</button>
        </div>
        <div class="settings-row">
          <div class="settings-row-text">
            <h4>Reset all data</h4>
            <p>Permanently clear all locally stored data from this browser. This cannot be undone.</p>
          </div>
          <button class="btn btn-danger btn-sm" id="resetAllBtn">Reset Data</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">About this toolkit</div></div>
        <p style="font-size:13px;color:var(--text-secondary);line-height:1.6;">
          Architecture Toolkit is an advanced suite of calculators, document generators, and project management tools
          built for architecture and design practices. All data is stored locally in this browser using localStorage —
          it does not sync across devices and is not backed up to any server. For multi-device or multi-user access,
          a cloud-connected upgrade can be added on request.
        </p>
        <p style="font-size:11.5px;color:var(--text-secondary);margin-top:10px;font-family:var(--font-mono);">
          Advanced Tool Suite — Engineered and developed by <b style="color:var(--ochre-500);">XD Enterprises</b>
        </p>
      </div>
    `;
    root.appendChild(section);
    renderBrandOptions();

    const themeSwitch = section.querySelector('#settingsThemeSwitch');
    themeSwitch.checked = document.body.getAttribute('data-theme') === 'dark';
    themeSwitch.addEventListener('change', ()=>{
      const next = themeSwitch.checked ? 'dark' : 'light';
      document.body.setAttribute('data-theme', next);
      Store.set('theme', next);
      updateThemeIcon(next);
    });

    section.querySelector('#exportAllBtn').addEventListener('click', exportAllData);
    section.querySelector('#resetAllBtn').addEventListener('click', resetAllData);
  }

  function renderBrandOptions(){
    const wrap = document.getElementById('brandOptions');
    const current = Brand.currentKey();
    wrap.innerHTML = Object.entries(BRANDS).map(([key, b])=>`
      <label class="brand-option ${key===current?'selected':''}" data-key="${key}">
        <input type="radio" name="brandPick" value="${key}" ${key===current?'checked':''}>
        <div class="brand-option-text">
          <strong>${b.name}</strong>
          <span>${b.tag}</span>
        </div>
      </label>
    `).join('');
    wrap.querySelectorAll('.brand-option').forEach(label=>{
      label.addEventListener('click', ()=>{
        const key = label.dataset.key;
        Brand.set(key);
        wrap.querySelectorAll('.brand-option').forEach(l=>l.classList.remove('selected'));
        label.classList.add('selected');
        Toast.show(`Branding switched to ${BRANDS[key].name}`);
      });
    });
  }

  function exportAllData(){
    const keys = ['clients','expenses','invoices','quotes','boqs','site_reports','progress_projects','employees','attendance_log','brand_key','theme'];
    const backup = {};
    keys.forEach(k=> backup[k] = Store.get(k, null));
    backup._exportedOn = new Date().toISOString();
    backup._exportedBy = 'XD Enterprises Architecture Toolkit';

    const blob = new Blob([JSON.stringify(backup, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `architecture-toolkit-backup-${Utils.todayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    Toast.show('Backup downloaded');
  }

  function resetAllData(){
    if(!confirm('This will permanently delete all locally stored data (clients, projects, invoices, quotes, expenses, attendance, reports). This cannot be undone. Continue?')) return;
    const keysToKeep = []; // nothing preserved on full reset except theme/brand preference, optional
    const allKeys = Object.keys(localStorage).filter(k => k.startsWith(STORAGE_PREFIX));
    allKeys.forEach(k=>{
      const shortKey = k.replace(STORAGE_PREFIX, '');
      if(!keysToKeep.includes(shortKey)) localStorage.removeItem(k);
    });
    Toast.show('All data has been reset');
    setTimeout(()=> location.reload(), 900);
  }

  return { init: render };
})();
