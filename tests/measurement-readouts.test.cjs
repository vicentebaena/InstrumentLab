'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context=vm.createContext({window:{}});
for(const name of ['circuits','signal-models','generator-output','scope-training','oscilloscope']) vm.runInContext(fs.readFileSync(`app/${name}.js`,'utf8'),context);
const app=context.window.InstrumentLab,scope=app.oscilloscope;
// Unit selection uses the precision actually shown, from either side of SI boundaries.
for(const value of [999.99999,1000,1000.00001]) assert.equal(scope.formatTimeMeasurement(value,'Freq'),'1.00kHz');
for(const value of [.00099999999,.001,.00100000001]) assert.equal(scope.formatTimeMeasurement(value,'Period'),'1.00ms');
for(const [boundary,unit] of [[1,'s'],[1e-3,'ms'],[1e-6,'us'],[1e-9,'ns']]) {
 for(const gain of [1-1e-8,1,1+1e-8]) assert.equal(scope.formatCursorValue(boundary*gain),`1.00${unit}`);
 assert.equal(scope.formatCursorValue(-boundary*(1-1e-8)),`-1.00${unit}`);
}
assert.equal(scope.formatTimeMeasurement(999,'Freq'),'999Hz');
assert.equal(scope.formatTimeMeasurement(1001,'Freq'),'1.00kHz');
assert.equal(scope.formatTimeMeasurement(1010,'Freq'),'1.01kHz','resolvable variations stay live');
assert.equal(scope.formatTimeMeasurement(.00099,'Period'),'990us');
assert.equal(scope.formatTimeMeasurement(undefined,'Freq'),'*****');
assert.equal(scope.formatCursorValue(0),'0s');
const practice=app.scopeTraining.createSectionState(8),circuit=app.circuits.scopeTraining;
const entries=['Period','Freq','Vpp'].map(parameter=>({channel:2,parameter}));
const slots=svg=>Array.from(svg.matchAll(/<text data-(?:measurement|one-key-parameter)="([^"]+)"[^>]*\bx="([^"]+)"[^>]*\by="([^"]+)"/g),match=>match.slice(1));
for(const plus of [false,true]) {
 let state=practice[plus?'oscilloscopePlus':'oscilloscope'];
 state.measureEnabled=true;state.measure.source=2;state.measurements=entries;
 state.oneKey.measurements=entries;
 const presentation=plus?{traceLayerOnly:true,oneKeyMeasurements:true,cellWidth:48,menuWidthRatio:.17,plotGeometry:{left:84,top:32,width:576,height:384,viewWidth:800,viewHeight:480}}
  :{footerScales:true,cellWidth:40,menuWidthRatio:.21};
 const render=(settings,showMenus=true)=>scope.render(circuit,{},practice.generator,k=>k,String,'stableReadouts',12,settings,{...presentation,showMenus,probes:practice.probes});
 const original=slots(render(state));assert.equal(original.length,3);
 for(const menus of [{measureMenuOpen:true},{menuChannel:2},{triggerMenuOpen:true},{cursorsMenuOpen:true},{measureMenuOpen:true,submenu:'measureTime',submenuSelection:'Freq'},{oneKey:{...state.oneKey,kind:'time',page:2}}]) {
  const changed={...state,...menus};assert.deepEqual(slots(render(changed)),original,'menu selection cannot move result slots');
  assert.deepEqual(slots(render(changed,false)),original,'main preview uses the same fixed coordinates');
 }
 for(let acquisition=0;acquisition<20;acquisition++) {
  const svg=render({...state,noiseSeed:acquisition});
  assert.ok(/(?:Freq\(2\)|Freq)=1\.00kHz/.test(svg));
  assert.ok(/(?:Period\(2\)|Period)=1\.00ms/.test(svg));
  assert.ok(!/1\.00e\+3(?:Hz|us)/.test(svg));
  assert.deepEqual(slots(svg),original,'live acquisitions cannot move result slots');
 }
}
console.log('Stable readouts: precision-aware SI units, real noisy acquisitions on both scopes, fixed slots across menus/submenus and preview, and live resolvable changes passed.');
