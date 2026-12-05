'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context=vm.createContext({window:{InstrumentLabImages:{generator:'generator',scope:'scope',dp832:'supply'}}});
for(const name of ['circuits','signal-models','generator-output','breadboard','logic','logic-practice','oscilloscope','oscilloscope-controller','translations'])vm.runInContext(fs.readFileSync(`app/${name}.js`,'utf8'),context);
const app=context.window.InstrumentLab,scope=app.oscilloscope,circuit=app.circuits.logicDelayHC02,device=app.logic.devices.sn74hc02n;
const close=(a,b,tolerance=1e-12)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<tolerance,`${a} != ${b}`);
const practice=app.createPracticeState('logicDelayHC02'),cd=app.createPracticeState('logicDelay');
assert.equal(device.name,'SN74HC02N');assert.equal(device.referenceTiming.supply,4.5);
assert.equal(circuit.preferredScope,'ds1104zplus');assert.equal(circuit.powerSupply.channels[3].voltage,4.5);
assert.equal(circuit.powerSupply.channels[1].enabled,false);assert.equal(circuit.powerSupply.channels[2].enabled,false);
assert.equal(practice.generator.amplitudeVpp,4.5);assert.equal(practice.generator.offset,2.25);assert.equal(practice.generator.frequency,100000);
assert.equal(practice.oscilloscopePlus.timePerDivision,10e-9);assert.equal(practice.oscilloscope.timePerDivision,10e-6);
assert.equal(cd.generator.amplitudeVpp,5);assert.equal(cd.oscilloscopePlus.timePerDivision,100e-9);
const {board,wires,capacitors}=circuit.assembly,pin=n=>board.pinHole(n);
for(const [a,b] of [[1,8],[4,9],[3,7],[6,7],[11,7],[12,7],[5,14]])assert.ok(board.connected(pin(a),pin(b),wires),`${a} ↔ ${b}`);
for(const [a,b] of [[14,7],[2,3],[1,4],[8,9],[10,14],[13,7],[13,14]])assert.ok(!board.connected(pin(a),pin(b),wires),`${a} isolated from ${b}`);
assert.ok(board.connected(pin(2),['a',4],wires));assert.ok(board.connected(pin(10),['j',7],wires));
assert.equal(capacitors[0].value,100e-9);assert.ok(board.connected(pin(14),capacitors[0].from,wires));assert.ok(board.connected(pin(7),capacitors[0].to,wires));
for(const a of [0,4.5])for(const b of [0,4.5])assert.equal(app.logic.nor(app.logic.constant(a),app.logic.constant(b),device).sample(0),a||b?0:4.5);
const settings=practice.oscilloscopePlus;settings.noiseRms=0;settings.timingJitter={triggerRms:0,delayRms:0};
const stats=(channel,start,duration)=>{
 const voltage=scope.voltageStatistics(circuit,{},practice.generator,settings,practice.probes,start,duration,channel);
 return scope.timeStatistics(circuit,{},practice.generator,settings,practice.probes,start,duration,channel,voltage);
};
settings.bandwidthHz=0;
const input=stats(1,-1e-6,12e-6),output=stats(2,-1e-6,12e-6);
close(scope.channelDelay(input,output),18e-9);close(scope.channelDelay(input,output,true),18e-9);
close(output['Rise Time'],8e-9);close(output['Fall Time'],8e-9);close(output.Period,10e-6);
close(circuit.characteristics().delay,18e-9);close(circuit.characteristics().transition,8e-9);
settings.bandwidthHz=100e6;
for(const [slope,start] of [['rising',-60e-9],['falling',5e-6-60e-9]]) {
 const i=stats(1,start,120e-9),o=stats(2,start,120e-9),falling=slope==='falling';
 const edge=o[falling?'Fall Time':'Rise Time'];
 assert.ok(edge>8e-9&&edge<10e-9,'100 MHz front end broadens the modeled output edge');
 const delay=scope.channelDelay(i,o,falling);assert.ok(delay>17e-9&&delay<19e-9,'filtered delay remains around 18 ns');
 assert.equal(o[falling?'Rise Time':'Fall Time'],undefined,'opposite-edge reading must be unavailable at this zoom');
}
const cursorPractice=app.createPracticeState('logicDelayHC02');
for(const state of [cursorPractice.oscilloscope,cursorPractice.oscilloscopePlus]) {
 const registered=state===cursorPractice.oscilloscope?state.measurements:state.oneKey.measurements;
 for(const name of ['DelayRise','Rise Time','Fall Time'])assert.ok(registered.some(item=>item.parameter===name));
 const signals=scope.createSignals(circuit,{},practice.generator,state,practice.probes),trigger=scope.analyzeTrigger(circuit,{},practice.generator,state,signals),r=scope.cursorReadings(state),range=signals.range(2);
 close(signals.idealSample(trigger.time+r.AX,2),range[0]+.1*(range[1]-range[0]),1e-6);
 close(signals.idealSample(trigger.time+r.BX,2),range[0]+.9*(range[1]-range[0]),1e-6);
 assert.ok(r.deltaX>8e-9&&r.deltaX<10e-9);
}
// Circuit caches, mutable practices and model defaults remain independent.
const other=app.circuits.logicDelay.sample(100e-9,{},cd.generator).output;
circuit.sample(100e-9,{},practice.generator);assert.equal(app.circuits.logicDelay.sample(100e-9,{},cd.generator).output,other);
practice.generator.amplitudeVpp=1;practice.oscilloscopePlus.trigger.level=0;
assert.equal(app.createPracticeState('logicDelayHC02').generator.amplitudeVpp,4.5);assert.equal(cd.generator.amplitudeVpp,5);
for(const lang of ['es','en'])for(const id of ['ds1104zplus','ds1102e']) {
 const svg=circuit.diagram({scopeModel:{id,image:'scope',openLabel:'Scope'}},k=>app.translations[lang][k]);
 assert.ok(!/undefined|NaN|Infinity|CD4001/.test(svg));assert.ok(svg.includes('data-chip="sn74hc02n"'));assert.ok(svg.includes('100 nF'));
 assert.ok(svg.includes('H415V460'));assert.ok(svg.includes('H255V488H415'));assert.ok(svg.includes('data-probe="1"')&&svg.includes('data-probe="2"'));
}
// STOP freezes the fast circuit through the shared acquisition controller.
const fresh=app.createPracticeState('logicDelayHC02');let state=fresh.oscilloscopePlus;
const controller=app.createOscilloscopeController({getSettings:()=>state,setSettings:v=>state=v,getExperiment:()=>({circuit,parameters:{},generator:fresh.generator,probes:fresh.probes}),onChange(){},t:k=>k,format:String});
controller.actions.runStop();const frozen=controller.getDisplay();fresh.generator.frequency=200000;fresh.probes[2]=10;
assert.equal(controller.getDisplay(),frozen);controller.actions.runStop();assert.notEqual(controller.getDisplay(),frozen);
console.log('74HC02: independent defaults and cache, correct pinout/grounds/decoupling, 18 ns delay and 8 ns slew, filtered rise/fall readings and cursors, opposite-edge invalidation, both diagrams and STOP passed.');

const ids=[...fs.readFileSync('index.html','utf8').matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);
assert.equal(new Set(ids).size,ids.length,'HTML IDs must stay unique, including the supply card');
