/* =========================================================
   ATTENDANCE.JS — Employee Attendance
   ========================================================= */
window.ToolModules = window.ToolModules || {};

window.ToolModules.attendance = (function(){

  function render(){
    const root = document.getElementById('sectionsRoot');
    const section = Utils.el('div', {id:'section-attendance', class:'section'});
    section.innerHTML = `
      <div class="title-block">
        <div class="tb-cell tb-main"><div class="tb-label">Tool</div><div class="tb-value">Employee Attendance</div></div>
        <div class="tb-cell"><div class="tb-label">Sheet</div><div class="tb-value">15 / MGMT</div></div>
        <div class="tb-cell"><div class="tb-label">Storage</div><div class="tb-value">Local (this device)</div></div>
      </div>
      <div class="section-head">
        <h2>Employee Attendance</h2>
        <p>Mark and review daily attendance per employee. Data is stored on this device/browser only — for multi-device team tracking, this would need a shared backend.</p>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-header"><div class="card-title">Add employee</div></div>
        <div class="row" style="align-items:flex-end;">
          <div class="field"><label>Employee name</label><input type="text" id="attName" placeholder="e.g. Suresh Nair"></div>
          <div class="field"><label>Role</label><input type="text" id="attRole" placeholder="e.g. Site Supervisor"></div>
          <button class="btn btn-primary" id="attAddBtn" style="flex:0;white-space:nowrap;">+ Add</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-header">
          <div class="card-title">Mark attendance</div>
          <input type="date" id="attDate">
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Employee</th><th>Role</th><th>Status</th></tr></thead>
            <tbody id="attMarkBody"></tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">Attendance summary (last 30 days)</div></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Employee</th><th>Present</th><th>Absent</th><th>Half day</th><th>Attendance %</th></tr></thead>
            <tbody id="attSummaryBody"></tbody>
          </table>
        </div>
      </div>
    `;
    root.appendChild(section);

    document.getElementById('attDate').value = Utils.todayStr();
    section.querySelector('#attAddBtn').addEventListener('click', addEmployee);
    section.querySelector('#attDate').addEventListener('change', renderMarkTable);

    renderMarkTable();
    renderSummary();
  }

  function addEmployee(){
    const name = document.getElementById('attName').value.trim();
    if(!name){ Toast.show('Enter employee name', 'error'); return; }
    const employees = Store.get('employees', []);
    employees.push({id: Store.uid(), name, role: document.getElementById('attRole').value});
    Store.set('employees', employees);
    document.getElementById('attName').value = '';
    document.getElementById('attRole').value = '';
    renderMarkTable();
    renderSummary();
    Toast.show('Employee added');
  }

  function getAttendanceMap(){
    return Store.get('attendance_log', {}); // {date: {empId: status}}
  }

  function setStatus(date, empId, status){
    const log = getAttendanceMap();
    log[date] = log[date] || {};
    log[date][empId] = status;
    Store.set('attendance_log', log);
    renderSummary();
  }

  function renderMarkTable(){
    const employees = Store.get('employees', []);
    const date = document.getElementById('attDate').value;
    const log = getAttendanceMap();
    const dayLog = log[date] || {};
    const body = document.getElementById('attMarkBody');

    if(!employees.length){
      body.innerHTML = `<tr><td colspan="3" class="text-secondary" style="text-align:center;padding:24px;">Add employees above to start marking attendance</td></tr>`;
      return;
    }

    body.innerHTML = employees.map(emp=>{
      const status = dayLog[emp.id] || 'Present';
      return `
        <tr>
          <td><strong>${Utils.escape(emp.name)}</strong></td>
          <td class="text-secondary">${Utils.escape(emp.role||'—')}</td>
          <td>
            <select data-emp="${emp.id}" style="width:140px;">
              <option ${status==='Present'?'selected':''}>Present</option>
              <option ${status==='Absent'?'selected':''}>Absent</option>
              <option ${status==='Half Day'?'selected':''}>Half Day</option>
            </select>
          </td>
        </tr>
      `;
    }).join('');

    body.querySelectorAll('select').forEach(sel=>{
      sel.addEventListener('change', ()=> setStatus(date, sel.dataset.emp, sel.value));
    });
  }

  function renderSummary(){
    const employees = Store.get('employees', []);
    const log = getAttendanceMap();
    const body = document.getElementById('attSummaryBody');

    if(!employees.length){
      body.innerHTML = `<tr><td colspan="5" class="text-secondary" style="text-align:center;padding:24px;">No employees yet</td></tr>`;
      return;
    }

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);

    body.innerHTML = employees.map(emp=>{
      let present=0, absent=0, half=0, total=0;
      Object.entries(log).forEach(([date, dayLog])=>{
        if(new Date(date) < cutoff) return;
        const status = dayLog[emp.id];
        if(!status) return;
        total++;
        if(status === 'Present') present++;
        else if(status === 'Absent') absent++;
        else if(status === 'Half Day') half++;
      });
      const pct = total ? (((present + half*0.5) / total) * 100).toFixed(0) : '—';
      return `
        <tr>
          <td><strong>${Utils.escape(emp.name)}</strong></td>
          <td class="mono">${present}</td>
          <td class="mono">${absent}</td>
          <td class="mono">${half}</td>
          <td class="mono">${pct === '—' ? '—' : pct + '%'}</td>
        </tr>
      `;
    }).join('');
  }

  return { init: render };
})();
