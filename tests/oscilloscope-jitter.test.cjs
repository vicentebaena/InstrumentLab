'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context={window:{}};
for(const name of ['circuits','signal-models','generator-output','breadboard','logic','logic-practice','oscilloscope','oscilloscope-controller','translations']) vm.runInNewContext(fs.readFileSync(`app/${name}.js`,'utf8'),context);
const app=context.window.InstrumentLab,scope=app.oscilloscope,circuit=app.circuits.logicDelay;
const practice=app.createPracticeState('logicDelay');
let settings=practice.oscilloscopePlus;
settings.bandwidthHz=0;
settings.noiseRms=0; // Isolate timing effects from the existing voltage noise.
const {parameters,generator,probes}=practice;
const close=(a,b,tolerance=1e-11)=>assert.ok(Number.isFinite(a) && Math.abs(a-b)<tolerance,`${a} != ${b}`);
const signals=()=>scope.createSignals(circuit,parameters,generator,settings,probes);
const statistics=channel=>{
 const voltage=scope.voltageStatistics(circuit,parameters,generator,settings,probes,-1e-6,12e-6,channel);
 return scope.timeStatistics(circuit,parameters,generator,settings,probes,-1e-6,12e-6,channel,voltage);
};
const sourceMidpoint=app.generatorOutput(generator).crossing(2.5,'rising');
const triggerTimes=new Set(),measuredDelays=new Set();
for(let seed=0;seed<24;seed++){
 settings.noiseSeed=seed;
 const live=signals(),acquisition=scope.analyzeTrigger(circuit,parameters,generator,settings,live);
 assert.equal(acquisition.locked,true);
 assert.ok(Math.abs(live.triggerJitter)<=2.25e-9);
 assert.ok(Math.abs(live.timeOffset(2))<=4.5e-9);
 close(acquisition.time,sourceMidpoint+live.triggerJitter);
 const first=statistics(1),second=statistics(2);
 const delay=scope.channelDelay(first,second);
 close(delay,250e-9+live.timeOffset(2));
 close(scope.channelDelay(first,second,true),delay);
 close(first['Rise Time'],9e-9);close(second['Rise Time'],100e-9);
 // With CH2 as trigger, its actual jittered crossing becomes the shared origin.
 const outputTrigger={...settings,trigger:{...settings.trigger,source:2}};
 close(scope.analyzeTrigger(circuit,parameters,generator,outputTrigger).time,sourceMidpoint+250e-9+live.timeOffset(2)+live.triggerJitter);
 triggerTimes.add(acquisition.time);measuredDelays.add(delay);
}
assert.ok(triggerTimes.size>20 && measuredDelays.size>20);
// Pure trigger jitter cannot change the measured input-to-output delay.
settings={...settings,timingJitter:{triggerRms:0.75e-9,delayRms:0}};
close(scope.channelDelay(statistics(1),statistics(2)),250e-9);
// Repeated reads, STOP and display controls hold the acquisition's timing realization.
settings={...settings,timingJitter:{triggerRms:0.75e-9,delayRms:1.5e-9}};
const controller=app.createOscilloscopeController({getSettings:()=>settings,setSettings:s=>settings=s,getExperiment:()=>({circuit,parameters,generator,probes}),onChange(){},t:k=>app.translations.es[k],format:String});
assert.ok(controller.needsAnimation());
const before=controller.getDisplay();assert.equal(controller.getDisplay(),before);
controller.advance(.05);assert.notEqual(controller.getDisplay(),before);
controller.actions.runStop();const frozen=controller.getDisplay(),heldSeed=settings.noiseSeed;
controller.advance(1);assert.equal(controller.getDisplay(),frozen);assert.equal(settings.noiseSeed,heldSeed);assert.equal(controller.needsAnimation(),false);
controller.actions.position(1);assert.notEqual(controller.getDisplay(),frozen);assert.equal(settings.noiseSeed,heldSeed);
controller.actions.runStop();controller.advance(.05);assert.notEqual(settings.noiseSeed,heldSeed);
// Each state owns its settings; generic and RC fixtures remain free of timing jitter.
settings.timingJitter.triggerRms=0;
assert.equal(app.createPracticeState('logicDelay').oscilloscopePlus.timingJitter.triggerRms,0.75e-9);
assert.equal(app.createPracticeState('rc').oscilloscopePlus.timingJitter.triggerRms,0);
assert.equal(scope.createState().timingJitter.delayRms,0);
console.log('Timing jitter: bounded independent acquisitions, actual rise/fall delay readings, common trigger shifts, CH2 triggering, render stability, STOP/resume and isolated defaults passed.');
