'use strict';
(() => {
  const constant = value => ({sample:()=>value,range:[value,value],mean:value,crossing:()=>null,sampleTimes:()=>[]});
  // Exact periodic response of one pole to an ideal symmetric square or sine.
  function firstOrderSource(generator,tau=0) {
    if(generator.output1Enabled===false) return constant(0);
    const {frequency,amplitudeVpp,offset,waveform='square'}=generator;
    const period=1/frequency,half=period/2,amplitude=amplitudeVpp/2;
    let sample,range,crossing;
    if(waveform==='sine') {
      const lag=Math.atan(2*Math.PI*frequency*tau),peak=amplitude/Math.hypot(1,2*Math.PI*frequency*tau);
      sample=time=>offset+peak*Math.sin(2*Math.PI*frequency*time-lag);
      range=[offset-peak,offset+peak];
      crossing=(level,slope)=>{
        const normalized=(level-offset)/peak;
        if(normalized < -1-1e-12 || normalized > 1+1e-12 || peak===0)return null;
        const angle=Math.asin(Math.max(-1,Math.min(1,normalized)));
        return ((slope==='falling'?Math.PI-angle:angle)+lag)*period/(2*Math.PI);
      };
    } else {
      const peak=tau>0?amplitude*Math.tanh(half/(2*tau)):amplitude;
      range=[offset-peak,offset+peak];
      sample=time=>{
        const phase=((time%period)+period)%period,high=phase<half,elapsed=high?phase:phase-half;
        if(!(tau>0))return offset+(high?amplitude:-amplitude);
        const change=(amplitude+peak)*-Math.expm1(-elapsed/tau);
        return offset+(high?-peak+change:peak-change);
      };
      crossing=(level,slope)=>{
        const target=level-offset;
        if(target < -peak-amplitude*1e-12 || target > peak+amplitude*1e-12 || peak===0)return null;
        const origin=slope==='falling'?half:0;
        if(!(tau>0))return origin;
        const effective=slope==='falling'?-target:target;
        if(effective<=-peak)return origin;
        if(effective>=peak)return origin+half;
        return origin+Math.max(0,Math.min(half,-tau*Math.log1p(-(effective+peak)/(amplitude+peak))));
      };
    }
    const sampleTimes=(start,duration)=>{
      const times=[];
      for(const slope of ['rising','falling'])for(const fraction of [.001,.01,.1,.5,.9,.99,.999]){
        const at=crossing(range[0]+(range[1]-range[0])*fraction,slope);
        if(at===null)continue;
        for(let k=Math.ceil((start-at)/period);k<=Math.floor((start+duration-at)/period);k++)times.push(at+k*period);
      }
      return times;
    };
    return {period,sample,range,crossing,sampleTimes,mean:offset};
  }
  function findCrossing(period,sample,level,slope='rising') {
    const polarity=slope==='falling'?-1:1;
    let previousTime=-period/4,previous=(sample(previousTime)-level)*polarity;
    for(let i=1;i<=2048;i++) {
      const time=-period/4+i*period/2048,value=(sample(time)-level)*polarity;
      if(previous<=0 && value>0) {
        let low=previousTime,high=time;
        for(let j=0;j<40;j++) {
          const middle=(low+high)/2;
          if((sample(middle)-level)*polarity<=0)low=middle;else high=middle;
        }
        return (low+high)/2;
      }
      previous=value;previousTime=time;
    }
    return null;
  }
  // Causal one-pole analog front end. Cached periodic steady state, independent of
  // acquisition noise/jitter and display scales. Linear source segments are integrated
  // exactly; adaptive subdivision resolves curved sources without a sample-rate model.
  const bandwidthCache = new WeakMap();
  function bandwidthResponse(circuit, parameters, generator, bandwidthHz) {
    if (!(bandwidthHz > 0) || !Number.isFinite(bandwidthHz)) return null;
    const signature = JSON.stringify([parameters, generator, bandwidthHz, window.InstrumentLab.generatorModels?.[generator.modelId]?.outputBandwidthHz]);
    const cached = bandwidthCache.get(circuit);
    if (cached?.signature === signature) return cached.response;
    const period = 1 / generator.frequency, tau = 1 / (2 * Math.PI * bandwidthHz);
    const anchors = new Set(Array.from({length:129}, (_,i) => i*period/128));
    const epsilon = period * 1e-10;
    // Resolve the original ideal square source used by the RC practice as well.
    if (generator.waveform === 'square') for (const edge of [0,period/2,period]) {
      for (const offset of [-epsilon,0,epsilon]) if (edge+offset>=0 && edge+offset<=period) anchors.add(edge+offset);
    }
    for (const time of circuit.sampleTimes?.(0,period,parameters,generator) ?? []) if (time>=0 && time<=period) anchors.add(time);
    const sorted = [...anchors].sort((a,b)=>a-b);
    const advance = (previous,x0,x1,dt) => {
      if (!(dt>0)) return previous;
      const ratio = dt/tau, loss = -Math.expm1(-ratio);
      // Avoid cancellation when a segment is much shorter than the filter constant.
      const ramp = ratio<1e-3 ? tau*ratio*ratio*(.5-ratio/6+ratio*ratio/24) : dt-tau*loss;
      return previous+(x0-previous)*loss+(x1-x0)/dt*ramp;
    };
    const tables = ['input','output'].map(key => {
      const raw = time => circuit.sample(time,parameters,generator)[key];
      const bounds = circuit.range?.(parameters,generator)?.[key];
      const tolerance = Math.max(1e-10, (bounds ? bounds[1]-bounds[0] : generator.amplitudeVpp)*1e-5);
      const times=[0], values=[raw(0)];
      function refine(a,va,b,vb,depth) {
        const middle=(a+b)/2, vm=raw(middle);
        const error=Math.max(Math.abs(vm-(va+vb)/2),Math.abs(raw((3*a+b)/4)-(3*va+vb)/4),Math.abs(raw((a+3*b)/4)-(va+3*vb)/4));
        if(error>tolerance && depth<18 && middle>a && middle<b) {
          refine(a,va,middle,vm,depth+1);refine(middle,vm,b,vb,depth+1);
        } else {times.push(b);values.push(vb);}
      }
      for(let i=1;i<sorted.length;i++) refine(sorted[i-1],raw(sorted[i-1]),sorted[i],raw(sorted[i]),0);
      let end=0;
      for(let i=1;i<times.length;i++) end=advance(end,values[i-1],values[i],times[i]-times[i-1]);
      const filtered=[end / -Math.expm1(-period/tau)];
      for(let i=1;i<times.length;i++) filtered.push(advance(filtered[i-1],values[i-1],values[i],times[i]-times[i-1]));
      let minimum=Math.min(...filtered),maximum=Math.max(...filtered);
      // A sloping segment may have an extremum between its endpoints.
      for(let i=1;i<times.length;i++) {
        const dt=times[i]-times[i-1], slope=(values[i]-values[i-1])/dt;
        const ratio=-slope*tau/(values[i-1]-filtered[i-1]-slope*tau);
        if(ratio>0 && ratio<1) {
          const offset=-tau*Math.log(ratio);
          if(offset<dt) {
            const value=advance(filtered[i-1],values[i-1],values[i-1]+slope*offset,offset);
            minimum=Math.min(minimum,value);maximum=Math.max(maximum,value);
          }
        }
      }
      return {range:[minimum,maximum],sample(time) {
        const phase=((time%period)+period)%period;
        let lo=0,hi=times.length-1;
        while(hi-lo>1) {const mid=(lo+hi)>>1;if(times[mid]<=phase)lo=mid;else hi=mid;}
        const offset=phase-times[lo],fraction=offset/(times[hi]-times[lo]);
        return advance(filtered[lo],values[lo],values[lo]+(values[hi]-values[lo])*fraction,offset);
      }};
    });
    const response={sample:(time,channel)=>tables[channel-1].sample(time),range:channel=>tables[channel-1].range};
    bandwidthCache.set(circuit,{signature,response});
    return response;
  }
  window.InstrumentLab.signalModels={constant,firstOrderSource,findCrossing,bandwidthResponse};
})();
