'use strict';
(() => {
  const app=window.InstrumentLab;
  // DG800 datasheet p.7: typical square rise/fall <=9 ns at 1 Vpp, 1 kHz.
  // This equivalent one-pole profile extrapolates that reference to other settings.
  app.generatorModels={
    ideal:Object.freeze({name:'Ideal source',outputBandwidthHz:0}),
    dg822:Object.freeze({name:'Rigol DG822',outputBandwidthHz:Math.log(9)/(2*Math.PI*9e-9)})
  };
  const cache=new Map();
  app.generatorOutput=(settings,channel=1)=>{
    if(![1,2].includes(channel))throw new RangeError('Unknown generator channel.');
    const modelId=settings.modelId || 'ideal',model=app.generatorModels[modelId];
    if(!model || !Number.isFinite(model.outputBandwidthHz) || model.outputBandwidthHz<0)throw new RangeError('Invalid generator output model.');
    const selected=channel===1?settings:(settings.channel2 || app.generatorDefaults.channel2);
    const generator={...selected,output1Enabled:channel===1?settings.output1Enabled!==false:settings.output2Enabled===true};
    const key=JSON.stringify([modelId,model.outputBandwidthHz,channel,generator.frequency,generator.amplitudeVpp,generator.offset,generator.waveform,generator.output1Enabled]);
    if(cache.has(key))return cache.get(key);
    const output=app.signalModels.firstOrderSource(generator,model.outputBandwidthHz>0?1/(2*Math.PI*model.outputBandwidthHz):0);
    // Bound caching across edits while retaining independent channel/model profiles.
    if(cache.size>=8)cache.delete(cache.keys().next().value);
    const result={...output,modelId,outputBandwidthHz:model.outputBandwidthHz};
    cache.set(key,result);
    return result;
  };
})();
