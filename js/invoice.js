/* =========================================================
   INVOICE.JS — Invoice Generator
   ========================================================= */
window.ToolModules = window.ToolModules || {};

window.ToolModules.invoice = (function(){

  let currentItems = [];

  function render(){
    const root = document.getElementById('sectionsRoot');
    const section = Utils.el('div', {id:'section-invoice', class:'section'});
    section.innerHTML = `
      <div class="title-block">
        <div class="tb-cell tb-main"><div class="tb-label">Tool</div><div class="tb-value">Invoice Generator</div></div>
        <div class="tb-cell"><div class="tb-label">Sheet</div><div class="tb-value">12 / DOCS</div></div>
        <div class="tb-cell"><div class="tb-label">Brand</div><div class="tb-value" data-brand-name>Greyscale Designs</div></div>
      </div>
      <div class="section-head">
        <h2>Invoice Generator</h2>
        <p>Generate billing invoices for clients, track payment status, and export as PDF.</p>
      </div>

      <div class="grid grid-2" style="margin-bottom:18px;">
        <div class="card">
          <div class="card-header"><div class="card-title">Bill to & invoice details</div></div>
          <div class="stack">
            <div class="row">
              <div class="field"><label>Client name</label><input type="text" id="invClientName" placeholder="e.g. Mr. Ramesh Kumar"></div>
              <div class="field"><label>Project / reference</label><input type="text" id="invProjectName" placeholder="e.g. Residence at Kakkanad"></div>
            </div>
            <div class="row">
              <div class="field"><label>Client address</label><input type="text" id="invClientAddress" placeholder="Billing address"></div>
              <div class="field"><label>Due date</label><input type="date" id="invDueDate"></div>
            </div>
            <div class="field"><label>Payment status</label>
              <select id="invStatus">
                <option value="Unpaid">Unpaid</option>
                <option value="Partially Paid">Partially Paid</option>
                <option value="Paid">Paid</option>
              </select>
            </div>
            <div class="field"><label>Notes</label><textarea id="invNotes" rows="2" placeholder="Payment instructions, bank details etc.">Payment due within 15 days of invoice date.</textarea></div>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><div class="card-title">Invoice summary</div></div>
          <div class="result-panel">
            <div class="result-row"><span class="rl">Subtotal</span><span class="rv" id="invSubtotal">₹0</span></div>
            <div class="result-row">
              <span class="rl">Tax (GST %)</span>
              <span class="rv"><input type="number" id="invTaxPct" value="18" style="width:70px;text-align:right;border:1px solid var(--border);border-radius:6px;padding:4px 8px;background:var(--bg);color:var(--text-primary);">%</span>
            </div>
            <div class="result-row total"><span class="rl">Total payable</span><span class="rv" id="invGrandTotal">₹0</span></div>
          </div>
          <div class="stack" style="margin-top:14px;">
            <button class="btn btn-primary btn-block" id="invSaveBtn">Save Invoice</button>
            <button class="btn btn-secondary btn-block" id="invPdfBtn">Export as PDF</button>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:24px;">
        <div class="card-header">
          <div class="card-title">Line items</div>
          <button class="btn btn-secondary btn-sm" id="invAddItemBtn">+ Add item</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th style="width:40%;">Description</th><th>Qty</th><th>Unit</th><th>Rate (₹)</th><th>Amount</th><th></th></tr></thead>
            <tbody id="invItemsBody"></tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">Saved invoices</div></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Invoice #</th><th>Client</th><th>Date</th><th>Total</th><th>Status</th><th></th></tr></thead>
            <tbody id="invSavedBody"></tbody>
          </table>
        </div>
      </div>
    `;
    root.appendChild(section);

    section.querySelector('#invAddItemBtn').addEventListener('click', ()=> addItem());
    section.querySelector('#invTaxPct').addEventListener('input', updateTotals);
    section.querySelector('#invSaveBtn').addEventListener('click', saveInvoice);
    section.querySelector('#invPdfBtn').addEventListener('click', exportPdf);

    currentItems = [];
    addItem('Professional fees', 1, 'lump sum', 0);
    renderSavedInvoices();
  }

  function addItem(desc='', qty=1, unit='nos', rate=0){
    currentItems.push({id: Store.uid(), desc, qty, unit, rate});
    renderItems();
  }

  function renderItems(){
    const body = document.getElementById('invItemsBody');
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
    const taxPct = parseFloat(document.getElementById('invTaxPct').value) || 0;
    const tax = subtotal * taxPct / 100;
    const grandTotal = subtotal + tax;
    document.getElementById('invSubtotal').textContent = Utils.fmtMoney(subtotal);
    document.getElementById('invGrandTotal').textContent = Utils.fmtMoney(grandTotal);
    return {subtotal, tax, taxPct, grandTotal};
  }

  function gatherData(){
    const totals = updateTotals();
    return {
      clientName: document.getElementById('invClientName').value || 'Client Name',
      projectName: document.getElementById('invProjectName').value || '',
      clientAddress: document.getElementById('invClientAddress').value,
      dueDate: document.getElementById('invDueDate').value,
      status: document.getElementById('invStatus').value,
      notes: document.getElementById('invNotes').value,
      items: currentItems.filter(i=>i.desc.trim()),
      ...totals,
      total: totals.grandTotal
    };
  }

  function saveInvoice(){
    const data = gatherData();
    if(!data.items.length){ Toast.show('Add at least one line item', 'error'); return; }
    const invoices = Store.get('invoices', []);
    const invoiceNumber = Utils.docNumber('INV');
    invoices.unshift({...data, invoiceNumber, date: Utils.todayStr(), id: Store.uid()});
    Store.set('invoices', invoices);
    renderSavedInvoices();
    Toast.show('Invoice saved');
  }

  function statusBadge(status){
    const map = {'Paid':'badge-green','Partially Paid':'badge-ochre','Unpaid':'badge-red'};
    return `<span class="badge ${map[status]||'badge-red'}"><span class="badge-dot"></span>${status}</span>`;
  }

  function renderSavedInvoices(){
    const invoices = Store.get('invoices', []);
    const body = document.getElementById('invSavedBody');
    if(!invoices.length){
      body.innerHTML = `<tr><td colspan="6" class="text-secondary" style="text-align:center;padding:24px;">No saved invoices yet</td></tr>`;
      return;
    }
    body.innerHTML = invoices.map(inv=>`
      <tr>
        <td class="mono">${inv.invoiceNumber}</td>
        <td>${Utils.escape(inv.clientName)}</td>
        <td>${Utils.niceDate(inv.date)}</td>
        <td class="mono">${Utils.fmtMoney(inv.total)}</td>
        <td>${statusBadge(inv.status)}</td>
        <td><button class="btn btn-ghost btn-sm" data-pdf="${inv.id}">PDF</button></td>
      </tr>
    `).join('');
    body.querySelectorAll('[data-pdf]').forEach(btn=>{
      btn.addEventListener('click', ()=>{
        const inv = invoices.find(x=>x.id === btn.dataset.pdf);
        if(inv) generatePdf(inv);
      });
    });
  }

  function exportPdf(){
    const data = gatherData();
    if(!data.items.length){ Toast.show('Add at least one line item', 'error'); return; }
    generatePdf({...data, invoiceNumber: Utils.docNumber('INV'), date: Utils.todayStr()});
  }

  function generatePdf(data){
    PDFExport.generate({
      docType: 'Invoice',
      docNumber: data.invoiceNumber,
      date: Utils.niceDate(data.date),
      meta: [
        {label:'Bill to', value: data.clientName},
        {label:'Address', value: data.clientAddress || '—'},
        {label:'Project', value: data.projectName || '—'},
        {label:'Due date', value: data.dueDate ? Utils.niceDate(data.dueDate) : '15 days from issue'},
        {label:'Status', value: data.status},
      ],
      columns: ['Description','Qty','Unit','Rate (₹)','Amount (₹)'],
      rows: data.items.map(i=>[i.desc, i.qty, i.unit, Utils.fmtNum(i.rate), Utils.fmtMoney(i.qty*i.rate)]),
      totals: [
        {label:'Subtotal', value: Utils.fmtMoney(data.subtotal)},
        {label:`GST (${data.taxPct}%)`, value: Utils.fmtMoney(data.tax)},
        {label:'Total Payable', value: Utils.fmtMoney(data.grandTotal || data.total), emphasis:true},
      ],
      notes: data.notes,
      filename: `invoice-${data.invoiceNumber}.pdf`
    });
  }

  return { init: render };
})();
