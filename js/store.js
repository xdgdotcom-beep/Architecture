/* =========================================================
   STORE.JS — Central localStorage data layer + shared utils
   Built by XD Enterprises
   ========================================================= */

const STORAGE_PREFIX = 'atk_';

const Store = {
  get(key, fallback){
    try{
      const raw = localStorage.getItem(STORAGE_PREFIX + key);
      if(raw === null) return fallback;
      return JSON.parse(raw);
    }catch(e){
      console.error('Store.get failed for', key, e);
      return fallback;
    }
  },
  set(key, value){
    try{
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
      Store._flashSave();
      return true;
    }catch(e){
      console.error('Store.set failed for', key, e);
      Toast.show('Could not save — storage may be full', 'error');
      return false;
    }
  },
  remove(key){
    localStorage.removeItem(STORAGE_PREFIX + key);
  },
  uid(){
    return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,8);
  },
  _flashSave(){
    const el = document.getElementById('saveIndicator');
    if(!el) return;
    el.style.color = 'var(--green-500)';
    clearTimeout(Store._saveTimer);
    Store._saveTimer = setTimeout(()=>{ el.style.color=''; }, 900);
  }
};

/* ---------------------------------------------------------
   BRANDING — three selectable client names, XD Enterprises
   is always credited separately as the maker.
   --------------------------------------------------------- */
const BRANDS = {
  greyscale: { name: 'Greyscale Designs', tag: 'Architecture & Interiors' },
  spaceling: { name: 'Spaceling Designs',  tag: 'Design & Build Studio' },
  xd:        { name: 'XD Enterprises',     tag: 'Architecture Toolkit Suite' }
};

const Brand = {
  current(){
    const key = Store.get('brand_key', 'greyscale');
    return BRANDS[key] || BRANDS.greyscale;
  },
  currentKey(){
    return Store.get('brand_key', 'greyscale');
  },
  set(key){
    if(!BRANDS[key]) return;
    Store.set('brand_key', key);
    Brand.apply();
  },
  apply(){
    const b = Brand.current();
    document.querySelectorAll('[data-brand-name]').forEach(el => el.textContent = b.name);
    document.querySelectorAll('[data-brand-tag]').forEach(el => el.textContent = b.tag);
    const sidebarName = document.getElementById('brandNameSidebar');
    if(sidebarName) sidebarName.textContent = b.name;
    document.title = b.name + ' — Toolkit';
  }
};

/* ---------------------------------------------------------
   TOAST
   --------------------------------------------------------- */
const Toast = {
  show(message, type='success'){
    const container = document.getElementById('toast-container');
    if(!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    const icon = type === 'success'
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>';
    el.innerHTML = icon + `<span>${Utils.escape(message)}</span>`;
    container.appendChild(el);
    setTimeout(()=>{
      el.classList.add('out');
      setTimeout(()=>el.remove(), 200);
    }, 2600);
  }
};

/* ---------------------------------------------------------
   SHARED UTILITIES
   --------------------------------------------------------- */
const Utils = {
  escape(str){
    const div = document.createElement('div');
    div.textContent = String(str ?? '');
    return div.innerHTML;
  },
  fmtMoney(n){
    n = Number(n) || 0;
    return '₹' + n.toLocaleString('en-IN', {maximumFractionDigits: 2});
  },
  fmtNum(n, decimals=2){
    n = Number(n) || 0;
    return n.toLocaleString('en-IN', {maximumFractionDigits: decimals});
  },
  todayStr(){
    return new Date().toISOString().slice(0,10);
  },
  niceDate(d){
    if(!d) return '—';
    const dt = new Date(d);
    if(isNaN(dt)) return d;
    return dt.toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'});
  },
  docNumber(prefix){
    const seqKey = 'seq_' + prefix;
    let seq = Store.get(seqKey, 0) + 1;
    Store.set(seqKey, seq);
    const year = new Date().getFullYear();
    return `${prefix}-${year}-${String(seq).padStart(3,'0')}`;
  },
  debounce(fn, wait=400){
    let t;
    return (...args)=>{ clearTimeout(t); t = setTimeout(()=>fn(...args), wait); };
  },
  downloadCSV(filename, rows){
    if(typeof XLSX === 'undefined'){
      Toast.show('Excel export library failed to load — check your internet connection and try again', 'error');
      return;
    }
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    XLSX.writeFile(wb, filename);
    Toast.show('Excel file downloaded');
  },
  el(tag, props={}, children=[]){
    const node = document.createElement(tag);
    Object.entries(props).forEach(([k,v])=>{
      if(k === 'class') node.className = v;
      else if(k === 'html') node.innerHTML = v;
      else if(k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v);
    });
    children.forEach(c => node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
    return node;
  }
};

/* ---------------------------------------------------------
   PDF EXPORT HELPER — renders a styled document to PDF
   using jsPDF + autotable, with brand header & XD watermark
   --------------------------------------------------------- */
const PDFExport = {
  generate({docType, docNumber, date, meta, columns, rows, totals, notes, filename}){
    if(typeof window.jspdf === 'undefined'){
      Toast.show('PDF library failed to load — check your internet connection and try again', 'error');
      return;
    }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({unit:'pt', format:'a4'});
    const brand = Brand.current();
    const pageW = doc.internal.pageSize.getWidth();
    const margin = 40;

    // Watermark
    doc.saveGraphicsState();
    doc.setGState(new doc.GState({opacity: 0.06}));
    doc.setFontSize(60);
    doc.setTextColor(40,40,40);
    doc.text('XD ENTERPRISES', pageW/2, 420, {angle:35, align:'center'});
    doc.restoreGraphicsState();

    // Header
    doc.setFontSize(18);
    doc.setTextColor(28,33,40);
    doc.setFont('helvetica','bold');
    doc.text(brand.name, margin, 50);
    doc.setFontSize(9);
    doc.setFont('helvetica','normal');
    doc.setTextColor(91,98,117);
    doc.text(brand.tag.toUpperCase(), margin, 64);

    doc.setFontSize(14);
    doc.setTextColor(28,33,40);
    doc.setFont('helvetica','bold');
    doc.text(docType.toUpperCase(), pageW - margin, 50, {align:'right'});
    doc.setFontSize(9);
    doc.setFont('helvetica','normal');
    doc.setTextColor(91,98,117);
    doc.text(`No: ${docNumber}`, pageW - margin, 64, {align:'right'});
    doc.text(`Date: ${date}`, pageW - margin, 76, {align:'right'});

    doc.setDrawColor(28,33,40);
    doc.setLineWidth(1.2);
    doc.line(margin, 86, pageW - margin, 86);

    // Meta block (client info etc.)
    let y = 104;
    if(meta && meta.length){
      doc.setFontSize(9.5);
      meta.forEach(line=>{
        doc.setFont('helvetica','bold');
        doc.setTextColor(28,33,40);
        doc.text(line.label + ':', margin, y);
        doc.setFont('helvetica','normal');
        doc.setTextColor(60,65,75);
        doc.text(String(line.value ?? '—'), margin + 95, y);
        y += 15;
      });
      y += 8;
    }

    // Table
    if(columns && rows){
      doc.autoTable({
        startY: y,
        head: [columns],
        body: rows,
        margin: {left: margin, right: margin},
        styles: {fontSize: 9, cellPadding: 6, textColor:[28,33,40]},
        headStyles: {fillColor:[28,33,40], textColor:255, fontStyle:'bold'},
        alternateRowStyles: {fillColor:[247,245,240]},
      });
      y = doc.lastAutoTable.finalY + 16;
    }

    // Totals
    if(totals && totals.length){
      const totalsX = pageW - margin - 200;
      totals.forEach(t=>{
        doc.setFontSize(t.emphasis ? 12 : 9.5);
        doc.setFont('helvetica', t.emphasis ? 'bold' : 'normal');
        doc.setTextColor(t.emphasis ? 199 : 91, t.emphasis ? 93 : 98, t.emphasis ? 61 : 117);
        doc.text(t.label, totalsX, y);
        doc.text(String(t.value), pageW - margin, y, {align:'right'});
        y += t.emphasis ? 18 : 14;
      });
      y += 10;
    }

    // Notes
    if(notes){
      doc.setFontSize(8.5);
      doc.setTextColor(91,98,117);
      doc.setFont('helvetica','italic');
      const split = doc.splitTextToSize(notes, pageW - margin*2);
      doc.text(split, margin, y);
      y += split.length * 11 + 10;
    }

    // Footer credit
    const pageH = doc.internal.pageSize.getHeight();
    doc.setFontSize(7.5);
    doc.setFont('helvetica','normal');
    doc.setTextColor(154,160,174);
    doc.text('Generated using Architecture Toolkit — Advanced Tool Suite developed by XD Enterprises', pageW/2, pageH - 24, {align:'center'});

    doc.save(filename);
    Toast.show('PDF downloaded');
  }
};
