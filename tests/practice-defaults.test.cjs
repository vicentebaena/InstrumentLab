'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const elements = new Map();
const element = id => {
  if (!elements.has(id)) elements.set(id, { value: '', listeners: {}, addEventListener(name, callback) { this.listeners[name] = callback; }, replaceChildren() {} });
  return elements.get(id);
};
const context = vm.createContext({ window: { InstrumentLabImages: { generator: '', scope: '', ds1104zplusPhoto: 'data:image/png;base64,photo-with-traces' } }, document: { getElementById: element, documentElement: {}, querySelectorAll: () => [] }, localStorage: { getItem: () => 'es', setItem() {} }, Option: function() {} });
for (const file of ['circuits.js','signal-models.js','generator-output.js', 'breadboard.js', 'logic.js', 'logic-practice.js', 'oscilloscope.js', 'oscilloscope-controller.js', 'translations.js', 'generator.js', 'generator-controller.js', 'dg822-panel.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../app', file), 'utf8'), context);
const app = context.window.InstrumentLab;
const expected = app.createPracticeState('rc');
assert.equal(expected.generator.frequency, 1000);
assert.equal(expected.generator.frequencyUnit, 'kHz');
assert.equal(expected.generator.offset, 1.5);
assert.equal(expected.generator.amplitudeVpp, 3);
assert.equal(expected.oscilloscope.channels[1].positionDivisions, -3);
assert.equal(expected.oscilloscope.channels[2].positionDivisions, -3);
for (const channel of [1, 2]) assert.equal(expected.oscilloscopePlus.channels[channel].positionDivisions, -3);
for (const channel of [3, 4]) assert.equal(expected.oscilloscopePlus.channels[channel].positionDivisions, 0);
assert.equal(expected.oscilloscope.horizontalPositionDivisions, 0);
assert.equal(expected.oscilloscope.trigger.source, 1);
assert.equal(expected.oscilloscope.trigger.level, 0);
assert.equal(expected.oscilloscope.trigger.slope, 'rising');
assert.equal(expected.oscilloscope.channels[1].probe, 1);
assert.equal(expected.oscilloscope.channels[2].probe, 1);
// Mutating a running practice must never overwrite the templates used by reset.
const changed = app.createPracticeState('rc');
changed.parameters.resistance = 5000;
changed.generator.waveform = 'sine';
changed.generator.channel2.frequency = 99;
changed.generator.selectedChannel = 2;
changed.oscilloscope.channels[1].visible = false;
changed.oscilloscopePlus.channels[3].visible = true;
changed.oscilloscopePlus.channels[4].positionDivisions = 2;
assert.deepEqual(app.createPracticeState('rc'), expected);
let generatorPanel, scopePanel, plusScopePanel, physicalProbes, menuResets = 0, plusScreenRenders = 0;
let openedChip=null;
app.createChipInfoPanel = () => ({render(){},open(id){openedChip=id;}});
app.createProbePanel = options => { physicalProbes = options; return { render() {}, open() {} }; };
app.DG822Panel.create = options => { generatorPanel = options.controller; return { render() {}, reset() { menuResets++; } }; };
app.DS1102EPanel = { create(options) { scopePanel = options.controller; return { render() {}, renderScreen() {} }; } };
app.DS1104ZPlusPanel = { create(options) { plusScopePanel = options.controller; return { render() {}, renderScreen() { plusScreenRenders++; } }; } };
vm.runInContext(fs.readFileSync(path.join(__dirname, '../app/main.js'), 'utf8'), context);
const dirtyInstruments = () => {
  generatorPanel.actions.channel(1);
  physicalProbes.onToggle(1); physicalProbes.onToggle(2);
  generatorPanel.actions.waveform('sine');
  generatorPanel.actions.parameter('frequency', 42, 'Hz');
  generatorPanel.actions.parameter('amplitude', 7, 'Vrms');
  generatorPanel.actions.parameter('offset', 1500, 'mVdc');
  generatorPanel.actions.output(1); generatorPanel.actions.output(2);
  generatorPanel.actions.channel(2);
  generatorPanel.actions.waveform('sine');
  generatorPanel.actions.parameter('frequency', 19, 'MHz');
  generatorPanel.actions.parameter('amplitude', 2, 'Vrms');
  assert.equal(element('generatorFrequency').textContent, '42 Hz');
  scopePanel.actions.triggerLevel(1);
  scopePanel.actions.triggerMenu(); scopePanel.actions.submenu('triggerSource'); scopePanel.actions.submenuStep(1); scopePanel.actions.submenuConfirm();
  scopePanel.actions.submenu('triggerSlope'); scopePanel.actions.submenuStep(1); scopePanel.actions.submenuConfirm();
  scopePanel.actions.horizontalPosition(1); scopePanel.actions.position(1); scopePanel.actions.scale(-1); scopePanel.actions.timeScale(1);
  scopePanel.actions.channel(2); scopePanel.actions.channel(2);
  scopePanel.actions.channel(1); scopePanel.actions.submenu('probe'); scopePanel.actions.submenuStep(1); scopePanel.actions.submenuConfirm();
};
dirtyInstruments();
element('resetCircuit').listeners.click();
assert.equal(physicalProbes.getProbes()[1], 1); assert.equal(physicalProbes.getProbes()[2], 1);
assert.deepEqual(generatorPanel.getSettings(), expected.generator);
assert.deepEqual(scopePanel.getSettings(), expected.oscilloscope);
assert.equal(context.document.documentElement.lang, 'es');
assert.equal(menuResets, 1);
// A second synthetic practice proves reset reads active practice defaults, not RC globals.
app.circuits.other = { ...app.circuits.rc, defaults: { resistance: 2200, capacitance: 47e-9 }, instrumentDefaults: {
  generator: { waveform: 'sine', frequency: 2000, amplitudeVpp: 4, offset: .2, output1Enabled: false, output2Enabled: true, frequencyUnit: 'Hz' },
  oscilloscope: { timePerDivision: 1e-3, selectedChannel: 2, channels: { 1: { visible: false }, 2: { voltsPerDivision: 2, positionDivisions: -1 } } }
} };
element('circuit').listeners.change({ target: { value: 'other' } });
const other = app.createPracticeState('other');
assert.deepEqual(generatorPanel.getSettings(), other.generator);
assert.deepEqual(scopePanel.getSettings(), other.oscilloscope);
assert.ok(element('diagram').innerHTML.includes('R = 2,2 kΩ'));
dirtyInstruments();
element('resetCircuit').listeners.click();
assert.equal(physicalProbes.getProbes()[1], 1); assert.equal(physicalProbes.getProbes()[2], 1);
assert.deepEqual(generatorPanel.getSettings(), other.generator);
assert.deepEqual(scopePanel.getSettings(), other.oscilloscope);
assert.equal(context.document.documentElement.lang, 'es');
assert.equal(app.circuits.other.instrumentDefaults.oscilloscope.channels[2].positionDivisions, -1);
assert.equal(app.circuits.rc.instrumentDefaults.oscilloscope.channels[1].visible, true);
console.log('Initial state, full instrument reset, independent templates, practice switching and active-practice defaults passed.');

// The physical AUTO key uses the same active-practice restoration as the page button.
dirtyInstruments();
scopePanel.actions.auto();
assert.deepEqual(generatorPanel.getSettings(), other.generator);
assert.deepEqual(scopePanel.getSettings(), other.oscilloscope);
assert.equal(context.document.documentElement.lang, 'es');
element('circuit').listeners.change({ target: { value: 'rc' } });
dirtyInstruments();
scopePanel.actions.auto();
assert.deepEqual(generatorPanel.getSettings(), expected.generator);
assert.deepEqual(scopePanel.getSettings(), expected.oscilloscope);
console.log('AUTO restores the complete active-practice defaults, for RC and a different practice.');

// Selecting the visual-only model preserves the experiment and survives reset/language changes.
const savedScope = JSON.stringify(scopePanel.getSettings());
const savedGenerator = JSON.stringify(generatorPanel.getSettings());
element('scopeModel').listeners.change({ target: { value: 'ds1104zplus' } });
assert.ok(element('diagram').innerHTML.includes('data-instrument="ds1104zplus"'));
assert.ok(element('diagram').innerHTML.includes('Abrir Rigol DS1104Z Plus'));
assert.ok(element('diagram').innerHTML.includes('href="data:image/png;base64,photo-with-traces"'));
assert.equal(JSON.stringify(scopePanel.getSettings()), savedScope);
assert.equal(JSON.stringify(generatorPanel.getSettings()), savedGenerator);
element('resetCircuit').listeners.click();
assert.equal(element('scopeModel').value, 'ds1104zplus');
element('language').listeners.change({ target: { value: 'en' } });
assert.equal(element('scopeModel').value, 'ds1104zplus');
assert.ok(element('diagram').innerHTML.includes('Open Rigol DS1104Z Plus'));
element('scopeModel').listeners.change({ target: { value: 'ds1102e' } });
assert.ok(element('diagram').innerHTML.includes('data-instrument="ds1102e"'));

// The page must drive the selected model's free-run loop, not the old model's trigger.
const frames = new Map(); let frameId = 0;
context.window.requestAnimationFrame = callback => { const id = ++frameId; frames.set(id, callback); return id; };
context.window.cancelAnimationFrame = id => frames.delete(id);
element('resetCircuit').listeners.click();
assert.equal(plusScopePanel.getSettings().trigger.source, 1);
plusScopePanel.actions.channel(1);
plusScopePanel.actions.submenu('coupling');
plusScopePanel.actions.submenuStep(1); plusScopePanel.actions.submenuStep(1); plusScopePanel.actions.submenuConfirm();
assert.equal(plusScopePanel.getSettings().channels[1].coupling, 'GND');
assert.equal(plusScopePanel.getAcquisition().locked, false);
assert.equal(scopePanel.getAcquisition().locked, true);
element('scopeModel').listeners.change({ target: { value: 'ds1104zplus' } });
assert.equal(frames.size, 1, 'unlocked Plus schedules an animation frame');
const beforeDrift = plusScopePanel.getDisplay();
const oldModelDisplay = scopePanel.getDisplay();
const beforeRenders = plusScreenRenders;
const tickFrame = time => { const [id, callback] = frames.entries().next().value; frames.delete(id); callback(time); };
tickFrame(1000); tickFrame(1060);
assert.ok(plusScreenRenders > beforeRenders, 'Plus preview is refreshed each bounded animation step');
assert.notEqual(plusScopePanel.getDisplay(), beforeDrift, 'CH2 drifts when trigger CH1 is grounded');
assert.equal(scopePanel.getDisplay(), oldModelDisplay, 'the other model does not animate');
plusScopePanel.actions.submenu('coupling');
plusScopePanel.actions.submenuStep(-1); plusScopePanel.actions.submenuStep(-1); plusScopePanel.actions.submenuConfirm();
assert.equal(plusScopePanel.getAcquisition().locked, true);
assert.equal(frames.size, 1, 'locked acquisition still animates internal noise');
plusScopePanel.actions.runStop();
assert.equal(frames.size, 0, 'STOP freezes noise and cancels animation');

// The real logic practice replaces RC content, chooses Plus and survives language/reset.
element('circuit').listeners.change({target:{value:'logicDelay'}});
assert.equal(element('scopeModel').value,'ds1104zplus');
assert.equal(generatorPanel.getSettings().frequency,100000);
assert.equal(plusScopePanel.getSettings().oneKey.measurements[0].parameter,'DelayRise');
assert.equal(scopePanel.getSettings().measurements[0].parameter,'DelayRise');
assert.equal(scopePanel.getSettings().measureEnabled,true);
assert.equal(plusScopePanel.getSettings().timePerDivision,100e-9);
assert.ok(element('diagram').innerHTML.includes('CD4001BE'));
assert.ok(!/data-parameter=|condensador|capacitor/.test(element('diagram').innerHTML));
assert.equal(element('practiceOutputLabel').textContent,'CH2 · Output S');
assert.equal(element('tau').textContent,'250 ns');
const logicGenerator=JSON.stringify(generatorPanel.getSettings());
element('language').listeners.change({target:{value:'es'}});
assert.equal(JSON.stringify(generatorPanel.getSettings()),logicGenerator);
assert.equal(element('practiceOutputLabel').textContent,'CH2 · Salida S');
generatorPanel.actions.channel(1);
generatorPanel.actions.parameter('frequency',50,'kHz');
assert.equal(plusScopePanel.getSettings().timePerDivision,100e-9);
element('resetCircuit').listeners.click();
assert.equal(generatorPanel.getSettings().frequency,100000);
assert.equal(plusScopePanel.getSettings().oneKey.measurements[0].parameter,'DelayRise');
assert.equal(scopePanel.getSettings().measurements[0].parameter,'DelayRise');
assert.equal(scopePanel.getSettings().measureEnabled,true);
assert.equal(plusScopePanel.getSettings().timePerDivision,100e-9);
element('circuit').listeners.change({target:{value:'rc'}});
assert.equal(element('scopeModel').value,'ds1102e');
assert.equal(generatorPanel.getSettings().frequency,1000);
assert.equal(element('practiceOutputLabel').textContent,'CH2 · Tensión del condensador');
assert.ok(element('diagram').innerHTML.includes('data-parameter="resistance"'));
console.log('Real practice selector: independent RC/logic content, generator/scales, language and reset passed.');

// Opening the chip reference by mouse/keyboard never resets the experiment.
element('circuit').listeners.change({target:{value:'logicDelay'}});
const generatorBeforeChip=JSON.stringify(generatorPanel.getSettings());
const scopeBeforeChip=JSON.stringify(plusScopePanel.getSettings());
const chipTarget={closest:selector=>selector==='[data-chip]'?{dataset:{chip:'cd4001be'}}:null};
element('diagram').listeners.click({target:chipTarget});assert.equal(openedChip,'cd4001be');
for(const key of ['Enter',' ']){
 openedChip=null;let prevented=false;
 element('diagram').listeners.keydown({target:chipTarget,key,preventDefault(){prevented=true;}});
 assert.equal(openedChip,'cd4001be');assert.equal(prevented,true);
}
assert.equal(JSON.stringify(generatorPanel.getSettings()),generatorBeforeChip);
assert.equal(JSON.stringify(plusScopePanel.getSettings()),scopeBeforeChip);
