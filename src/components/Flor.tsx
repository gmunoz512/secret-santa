/** The Flor de Pascua from the approved Santacló cream-screen artwork. */
export function Flor({ className }: { className?: string }) {
  return <img className={`flor ${className ?? ""}`} src="/img/brand-flower.webp" width={155} height={124} alt="" aria-hidden="true" />;
}
