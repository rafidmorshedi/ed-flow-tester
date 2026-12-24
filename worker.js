importScripts('engine.js');
onmessage = e => { try { postMessage({ i: e.data.i, r: ED.run(ED.settings(e.data.j.p), e.data.j) }); } catch (x) { postMessage({ i: e.data.i, error: String(x) }); } };
