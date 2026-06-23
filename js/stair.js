/* =========================================================
   STAIR.JS — Stair Calculator (rise/run/steps)
   ========================================================= */
window.ToolModules = window.ToolModules || {};

window.ToolModules.stair = (function(){

  function render(){
    const root = document.getElementById('sectionsRoot');
    const section = Utils.el('div', {id:'section-stair', class:'section'});
    section.innerHTML = `
      <div class="title-block">
        <div class="tb-cell tb-main"><div class="tb-label">Tool</div><div class="tb-value">Stair Calculator</div></div>
        <div class="tb-cell"><div class="tb-label">Sheet</div><div class="tb-value">07 / CALC</div></div>
        <div class="tb-cell"><div class="tb-label">Comfort rule</div><div class="tb-value">2R+T = 24&quot;</div></div>
      </div>
      <div class="section-head">
        <h2>Stair Calculator</h2>
        <p>Calculate number of steps, riser height, tread depth and total run for a comfortable, code-friendly staircase.</p>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div class="card-header"><div class="card-title">Floor-to-floor details</div></div>
          <div class="stack">
            <div class="field">
              <label>Total floor-to-floor height</label>
              <div class="input-suffix-wrap"><input type="number" id="stairHeight" step="0.1" placeholder="e.g. 120"><span class="input-suffix">in</span></div>
              <div class="hint">Standard floor height in India is typically 120–132 inches (10–11 ft).</div>
            </div>
            <div class="field">
              <label>Preferred riser height</label>
              <div class="input-suffix-wrap"><input type="number" id="stairRiser" step="0.1" value="7" placeholder="e.g. 7"><span class="input-suffix">in</span></div>
              <div class="hint">Comfortable range: 6.5"–7.5". Will be adjusted to divide evenly.</div>
            </div>
            <div class="field">
              <label>Available horizontal run (optional)</label>
              <div class="input-suffix-wrap"><input type="number" id="stairRun" step="0.1" placeholder="e.g. 130"><span class="input-suffix">in</span></div>
              <div class="hint">Leave blank if not space-constrained — tread will use the comfort formula.</div>
            </div>
            <button class="btn btn-primary btn-block" id="stairCalcBtn">Calculate Staircase</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Results</div></div>
          <div id="stairResults">
            <div class="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 21V17H7V13H11V9H15V5H19V21Z"/></svg>
              <h4>No calculation yet</h4>
              <p>Enter floor-to-floor height and calculate.</p>
            </div>
          </div>
        </div>
      </div>

      <div class="card" id="stairDiagramCard" style="margin-top:18px;display:none;">
        <div class="card-header"><div class="card-title">Section diagram</div></div>
        <svg id="stairSvg" viewBox="0 0 600 280" style="width:100%;max-width:640px;display:block;margin:0 auto;"></svg>
      </div>
    `;
    root.appendChild(section);
    section.querySelector('#stairCalcBtn').addEventListener('click', calculate);
  }

  function calculate(){
    const totalHeight = parseFloat(document.getElementById('stairHeight').value);
    const preferredRiser = parseFloat(document.getElementById('stairRiser').value) || 7;
    const availableRun = parseFloat(document.getElementById('stairRun').value);

    if(!totalHeight || totalHeight <= 0){
      Toast.show('Enter a valid floor-to-floor height', 'error');
      return;
    }

    const numRisers = Math.round(totalHeight / preferredRiser);
    const actualRiser = totalHeight / numRisers;
    // Comfort formula: 2R + T = 24in  =>  T = 24 - 2R
    let tread = 24 - (2 * actualRiser);
    if(tread < 9) tread = 9; // minimum comfortable tread
    const numTreads = numRisers - 1; // top floor doesn't need a tread
    const totalRun = numTreads * tread;

    let runNote = '';
    if(availableRun && totalRun > availableRun){
      const adjustedTread = availableRun / numTreads;
      runNote = `<p class="hint" style="display:block;margin-top:10px;color:var(--brick-600);">Calculated run (${Utils.fmtNum(totalRun,1)}") exceeds your available space (${availableRun}"). Adjusted tread would be ${Utils.fmtNum(adjustedTread,2)}" — consider a winder or quarter-turn layout.</p>`;
    }

    document.getElementById('stairResults').innerHTML = `
      <div class="result-panel">
        <div class="result-row"><span class="rl">Number of risers</span><span class="rv">${numRisers}</span></div>
        <div class="result-row"><span class="rl">Actual riser height</span><span class="rv">${Utils.fmtNum(actualRiser,2)} in</span></div>
        <div class="result-row"><span class="rl">Number of treads</span><span class="rv">${numTreads}</span></div>
        <div class="result-row"><span class="rl">Tread depth</span><span class="rv">${Utils.fmtNum(tread,2)} in</span></div>
        <div class="result-row total"><span class="rl">Total horizontal run</span><span class="rv">${Utils.fmtNum(totalRun,1)} in</span></div>
      </div>
      ${runNote}
      <div style="display:flex;gap:10px;margin-top:14px;">
        <button class="btn btn-secondary btn-sm" id="stairExportPdf">Export PDF</button>
        <button class="btn btn-secondary btn-sm" id="stairExportCsv">Export CSV</button>
      </div>
    `;

    drawDiagram(numRisers, numTreads, actualRiser, tread);
    document.getElementById('stairDiagramCard').style.display = '';

    const rows = [
      ['Number of risers', numRisers],
      ['Riser height (in)', actualRiser.toFixed(2)],
      ['Number of treads', numTreads],
      ['Tread depth (in)', tread.toFixed(2)],
      ['Total horizontal run (in)', totalRun.toFixed(1)],
    ];
    document.getElementById('stairExportPdf').addEventListener('click', ()=>{
      PDFExport.generate({
        docType: 'Stair Calculation',
        docNumber: Utils.docNumber('STAIR'),
        date: Utils.niceDate(Utils.todayStr()),
        meta: [{label:'Floor height', value: totalHeight + ' in'}],
        columns: ['Metric','Value'],
        rows,
        filename: 'stair-calculation.pdf'
      });
    });
    document.getElementById('stairExportCsv').addEventListener('click', ()=>{
      Utils.downloadCSV('stair-calculation.csv', [['Metric','Value'], ...rows]);
    });

    Toast.show('Staircase calculated');
  }

  function drawDiagram(numRisers, numTreads, riser, tread){
    const svg = document.getElementById('stairSvg');
    const scaleX = 420 / (numTreads * tread);
    const scaleY = 200 / (numRisers * riser);
    const scale = Math.min(scaleX, scaleY);
    let x = 60, y = 240;
    let path = `M${x},${y}`;
    for(let i=0;i<numRisers;i++){
      y -= riser * scale;
      path += ` L${x},${y}`;
      if(i < numTreads){
        x += tread * scale;
        path += ` L${x},${y}`;
      }
    }
    svg.innerHTML = `
      <rect x="0" y="0" width="600" height="280" fill="none"/>
      <path d="${path}" stroke="#C75D3D" stroke-width="3" fill="none" stroke-linejoin="round"/>
      <line x1="60" y1="240" x2="${x}" y2="240" stroke="#9AA0AE" stroke-width="1.5" stroke-dasharray="4,3"/>
      <text x="60" y="260" font-size="11" fill="#5B6275" font-family="JetBrains Mono, monospace">${numRisers} risers x ${Utils.fmtNum(riser,1)}" | ${numTreads} treads x ${Utils.fmtNum(tread,1)}"</text>
    `;
  }

  return { init: render };
})();
