# DC power supplies

## Rigol DP832

The DP832 currently has a presentation asset only. `assets/instruments/dp832.js`, loaded by `index.html`, exposes `window.InstrumentLabImages.dp832` as a transparent PNG data URL. Use it as the image source in a practice diagram when that practice requires a DC supply. It works offline and when opening `index.html` directly.

There is no configuration window, interactive control or supply regulation model. The CD4001BE delay practice uses it to represent a fixed 5 V supply from CH3 connected to the breadboard rails. A practice-specific summary card shows all three programmed voltages and output states: CH1 and CH2 at 0 V, disabled; CH3 at 5 V, enabled. The two CH3 leads leave its photographed output sockets downwards before turning towards the rails. The photographed display readings are static image content and must not be presented as calculated voltages or currents. The existing RC practice does not use the DP832.

Keep original reference images and manuals outside the repository. Publish only the embedded derived asset.
