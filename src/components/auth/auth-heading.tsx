export function AuthHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-8">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-base text-muted-foreground sm:text-sm">{description}</p>
    </div>
  );
}
