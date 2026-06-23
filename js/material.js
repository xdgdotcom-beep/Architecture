/* =========================================================
   MATERIAL.JS — Material Estimator (concrete + brickwork)
   ========================================================= */
window.ToolModules = window.ToolModules || {};

window.ToolModules.material = (function(){

  const MIX_RATIOS = {
    'M15 (1:2:4)': {c:1, s:2, a:4},
    'M20 (1:1.5:3)': {c:1, s:1.5, a:3},
    'M25 (1:1:2)': {c:1, s:1, a:2},
  };
  const CEMENT_BAG_VOL = 0.0347; // m3 per 50kg bag
  let lastExport = null; // {title, rows, meta, filename}

  function render(){
    const root = document.getElementById('sectionsRoot');
    const section = Utils.el('div', {id:'section-material', class:'section'});
    section.innerHTML = `
      <div class="title-block">
        <div class="tb-cell tb-main"><div class="tb-label">Tool</div><div class="tb-value">Material Estimator</div></div>
        <div class="tb-cell"><div class="tb-label">Sheet</div><div class="tb-value">03 / CALC</div></div>
        <div class="tb-cell"><div class="tb-label">Basis</div><div class="tb-value">Dry volume 1.54</div></div>
      </div>
      <div class="section-head">
        <h2>Material Estimator</h2>
        <p>Estimate cement, sand, aggregate and steel quantities for concrete work, and bricks/mortar for brickwork.</p>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div class="card-header"><div class="card-title">Concrete quantity</div></div>
          <div class="stack">
            <div class="row">
              <div class="field"><label>Length</label><div class="input-suffix-wrap"><input type="number" id="matLength" step="0.01" placeholder="e.g. 10"><span class="input-suffix">m</span></div></div>
              <div class="field"><label>Width</label><div class="input-suffix-wrap"><input type="number" id="matWidth" step="0.01" placeholder="e.g. 10"><span class="input-suffix">m</span></div></div>
              <div class="field"><label>Thickness</label><div class="input-suffix-wrap"><input type="number" id="matThickness" step="0.01" placeholder="e.g. 0.15"><span class="input-suffix">m</span></div></div>
            </div>
            <div class="field">
              <label>Concrete grade / mix ratio</label>
              <select id="matMix">${Object.keys(MIX_RATIOS).map(k=>`<option value="${k}">${k}</option>`).join('')}</select>
            </div>
            <div class="field">
              <label>Steel reinforcement (% of concrete volume)</label>
              <input type="number" id="matSteelPct" step="0.1" value="1" placeholder="e.g. 1 for slabs, 2 for beams">
              <div class="hint">Typical: 0.7–1% for slabs, 1–2% for beams/columns.</div>
            </div>
            <button class="btn btn-primary btn-block" id="matCalcBtn">Calculate Concrete Materials</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Brickwork quantity</div></div>
          <div class="stack">
            <div class="row">
              <div class="field"><label>Wall length</label><div class="input-suffix-wrap"><input type="number" id="brickLength" step="0.01" placeholder="e.g. 10"><span class="input-suffix">m</span></div></div>
              <div class="field"><label>Wall height</label><div class="input-suffix-wrap"><input type="number" id="brickHeight" step="0.01" placeholder="e.g. 3"><span class="input-suffix">m</span></div></div>
            </div>
            <div class="field"><label>Wall thickness</label>
              <select id="brickThickness">
                <option value="0.1">4.5 in (half brick, 0.10 m)</option>
                <option value="0.23" selected>9 in (full brick, 0.23 m)</option>
                <option value="0.34">13.5 in (1.5 brick, 0.34 m)</option>
              </select>
            </div>
            <div class="field"><label>Standard brick size</label>
              <select id="brickSize">
                <option value="0.19,0.09,0.09">190 x 90 x 90 mm</option>
                <option value="0.23,0.114,0.076">230 x 114 x 76 mm</option>
              </select>
            </div>
            <button class="btn btn-primary btn-block" id="brickCalcBtn">Calculate Brickwork Materials</button>
          </div>
        </div>
      </div>

      <div class="card" style="margin-top:18px;">
        <div class="card-header">
          <div class="card-title">Results</div>
          <div style="display:flex;gap:10px;" id="matExportBtns"></div>
        </div>
        <div id="matResults">
          <div class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/></svg>
            <h4>No calculation yet</h4>
            <p>Run a concrete or brickwork calculation above.</p>
          </div>
        </div>
      </div>
    `;
    root.appendChild(section);

    section.querySelector('#matCalcBtn').addEventListener('click', calcConcrete);
    section.querySelector('#brickCalcBtn').addEventListener('click', calcBrickwork);
  }

  function setExportButtons(){
    const wrap = document.getElementById('matExportBtns');
    wrap.innerHTML = `
      <button class="btn btn-secondary btn-sm" id="matExportPdf">Export PDF</button>
      <button class="btn btn-secondary btn-sm" id="matExportCsv">Export CSV</button>
    `;
    document.getElementById('matExportPdf').addEventListener('click', ()=>{
      if(!lastExport) return;
      PDFExport.generate({
        docType: lastExport.title,
        docNumber: Utils.docNumber('MAT'),
        date: Utils.niceDate(Utils.todayStr()),
        meta: lastExport.meta,
        columns: ['Material','Quantity'],
        rows: lastExport.rows,
        filename: lastExport.filename + '.pdf'
      });
    });
    document.getElementById('matExportCsv').addEventListener('click', ()=>{
      if(!lastExport) return;
      Utils.downloadCSV(lastExport.filename + '.csv', [['Material','Quantity'], ...lastExport.rows]);
    });
  }

  function renderResults(title, rows){
    const html = `
      <h4 style="font-family:var(--font-display);font-size:14px;margin-bottom:10px;">${title}</h4>
      <div class="result-panel">
        ${rows.map(r=>`<div class="result-row ${r.total?'total':''}"><span class="rl">${r.label}</span><span class="rv">${r.value}</span></div>`).join('')}
      </div>
    `;
    document.getElementById('matResults').innerHTML = html;
    setExportButtons();
  }

  function calcConcrete(){
    const L = parseFloat(document.getElementById('matLength').value);
    const W = parseFloat(document.getElementById('matWidth').value);
    const T = parseFloat(document.getElementById('matThickness').value);
    const mixKey = document.getElementById('matMix').value;
    const steelPct = parseFloat(document.getElementById('matSteelPct').value) || 0;

    if(!L || !W || !T){
      Toast.show('Enter valid length, width and thickness', 'error');
      return;
    }

    const wetVolume = L * W * T;
    const dryVolume = wetVolume * 1.54;
    const mix = MIX_RATIOS[mixKey];
    const totalParts = mix.c + mix.s + mix.a;

    const cementVol = (dryVolume * mix.c) / totalParts;
    const sandVol = (dryVolume * mix.s) / totalParts;
    const aggVol = (dryVolume * mix.a) / totalParts;
    const cementBags = cementVol / CEMENT_BAG_VOL;
    const steelVolume = wetVolume * (steelPct/100);
    const steelWeightKg = steelVolume * 7850;

    renderResults(`Concrete materials — ${mixKey}`, [
      {label:'Wet concrete volume', value:`${Utils.fmtNum(wetVolume)} m³`},
      {label:'Dry volume (x1.54)', value:`${Utils.fmtNum(dryVolume)} m³`},
      {label:'Cement required', value:`${Utils.fmtNum(cementBags,1)} bags (50kg)`},
      {label:'Sand required', value:`${Utils.fmtNum(sandVol)} m³`},
      {label:'Aggregate required', value:`${Utils.fmtNum(aggVol)} m³`},
      {label:'Steel reinforcement', value:`${Utils.fmtNum(steelWeightKg)} kg`, total:true},
    ]);

    lastExport = {
      title: 'Concrete Material Estimate',
      meta: [{label:'Mix ratio', value:mixKey}, {label:'Volume', value: Utils.fmtNum(wetVolume) + ' m³'}],
      rows: [
        ['Wet concrete volume', Utils.fmtNum(wetVolume) + ' m³'],
        ['Dry volume', Utils.fmtNum(dryVolume) + ' m³'],
        ['Cement', Utils.fmtNum(cementBags,1) + ' bags (50kg)'],
        ['Sand', Utils.fmtNum(sandVol) + ' m³'],
        ['Aggregate', Utils.fmtNum(aggVol) + ' m³'],
        ['Steel reinforcement', Utils.fmtNum(steelWeightKg) + ' kg'],
      ],
      filename: 'concrete-material-estimate'
    };

    Toast.show('Concrete material estimate ready');
  }

  function calcBrickwork(){
    const L = parseFloat(document.getElementById('brickLength').value);
    const H = parseFloat(document.getElementById('brickHeight').value);
    const T = parseFloat(document.getElementById('brickThickness').value);
    const [bl, bw, bh] = document.getElementById('brickSize').value.split(',').map(Number);

    if(!L || !H){
      Toast.show('Enter valid wall length and height', 'error');
      return;
    }

    const wallVolume = L * H * T;
    const mortarJoint = 0.01;
    const brickVolWithMortar = (bl+mortarJoint) * (bw+mortarJoint) * (bh+mortarJoint);
    const numBricks = Math.ceil(wallVolume / brickVolWithMortar);
    const brickVolumeActual = numBricks * (bl*bw*bh);
    const mortarVolume = Math.max(wallVolume - brickVolumeActual, 0);
    const dryMortarVolume = mortarVolume * 1.33;
    const cementVol = dryMortarVolume / 7;
    const sandVol = dryMortarVolume * 6 / 7;
    const cementBags = cementVol / CEMENT_BAG_VOL;

    renderResults('Brickwork materials', [
      {label:'Wall volume', value:`${Utils.fmtNum(wallVolume)} m³`},
      {label:'Number of bricks', value:`${Utils.fmtNum(numBricks,0)} units`},
      {label:'Mortar volume', value:`${Utils.fmtNum(mortarVolume)} m³`},
      {label:'Cement for mortar', value:`${Utils.fmtNum(cementBags,1)} bags (50kg)`},
      {label:'Sand for mortar', value:`${Utils.fmtNum(sandVol)} m³`, total:true},
    ]);

    lastExport = {
      title: 'Brickwork Material Estimate',
      meta: [{label:'Wall size', value:`${L}m x ${H}m, ${T}m thick`}],
      rows: [
        ['Wall volume', Utils.fmtNum(wallVolume) + ' m³'],
        ['Number of bricks', Utils.fmtNum(numBricks,0) + ' units'],
        ['Mortar volume', Utils.fmtNum(mortarVolume) + ' m³'],
        ['Cement (mortar)', Utils.fmtNum(cementBags,1) + ' bags'],
        ['Sand (mortar)', Utils.fmtNum(sandVol) + ' m³'],
      ],
      filename: 'brickwork-material-estimate'
    };

    Toast.show('Brickwork material estimate ready');
  }

  return { init: render };
})();
