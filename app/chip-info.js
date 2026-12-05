'use strict';
// Read-only, offline component reference; device metadata is independent of live state.
(() => {
  const app=window.InstrumentLab;
  const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  app.renderChipDiagram=(device,t)=>{
    const gates=device.gates.map((gate,index)=>{
      const x=index%2?400:60,y=index<2?50:175;
      return `<g transform="translate(${x} ${y})" data-gate-output="${gate.output}">
        <title>NOR ${index+1}: ${gate.inputs.join(', ')} → ${gate.output}</title>
        <text x="115" y="-6" text-anchor="middle" fill="#a6babb" font-size="13">NOR ${index+1}</text>
        <path d="M20 25H91 M20 55H91 M163 40H230" fill="none" stroke="#afc4c5" stroke-width="2.5"/>
        <path d="M80 5Q122 5 150 40Q122 75 80 75Q102 40 80 5Z" fill="#153138" stroke="#48d6c8" stroke-width="2.5"/>
        <circle cx="157" cy="40" r="6" fill="#153138" stroke="#48d6c8" stroke-width="2.5"/>
        <g fill="#edf5f3" font-size="17"><text x="4" y="30" text-anchor="end">${gate.inputs[0]}</text><text x="4" y="60" text-anchor="end">${gate.inputs[1]}</text><text x="241" y="46">${gate.output}</text></g>
      </g>`;
    }).join('');
    return `<svg viewBox="0 0 760 310" role="img" aria-labelledby="chipInfoSvgTitle" font-family="system-ui,sans-serif">
      <title id="chipInfoSvgTitle">${escape(t('chipDiagramTitle'))}</title>
      <rect x="16" y="12" width="728" height="280" rx="12" fill="#09191c" stroke="#2a4146"/>
      ${gates}
      <g fill="#a6babb" font-size="15" text-anchor="middle"><text x="230" y="281">${device.power.positive} · ${device.power.positiveLabel||'VDD'}</text><text x="540" y="281">${device.power.ground} · ${device.power.groundLabel||'VSS'}</text></g>
    </svg>`;
  };
  app.createChipInfoPanel=({t,format})=>{
    const $=id=>document.getElementById(id),dialog=$('chipInfoDialog');
    let deviceId=null;
    $('chipInfoClose').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',()=>document.querySelector(`[data-chip="${deviceId}"]`)?.focus());
    const render=()=>{
      if(!deviceId)return;
      const device=app.logic.devices[deviceId],reference=device.referenceTiming;
      $('chipInfoTitle').textContent=device.name;
      $('chipInfoEyebrow').textContent=t('chipInfo');
      $('chipInfoClose').textContent=t('closeInstrument');
      const fact=(label,value)=>`<div><dt>${escape(t(label))}</dt><dd>${escape(value)}</dd></div>`;
      const ns=value=>`${format(Number((value*1e9).toPrecision(12)))} ns`;
      $('chipInfoContent').innerHTML=`
        <p class="chip-function">${escape(t('chipFunction'))} <strong>Y = ¬(A ∨ B)</strong></p>
        <dl class="chip-facts">${fact('chipManufacturer',device.manufacturer)}${fact('chipFamily',device.family)}${fact('chipPackage',device.package)}${fact('chipSupply',`${device.supplyRange[0]}–${device.supplyRange[1]} V`)}</dl>
        <h3>${escape(t('chipDiagramTitle'))}</h3>
        ${app.renderChipDiagram(device,t)}
        <p class="subtle">${escape(t('chipDiagramNote').replace('{positive}',device.power.positiveLabel||'VDD').replace('{ground}',device.power.groundLabel||'VSS'))}</p>
        <h3>${escape(t('chipTimingTitle').replace('{supply}',format(reference.supply)))}</h3>
        <p class="subtle chip-conditions">${escape(reference.conditions)}</p>
        <table class="chip-timing"><thead><tr><th>${escape(t('chipParameter'))}</th><th>${escape(t('chipTypical'))}</th><th>${escape(t('chipMaximum'))}</th></tr></thead>
        <tbody><tr><th>${escape(t('chipDelay'))} <small>tPLH / tPHL</small></th><td>${ns(reference.delayTypical)}</td><td>${ns(reference.delayMax)}</td></tr>
        <tr><th>${escape(t('chipTransition'))} <small>tTLH / tTHL</small></th><td>${ns(reference.transitionTypical)}</td><td>${ns(reference.transitionMax)}</td></tr></tbody></table>
        <p class="subtle">${escape(t('chipModelNote').replace('{supply}',format(device.supply)).replace('{threshold}',format(device.threshold)).replace('{delayRise}',ns(device.delayRise)).replace('{delayFall}',ns(device.delayFall)).replace('{transition}',ns(device.transitionRise)))}</p>
        <section class="chip-source"><h3>${escape(t('chipReference'))}</h3>
          <p>${escape(device.datasheet.document)} · ${escape(device.datasheet.revision)} · ${escape(t('chipSourcePages').replace('{timing}',device.datasheet.timingPage).replace('{pins}',device.datasheet.pinPage))}</p>
          <div class="chip-links"><a href="${escape(device.datasheet.url)}" target="_blank" rel="noopener noreferrer">${escape(t('chipDatasheet'))} ↗</a><a href="${escape(device.datasheet.productUrl)}" target="_blank" rel="noopener noreferrer">${escape(t('chipProductPage'))} ↗</a></div>
          <p class="subtle">${escape(t('chipOfflineNote'))}</p>
        </section>`;
    };
    return {render,open(id){if(!app.logic.devices[id]?.datasheet)return;deviceId=id;render();if(!dialog.open)dialog.showModal();$('chipInfoClose').focus();}};
  };
})();
