/**
 * Rideau de marque : ouverture unique à l'entrée dans l'espace de gestion.
 * CSS uniquement, aucun JavaScript, aucune donnée personnelle. Le voile ne
 * capture jamais les clics (`pointer-events: none`) et disparaît sous
 * `prefers-reduced-motion` et à l'impression (voir globals.css).
 */
export function BrandCurtain({
  monogram = "R",
  label = "RestauManager",
}: {
  monogram?: string;
  label?: string;
}) {
  return (
    <div className="brand-curtain" aria-hidden="true">
      <div className="brand-curtain__panel brand-curtain__panel--left" />
      <div className="brand-curtain__panel brand-curtain__panel--right" />
      <div className="brand-curtain__mark">
        <span className="brand-curtain__logo">{monogram}</span>
        <span className="brand-curtain__label">{label}</span>
      </div>
    </div>
  );
}
