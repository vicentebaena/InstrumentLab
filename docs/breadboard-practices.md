# Fixed breadboard practices

## Reusable presentation and wiring

`app/breadboard.js` provides `InstrumentLab.breadboard.create(options)`. It owns hole coordinates, five-contact electrical strips, continuous power rails, DIP pin placement and SVG drawing. The default board has 30 columns; practices can configure the column count, horizontal origin, pitch and DIP starting column. The CD4001BE assembly uses a compact 13-column board with its DIP at columns 3–9. Rows a–e share one contact strip per column; rows f–j share another. The central gap separates them. Each power rail is continuous and independent until explicitly bridged.

- `hole([row, column])` returns an SVG coordinate and validates the address.
- `group(address)` identifies an intrinsic electrical contact group.
- `pinHole(pin, startColumn, pinCount)` maps a DIP pin to a board hole. Pin 1 is at the lower left, the notch is at the left, and numbering proceeds counterclockwise in top view.
- `render()` draws the board, `dip(spec)` draws a labelled DIP component, and `wire({from, to, via, color, label})` draws a jumper whose endpoints use hole addresses. Intermediate bends do not establish electrical connections.
- `connected(a, b, wires)` checks connectivity through strips, rails and jumper endpoints. Use it to validate fixed assemblies and detect unintended shorts.

A practice owns its assembly data and instrument connections. Board geometry and component drawing do not own simulation state. This is a fixed assembly renderer, not an interactive breadboard editor or general circuit solver.

## CD4001BE delay practice

`app/logic-practice.js` registers `circuits.logicDelay`. The diagram combines the board and a 14-pin CD4001BE with the existing instrument thumbnails. The DP832 represents a fixed 5 V supply from CH3 (CH1/CH2 are configured at 0 V and disabled). A sidebar card reports the three channel settings; it has no interactive panel; its photographed display is not a live reading.

| Connection | CD4001BE pins |
| --- | --- |
| A, generator CH1 and scope CH1 | 1 |
| B = 0 V | 2 |
| X, first NOR output → third NOR input | 3 → 8 |
| C = +5 V | 5 |
| D = 0 V | 6 |
| Y, second NOR output → third NOR input | 4 → 9 |
| S, scope CH2 | 10 |
| Supply +5 V / common 0 V | 14 / 7 |
| Unused inputs tied low | 12, 13 |
| Unused output left open | 11 |

Both practices use `renderProbeConnection` for the physical probe body, attenuation label and separate ground lead. Clicking either probe opens the existing X1/X10 window. Each logic-practice probe has its own grey ground lead ending on a 0 V rail; CH1 uses the nearby lower rail contact at column 3 and CH2 the nearby upper rail contact at column 8, with short local ground leads. The generator cable starts at its CH1 BNC centre as one coaxial cable, splitting near the board into signal and ground leads. Scope cables start at the photographed CH1/CH2 BNC centres for the selected model. All instrument ground leads share the 0 V rail. The upper and lower rails are explicitly bridged. No LED is connected: this practice implements the delay measurement part only. With B=0, C=1 and D=0, the logical output follows A through two inversions.

The practice selects the DS1104Z Plus, initially at 100 ns/div and 1 V/div. The DG822 starts with 100 kHz, 5 Vpp and +2.5 V offset. Both probes and scope compensation start at X1. The DS1102E remains selectable with its supported initial 10 µs/div timebase. Scale changes, coupling, inversion, probes, trigger, cursors, measurement selection and STOP use the shared scope engine.

The practice starts with CH1→CH2 DelayRise and CH2 Rise Time registered on both scopes, including after reset. Manual CH2 cursors are initially enabled at the output’s 10% and 90% crossings, with horizontal levels at the corresponding voltages. BX−AX measures the rise time (about 100 ns); the chip reference lists the typical 100 ns and maximum 200 ns values under its documented test conditions. Shared `placeTransitionCursors` uses the filtered waveform and initial trigger/jitter, excluding voltage noise. Placement happens only at initialization/reset: these are manual cursors, so later signal/scale/trigger changes require repositioning. The main preview keeps cursors hidden. The Plus opens its one-key menu on Horizontal → third measurement group. For falling delay, change trigger Slope to falling and select DelayFall. At 100 ns/div only one edge is visible, so the opposite-edge measurement correctly shows `*****`. Widen the acquisition interval to see both edges or a complete period. Manual cursors can compare the crossing times directly.

## Timing model and evidence

`app/logic.js` contains shared waveform and NOR timing functions plus the device registry. The fixed practice uses these functions for its three gates, with a cached waveform description keyed by the generator settings. It supplies `sample`, `range`, `mean`, `triggerCrossing` and optional `sampleTimes` to the shared oscilloscope engine. Rendering and measurement therefore use the same voltages and time origin, including STOP captures. Other circuits can supply corner times to retain finite edges when zoomed out. Dense traces use each circuit's actual channel range rather than assuming an RC response.

Source: Texas Instruments [CD4001B / CD4002B / CD4025B datasheet, SCHS015C](https://www.ti.com/lit/ds/symlink/cd4001b.pdf), dynamic characteristics on PDF page 2 and pin assignments on PDF page 4. At 5 V, 25 °C, 50 pF load, 200 kΩ load resistance and 20 ns input transitions, the table lists 125 ns typical propagation delay (250 ns maximum) and 100 ns typical output transition time (200 ns maximum). The source is also saved among the private local manuals.

Model choices must be distinguished from these specifications:

- Each switching gate uses the same typical 125 ns delay for rising and falling output transitions. Two stages yield nominal 250 ns A→S delay. This is an educational estimate: the second gate's input slew differs from the datasheet test input, and no correction curve is available here.
- Output transitions use smooth hyperbolic-tangent profiles with a selected 10–90% duration of 100 ns. The model adopts this measurement convention and smooth profile; the table alone does not establish a complete output waveform. The actual generator input now comes from its own DG822 one-pole profile, with 9 ns nominal 10–90% rise time. This differs from the TI table’s 20 ns input stimulus; the gate delay is still a typical-value approximation without input-slew correction. See [generator output profiles](generator-models.md#electrical-output-profile).
- The switching threshold is assumed to be 2.5 V. Output plateaus are approximated as 0 V and 5 V under light load. Sine inputs use their actual crossings of that threshold.
- A fixed effective 50 pF load is assumed at each switching output; it is not calculated from the illustrated jumpers or changed by the probe attenuation switch. No physical 50 pF capacitor is claimed to be present in the drawing.
- The model targets the default 100 kHz measurement. It does not characterize arbitrary high frequencies, narrow pulses, invalid input voltages or simultaneous switching of two NOR inputs. It does not model temperature or unit-to-unit variation, startup, power supply regulation, LED loading, probe loading, ringing, overshoot or finite acquisition memory. Maximum ratings are limits, not probability distributions.

The measured values can vary slightly with the simulated instrument noise and timing jitter. Future hardware captures or a suitable manufacturer model can refine the edge shapes and loading effects without changing the board renderer or instrument adapters.

## Provisional timing jitter

The logic practice enables `timingJitter` in its scope defaults: 0.75 ns RMS trigger uncertainty and 1.5 ns RMS total A→S delay variation. These are deliberately small educational settings authorized by the user, not measured CD4001BE or Rigol specifications. They can be replaced when hardware characterization becomes available. Gaussian draws are clipped to ±3 RMS, so the configured RMS values describe the distribution before clipping.

Each acquisition has two independent, reproducible draws indexed by the existing acquisition seed and instrument model. Trigger uncertainty shifts the shared acquisition origin, moving both traces together. Delay variation shifts the circuit output relative to the input and participates in the same sampling used by traces, trigger-source selection and measurements. Triggering on CH2 therefore follows that output's current delay. Timing variation is constant within one acquisition, keeping waveforms continuous and periodic; pulse-to-pulse jitter and separate edge distributions are not modeled.

RUN renews the draws; STOP holds them along with the captured circuit/generator inputs and voltage noise. Display controls, language changes and repeated rendering do not redraw jitter. The RC practice and generic analytical states keep timing jitter disabled. Noise-free analytical tests disable timing jitter explicitly. This is acquisition-level jitter, not display-only animation.

## Oscilloscope analog bandwidth

Both practice scope states now apply a fixed 100 MHz causal first-order low-pass response, `H(s)=1/(1+sτ)`, with `τ=1/(2π·100 MHz)`. The equivalent isolated step rise time is `ln(9)τ ≈ 3.497 ns` (10–90%). This is a declared approximation to the analog front end, not a reconstruction of Rigol’s proprietary response. BW Limit menu controls remain display-only. The response has no ringing or overshoot, and no separate probe bandwidth or loading is introduced.

The shared analog primitive in `app/signal-models.js` caches a periodic steady-state response to each circuit’s voltages. The generator and circuits use this shared layer too; the scope facade remains available for adapters and existing callers. Adaptive piecewise-linear source segments are integrated analytically through the filter; interpolation accuracy targets 0.001% of the signal range. This is not sample-memory or ADC emulation. The same filtered samples feed traces, voltage/time statistics, cursors and trigger crossing detection. Attenuation, coupling, compensation and inversion retain their existing semantics; measured internal instrument noise is added after this signal filter so its configured RMS is retained. The filter does not feed back into the circuit.

The generator output uses a causal first-order profile derived from the DG822’s 9 ns reference rise time. Gate transitions remain tanh profiles with 100 ns nominal 10–90% duration and 125 ns nominal midpoint delay per gate. At the default settings, without noise or jitter, the scope measures input/output rise times of approximately 10.04 ns and 100.09 ns, with A→S delay approximately 249.86 ns. Both channels share the filtered trigger origin. Jitter remains per acquisition and STOP freezes the filtered capture. RC circuit physics remains an ideal component model driven by the actual generator terminal voltage; both measured channels then pass through the scope front end.

Generic analytical scope states default to `bandwidthHz: 0`; practice factories install `100e6`. Tests isolating ideal circuit physics or jitter disable the front end explicitly. Tests of the bandwidth model cover causal step response, sine gain/phase at and around the cutoff, measured rise times and delay, transformed inputs and frozen captures.

## Offline chip reference

A DIP can provide `componentId` and `openLabel` to `breadboard.dip` to become a keyboard-accessible component reference trigger. The logic practice uses `cd4001be`; click, Enter or Space opens the read-only modal in `app/chip-info.js`. Closing it, including native Escape, returns focus to the chip. It does not change generator settings, acquisition state or measurements.

The local device registry keeps identity/manufacturer/package data and versioned datasheet reference timings separately from the mutable simulation parameters. The functional SVG is generated from the same four gate pin groups and power-pin definitions used by the assembly model. It deliberately labels itself as a functional diagram rather than a physical pin-position drawing. Timing data include the reference test conditions, typical and maximum values, and an explicit distinction from simulation assumptions.

The application embeds its diagram and selected facts. External TI links are optional: the canonical datasheet alias and product page are both offered, with document identifier SCHS015C, revision 2003-08 and relevant PDF page numbers. They are never fetched automatically or needed to open the reference. If a link changes, the document identifier remains searchable and the local reference remains usable offline. The private source PDF is not copied into published application assets.

## 74HC02 comparison practice

`circuits.logicDelayHC02` is independent of `logicDelay`; both are built by the shared factory in `app/logic-practice.js`. The SN74HC02N PDIP-14 implements the same three-NOR function but has a different first and fourth gate pinout. The separate assembly connects A to pin 2, B to ground at pin 3, output X at pin 1 to third-gate input 8, Y at pin 4 to input 9, C at pin 5 to VCC, D at pin 6 to ground, and S at pin 10 to scope CH2. Unused inputs 11/12 are grounded; output 13 is open. Power remains pins 14/7. The input coax/probe moves to the correct board column. A reusable SVG capacitor symbol shows 100 nF across the supply rails; its decoupling is presentational under the existing ideal-supply model and is not included in DC connectivity tests.

Texas Instruments [SN74HC02, SCLS076G, December 2020](https://www.ti.com/lit/ds/symlink/sn74hc02.pdf) supplies the reference: pinout on PDF page 3, switching values on page 6, test circuit/conventions on page 8. At 4.5 V, 25 °C and 50 pF, typical propagation delay is 9 ns (18 ns maximum) and transition time 8 ns (15 ns maximum). The private source is `referencias/manuales/SN74HC02_TI.pdf`; it is not shipped with the app. Each chip reference renders its own timing supply/conditions and pin groups.

This practice uses **4.5 V** on DP832 CH3 to match the available table, rather than describing 4.5 V data as a 5 V specification. DG822 CH1 is 100 kHz / 4.5 Vpp / +2.25 V. The ideal output is 0–4.5 V, assumed threshold 2.25 V, equal typical 9 ns delays and tanh 8 ns 10–90% transitions. Two switching gates yield nominal 18 ns A→S delay. CD4001 remains at its original 5 V settings and 250 ns nominal total delay. Comparisons therefore use each part's stated reference supply, not a controlled identical-supply characterization.

Plus opens at 10 ns/div, 1 V/div, triggering CH1 at 2.25 V. It registers DelayRise, Rise Time, DelayFall and Fall Time; DS1102E registers the first, rise and fall time in its three slots and retains its supported 10 µs/div default. At a zoomed single-edge window, opposite-edge readings correctly show ***** until the trigger slope is switched or the timebase widened. Initial manual CH2 cursors bracket the filtered rising edge, just as in the CD practice. The shared algorithms, 100 MHz filtering, probes and STOP are reused; the DS1102E adapter's currently implemented timebase cannot resolve nanosecond transitions as effectively as Plus.

Limitations: the reference input transition is <6 ns, while the DG822 model uses 9 ns; no input-slew-dependent gate delay is implemented, especially at the second stage. The fixed effective 50 pF load is not derived from the pictured wiring or changed by probes. Equal rise/fall parameters are an explicit approximation; no undocumented overshoot or ringing is invented. Supply/ground parasitics, probe loading, temperature and unit variation remain unmodeled. The HC practice uses smaller provisional jitter (0.1 ns trigger / 0.2 ns total delay RMS, clipped at ±3 RMS); these are educational assumptions, not measured hardware specifications. The 100 MHz scope visibly broadens the 8 ns edge and affects measured delay.
