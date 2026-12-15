export function TeamBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-[#f4f7fb]">
      <div className="absolute -top-40 right-[-8rem] h-80 w-80 rounded-full bg-[#dbe7f5] blur-3xl" />
      <div className="absolute top-1/2 -left-24 h-64 w-64 rounded-full bg-[#e8eef6] blur-3xl" />
    </div>
  );
}
