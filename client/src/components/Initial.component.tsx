/** The first letter (or digit) of a name, skipping emoji, spaces and symbols. */
export default function Initial({ name, className = "" }: { name: string; className?: string }) {
  const first = name.match(/[\p{L}\p{N}]/u)?.[0] ?? Array.from(name.trim())[0] ?? "•";
  return <span className={`et-initial ${className}`.trim()}>{first.toLocaleUpperCase()}</span>;
}
