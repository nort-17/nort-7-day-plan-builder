export function BrandMark() {
  return (
    <div className="flex items-center gap-4">
      <img
        src="./nort-logo.png"
        alt="NORT"
        className="h-16 w-16 rounded-md object-contain"
      />
      <div>
        <p className="text-sm font-extrabold uppercase tracking-[0.12em] text-lime">
          NORT Fitness
        </p>
      </div>
    </div>
  );
}
