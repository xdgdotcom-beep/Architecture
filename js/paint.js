/* =========================================================
   PAINT.JS — Paint Calculator
   ========================================================= */
window.ToolModules = window.ToolModules || {};

window.ToolModules.paint = (function(){

  const PAINT_TYPES = {
    'Emulsion (interior)': {coverage: 120, coats: 2}, // sq.ft per litre per coat
    'Exterior weatherproof': {coverage: 100, coats: 2},
    'Primer': {coverage: 140, coats: 1},
    'Enamel (wood/metal)': {coverage: 90, coats: 2},
  };

  function render(){
    const root = document.getElementById('sectionsRoot');
    const section = Utils.el('div', {id:'section-paint', class:'section'});
    section.innerHTML = `
      <div class="title-block">
        <div class="tb-cell tb-main"><div class="tb-label">Tool</div><div class="tb-value">Paint Calculator</div></div>
        <div class="tb-cell"><div class="tb-label">Sheet</div><div class="tb-value">05 / CALC</div></div>
        <div class="tb-cell"><div class="tb-label">Unit</div><div class="tb-value">Litres</div></div>
      </div>
      <div class="section-head">
        <h2>Paint Calculator</h2>
        <p>Estimate paint quantity needed based on wall area, openings, and paint type.</p>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div class="card-header"><div class="card-title">Room / wall details</div></div>
          <div class="stack">
            <div class="row">
              <div class="field"><label>Wall length (perimeter)</label><div class="input-suffix-wrap"><input type="number" id="paintPerimeter" step="0.01" placeholder="e.g. 48"><span class="input-suffix">ft</span></div></div>
              <div class="field"><label>Wall height</label><div class="input-suffix-wrap"><input type="number" id="paintHeight" step="0.01" placeholder="e.g. 10"><span class="input-suffix">ft</span></div></div>
            </div>
            <div class="field">
              <label>Door/window area to subtract</label>
              <div class="input-suffix-wrap"><input type="number" id="paintOpenings" step="0.01" value="0" placeholder="e.g. 60"><span class="input-suffix">sq.ft</span></div>
            </div>
            <div class="field">
              <label>Paint type</label>
              <select id="paintType">
                ${Object.entries(PAINT_TYPES).map(([k,v])=>`<option value="${k}">${k}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>Number of coats (override)</label>
              <input type="number" id="paintCoats" min="1" step="1" placeholder="Leave blank to use default for type">
            </div>
            <button class="btn btn-primary btn-block" id="paintCalcBtn">Calculate Paint Required</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Results</div></div>
          <div id="paintResults">
            <div class="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M19 11H5a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h1v3h8v-3h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2Z"/><path d="M9 11V7a3 3 0 0 1 6 0"/></svg>
              <h4>No calculation yet</h4>
              <p>Enter wall dimensions and calculate.</p>
            </div>
          </div>
        </div>
      </div>
    `;
    root.appendChild(section);
    section.querySelector('#paintCalcBtn').addEventListener('click', calculate);
  }

  let lastExport = null;

  function calculate(){
    const perimeter = parseFloat(document.getElementById('paintPerimeter').value);
    const height = parseFloat(document.getElementById('paintHeight').value);
    const openings = parseFloat(document.getElementById('paintOpenings').value) || 0;
    const typeKey = document.getElementById('paintType').value;
    const coatsOverride = parseInt(document.getElementById('paintCoats').value);

    if(!perimeter || !height){
      Toast.show('Enter valid wall length and height', 'error');
      return;
    }

    const type = PAINT_TYPES[typeKey];
    const coats = coatsOverride > 0 ? coatsOverride : type.coats;
    const grossArea = perimeter * height;
    const netArea = Math.max(grossArea - openings, 0);
    const litresPerCoat = netArea / type.coverage;
    const totalLitres = litresPerCoat * coats;
    const buckets5L = Math.ceil(totalLitres / 5);
    const buckets1L = Math.ceil(totalLitres % 5);

    document.getElementById('paintResults').innerHTML = `
      <div class="result-panel">
        <div class="result-row"><span class="rl">Gross wall area</span><span class="rv">${Utils.fmtNum(grossArea)} sq.ft</span></div>
        <div class="result-row"><span class="rl">Net paintable area</span><span class="rv">${Utils.fmtNum(netArea)} sq.ft</span></div>
        <div class="result-row"><span class="rl">Coverage rate</span><span class="rv">${type.coverage} sq.ft/litre</span></div>
        <div class="result-row"><span class="rl">Number of coats</span><span class="rv">${coats}</span></div>
        <div class="result-row total"><span class="rl">Total paint required</span><span class="rv">${Utils.fmtNum(totalLitres)} litres</span></div>
        <div class="result-row"><span class="rl">Suggested purchase</span><span class="rv">${buckets5L} x 5L buckets (approx.)</span></div>
      </div>
      <div style="display:flex;gap:10px;margin-top:14px;">
        <button class="btn btn-secondary btn-sm" id="paintExportPdf">Export PDF</button>
        <button class="btn btn-secondary btn-sm" id="paintExportCsv">Export CSV</button>
      </div>
    `;

    lastExport = {
      meta: [{label:'Paint type', value:typeKey}, {label:'Coats', value:coats}],
      rows: [
        ['Gross wall area', Utils.fmtNum(grossArea) + ' sq.ft'],
        ['Net paintable area', Utils.fmtNum(netArea) + ' sq.ft'],
        ['Coverage rate', type.coverage + ' sq.ft/litre'],
        ['Total paint required', Utils.fmtNum(totalLitres) + ' litres'],
        ['Suggested purchase', buckets5L + ' x 5L buckets (approx.)'],
      ]
    };

    document.getElementById('paintExportPdf').addEventListener('click', ()=>{
      PDFExport.generate({
        docType: 'Paint Estimate',
        docNumber: Utils.docNumber('PAINT'),
        date: Utils.niceDate(Utils.todayStr()),
        meta: lastExport.meta,
        columns: ['Metric','Value'],
        rows: lastExport.rows,
        filename: 'paint-estimate.pdf'
      });
    });
    document.getElementById('paintExportCsv').addEventListener('click', ()=>{
      Utils.downloadCSV('paint-estimate.csv', [['Metric','Value'], ...lastExport.rows]);
    });

    Toast.show('Paint estimate ready');
  }

  return { init: render };
})();
