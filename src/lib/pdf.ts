import { jsPDF } from "jspdf";
import type { Exercise, LeadData, PlanResult, QuizAnswers } from "../types";
import { labelsForAnswers } from "../components/Quiz";
import { buildApplyUrl } from "./analytics";
import { getExerciseIllustration } from "./exerciseIllustrations";
import { pdfLogo } from "./pdfBrand";
import { programCopy, isResistanceDay, weekLabel, weekDetail, exerciseSummary, exerciseCues, programGuidance, sessionLabel, reportAlternatives, reportNotice, bodyweightPullNotice } from "./programPresentation";

// The browser shapes Unicode names using its installed fallback fonts. jsPDF's
// standard Helvetica cannot encode CJK or shape scripts such as Thai.
function unicodeTitleImage(title: string, width: number, size: number): { data: string; height: number } | null {
  try {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const font = `700 ${size}px Arial, sans-serif`;
    ctx.font = font;
    const segmenter = (Intl as unknown as { Segmenter?: new (locale?: string, options?: {granularity: "grapheme"}) => {segment(s: string): Iterable<{segment: string}>} }).Segmenter;
    const graphemes = segmenter ? [...new segmenter(undefined, {granularity:"grapheme"}).segment(title)].map(part => part.segment) : Array.from(title);
    const lines: string[] = [];
    let line = "";
    for (const part of graphemes) {
      const next = line + part;
      if (line && ctx.measureText(next).width > width) {
        const boundary=line.lastIndexOf(" ");
        if (boundary>0) { lines.push(line.slice(0,boundary).trimEnd()); line=line.slice(boundary+1)+part; }
        else { lines.push(line.trimEnd()); line=part.trimStart(); }
      }
      else line = next;
    }
    if (line) lines.push(line.trimEnd());
    const height = Math.ceil(lines.length * size * 1.35);
    const scale = 3;
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    ctx.scale(scale, scale);
    ctx.font = font;
    ctx.fillStyle = "#FFFFFF";
    ctx.textBaseline = "top";
    lines.forEach((value, index) => ctx.fillText(value, 0, index * size * 1.35));
    return {data: canvas.toDataURL("image/png"), height};
  } catch { return null; }
}

/** Same report content and visual hierarchy as the screen, paginated for A4. */
export function buildPlanPdf(lead: LeadData, answers: QuizAnswers, result: PlanResult, images: Record<string,string> = {}) {
  const alternatives=reportAlternatives(answers,result);
  const reportExercises=[...result.schedule.filter(isResistanceDay).flatMap(day=>day.exercises),...alternatives.map(a=>a.exercise)];
  for(const exercise of reportExercises){const art=getExerciseIllustration(exercise.name);if(!art || !images[art.id])throw new Error(`Missing exercise artwork: ${exercise.name}. Please retry the PDF download.`);}
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
  const L = 40, W = 515, END = 762;
  const ink = "#0E0E0E", surface = "#1C1C1C", border = "#2A2A2A", olive = "#292F1D", lime = "#C3F74A", white = "#FFFFFF", muted = "#B8B8B8";
  let y = 84;
  const clean = (s:string) => s.replace(/[\u2010-\u2015]/g,"-").replace(/\u00a0/g," ");
  function font(size=10,bold=false,color=white) { doc.setFont("helvetica",bold?"bold":"normal"); doc.setFontSize(size); doc.setTextColor(color); }
  function lines(s:string,width=W,size=10,bold=false) { font(size,bold); return doc.splitTextToSize(clean(s),width) as string[]; }
  function th(s:string,width=W,size=10,bold=false) { return lines(s,width,size,bold).length*size*1.35; }
  function text(s:string,x:number,top:number,width=W,size=10,color=muted,bold=false) { const ls=lines(s,width,size,bold); font(size,bold,color);doc.text(ls,x,top+size,{lineHeightFactor:1.35});return top+ls.length*size*1.35; }
  function box(x:number,top:number,w:number,h:number,color=surface) { doc.setFillColor(color);doc.setDrawColor(border);doc.setLineWidth(.6);doc.roundedRect(x,top,w,h,7,7,"FD"); }
  function background() { doc.setFillColor(ink);doc.rect(0,0,595.28,841.89,"F");y=84; }
  function page() { doc.addPage();background(); }
  function room(h:number) { if(h>END-84)throw new Error("A workout report block is too tall for one page.");if(y+h>END)page(); }
  function section(title:string,eyebrow:string,note?:string,firstBlock=60) { const h=44+(note?th(note,W,9)+10:0);room(h+firstBlock);text(eyebrow.toUpperCase(),L,y,W,8,lime,true);y+=16;y=text(title,L,y,W,19,white,true)+10;if(note)y=text(note,L,y,W,9)+10; }
  function paragraph(s:string,size=9) {room(th(s,W,size)+12);y=text(s,L,y,W,size)+12;}
  background();
  const labels=labelsForAnswers(answers), left=310, gap=12, right=W-left-gap;
  let title=`${lead.firstName}, your training week is ready.`;
  const unicodeTitle=/[^\u0020-\u00ff]/u.test(title) ? unicodeTitleImage(title,left-32,21) : null;
  if (/[^\u0020-\u00ff]/u.test(title) && !unicodeTitle) title="Your training week is ready.";
  const titleHeight=unicodeTitle?.height ?? th(title,left-32,21,true);
  const heroHeight=Math.max(151,36+titleHeight+12+th("A simple program built around your time and equipment.",left-32,10)+16);
  box(L,y,left,heroHeight);box(L+left+gap,y,right,heroHeight,lime);
  text("YOUR PERSONALISED TRAINING PROGRAM",L+16,y+16,left-32,7.5,lime,true);
  if (unicodeTitle) {
    // The image preserves script shaping; this invisible text keeps the heading discoverable to PDF readers.
    font(21,true);
    doc.text("Your training week is ready.",L+16,y+57,{renderingMode:"invisible",maxWidth:left-32});
    doc.addImage(unicodeTitle.data,"PNG",L+16,y+36,left-32,unicodeTitle.height);
  }
  const subtitleTop=unicodeTitle ? y+36+unicodeTitle.height+12 : text(title,L+16,y+36,left-32,21,white,true)+12;
  text("A simple program built around your time and equipment.",L+16,subtitleTop,left-32,10);
  const sx=L+left+gap+14, sy=y;
  text("Your plan at a glance",sx,sy+16,right-28,9,ink,true);
  text(String(answers.trainingDays),sx,sy+43,70,29,ink,true);
  text(`${result.recommendedSessionTime}`,sx+78,sy+43,65,29,ink,true);
  text("min",sx+120,sy+61,30,9,ink,true);
  doc.setDrawColor("#99C13A");doc.line(sx+72,sy+43,sx+72,sy+98);
  text("sessions / week",sx,sy+85,75,8,ink);
  text("time budget",sx+78,sy+85,80,8,ink);
  doc.setDrawColor("#99C13A");doc.line(sx,sy+110,sx+right-28,sy+110);
  text(labels.equipment,sx,sy+122,right-28,10,ink,true);
  y+=heroHeight+20;

  const weekIntroH=76+th(programCopy.weekNote,W-32,8.5);
  const weekH=weekIntroH+19+7*35+8;
  room(weekH); const weekTop=y;box(L,y,W,weekH);
  text("YOUR SCHEDULE",L+16,y+14,W-32,8,lime,true);
  text(programCopy.weekTitle,L+16,y+30,W-32,18,white,true);
  text(programCopy.weekNote,L+16,y+59,W-32,8.5);
  y+=weekIntroH;
  text("DAY",L+12,y,W,7.5,muted,true);text("PLAN",L+82,y,W-100,7.5,muted,true);text("EST. TIME",L+W-58,y,50,7.5,muted,true);y+=19;
  result.schedule.forEach(d=>{const h=35;doc.setFillColor(isResistanceDay(d)?olive:surface);doc.rect(L+1,y,W-2,h,"F");text(`Day ${d.day}`,L+12,y+9,60,9,white,true);text(weekLabel(d),L+82,y+(!isResistanceDay(d)?4:9),W-160,10,isResistanceDay(d)?lime:white,true);if(!isResistanceDay(d))text(weekDetail(d),L+82,y+19,W-160,7.5);text(`${isResistanceDay(d)?"~":""}${d.duration} min`,L+W-58,y+10,50,9,white,true);doc.setDrawColor(border);doc.line(L+1,y+h,L+W-1,y+h);y+=h;});
  y=weekTop+weekH+20;

  const workouts=result.schedule.filter(isResistanceDay);
  const widths=[247,52,123,93];
  // Each row keeps the image, prescription and full setup guidance together.
  const workoutRows=(day:{exercises:Exercise[]})=>day.exercises.map(e=>{
    const base=Math.max(72,th(e.name,130,10,true)+th(exerciseSummary(e),130,8)+21,th(e.reps??e.time??"-",widths[2]-14,9)+24,th(e.rest??"As needed",widths[3]-14,9)+24);
    const cues=[...exerciseCues(e),...(e.notes?[e.notes]:[])];
    const cueHeight=cues.length?cues.reduce((sum,cue)=>sum+th(cue,W-32,8.5)+4,0)+14:0;
    return {e,base,cues,h:base+cueHeight};
  });
  function drawRows(rows:ReturnType<typeof workoutRows>) {
    rows.forEach((r,j)=>{
      let x=L;const nt=text(r.e.name,x+12,y+12,130,10,white,true);text(exerciseSummary(r.e),x+12,nt+4,130,8);
      const art=getExerciseIllustration(r.e.name);if(art){const at=y+(r.base-(art.viewLabel?63:53))/2;const data=images[art.id];if(!data)throw new Error(`Missing exercise artwork: ${r.e.name}. Please retry the PDF download.`);const scale=Math.min(83/art.width,53/art.height),aw=art.width*scale,ah=art.height*scale;doc.addImage(data,"PNG",x+151+(83-aw)/2,at+(53-ah)/2,aw,ah,art.id,"FAST");if(art.viewLabel)text(art.viewLabel,x+151,at+54,83,6.5,muted);}
      x+=widths[0];text(String(r.e.sets??"-"),x+7,y+(r.base-12)/2,widths[1]-14,9,white);x+=widths[1];text(r.e.reps??r.e.time??"-",x+7,y+(r.base-12)/2,widths[2]-14,9,white);x+=widths[2];text(r.e.rest??"As needed",x+7,y+(r.base-12)/2,widths[3]-14,9,white);
      if(r.cues.length){let cy=y+r.base; r.cues.forEach(cue=>{cy=text(cue,L+16,cy,W-32,8.5,muted)+4;});}
      if(j<rows.length-1){doc.setDrawColor(border);doc.line(L+1,y+r.h,L+W-1,y+r.h);}y+=r.h;
    });
  }
  const practiceNote="Light practice: use easy resistance and finish each set with 3-4 good reps left.";
  const practiceH=(day:typeof workouts[number])=>day.lightPractice?th(practiceNote,W-24,8.5)+16:0;
  const iw=(W-32)/3;
  const ih=Math.max(...programCopy.instructions.map(v=>th(v.title,iw-16,9,true)+th(v.text,iw-16,8.5)))+32;
  page();section(programCopy.workoutsTitle,"Train from these sheets",programCopy.workoutsNote,ih+120);
  box(L,y,W,ih,olive);doc.setFillColor(lime);doc.rect(L,y+7,2,ih-14,"F");programCopy.instructions.forEach((v,i)=>{const x=L+12+i*(iw+4);const t=text(v.title,x,y+12,iw-16,9,white,true)+5;text(v.text,x,t,iw-16,8.5);});y+=ih+12;
  const notice=reportNotice(result);if(notice){const noticeH=th(notice,W-32,9)+24;room(noticeH);doc.setFillColor("#151B20");doc.setDrawColor("#6A9BCC");doc.roundedRect(L,y,W,noticeH,7,7,"FD");text(notice,L+16,y+12,W-32,9,"#D7E7F5");y+=noticeH+12;}
  const pullNotice=bodyweightPullNotice(answers);if(pullNotice){const noticeH=th(pullNotice,W-32,9)+24;room(noticeH);doc.setFillColor("#151B20");doc.setDrawColor("#6A9BCC");doc.roundedRect(L,y,W,noticeH,7,7,"FD");text(pullNotice,L+16,y+12,W-32,9,"#D7E7F5");y+=noticeH+12;}
  if(answers.limitations.some(v=>v!=="none"))paragraph(programCopy.caution);
  workouts.forEach(day=>{
    const rows=workoutRows(day);let index=0;
    while(index<rows.length){
      const header=64+practiceH(day)+26;
      room(header+rows[index].h);
      let count=0,rowsH=0;while(index+count<rows.length && y+header+rowsH+rows[index+count].h<=END){rowsH+=rows[index+count].h;count++;}
      const h=header+rowsH;box(L,y,W,h);doc.setFillColor(olive);doc.roundedRect(L+.5,y+.5,W-1,63,7,7,"F");doc.rect(L+.5,y+52,W-1,12,"F");
      doc.setFillColor(lime);doc.roundedRect(L+12,y+12,45,17,4,4,"F");text(`Day ${day.day}`,L+20,y+15,40,8,ink,true);
      text(`${sessionLabel(day)}${index?" (continued)":""}`,L+12,y+34,W-100,16,white,true);doc.setFillColor("#384520");doc.roundedRect(L+W-76,y+22,64,23,11,11,"F");text(`~${day.duration} min`,L+W-63,y+27,50,9,lime,true);
      y+=64;if(day.lightPractice){text(practiceNote,L+12,y+8,W-24,8.5,lime);y+=practiceH(day);}let x=L;["EXERCISE","SETS","REPS / TIME","REST"].forEach((v,i)=>{text(v,x+(i===0?12:7),y+8,widths[i]-14,7.5,muted,true);x+=widths[i];});y+=26;
      drawRows(rows.slice(index,index+count));index+=count;y+=16;
    }
  });

  if(alternatives.length){
    const first=alternatives[0];
    section("Exercise alternatives","Use when needed","Replace the named exercise only on the indicated day. Use the sets, reps and rest shown for its alternative.",110+workoutRows({exercises:[first.exercise]})[0].h);
    alternatives.forEach(a=>{
      const rows=workoutRows({exercises:[a.exercise]});
      const label=`Instead of ${a.insteadOf} - ${a.days.length===1?"Day":"Days"} ${a.days.join(", ")}`;
      const headerH=th(label,W-24,11,true)+th(a.reason,W-24,8.5)+30;
      const h=headerH+26+rows[0].h;room(h);box(L,y,W,h);
      doc.setFillColor(olive);doc.roundedRect(L+.5,y+.5,W-1,headerH,7,7,"F");doc.rect(L+.5,y+headerH-7,W-1,7,"F");
      const next=text(label,L+12,y+12,W-24,11,lime,true)+5;text(a.reason,L+12,next,W-24,8.5);y+=headerH;
      let x=L;["EXERCISE","SETS","REPS / TIME","REST"].forEach((v,i)=>{text(v,x+(i===0?12:7),y+8,widths[i]-14,7.5,muted,true);x+=widths[i];});y+=26;
      drawRows(rows);y+=12;
    });
  }
  const cw=(W-12)/2;
  const guidance=programGuidance(answers,result);
  const guidanceRows=[];
  for(let i=0;i<guidance.length;i+=2){const pair=guidance.slice(i,i+2);const h=Math.max(...pair.map(v=>th(v.title,cw-24,11,true)+th(v.text,cw-24,9)))+38;guidanceRows.push({pair,h});}
  // Keep this short section and its next-step card together, rather than orphaning the CTA.
  // Keep the final advice and coaching card together when the complete group fits.
  const guidanceGroupH=44+guidanceRows.reduce((sum,row)=>sum+row.h+12,0)+133;
  room(guidanceGroupH<=END-84?guidanceGroupH:44+guidanceRows[0].h);
  section(programCopy.guidanceTitle,"Repeat, then progress",undefined,guidanceRows[0].h);
  guidanceRows.forEach(({pair,h})=>{room(h);pair.forEach((v,j)=>{const x=L+j*(cw+12);box(x,y,cw,h);doc.setFillColor("#607B2B");doc.rect(x+1,y+1,cw-2,3,"F");const t=text(v.title,x+12,y+18,cw-24,11,lime,true)+7;text(v.text,x+12,t,cw-24,9);});y+=h+12;});
  const ctaH=133;room(ctaH);box(L,y,W,ctaH,lime);text("YOUR NEXT STEP",L+16,y+14,W-32,8,ink,true);text(programCopy.coachingTitle,L+16,y+32,W-32,18,ink,true);text(programCopy.coachingBody,L+16,y+62,W-32,10,ink);doc.setFillColor(ink);doc.roundedRect(L+16,y+92,180,27,4,4,"F");text("Apply for NORT coaching",L+28,y+100,160,10,white,true);doc.link(L+16,y+92,180,27,{url:buildApplyUrl("workout-planner-pdf","https://go.nort.vip/apply/")});
  const pages=doc.getNumberOfPages();for(let i=1;i<=pages;i++){doc.setPage(i);const img=doc.getImageProperties(pdfLogo);doc.addImage(pdfLogo,"PNG",L,20,37,37*img.height/img.width,"nort-logo","FAST");text("NORT FITNESS",L+50,24,250,12,lime,true);text("FREE 7-DAY PROGRAM",L+50,44,250,8,muted,true);doc.setDrawColor(border);doc.line(L,783,L+W,783);text(programCopy.footer,L,790,W-42,7,muted);text(`${i} / ${pages}`,L+W-25,790,25,7,muted);text("Copyright 2026 NORT. All rights reserved.",L,806,W,7,muted);}
  return doc;
}
const imageCache = new Map<string,Promise<string>>();
export async function loadPlanPdfImages(result:PlanResult,answers?:QuizAnswers):Promise<Record<string,string>> {
  const alternativeNames=answers?reportAlternatives(answers,result).map(a=>a.exercise.name):[];
  const names=[...new Set([...result.schedule.filter(isResistanceDay).flatMap(day=>day.exercises.map(e=>e.name)),...alternativeNames])];
  return Object.fromEntries(await Promise.all(names.map(async name=>{
    const art=getExerciseIllustration(name);
    if(!art)throw new Error(`No exercise artwork is available for ${name}.`);
    let loading=imageCache.get(art.id);
    if(!loading){
      loading=(async()=>{const response=await fetch(art.src);if(!response.ok)throw new Error(`Exercise artwork could not load (${name}).`);const blob=await response.blob();if(!blob.type.startsWith("image/"))throw new Error(`Exercise artwork is unavailable (${name}).`);return await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error(`Exercise artwork could not be read (${name}).`));reader.readAsDataURL(blob);});})();
      imageCache.set(art.id,loading);loading.catch(()=>imageCache.delete(art.id));
    }
    return [art.id,await loading] as const;
  })));
}
export async function createPlanPdfUrl(lead:LeadData,answers:QuizAnswers,result:PlanResult){const images=await loadPlanPdfImages(result,answers);return URL.createObjectURL(buildPlanPdf(lead,answers,result,images).output("blob"));}
export async function downloadPlanPdf(lead:LeadData,answers:QuizAnswers,result:PlanResult){const images=await loadPlanPdfImages(result,answers);const name=lead.firstName.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"");buildPlanPdf(lead,answers,result,images).save(`nort-7-day-training-plan-${name||"plan"}.pdf`);}
