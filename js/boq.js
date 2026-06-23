/* =========================================================
   BOQ.JS — Bill of Quantities Generator
   ========================================================= */
window.ToolModules = window.ToolModules || {};

window.ToolModules.boq = (function(){

  let currentItems = [];
  const CATEGORIES = ['Civil & Structural','Masonry','Finishing','Electrical','Plumbing','Doors & Windows','Painting','Other'];

  function render(){
    const root = document.getElementById('sectionsRoot');
    const section = Utils.el('div', {id:'section-boq', class:'section'});
    section.innerHTML = `
      <div class="title-block">
        <div class="tb-cell tb-main"><div class="tb-label">Tool</div><div class="tb-value">BOQ Generator</div></div>
        <div class="tb-cell"><div class="tb-label">Sheet</div><div class="tb-value">10 / DOCS</div></div>
        <div class="tb-cell"><div class="tb-label">Brand</div><div class="tb-value" data-brand-name>Greyscale Designs</div></div>
      </div>
      <div class="section-head">
        <h2>BOQ Generator</h2>
        <p>Build a categorized bill of quantities for a project, then export as a print-ready PDF or spreadsheet.</p>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-header"><div class="card-title">Project info</div></div>
        <div class="row">
          <div class="field"><label>Project name</label><input type="text" id="boqProjectName" placeholder="e.g. Residence at Kakkanad"></div>
          <div class="field"><label>Client name</label><input type="text" id="boqClientName" placeholder="e.g. Mr. Ramesh Kumar"></div>
          <div class="field"><label>Reference / sheet no.</label><input type="text" id="boqRef" placeholder="Auto-generated if blank"></div>
        </div>
      </div>

      <div class="card" style="margin-bottom:24px;">
        <div class="card-header">
          <div class="card-title">Bill items</div>
          <button class="btn btn-secondary btn-sm" id="boqAddItemBtn">+ Add item</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Category</th><th style="width:30%;">Description</th><th>Qty</th><th>Unit</th><th>Rate (₹)</th><th>Amount</th><th></th></tr></thead>
            <tbody id="boqItemsBody"></tbody>
          </table>
        </div>
        <div class="result-panel" style="margin-top:16px;">
          <div class="result-row total"><span class="rl">Grand total</span><span class="rv" id="boqGrandTotal">₹0</span></div>
        </div>
        <div style="display:flex;gap:10px;margin-top:14px;">
          <button class="btn btn-primary" id="boqSaveBtn">Save BOQ</button>
          <button class="btn btn-secondary" id="boqPdfBtn">Export PDF</button>
          <button class="btn btn-secondary" id="boqCsvBtn">Export Excel</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">Saved BOQs</div></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Ref</th><th>Project</th><th>Client</th><th>Date</th><th>Total</th><th></th></tr></thead>
            <tbody id="boqSavedBody"></tbody>
          </table>
        </div>
      </div>
    `;
    root.appendChild(section);

    section.querySelector('#boqAddItemBtn').addEventListener('click', ()=> addItem());
    section.querySelector('#boqSaveBtn').addEventListener('click', saveBoq);
    section.querySelector('#boqPdfBtn').addEventListener('click', exportPdf);
    section.querySelector('#boqCsvBtn').addEventListener('click', exportCsv);

    currentItems = [];
    addItem('Civil & Structural', 'Excavation for foundation', 100, 'cum', 0);
    renderSavedBoqs();
  }

  function addItem(category='Civil & Structural', desc='', qty=1, unit='nos', rate=0){
    currentItems.push({id: Store.uid(), category, desc, qty, unit, rate});
    renderItems();
  }

  function renderItems(){
    const body = document.getElementById('boqItemsBody');
    body.innerHTML = '';
    currentItems.forEach(item=>{
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><select data-field="category">${CATEGORIES.map(c=>`<option ${c===item.category?'selected':''}>${c}</option>`).join('')}</select></td>
        <td><input type="text" value="${Utils.escape(item.desc)}" data-field="desc" placeholder="Item description"></td>
        <td><input type="number" value="${item.qty}" data-field="qty" min="0" step="0.01" style="width:70px;"></td>
        <td><input type="text" value="${Utils.escape(item.unit)}" data-field="unit" style="width:70px;"></td>
        <td><input type="number" value="${item.rate}" data-field="rate" min="0" step="0.01" style="width:100px;"></td>
        <td class="mono">${Utils.fmtMoney(item.qty * item.rate)}</td>
        <td><button class="btn btn-danger btn-sm" data-remove>✕</button></td>
      `;
      tr.querySelectorAll('input, select').forEach(input=>{
        input.addEventListener('input', ()=>{
          const f = input.dataset.field;
          item[f] = (f === 'qty' || f === 'rate') ? parseFloat(input.value)||0 : input.value;
          tr.querySelector('td:nth-child(6)').textContent = Utils.fmtMoney(item.qty * item.rate);
          updateTotal();
        });
      });
      tr.querySelector('[data-remove]').addEventListener('click', ()=>{
        currentItems = currentItems.filter(i=>i.id !== item.id);
        renderItems();
      });
      body.appendChild(tr);
    });
    updateTotal();
  }

  function updateTotal(){
    const total = currentItems.reduce((s,i)=> s + (i.qty*i.rate), 0);
    document.getElementById('boqGrandTotal').textContent = Utils.fmtMoney(total);
    return total;
  }

  function gatherData(){
    return {
      projectName: document.getElementById('boqProjectName').value || 'Project',
      clientName: document.getElementById('boqClientName').value || '—',
      ref: document.getElementById('boqRef').value,
      items: currentItems.filter(i=>i.desc.trim()),
      total: updateTotal()
    };
  }

  function saveBoq(){
    const data = gatherData();
    if(!data.items.length){ Toast.show('Add at least one bill item', 'error'); return; }
    const boqs = Store.get('boqs', []);
    const ref = data.ref || Utils.docNumber('BOQ');
    boqs.unshift({...data, ref, date: Utils.todayStr(), id: Store.uid()});
    Store.set('boqs', boqs);
    renderSavedBoqs();
    Toast.show('BOQ saved');
  }

  function renderSavedBoqs(){
    const boqs = Store.get('boqs', []);
    const body = document.getElementById('boqSavedBody');
    if(!boqs.length){
      body.innerHTML = `<tr><td colspan="6" class="text-secondary" style="text-align:center;padding:24px;">No saved BOQs yet</td></tr>`;
      return;
    }
    body.innerHTML = boqs.map(b=>`
      <tr>
        <td class="mono">${b.ref}</td>
        <td>${Utils.escape(b.projectName)}</td>
        <td>${Utils.escape(b.clientName)}</td>
        <td>${Utils.niceDate(b.date)}</td>
        <td class="mono">${Utils.fmtMoney(b.total)}</td>
        <td><button class="btn btn-ghost btn-sm" data-pdf="${b.id}">PDF</button></td>
      </tr>
    `).join('');
    body.querySelectorAll('[data-pdf]').forEach(btn=>{
      btn.addEventListener('click', ()=>{
        const b = boqs.find(x=>x.id === btn.dataset.pdf);
        if(b) generatePdf(b);
      });
    });
  }

  function exportPdf(){
    const data = gatherData();
    if(!data.items.length){ Toast.show('Add at least one bill item', 'error'); return; }
    generatePdf({...data, ref: data.ref || Utils.docNumber('BOQ'), date: Utils.todayStr()});
  }

  function generatePdf(data){
    // group by category for the PDF table, with subtotal rows
    const grouped = {};
    data.items.forEach(i=>{
      grouped[i.category] = grouped[i.category] || [];
      grouped[i.category].push(i);
    });
    const rows = [];
    Object.entries(grouped).forEach(([cat, items])=>{
      rows.push([{content: cat, styles:{fontStyle:'bold', fillColor:[239,235,226]}}, '', '', '', '']);
      items.forEach(i=> rows.push([i.desc, i.qty, i.unit, Utils.fmtNum(i.rate), Utils.fmtMoney(i.qty*i.rate)]));
    });

    PDFExport.generate({
      docType: 'Bill of Quantities',
      docNumber: data.ref,
      date: Utils.niceDate(data.date),
      meta: [
        {label:'Project', value: data.projectName},
        {label:'Client', value: data.clientName},
      ],
      columns: ['Description','Qty','Unit','Rate (₹)','Amount (₹)'],
      rows,
      totals: [{label:'Grand Total', value: Utils.fmtMoney(data.total), emphasis:true}],
      notes: 'Quantities are estimates based on available project information and are subject to revision upon detailed survey.',
      filename: `boq-${data.ref}.pdf`
    });
  }

  function exportCsv(){
    const data = gatherData();
    if(!data.items.length){ Toast.show('Add at least one bill item', 'error'); return; }
    const rows = [['Category','Description','Qty','Unit','Rate','Amount']];
    data.items.forEach(i=> rows.push([i.category, i.desc, i.qty, i.unit, i.rate, (i.qty*i.rate).toFixed(2)]));
    rows.push(['','','','','Total', data.total.toFixed(2)]);
    Utils.downloadCSV(`boq-${data.ref || 'export'}.csv`, rows);
  }

  return { init: render };
})();
