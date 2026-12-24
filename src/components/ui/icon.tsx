export function Icon({ name, className = "" }: { name: string; className?: string }) {
  return <span className={`material-icons ${className}`}>{name}</span>;
}

export function Spinner({ className = "" }: { className?: string }) {
  return <Icon name="autorenew" className={`animate-spin ${className}`} />;
}
