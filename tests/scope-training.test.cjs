'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const elements=new Map();
const element=id=>{if(!elements.has(id))elements.set(id,{textContent:'',value:'',dataset:{},hidden:false,listeners:{},attributes:{},setAttribute(name,value){this.attributes[name]=String(value);},addEventListener(name,fn){this.listeners[name]=fn;}});return elements.get(id);};
const context=vm.createContext({window:{InstrumentLabImages:{generator:'generator',scope:'scope'}},document:{getElementById:element}});
for(const name of ['circuits','signal-models','generator-output','scope-training','oscilloscope','translations'])vm.runInContext(fs.readFileSync(`app/${name}.js`,'utf8'),context);
const app=context.window.InstrumentLab,training=app.scopeTraining,circuit=app.circuits.scopeTraining;
let practice=app.createPracticeState('scopeTraining'),scope=practice.oscilloscopePlus;
assert.equal(scope.channels[2].visible,false);assert.equal(scope.selectedChannel,1);
assert.equal(scope.channels[1].visible,false);assert.equal(scope.trigger.source,2);
assert.equal(circuit.sample(.00025,{},practice.generator).input,0);
assert.ok(circuit.sample(.00025,{},practice.generator).output>.99);
assert.equal(training.evaluate(practice,scope).complete,false);
practice.training.answers={channel:'ch2',disable:'hide'};
assert.equal(training.evaluate(practice,scope).complete,false,'answers alone cannot complete the challenge');
scope=app.oscilloscope.pressChannel(scope,1);assert.equal(training.evaluate(practice,scope).setup,false,'unconnected CH1 is not success');
scope=app.oscilloscope.pressChannel(scope,2);assert.equal(training.evaluate(practice,scope).complete,true);
const configured=scope;
scope={...scope,selectedChannel:1};assert.equal(training.evaluate(practice,scope).setup,false,'visible CH2 must also be selected');
scope={...configured,channels:{...configured.channels,2:{...configured.channels[2],coupling:'GND'}}};assert.equal(training.evaluate(practice,scope).setup,false,'ground/noise is not a recovered signal');
scope={...configured,channels:{...configured.channels,2:{...configured.channels[2],positionDivisions:4,voltsPerDivision:.01}}};
// A partially visible signal is sufficient here; scale/position belong to later lessons.
assert.equal(training.evaluate(practice,scope).setup,true);
practice.generator.output1Enabled=false;scope=configured;assert.equal(training.evaluate(practice,scope).setup,false);practice.generator.output1Enabled=true;
let language='es',changes=0,opens=0;
const panel=app.createScopeTrainingPanel({getPractice:()=>practice,getScope:()=>scope,t:k=>app.translations[language][k],onChange(){changes++;panel.render();},onOpen(){opens++;},onReset(){practice=app.createPracticeState('scopeTraining');scope=practice.oscilloscopePlus;panel.render();}});
panel.render();assert.equal(element('trainingSuccess').hidden,true,'no congratulations before checking');
assert.equal(element('trainingSetup').dataset.ready,'true');
assert.equal(element('trainingSetup').textContent,app.translations.es.trainingSetupPassed);
assert.equal(element('trainingPending').hidden,false);
assert.equal(element('trainingPending').textContent,app.translations.es.trainingCheckPending);
practice.training.answers={};element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations.es.trainingMissing);
const answer=(id,value)=>element('trainingQuestions').listeners.change({target:{closest:()=>({dataset:{trainingAnswer:id},value})}});
answer('channel','ch1');answer('disable','source');element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations.es.trainingFeedbackChannel);
answer('channel','ch2');element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations.es.trainingFeedbackDisable);
answer('disable','hide');scope=practice.oscilloscopePlus;element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations.es.trainingFeedbackSetup);
scope=app.oscilloscope.pressChannel(scope,2);panel.render();assert.equal(practice.training.complete,true);assert.equal(element('trainingSuccess').hidden,false);
assert.equal(element('trainingCheck').hidden,true);
assert.equal(element('trainingSetup').dataset.ready,'true');
assert.equal(element('trainingSetup').textContent,app.translations.es.trainingSetupReady);
language='en';panel.render();assert.equal(practice.training.complete,true,'language preserves progress');
element('trainingOpen').listeners.click();assert.equal(opens,1);
element('trainingRepeat').listeners.click();assert.equal(practice.training.complete,false);assert.equal(practice.training.answers.channel,undefined);assert.equal(scope.channels[2].visible,false);
practice=app.createPracticeState('rc');panel.render();assert.equal(element('scopeTrainingPanel').hidden,true);
assert.equal(app.createPracticeState('scopeTraining').training.answers.channel,undefined,'independent progress');
for(const lang of ['es','en']){const svg=circuit.diagram({scopeModel:{id:'ds1104zplus',image:'scope',openLabel:'Scope'}},k=>app.translations[lang][k]);assert.ok(!/undefined|NaN|Infinity/.test(svg));assert.ok(svg.includes('data-probe="2"'));assert.ok(svg.includes('probe-ground-lead'));assert.ok(!svg.includes('data-probe="1"'));}
for(const id of ['ds1104zplus','ds1102e']) {
 const svg=circuit.diagram({scopeModel:{id,image:'scope',openLabel:'Scope'},probes:{2:10}},k=>app.translations.es[k]);
 assert.ok(svg.includes('X10'));assert.ok(svg.includes(id==='ds1104zplus'?'M745 246V310':'M736 244V310'));
}
const probePractice=app.createPracticeState('scopeTraining'), probeState=app.oscilloscope.pressChannel(probePractice.oscilloscopePlus,2);
const before=app.oscilloscope.createSignals(circuit,{},probePractice.generator,probeState,{2:1}).idealSample(.00025,2);
const after=app.oscilloscope.createSignals(circuit,{},probePractice.generator,probeState,{2:10}).idealSample(.00025,2);
assert.ok(Math.abs(after-before/10)<1e-12);assert.equal(probeState.channels[2].probe,1);
console.log('Guided practice: real CH2 signal, hidden start, selection/visibility, answers alone rejected, feedback, completion, language, repeat and independent progress passed.');

// Section 2: matching the physical probe is necessary even if a mismatched trace looks large.
assert.equal(training.selectSection(app.createPracticeState('scopeTraining'),1).training.step,1,'direct section selection is allowed');
for(const model of ['oscilloscope','oscilloscopePlus']) {
 const trial=training.createSectionState(1,[0]);let settings=trial[model];
 const plus=model==='oscilloscopePlus', scales=plus?app.oscilloscope.verticalScalesPlus:app.oscilloscope.verticalScales;
 assert.equal(trial.probes[2],10);assert.equal(settings.channels[2].probe,1);
 trial.training.answers={attenuation:'tenth',compensation:'tip',scale:'larger'};
 assert.equal(training.evaluate(trial,settings).setup,false);
 settings={...settings,channels:{...settings.channels,2:{...settings.channels[2],voltsPerDivision:.05}}};
 assert.equal(training.evaluate(trial,settings).setup,false,'large mismatched trace is rejected');
 settings=app.oscilloscope.pressChannel(trial[model],2);
 settings=app.oscilloscope.openSubmenu(settings,plus?'probePlus':'probe');settings.submenuSelection=10;
 settings=app.oscilloscope.confirmSubmenu(settings);assert.equal(settings.channels[2].probe,10);
 assert.equal(training.evaluate(trial,settings).setup,false,'compensation alone leaves the trace too small');
 for(let i=0;i<20 && settings.channels[2].voltsPerDivision>.5;i++)settings=app.oscilloscope.stepVerticalScale(settings,-1,scales);
 assert.equal(settings.channels[2].voltsPerDivision,.5);
 assert.equal(training.evaluate(trial,settings).complete,true,'correct compensation and six-division signal accepted');
 const clipped=app.oscilloscope.stepVerticalScale(settings,-1,scales);
 assert.equal(training.evaluate(trial,clipped).setup,false,'ten-division clipped trace rejected');
 const small=app.oscilloscope.stepVerticalScale(settings,1,scales);
 assert.equal(training.evaluate(trial,small).setup,false,'three-division trace is not optimal');
 trial.probes[2]=1;assert.equal(training.evaluate(trial,settings).setup,false);trial.probes[2]=10;
 trial.generator.amplitudeVpp=2;assert.equal(training.evaluate(trial,settings).setup,false,'changing the source cannot bypass the exercise');trial.generator.amplitudeVpp=3;
 settings.acquisitionRunning=false;assert.equal(training.evaluate(trial,settings).setup,false);
}
practice=app.createPracticeState('scopeTraining');practice.training.complete=true;scope=practice.oscilloscopePlus;
let panel2;
panel2=app.createScopeTrainingPanel({getPractice:()=>practice,getScope:()=>scope,t:k=>app.translations[language][k],onChange:()=>panel2.render(),onOpen(){},onReset(){practice=training.restartSection(practice);scope=practice.oscilloscopePlus;panel2.render();},onSelect(index){practice.oscilloscopePlus=scope;const next=training.selectSection(practice,index);if(next){practice=next;scope=practice.oscilloscopePlus;panel2.render();}}});
const selectSection=index=>element('trainingSections').listeners.click({target:{closest:()=>({dataset:{trainingSection:String(index)}})}});
panel2.render();
selectSection(1);assert.equal(practice.training.step,1);assert.equal(practice.training.passed[0],0);
assert.equal(practice.training.complete,false);
assert.equal(element('trainingHeading').textContent,app.translations[language].training2Title);
assert.equal(practice.training.answers.channel,undefined);
answer('attenuation','amplify');answer('compensation','tip');answer('scale','larger');element('trainingCheck').listeners.click();
assert.equal(element('trainingFeedback').textContent,app.translations[language].training2FeedbackAttenuation);
answer('attenuation','tenth');scope.channels[2].probe=10;scope.channels[2].voltsPerDivision=.5;
element('trainingCheck').listeners.click();assert.equal(practice.training.complete,true);assert.equal(element('trainingSetup').dataset.ready,'true');
element('trainingRepeat').listeners.click();assert.equal(practice.training.step,1);assert.equal(practice.training.complete,false);assert.equal(scope.channels[2].probe,1);assert.equal(practice.probes[2],10);
console.log('Section 2: section navigation, X10 compensation, actual scale controls on both models, clipping/source/STOP rejection, feedback and repeat passed.');

// Section 3: POSITION alone centres the trace, while scale, probe and circuit voltage stay fixed.
for(const model of ['oscilloscope','oscilloscopePlus']) {
 const trial=training.createSectionState(2,[0,1]);let settings=trial[model];
 trial.training.answers={position:'display',zero:'zero'};
 assert.equal(settings.channels[2].positionDivisions,4);
 assert.equal(settings.channels[2].voltsPerDivision,.5);assert.equal(settings.channels[2].probe,10);
 assert.equal(training.evaluate(trial,settings).complete,false,'answers alone cannot centre the trace');
 const before=app.oscilloscope.createSignals(circuit,{},trial.generator,settings,trial.probes).idealSample(.00025,2);
 for(let i=0;i<38;i++)settings=app.oscilloscope.stepVerticalPosition(settings,-1);
 assert.equal(settings.channels[2].positionDivisions,.2);assert.equal(training.evaluate(trial,settings).setup,false);
 settings=app.oscilloscope.stepVerticalPosition(settings,-1);
 assert.equal(training.evaluate(trial,settings).complete,true,'one tenth of a division is an acceptable manual tolerance');
 settings=app.oscilloscope.stepVerticalPosition(settings,-1);
 assert.equal(settings.channels[2].positionDivisions,0);assert.equal(training.evaluate(trial,settings).complete,true);
 const after=app.oscilloscope.createSignals(circuit,{},trial.generator,settings,trial.probes).idealSample(.00025,2);
 assert.equal(after,before,'POSITION does not change the measured input voltage');
 assert.equal(settings.channels[2].voltsPerDivision,.5);assert.equal(settings.channels[2].probe,10);
 const wrongScale={...settings,channels:{...settings.channels,2:{...settings.channels[2],voltsPerDivision:1}}};
 assert.equal(training.evaluate(trial,wrongScale).setup,false,'zooming out is not the position exercise');
 trial.generator.offset=-2;assert.equal(training.evaluate(trial,settings).setup,false,'changing the source cannot fake centring');trial.generator.offset=0;
 trial.probes[2]=1;assert.equal(training.evaluate(trial,settings).setup,false);trial.probes[2]=10;
 settings.acquisitionRunning=false;assert.equal(training.evaluate(trial,settings).setup,false);
}
practice=training.createSectionState(1,[0]);practice.training.complete=true;scope=practice.oscilloscopePlus;panel2.render();
selectSection(2);assert.equal(practice.training.step,2);assert.equal(practice.training.passed.join(','),'0,1');
assert.equal(element('trainingHeading').textContent,app.translations[language].training3Title);
assert.equal(practice.training.answers.attenuation,undefined);
answer('position','voltage');answer('zero','trigger');element('trainingCheck').listeners.click();
assert.equal(element('trainingFeedback').textContent,app.translations[language].training3FeedbackPosition);
answer('position','display');element('trainingCheck').listeners.click();
assert.equal(element('trainingFeedback').textContent,app.translations[language].training3FeedbackZero);
answer('zero','zero');element('trainingCheck').listeners.click();assert.equal(practice.training.complete,false);
for(let i=0;i<40;i++)scope=app.oscilloscope.stepVerticalPosition(scope,-1);
panel2.render();assert.equal(practice.training.complete,true);
assert.equal(element('trainingCongratulations').textContent,app.translations[language].training3Congratulations);
language='es';panel2.render();assert.equal(practice.training.complete,true);
element('trainingRepeat').listeners.click();assert.equal(practice.training.step,2);assert.equal(scope.channels[2].positionDivisions,4);assert.equal(practice.training.complete,false);
console.log('Section 3: section navigation, actual POSITION controls on both models, centring tolerance, unchanged voltage/scale, questions, repeat and language passed.');

// Section 4: observe the complete offset waveform in DC before magnifying its AC part.
for(const model of ['oscilloscope','oscilloscopePlus']) {
 const trial=training.createSectionState(3,[0,1,2]);let settings=trial[model];
 const plus=model==='oscilloscopePlus', scales=plus?app.oscilloscope.verticalScalesPlus:app.oscilloscope.verticalScales;
 settings.noiseRms=0;
 trial.training.answers={dc:'both',ac:'display',vpp:'.3'};
 assert.equal(settings.channels[2].coupling,'DC');assert.equal(settings.trigger.level,4);
 assert.equal(settings.channels[2].voltsPerDivision,2);assert.equal(trial.generator.offset,4);
 let result=training.evaluate(trial,settings);assert.equal(result.dcReady,true);assert.equal(result.complete,false);
 const dcSignals=app.oscilloscope.createSignals(circuit,{},trial.generator,settings,trial.probes), dcRange=dcSignals.range(2);
 assert.ok(Math.abs((dcRange[0]+dcRange[1])/2-4)<1e-7);
 const acWithoutObservation={...settings,channels:{...settings.channels,2:{...settings.channels[2],coupling:'AC',voltsPerDivision:.05}}};
 assert.equal(training.evaluate(trial,acWithoutObservation).setup,false,'AC alone cannot skip the DC observation');
 assert.equal(training.observeDC(trial,acWithoutObservation),false);
 const clippedDC={...settings,channels:{...settings.channels,2:{...settings.channels[2],voltsPerDivision:.05}}};
 assert.equal(training.observeDC(trial,clippedDC),false,'DC confirmation requires the waveform inside the grid');
 assert.equal(training.observeDC(trial,settings),true);assert.equal(trial.training.dcObserved,true);
 assert.equal(trial.oscilloscope.trigger.level,0);assert.equal(trial.oscilloscopePlus.trigger.level,0);
 assert.equal(training.observeDC(trial,settings),false,'observation records only once per attempt');
 settings=app.oscilloscope.pressChannel(settings,2);
 settings=app.oscilloscope.openSubmenu(settings,'coupling');settings.submenuSelection='AC';settings=app.oscilloscope.confirmSubmenu(settings);
 assert.equal(settings.channels[2].coupling,'AC');assert.equal(training.evaluate(trial,settings).setup,false,'small trace is not enough');
 for(let i=0;i<20 && settings.channels[2].voltsPerDivision>.05;i++)settings=app.oscilloscope.stepVerticalScale(settings,-1,scales);
 assert.equal(training.evaluate(trial,settings).complete,true);
 const acSignals=app.oscilloscope.createSignals(circuit,{},trial.generator,settings,trial.probes), acRange=acSignals.range(2);
 assert.ok(Math.abs((acRange[0]+acRange[1])/2)<1e-7);
 assert.ok(Math.abs(acRange[1]-acRange[0]-.3)<1e-7);
 assert.ok(Math.abs((dcRange[1]-dcRange[0])-(acRange[1]-acRange[0]))<1e-7,'AC removes offset, not peak-to-peak voltage');
 assert.ok(app.oscilloscope.analyzeTrigger(circuit,{},trial.generator,settings,acSignals).locked,'AC phase has a prepared valid trigger');
 assert.equal(trial.generator.offset,4);assert.ok(circuit.sample(.00025,{},trial.generator).output>4.14,'circuit keeps its DC level');
 const clipped=app.oscilloscope.stepVerticalScale(settings,-1,scales);assert.equal(training.evaluate(trial,clipped).setup,false);
 const ground={...settings,channels:{...settings.channels,2:{...settings.channels[2],coupling:'GND'}}};assert.equal(training.evaluate(trial,ground).setup,false);
 trial.generator.offset=0;assert.equal(training.evaluate(trial,settings).setup,false,'removing generator offset cannot bypass AC/DC learning');
}
practice=training.createSectionState(2,[0,1]);practice.training.complete=true;scope=practice.oscilloscopePlus;panel2.render();
selectSection(3);assert.equal(practice.training.step,3);assert.equal(practice.training.passed.join(','),'0,1,2');
assert.equal(element('trainingDCObserve').hidden,false);assert.equal(element('trainingDCObserve').disabled,false);
answer('dc','ac');answer('ac','generator');answer('vpp','4');element('trainingCheck').listeners.click();
assert.equal(element('trainingFeedback').textContent,app.translations[language].training4FeedbackDC);
answer('dc','both');element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations[language].training4FeedbackAC);
answer('ac','display');element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations[language].training4FeedbackVpp);
answer('vpp','.3');element('trainingCheck').listeners.click();assert.equal(practice.training.complete,false);
element('trainingDCObserve').listeners.click();assert.equal(practice.training.dcObserved,true);assert.equal(element('trainingDCObserve').disabled,true);
language='en';panel2.render();assert.equal(practice.training.dcObserved,true);
scope.channels[2].coupling='AC';scope.channels[2].voltsPerDivision=.05;panel2.render();assert.equal(practice.training.complete,true);
assert.equal(element('trainingCongratulations').textContent,app.translations.en.training4Congratulations);
element('trainingRepeat').listeners.click();assert.equal(practice.training.step,3);assert.equal(practice.training.dcObserved,false);assert.equal(scope.channels[2].coupling,'DC');assert.equal(scope.trigger.level,4);
console.log('Section 4: real DC/AC waveform transforms, sequential DC observation, prepared trigger, optimal scale, offset/ground/clip rejection, questions, repeat and language passed.');

// Section 5: use the actual horizontal scale steps for one period and then several.
for(const model of ['oscilloscope','oscilloscopePlus']) {
 const trial=training.createSectionState(4,[0,1,2,3]);let settings=trial[model];
 const scales=model==='oscilloscopePlus'?app.oscilloscope.horizontalScalesPlus:app.oscilloscope.horizontalScales;
 trial.training.answers={timeScale:'fewer',period:'ms',cycles:'six'};
 assert.equal(settings.timePerDivision,.005);assert.equal(settings.channels[2].positionDivisions,0);
 assert.equal(training.evaluate(trial,settings).periodReady,false);assert.equal(training.observePeriod(trial,settings),false);
 const severalBefore={...settings,timePerDivision:.0005};assert.equal(training.evaluate(trial,severalBefore).setup,false,'several periods cannot skip the one-period milestone');
 const incomplete={...settings,timePerDivision:.00005};assert.equal(training.observePeriod(trial,incomplete),false,'a partial period is insufficient');
 const before=app.oscilloscope.createSignals(circuit,{},trial.generator,settings,trial.probes).idealSample(.00025,2);
 for(let i=0;i<20 && settings.timePerDivision>.0001;i++)settings=app.oscilloscope.stepHorizontalScale(settings,-1,scales);
 assert.equal(settings.timePerDivision,.0001);assert.equal(training.evaluate(trial,settings).periodReady,true,'1.2 periods accommodates the discrete scale');
 assert.equal(training.observePeriod(trial,settings),true);assert.equal(training.observePeriod(trial,settings),false);
 assert.equal(training.evaluate(trial,settings).setup,false,'one period alone cannot complete both targets');
 settings=app.oscilloscope.stepHorizontalScale(settings,1,scales);assert.equal(training.evaluate(trial,settings).setup,false,'2.4 periods is outside the several-period target');
 settings=app.oscilloscope.stepHorizontalScale(settings,1,scales);assert.equal(settings.timePerDivision,.0005);
 assert.equal(training.evaluate(trial,settings).complete,true,'six periods accepted');
 assert.equal(12*settings.timePerDivision*trial.generator.frequency,6);
 const tooMany=app.oscilloscope.stepHorizontalScale(settings,1,scales);assert.equal(training.evaluate(trial,tooMany).setup,false,'twelve periods rejected');
 const after=app.oscilloscope.createSignals(circuit,{},trial.generator,settings,trial.probes).idealSample(.00025,2);
 assert.equal(before,after);assert.equal(trial.generator.frequency,1000);assert.equal(settings.channels[2].voltsPerDivision,.5);
 trial.generator.frequency=500;assert.equal(training.evaluate(trial,settings).setup,false,'generator frequency cannot replace a timebase adjustment');trial.generator.frequency=1000;
 settings.acquisitionRunning=false;assert.equal(training.evaluate(trial,settings).setup,false);
}
practice=training.createSectionState(3,[0,1,2]);practice.training.complete=true;scope=practice.oscilloscopePlus;panel2.render();
selectSection(4);assert.equal(practice.training.step,4);assert.equal(practice.training.passed.join(','),'0,1,2,3');
assert.equal(element('trainingDCObserve').hidden,true);assert.equal(element('trainingPeriodObserve').hidden,false);assert.equal(element('trainingPeriodObserve').disabled,true);
answer('timeScale','frequency');answer('period','us');answer('cycles','two');element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations[language].training5FeedbackScale);
answer('timeScale','fewer');element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations[language].training5FeedbackPeriod);
answer('period','ms');element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations[language].training5FeedbackCycles);
answer('cycles','six');element('trainingCheck').listeners.click();assert.equal(practice.training.complete,false);
scope.timePerDivision=.0001;panel2.render();assert.equal(element('trainingPeriodObserve').disabled,false);
element('trainingPeriodObserve').listeners.click();assert.equal(practice.training.periodObserved,true);assert.equal(element('trainingPeriodObserve').disabled,true);
language='es';panel2.render();assert.equal(practice.training.periodObserved,true);
scope.timePerDivision=.0005;panel2.render();assert.equal(practice.training.complete,true);
assert.equal(element('trainingCongratulations').textContent,app.translations.es.training5Congratulations);
element('trainingRepeat').listeners.click();assert.equal(practice.training.step,4);assert.equal(scope.timePerDivision,.005);assert.equal(practice.training.periodObserved,false);
console.log('Section 5: actual horizontal scale steps on both models, period-count bounds, sequential targets, unchanged frequency/voltage, feedback, repeat and language passed.');

// Section 6: the same trigger edge is centred, then moved left without changing the timebase.
for(const model of ['oscilloscope','oscilloscopePlus']) {
 const trial=training.createSectionState(5,[0,1,2,3,4]);let settings=trial[model];
 trial.training.answers={horizontalPosition:'window',before:'before',intervals:'afterMore'};
 assert.equal(trial.generator.waveform,'square');assert.equal(settings.timePerDivision,.0001);
 assert.equal(settings.horizontalPositionDivisions,4);
 assert.equal(training.evaluate(trial,settings).horizontalCenterReady,false);
 const leftBefore={...settings,horizontalPositionDivisions:-2};assert.equal(training.evaluate(trial,leftBefore).complete,false,'moving left directly cannot skip centring');
 assert.equal(training.observeHorizontalCenter(trial,settings),false);
 const beforeSignals=app.oscilloscope.createSignals(circuit,{},trial.generator,settings,trial.probes);
 const beforeTrigger=app.oscilloscope.analyzeTrigger(circuit,{},trial.generator,settings,beforeSignals);
 assert.equal(beforeTrigger.locked,true);
 for(let i=0;i<38;i++)settings=app.oscilloscope.stepHorizontalPosition(settings,-1);
 assert.equal(settings.horizontalPositionDivisions,.2);assert.equal(training.evaluate(trial,settings).horizontalCenterReady,false);
 settings=app.oscilloscope.stepHorizontalPosition(settings,-1);assert.equal(training.evaluate(trial,settings).horizontalCenterReady,true);
 settings=app.oscilloscope.stepHorizontalPosition(settings,-1);assert.equal(settings.horizontalPositionDivisions,0);
 const wrongTimebase={...settings,timePerDivision:.0002};assert.equal(training.observeHorizontalCenter(trial,wrongTimebase),false);
 assert.equal(training.observeHorizontalCenter(trial,settings),true);assert.equal(training.observeHorizontalCenter(trial,settings),false);
 assert.equal(training.evaluate(trial,settings).setup,false);
 for(let i=0;i<18;i++)settings=app.oscilloscope.stepHorizontalPosition(settings,-1);
 assert.equal(settings.horizontalPositionDivisions,-1.8);assert.equal(training.evaluate(trial,settings).setup,false);
 settings=app.oscilloscope.stepHorizontalPosition(settings,-1);assert.equal(training.evaluate(trial,settings).complete,true);
 settings=app.oscilloscope.stepHorizontalPosition(settings,-1);assert.equal(settings.horizontalPositionDivisions,-2);
 assert.equal(training.evaluate(trial,settings).complete,true);
 const readings=app.oscilloscope.cursorReadings({...settings,cursors:{...settings.cursors,positionA:0,positionB:1}});
 assert.ok(Math.abs(readings.AX+400e-6)<1e-15);assert.ok(Math.abs(readings.BX-800e-6)<1e-15);
 const afterSignals=app.oscilloscope.createSignals(circuit,{},trial.generator,settings,trial.probes);
 const afterTrigger=app.oscilloscope.analyzeTrigger(circuit,{},trial.generator,settings,afterSignals);
 assert.equal(afterTrigger.time,beforeTrigger.time,'POSITION moves the window, not the physical trigger event');
 assert.ok(Math.abs(afterSignals.idealSample(afterTrigger.time,2))<1e-6);
 assert.ok(afterSignals.idealSample(afterTrigger.time-50e-6,2)<-1.49);
 assert.ok(afterSignals.idealSample(afterTrigger.time+50e-6,2)>1.49);
 assert.equal(settings.timePerDivision,.0001);assert.equal(trial.generator.frequency,1000);
 const wrongTrigger={...settings,trigger:{...settings.trigger,slope:'falling'}};assert.equal(training.evaluate(trial,wrongTrigger).setup,false);
 trial.generator.waveform='sine';assert.equal(training.evaluate(trial,settings).setup,false);trial.generator.waveform='square';
 settings.acquisitionRunning=false;assert.equal(training.evaluate(trial,settings).setup,false);
}
practice=training.createSectionState(4,[0,1,2,3]);practice.training.complete=true;scope=practice.oscilloscopePlus;panel2.render();
selectSection(5);assert.equal(practice.training.step,5);assert.equal(practice.training.passed.join(','),'0,1,2,3,4');
assert.equal(element('trainingHorizontalCentreObserve').hidden,false);assert.equal(element('trainingHorizontalCentreObserve').disabled,true);
assert.equal(element('trainingPeriodObserve').hidden,true);
answer('horizontalPosition','period');answer('before','after');answer('intervals','balanced');element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations[language].training6FeedbackPosition);
answer('horizontalPosition','window');element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations[language].training6FeedbackBefore);
answer('before','before');element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations[language].training6FeedbackIntervals);
answer('intervals','afterMore');element('trainingCheck').listeners.click();assert.equal(practice.training.complete,false);
for(let i=0;i<40;i++)scope=app.oscilloscope.stepHorizontalPosition(scope,-1);
panel2.render();assert.equal(element('trainingHorizontalCentreObserve').disabled,false);
element('trainingHorizontalCentreObserve').listeners.click();assert.equal(practice.training.horizontalCenterObserved,true);
language='en';panel2.render();assert.equal(practice.training.horizontalCenterObserved,true);
for(let i=0;i<20;i++)scope=app.oscilloscope.stepHorizontalPosition(scope,-1);
panel2.render();assert.equal(practice.training.complete,true);
assert.equal(element('trainingCongratulations').textContent,app.translations.en.training6Congratulations);
element('trainingRepeat').listeners.click();assert.equal(practice.training.step,5);assert.equal(scope.horizontalPositionDivisions,4);assert.equal(practice.training.horizontalCenterObserved,false);
console.log('Section 6: actual horizontal POSITION on both models, centred/left milestones, unchanged trigger/timebase, pre/post-trigger intervals, questions, repeat and language passed.');

// Numbered navigation is independent of completion and restores each section's attempt.
practice=app.createPracticeState('scopeTraining');scope=practice.oscilloscopePlus;panel2.render();
for(let i=0;i<10;i++) {
 assert.equal(element('trainingSection'+i).dataset.passed,'false');
 assert.equal(element('trainingSection'+i).disabled,false);
 assert.equal(element('trainingSection'+i).attributes['aria-current'],i===0?'step':'false');
}
assert.equal(training.selectSection(practice,10),null);assert.equal(training.selectSection(practice,-1),null);assert.equal(training.selectSection(practice,0),null);
selectSection(5);assert.equal(practice.training.step,5,'free jump to an unfinished section');
answer('horizontalPosition','window');scope.horizontalPositionDivisions=2.5;practice.generator.frequency=900;
selectSection(0);assert.equal(practice.training.step,0);assert.equal(scope.channels[2].visible,false);
assert.equal(practice.training.passed.length,0,'visiting sections does not make them green');
answer('channel','ch2');answer('disable','hide');scope=app.oscilloscope.pressChannel(scope,2);element('trainingCheck').listeners.click();
assert.equal(practice.training.complete,true);assert.equal(element('trainingSection0').dataset.passed,'true','green immediately without leaving');
selectSection(5);assert.equal(practice.training.answers.horizontalPosition,'window');assert.equal(scope.horizontalPositionDivisions,2.5);assert.equal(practice.generator.frequency,900);
assert.equal(element('trainingSection0').dataset.passed,'true');assert.equal(element('trainingSection5').dataset.passed,'false');
assert.equal(element('trainingSection5').attributes['aria-current'],'step');
language='es';panel2.render();assert.equal(practice.training.answers.horizontalPosition,'window');
selectSection(10);assert.equal(practice.training.step,5,'unimplemented section cannot be selected through the event handler');
selectSection(0);assert.equal(practice.training.complete,true);assert.equal(scope.channels[2].visible,true,'completed section restores its successful instrument setup');
assert.equal(practice.training.answers.channel,'ch2');
element('trainingRepeat').listeners.click();assert.equal(practice.training.complete,false);assert.equal(element('trainingSection0').dataset.passed,'false','repeat clears only this section');
selectSection(5);assert.equal(scope.horizontalPositionDivisions,2.5,'another section attempt survives repeat');
assert.equal(practice.generator.frequency,900);
console.log('Numbered navigation: ten states, unavailable sections, free jumps, immediate colours, per-section settings/answers, successful revisit, language and isolated repeat passed.');

// Section 7: recover lock using source and level, then select both edge directions.
for(const model of ['oscilloscope','oscilloscopePlus']) {
 const trial=training.createSectionState(6);let settings=trial[model];
 const analyze=()=>app.oscilloscope.analyzeTrigger(circuit,{},trial.generator,settings,app.oscilloscope.createSignals(circuit,{},trial.generator,settings,trial.probes));
 trial.training.answers={triggerSource:'source',triggerLevel:'crossing',triggerSlope:'edge'};
 assert.equal(analyze().locked,false);assert.equal(training.observeTriggerRising(trial,settings),false);
 settings=app.oscilloscope.openTriggerMenu(settings);
 const sourceMenu=model==='oscilloscopePlus'?'triggerSourcePlus':'triggerSource';
 settings=app.oscilloscope.openSubmenu(settings,sourceMenu);settings.submenuSelection=2;settings=app.oscilloscope.confirmSubmenu(settings);
 assert.equal(settings.trigger.source,2);assert.equal(analyze().locked,false,'level remains outside the signal');
 for(let i=0;i<40;i++) settings=app.oscilloscope.stepTriggerLevel(settings,-1);
 assert.equal(settings.trigger.level,0);assert.equal(analyze().locked,true);
 assert.equal(training.evaluate(trial,settings).triggerRisingReady,true);
 const slopeMenu=model==='oscilloscopePlus'?'triggerSlopePlus':'triggerSlope';
 const slope=value=>{settings=app.oscilloscope.openSubmenu(settings,slopeMenu);settings.submenuSelection=value;settings=app.oscilloscope.confirmSubmenu(settings);};
 slope('falling');assert.equal(training.evaluate(trial,settings).setup,false,'falling cannot skip rising observation');
 slope('rising');assert.equal(training.observeTriggerRising(trial,{...settings,acquisitionRunning:false}),false,'STOP cannot stand in for lock');
 assert.equal(training.observeTriggerRising(trial,settings),true);assert.equal(training.observeTriggerRising(trial,settings),false);
 const rising=analyze().time;
 slope('falling');assert.equal(training.evaluate(trial,settings).complete,true);
 const falling=analyze().time;
 const signals=app.oscilloscope.createSignals(circuit,{},trial.generator,settings,trial.probes);
 assert.ok(signals.idealSample(falling-50e-6,2)>1.49);assert.ok(signals.idealSample(falling+50e-6,2)<-1.49);
 assert.ok(Math.abs(Math.abs(falling-rising)-.0005)<1e-8,'opposite edges differ by half a period');
 for(const invalid of [
  {...settings,acquisitionRunning:false},
  {...settings,trigger:{...settings.trigger,source:1}},
  {...settings,trigger:{...settings.trigger,level:2}},
  {...settings,trigger:{...settings.trigger,slope:'either'}},
  {...settings,channels:{...settings.channels,2:{...settings.channels[2],coupling:'GND'}}},
  {...settings,channels:{...settings.channels,2:{...settings.channels[2],probe:1}}},
  {...settings,timePerDivision:.0002}
 ]) assert.equal(training.evaluate(trial,invalid).complete,false);
 trial.generator.frequency=2000;assert.equal(training.evaluate(trial,settings).complete,false);
}
practice=training.createSectionState(6);scope=practice.oscilloscopePlus;panel2.render();
assert.equal(element('trainingTriggerObserve').hidden,false);assert.equal(element('trainingTriggerObserve').disabled,true);
assert.equal(element('trainingSection6').disabled,false);
answer('triggerSource','visible');answer('triggerLevel','outside');answer('triggerSlope','invert');element('trainingCheck').listeners.click();
assert.equal(element('trainingFeedback').textContent,app.translations[language].training7FeedbackSource);
answer('triggerSource','source');element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations[language].training7FeedbackLevel);
answer('triggerLevel','crossing');element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations[language].training7FeedbackSlope);
answer('triggerSlope','edge');element('trainingCheck').listeners.click();assert.equal(practice.training.complete,false);
scope.trigger={...scope.trigger,source:2,level:0};panel2.render();assert.equal(element('trainingTriggerObserve').disabled,false);
element('trainingTriggerObserve').listeners.click();assert.equal(practice.training.triggerRisingObserved,true);
selectSection(0);selectSection(6);assert.equal(practice.training.triggerRisingObserved,true,'section revisit preserves the rising milestone');
language='es';panel2.render();assert.equal(practice.training.triggerRisingObserved,true);
scope.trigger.slope='falling';panel2.render();assert.equal(practice.training.complete,true);
assert.equal(element('trainingSection6').dataset.passed,'true');assert.equal(element('trainingCongratulations').textContent,app.translations.es.training7Congratulations);
element('trainingRepeat').listeners.click();assert.equal(practice.training.triggerRisingObserved,false);assert.equal(scope.trigger.source,1);assert.equal(scope.trigger.level,2);
assert.equal(element('trainingSection6').dataset.passed,'false');
for(const lang of ['es','en']) for(const value of Object.values(training.steps[6])) {
 if(typeof value==='string') assert.ok(app.translations[lang][value]);
}
console.log('Section 7: invalid trigger recovery, real source/level/slope controls on both models, edge timing, milestone gating, rejected bypasses, feedback, language, snapshots and repeat passed.');

// Section 8: move the actual manual cursors to like-directed edges and high/low levels.
for(const model of ['oscilloscope','oscilloscopePlus']) {
 const trial=training.createSectionState(7);let settings=trial[model];
 const plus=model==='oscilloscopePlus';
 trial.training.answers={cursorPeriod:'ms',cursorFrequency:'khz',cursorVoltage:'3'};
 assert.equal(settings.cursorsEnabled,false);assert.equal(settings.cursors.source,1);
 assert.equal(training.observeCursorPeriod(trial,settings),false);
 settings=plus?app.oscilloscope.pressCursorsPlus(settings):app.oscilloscope.pressCursors(settings);
 const choose=(menu,value)=>{settings=app.oscilloscope.openSubmenu(settings,menu);settings.submenuSelection=value;settings=app.oscilloscope.confirmSubmenu(settings);};
 if(plus) choose('cursorModePlus','Manual');
 choose(plus?'cursorSourcePlus':'cursorSource',2);
 const move=(group,steps)=>{settings=app.oscilloscope.selectCursorGroup(settings,group);for(let i=0;i<Math.abs(steps);i++) settings=app.oscilloscope.stepSelection(settings,Math.sign(steps));};
 assert.equal(training.evaluate(trial,settings).cursorPeriodReady,false);
 move('A',20);move('B',30);
 let result=training.evaluate(trial,settings);assert.equal(result.cursorPeriodReady,true);assert.equal(result.setup,false);
 const readings=app.oscilloscope.cursorReadings(settings);
 assert.ok(Math.abs(readings.deltaX-.001)<1e-14);assert.ok(Math.abs(readings.inverseDeltaX-1000)<1e-7);
 const changedCursors=overrides=>({...settings,cursors:{...settings.cursors,...overrides}});
 assert.equal(training.observeCursorPeriod(trial,changedCursors({positionA:.25,positionB:.25+5/12})),false,'arbitrary spacing does not prove a period measurement');
 assert.equal(training.observeCursorPeriod(trial,changedCursors({positionA:.5,positionB:.5+5/24})),false,'half period cannot qualify');
 assert.equal(training.observeCursorPeriod(trial,changedCursors({positionA:.5,positionB:.5+5/12-.025})),false,'period outside knob tolerance rejected');
 assert.equal(training.observeCursorPeriod(trial,changedCursors({source:1})),false,'cursor source must be CH2');
 assert.equal(training.observeCursorPeriod(trial,{...settings,cursorsEnabled:false}),false);
 assert.equal(training.observeCursorPeriod(trial,changedCursors({type:'Y'})),false);
 assert.equal(training.evaluate(trial,changedCursors({positionA:7/24,positionB:17/24})).cursorPeriodReady,true,'falling to falling is also a period');
 assert.equal(training.evaluate(trial,changedCursors({positionA:11/12,positionB:.5})).cursorPeriodReady,true,'reversed cursor order is accepted');
 move('B',-1);assert.equal(training.evaluate(trial,settings).cursorPeriodReady,true,'one step tolerance');move('B',1);
 assert.equal(training.observeCursorPeriod(trial,settings),true);assert.equal(training.observeCursorPeriod(trial,settings),false);
 assert.equal(training.evaluate(trial,settings).setup,false,'must still measure voltage');
 settings=app.oscilloscope.toggleCursorType(settings);assert.equal(settings.cursors.type,'Y');
 move('A',25);move('B',-25);
 result=training.evaluate(trial,settings);assert.equal(result.complete,true);
 assert.ok(Math.abs(app.oscilloscope.cursorReadings(settings).deltaY-3)<1e-12);
 assert.equal(training.evaluate(trial,changedCursors({positionYA:.875,positionYB:.125})).complete,true,'either voltage cursor order');
 assert.equal(training.evaluate(trial,changedCursors({positionYA:.2,positionYB:.95})).complete,false,'3 V spacing alone cannot replace alignment with levels');
 assert.equal(training.evaluate(trial,changedCursors({positionYA:NaN})).complete,false);
 for(const invalid of [
  {...settings,acquisitionRunning:false},
  {...settings,timePerDivision:.0001},
  {...settings,trigger:{...settings.trigger,slope:'falling'}},
  {...settings,channels:{...settings.channels,2:{...settings.channels[2],visible:false}}},
  {...settings,channels:{...settings.channels,2:{...settings.channels[2],coupling:'GND'}}},
  {...settings,channels:{...settings.channels,2:{...settings.channels[2],probe:1}}}
 ]) assert.equal(training.evaluate(trial,invalid).complete,false);
 trial.probes[2]=1;assert.equal(training.evaluate(trial,settings).complete,false);trial.probes[2]=10;
 trial.generator.amplitudeVpp=6;assert.equal(training.evaluate(trial,settings).complete,false);
}
practice=training.createSectionState(7);scope=practice.oscilloscopePlus;panel2.render();
assert.equal(element('trainingSection7').disabled,false);assert.equal(element('trainingCursorPeriodObserve').hidden,false);
assert.equal(element('trainingCursorPeriodObserve').disabled,true);
answer('cursorPeriod','half');answer('cursorFrequency','hz');answer('cursorVoltage','1.5');element('trainingCheck').listeners.click();
assert.equal(element('trainingFeedback').textContent,app.translations[language].training8FeedbackPeriod);
answer('cursorPeriod','ms');element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations[language].training8FeedbackFrequency);
answer('cursorFrequency','khz');element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations[language].training8FeedbackVoltage);
answer('cursorVoltage','3');element('trainingCheck').listeners.click();assert.equal(practice.training.complete,false);
scope.cursorsEnabled=true;scope.cursors={...scope.cursors,mode:'Manual',type:'X',source:2,positionA:.5,positionB:11/12};
panel2.render();assert.equal(element('trainingCursorPeriodObserve').disabled,false);
element('trainingCursorPeriodObserve').listeners.click();assert.equal(practice.training.cursorPeriodObserved,true);
selectSection(0);selectSection(7);assert.equal(practice.training.cursorPeriodObserved,true,'return restores cursor milestone');
assert.equal(scope.cursors.positionB,11/12);
language='en';panel2.render();assert.equal(practice.training.cursorPeriodObserved,true);
scope.cursors={...scope.cursors,type:'Y',positionYA:.125,positionYB:.875};panel2.render();
assert.equal(practice.training.complete,true);assert.equal(element('trainingSection7').dataset.passed,'true');
assert.equal(element('trainingCongratulations').textContent,app.translations.en.training8Congratulations);
element('trainingRepeat').listeners.click();assert.equal(practice.training.step,7);assert.equal(practice.training.cursorPeriodObserved,false);
assert.equal(scope.cursorsEnabled,false);assert.equal(scope.cursors.source,1);assert.equal(element('trainingSection7').dataset.passed,'false');
for(const lang of ['es','en']) {
 const keys=Object.values(training.steps[7]).filter(v=>typeof v==='string');
 for(const q of training.steps[7].questions) keys.push(q.title,q.feedback,...q.options.map(o=>o[1]));
 for(const key of keys) assert.ok(app.translations[lang][key],`${lang}: ${key}`);
}
console.log('Section 8: real X/Y cursor controls on both models, edge alignment and period, voltage levels, tolerances, rejected bypasses, questions, snapshots, language and repeat passed.');

// Section 9 uses each model's actual automatic-measurement registration workflow.
for(const model of ['oscilloscope','oscilloscopePlus']) {
 const trial=training.createSectionState(8);let settings=trial[model];
 const plus=model==='oscilloscopePlus';
 trial.training.answers={measureSource:'measure',measureReadings:'correct',measureInvalid:'check'};
 assert.equal(training.evaluate(trial,settings).complete,false,'answers alone cannot complete automatic measurements');
 assert.equal(settings.measurements.length,0);assert.equal(settings.oneKey.measurements.length,0);
 const register=parameter=>{
  if(plus) {
   const kind=['Period','Freq'].includes(parameter)?'time':'voltage';
   if(settings.oneKey.kind!==kind) settings=app.oscilloscope.toggleOneKeyType(settings);
   const index=app.oscilloscope.oneKeyParameters(settings).indexOf(parameter);
   while(settings.oneKey.page<Math.floor(index/6)) settings=app.oscilloscope.stepOneKeyPage(settings,1);
   while(settings.oneKey.page>Math.floor(index/6)) settings=app.oscilloscope.stepOneKeyPage(settings,-1);
   settings=app.oscilloscope.addOneKeyMeasurement(settings,index%6);
  } else {
   settings=app.oscilloscope.openSubmenu(settings,['Period','Freq'].includes(parameter)?'measureTime':'measureVoltage');
   settings.submenuSelection=parameter;settings=app.oscilloscope.confirmSubmenu(settings);
  }
 };
 if(!plus) settings=app.oscilloscope.pressMeasure(settings);
 // Start with results from the wrong input; visibility/trigger CH2 do not fix measurement sources.
 if(plus) settings={...settings,selectedChannel:1};
 for(const name of ['Period','Freq','Vpp']) register(name);
 if(plus) settings={...settings,selectedChannel:2};
 assert.equal(training.evaluate(trial,settings).complete,false,'CH1 results cannot pass');
 if(!plus) settings=app.oscilloscope.toggleMeasureSource(settings);
 register('Period');register('Freq');
 assert.equal(training.evaluate(trial,settings).setup,false,'all three results are required');
 register('Vpp');assert.equal(training.evaluate(trial,settings).complete,true);
 const duration=12*settings.timePerDivision;
 const signals=app.oscilloscope.createSignals(circuit,{},trial.generator,settings,trial.probes);
 const trigger=app.oscilloscope.analyzeTrigger(circuit,{},trial.generator,settings,signals);
 const voltage=app.oscilloscope.voltageStatistics(circuit,{},trial.generator,settings,trial.probes,trigger.time-duration/2,duration,2);
 const time=app.oscilloscope.timeStatistics(circuit,{},trial.generator,settings,trial.probes,trigger.time-duration/2,duration,2,voltage);
 assert.ok(Math.abs(voltage.Vpp-3)<.1);assert.ok(Math.abs(time.Period-.001)<.00001);assert.ok(Math.abs(time.Freq-1000)<10);
 // A suitable view need not keep a single hard-coded scale or position.
 const flexible={...settings,timePerDivision:.0005,horizontalPositionDivisions:1,channels:{...settings.channels,2:{...settings.channels[2],voltsPerDivision:1,positionDivisions:.5}}};
 assert.equal(training.evaluate(trial,flexible).complete,true);
 for(const invalid of [
  {...settings,acquisitionRunning:false},
  {...settings,timePerDivision:.00005},
  {...settings,timePerDivision:.005},
  {...settings,trigger:{...settings.trigger,source:1}},
  {...settings,channels:{...settings.channels,2:{...settings.channels[2],visible:false}}},
  {...settings,channels:{...settings.channels,2:{...settings.channels[2],coupling:'GND'}}},
  {...settings,channels:{...settings.channels,2:{...settings.channels[2],voltsPerDivision:.2}}},
  {...settings,channels:{...settings.channels,2:{...settings.channels[2],positionDivisions:3}}},
  {...settings,channels:{...settings.channels,2:{...settings.channels[2],probe:1}}}
 ]) assert.equal(training.evaluate(trial,invalid).complete,false);
 if(!plus) {
  assert.equal(training.evaluate(trial,{...settings,measureEnabled:false}).complete,false);
  assert.equal(training.evaluate(trial,{...settings,measure:{...settings.measure,displayAll:true}}).complete,false);
  assert.equal(training.evaluate(trial,{...settings,measure:{...settings.measure,source:1}}).complete,false);
 }
 // Clear/replace requested results, rather than accepting historical selections.
 if(plus) {register('Vmax');register('Vmin');register('Vrms');}
 else settings=app.oscilloscope.clearMeasurements(settings);
 assert.equal(training.evaluate(trial,settings).setup,false);
 trial.generator.amplitudeVpp=6;assert.equal(training.evaluate(trial,settings).setup,false);
}
practice=training.createSectionState(8);scope=practice.oscilloscope;panel2.render();
assert.equal(element('trainingSection8').disabled,false);assert.equal(element('trainingSection9').disabled,false);
answer('measureSource','trigger');answer('measureReadings','probe');answer('measureInvalid','zero');element('trainingCheck').listeners.click();
assert.equal(element('trainingFeedback').textContent,app.translations[language].training9FeedbackSource);
answer('measureSource','measure');element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations[language].training9FeedbackReadings);
answer('measureReadings','correct');element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations[language].training9FeedbackInvalid);
answer('measureInvalid','check');element('trainingCheck').listeners.click();assert.equal(practice.training.complete,false);
scope.measureEnabled=true;scope.measure.source=2;scope.measurements=[{channel:2,parameter:'Period'},{channel:2,parameter:'Freq'}];panel2.render();assert.equal(practice.training.complete,false);
// Panel snapshots restore both models, including an incomplete measurement attempt.
practice.oscilloscope=scope;selectSection(0);selectSection(8);scope=practice.oscilloscope;
assert.equal(scope.measurements.length,2);assert.equal(practice.training.answers.measureSource,'measure');
language='es';panel2.render();scope.measurements.push({channel:2,parameter:'Vpp'});panel2.render();
assert.equal(practice.training.complete,true);assert.equal(element('trainingSection8').dataset.passed,'true');
assert.equal(element('trainingCongratulations').textContent,app.translations.es.training9Congratulations);
assert.equal(element('trainingSetup').textContent,app.translations.es.training9Ready);
element('trainingRepeat').listeners.click();scope=practice.oscilloscope;
assert.equal(practice.training.step,8);assert.equal(scope.measureEnabled,false);assert.equal(scope.measurements.length,0);
assert.equal(practice.oscilloscopePlus.oneKey.measurements.length,0);assert.equal(element('trainingSection8').dataset.passed,'false');
for(const lang of ['es','en']) {
 const keys=Object.values(training.steps[8]).filter(v=>typeof v==='string');
 for(const q of training.steps[8].questions) keys.push(q.title,q.feedback,...q.options.map(o=>o[1]));
 for(const key of keys) assert.ok(app.translations[lang][key],`${lang}: ${key}`);
}
console.log('Section 9: both real measurement workflows, wrong-source/partial/cleared result rejection, shared numeric readings, flexible valid views, clipping/STOP/probe rejection, questions, snapshots, language and repeat passed.');

// Section 10 combines the actual channel/probe/coupling/scales/positions/trigger controls.
for(const model of ['oscilloscope','oscilloscopePlus']) {
 const trial=training.createSectionState(9);let settings=trial[model];
 const plus=model==='oscilloscopePlus', scales=plus?app.oscilloscope.verticalScalesPlus:app.oscilloscope.verticalScales;
 trial.training.answers={finalCoupling:'ac',finalReadings:'correct',finalDC:'present'};
 assert.equal(settings.channels[2].visible,false);assert.equal(settings.selectedChannel,1);
 assert.equal(settings.channels[2].probe,1);assert.equal(settings.channels[2].coupling,'DC');
 assert.equal(settings.trigger.source,1);assert.equal(settings.trigger.level,5);
 assert.equal(training.evaluate(trial,settings).complete,false);
 settings=app.oscilloscope.pressChannel(settings,2);
 const choose=(menu,value)=>{settings=app.oscilloscope.openSubmenu(settings,menu);settings.submenuSelection=value;settings=app.oscilloscope.confirmSubmenu(settings);};
 choose(plus?'probePlus':'probe',10);choose('coupling','AC');
 for(let i=0;i<30;i++) settings=app.oscilloscope.stepVerticalPosition(settings,-1);
 for(let i=0;i<40;i++) settings=app.oscilloscope.stepHorizontalPosition(settings,-1);
 while(settings.channels[2].voltsPerDivision>.5) settings=app.oscilloscope.stepVerticalScale(settings,-1,scales);
 while(settings.timePerDivision>.0001) settings=app.oscilloscope.stepHorizontalScale(settings,-1,plus?app.oscilloscope.horizontalScalesPlus:app.oscilloscope.horizontalScales);
 assert.equal(settings.channels[2].voltsPerDivision,.5);assert.equal(settings.timePerDivision,.0001);
 settings=app.oscilloscope.openTriggerMenu(settings);choose(plus?'triggerSourcePlus':'triggerSource',2);
 for(let i=0;i<100;i++) settings=app.oscilloscope.stepTriggerLevel(settings,-1);
 assert.equal(settings.trigger.level,0);assert.equal(training.evaluate(trial,settings).setup,false,'still requires automatic results');
 if(!plus) {settings=app.oscilloscope.pressMeasure(settings);settings=app.oscilloscope.toggleMeasureSource(settings);}
 for(const name of ['Period','Freq','Vpp']) {
  if(plus) {
   const kind=name==='Vpp'?'voltage':'time';if(settings.oneKey.kind!==kind) settings=app.oscilloscope.toggleOneKeyType(settings);
   settings=app.oscilloscope.addOneKeyMeasurement(settings,app.oscilloscope.oneKeyParameters(settings).indexOf(name));
  } else choose(name==='Vpp'?'measureVoltage':'measureTime',name);
 }
 assert.equal(training.evaluate(trial,settings).complete,true,`${model} final setup achievable with actual controls`);
 const signals=app.oscilloscope.createSignals(circuit,{},trial.generator,settings,trial.probes);
 const range=signals.range(2);assert.ok(Math.abs(range[0]+1)<1e-6);assert.ok(Math.abs(range[1]-1)<1e-6);
 assert.ok(circuit.sample(1/8000,{},trial.generator).output>3.99,'tip still carries DC');
 const checkChange=change=>assert.equal(training.evaluate(trial,{...settings,...change}).setup,false);
 checkChange({acquisitionRunning:false});checkChange({selectedChannel:1});
 checkChange({horizontalPositionDivisions:1});checkChange({timePerDivision:.00005});checkChange({timePerDivision:.0002});
 checkChange({trigger:{...settings.trigger,source:1}});checkChange({trigger:{...settings.trigger,slope:'falling'}});checkChange({trigger:{...settings.trigger,level:.2}});
 for(const change of [{coupling:'DC'},{coupling:'GND'},{probe:1},{visible:false},{inverted:true},{positionDivisions:1},{voltsPerDivision:1},{voltsPerDivision:.2}]) checkChange({channels:{...settings.channels,2:{...settings.channels[2],...change}}});
 if(plus) checkChange({oneKey:{...settings.oneKey,measurements:[]}});else checkChange({measureEnabled:false});
 trial.probes[2]=1;assert.equal(training.evaluate(trial,settings).setup,false);trial.probes[2]=10;
 trial.generator.offset=0;assert.equal(training.evaluate(trial,settings).setup,false,'source DC must not be removed at the generator');trial.generator.offset=3;
 trial.generator.frequency=1000;assert.equal(training.evaluate(trial,settings).setup,false);trial.generator.frequency=2000;
 trial[model]=settings;
 const repeated=training.restartSection(trial);assert.equal(repeated[model].channels[2].visible,false);assert.equal(repeated[model].trigger.level,5);
}
practice=training.createSectionState(9);scope=practice.oscilloscopePlus;panel2.render();
assert.equal(element('trainingSection9').disabled,false);
answer('finalCoupling','source');answer('finalReadings','old');answer('finalDC','removed');element('trainingCheck').listeners.click();
assert.equal(element('trainingFeedback').textContent,app.translations[language].training10FeedbackCoupling);
answer('finalCoupling','ac');element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations[language].training10FeedbackReadings);
answer('finalReadings','correct');element('trainingCheck').listeners.click();assert.equal(element('trainingFeedback').textContent,app.translations[language].training10FeedbackDC);
answer('finalDC','present');element('trainingCheck').listeners.click();assert.equal(practice.training.complete,false);
practice.oscilloscopePlus.channels[2]={...scope.channels[2],visible:true,probe:10,coupling:'AC',voltsPerDivision:.5,positionDivisions:0};
scope.selectedChannel=2;scope.horizontalPositionDivisions=0;scope.timePerDivision=.0001;scope.trigger={...scope.trigger,source:2,level:0};
scope.oneKey.measurements=['Period','Freq','Vpp'].map(parameter=>({channel:2,parameter}));panel2.render();
assert.equal(practice.training.complete,true);assert.equal(element('trainingSection9').dataset.passed,'true');
assert.equal(element('trainingCongratulations').textContent,app.translations[language].training10Congratulations);
assert.equal(element('trainingLater').textContent,app.translations[language].trainingLater,'final challenge alone does not claim whole-course completion');
practice.training.passed=Array.from({length:10},(_,i)=>i);panel2.render();
assert.equal(element('trainingLater').textContent,app.translations[language].trainingAllComplete);
language='en';panel2.render();assert.equal(element('trainingLater').textContent,app.translations.en.trainingAllComplete);
selectSection(0);selectSection(9);assert.equal(practice.training.complete,true);assert.equal(scope.channels[2].coupling,'AC');
element('trainingRepeat').listeners.click();assert.equal(practice.training.complete,false);assert.equal(scope.channels[2].visible,false);
assert.equal(practice.training.passed.length,9);assert.equal(element('trainingSection9').dataset.passed,'false');
for(const lang of ['es','en']) {
 const keys=Object.values(training.steps[9]).filter(v=>typeof v==='string');
 for(const q of training.steps[9].questions) keys.push(q.title,q.feedback,...q.options.map(o=>o[1]));
 for(const key of keys) assert.ok(app.translations[lang][key],`${lang}: ${key}`);
}
console.log('Section 10: actual full recovery controls on both models, AC/source separation, optimal scales/centres/trigger and automatic readings, rejected shortcuts, questions, reset and truthful all-ten completion passed.');

// Both instrument footers use the same lesson rules, with their own scope state.
let windowPractice, windowPanel, windowModel='oscilloscope';
const windowViews=['oscilloscope','oscilloscopePlus'].map(model=>({
 root:element(model+'Training'),check:element(model+'TrainingCheck'),observe:element(model+'TrainingObserve'),feedback:element(model+'TrainingFeedback'),
 getScope:()=>windowPractice[model]
}));
windowPanel=app.createScopeTrainingPanel({getPractice:()=>windowPractice,getScope:()=>windowPractice[windowModel],t:k=>app.translations.es[k],onChange:()=>windowPanel.render(),onOpen(){},onReset(){},windowViews});
for(const [index,view] of windowViews.entries()) {
 const model=index?'oscilloscopePlus':'oscilloscope';
 windowPractice=app.createPracticeState('scopeTraining');windowPanel.render();
 assert.equal(view.root.hidden,false);
 view.check.listeners.click();
 assert.equal(view.feedback.dataset.result,'incorrect');
 assert.equal(windowPractice.training.complete,false);
 windowPractice[model]=app.oscilloscope.pressChannel(windowPractice[model],2);
 windowPanel.render();
 assert.equal(view.feedback.dataset.result,'correct');
 assert.ok(view.feedback.textContent.includes(app.translations.es.trainingMissing),'correct setup still requires answers');
 assert.equal(windowPractice.training.complete,false);
 windowPractice.training.answers={channel:'ch1',disable:'hide'};view.check.listeners.click();
 assert.equal(view.feedback.dataset.result,'incorrect');
 windowPractice.training.answers.channel='ch2';view.check.listeners.click();
 assert.equal(windowPractice.training.complete,true);
 assert.equal(view.feedback.dataset.result,'correct');
 assert.ok(view.feedback.textContent.includes(app.translations.es.trainingCongratulations));
 windowPractice=training.createSectionState(3);windowPanel.render();
 assert.equal(view.feedback.textContent,'','new attempt clears the previous result');
 assert.equal(view.observe.hidden,false);
 windowPractice[model].channels[2].coupling='AC';view.observe.listeners.click();
 assert.equal(windowPractice.training.dcObserved,false);
 assert.equal(view.feedback.dataset.result,'incorrect');
 windowPractice[model].channels[2].coupling='DC';view.observe.listeners.click();
 assert.equal(windowPractice.training.dcObserved,true);
 assert.equal(view.feedback.dataset.result,'correct');
 assert.equal(view.feedback.textContent,app.translations.es.training4DCRecorded);
 assert.equal(view.observe.disabled,true);
 for(const [section,label] of [[4,'training5ObservePeriod'],[5,'training6ObserveCentre'],[6,'training7ObserveRising'],[7,'training8ObservePeriod']]) {
  windowPractice=training.createSectionState(section);windowPanel.render();
  assert.equal(view.observe.textContent,app.translations.es[label]);
 }
 windowPractice=app.createPracticeState('rc');windowPanel.render();assert.equal(view.root.hidden,true);
}
console.log('Instrument lesson footers: both scopes, correct/incorrect settings and answers, completion, DC milestone recording/rejection, all observation actions, attempt reset and non-training hiding passed.');


// A recorded intermediate target must disappear, including after the final check.
const recordingCases=[
 {section:3,id:'trainingDCObserve',flag:'dcObserved',prepare:s=>{},finish:s=>{s.channels[2].coupling='AC';s.channels[2].voltsPerDivision=.05;}},
 {section:4,id:'trainingPeriodObserve',flag:'periodObserved',prepare:s=>{s.timePerDivision=.0001;},finish:s=>{s.timePerDivision=.0005;}},
 {section:5,id:'trainingHorizontalCentreObserve',flag:'horizontalCenterObserved',prepare:s=>{s.horizontalPositionDivisions=0;},finish:s=>{s.horizontalPositionDivisions=-2;}},
 {section:6,id:'trainingTriggerObserve',flag:'triggerRisingObserved',prepare:s=>{s.trigger={...s.trigger,source:2,level:0};},finish:s=>{s.trigger.slope='falling';}},
 {section:7,id:'trainingCursorPeriodObserve',flag:'cursorPeriodObserved',prepare:s=>{s.cursorsEnabled=true;s.cursors={...s.cursors,mode:'Manual',type:'X',source:2,positionA:.5,positionB:11/12};},finish:s=>{s.cursors={...s.cursors,type:'Y',positionYA:.125,positionYB:.875};}}
];
for(const model of ['oscilloscope','oscilloscopePlus']) for(const surface of ['main','window']) for(const record of recordingCases) {
 windowModel=model;
 const view=windowViews[model==='oscilloscope'?0:1];
 windowPractice=training.createSectionState(record.section);
 record.prepare(windowPractice[model]);windowPanel.render();
 assert.equal(element(record.id).hidden,false);
 assert.equal(view.observe.hidden,false);
 (surface==='main'?element(record.id):view.observe).listeners.click();
 assert.equal(windowPractice.training[record.flag],true,`${model}/${surface}/${record.section}: record accepted`);
 const assertNoRecording=()=>{
  for(const item of recordingCases) assert.equal(element(item.id).hidden,true,`${model}/${surface}/${record.section}: no earlier recording should reappear (${item.id})`);
  for(const item of windowViews) assert.equal(item.observe.hidden,true,'both scope windows hide the completed recording');
 };
 assertNoRecording();
 record.finish(windowPractice[model]);
 (surface==='main'?element('trainingCheck'):view.check).listeners.click();
 assert.equal(windowPractice.training.complete,false,'missing answers cannot complete the section');assertNoRecording();
 windowPractice.training.answers=Object.fromEntries(training.steps[record.section].questions.map(q=>[q.id,q.answer]));
 (surface==='main'?element('trainingCheck'):view.check).listeners.click();
 assert.equal(windowPractice.training.complete,true,'final setup and answers qualify');assertNoRecording();
 view.check.listeners.click();assertNoRecording();
 windowPractice=training.selectSection(windowPractice,0);
 windowPractice=training.selectSection(windowPractice,record.section);windowPanel.render();assertNoRecording();
 windowPractice=training.restartSection(windowPractice);windowPanel.render();
 assert.equal(element(record.id).hidden,false,'only repeating the section restores its initial recording');
 assert.equal(view.observe.hidden,false);
}
console.log('Recording sequence: all five staged sections, both scopes, main/window registration, final checks with missing/correct answers, repeated checks, saved revisits and explicit repeat passed.');
