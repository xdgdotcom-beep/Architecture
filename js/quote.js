/* =========================================================
   QUOTE.JS — Quote Generator
   ========================================================= */
window.ToolModules = window.ToolModules || {};

window.ToolModules.quote = (function(){

  let currentItems = [];

  function render(){
    const root = document.getElementById('sectionsRoot');
    const section = Utils.el('div', {id:'section-quote', class:'section'});
    section.innerHTML = `
      <div class="title-block">
        <div class="tb-cell tb-main"><div class="tb-label">Tool</div><div class="tb-value">Quote Generator</div></div>
        <div class="tb-cell"><div class="tb-label">Sheet</div><div class="tb-value">11 / DOCS</div></div>
        <div class="tb-cell"><div class="tb-label">Brand</div><div class="tb-value" data-brand-name>Greyscale Designs</div></div>
      </div>
      <div class="section-head">
        <h2>Quote Generator</h2>
        <p>Build a client-ready project quote with line items, then export as PDF or save for later.</p>
      </div>

      <div class="grid grid-2" style="margin-bottom:18px;">
        <div class="card">
          <div class="card-header"><div class="card-title">Client & quote details</div></div>
          <div class="stack">
            <div class="row">
              <div class="field"><label>Client name</label><input type="text" id="quoteClientName" placeholder="e.g. Mr. Ramesh Kumar"></div>
              <div class="field"><label>Project name</label><input type="text" id="quoteProjectName" placeholder="e.g. Residence at Kakkanad"></div>
            </div>
            <div class="row">
              <div class="field"><label>Client phone / email</label><input type="text" id="quoteClientContact" placeholder="Phone or email"></div>
              <div class="field"><label>Valid until</label><input type="date" id="quoteValidUntil"></div>
            </div>
            <div class="field"><label>Notes / terms</label><textarea id="quoteNotes" rows="2" placeholder="e.g. 50% advance, balance on completion">Quote valid for 30 days. 50% advance on confirmation, balance as per milestone schedule.</textarea></div>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><div class="card-title">Quote summary</div></div>
          <div id="quoteSummaryPanel">
            <div class="result-panel">
              <div class="result-row"><span class="rl">Subtotal</span><span class="rv" id="quoteSubtotal">₹0</span></div>
              <div class="result-row">
                <span class="rl">Tax (GST %)</span>
                <span class="rv"><input type="number" id="quoteTaxPct" value="18" style="width:70px;text-align:right;border:1px solid var(--border);border-radius:6px;padding:4px 8px;background:var(--bg);color:var(--text-primary);">%</span>
              </div>
              <div class="result-row total"><span class="rl">Grand total</span><span class="rv" id="quoteGrandTotal">₹0</span></div>
            </div>
            <div class="stack" style="margin-top:14px;">
              <button class="btn btn-primary btn-block" id="quoteSaveBtn">Save Quote</button>
              <button class="btn btn-secondary btn-block" id="quotePdfBtn">Export as PDF</button>
            </div>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:24px;">
        <div class="card-header">
          <div class="card-title">Line items</div>
          <button class="btn btn-secondary btn-sm" id="quoteAddItemBtn">+ Add item</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th style="width:40%;">Description</th><th>Qty</th><th>Unit</th><th>Rate (₹)</th><th>Amount</th><th></th></tr></thead>
            <tbody id="quoteItemsBody"></tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">Saved quotes</div></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Quote #</th><th>Client</th><th>Project</th><th>Date</th><th>Total</th><th></th></tr></thead>
            <tbody id="quoteSavedBody"></tbody>
          </table>
        </div>
      </div>
    `;
    root.appendChild(section);

    section.querySelector('#quoteAddItemBtn').addEventListener('click', ()=> addItem());
    section.querySelector('#quoteTaxPct').addEventListener('input', updateTotals);
    section.querySelector('#quoteSaveBtn').addEventListener('click', saveQuote);
    section.querySelector('#quotePdfBtn').addEventListener('click', exportPdf);

    currentItems = [];
    addItem('Design & consultation', 1, 'lump sum', 0);
    renderSavedQuotes();
  }

  function addItem(desc='', qty=1, unit='nos', rate=0){
    const id = Store.uid();
    currentItems.push({id, desc, qty, unit, rate});
    renderItems();
  }

  function renderItems(){
    const body = document.getElementById('quoteItemsBody');
    body.innerHTML = '';
    currentItems.forEach(item=>{
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><input type="text" value="${Utils.escape(item.desc)}" data-field="desc" placeholder="Item description"></td>
        <td><input type="number" value="${item.qty}" data-field="qty" min="0" step="0.01" style="width:70px;"></td>
        <td><input type="text" value="${Utils.escape(item.unit)}" data-field="unit" style="width:80px;"></td>
        <td><input type="number" value="${item.rate}" data-field="rate" min="0" step="0.01" style="width:100px;"></td>
        <td class="mono">${Utils.fmtMoney(item.qty * item.rate)}</td>
        <td><button class="btn btn-danger btn-sm" data-remove>✕</button></td>
      `;
      tr.querySelectorAll('input').forEach(input=>{
        input.addEventListener('input', ()=>{
          item[input.dataset.field] = input.dataset.field === 'qty' || input.dataset.field === 'rate' ? parseFloat(input.value)||0 : input.value;
          tr.querySelector('td:nth-child(5)').textContent = Utils.fmtMoney(item.qty * item.rate);
          updateTotals();
        });
      });
      tr.querySelector('[data-remove]').addEventListener('click', ()=>{
        currentItems = currentItems.filter(i=>i.id !== item.id);
        renderItems();
        updateTotals();
      });
      body.appendChild(tr);
    });
    updateTotals();
  }

  function updateTotals(){
    const subtotal = currentItems.reduce((s,i)=> s + (i.qty * i.rate), 0);
    const taxPct = parseFloat(document.getElementById('quoteTaxPct').value) || 0;
    const tax = subtotal * taxPct / 100;
    const grandTotal = subtotal + tax;
    document.getElementById('quoteSubtotal').textContent = Utils.fmtMoney(subtotal);
    document.getElementById('quoteGrandTotal').textContent = Utils.fmtMoney(grandTotal);
    return {subtotal, tax, taxPct, grandTotal};
  }

  function gatherData(){
    const totals = updateTotals();
    return {
      clientName: document.getElementById('quoteClientName').value || 'Client Name',
      projectName: document.getElementById('quoteProjectName').value || 'Project',
      clientContact: document.getElementById('quoteClientContact').value,
      validUntil: document.getElementById('quoteValidUntil').value,
      notes: document.getElementById('quoteNotes').value,
      items: currentItems.filter(i=>i.desc.trim()),
      ...totals
    };
  }

  function saveQuote(){
    const data = gatherData();
    if(!data.items.length){ Toast.show('Add at least one line item', 'error'); return; }
    const quotes = Store.get('quotes', []);
    const quoteNumber = Utils.docNumber('QT');
    quotes.unshift({...data, quoteNumber, date: Utils.todayStr(), id: Store.uid()});
    Store.set('quotes', quotes);
    renderSavedQuotes();
    Toast.show('Quote saved');
  }

  function renderSavedQuotes(){
    const quotes = Store.get('quotes', []);
    const body = document.getElementById('quoteSavedBody');
    if(!quotes.length){
      body.innerHTML = `<tr><td colspan="6" class="text-secondary" style="text-align:center;padding:24px;">No saved quotes yet</td></tr>`;
      return;
    }
    body.innerHTML = quotes.map(q=>`
      <tr>
        <td class="mono">${q.quoteNumber}</td>
        <td>${Utils.escape(q.clientName)}</td>
        <td>${Utils.escape(q.projectName)}</td>
        <td>${Utils.niceDate(q.date)}</td>
        <td class="mono">${Utils.fmtMoney(q.grandTotal)}</td>
        <td><button class="btn btn-ghost btn-sm" data-pdf="${q.id}">PDF</button></td>
      </tr>
    `).join('');
    body.querySelectorAll('[data-pdf]').forEach(btn=>{
      btn.addEventListener('click', ()=>{
        const q = quotes.find(x=>x.id === btn.dataset.pdf);
        if(q) generatePdf(q);
      });
    });
  }

  function exportPdf(){
    const data = gatherData();
    if(!data.items.length){ Toast.show('Add at least one line item', 'error'); return; }
    generatePdf({...data, quoteNumber: Utils.docNumber('QT'), date: Utils.todayStr()});
  }

  function generatePdf(data){
    PDFExport.generate({
      docType: 'Quotation',
      docNumber: data.quoteNumber,
      date: Utils.niceDate(data.date),
      meta: [
        {label:'Client', value: data.clientName},
        {label:'Project', value: data.projectName},
        {label:'Contact', value: data.clientContact || '—'},
        {label:'Valid until', value: data.validUntil ? Utils.niceDate(data.validUntil) : '30 days from issue'},
      ],
      columns: ['Description','Qty','Unit','Rate (₹)','Amount (₹)'],
      rows: data.items.map(i=>[i.desc, i.qty, i.unit, Utils.fmtNum(i.rate), Utils.fmtMoney(i.qty*i.rate)]),
      totals: [
        {label:'Subtotal', value: Utils.fmtMoney(data.subtotal)},
        {label:`GST (${data.taxPct}%)`, value: Utils.fmtMoney(data.tax)},
        {label:'Grand Total', value: Utils.fmtMoney(data.grandTotal), emphasis:true},
      ],
      notes: data.notes,
      filename: `quote-${data.quoteNumber}.pdf`
    });
  }

  return { init: render };
})();
