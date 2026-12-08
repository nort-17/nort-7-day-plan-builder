import { build } from 'esbuild';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
fs.mkdirSync('audits/2026-10-15-library',{recursive:true});
await build({stdin:{contents:`export * from './src/lib/exerciseIllustrations'; export * from './src/lib/exerciseGuides'; export * from './src/lib/planLogic'; export * from './src/lib/workoutData'; export * from './src/lib/trainingState'; export * from './src/lib/storage'; export * from './src/lib/lead'; export * from './src/lib/pdf'; export * from './src/components/Quiz'; export * from './src/lib/analytics'; export * from './src/components/ResultsDashboard';`,resolveDir:process.cwd()},bundle:true,external:['react','react/jsx-runtime','react-dom'],platform:'node',format:'cjs',outfile:'audits/2026-10-15-library/test-bundle.cjs'});
const api=require('../audits/2026-10-15-library/test-bundle.cjs');
const pdfImages=Object.fromEntries(Object.values(api.exerciseIllustrations).map(art=>[art.id,'data:image/png;base64,'+fs.readFileSync('public/exercises-premium/'+art.id+'.png').toString('base64')]));
const saved=new Map();
globalThis.localStorage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)};
globalThis.window={location:{search:'?utm_content=qa'},setTimeout,clearTimeout};
globalThis.document={referrer:''};
const base={fitnessLevel:'active',trainingLocation:'home',mainGoal:'fat_loss',sessionTime:20,trainingDays:2,equipment:'bodyweight',workoutStyle:'hypertrophy',limitations:['none'],obstacle:'busy'};
let count=0;
for(const [name,art] of Object.entries(api.exerciseIllustrations)){assert.ok(api.getExerciseGuide(name),`Missing guide: ${name}`);assert.ok(fs.existsSync(`public/exercises-premium/${art.id}.png`),`Missing artwork: ${name}`);}
for(const trainingLocation of ['gym','home','calisthenics_park','hotel']) for(const equipment of ['bodyweight','bands','free_weights','full_gym','kettlebell','park_bars']) for(const sessionTime of [20,30,45,60]) for(const trainingDays of [1,2,3,4]) for(const limitations of [['none'],['knee'],['back'],['shoulder'],['knee','back','shoulder']]) {
 const answers={...base,trainingLocation,equipment,sessionTime,trainingDays,limitations};
 const plan=api.generatePlan(answers); assert.equal(plan.schedule.length,7);
 const training=plan.schedule.filter(d=>d.title.startsWith('Full Body'));
 assert.equal(training.length,trainingDays);
 assert.ok(training.every(d=>d.exercises.every(e=>api.getExerciseIllustration(e.name) && api.getExerciseGuide(e.name))),"Missing exercise illustration or guide");
 assert.ok(plan.exerciseSwaps.every(s=>api.getExerciseIllustration(s.useThis) && api.getExerciseGuide(s.useThis)),"Missing swap artwork or guide");
 assert.ok(training.every(d=>d.duration<=sessionTime && d.exercises.length<=5));
 const moves=[...training.flatMap(d=>d.exercises),...plan.badDayWorkout.exercises];
 if(equipment==='bodyweight') assert.ok(moves.every(e=>!/dumbbell|band |machine|cable|leg press|goblet/i.test(e.name)),JSON.stringify(answers));
 if(equipment==='bands') assert.ok(moves.every(e=>!/dumbbell|machine|cable|leg press|goblet/i.test(e.name)));
 if(limitations.includes('knee')) assert.ok(moves.every(e=>!/squat|leg press|lunge/i.test(e.name)));
 if(limitations.includes('back')) assert.ok(moves.every(e=>!/deadlift|row|prone/i.test(e.name)));
 if(limitations.includes('shoulder')) assert.ok(moves.every(e=>!/press|push-up|row|prone|shoulder-blade/i.test(e.name)));
 assert.equal(plan.badDayWorkout.duration,5); assert.ok(plan.badDayWorkout.exercises.every(e=>e.sets===1 && e.reps && e.rest));
 count++;
}
assert.notDeepEqual(api.generatePlan(base).schedule[0].exercises,api.generatePlan({...base,sessionTime:30}).schedule[0].exercises);
assert.equal(api.isCompleteAnswers({...base,trainingDays:9}),false);
assert.equal(api.isCompleteAnswers({...base,limitations:['none','knee']}),false);
assert.equal(api.isCompleteAnswers(base),true);
assert.equal(api.makeCalendarUrl('Test',20,''),'');
const cal=new URL(api.makeCalendarUrl('Test',20,'2026-10-10T15:30')); const times=cal.searchParams.get('dates').split('/'); assert.equal(times.length,2); assert.ok(cal.searchParams.get('text')==='Test');
const state=api.emptyTrainingState(); state.week=2; state.logs['1:1:full:Bodyweight squat']={load:'12',reps:'10,10',unit:'kg',exercise:'full:Bodyweight squat',updatedAt:'2026-10-01'}; api.saveTrainingState(state); assert.deepEqual(api.loadTrainingState(),state);
saved.set('nort-workout-training-v1',JSON.stringify({week:1,logs:{bad:null},completions:{bad:'yes'},slots:{bad:42}})); assert.deepEqual(api.loadTrainingState(),api.emptyTrainingState());
const oldStorage=globalThis.localStorage; globalThis.localStorage={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')},removeItem(){throw Error('blocked')}};
assert.equal(api.saveTrainingState(state),false); assert.deepEqual(api.loadTrainingState(),api.emptyTrainingState()); api.storage.saveAnswers(base); api.storage.clearAll(); globalThis.localStorage=oldStorage;
const plan=api.generatePlan(base);const lead={firstName:'Release',lastName:'Test',email:'qa@example.com'};
let sent; globalThis.fetch=async(_,options)=>{sent=JSON.parse(options.body);return new Response(JSON.stringify({ok:true,captured:true}),{status:200})}; assert.equal((await api.submitLead(lead,base,plan)).ok,true); assert.equal(sent.lastName,'Test');assert.equal(sent.fields.last_name,'Test');
for(const [status,body] of [[200,{ok:true,captured:false}],[500,{ok:true,captured:true}],[200,{}]]) {globalThis.fetch=async()=>new Response(JSON.stringify(body),{status});assert.equal((await api.submitLead(lead,base,plan)).ok,false)}
globalThis.fetch=async()=>{throw Error('offline')};assert.equal((await api.submitLead(lead,base,plan)).ok,false);
assert.equal(new URL(api.buildApplyUrl('workout-planner')).pathname,'/apply/');
for(const [name,answers] of [['bodyweight-20',base],['gym-60',{...base,equipment:'full_gym',sessionTime:60,trainingDays:4}],['constraints',{...base,limitations:['knee','back','shoulder'],equipment:'bands',sessionTime:30}]]) {
 const doc=api.buildPlanPdf(lead,answers,api.generatePlan(answers),pdfImages);fs.writeFileSync(`audits/2026-10-15-library/${name}.pdf`,Buffer.from(doc.output('arraybuffer')));
}
const React=require('react');const {renderToStaticMarkup}=require('react-dom/server');const markup=renderToStaticMarkup(React.createElement(api.ResultsDashboard,{lead,answers:base,result:plan,onReset:()=>{},captureMessage:'',onRetryCapture:()=>{},retrying:false,storageNotice:false}));assert.ok(!/<(input|select|textarea)(\s|>)/.test(markup));assert.equal((markup.match(/<table/g)||[]).length,base.trainingDays+1);assert.ok(markup.includes('Download workout PDF'));assert.ok(!markup.includes('Start workout')); assert.ok(!markup.includes('Only have 5 minutes')); assert.ok(!markup.includes('short backup'));
console.log(`PASS ${count} plan combinations, saved-state recovery, blocked storage, capture response failures, calendar and apply paths; generated 3 PDF profiles.`);


assert.equal(Object.keys(api.exerciseIllustrations).length,44);assert.equal(new Set(Object.values(api.exerciseIllustrations).map(v=>v.id)).size,44);
