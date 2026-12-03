'use strict';
// Shared waveform and logic-device models. Times denote 50% crossings; slew is 10–90%.
(() => {
  const mod = (x, period) => ((x % period) + period) % period;
  const edgeScale = Math.log(9);
  const devices = {
    cd4001be: {
      id: 'cd4001be', name: 'CD4001BE', manufacturer: 'Texas Instruments', family: 'CMOS 4000B', package: 'PDIP-14',
      supplyRange: [3,18], supply: 5, threshold: 2.5,
      referenceTiming: {delayTypical:125e-9,delayMax:250e-9,transitionTypical:100e-9,transitionMax:200e-9},
      datasheet: {document:'SCHS015C',revision:'2003-08',timingPage:2,pinPage:4,
        url:'https://www.ti.com/lit/ds/symlink/cd4001b.pdf',productUrl:'https://www.ti.com/product/CD4001B'},
      // TI SCHS015C, dynamic characteristics: 5 V, 25 °C, CL=50 pF, RL=200 kΩ.
      delayRise: 125e-9, delayFall: 125e-9, transitionRise: 100e-9, transitionFall: 100e-9,
      gates: [{inputs:[1,2],output:3}, {inputs:[5,6],output:4}, {inputs:[8,9],output:10}, {inputs:[12,13],output:11}],
      power: {positive:14, ground:7}
    }
  };
  const constant = value => ({ sample: () => value, range: [value,value], mean: value, crossing: () => null });
  function pulse({period, rise, fall, low, high, transitionRise, transitionFall}) {
    const highDuration = mod(fall-rise,period), lowDuration = period-highDuration;
    const sample = time => {
      const phase = mod(time-rise+lowDuration/2,period)-lowDuration/2;
      const up = .5 * (1 + Math.tanh(edgeScale * phase / transitionRise));
      const down = .5 * (1 + Math.tanh(edgeScale * (highDuration-phase) / transitionFall));
      return low + (high-low) * Math.min(up,down);
    };
    // Include extrema where broadened edges overlap at high frequencies.
    const maximum = sample(rise+highDuration/2), minimum = sample(fall+lowDuration/2);
    return {period, sample, range:[minimum,maximum], mean:low+(high-low)*highDuration/period,
      crossing(level, slope) {
        if (!(level>minimum && level<maximum)) return null;
        const fraction = (level-low)/(high-low);
        const position = Math.atanh(2*fraction-1) / edgeScale;
        return slope === 'falling' ? fall - position*transitionFall : rise + position*transitionRise;
      }
    };
  }
  function nor(a,b,device=devices.cd4001be) {
    const isConstant = signal => signal.range[0] === signal.range[1];
    if ([a,b].some(signal=>isConstant(signal) && signal.mean>=device.threshold)) return constant(0);
    if (isConstant(a) && isConstant(b)) return constant(device.supply);
    if (!isConstant(a) && !isConstant(b)) throw new RangeError('This NOR timing model supports one switching input per gate.');
    const signal=isConstant(a)?b:a;
    const rise=signal.crossing(device.threshold,'falling'), fall=signal.crossing(device.threshold,'rising');
    if (rise === null || fall === null) return constant(signal.mean>=device.threshold?0:device.supply);
    return pulse({period:signal.period,rise:rise+device.delayRise,fall:fall+device.delayFall,low:0,high:device.supply,
      transitionRise:device.transitionRise,transitionFall:device.transitionFall});
  }
  window.InstrumentLab.logic = {devices, constant, source: generator => window.InstrumentLab.generatorOutput(generator), nor};
})();
