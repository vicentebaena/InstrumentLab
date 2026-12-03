'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = {window:{InstrumentLabImages:{generator:'generator',scope:'scope',dp832:'supply'}}};
for(const file of ['circuits','signal-models','generator-output','breadboard','logic','logic-practice','oscilloscope','oscilloscope-controller','translations']) vm.runInNewContext(fs.readFileSync(`app/${file}.js`,'utf8'),context);
const app=context.window.InstrumentLab, circuit=app.circuits.logicDelay, scope=app.oscilloscope;
const close=(a,b,tolerance=1e-11)=>assert.ok(Number.isFinite(a) && Math.abs(a-b)<tolerance,`${a} != ${b}`);
const practice=app.createPracticeState('logicDelay');
const {parameters:p,generator:g,oscilloscopePlus:s,probes}=practice;
// Initial manual cursors bracket the filtered CH2 transition at 10% and 90%.
for (const state of [practice.oscilloscope, practice.oscilloscopePlus]) {
 assert.equal(state.cursorsEnabled,true);assert.equal(state.cursors.mode,'Manual');assert.equal(state.cursors.source,2);
 const signals=scope.createSignals(circuit,p,g,state,probes);
 const acquisition=scope.analyzeTrigger(circuit,p,g,state,signals), reading=scope.cursorReadings(state);
 const [low,high]=signals.range(2);
 close(signals.idealSample(acquisition.time+reading.AX,2),low+.1*(high-low),1e-7);
 close(signals.idealSample(acquisition.time+reading.BX,2),low+.9*(high-low),1e-7);
 close(reading.AY,low+.1*(high-low),1e-10);close(reading.BY,low+.9*(high-low),1e-10);
 assert.ok(reading.deltaX>100e-9 && reading.deltaX<101e-9);
 const registered=state===practice.oscilloscopePlus?state.oneKey.measurements:state.measurements;
 assert.ok(registered.some(item=>item.channel===2 && item.parameter==='Rise Time'));
}
assert.equal(app.createPracticeState('rc').oscilloscopePlus.cursorsEnabled,false);
s.noiseRms=0;
s.bandwidthHz=0;
s.timingJitter={triggerRms:0,delayRms:0};
assert.equal(s.timePerDivision,100e-9);assert.equal(practice.oscilloscope.timePerDivision,10e-6);
assert.equal(g.frequency,100000);assert.equal(g.amplitudeVpp,5);assert.equal(g.offset,2.5);
const stats=(channel,start=-1e-6,duration=12e-6)=>{
 const voltage=scope.voltageStatistics(circuit,p,g,s,probes,start,duration,channel);
 return scope.timeStatistics(circuit,p,g,s,probes,start,duration,channel,voltage);
};
const input=stats(1), output=stats(2);
close(input['Rise Time'],9e-9);close(output['Rise Time'],100e-9);close(output['Fall Time'],100e-9);
close(scope.channelDelay(input,output),250e-9);close(scope.channelDelay(input,output,true),250e-9);
close(output.Period,10e-6);
// Delay can also be measured with only one edge in the visible 100 ns/div window.
close(scope.channelDelay(stats(1,-600e-9,1200e-9),stats(2,-600e-9,1200e-9)),250e-9);
close(scope.channelDelay(stats(1,4.4e-6,1200e-9),stats(2,4.4e-6,1200e-9),true),250e-9);
for(const time of [-23e-6,-1e-6,0,20e-9,250e-9,5e-6,5.25e-6,17e-6]){
 close(circuit.sample(time,p,g).output,circuit.sample(time+1/g.frequency,p,g).output);
 assert.ok(circuit.sample(time,p,g).output>=0 && circuit.sample(time,p,g).output<=5);
}
const sourceMidpoint=app.generatorOutput(g).crossing(2.5,'rising');
close(circuit.sample(sourceMidpoint+250e-9,p,g).output,2.5);
close(circuit.sample(sourceMidpoint,p,g).input,2.5);
close(circuit.sample(0,p,g).input,0);
close(circuit.sample(10e-9,p,g).input,5*(1-Math.exp(-10e-9/(9e-9/Math.log(9)))));
// Shared gate model has the correct logic polarity, supply and timing.
const logic=app.logic, device=logic.devices.cd4001be;
for(const a of [0,5]) for(const b of [0,5]) assert.equal(logic.nor(logic.constant(a),logic.constant(b)).sample(0),a||b?0:5);
const firstGate=logic.nor(logic.source(g),logic.constant(0));
close(firstGate.crossing(2.5,'falling'),sourceMidpoint+125e-9);
close(circuit.triggerCrossing(p,g,2,2.5,'rising'),sourceMidpoint+250e-9);
const before=circuit.sample(3e-6,p,g).output;
assert.equal(before,5);assert.equal(circuit.sample(3e-6,p,{...g,output1Enabled:false}).output,0);
assert.equal(circuit.sample(3e-6,p,{...g,amplitudeVpp:1,offset:1}).output,0);
assert.equal(circuit.sample(3e-6,p,{...g,amplitudeVpp:1,offset:4}).output,5);
// Sine uses its actual threshold crossing, not an assumed square-wave edge.
const sine={...g,waveform:'sine',offset:2};
const cross=circuit.triggerCrossing(p,sine,1,2.5,'rising');
close(circuit.triggerCrossing(p,sine,2,2.5,'rising')-cross,250e-9);
// Every rendered DIP pin shares the intended net; no input is floating.
const {board,wires}=circuit.assembly;
const pin=n=>board.pinHole(n);
for(const [a,b] of [[3,8],[4,9],[2,7],[6,7],[12,7],[13,7],[5,14]]) assert.ok(board.connected(pin(a),pin(b),wires),`${a} ↔ ${b}`);
for(const [a,b] of [[14,7],[1,2],[3,4],[8,9],[10,14],[11,7]]) assert.ok(!board.connected(pin(a),pin(b),wires),`${a} isolated from ${b}`);
assert.ok(board.connected(pin(1),['a',3],wires));assert.ok(board.connected(pin(10),['j',7],wires));
assert.ok(!board.connected(['e',1],['f',1]));assert.ok(board.connected(['a',1],['e',1]));
assert.throws(()=>board.hole(['a',14]),{name:'RangeError'});
// Reset, STOP, probe attenuation and independent instrument states use existing shared behavior.
let settings=s;
const controller=app.createOscilloscopeController({getSettings:()=>settings,setSettings:v=>settings=v,getExperiment:()=>({circuit,parameters:p,generator:g,probes}),onChange(){},t:k=>app.translations.es[k],format:String});
controller.actions.runStop();
const frozen=controller.getDisplay();g.frequency=50000;g.amplitudeVpp=3;g.offset=1.5;
assert.equal(controller.getDisplay(),frozen);
controller.actions.runStop();assert.notEqual(controller.getDisplay(),frozen);
assert.equal(app.createPracticeState('logicDelay').generator.frequency,100000);
assert.equal(app.createPracticeState('rc').generator.frequency,1000);
for(const language of ['es','en']){
 const state=app.createPracticeState('logicDelay'), t=k=>app.translations[language][k];
 const svg=circuit.diagram({probes:state.probes,scopeModel:{id:'ds1104zplus',image:'scope',openLabel:'Scope'}},t);
 assert.ok(!/undefined|NaN|Infinity|capacitor|condensador/.test(svg));
 assert.ok(svg.includes('CD4001BE') && svg.includes('supply'));
 assert.ok(!/NaN|undefined|Infinity/.test(scope.render(circuit,p,state.generator,t,String,'logicTest',12,state.oscilloscopePlus)));
}
console.log('Logic practice: real measurement paths, rising/falling delay and slew, gate truth table, wiring, sine/disabled input, STOP and reset passed.');
