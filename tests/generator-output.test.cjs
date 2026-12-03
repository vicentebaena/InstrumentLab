'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const c={window:{}};
for(const f of ['circuits','signal-models','generator-output','breadboard','logic','logic-practice','oscilloscope','oscilloscope-controller','translations'])vm.runInNewContext(fs.readFileSync(`app/${f}.js`,'utf8'),c);
const app=c.window.InstrumentLab,models=app.signalModels;
const close=(a,b,tolerance=1e-10)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<tolerance,`${a} != ${b}`);
const practice=app.createPracticeState('logicDelay'),g=practice.generator;
const tauG=9e-9/Math.log(9),fast=app.generatorOutput(g);
close(app.generatorModels.dg822.outputBandwidthHz,1/(2*Math.PI*tauG),1e-6);
close(fast.crossing(4.5,'rising')-fast.crossing(.5,'rising'),9e-9,1e-18);
close(fast.crossing(.5,'falling')-fast.crossing(4.5,'falling'),9e-9,1e-18);
close(fast.crossing(2.5,'rising'),tauG*Math.log(2),1e-18);
assert.equal(fast.sample(0),0);
for(const t of [1e-9,3e-9,10e-9,25e-9])close(fast.sample(t),5*(1-Math.exp(-t/tauG)),1e-10);
close(fast.sample(-2e-6),fast.sample(8e-6),1e-12);
assert.equal(app.generatorOutput({...g,output1Enabled:false}).sample(3e-6),0,'OFF suppresses offset too');
// A second electrical profile exercises per-model bandwidth without a second UI adapter.
app.generatorModels.slower=Object.freeze({name:'Test slower source',outputBandwidthHz:app.generatorModels.dg822.outputBandwidthHz/10});
const slow=app.generatorOutput({...g,modelId:'slower'});
close(slow.crossing(4.5,'rising')-slow.crossing(.5,'rising'),90e-9,1e-18);
assert.ok(slow.sample(10e-9)<fast.sample(10e-9));
assert.throws(()=>app.generatorOutput({...g,modelId:'unknown'}),{name:'RangeError'});
const second={...g,output2Enabled:true,channel2:{...g.channel2,waveform:'sine',frequency:app.generatorModels.dg822.outputBandwidthHz,amplitudeVpp:2,offset:.7}};
const ch2=app.generatorOutput(second,2);
close(ch2.range[1]-.7,1/Math.sqrt(2));close(ch2.sample(0),.7-.5);
assert.equal(app.generatorOutput({...second,output2Enabled:false},2).sample(0),0);
assert.equal(app.generatorOutput(second,1).sample(10e-9),fast.sample(10e-9));
// Both practices use the actual terminal voltage; RC physics adds its own pole.
const rc=app.circuits.rc,rcPractice=app.createPracticeState('rc');
for(const waveform of ['square','sine']){
 const gen={...rcPractice.generator,waveform},input=app.generatorOutput(gen);
 const tau=rcPractice.parameters.resistance*rcPractice.parameters.capacitance;
 const idealRC=models.firstOrderSource(gen,tau),idealGenerator=models.firstOrderSource(gen,tauG);
 for(const t of [0,5e-9,200e-9,25e-6,200e-6,500e-6]){
  const sample=rc.sample(t,rcPractice.parameters,gen);
  close(sample.input,input.sample(t),1e-12);
  const expected=(tau*idealRC.sample(t)-tauG*idealGenerator.sample(t))/(tau-tauG);
  close(sample.output,expected,8e-5);
 }
}
// Coincident poles have a finite response, with no numerical singularity.
const matched={resistance:1000,capacitance:tauG/1000};
for(const t of [0,1e-9,5e-9,10e-9,50e-9])close(rc.sample(t,matched,g).output,5*(1-(1+t/tauG)*Math.exp(-t/tauG)),8e-5);
// Gate timing is referenced to the filtered generator midpoint, not the ideal square.
const logic=app.circuits.logicDelay;
close(logic.triggerCrossing({},g,2,2.5,'rising')-fast.crossing(2.5,'rising'),250e-9,1e-18);
assert.equal(logic.sample(10e-9,{},g).input,fast.sample(10e-9));
// The two analog poles cascade only once in the measurement path.
let settings=practice.oscilloscopePlus;settings.noiseRms=0;settings.timingJitter={triggerRms:0,delayRms:0};
const signals=app.oscilloscope.createSignals(logic,{},g,settings,practice.probes),tauScope=1/(2*Math.PI*100e6);
for(const t of [1e-9,5e-9,10e-9,25e-9]){
 const expected=5*(1-(tauG*Math.exp(-t/tauG)-tauScope*Math.exp(-t/tauScope))/(tauG-tauScope));
 close(signals.idealSample(t,1),expected,8e-5);
}
const controller=app.createOscilloscopeController({getSettings:()=>settings,setSettings:s=>settings=s,getExperiment:()=>({circuit:logic,parameters:{},generator:g,probes:practice.probes}),onChange(){},t:k=>app.translations.es[k],format:String});
controller.actions.runStop();const frozen=controller.getDisplay();g.modelId='slower';
assert.equal(controller.getDisplay(),frozen,'STOP holds the source model used in the capture');
controller.actions.runStop();assert.notEqual(controller.getDisplay(),frozen);
console.log('Generator output: model bandwidth, 9 ns causal edges, sine gain/phase, independent CH1/CH2, OFF, shared RC/logic source, coincident RC poles, single scope cascade and STOP model capture passed.');
