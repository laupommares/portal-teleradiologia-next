const TONES = {
  primary: "size-10 bg-primary text-primary-foreground",
  muted: "size-8 bg-muted text-muted-foreground",
};

export function Avatar({ text, tone = "primary" }: { text: string; tone?: keyof typeof TONES }) {
  return <span className={`flex shrink-0 items-center justify-center rounded-full text-sm font-semibold uppercase select-none ${TONES[tone]}`}>{text}</span>;
}
