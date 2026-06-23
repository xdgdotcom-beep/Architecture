/* =========================================================
   AREA.JS — Area Calculator (plot, built-up, carpet, FAR)
   ========================================================= */
window.ToolModules = window.ToolModules || {};

window.ToolModules.area = (function(){

  function render(){
    const root = document.getElementById('sectionsRoot');
    const section = Utils.el('div', {id:'section-area', class:'section'});
    section.innerHTML = `
      <div class="title-block">
        <div class="tb-cell tb-main"><div class="tb-label">Tool</div><div class="tb-value">Area Calculator</div></div>
        <div class="tb-cell"><div class="tb-label">Sheet</div><div class="tb-value">02 / CALC</div></div>
        <div class="tb-cell"><div class="tb-label">Units</div><div class="tb-value">ft · m · acre</div></div>
      </div>
      <div class="section-head">
        <h2>Area Calculator</h2>
        <p>Calculate plot area, built-up area, carpet area and FAR-based permissible built-up area.</p>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div class="card-header"><div class="card-title">Plot dimensions</div></div>
          <div class="stack">
            <div class="row">
              <div class="field">
                <label>Plot length</label>
                <div class="input-suffix-wrap"><input type="number" id="areaLength" placeholder="e.g. 40" min="0" step="0.01"><span class="input-suffix">ft</span></div>
              </div>
              <div class="field">
                <label>Plot width</label>
                <div class="input-suffix-wrap"><input type="number" id="areaWidth" placeholder="e.g. 30" min="0" step="0.01"><span class="input-suffix">ft</span></div>
              </div>
            </div>
            <div class="field">
              <label>Number of floors</label>
              <input type="number" id="areaFloors" placeholder="e.g. 2" min="1" step="1" value="1">
            </div>
            <div class="field">
              <label>FAR / FSI (Floor Area Ratio)</label>
              <input type="number" id="areaFAR" placeholder="e.g. 1.5" min="0" step="0.01">
              <div class="hint">Check your local development control rules — varies by city and zone.</div>
            </div>
            <div class="field">
              <label>Carpet area efficiency (%)</label>
              <input type="number" id="areaEfficiency" placeholder="e.g. 75" min="1" max="100" step="1" value="75">
              <div class="hint">Typical carpet-to-built-up efficiency is 65–80%.</div>
            </div>
            <button class="btn btn-primary btn-block" id="areaCalcBtn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
              Calculate
            </button>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Results</div></div>
          <div id="areaResults">
            <div class="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 9H20M9 4V20"/></svg>
              <h4>No calculation yet</h4>
              <p>Enter plot dimensions and click Calculate.</p>
            </div>
          </div>
        </div>
      </div>
    `;
    root.appendChild(section);

    section.querySelector('#areaCalcBtn').addEventListener('click', calculate);
    ['areaLength','areaWidth','areaFloors','areaFAR','areaEfficiency'].forEach(id=>{
      section.querySelector('#'+id).addEventListener('input', Utils.debounce(autoSave, 500));
    });

    restoreInputs();
  }

  function autoSave(){
    const data = {
      length: document.getElementById('areaLength').value,
      width: document.getElementById('areaWidth').value,
      floors: document.getElementById('areaFloors').value,
      far: document.getElementById('areaFAR').value,
      efficiency: document.getElementById('areaEfficiency').value,
    };
    Store.set('area_inputs', data);
  }

  function restoreInputs(){
    const data = Store.get('area_inputs', null);
    if(!data) return;
    if(data.length) document.getElementById('areaLength').value = data.length;
    if(data.width) document.getElementById('areaWidth').value = data.width;
    if(data.floors) document.getElementById('areaFloors').value = data.floors;
    if(data.far) document.getElementById('areaFAR').value = data.far;
    if(data.efficiency) document.getElementById('areaEfficiency').value = data.efficiency;
  }

  function calculate(){
    const length = parseFloat(document.getElementById('areaLength').value);
    const width = parseFloat(document.getElementById('areaWidth').value);
    const floors = parseFloat(document.getElementById('areaFloors').value) || 1;
    const far = parseFloat(document.getElementById('areaFAR').value);
    const efficiency = parseFloat(document.getElementById('areaEfficiency').value) || 75;

    if(!length || !width || length <= 0 || width <= 0){
      Toast.show('Enter valid plot length and width', 'error');
      return;
    }

    const plotAreaSqft = length * width;
    const plotAreaSqm = plotAreaSqft * 0.092903;
    const builtUpPerFloor = plotAreaSqft; // assume full footprint unless setback tool used separately
    const totalBuiltUp = builtUpPerFloor * floors;
    const carpetArea = totalBuiltUp * (efficiency / 100);
    const permissibleBuiltUp = far ? plotAreaSqft * far : null;

    const resultsHTML = `
      <div class="result-panel">
        <div class="result-row"><span class="rl">Plot area</span><span class="rv">${Utils.fmtNum(plotAreaSqft)} sq.ft</span></div>
        <div class="result-row"><span class="rl">Plot area (sq.m)</span><span class="rv">${Utils.fmtNum(plotAreaSqm)} sq.m</span></div>
        <div class="result-row"><span class="rl">Built-up area / floor</span><span class="rv">${Utils.fmtNum(builtUpPerFloor)} sq.ft</span></div>
        <div class="result-row"><span class="rl">Total built-up area (${floors} floor${floors>1?'s':''})</span><span class="rv">${Utils.fmtNum(totalBuiltUp)} sq.ft</span></div>
        <div class="result-row"><span class="rl">Estimated carpet area (${efficiency}% eff.)</span><span class="rv">${Utils.fmtNum(carpetArea)} sq.ft</span></div>
        ${permissibleBuiltUp !== null ? `<div class="result-row total"><span class="rl">Max permissible built-up (FAR ${far})</span><span class="rv">${Utils.fmtNum(permissibleBuiltUp)} sq.ft</span></div>` : ''}
      </div>
      <div style="display:flex;gap:10px;margin-top:14px;">
        <button class="btn btn-secondary btn-sm" id="areaExportPdf">Export PDF</button>
        <button class="btn btn-secondary btn-sm" id="areaExportCsv">Export CSV</button>
      </div>
    `;
    document.getElementById('areaResults').innerHTML = resultsHTML;

    document.getElementById('areaExportPdf').addEventListener('click', ()=>{
      PDFExport.generate({
        docType: 'Area Calculation',
        docNumber: Utils.docNumber('AREA'),
        date: Utils.niceDate(Utils.todayStr()),
        meta: [
          {label:'Plot size', value:`${length} ft x ${width} ft`},
          {label:'Floors', value: floors},
        ],
        columns: ['Metric', 'Value'],
        rows: [
          ['Plot area', Utils.fmtNum(plotAreaSqft) + ' sq.ft'],
          ['Plot area (sq.m)', Utils.fmtNum(plotAreaSqm) + ' sq.m'],
          ['Built-up area / floor', Utils.fmtNum(builtUpPerFloor) + ' sq.ft'],
          ['Total built-up area', Utils.fmtNum(totalBuiltUp) + ' sq.ft'],
          ['Estimated carpet area', Utils.fmtNum(carpetArea) + ' sq.ft'],
          ...(permissibleBuiltUp !== null ? [['Max permissible built-up (FAR)', Utils.fmtNum(permissibleBuiltUp) + ' sq.ft']] : [])
        ],
        filename: 'area-calculation.pdf'
      });
    });
    document.getElementById('areaExportCsv').addEventListener('click', ()=>{
      Utils.downloadCSV('area-calculation.csv', [
        ['Metric','Value'],
        ['Plot area (sq.ft)', plotAreaSqft.toFixed(2)],
        ['Plot area (sq.m)', plotAreaSqm.toFixed(2)],
        ['Built-up area per floor (sq.ft)', builtUpPerFloor.toFixed(2)],
        ['Total built-up area (sq.ft)', totalBuiltUp.toFixed(2)],
        ['Estimated carpet area (sq.ft)', carpetArea.toFixed(2)],
        ...(permissibleBuiltUp !== null ? [['Max permissible built-up - FAR (sq.ft)', permissibleBuiltUp.toFixed(2)]] : [])
      ]);
    });

    autoSave();
    Toast.show('Area calculated');
  }

  return { init: render };
})();
