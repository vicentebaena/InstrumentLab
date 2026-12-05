'use strict';
(() => {
// Circuit definitions own their parameters, fixed wiring and diagram renderer.
let rcResponseKey,rcResponse;
function rcSignals(parameters,generator) {
  const app=window.InstrumentLab;
  const key=JSON.stringify([parameters.resistance,parameters.capacitance,generator.frequency,generator.amplitudeVpp,generator.offset,generator.waveform,generator.output1Enabled,generator.modelId,app.generatorModels[generator.modelId || 'ideal']?.outputBandwidthHz]);
  if(rcResponseKey===key)return rcResponse;
  const input=app.generatorOutput(generator);
  const tau=parameters.resistance*parameters.capacitance;
  let output;
  if(!(input.outputBandwidthHz>0))output=app.signalModels.firstOrderSource(generator,tau);
  else {
    const source={sample:time=>({input:input.sample(time),output:input.sample(time)}),range:()=>({input:input.range,output:input.range}),sampleTimes:(start,duration)=>input.sampleTimes(start,duration)};
    const filtered=app.signalModels.bandwidthResponse(source,{},generator,1/(2*Math.PI*tau));
    output={sample:time=>filtered.sample(time,1),range:filtered.range(1),mean:input.mean,
      crossing:(level,slope)=>app.signalModels.findCrossing(1/generator.frequency,time=>filtered.sample(time,1),level,slope)};
  }
  rcResponseKey=key;rcResponse={input,output};return rcResponse;
}
window.InstrumentLab = {
  circuits: {
    rc: {
      titleKey: 'rcTitle',
      defaults: { resistance: 1000, capacitance: 100e-9 },
      instrumentDefaults: {
        probes: { 1: 1, 2: 1 },
        generator: {
          waveform: 'square', frequency: 1000, offset: 1.5, amplitudeVpp: 3,
          output1Enabled: true, output2Enabled: false,
          frequencyUnit: 'kHz', amplitudeUnit: 'Vpp', offsetUnit: 'Vdc'
        },
        oscilloscope: {
          trigger: { source: 1, level: 0, slope: 'rising', showLevel: false },
          timePerDivision: 200e-6, horizontalPositionDivisions: 0, selectedChannel: 1, menuChannel: null,
          channels: {
            1: { visible: true, voltsPerDivision: 0.5, positionDivisions: -3, coupling: 'DC', probe: 1 },
            2: { visible: true, voltsPerDivision: 0.5, positionDivisions: -3, coupling: 'DC', probe: 1 },
            3: { visible: false, positionDivisions: 0 },
            4: { visible: false, positionDivisions: 0 }
          }
        }
      },
      parameters: {
        resistance: { labelKey: 'resistance', unit: 'kΩ', scale: 1000, min: 0.001, max: 10000 },
        capacitance: { labelKey: 'capacitance', unit: 'nF', scale: 1e-9, min: 0.001, max: 1000000 }
      },
      connections: { generator: ['input', 'ground'], ch1: ['input', 'ground'], ch2: ['output', 'ground'] },
      characteristics({ resistance, capacitance }) {
        const tau = resistance * capacitance;
        return { tau, cutoff: 1 / (2 * Math.PI * tau) };
      },
      range(parameters,generator) {
        const response=rcSignals(parameters,generator);
        return {input:response.input.range,output:response.output.range};
      },
      triggerCrossing(parameters,generator,channel,level,slope='rising') {
        return rcSignals(parameters,generator)[channel===1?'input':'output'].crossing(level,slope);
      },
      sampleTimes(start,duration,parameters,generator) {
        return rcSignals(parameters,generator).input.sampleTimes(start,duration);
      },
      mean(parameters, generator) {
        const mean = generator.output1Enabled === false ? 0 : generator.offset;
        return { input: mean, output: mean };
      },
      // The circuit is driven by the generator's actual filtered terminal voltage.
      sample(time,parameters,generator) {
        const response=rcSignals(parameters,generator);
        return {input:response.input.sample(time),output:response.output.sample(time)};
      },
      diagram({ resistanceLabel, capacitanceLabel, probes = {}, scopeModel = null }, t) {
        scopeModel ||= { id: 'ds1102e', name: 'Rigol DS1102E', image: window.InstrumentLabImages.scope, openLabel: t('openRigolScope') };
        return `<svg viewBox="0 -75 940 555" role="group" aria-labelledby="diagramTitle diagramDescription">
          <title id="diagramTitle">${t('rcTitle')}</title><desc id="diagramDescription">${t('diagramDescription')}</desc>
          <defs><pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#21363b"/></pattern></defs>
          <rect y="-75" width="940" height="555" fill="url(#dots)"/>
          <g fill="none" stroke="#afc4c5" stroke-width="3" stroke-linejoin="round">
            <path d="M190 320H275V205H395 M505 205H710V285 M710 310V400H175V345 M710 400V421 M688 421H732 M695 431H725 M704 441H716"/>
            <rect x="395" y="189" width="110" height="32" fill="#11272c"><title>${t('resistance')}: ${resistanceLabel}</title></rect>
            <path d="M679 285H741 M679 310H741" stroke-width="5"><title>${t('capacitance')}: ${capacitanceLabel}</title></path>
          </g>
          <g fill="none" stroke-width="2.5" stroke-dasharray="7 6" stroke-linejoin="round">
            <path d="M325 177V160H562V116" stroke="#f4d35e"/>
            <path d="M655 177V160H587V116" stroke="#6ecbff"/>
          </g>
          ${window.InstrumentLab.renderProbeConnection({channel:1,x:325,y:205,color:'#f4d35e',factor:probes[1] ?? 1},t)}
          ${window.InstrumentLab.renderProbeConnection({channel:2,x:655,y:205,color:'#6ecbff',factor:probes[2] ?? 1},t)}
          <g class="instrument-target" data-instrument="dg822" role="button" tabindex="0" aria-haspopup="dialog" aria-label="${t('openDg822')}">
            <title>${t('generator')} · Rigol DG822</title>
            <image href="${window.InstrumentLabImages.generator}" x="35" y="238" width="220" height="110" preserveAspectRatio="xMidYMid meet" aria-hidden="true"/>
            <rect class="instrument-focus" x="31" y="234" width="228" height="118" rx="6" fill="transparent" stroke="transparent"/>
          </g>
          <g class="instrument-target" data-instrument="${scopeModel.id}" role="button" tabindex="0" aria-haspopup="dialog" aria-label="${scopeModel.openLabel}">
            <title>${t('scope')} · ${scopeModel.name}</title>
            <image href="${scopeModel.image}" x="410" y="15" width="230" height="120" preserveAspectRatio="xMidYMid meet" aria-hidden="true"/>
            <rect class="instrument-focus" x="406" y="11" width="238" height="128" rx="6" fill="transparent" stroke="transparent"/>
          </g>
          <g fill="#eef8f6" text-anchor="middle" font-family="system-ui,sans-serif" font-size="20">
            <text x="450" y="251" class="editable-value" data-parameter="resistance" role="button" tabindex="0" aria-haspopup="dialog" aria-label="${t('editResistance')}: ${resistanceLabel}"><title>${t('resistance')}: ${resistanceLabel}</title>R = ${resistanceLabel}</text><text x="810" y="304" class="editable-value" data-parameter="capacitance" role="button" tabindex="0" aria-haspopup="dialog" aria-label="${t('editCapacitance')}: ${capacitanceLabel}"><title>${t('capacitance')}: ${capacitanceLabel}</title>C = ${capacitanceLabel}</text>
            <text x="145" y="220" fill="#48d6c8">${t('generator')}</text>
            <text id="scopeModelLabel" x="525" y="-52" fill="#48d6c8">${t('scope')}</text>
          </g>
          <g font-family="system-ui,sans-serif" font-size="17">
            <text x="305" y="145" text-anchor="end" fill="#f4d35e">CH1 · ${t('input')}</text>
            <text x="675" y="145" text-anchor="start" fill="#6ecbff">CH2 · ${t('capacitor')}</text>
            <text x="470" y="468" text-anchor="middle" fill="#a7bbb7" font-size="16">${t('fixedDiagram')}</text>
          </g>
        </svg>`;
      }
    }
  },
  // Shared physical-probe drawing. A separate ground lead never carries the signal.
  renderProbeConnection({channel,x,y,color,factor=1,groundPath,groundEnd},t) {
    const ground = groundPath || `M${x+6} ${y-23}H${x+40}V${y-19} M${x+30} ${y-19}H${x+50} M${x+34} ${y-14}H${x+46} M${x+38} ${y-9}H${x+42}`;
    return `<g class="probe-connection" data-probe-channel="${channel}" stroke-linejoin="round">
      <g class="probe-ground-lead"><title>CH${channel} · ${t('ground')}</title><path d="${ground}" fill="none" stroke="#afc4c5" stroke-width="2.5"/>${groundEnd ? `<circle cx="${groundEnd[0]}" cy="${groundEnd[1]}" r="4" fill="#afc4c5" stroke="#142b31" stroke-width="1.5"/>` : ''}</g>
      <g class="probe-target" data-probe="${channel}" role="button" tabindex="0" aria-haspopup="dialog" aria-label="${t('openProbe').replace('{channel}',channel)}" style="color:${color}">
        <title>${t('physicalProbe').replace('{channel}',channel)} · X${factor}</title>
        <rect x="${x-14}" y="${y-36}" width="28" height="36" fill="transparent"/>
        <rect class="probe-tip" x="${x-6}" y="${y-28}" width="12" height="18" rx="3" fill="#142b31" stroke="${color}" stroke-width="2.5"/>
        <rect x="${x-14-(factor === 10 ? 36 : 26)}" y="${y-27}" width="${factor === 10 ? 36 : 26}" height="19" rx="3" fill="#142b31"/>
        <text x="${x-18}" y="${y-13}" text-anchor="end" fill="${color}" font-family="system-ui,sans-serif" font-size="16">X${factor}</text>
      </g>
      <path d="M${x} ${y-10}V${y}" fill="none" stroke="${color}" stroke-width="2.5"/>
      <circle cx="${x}" cy="${y}" r="6" fill="${color}"/>
    </g>`;
  },
  generatorDefaults: {
    waveform: 'square', frequency: 1000, offset: 0, amplitudeVpp: 2,
    output1Enabled: true, output2Enabled: false, selectedChannel: 1,
    channel2: { waveform: 'square', frequency: 1000, offset: 0, amplitudeVpp: 2, frequencyUnit: 'kHz', amplitudeUnit: 'Vpp', offsetUnit: 'Vdc' }
  },
  createPracticeState(circuitId) {
    const circuit = this.circuits[circuitId];
    if (!circuit) throw new RangeError('Unknown practice.');
    const practice = {
      circuitId,
      parameters: { ...circuit.defaults },
      probes: { 1: 1, 2: 1, ...circuit.instrumentDefaults?.probes },
      generator: { ...this.generatorDefaults, modelId:'dg822', ...circuit.instrumentDefaults?.generator,
        channel2: { ...this.generatorDefaults.channel2, ...circuit.instrumentDefaults?.generator?.channel2 } },
      oscilloscope: this.oscilloscope.createState({ ...circuit.instrumentDefaults?.oscilloscope, bandwidthHz: 100e6, noiseRms: 0.0006 }),
      oscilloscopePlus: this.oscilloscope.createState({ ...circuit.instrumentDefaults?.oscilloscope, ...circuit.instrumentDefaults?.oscilloscopePlus, bandwidthHz: 100e6, noiseRms: 0.0005 }, 4)
    };
    if (circuit.training) practice.training = circuit.training.createProgress();
    if (circuit.initialTransitionCursors) {
      for (const model of ['oscilloscope', 'oscilloscopePlus']) {
        practice[model] = this.oscilloscope.placeTransitionCursors(circuit, practice.parameters,
          practice.generator, practice[model], practice.probes, circuit.initialTransitionCursors);
      }
    }
    return practice;
  }
};

})();
