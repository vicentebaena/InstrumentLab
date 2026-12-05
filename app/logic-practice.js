'use strict';
(() => {
  const app = window.InstrumentLab;
  function createLogicPractice({device,fast=false,titleKey='logicTitle',descriptionKey='logicDescription',observationKey='logicObserve'}) {
    // Seven DIP columns plus margins for jumpers; no raster board image.
    const board = app.breadboard.create({columns:13, x:355, dipStartColumn:3});
    // Free holes in the same five-contact strips as the corresponding DIP pins.
    const cdWires = [
      {from:['h',3],to:['top+',3],color:'#db4c4c',label:'14 · VDD = +5 V'},
      {from:['b',9],to:['bottom-',9],color:'#485563',label:'7 · VSS = 0 V'},
      {from:['a',4],to:['bottom-',4],color:'#485563',label:'2 · B = 0 V'},
      {from:['b',7],to:['bottom+',7],color:'#db4c4c',label:'5 · C = +5 V'},
      {from:['a',8],to:['bottom-',8],color:'#485563',label:'6 · D = 0 V'},
      {from:['h',4],to:['top-',4],color:'#485563',label:'13 · unused input = 0 V'},
      {from:['i',5],to:['top-',5],color:'#485563',label:'12 · unused input = 0 V'},
      {from:['d',5],to:['g',9],via:[[435,445],[560,445],[560,354]],color:'#b887ed',label:'3 → 8 · X'},
      {from:['c',6],to:['g',8],via:[[455,458],[585,458],[585,332],[495,332]],color:'#e4a957',label:'4 → 9 · Y'},
      {from:['top+',1],to:['bottom+',1],via:[[315,250],[315,520]],color:'#db4c4c',label:'+5 V'},
      {from:['top-',2],to:['bottom-',2],via:[[305,270],[305,540]],color:'#485563',label:'0 V'}
    ];
    // HC02 output 1 / inputs 2,3 differ from the CD4001 pinout. Pin 13 is an unused output.
    const wires=fast?[
      {from:['h',3],to:['top+',3],color:'#db4c4c',label:'14 · VCC = +4.5 V'},
      {from:['b',9],to:['bottom-',9],color:'#485563',label:'7 · GND = 0 V'},
      {from:['a',5],to:['bottom-',5],color:'#485563',label:'3 · B = 0 V'},
      {from:['b',7],to:['bottom+',7],color:'#db4c4c',label:'5 · C = +4.5 V'},
      {from:['a',8],to:['bottom-',8],color:'#485563',label:'6 · D = 0 V'},
      {from:['h',6],to:['top-',6],color:'#485563',label:'11 · unused input = 0 V'},
      {from:['i',5],to:['top-',5],color:'#485563',label:'12 · unused input = 0 V'},
      {from:['d',3],to:['g',9],via:[[395,445],[560,445],[560,354]],color:'#b887ed',label:'1 → 8 · X'},
      {from:['c',6],to:['g',8],via:[[455,458],[585,458],[585,332],[495,332]],color:'#e4a957',label:'4 → 9 · Y'},
      {from:['top+',1],to:['bottom+',1],via:[[315,250],[315,520]],color:'#db4c4c',label:'+4.5 V'},
      {from:['top-',2],to:['bottom-',2],via:[[305,270],[305,540]],color:'#485563',label:'0 V'}
    ]:cdWires;
    const capacitors=fast?[{from:['top+',4],to:['top-',4],label:'100 nF',value:100e-9}]:[];
    let cacheKey, cachedSignals;
    function signals(generator) {
      const key=JSON.stringify([generator.frequency,generator.amplitudeVpp,generator.offset,generator.waveform,generator.output1Enabled,generator.modelId,app.generatorModels[generator.modelId || 'ideal'].outputBandwidthHz]);
      if (key !== cacheKey) {
        const input=app.logic.source(generator);
        const x=app.logic.nor(input,app.logic.constant(0),device);
        const y=app.logic.nor(app.logic.constant(device.supply),app.logic.constant(0),device);
        cachedSignals={input,output:app.logic.nor(x,y,device)};
        cacheKey=key;
      }
      return cachedSignals;
    }
    return {
      titleKey, descriptionKey, inputLabelKey:'logicInputChannel', outputLabelKey:'logicOutputChannel',
      delayNoteKey:fast?'logicHCDelayNote':'logicDelayNote',transitionNoteKey:fast?'logicHCTransitionNote':'logicTransitionNote',
      observationKey, preferredScope:'ds1104zplus',
      defaults:{}, parameters:{}, initialTransitionCursors:{channel:2,slope:'rising'},
      powerSupply:{model:'Rigol DP832',channels:{1:{voltage:0,enabled:false},2:{voltage:0,enabled:false},3:{voltage:device.supply,enabled:true}}},
      assembly:{board,device,wires,capacitors,inputPin:device.gates[0].inputs[0],outputPin:device.gates[2].output,startColumn:3},
      instrumentDefaults:{
        generator:{waveform:'square',frequency:100000,amplitudeVpp:device.supply,offset:device.supply/2,output1Enabled:true,output2Enabled:false,frequencyUnit:'kHz',amplitudeUnit:'Vpp',offsetUnit:'Vdc'},
        oscilloscope:{measureEnabled:true,measurements:[{channel:1,parameter:'DelayRise'},{channel:2,parameter:'Rise Time'},...(fast?[{channel:2,parameter:'Fall Time'}]:[])],measure:{source:1,time:'DelayRise'},timingJitter:{triggerRms:fast?.1e-9:.75e-9,delayRms:fast?.2e-9:1.5e-9},timePerDivision:10e-6,trigger:{source:1,level:device.supply/2,slope:'rising'},channels:{1:{voltsPerDivision:1,positionDivisions:-3},2:{voltsPerDivision:1,positionDivisions:-3}}},
        oscilloscopePlus:{oneKey:{kind:'time',page:2,measurements:[{channel:1,parameter:'DelayRise'},{channel:2,parameter:'Rise Time'},...(fast?[{channel:1,parameter:'DelayFall'},{channel:2,parameter:'Fall Time'}]:[])]},timePerDivision:fast?10e-9:100e-9,trigger:{source:1,level:device.supply/2,slope:'rising'},channels:{1:{voltsPerDivision:1,positionDivisions:-3},2:{voltsPerDivision:1,positionDivisions:-3}}}
      },
      connections:{generator:['A','ground'],ch1:['A','ground'],ch2:['S','ground']},
      characteristics(){return {delay:2*device.delayRise,transition:device.transitionRise};},
      sample(time,parameters,generator){const s=signals(generator);return {input:s.input.sample(time),output:s.output.sample(time)};},
      range(parameters,generator){const s=signals(generator);return {input:s.input.range,output:s.output.range};},
      mean(parameters,generator){const s=signals(generator);return {input:s.input.mean,output:s.output.mean};},
      triggerCrossing(parameters,generator,channel,level,slope){return signals(generator)[channel===1?'input':'output'].crossing(level,slope);},
      sampleTimes(start,duration,parameters,generator){
        const times=[], period=1/generator.frequency;
        for(const signal of Object.values(signals(generator))) {
          for(const slope of ['rising','falling']) for(const fraction of [.001,.1,.5,.9,.999]) {
            const crossing=signal.crossing(signal.range[0]+(signal.range[1]-signal.range[0])*fraction,slope);
            if(crossing===null) continue;
            for(let k=Math.ceil((start-crossing)/period); k<=Math.floor((start+duration-crossing)/period); k++) times.push(crossing+k*period);
          }
        }
        return times;
      },
      diagram({scopeModel,probes={}},t){
        const inputX=fast?415:395;
        const pinNames=fast?{1:'X',2:'A',3:'B',4:'Y',5:'C',6:'D',7:'GND',8:'X',9:'Y',10:'S',11:'0 V',12:'0 V',13:'Unused output',14:'VCC'}:{1:'A',2:'B',3:'X',4:'Y',5:'C',6:'D',7:'VSS',8:'X',9:'Y',10:'S',11:'Unused output',12:'0 V',13:'0 V',14:'VDD'};
        // Photographed BNC centres, mapped through each thumbnail's contain scaling.
        const scopePorts = scopeModel.id === 'ds1104zplus' ? [[540,113],[565,113]] : [[560,112],[583,112]];
        const instrument=(id,image,label,x,y,width,height)=>`<g class="instrument-target" data-instrument="${id}" role="button" tabindex="0" aria-haspopup="dialog" aria-label="${label}"><title>${label}</title><image href="${image}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid meet"/><rect class="instrument-focus" x="${x-4}" y="${y-4}" width="${width+8}" height="${height+8}" fill="transparent" stroke="transparent" rx="6"/></g>`;
        return `<svg viewBox="0 -75 940 730" role="group" aria-labelledby="logicDiagramTitle logicDiagramDescription" font-family="system-ui,sans-serif">
          <title id="logicDiagramTitle">${t(titleKey)}</title><desc id="logicDiagramDescription">${t(fast?'logicHCDiagramDescription':'logicDiagramDescription')}</desc>
          <g fill="#48d6c8" text-anchor="middle" font-size="20"><text x="145" y="-12">${t('generator')}</text><text id="scopeModelLabel" x="525" y="-52">${t('scope')}</text><text x="802" y="-12">${t('dcSupply')}</text></g>
          ${instrument('dg822',window.InstrumentLabImages.generator,t('openDg822'),35,20,220,110)}
          ${instrument(scopeModel.id,scopeModel.image,scopeModel.openLabel,410,15,230,120)}
          <g><title>Rigol DP832 · ${fast?t('logicHCSupply'):t('logicSupply')}</title><image href="${window.InstrumentLabImages.dp832}" x="712" y="10" width="180" height="125" preserveAspectRatio="xMidYMid meet"/><text x="825" y="157" fill="#a6babb" text-anchor="end" font-size="13">${fast?t('logicHCSupply'):t('logicSupply')}</text></g>
          ${board.render()}
          <g fill="none" stroke-linejoin="round" stroke-linecap="round">
            <path d="M839 112V225H575V250" stroke="#db4c4c" stroke-width="4"/><path d="M853 112V245H595V270" stroke="#88949e" stroke-width="4"/>
            <g class="generator-coax"><title>${t('generatorCoax')}</title>
              <path d="M185 99V190H240V438" stroke="#9aa5aa" stroke-width="9"/>
              <path d="M185 99V190H240V438" stroke="#202b31" stroke-width="6"/>
              <path d="M240 438H255V488H${inputX}" stroke="#db4c4c" stroke-width="4"/>
              <path d="M240 438V540H375" stroke="#afc4c5" stroke-width="3"/>
              <rect x="233" y="429" width="14" height="16" rx="3" fill="#26363d" stroke="#9aa5aa" stroke-width="1.5"/>
            </g>
            <path d="M${scopePorts[0][0]} ${scopePorts[0][1]}V180H275V450H${inputX}V460" stroke="#f4d35e" stroke-width="3" stroke-dasharray="6 4"/><path d="M${scopePorts[1][0]} ${scopePorts[1][1]}V195H475V308" stroke="#6ecbff" stroke-width="3" stroke-dasharray="6 4"/>

          </g>
          ${wires.map(wire=>board.wire(wire)).join('')}
          ${capacitors.map(item=>board.capacitor(item)).join('')}
          ${board.dip({name:device.name,componentId:device.id,openLabel:t('chipOpen').replace('{name}',device.name),startColumn:3,pinNames})}
          ${app.renderProbeConnection({channel:1,x:inputX,y:488,color:'#f4d35e',factor:probes[1] ?? 1,groundPath:`M${inputX+6} 465H${inputX+10}V540H${inputX}`,groundEnd:board.hole(['bottom-',fast?4:3])},t)}
          ${app.renderProbeConnection({channel:2,x:475,y:336,color:'#6ecbff',factor:probes[2] ?? 1,groundPath:'M481 313H495V270',groundEnd:board.hole(['top-',8])},t)}
          <g font-size="13" font-weight="600"><text x="${inputX+14}" y="493" fill="#30484b">A</text><text x="470" y="583" fill="#a6babb" text-anchor="middle">B = 0 V · C = +${device.supply} V · D = 0 V</text><text x="486" y="340" fill="#145c79">S</text></g>
          <text x="470" y="613" text-anchor="middle" fill="#edf5f3" font-size="19">S = (A ∨ B) ∧ (C ∨ D)</text>
          <text x="470" y="642" text-anchor="middle" fill="#a6babb" font-size="14">${t('logicWiring')}</text>
        </svg>`;
      }
    };
  }
  app.circuits.logicDelay=createLogicPractice({device:app.logic.devices.cd4001be});
  app.circuits.logicDelayHC02=createLogicPractice({device:app.logic.devices.sn74hc02n,fast:true,titleKey:'logicHCTitle',descriptionKey:'logicHCDescription',observationKey:'logicHCObserve'});
})();
