/* =========================================================
   ROOFING.JS — Roofing Calculator
   ========================================================= */
window.ToolModules = window.ToolModules || {};

window.ToolModules.roofing = (function(){

  const ROOF_TYPES = {
    'Flat (RCC slab)': {pitchFactor: 1.0},
    'Sloped — low pitch (15°)': {pitchFactor: 1.035},
    'Sloped — medium pitch (30°)': {pitchFactor: 1.155},
    'Sloped — steep pitch (45°)': {pitchFactor: 1.414},
  };

  const MATERIAL_COVERAGE = {
    'GI / Metal sheets': 100, // sq.ft per sheet unit normalized later — using per sq.ft cost basis instead
    'Clay tiles': 1, // tiles per sq.ft handled separately
    'RCC (concrete)': null,
    'Asbestos / fiber sheets': null,
  };

  function render(){
    const root = document.getElementById('sectionsRoot');
    const section = Utils.el('div', {id:'section-roofing', class:'section'});
    section.innerHTML = `
      <div class="title-block">
        <div class="tb-cell tb-main"><div class="tb-label">Tool</div><div class="tb-value">Roofing Calculator</div></div>
        <div class="tb-cell"><div class="tb-label">Sheet</div><div class="tb-value">08 / CALC</div></div>
        <div class="tb-cell"><div class="tb-label">Basis</div><div class="tb-value">Plan area x pitch factor</div></div>
      </div>
      <div class="section-head">
        <h2>Roofing Calculator</h2>
        <p>Estimate actual roof surface area accounting for pitch/slope, and material quantity for common roofing types.</p>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div class="card-header"><div class="card-title">Roof details</div></div>
          <div class="stack">
            <div class="row">
              <div class="field"><label>Plan length</label><div class="input-suffix-wrap"><input type="number" id="roofLength" step="0.01" placeholder="e.g. 40"><span class="input-suffix">ft</span></div></div>
              <div class="field"><label>Plan width</label><div class="input-suffix-wrap"><input type="number" id="roofWidth" step="0.01" placeholder="e.g. 30"><span class="input-suffix">ft</span></div></div>
            </div>
            <div class="field">
              <label>Roof type / pitch</label>
              <select id="roofType">${Object.keys(ROOF_TYPES).map(k=>`<option value="${k}">${k}</option>`).join('')}</select>
            </div>
            <div class="field">
              <label>Roofing material</label>
              <select id="roofMaterial">
                <option value="GI / Metal sheets">GI / Metal sheets</option>
                <option value="Clay tiles">Clay tiles</option>
                <option value="RCC (concrete)">RCC (concrete) — slab only</option>
                <option value="Asbestos / fiber sheets">Asbestos / fiber sheets</option>
              </select>
            </div>
            <div class="field">
              <label>Overhang allowance (each side)</label>
              <div class="input-suffix-wrap"><input type="number" id="roofOverhang" step="0.1" value="1" placeholder="e.g. 1"><span class="input-suffix">ft</span></div>
            </div>
            <button class="btn btn-primary btn-block" id="roofCalcBtn">Calculate Roofing</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Results</div></div>
          <div id="roofResults">
            <div class="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 12L12 4L21 12"/><path d="M5 11V20H19V11"/></svg>
              <h4>No calculation yet</h4>
              <p>Enter plan dimensions and roof type.</p>
            </div>
          </div>
        </div>
      </div>
    `;
    root.appendChild(section);
    section.querySelector('#roofCalcBtn').addEventListener('click', calculate);
  }

  function calculate(){
    const L = parseFloat(document.getElementById('roofLength').value);
    const W = parseFloat(document.getElementById('roofWidth').value);
    const typeKey = document.getElementById('roofType').value;
    const material = document.getElementById('roofMaterial').value;
    const overhang = parseFloat(document.getElementById('roofOverhang').value) || 0;

    if(!L || !W){
      Toast.show('Enter valid plan length and width', 'error');
      return;
    }

    const effL = L + (2*overhang);
    const effW = W + (2*overhang);
    const planArea = effL * effW;
    const pitchFactor = ROOF_TYPES[typeKey].pitchFactor;
    const roofSurfaceArea = planArea * pitchFactor;

    let materialRows = [];
    if(material === 'GI / Metal sheets'){
      const sheetArea = 24; // approx sq.ft per standard corrugated sheet (8ft x 3ft typical)
      const sheetsNeeded = Math.ceil((roofSurfaceArea * 1.1) / sheetArea); // 10% overlap allowance
      materialRows = [
        ['Roof surface area', Utils.fmtNum(roofSurfaceArea) + ' sq.ft'],
        ['Sheets required (approx, incl. overlap)', sheetsNeeded + ' sheets'],
      ];
    } else if(material === 'Clay tiles'){
      const tilesPerSqft = 1.6; // typical clay roofing tile coverage
      const tilesNeeded = Math.ceil(roofSurfaceArea * tilesPerSqft * 1.05);
      materialRows = [
        ['Roof surface area', Utils.fmtNum(roofSurfaceArea) + ' sq.ft'],
        ['Clay tiles required (incl. 5% wastage)', tilesNeeded + ' tiles'],
      ];
    } else if(material === 'RCC (concrete)'){
      const slabThickness = 0.125; // 5 inches typical in meters
      const volM3 = (planArea * 0.092903) * slabThickness;
      materialRows = [
        ['Roof slab area', Utils.fmtNum(planArea) + ' sq.ft'],
        ['Concrete volume (5" slab)', Utils.fmtNum(volM3) + ' m³ — use Material Estimator for cement/sand/steel'],
      ];
    } else {
      const sheetArea = 21; // standard AC sheet approx
      const sheetsNeeded = Math.ceil((roofSurfaceArea * 1.1) / sheetArea);
      materialRows = [
        ['Roof surface area', Utils.fmtNum(roofSurfaceArea) + ' sq.ft'],
        ['Sheets required (approx, incl. overlap)', sheetsNeeded + ' sheets'],
      ];
    }

    document.getElementById('roofResults').innerHTML = `
      <div class="result-panel">
        <div class="result-row"><span class="rl">Plan area (incl. overhang)</span><span class="rv">${Utils.fmtNum(planArea)} sq.ft</span></div>
        <div class="result-row"><span class="rl">Pitch factor</span><span class="rv">x${pitchFactor}</span></div>
        ${materialRows.map((r,i)=>`<div class="result-row ${i===materialRows.length-1?'total':''}"><span class="rl">${r[0]}</span><span class="rv">${r[1]}</span></div>`).join('')}
      </div>
      <div style="display:flex;gap:10px;margin-top:14px;">
        <button class="btn btn-secondary btn-sm" id="roofExportPdf">Export PDF</button>
        <button class="btn btn-secondary btn-sm" id="roofExportCsv">Export CSV</button>
      </div>
    `;

    const exportRows = [
      ['Plan area', Utils.fmtNum(planArea) + ' sq.ft'],
      ['Pitch factor', 'x' + pitchFactor],
      ...materialRows
    ];
    document.getElementById('roofExportPdf').addEventListener('click', ()=>{
      PDFExport.generate({
        docType: 'Roofing Estimate',
        docNumber: Utils.docNumber('ROOF'),
        date: Utils.niceDate(Utils.todayStr()),
        meta: [{label:'Roof type', value:typeKey}, {label:'Material', value:material}],
        columns: ['Metric','Value'],
        rows: exportRows,
        filename: 'roofing-estimate.pdf'
      });
    });
    document.getElementById('roofExportCsv').addEventListener('click', ()=>{
      Utils.downloadCSV('roofing-estimate.csv', [['Metric','Value'], ...exportRows]);
    });

    Toast.show('Roofing estimate ready');
  }

  return { init: render };
})();
