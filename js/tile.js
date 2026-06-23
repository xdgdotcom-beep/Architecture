/* =========================================================
   TILE.JS — Tile Calculator
   ========================================================= */
window.ToolModules = window.ToolModules || {};

window.ToolModules.tile = (function(){

  const TILE_SIZES = {
    '300 x 300 mm': {w:300, h:300},
    '600 x 600 mm': {w:600, h:600},
    '600 x 1200 mm': {w:600, h:1200},
    '800 x 800 mm': {w:800, h:800},
    'Custom': null,
  };

  function render(){
    const root = document.getElementById('sectionsRoot');
    const section = Utils.el('div', {id:'section-tile', class:'section'});
    section.innerHTML = `
      <div class="title-block">
        <div class="tb-cell tb-main"><div class="tb-label">Tool</div><div class="tb-value">Tile Calculator</div></div>
        <div class="tb-cell"><div class="tb-label">Sheet</div><div class="tb-value">06 / CALC</div></div>
        <div class="tb-cell"><div class="tb-label">Wastage</div><div class="tb-value">Configurable</div></div>
      </div>
      <div class="section-head">
        <h2>Tile Calculator</h2>
        <p>Calculate the number of tiles, boxes, and grout estimate needed for a floor or wall area.</p>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div class="card-header"><div class="card-title">Area & tile details</div></div>
          <div class="stack">
            <div class="row">
              <div class="field"><label>Room length</label><div class="input-suffix-wrap"><input type="number" id="tileLength" step="0.01" placeholder="e.g. 15"><span class="input-suffix">ft</span></div></div>
              <div class="field"><label>Room width</label><div class="input-suffix-wrap"><input type="number" id="tileWidth" step="0.01" placeholder="e.g. 12"><span class="input-suffix">ft</span></div></div>
            </div>
            <div class="field">
              <label>Tile size</label>
              <select id="tileSize">${Object.keys(TILE_SIZES).map(k=>`<option value="${k}">${k}</option>`).join('')}</select>
            </div>
            <div class="row" id="tileCustomRow" style="display:none;">
              <div class="field"><label>Custom width</label><div class="input-suffix-wrap"><input type="number" id="tileCustomW" step="1" placeholder="mm"><span class="input-suffix">mm</span></div></div>
              <div class="field"><label>Custom height</label><div class="input-suffix-wrap"><input type="number" id="tileCustomH" step="1" placeholder="mm"><span class="input-suffix">mm</span></div></div>
            </div>
            <div class="field">
              <label>Tiles per box</label>
              <input type="number" id="tilePerBox" step="1" value="4" placeholder="e.g. 4">
            </div>
            <div class="field">
              <label>Wastage allowance (%)</label>
              <input type="number" id="tileWastage" step="1" value="10" placeholder="e.g. 10">
              <div class="hint">10% is standard; increase for diagonal/pattern layouts.</div>
            </div>
            <button class="btn btn-primary btn-block" id="tileCalcBtn">Calculate Tiles Required</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Results</div></div>
          <div id="tileResults">
            <div class="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/></svg>
              <h4>No calculation yet</h4>
              <p>Enter room dimensions and tile size.</p>
            </div>
          </div>
        </div>
      </div>
    `;
    root.appendChild(section);

    section.querySelector('#tileSize').addEventListener('change', (e)=>{
      section.querySelector('#tileCustomRow').style.display = e.target.value === 'Custom' ? 'flex' : 'none';
    });
    section.querySelector('#tileCalcBtn').addEventListener('click', calculate);
  }

  function calculate(){
    const L = parseFloat(document.getElementById('tileLength').value);
    const W = parseFloat(document.getElementById('tileWidth').value);
    const sizeKey = document.getElementById('tileSize').value;
    const perBox = parseFloat(document.getElementById('tilePerBox').value) || 1;
    const wastagePct = parseFloat(document.getElementById('tileWastage').value) || 0;

    if(!L || !W){
      Toast.show('Enter valid room length and width', 'error');
      return;
    }

    let tileW, tileH;
    if(sizeKey === 'Custom'){
      tileW = parseFloat(document.getElementById('tileCustomW').value);
      tileH = parseFloat(document.getElementById('tileCustomH').value);
      if(!tileW || !tileH){ Toast.show('Enter custom tile dimensions', 'error'); return; }
    } else {
      tileW = TILE_SIZES[sizeKey].w;
      tileH = TILE_SIZES[sizeKey].h;
    }

    const roomAreaSqft = L * W;
    const roomAreaSqm = roomAreaSqft * 0.092903;
    const tileAreaSqm = (tileW/1000) * (tileH/1000);
    const baseTiles = roomAreaSqm / tileAreaSqm;
    const totalTiles = Math.ceil(baseTiles * (1 + wastagePct/100));
    const totalBoxes = Math.ceil(totalTiles / perBox);
    const totalAreaCovered = totalTiles * tileAreaSqm;

    document.getElementById('tileResults').innerHTML = `
      <div class="result-panel">
        <div class="result-row"><span class="rl">Room area</span><span class="rv">${Utils.fmtNum(roomAreaSqft)} sq.ft (${Utils.fmtNum(roomAreaSqm)} sq.m)</span></div>
        <div class="result-row"><span class="rl">Tile size</span><span class="rv">${tileW} x ${tileH} mm</span></div>
        <div class="result-row"><span class="rl">Tiles needed (with ${wastagePct}% wastage)</span><span class="rv">${totalTiles} pcs</span></div>
        <div class="result-row total"><span class="rl">Boxes to purchase</span><span class="rv">${totalBoxes} boxes</span></div>
        <div class="result-row"><span class="rl">Area covered (incl. wastage)</span><span class="rv">${Utils.fmtNum(totalAreaCovered)} sq.m</span></div>
      </div>
      <div style="display:flex;gap:10px;margin-top:14px;">
        <button class="btn btn-secondary btn-sm" id="tileExportPdf">Export PDF</button>
        <button class="btn btn-secondary btn-sm" id="tileExportCsv">Export CSV</button>
      </div>
    `;

    const rows = [
      ['Room area', Utils.fmtNum(roomAreaSqft) + ' sq.ft'],
      ['Tile size', `${tileW} x ${tileH} mm`],
      ['Tiles needed', totalTiles + ' pcs'],
      ['Boxes to purchase', totalBoxes + ' boxes'],
      ['Area covered', Utils.fmtNum(totalAreaCovered) + ' sq.m'],
    ];
    document.getElementById('tileExportPdf').addEventListener('click', ()=>{
      PDFExport.generate({
        docType: 'Tile Estimate',
        docNumber: Utils.docNumber('TILE'),
        date: Utils.niceDate(Utils.todayStr()),
        meta: [{label:'Room size', value:`${L}ft x ${W}ft`}],
        columns: ['Metric','Value'],
        rows,
        filename: 'tile-estimate.pdf'
      });
    });
    document.getElementById('tileExportCsv').addEventListener('click', ()=>{
      Utils.downloadCSV('tile-estimate.csv', [['Metric','Value'], ...rows]);
    });

    Toast.show('Tile estimate ready');
  }

  return { init: render };
})();
