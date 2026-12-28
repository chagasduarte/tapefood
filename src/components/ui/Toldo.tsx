/** Toldo listrado de fachada: identifica a loja pela cor e fica cinza quando ela está fechada. */
export function Toldo({ cor, fechada, alto }: { cor: string; fechada?: boolean; alto?: boolean }) {
  return (
    <div
      aria-hidden
      className={`toldo ${alto ? "h-16" : "h-7"}`}
      style={{ "--cor": fechada ? "#8b93a1" : cor } as React.CSSProperties}
    />
  );
}
