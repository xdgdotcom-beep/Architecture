/* =========================================================
   COST.JS — Construction Cost Estimator
   ========================================================= */
window.ToolModules = window.ToolModules || {};

window.ToolModules.cost = (function(){

  const QUALITY_RATES = {
    'Basic / Budget': 1400,
    'Standard': 1900,
    'Premium': 2600,
    'Luxury': 3800,
  };

  const COMPONENT_SPLIT = [
    {label:'Civil & structural work', pct:42},
    {label:'Finishing (flooring, painting, tiles)', pct:18},
    {label:'Electrical work', pct:8},
    {label:'Plumbing & sanitary', pct:8},
    {label:'Doors, windows & woodwork', pct:12},
    {label:'Other (fittings, misc.)', pct:12},
  ];

  function render(){
    const root = document.getElementById('sectionsRoot');
    const section = Utils.el('div', {id:'section-cost', class:'section'});
    section.innerHTML = `
      <div class="title-block">
        <div class="tb-cell tb-main"><div class="tb-label">Tool</div><div class="tb-value">Construction Cost Estimator</div></div>
        <div class="tb-cell"><div class="tb-label">Sheet</div><div class="tb-value">04 / CALC</div></div>
        <div class="tb-cell"><div class="tb-label">Basis</div><div class="tb-value">Rate per sq.ft</div></div>
      </div>
      <div class="section-head">
        <h2>Construction Cost Estimator</h2>
        <p>Get a rough budget estimate based on built-up area and finish quality. Useful for early client conversations — not a substitute for a detailed BOQ.</p>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div class="card-header"><div class="card-title">Project details</div></div>
          <div class="stack">
            <div class="field">
              <label>Total built-up area</label>
              <div class="input-suffix-wrap"><input type="number" id="costArea" placeholder="e.g. 2000" step="1"><span class="input-suffix">sq.ft</span></div>
            </div>
            <div class="field">
              <label>Construction quality / finish level</label>
              <select id="costQuality">
                ${Object.entries(QUALITY_RATES).map(([k,v])=>`<option value="${k}">${k} — ₹${v}/sq.ft</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>Custom rate override (optional)</label>
              <div class="input-suffix-wrap"><input type="number" id="costCustomRate" placeholder="Leave blank to use selected quality rate"><span class="input-suffix">₹/sq.ft</span></div>
              <div class="hint">Rates vary significantly by city and site conditions — adjust to match local market rates.</div>
            </div>
            <button class="btn btn-primary btn-block" id="costCalcBtn">Estimate Cost</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Results</div></div>
          <div id="costResults">
            <div class="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5a2.5 2.5 0 0 1 2.5-1.5h1a2 2 0 1 1 0 4h-2a2 2 0 1 0 0 4h1a2.5 2.5 0 0 0 2.5-1.5"/></svg>
              <h4>No estimate yet</h4>
              <p>Enter area and quality level, then estimate.</p>
            </div>
          </div>
        </div>
      </div>

      <div class="card" id="costBreakdownCard" style="margin-top:18px;display:none;">
        <div class="card-header">
          <div class="card-title">Cost breakdown by component</div>
          <div style="display:flex;gap:10px;">
            <button class="btn btn-secondary btn-sm" id="costExportPdf">Export PDF</button>
            <button class="btn btn-secondary btn-sm" id="costExportCsv">Export CSV</button>
          </div>
        </div>
        <div class="grid cost-breakdown-grid">
          <div class="table-wrap">
            <table>
              <thead><tr><th>Component</th><th>Share</th><th>Amount</th></tr></thead>
              <tbody id="costBreakdownBody"></tbody>
            </table>
          </div>
          <canvas id="costChart" height="220"></canvas>
        </div>
      </div>
    `;
    root.appendChild(section);
    section.querySelector('#costCalcBtn').addEventListener('click', calculate);
  }

  let costChart;
  let lastEstimate = null;

  function calculate(){
    const area = parseFloat(document.getElementById('costArea').value);
    const qualityKey = document.getElementById('costQuality').value;
    const customRate = parseFloat(document.getElementById('costCustomRate').value);

    if(!area || area <= 0){
      Toast.show('Enter a valid built-up area', 'error');
      return;
    }

    const rate = customRate > 0 ? customRate : QUALITY_RATES[qualityKey];
    const totalCost = area * rate;

    document.getElementById('costResults').innerHTML = `
      <div class="result-panel">
        <div class="result-row"><span class="rl">Built-up area</span><span class="rv">${Utils.fmtNum(area)} sq.ft</span></div>
        <div class="result-row"><span class="rl">Rate applied</span><span class="rv">₹${Utils.fmtNum(rate)}/sq.ft</span></div>
        <div class="result-row total"><span class="rl">Estimated total cost</span><span class="rv">${Utils.fmtMoney(totalCost)}</span></div>
      </div>
      <p class="hint" style="margin-top:10px;display:block;">This is a rough estimate for early planning. Actual cost depends on site conditions, design complexity, and material choices — confirm with a detailed BOQ before quoting a client.</p>
    `;

    const breakdownBody = document.getElementById('costBreakdownBody');
    breakdownBody.innerHTML = '';
    const chartLabels = [], chartData = [];
    COMPONENT_SPLIT.forEach(c=>{
      const amt = totalCost * c.pct / 100;
      chartLabels.push(c.label);
      chartData.push(amt);
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${c.label}</td><td class="mono">${c.pct}%</td><td class="mono">${Utils.fmtMoney(amt)}</td>`;
      breakdownBody.appendChild(tr);
    });

    document.getElementById('costBreakdownCard').style.display = '';
    const canvas = document.getElementById('costChart');
    if(costChart) costChart.destroy();
    costChart = new Chart(canvas, {
      type:'doughnut',
      data:{ labels:chartLabels, datasets:[{ data:chartData, backgroundColor:['#C75D3D','#2D6A6E','#C7943D','#4A7C59','#9AA0AE','#B3432F'], borderWidth:0 }]},
      options:{ plugins:{legend:{position:'bottom', labels:{boxWidth:10,font:{size:10.5}}}}, cutout:'58%' }
    });

    lastEstimate = {area, rate, totalCost, qualityKey, breakdown: COMPONENT_SPLIT.map(c=>({label:c.label, pct:c.pct, amt: totalCost*c.pct/100}))};

    document.getElementById('costExportPdf').onclick = exportPdf;
    document.getElementById('costExportCsv').onclick = exportCsv;

    Toast.show('Cost estimate generated');
  }

  function exportPdf(){
    if(!lastEstimate) return;
    PDFExport.generate({
      docType: 'Construction Cost Estimate',
      docNumber: Utils.docNumber('COST'),
      date: Utils.niceDate(Utils.todayStr()),
      meta: [
        {label:'Built-up area', value: Utils.fmtNum(lastEstimate.area) + ' sq.ft'},
        {label:'Quality level', value: lastEstimate.qualityKey},
        {label:'Rate applied', value: '₹' + Utils.fmtNum(lastEstimate.rate) + '/sq.ft'},
      ],
      columns: ['Component', 'Share', 'Amount'],
      rows: lastEstimate.breakdown.map(b=>[b.label, b.pct+'%', Utils.fmtMoney(b.amt)]),
      totals: [{label:'Estimated total cost', value: Utils.fmtMoney(lastEstimate.totalCost), emphasis:true}],
      notes: 'This is a preliminary estimate for early-stage planning. Actual costs depend on site conditions, design complexity, and material selection.',
      filename: 'construction-cost-estimate.pdf'
    });
  }

  function exportCsv(){
    if(!lastEstimate) return;
    Utils.downloadCSV('construction-cost-estimate.csv', [
      ['Component','Share %','Amount (INR)'],
      ...lastEstimate.breakdown.map(b=>[b.label, b.pct, b.amt.toFixed(2)]),
      ['Total', '100', lastEstimate.totalCost.toFixed(2)]
    ]);
  }

  return { init: render };
})();
