'use strict';
(() => {
  const app = window.InstrumentLab;
  const clone = value => JSON.parse(JSON.stringify(value));
  const questions = [
    {id:'channel', title:'trainingQuestionChannel', options:[['ch1','CH1'],['ch2','CH2']], answer:'ch2', feedback:'trainingFeedbackChannel'},
    {id:'disable', title:'trainingQuestionDisable', options:[['source','trainingOptionSource'],['hide','trainingOptionHide'],['voltage','trainingOptionVoltage']], answer:'hide', feedback:'trainingFeedbackDisable'}
  ];
  const steps = [
    {questions, title:'trainingStepTitle',task:'trainingTask',objective:'trainingObjective',pending:'trainingSetupPending',feedback:'trainingFeedbackSetup',congratulations:'trainingCongratulations',success:'trainingSuccess'},
    {questions:[
      {id:'attenuation',title:'training2QuestionAttenuation',options:[['tenth','training2OptionTenth'],['circuit','training2OptionCircuit'],['amplify','training2OptionAmplify']],answer:'tenth',feedback:'training2FeedbackAttenuation'},
      {id:'compensation',title:'training2QuestionCompensation',options:[['undo','training2OptionUndo'],['tip','training2OptionTip'],['source','training2OptionSource']],answer:'tip',feedback:'training2FeedbackCompensation'},
      {id:'scale',title:'training2QuestionScale',options:[['voltage','training2OptionVoltage'],['frequency','training2OptionFrequency'],['larger','training2OptionLarger']],answer:'larger',feedback:'training2FeedbackScale'}
    ],title:'training2Title',task:'training2Task',objective:'training2Objective',pending:'training2Pending',feedback:'training2FeedbackSetup',congratulations:'training2Congratulations',success:'training2Success'},
    {questions:[
      {id:'position',title:'training3QuestionPosition',options:[['voltage','training3OptionVoltage'],['display','training3OptionDisplay'],['frequency','training3OptionFrequency']],answer:'display',feedback:'training3FeedbackPosition'},
      {id:'zero',title:'training3QuestionZero',options:[['zero','training3OptionZero'],['trigger','training3OptionTrigger'],['centre','training3OptionCentre']],answer:'zero',feedback:'training3FeedbackZero'}
    ],title:'training3Title',task:'training3Task',objective:'training3Objective',pending:'training3Pending',feedback:'training3FeedbackSetup',congratulations:'training3Congratulations',success:'training3Success'},
    {questions:[
      {id:'dc',title:'training4QuestionDC',options:[['both','training4OptionBoth'],['ac','training4OptionACOnly'],['mean','training4OptionMeanOnly']],answer:'both',feedback:'training4FeedbackDC'},
      {id:'ac',title:'training4QuestionAC',options:[['circuit','training4OptionCircuit'],['display','training4OptionDisplay'],['generator','training4OptionGenerator']],answer:'display',feedback:'training4FeedbackAC'},
      {id:'vpp',title:'training4QuestionVpp',options:[['4','training4OptionFour'],['.3','training4OptionPointThree'],['4.3','training4OptionFourPointThree']],answer:'.3',feedback:'training4FeedbackVpp'}
    ],title:'training4Title',task:'training4Task',objective:'training4Objective',pending:'training4Pending',feedback:'training4FeedbackSetup',congratulations:'training4Congratulations',success:'training4Success'},
    {questions:[
      {id:'timeScale',title:'training5QuestionScale',options:[['frequency','training5OptionFrequency'],['fewer','training5OptionFewer'],['voltage','training5OptionVoltage']],answer:'fewer',feedback:'training5FeedbackScale'},
      {id:'period',title:'training5QuestionPeriod',options:[['us','training5OptionMicrosecond'],['ms','training5OptionMillisecond'],['s','training5OptionSecond']],answer:'ms',feedback:'training5FeedbackPeriod'},
      {id:'cycles',title:'training5QuestionCycles',options:[['one','training5OptionOne'],['two','training5OptionTwo'],['six','training5OptionSix']],answer:'six',feedback:'training5FeedbackCycles'}
    ],title:'training5Title',task:'training5Task',objective:'training5Objective',pending:'training5Pending',feedback:'training5FeedbackSetup',congratulations:'training5Congratulations',success:'training5Success'},
    {questions:[
      {id:'horizontalPosition',title:'training6QuestionPosition',options:[['period','training6OptionPeriod'],['window','training6OptionWindow'],['voltage','training6OptionVoltage']],answer:'window',feedback:'training6FeedbackPosition'},
      {id:'before',title:'training6QuestionBefore',options:[['after','training6OptionAfter'],['before','training6OptionBefore'],['unknown','training6OptionUnknown']],answer:'before',feedback:'training6FeedbackBefore'},
      {id:'intervals',title:'training6QuestionIntervals',options:[['balanced','training6OptionBalanced'],['reversed','training6OptionReversed'],['afterMore','training6OptionAfterMore']],answer:'afterMore',feedback:'training6FeedbackIntervals'}
    ],title:'training6Title',task:'training6Task',objective:'training6Objective',pending:'training6Pending',feedback:'training6FeedbackSetup',congratulations:'training6Congratulations',success:'training6Success'},
    {questions:[
      {id:'triggerSource',title:'training7QuestionSource',options:[['visible','training7OptionVisible'],['source','training7OptionSource'],['output','training7OptionOutput']],answer:'source',feedback:'training7FeedbackSource'},
      {id:'triggerLevel',title:'training7QuestionLevel',options:[['outside','training7OptionOutside'],['crossing','training7OptionCrossing'],['scale','training7OptionScale']],answer:'crossing',feedback:'training7FeedbackLevel'},
      {id:'triggerSlope',title:'training7QuestionSlope',options:[['signal','training7OptionSignal'],['edge','training7OptionEdge'],['invert','training7OptionInvert']],answer:'edge',feedback:'training7FeedbackSlope'}
    ],title:'training7Title',task:'training7Task',objective:'training7Objective',pending:'training7Pending',feedback:'training7FeedbackSetup',congratulations:'training7Congratulations',success:'training7Success'},
    {questions:[
      {id:'cursorPeriod',title:'training8QuestionPeriod',options:[['half','training8OptionHalf'],['ms','training8OptionMs'],['two','training8OptionTwo']],answer:'ms',feedback:'training8FeedbackPeriod'},
      {id:'cursorFrequency',title:'training8QuestionFrequency',options:[['hz','training8OptionHz'],['khz','training8OptionKHz'],['mhz','training8OptionMHz']],answer:'khz',feedback:'training8FeedbackFrequency'},
      {id:'cursorVoltage',title:'training8QuestionVoltage',options:[['1.5','training8OptionPeak'],['0','training8OptionZero'],['3','training8OptionVpp']],answer:'3',feedback:'training8FeedbackVoltage'}
    ],title:'training8Title',task:'training8Task',objective:'training8Objective',pending:'training8Pending',feedback:'training8FeedbackSetup',congratulations:'training8Congratulations',success:'training8Success'},
    {questions:[
      {id:'measureSource',title:'training9QuestionSource',options:[['trigger','training9OptionTrigger'],['measure','training9OptionMeasure'],['generator','training9OptionGenerator']],answer:'measure',feedback:'training9FeedbackSource'},
      {id:'measureReadings',title:'training9QuestionReadings',options:[['correct','training9OptionCorrect'],['probe','training9OptionProbe'],['half','training9OptionHalf']],answer:'correct',feedback:'training9FeedbackReadings'},
      {id:'measureInvalid',title:'training9QuestionInvalid',options:[['zero','training9OptionZero'],['check','training9OptionCheck'],['hide','training9OptionHide']],answer:'check',feedback:'training9FeedbackInvalid'}
    ],title:'training9Title',task:'training9Task',objective:'training9Objective',pending:'training9Pending',feedback:'training9FeedbackSetup',congratulations:'training9Congratulations',success:'training9Success',ready:'training9Ready'},
    {questions:[
      {id:'finalCoupling',title:'training10QuestionCoupling',options:[['source','training10OptionSource'],['ac','training10OptionAC'],['ground','training10OptionGround']],answer:'ac',feedback:'training10FeedbackCoupling'},
      {id:'finalReadings',title:'training10QuestionReadings',options:[['correct','training10OptionCorrect'],['old','training10OptionOld'],['peak','training10OptionPeak']],answer:'correct',feedback:'training10FeedbackReadings'},
      {id:'finalDC',title:'training10QuestionDC',options:[['removed','training10OptionRemoved'],['present','training10OptionPresent'],['probe','training10OptionProbe']],answer:'present',feedback:'training10FeedbackDC'}
    ],title:'training10Title',task:'training10Task',objective:'training10Objective',pending:'training9Pending',feedback:'training10FeedbackSetup',congratulations:'training10Congratulations',success:'training10Success',ready:'training10Ready'}
  ];
  app.scopeTraining = {
    questions,steps,
    createProgress: () => ({step:0,passed:[],attempts:{},answers:{},checked:false,complete:false,dcObserved:false,periodObserved:false,horizontalCenterObserved:false,triggerRisingObserved:false,cursorPeriodObserved:false}),
    createSectionState(index,passed=[]) {
      if(!steps[index]) throw new RangeError('Unknown training section');
      const practice=app.createPracticeState('scopeTraining');
      practice.training={...this.createProgress(),step:index,passed:[...passed]};
      if(index>=1) {
        practice.generator.amplitudeVpp=3;
        practice.probes[2]=10;
        for(const name of ['oscilloscope','oscilloscopePlus']) {
          const state=practice[name];
          state.selectedChannel=2;
          state.channels[2]={...state.channels[2],visible:true,probe:index===1?1:10,voltsPerDivision:index===1?1:.5,positionDivisions:index===1?0:4};
        }
      }
      if(index===3) {
        practice.generator.amplitudeVpp=.3;
        practice.generator.offset=4;
        for(const name of ['oscilloscope','oscilloscopePlus']) {
          practice[name].channels[2]={...practice[name].channels[2],voltsPerDivision:2,positionDivisions:0,coupling:'DC'};
          practice[name].trigger.level=4;
        }
      }
      if(index===4) {
        for(const name of ['oscilloscope','oscilloscopePlus']) {
          practice[name].channels[2].positionDivisions=0;
          practice[name].timePerDivision=5e-3;
        }
      }
      if(index>=5) {
        practice.generator.waveform='square';
        for(const name of ['oscilloscope','oscilloscopePlus']) {
          practice[name].channels[2].positionDivisions=0;
          practice[name].timePerDivision=100e-6;
          practice[name].horizontalPositionDivisions=index===5?4:0;
          if(index===6) practice[name].trigger={...practice[name].trigger,source:1,level:2,slope:'rising'};
        }
      }
      if(index===7 || index===8) {
        for(const name of ['oscilloscope','oscilloscopePlus']) {
          practice[name].timePerDivision=200e-6;
          practice[name].cursors={...practice[name].cursors,source:1,type:'X',mode:'OFF',positionA:1/3,positionB:2/3,positionYA:1/3,positionYB:2/3};
        }
      }
      if(index===9) {
        practice.generator={...practice.generator,waveform:'sine',frequency:2000,amplitudeVpp:2,offset:3};
        for(const name of ['oscilloscope','oscilloscopePlus']) {
          const state=practice[name];
          state.selectedChannel=1;
          state.channels[2]={...state.channels[2],visible:false,probe:1,voltsPerDivision:2,positionDivisions:3,coupling:'DC'};
          state.timePerDivision=5e-3;
          state.horizontalPositionDivisions=4;
          state.trigger={...state.trigger,source:1,level:5,slope:'rising'};
        }
      }
      return practice;
    },
    observeCursorPeriod(practice,settings) {
      if(practice.training?.step!==7 || practice.training.cursorPeriodObserved || !this.evaluate(practice,settings).cursorPeriodReady) return false;
      practice.training.cursorPeriodObserved=true;
      return true;
    },
    observeTriggerRising(practice,settings) {
      if(practice.training?.step!==6 || practice.training.triggerRisingObserved || !this.evaluate(practice,settings).triggerRisingReady) return false;
      practice.training.triggerRisingObserved=true;
      return true;
    },
    observeHorizontalCenter(practice,settings) {
      if(practice.training?.step!==5 || practice.training.horizontalCenterObserved || !this.evaluate(practice,settings).horizontalCenterReady) return false;
      practice.training.horizontalCenterObserved=true;
      return true;
    },
    observePeriod(practice,settings) {
      if(practice.training?.step!==4 || practice.training.periodObserved || !this.evaluate(practice,settings).periodReady) return false;
      practice.training.periodObserved=true;
      return true;
    },
    observeDC(practice,settings) {
      if(practice.training?.step!==3 || practice.training.dcObserved || !this.evaluate(practice,settings).dcReady) return false;
      practice.training.dcObserved=true;
      // Prepare the trigger for the AC phase only at the explicit lesson transition.
      for(const name of ['oscilloscope','oscilloscopePlus']) practice[name].trigger={...practice[name].trigger,level:0,showLevel:false};
      return true;
    },
    selectSection(practice,index) {
      if(!practice.training || !Number.isInteger(index) || !steps[index] || index===practice.training.step) return null;
      const {passed,attempts,...progress}=practice.training;
      const completed=[...new Set([...passed,...(progress.complete?[progress.step]:[])])];
      const {training,...experiment}=practice;
      // Snapshots omit the shared history to avoid recursive attempts.
      const saved={...attempts,[progress.step]:clone({...experiment,training:progress})};
      const next=saved[index]?clone(saved[index]):this.createSectionState(index,completed);
      next.training.passed=completed;
      next.training.attempts=saved;
      return next;
    },
    restartSection(practice) {
      const {step,passed,attempts}=practice.training;
      const next=this.createSectionState(step,passed.filter(index=>index!==step));
      next.training.attempts=Object.fromEntries(Object.entries(attempts).filter(([index])=>Number(index)!==step));
      return next;
    },
    evaluate(practice, settings) {
      const channel = settings.channels[2];
      const signals = app.oscilloscope.createSignals(app.circuits[practice.circuitId], practice.parameters, practice.generator, settings, practice.probes);
      const [low,high] = signals.range(2);
      const bottom = (-4-channel.positionDivisions)*channel.voltsPerDivision;
      const top = (4-channel.positionDivisions)*channel.voltsPerDivision;
      const signalVisible = channel.visible && high-low > .05 && high > bottom && low < top && settings.timePerDivision*12*practice.generator.frequency >= .5;
      let setup = Boolean(signalVisible && settings.selectedChannel === 2), reason, dcReady=false,periodReady=false,horizontalCenterReady=false,triggerRisingReady=false,cursorPeriodReady=false;
      if(practice.training.step>=1) {
        const source=practice.generator;
        const isCouplingLesson=practice.training.step===3;
        const sourceCorrect=source.output1Enabled && source.waveform===(practice.training.step>=5?'square':'sine') && source.frequency===1000 && source.amplitudeVpp===(isCouplingLesson ? .3 : 3) && source.offset===(isCouplingLesson?4:0);
        const compensated=practice.probes[2]===10 && channel.probe===10;
        const scales=app.oscilloscope.channelVerticalScales(settings,Object.keys(settings.channels).length===4?app.oscilloscope.verticalScalesPlus:app.oscilloscope.verticalScales);
        const nextSmaller=scales.filter(value=>value<channel.voltsPerDivision*(1-1e-10)).at(-1);
        const fits=scale=>low/scale+channel.positionDivisions>=-3.98 && high/scale+channel.positionDivisions<=3.98;
        // Largest unclipped trace among this instrument's discrete scales; no magic target scale.
        const fillsScreen=fits(channel.voltsPerDivision) && nextSmaller!==undefined && !fits(nextSmaller) && (high-low)/channel.voltsPerDivision>=5;
        const isPositionLesson=practice.training.step===2;
        const scaleCorrect=Math.abs(channel.voltsPerDivision-.5)<1e-12;
        const centre=channel.positionDivisions+(low+high)/(2*channel.voltsPerDivision);
        const positioned=scaleCorrect && Math.abs(centre)<=.15 && Math.abs(channel.positionDivisions)<=.15;
        setup=Boolean(setup && sourceCorrect && compensated && (isPositionLesson?positioned:fillsScreen) && settings.acquisitionRunning!==false);
        reason=!sourceCorrect?'training2SourcePending':!compensated?'training2ProbePending':isPositionLesson?(scaleCorrect?'training3Pending':'training3ScalePending'):'training2Pending';
        if(isCouplingLesson) {
          const live=signalVisible && settings.selectedChannel===2 && sourceCorrect && compensated && settings.acquisitionRunning!==false;
          dcReady=Boolean(live && channel.coupling==='DC' && fits(channel.voltsPerDivision));
          setup=Boolean(live && practice.training.dcObserved && channel.coupling==='AC' && fillsScreen);
          reason=!sourceCorrect?'training4SourcePending':!compensated?'training2ProbePending':!practice.training.dcObserved?'training4DCPending':'training4Pending';
        }
        if(practice.training.step===4) {
          const verticalCorrect=scaleCorrect && Math.abs(centre)<=.15 && Math.abs(channel.positionDivisions)<=.15;
          const live=signalVisible && settings.selectedChannel===2 && sourceCorrect && compensated && verticalCorrect && settings.acquisitionRunning!==false;
          // Both scope grids have 12 horizontal divisions. Allow discrete scale steps.
          const cycles=12*settings.timePerDivision*source.frequency;
          periodReady=Boolean(live && cycles>=1-1e-10 && cycles<=1.3+1e-10);
          setup=Boolean(live && practice.training.periodObserved && cycles>=4-1e-10 && cycles<=6+1e-10);
          reason=!sourceCorrect?'training2SourcePending':!compensated?'training2ProbePending':!verticalCorrect?'training5VerticalPending':!practice.training.periodObserved?'training5OnePending':'training5Pending';
        }
        if(practice.training.step===5) {
          const verticalCorrect=scaleCorrect && Math.abs(centre)<=.15 && Math.abs(channel.positionDivisions)<=.15;
          const timeCorrect=Math.abs(settings.timePerDivision-100e-6)<1e-15;
          const triggerCorrect=settings.trigger.source===2 && settings.trigger.slope==='rising' && Math.abs(settings.trigger.level)<1e-12
            && app.oscilloscope.analyzeTrigger(app.circuits[practice.circuitId],practice.parameters,source,settings,signals).locked;
          const live=signalVisible && settings.selectedChannel===2 && sourceCorrect && compensated && verticalCorrect && timeCorrect && triggerCorrect && settings.acquisitionRunning!==false;
          horizontalCenterReady=Boolean(live && Math.abs(settings.horizontalPositionDivisions)<=.15);
          // t=0 is at column 6 + horizontalPositionDivisions on a 12-division grid.
          setup=Boolean(live && practice.training.horizontalCenterObserved && Math.abs(settings.horizontalPositionDivisions+2)<=.15);
          reason=!sourceCorrect?'training6SourcePending':!compensated?'training2ProbePending':!verticalCorrect||!timeCorrect?'training6ScalesPending':!triggerCorrect?'training6TriggerPending':!practice.training.horizontalCenterObserved?'training6CentrePending':'training6Pending';
        }
      }
      if(practice.training.step===6) {
        const source=practice.generator;
        const sourceCorrect=source.output1Enabled && source.waveform==='square' && source.frequency===1000 && source.amplitudeVpp===3 && source.offset===0;
        const compensated=practice.probes[2]===10 && channel.probe===10;
        const viewCorrect=channel.coupling==='DC' && !channel.inverted && Math.abs(channel.voltsPerDivision-.5)<1e-12 && Math.abs(channel.positionDivisions)<=.15
          && Math.abs(settings.timePerDivision-100e-6)<1e-15 && Math.abs(settings.horizontalPositionDivisions)<=.15;
        const live=signalVisible && settings.selectedChannel===2 && sourceCorrect && compensated && viewCorrect && settings.acquisitionRunning!==false;
        const sourceReady=settings.trigger.source===2;
        const levelReady=Math.abs(settings.trigger.level)<=.1+1e-12;
        const locked=app.oscilloscope.analyzeTrigger(app.circuits[practice.circuitId],practice.parameters,source,settings,signals).locked;
        triggerRisingReady=Boolean(live && sourceReady && levelReady && locked && settings.trigger.slope==='rising');
        setup=Boolean(live && sourceReady && levelReady && locked && practice.training.triggerRisingObserved && settings.trigger.slope==='falling');
        reason=!sourceCorrect?'training6SourcePending':!compensated?'training2ProbePending':!viewCorrect?'training7ViewPending':!sourceReady?'training7SourcePending':!levelReady?'training7LevelPending':!practice.training.triggerRisingObserved?'training7RisingPending':'training7Pending';
      }
      if(practice.training.step===7) {
        const source=practice.generator, cursors=settings.cursors;
        const sourceCorrect=source.output1Enabled && source.waveform==='square' && source.frequency===1000 && source.amplitudeVpp===3 && source.offset===0;
        const compensated=practice.probes[2]===10 && channel.probe===10;
        const viewCorrect=channel.coupling==='DC' && !channel.inverted && Math.abs(channel.voltsPerDivision-.5)<1e-12 && Math.abs(channel.positionDivisions)<=.15
          && Math.abs(settings.timePerDivision-200e-6)<1e-15 && Math.abs(settings.horizontalPositionDivisions)<=.15;
        const trigger=app.oscilloscope.analyzeTrigger(app.circuits[practice.circuitId],practice.parameters,source,settings,signals);
        const triggerCorrect=trigger.locked && settings.trigger.source===2 && settings.trigger.slope==='rising' && Math.abs(settings.trigger.level)<1e-12;
        const live=signalVisible && settings.selectedChannel===2 && sourceCorrect && compensated && viewCorrect && triggerCorrect && settings.acquisitionRunning!==false;
        const manual=settings.cursorsEnabled && (Object.keys(settings.channels).length!==4 || cursors.mode==='Manual') && cursors.source===2;
        const readings=app.oscilloscope.cursorReadings(settings), period=1/source.frequency;
        // Readings are relative to the trigger. Require real consecutive like-directed edges,
        // not an arbitrary pair separated by a period. Tolerance accommodates one knob step.
        const timeTolerance=12*settings.timePerDivision/120*1.25;
        const nearEdge=(time,phase)=>Math.abs(time-phase-Math.round((time-phase)/period)*period)<=timeTolerance;
        const onLikeEdges=[0,period/2].some(phase=>nearEdge(readings.AX,phase) && nearEdge(readings.BX,phase));
        const inGrid=['positionA','positionB','positionYA','positionYB'].every(key=>Number.isFinite(cursors[key]) && cursors[key]>=0 && cursors[key]<=1);
        cursorPeriodReady=Boolean(live && manual && inGrid && cursors.type==='X' && onLikeEdges && Math.abs(Math.abs(readings.deltaX)-period)<=timeTolerance);
        const voltageTolerance=8*channel.voltsPerDivision/120*1.8;
        const atLevels=(Math.abs(readings.AY-high)<=voltageTolerance && Math.abs(readings.BY-low)<=voltageTolerance)
          || (Math.abs(readings.BY-high)<=voltageTolerance && Math.abs(readings.AY-low)<=voltageTolerance);
        setup=Boolean(live && manual && inGrid && practice.training.cursorPeriodObserved && cursors.type==='Y' && atLevels);
        reason=!sourceCorrect?'training6SourcePending':!compensated?'training2ProbePending':!viewCorrect||!triggerCorrect?'training8ViewPending':!manual?'training8ManualPending':!practice.training.cursorPeriodObserved?'training8PeriodPending':'training8Pending';
      }
      if(practice.training.step===8 || practice.training.step===9) {
        const final=practice.training.step===9;
        const source=practice.generator, plus=Object.keys(settings.channels).length===4;
        const expected={waveform:final?'sine':'square',frequency:final?2000:1000,amplitudeVpp:final?2:3,offset:final?3:0};
        const sourceCorrect=source.output1Enabled && Object.entries(expected).every(([key,value])=>source[key]===value);
        const compensated=practice.probes[2]===10 && channel.probe===10;
        const cycles=12*settings.timePerDivision*source.frequency;
        let viewCorrect=signalVisible && settings.selectedChannel===2 && channel.coupling===(final?'AC':'DC') && !channel.inverted
          && low>=bottom && high<=top && cycles>=2-1e-10 && cycles<=(final?3:10)+1e-10;
        if(final) {
          const scales=app.oscilloscope.channelVerticalScales(settings,plus?app.oscilloscope.verticalScalesPlus:app.oscilloscope.verticalScales);
          const smaller=scales.filter(value=>value<channel.voltsPerDivision*(1-1e-10)).at(-1);
          const centre=channel.positionDivisions+(low+high)/(2*channel.voltsPerDivision);
          const maximised=smaller!==undefined && (low/smaller+channel.positionDivisions<-3.98 || high/smaller+channel.positionDivisions>3.98);
          viewCorrect=Boolean(viewCorrect && maximised && Math.abs(centre)<=.15 && Math.abs(channel.positionDivisions)<=.15 && Math.abs(settings.horizontalPositionDivisions)<=.15);
        }
        const trigger=app.oscilloscope.analyzeTrigger(app.circuits[practice.circuitId],practice.parameters,source,settings,signals);
        const triggerCorrect=trigger.locked && (!final || (settings.trigger.source===2 && settings.trigger.slope==='rising' && Math.abs(settings.trigger.level)<=.1+1e-12));
        const live=sourceCorrect && compensated && viewCorrect && triggerCorrect && settings.acquisitionRunning!==false;
        const entries=plus?settings.oneKey.measurements:settings.measurements;
        const enabled=plus || (settings.measureEnabled && !settings.measure.displayAll && settings.measure.source===2);
        const registered=enabled && ['Period','Freq','Vpp'].every(parameter=>entries.some(item=>item.channel===2 && item.parameter===parameter));
        let validReadings=false;
        if(live && registered) {
          // Validate the same visible acquisition interval and shared statistics used by the screens.
          const duration=12*settings.timePerDivision;
          const start=trigger.time-duration/2-settings.horizontalPositionDivisions*settings.timePerDivision;
          const voltage=app.oscilloscope.voltageStatistics(app.circuits[practice.circuitId],practice.parameters,source,settings,practice.probes,start,duration,2);
          const time=app.oscilloscope.timeStatistics(app.circuits[practice.circuitId],practice.parameters,source,settings,practice.probes,start,duration,2,voltage);
          validReadings=Boolean(voltage && time && Math.abs(voltage.Vpp-expected.amplitudeVpp)<=.1 && Math.abs(time.Period-1/expected.frequency)<=.01/expected.frequency && Math.abs(time.Freq-expected.frequency)<=.01*expected.frequency);
        }
        setup=Boolean(live && registered && validReadings);
        reason=!sourceCorrect?(final?'training10SourcePending':'training6SourcePending'):!compensated?'training2ProbePending':!viewCorrect?(final?'training10ViewPending':'training9ViewPending'):!triggerCorrect?'training10TriggerPending':!enabled?'training9SourcePending':!registered?'training9Pending':final?'training10ReadingsPending':'training9ReadingsPending';
      }
      const correct = steps[practice.training.step].questions.every(q => practice.training.answers[q.id] === q.answer);
      return {setup,correct,complete:setup && correct,reason,dcReady,periodReady,horizontalCenterReady,triggerRisingReady,cursorPeriodReady};
    }
  };
  app.circuits.scopeTraining = {
    titleKey:'trainingTitle',descriptionKey:'trainingDescription',inputLabelKey:'trainingCH1',outputLabelKey:'trainingCH2',
    preferredScope:'ds1102e',training:app.scopeTraining,defaults:{},parameters:{},
    instrumentDefaults:{
      generator:{waveform:'sine',frequency:1000,amplitudeVpp:2,offset:0,output1Enabled:true,output2Enabled:false,frequencyUnit:'kHz',amplitudeUnit:'Vpp',offsetUnit:'Vdc'},
      oscilloscope:{timePerDivision:200e-6,selectedChannel:1,trigger:{source:2,level:0,slope:'rising'},channels:{1:{visible:false,voltsPerDivision:.5,positionDivisions:0},2:{visible:false,voltsPerDivision:.5,positionDivisions:0}}}
    },
    connections:{generator:['signal','ground'],ch1:[],ch2:['signal','ground']},
    characteristics:()=>({}),
    sample(time,parameters,generator){return {input:0,output:app.generatorOutput(generator).sample(time)};},
    range(parameters,generator){return {input:[0,0],output:app.generatorOutput(generator).range};},
    mean(parameters,generator){return {input:0,output:app.generatorOutput(generator).mean};},
    sampleTimes(start,duration,parameters,generator){return app.generatorOutput(generator).sampleTimes(start,duration);},
    triggerCrossing(parameters,generator,channel,level,slope){return channel===2 ? app.generatorOutput(generator).crossing(level,slope) : null;},
    diagram({scopeModel,probes={}},t){
      const scopeOffset=scopeModel.id==='ds1104zplus'?45:0;
      // CH2 BNC centres, mapped through each thumbnail's contain scaling.
      const port=scopeModel.id==='ds1104zplus'?[700+scopeOffset,246]:[736,244];
      return `<svg class="scope-training-diagram" data-scope-model="${scopeModel.id}" viewBox="0 -75 940 580" role="group" aria-labelledby="trainingDiagramTitle" font-family="system-ui,sans-serif">
        <title id="trainingDiagramTitle">${t('trainingWiring')}</title>
        <g fill="#48d6c8" text-anchor="middle" font-size="24"><text x="235" y="-12">${t('generator')}</text><text id="scopeModelLabel" x="${620+scopeOffset}" y="-52">${t('scope')}</text></g>
        <g class="instrument-target" data-instrument="dg822" role="button" tabindex="0" aria-label="${t('openDg822')}"><image href="${window.InstrumentLabImages.generator}" x="65" y="90" width="340" height="170"/></g>
        <g class="instrument-target" data-instrument="${scopeModel.id}" role="button" tabindex="0" aria-label="${scopeModel.openLabel}"><image href="${scopeModel.image}" x="${390+scopeOffset}" y="50" width="460" height="240"/></g>
        <g fill="none" stroke-linejoin="round" stroke-linecap="round">
          <g class="generator-coax"><title>${t('generatorCoax')}</title>
            <path d="M297 212V300H350V350" stroke="#8a999d" stroke-width="10"/>
            <path d="M297 212V300H350V350" stroke="#273940" stroke-width="6"/>
            <path d="M350 350H380V370H500" stroke="#db4c4c" stroke-width="4"/>
            <path d="M350 350V410H560" stroke="#afc4c5" stroke-width="3"/>
            <rect x="343" y="341" width="14" height="16" rx="3" fill="#26363d" stroke="#9aa5aa" stroke-width="1.5"/>
          </g>
          <path d="M${port[0]} ${port[1]}V310H500V342" stroke="#6ecbff" stroke-width="3" stroke-dasharray="6 4"/>
          <path d="M560 410V420M548 420H572M552 426H568M557 432H563" stroke="#afc4c5" stroke-width="2.5"/>
        </g>
        ${app.renderProbeConnection({channel:2,x:500,y:370,color:'#6ecbff',factor:probes[2] ?? 1,groundPath:'M506 347H560V410',groundEnd:[560,410]},t)}
        <text x="415" y="395" fill="#db4c4c" font-size="16" text-anchor="middle">${t('trainingSignal')}</text>
        <text x="580" y="415" fill="#afc4c5" font-size="16">0 V</text>
        <text x="470" y="475" fill="#edf5f3" font-size="20" text-anchor="middle">${t('trainingWiring')}</text>
      </svg>`;
    }
  };
  app.createScopeTrainingPanel = ({getPractice,getScope,t,onChange,onOpen,onReset,onSelect,windowViews=[]}) => {
    const $=id=>document.getElementById(id);
    const panel=$('scopeTrainingPanel');
    const observations = [
      {step:3,id:'trainingDCObserve',flag:'dcObserved',method:'observeDC',label:'training4ObserveDC',recorded:'training4DCRecorded'},
      {step:4,id:'trainingPeriodObserve',flag:'periodObserved',method:'observePeriod',label:'training5ObservePeriod',recorded:'training5PeriodRecorded'},
      {step:5,id:'trainingHorizontalCentreObserve',flag:'horizontalCenterObserved',method:'observeHorizontalCenter',label:'training6ObserveCentre',recorded:'training6CentreRecorded'},
      {step:6,id:'trainingTriggerObserve',flag:'triggerRisingObserved',method:'observeTriggerRising',label:'training7ObserveRising',recorded:'training7RisingRecorded'},
      {step:7,id:'trainingCursorPeriodObserve',flag:'cursorPeriodObserved',method:'observeCursorPeriod',label:'training8ObservePeriod',recorded:'training8PeriodRecorded'}
    ];
    for(const view of windowViews) {
      view.check.addEventListener('click',()=>{
        const practice=getPractice();
        if(!practice.training) return;
        practice.training.checked=true;
        if(app.scopeTraining.evaluate(practice,view.getScope()).complete) practice.training.complete=true;
        view.attempt=practice.training;view.action='check';onChange();
      });
      view.observe.addEventListener('click',()=>{
        const practice=getPractice(), observation=observations.find(item=>item.step===practice.training?.step);
        if(!observation) return;
        const recorded=app.scopeTraining[observation.method](practice,view.getScope());
        view.attempt=practice.training;view.action=recorded?observation.recorded:'notReady';onChange();
      });
    }
    function renderWindows(practice) {
      for(const view of windowViews) {
        view.root.hidden=!practice.training;
        if(view.attempt!==practice.training) {view.attempt=practice.training;view.action=null;}
        view.feedback.textContent='';view.feedback.dataset.result='';
        if(!practice.training) continue;
        const progress=practice.training, step=steps[progress.step];
        const observation=observations.find(item=>item.step===progress.step);
        view.check.textContent=t('trainingCheck');
        view.observe.hidden=!observation || progress.complete || Boolean(progress[observation.flag]);
        if(observation) {
          view.observe.textContent=t(progress[observation.flag]?observation.recorded:observation.label);
          view.observe.disabled=Boolean(progress[observation.flag]);
        }
        if(!view.action) continue;
        const result=app.scopeTraining.evaluate(practice,view.getScope());
        let feedback, valid=false;
        if(progress.complete) {valid=true;feedback=t(step.congratulations)+' '+t(step.success);}
        else if(view.action!=='check' && view.action!=='notReady') {valid=true;feedback=t(view.action);}
        else if(view.action==='notReady') feedback=t('trainingWindowNotReady')+' '+t(result.reason||step.pending);
        else if(!result.setup) feedback=t('trainingWindowIncorrect')+' '+t(result.reason||step.pending);
        else {
          const missing=step.questions.some(q=>!progress.answers[q.id]);
          const wrong=step.questions.find(q=>progress.answers[q.id] && progress.answers[q.id]!==q.answer);
          valid=!wrong;
          feedback=t('trainingWindowSetupCorrect')+' '+t(wrong?wrong.feedback:missing?'trainingMissing':'trainingQuestionsPending');
        }
        view.feedback.textContent=feedback;view.feedback.dataset.result=valid?'correct':'incorrect';
      }
    }
    let lastQuestions;
    function render() {
      const practice=getPractice();
      panel.hidden=!practice.training;
      if(!practice.training) {renderWindows(practice);return;}
      const step=steps[practice.training.step], questions=step.questions;
      $('trainingProgress').textContent=t('trainingProgress').replace('{section}',practice.training.step+1);
      for(const [id,key] of [['trainingHeading',step.title],['trainingTask',step.task],['trainingObjective',step.objective],['trainingCongratulations',step.congratulations],['trainingSuccessText',step.success]]) $(id).textContent=t(key);
      const hasNext=Boolean(steps[practice.training.step+1]);
      $('trainingLater').hidden=hasNext;
      const questionKey=practice.training.step+':'+t('trainingTitle');
      if(lastQuestions!==questionKey) {
        $('trainingQuestions').innerHTML=questions.map(q=>`<label for="trainingAnswer-${q.id}">${t(q.title)}<select id="trainingAnswer-${q.id}" data-training-answer="${q.id}"><option value="">${t('trainingChoose')}</option>${q.options.map(([value,key])=>`<option value="${value}">${key.startsWith('CH')?key:t(key)}</option>`).join('')}</select></label>`).join('');
        lastQuestions=questionKey;
      }
      for(const q of questions) $('trainingAnswer-'+q.id).value=practice.training.answers[q.id]||'';
      const result=app.scopeTraining.evaluate(practice,getScope());
      if(practice.training.checked && result.complete) practice.training.complete=true;
      if(practice.training.complete && !practice.training.passed.includes(practice.training.step)) practice.training.passed.push(practice.training.step);
      $('trainingLater').textContent=t(steps.every((_,index)=>practice.training.passed.includes(index))?'trainingAllComplete':'trainingLater');
      for(let index=0;index<10;index++) {
        const button=$('trainingSection'+index), passed=practice.training.passed.includes(index), available=Boolean(steps[index]);
        button.disabled=!available;
        button.dataset.passed=String(passed);
        button.setAttribute('aria-current',index===practice.training.step?'step':'false');
        const label=t('trainingSectionLabel').replace('{section}',index+1)+': '+(available?t(steps[index].title)+' · '+t(passed?'trainingPassed':'trainingNotPassed'):t('trainingNotAvailable'));
        button.setAttribute('aria-label',label);button.title=label;
      }
      $('trainingSections').setAttribute('aria-label',t('trainingSectionsLabel'));
      const completed=practice.training.complete;
      $('trainingDCObserve').hidden=practice.training.step!==3 || completed || practice.training.dcObserved;
      $('trainingDCObserve').disabled=practice.training.dcObserved || !result.dcReady;
      $('trainingDCObserve').textContent=t(practice.training.dcObserved?'training4DCRecorded':'training4ObserveDC');
      $('trainingPeriodObserve').hidden=practice.training.step!==4 || completed || practice.training.periodObserved;
      $('trainingPeriodObserve').disabled=practice.training.periodObserved || !result.periodReady;
      $('trainingPeriodObserve').textContent=t(practice.training.periodObserved?'training5PeriodRecorded':'training5ObservePeriod');
      $('trainingHorizontalCentreObserve').hidden=practice.training.step!==5 || completed || practice.training.horizontalCenterObserved;
      $('trainingHorizontalCentreObserve').disabled=practice.training.horizontalCenterObserved || !result.horizontalCenterReady;
      $('trainingHorizontalCentreObserve').textContent=t(practice.training.horizontalCenterObserved?'training6CentreRecorded':'training6ObserveCentre');
      $('trainingTriggerObserve').hidden=practice.training.step!==6 || completed || practice.training.triggerRisingObserved;
      $('trainingTriggerObserve').disabled=practice.training.triggerRisingObserved || !result.triggerRisingReady;
      $('trainingTriggerObserve').textContent=t(practice.training.triggerRisingObserved?'training7RisingRecorded':'training7ObserveRising');
      $('trainingCursorPeriodObserve').hidden=practice.training.step!==7 || completed || practice.training.cursorPeriodObserved;
      $('trainingCursorPeriodObserve').disabled=practice.training.cursorPeriodObserved || !result.cursorPeriodReady;
      $('trainingCursorPeriodObserve').textContent=t(practice.training.cursorPeriodObserved?'training8PeriodRecorded':'training8ObservePeriod');
      $('trainingSetup').textContent=t(completed?(step.ready||'trainingSetupReady'):result.setup?'trainingSetupPassed':result.reason||step.pending);
      $('trainingSetup').dataset.ready=String(completed || result.setup);
      $('trainingPending').hidden=completed || !result.setup;
      const missingAnswers=questions.some(q=>!practice.training.answers[q.id]);
      const wrongAnswers=questions.some(q=>practice.training.answers[q.id] && practice.training.answers[q.id]!==q.answer);
      $('trainingPending').textContent=t(missingAnswers?'trainingQuestionsPending':wrongAnswers?'trainingAnswersPending':'trainingCheckPending');
      $('trainingSuccess').hidden=!completed;
      $('trainingQuestions').hidden=completed;
      $('trainingCheck').hidden=completed;
      $('trainingRepeat').hidden=!completed;
      let feedback='';
      if(practice.training.checked && !completed) {
        const missing=questions.some(q=>!practice.training.answers[q.id]);
        const wrong=questions.find(q=>practice.training.answers[q.id] && practice.training.answers[q.id]!==q.answer);
        feedback=t(missing?'trainingMissing':wrong?wrong.feedback:result.reason||step.feedback);
      }
      $('trainingFeedback').textContent=feedback;
      renderWindows(practice);
    }
    $('trainingQuestions').addEventListener('change',event=>{
      const target=event.target.closest('[data-training-answer]'), practice=getPractice();
      if(!target || !practice.training || practice.training.complete) return;
      const question=steps[practice.training.step].questions.find(q=>q.id===target.dataset.trainingAnswer);
      if(question && question.options.some(([value])=>value===target.value)) practice.training.answers[question.id]=target.value;
      else if(question) delete practice.training.answers[question.id];
      practice.training.checked=false;onChange();
    });
    $('trainingCheck').addEventListener('click',()=>{if(getPractice().training){getPractice().training.checked=true;onChange();}});
    $('trainingCursorPeriodObserve').addEventListener('click',()=>{if(app.scopeTraining.observeCursorPeriod(getPractice(),getScope())) onChange();});
    $('trainingTriggerObserve').addEventListener('click',()=>{if(app.scopeTraining.observeTriggerRising(getPractice(),getScope())) onChange();});
    $('trainingHorizontalCentreObserve').addEventListener('click',()=>{if(app.scopeTraining.observeHorizontalCenter(getPractice(),getScope())) onChange();});
    $('trainingPeriodObserve').addEventListener('click',()=>{if(app.scopeTraining.observePeriod(getPractice(),getScope())) onChange();});
    $('trainingDCObserve').addEventListener('click',()=>{if(app.scopeTraining.observeDC(getPractice(),getScope())) onChange();});
    $('trainingOpen').addEventListener('click',onOpen);
    $('trainingRepeat').addEventListener('click',onReset);
    $('trainingSections').addEventListener('click',event=>{
      const target=event.target.closest('[data-training-section]');
      if(!target || !getPractice().training) return;
      const index=Number(target.dataset.trainingSection);
      if(Number.isInteger(index) && steps[index]) onSelect?.(index);
    });
    return {render};
  };
})();
