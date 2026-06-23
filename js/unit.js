/* =========================================================
   UNIT.JS — Architecture-specific unit converter
   ========================================================= */
window.ToolModules = window.ToolModules || {};

window.ToolModules.unit = (function(){

  const AREA_UNITS = {
    sqft:  { label:'Square feet', toSqft: 1 },
    sqm:   { label:'Square meters', toSqft: 10.7639 },
    sqyd:  { label:'Square yards', toSqft: 9 },
    acre:  { label:'Acre', toSqft: 43560 },
    cent:  { label:'Cent', toSqft: 435.6 },
    hectare:{ label:'Hectare', toSqft: 107639 },
    bigha: { label:'Bigha (approx, North India)', toSqft: 27225 },
    ground:{ label:'Ground (Tamil Nadu)', toSqft: 2400 },
  };

  const LENGTH_UNITS = {
    ft: { label:'Feet', toFt: 1 },
    in: { label:'Inches', toFt: 1/12 },
    m:  { label:'Meters', toFt: 3.28084 },
    cm: { label:'Centimeters', toFt: 0.0328084 },
    yd: { label:'Yards', toFt: 3 },
  };

  const SCALES = [
    {ratio:'1:10', note:'Construction details'},
    {ratio:'1:20', note:'Sections, large details'},
    {ratio:'1:50', note:'Floor plans (small)'},
    {ratio:'1:100', note:'Floor plans (standard)'},
    {ratio:'1:200', note:'Site plans'},
    {ratio:'1:500', note:'Layout / block plans'},
    {ratio:'1:1000', note:'Master plans'},
  ];

  function render(){
    const root = document.getElementById('sectionsRoot');
    const section = Utils.el('div', {id:'section-unit', class:'section'});
    section.innerHTML = `
      <div class="title-block">
        <div class="tb-cell tb-main"><div class="tb-label">Tool</div><div class="tb-value">Unit Converter</div></div>
        <div class="tb-cell"><div class="tb-label">Sheet</div><div class="tb-value">09 / CALC</div></div>
        <div class="tb-cell"><div class="tb-label">Mode</div><div class="tb-value">Area · Length · Scale</div></div>
      </div>
      <div class="section-head">
        <h2>Unit Converter</h2>
        <p>Convert between area and length units commonly used in Indian architectural practice, and look up drawing scale ratios.</p>
      </div>

      <div class="grid grid-2" style="margin-bottom:18px;">
        <div class="card">
          <div class="card-header"><div class="card-title">Area conversion</div></div>
          <div class="stack">
            <div class="field">
              <label>Value</label>
              <input type="number" id="auValue" placeholder="e.g. 1000" step="0.01" value="1000">
            </div>
            <div class="row">
              <div class="field">
                <label>From</label>
                <select id="auFrom"></select>
              </div>
              <div class="field">
                <label>To</label>
                <select id="auTo"></select>
              </div>
            </div>
            <div class="result-panel">
              <div class="result-row total"><span class="rl">Result</span><span class="rv" id="auResult">—</span></div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Length conversion</div></div>
          <div class="stack">
            <div class="field">
              <label>Value</label>
              <input type="number" id="luValue" placeholder="e.g. 10" step="0.01" value="10">
            </div>
            <div class="row">
              <div class="field">
                <label>From</label>
                <select id="luFrom"></select>
              </div>
              <div class="field">
                <label>To</label>
                <select id="luTo"></select>
              </div>
            </div>
            <div class="result-panel">
              <div class="result-row total"><span class="rl">Result</span><span class="rv" id="luResult">—</span></div>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Common drawing scales</div>
            <div class="card-sub">Reference chart for typical architectural drawing sheets</div>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Scale</th><th>Typical use</th></tr></thead>
            <tbody>
              ${SCALES.map(s=>`<tr><td class="mono">${s.ratio}</td><td>${s.note}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    root.appendChild(section);

    const auFrom = section.querySelector('#auFrom');
    const auTo = section.querySelector('#auTo');
    const luFrom = section.querySelector('#luFrom');
    const luTo = section.querySelector('#luTo');

    Object.entries(AREA_UNITS).forEach(([key,u])=>{
      auFrom.appendChild(new Option(u.label, key));
      auTo.appendChild(new Option(u.label, key));
    });
    Object.entries(LENGTH_UNITS).forEach(([key,u])=>{
      luFrom.appendChild(new Option(u.label, key));
      luTo.appendChild(new Option(u.label, key));
    });
    auFrom.value = 'sqft'; auTo.value = 'sqm';
    luFrom.value = 'ft'; luTo.value = 'm';

    [section.querySelector('#auValue'), auFrom, auTo].forEach(el => el.addEventListener('input', computeArea));
    [auFrom, auTo].forEach(el => el.addEventListener('change', computeArea));
    [section.querySelector('#luValue'), luFrom, luTo].forEach(el => el.addEventListener('input', computeLength));
    [luFrom, luTo].forEach(el => el.addEventListener('change', computeLength));

    computeArea();
    computeLength();
  }

  function computeArea(){
    const val = parseFloat(document.getElementById('auValue').value) || 0;
    const from = document.getElementById('auFrom').value;
    const to = document.getElementById('auTo').value;
    const sqft = val * AREA_UNITS[from].toSqft;
    const result = sqft / AREA_UNITS[to].toSqft;
    document.getElementById('auResult').textContent = `${Utils.fmtNum(result, 4)} ${AREA_UNITS[to].label}`;
  }

  function computeLength(){
    const val = parseFloat(document.getElementById('luValue').value) || 0;
    const from = document.getElementById('luFrom').value;
    const to = document.getElementById('luTo').value;
    const ft = val * LENGTH_UNITS[from].toFt;
    const result = ft / LENGTH_UNITS[to].toFt;
    document.getElementById('luResult').textContent = `${Utils.fmtNum(result, 4)} ${LENGTH_UNITS[to].label}`;
  }

  return { init: render };
})();
