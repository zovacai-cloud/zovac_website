import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync('apps-script/meetings/Code.gs','utf8');
function fixture(calendar) {
 const properties=new Map(),triggers=[],logs=[];let creates=0,calendarIDs=[];
 const sheet={setName(){return this;},appendRow(){return this;}};
 const workbook={getSheets:()=>[sheet],getId:()=> 'existing-or-created-book',getUrl:()=> 'https://docs.google.com/spreadsheets/d/test-book'};
 const context=vm.createContext({
  console:{log:line=>logs.push(line)},
  PropertiesService:{getScriptProperties:()=>({getProperty:key=>properties.get(key),setProperty:(key,value)=>properties.set(key,value)})},
  LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  SpreadsheetApp:{create(){creates++;return workbook;},openById:()=>workbook},
  ScriptApp:{getProjectTriggers:()=>triggers,newTrigger:handler=>({timeBased(){return this;},everyMinutes(n){assert.equal(n,5);return this;},create(){triggers.push({getHandlerFunction:()=>handler});}})},
  ...(calendar ? {Calendar:{Calendars:{get(id){calendarIDs.push(id);if(calendar==='denied')throw new Error('API has not been enabled');return {id};}},Events:{}}} : {})
 });
 vm.runInContext(source,context);
 return {context,properties,triggers,logs,calendarIDs,get creates(){return creates;}};
}
const missing=fixture(false);
assert.throws(()=>missing.context.setupMeetings(),/Google Calendar API is not enabled.*Services/);
assert.equal(missing.creates,0);assert.equal(missing.triggers.length,0);
console.log('✓ missing service gives actionable instructions before any writes');
const denied=fixture('denied');
assert.throws(()=>denied.context.setupMeetings(),/standard Google Cloud project/);
assert.equal(denied.creates,0);assert.equal(denied.triggers.length,0);
console.log('✓ API/access failure stops setup before any writes');
const ready=fixture(true);
ready.context.MEETING.busyCalendars=['primary','secondary@example.com'];
ready.context.setupMeetings();
assert.deepEqual(ready.calendarIDs,['primary','secondary@example.com']);assert.equal(ready.creates,1);assert.equal(ready.triggers.length,1);assert.ok(ready.logs.some(line=>line.startsWith('Setup complete.')));
console.log('✓ configured service verifies every blocking calendar and installs setup');
ready.context.setupMeetings();assert.equal(ready.creates,1);assert.equal(ready.triggers.length,1);
console.log('✓ rerunning setup reuses existing workbook and trigger');
const partial=fixture(true);partial.properties.set('MEETING_SHEET_ID','existing-or-created-book');partial.context.setupMeetings();
assert.equal(partial.creates,0);assert.equal(partial.triggers.length,1);
console.log('✓ earlier partial setup recovers without creating another workbook');
