import {build} from 'esbuild';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
await build({entryPoints:['releases/2026-10-01-workout/functions/api/submit-lead.js'],outfile:'audits/2026-10-01/server-test.cjs',bundle:true,platform:'node',format:'cjs'});
const req=createRequire(import.meta.url);const {onRequestPost}=req('../audits/2026-10-01/server-test.cjs');
const post=body=>onRequestPost({request:new Request('https://go.nort.vip/api/submit-lead',{method:'POST',body:JSON.stringify(body)}),env:{}});
let calls=[];globalThis.fetch=async(url,options)=>{calls.push({url,body:options.body});return new Response('{}',{status:200})};
for(const lastName of [undefined,'','   ',{},'x'.repeat(101)]) {const response=await post({toolName:'workout-planner',firstName:'Test',email:'qa@example.com',lastName});assert.equal(response.status,400)}assert.equal(calls.length,0);
const response=await post({toolName:'workout-planner',firstName:'Test',lastName:' QA ',email:'qa@example.com',fields:{}});const body=await response.json();assert.equal(body.captured,true);const fields=new URLSearchParams(calls[0].body);assert.equal(fields.get('fields[last_name]'),'QA');assert.equal(fields.get('fields[surname]'),'QA');assert.ok(calls[0].url.includes('9494194'));
console.log('PASS workout endpoint surname rejection and Kit field transmission, no network used.');
