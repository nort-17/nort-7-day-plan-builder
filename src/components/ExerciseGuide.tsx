import { useId } from "react";
import { getExerciseGuide, type MovementPattern } from "../lib/exerciseGuides";

// Static illustrations deliberately avoid autoplay and remain identical with reduced motion.
function MovementSketch({ name, pattern, movement }: { name: string; pattern: MovementPattern; movement: string }) {
  const standing = "M45 25 L45 58 M45 35 L25 48 M45 35 L65 48 M45 58 L30 85 M45 58 L60 85";
  const poses: Record<MovementPattern, [string, string]> = {
    squat: [standing, "M45 39 L50 59 M45 46 L25 42 M45 46 L65 42 M50 59 L25 65 L30 85 M50 59 L70 65 L60 85"],
    hinge: [standing, "M28 40 L55 58 M35 44 L32 68 M40 47 L43 70 M55 58 L48 85 M55 58 L67 85"],
    press: ["M45 25 L45 58 M45 35 L58 42 L67 33 M45 58 L30 85 M45 58 L60 85", "M45 25 L45 58 M45 35 L77 35 M45 58 L30 85 M45 58 L60 85"],
    pull: ["M45 25 L45 58 M45 35 L28 12 M45 35 L62 12 M45 58 L30 85 M45 58 L60 85", "M45 25 L45 58 M45 35 L25 38 L28 12 M45 35 L65 38 L62 12 M45 58 L30 85 M45 58 L60 85"],
    curl: [standing, "M45 25 L45 58 M45 35 L25 48 L35 30 M45 35 L65 48 L55 30 M45 58 L30 85 M45 58 L60 85"],
    extension: ["M45 25 L45 58 M45 35 L62 42 L65 28 M45 58 L30 85 M45 58 L60 85", "M45 25 L45 58 M45 35 L62 42 L65 61 M45 58 L30 85 M45 58 L60 85"],
    row: ["M35 25 L35 58 M35 35 L72 38 M35 58 L60 60 L70 85", "M35 25 L35 58 M35 35 L52 46 L40 45 M35 58 L60 60 L70 85"],
    bridge: ["M20 72 L53 72 L70 52 L83 77", "M20 72 L53 52 L70 52 L83 77"],
    core: ["M20 73 L53 73 L53 48 L72 48 M30 73 L30 38", "M20 73 L53 73 L80 77 M30 73 L12 50"],
    calf: [standing, "M45 18 L45 51 M45 28 L25 41 M45 28 L65 41 M45 51 L30 78 L38 85 M45 51 L60 78 L68 85"],
    split: ["M45 25 L45 58 M45 35 L25 48 M45 35 L65 48 M45 58 L25 85 M45 58 L75 85", "M45 38 L45 65 M45 48 L25 55 M45 48 L65 55 M45 65 L23 65 L25 85 M45 65 L70 78 L75 85"],
    squeeze: ["M45 25 L45 58 M45 35 L23 48 M45 35 L67 48 M45 58 L30 85 M45 58 L60 85", "M45 25 L45 58 M45 35 L32 48 M45 35 L58 48 M45 58 L30 85 M45 58 L60 85"],
  };
  type Pose = { body: string; head: [number, number]; equipment?: string };
  const specific: Record<string, [Pose, Pose]> = {
    "Leg press": [
      { body: "M25 36 L35 66 L56 54 L65 37", head: [22, 27], equipment: "M16 36 L27 72 H44 M62 29 L72 44" },
      { body: "M25 36 L35 66 L58 44 L81 22", head: [22, 27], equipment: "M16 36 L27 72 H44 M77 15 L87 30" },
    ],
    "Machine chest press": [
      { body: "M32 29 L32 61 L59 61 L63 85 M32 38 L48 49 L52 37", head: [32, 19], equipment: "M24 29 V68 H49 M49 34 H56 M63 85 H74" },
      { body: "M32 29 L32 61 L59 61 L63 85 M32 38 H73", head: [32, 19], equipment: "M24 29 V68 H49 M72 34 V42 M63 85 H74" },
    ],
    "Dumbbell floor press": [
      { body: "M22 78 H54 L70 58 L86 78 M31 78 L47 78 L47 57", head: [13, 77], equipment: "M42 56 H52 M42 52 V60 M52 52 V60" },
      { body: "M22 78 H54 L70 58 L86 78 M31 78 V36", head: [13, 77], equipment: "M26 35 H36 M26 31 V39 M36 31 V39" },
    ],
    "Prone W raise": [
      { body: "M43 30 V57 M43 57 L30 84 M43 57 L56 84 M43 36 L23 49 L15 34 M43 36 L63 49 L71 34", head: [43, 20], equipment: "M4 8 H82 V90 H4 Z" },
      { body: "M43 30 V57 M43 57 L30 84 M43 57 L56 84 M43 36 L23 43 L15 28 M43 36 L63 43 L71 28", head: [43, 20], equipment: "M4 8 H82 V90 H4 Z M12 40 V31 M9 34 L12 31 L15 34 M74 40 V31 M71 34 L74 31 L77 34" },
    ],
    "One-arm dumbbell row": [
      { body: "M27 39 L59 53 M36 43 L38 70 M44 46 L44 73 M59 53 L52 85 M59 53 L76 85", head: [19, 34], equipment: "M40 77 H49" },
      { body: "M27 39 L59 53 M36 43 L38 70 M44 46 L54 37 L57 52 M59 53 L52 85 M59 53 L76 85", head: [19, 34], equipment: "M53 56 H62" },
    ],
    "Wall push-up": [
      { body: "M58 26 L37 61 L22 86 M52 36 L88 36", head: [63, 18], equipment: "M89 8 V89 M22 86 H31" },
      { body: "M70 29 L45 59 L22 86 M64 38 L76 49 L88 36", head: [76, 21], equipment: "M89 8 V89 M22 86 H31" },
    ],
  };
  const variantName = name.startsWith("Wall push-up") ? "Wall push-up" : name;
  const drawing: [Pose, Pose] = specific[variantName] ?? poses[pattern].map((body, index) => ({
    body,
    head: [pattern === "bridge" || pattern === "core" ? 12 : pattern === "hinge" && index ? 22 : pattern === "row" ? 35 : 45,
      pattern === "bridge" || pattern === "core" ? 71 : pattern === "squat" && index ? 30 : pattern === "split" && index ? 29 : pattern === "calf" && index ? 9 : pattern === "hinge" && index ? 32 : 16],
  })) as [Pose, Pose];
  return <div className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3">
    <p className="text-xs font-bold text-lime-300">Movement sketch</p>
    <p className="mt-1 text-xs text-slate-300">{movement} Simplified positions; follow the setup cues. {name === "Prone W raise" ? "Top view, lying face down; the arrows indicate a small lift away from the floor." : ""}</p>
    <svg viewBox="0 0 230 114" role="img" aria-label={`${name}: ${movement} Two static schematic positions.`} className="mx-auto mt-2 h-28 w-full max-w-xs">
      {drawing.map((pose, index) => <g key={index} transform={`translate(${index * 130} 0)`} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-lime-300"><path d={pose.equipment ?? ""} strokeOpacity=".45" strokeWidth="2"/><path d={pose.body}/><circle cx={pose.head[0]} cy={pose.head[1]} r="6"/><path d="M12 93 H88" strokeOpacity=".25"/><text x="45" y="109" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9">{index === 0 ? "Position 1" : "Position 2"}</text></g>)}
      <path d="M103 48 H119 L115 44 M119 48 L115 52" fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-400"/>
    </svg>
  </div>;
}

export function ExerciseGuide({ name }: { name: string }) {
  const id = useId();
  const guide = getExerciseGuide(name);
  if (!guide) return null;
  return <div className="mt-3 text-sm text-slate-300">
    <ul className="space-y-1.5" aria-label={`${name} setup and movement cues`}>
      {guide.cues.map(cue => <li key={cue} className="flex gap-2"><span aria-hidden="true" className="text-lime-300">•</span><span>{cue}</span></li>)}
    </ul>
    <details className="mt-2">
      <summary aria-controls={id} className="w-fit cursor-pointer rounded text-xs font-semibold text-lime-300 underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime-300">Show movement</summary>
      <div id={id}><MovementSketch name={name} pattern={guide.pattern} movement={guide.movement}/></div>
    </details>
  </div>;
}
