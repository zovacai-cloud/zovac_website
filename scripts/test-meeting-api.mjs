import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {sendMeetingRequest,publicMeetingContext} from '../src/lib/meeting-calendar.ts';
const originalFetch=globalThis.fetch;
const endpoint='https://script.google.com/macros/s/test-deployment/exec';
let calls=[],checks=0;
async function check(name,fn){await fn();checks++;console.log('✓ '+name);}
try {
 globalThis.fetch=async(url,options)=>{calls.push({url,options});return Response.json({ok:true,data:{zone:'Asia/Kolkata',slots:[],booking:null}});};
 await check('unconfigured and unexpected endpoints fail before network access',async()=>{
  await assert.rejects(()=>sendMeetingRequest('','view',publicMeetingContext),/being set up/);
  await assert.rejects(()=>sendMeetingRequest('https://other.invalid','view',publicMeetingContext),/being set up/);assert.equal(calls.length,0);
 });
 await check('browser talks directly to Apps Script without credentials or preflight headers',async()=>{
  const result=await sendMeetingRequest(endpoint,'view',publicMeetingContext);
  assert.equal(result.booking,null);assert.equal(calls.length,1);const call=calls[0];assert.equal(call.url,endpoint);
  assert.equal(call.options.credentials,'omit');assert.equal(call.options.mode,'cors');assert.equal(call.options.redirect,'follow');
  assert.equal(call.options.headers['Content-Type'],'text/plain;charset=UTF-8');
  assert.ok(!JSON.stringify(call).includes('secret'));assert.ok(!JSON.stringify(call).includes('/api/meetings'));
 });
 await check('booking credentials stay in request body rather than query strings',async()=>{
  await sendMeetingRequest(endpoint,'view',{id:'private-booking',token:'private-token',admin:true});
  const call=calls.at(-1);assert.equal(call.url,endpoint);assert.equal(JSON.parse(call.options.body).context.token,'private-token');
 });
 await check('invalid actions never reach the endpoint',async()=>{
  const before=calls.length;await assert.rejects(()=>sendMeetingRequest(endpoint,'delete',publicMeetingContext),/Unknown/);assert.equal(calls.length,before);
 });
 await check('saved request acknowledgement is required for success',async()=>{
  globalThis.fetch=async()=>Response.json({ok:true,data:{message:'Request saved.'}});
  const result=await sendMeetingRequest(endpoint,'request',publicMeetingContext,{input:{requestId:'same-request-id'}});assert.equal(result.message,'Request saved.');
  globalThis.fetch=async()=>Response.json({ok:true});await assert.rejects(()=>sendMeetingRequest(endpoint,'request',publicMeetingContext),/unexpected response/);
 });
 await check('business errors remain readable',async()=>{
  globalThis.fetch=async()=>Response.json({ok:false,message:'That time is no longer available.'});
  await assert.rejects(()=>sendMeetingRequest(endpoint,'request',publicMeetingContext),/no longer available/);
 });
 await check('blocked, opaque, login and timeout responses never imply success or retry mutations',async()=>{
  for(const mock of [async()=>{throw new TypeError('Failed to fetch');},async()=>({ok:false,type:'opaque'}),async()=>new Response('<html>Sign in</html>'),async()=>{throw new DOMException('Timeout','TimeoutError');}]){
   let attempts=0;globalThis.fetch=async(...args)=>{attempts++;return mock(...args);};
   await assert.rejects(()=>sendMeetingRequest(endpoint,'request',publicMeetingContext),/couldn’t confirm/);assert.equal(attempts,1);
  }
 });
 await check('calendar presentation is shared and Netlify compute is absent',()=>{
  const page=readFileSync('src/sections/MeetingPage.tsx','utf8'),process=readFileSync('src/sections/Process.tsx','utf8');
  assert.ok(page.includes('className="nav-logo"'));assert.ok(page.includes('className="logo-dot"'));
  assert.ok(page.includes('<MeetingBooking'));assert.ok(process.includes('<MeetingBooking'));
  assert.ok(!existsSync('netlify/functions/meetings.mjs'));assert.ok(!readFileSync('netlify.toml','utf8').includes('[functions]'));
 });
 console.log(`${checks} direct-connection checks passed.`);
} finally {globalThis.fetch=originalFetch;}
