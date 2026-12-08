import {build} from 'esbuild';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const out='audits/2026-10-15-library';fs.mkdirSync(out,{recursive:true});
await build({stdin:{contents:"export * from './src/lib/exerciseIllustrations'; export * from './src/lib/pdf'; export * from './src/lib/planLogic';",resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',outfile:`${out}/pdf-fixtures.cjs`});
const api=createRequire(import.meta.url)(`../${out}/pdf-fixtures.cjs`);
const pdfImages=Object.fromEntries(Object.values(api.exerciseIllustrations).map(art=>[art.id,'data:image/png;base64,'+fs.readFileSync('public/exercises-premium/'+art.id+'.png').toString('base64')]));
globalThis.window={location:{search:''}};globalThis.document={referrer:''};
const base={fitnessLevel:'active',trainingLocation:'home',mainGoal:'fat_loss',sessionTime:20,trainingDays:2,equipment:'bodyweight',workoutStyle:'hypertrophy',limitations:['none'],obstacle:'busy'};
const fixtures=[['bodyweight-20',base],['hotel-bodyweight',{...base,trainingLocation:'hotel',fitnessLevel:'beginner'}],['park-beginner',{...base,trainingLocation:'calisthenics_park',equipment:'park_bars',fitnessLevel:'beginner',sessionTime:45,trainingDays:4}],['park-advanced',{...base,trainingLocation:'calisthenics_park',equipment:'park_bars',fitnessLevel:'advanced',sessionTime:60,trainingDays:4}],['kettlebell',{...base,equipment:'kettlebell',sessionTime:45,trainingDays:4}],['dumbbells',{...base,equipment:'free_weights',sessionTime:45,trainingDays:4}],['bands',{...base,equipment:'bands',sessionTime:45,trainingDays:4}],['gym-60',{...base,trainingLocation:'gym',equipment:'full_gym',sessionTime:60,trainingDays:4}],['long-names',{...base,equipment:'bands',sessionTime:60,trainingDays:4,limitations:['knee']}],['constraints',{...base,equipment:'bands',sessionTime:30,limitations:['knee','back','shoulder']}]];
fixtures.push(['max-long-six',{...base,equipment:'full_gym',sessionTime:60,trainingDays:4}]);
for(const [name,answers] of fixtures){const result=api.generatePlan(answers);if(name==='max-long-six'){for(const d of result.schedule.filter(d=>d.title.startsWith('Full Body'))){d.exercises=[{name:'Dumbbell Romanian deadlift',sets:4,reps:'10-12',rest:'90 sec'},{name:'Wall push-up with feet closer to the wall',sets:4,reps:'8-12',rest:'90 sec'},{name:'Seated band row with less band stretch',sets:4,reps:'10-12',rest:'90 sec'},{name:'Dead bug moving one heel at a time',sets:2,reps:'6 per side',rest:'30 sec'},{name:'Standing calf raise',sets:4,reps:'12-15',rest:'45 sec'},{name:'Standing shoulder-blade squeeze',sets:4,reps:'10 slow reps',rest:'45 sec'}];}}const doc=api.buildPlanPdf({firstName:'Allan',lastName:'Test',email:'qa@example.com'},answers,result,pdfImages);fs.writeFileSync(`${out}/${name}.pdf`,Buffer.from(doc.output('arraybuffer')));}

// Catalogue proofs use multiple valid seven-day documents. Four workouts per
// document keep the normal weekly layout while covering the entire catalogue.
const allNames=Object.keys(api.exerciseIllustrations), covered=[];
const pagesPerFixture=4, exercisesPerWorkout=5, capacity=pagesPerFixture*exercisesPerWorkout;
for(let offset=0;offset<allNames.length;offset+=capacity){
 const answers={...base,equipment:"full_gym",sessionTime:60,trainingDays:4};
 const cataloguePlan=api.generatePlan(answers);
 const chunk=allNames.slice(offset,offset+capacity); covered.push(...chunk);
 let index=0;
 cataloguePlan.schedule=cataloguePlan.schedule.flatMap(d=>{
  if(!d.title.startsWith("Full Body"))return [d];
  const names=chunk.slice(index,index+exercisesPerWorkout);index+=exercisesPerWorkout;
  // Unused training slots become recovery, keeping the schedule seven days long.
  if(!names.length)return [{...d,title:"Steps + Recovery",focus:"Easy movement",exercises:[],duration:20}];
  return [{...d,exercises:names.map(name=>({name,sets:3,reps:"8-12",rest:"60 sec"}))}];
 });
 const filename=`all-exercises-${1+Math.floor(offset/capacity)}.pdf`;
 fs.writeFileSync(`${out}/${filename}`,Buffer.from(api.buildPlanPdf({firstName:"Allan",lastName:"Test",email:"qa@example.com"},answers,cataloguePlan,pdfImages).output("arraybuffer")));
}
if(covered.length!==allNames.length || new Set(covered).size!==allNames.length)throw new Error("Catalogue fixture omitted an exercise");
fs.writeFileSync(`${out}/catalogue-fixture-coverage.json`,JSON.stringify({count:covered.length,exercises:covered},null,2));
console.log(`Generated representative fixtures and all ${covered.length} catalogue exercises across ${Math.ceil(allNames.length/capacity)} documents.`);
