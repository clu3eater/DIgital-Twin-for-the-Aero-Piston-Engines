// Run: node test-overview.cjs (from this directory).
const {buildSync} = require('esbuild');
const entry = `
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {login, logout} from './src/lib/api';
import {OverviewPage} from './src/pages/Overview';
import assert from 'node:assert/strict';
const scopes = ['read:telemetry','read:health','read:alerts','read:mission'];
globalThis.fetch = async () => ({ok:true,status:200,json:async()=>({access_token:'test',role:'ROLE_OPERATOR',scopes})});
await login('test-operator','disposable');
const marker = {authorised:false,scope:'read:prognostics'};
const base = {twin:{reported:{},alerts:{active:[]}},history:{},health:{},fusion:{},display:{},mission:{},maintenance:marker,rul:marker,survival:marker};
for (const forecasts of [marker, undefined, null, []]) {
 for (const commander of [false,true]) {
 const html = renderToStaticMarkup(React.createElement(OverviewPage,{commander,snap:{...base,fault_forecast:forecasts},canGo:p=>p==='ENGINE',go(){}}));
 assert.ok(html.includes('Real-time parameters'));
 assert.ok(!html.includes('Faults needing action'));
 if(commander){assert.ok(html.includes('engine-metric-card'));assert.ok(!html.includes('View health'));assert.ok(html.includes('View parameters'));}
 }
}
scopes.push('read:prognostics');
const html = renderToStaticMarkup(React.createElement(OverviewPage,{snap:{...base,fault_forecast:[{mode:'test_fault',reportable:true,hours_to_action:10}]},go(){}}));
assert.ok(html.includes('10 h'));
logout();
console.log('PASS: redacted, missing, null, empty and authorised forecast rendering.');
`;
const out = buildSync({stdin:{contents:entry,resolveDir:__dirname,sourcefile:'regression.tsx',loader:'tsx'},bundle:true,loader:{'.css':'empty'},platform:'node',format:'esm',banner:{js:"import {createRequire} from 'node:module'; const require = createRequire(" + JSON.stringify(__filename) + ");"},write:false});
import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64')).catch(e=>{console.error(e.message);process.exitCode=1;});
