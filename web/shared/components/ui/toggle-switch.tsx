import type { InputHTMLAttributes } from "react";

/**
 * Interrupteur accessible : input natif conservé (clavier, formulaire,
 * lecteur d'écran) et habillage CSS. L'état est toujours fourni par le parent.
 */
export function ToggleSwitch({
  checked,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "checked"> & {
  checked: boolean;
}) {
  return (
    <span className="motion-switch">
      <input type="checkbox" role="switch" checked={checked} className="motion-switch__input" {...props} />
      <span className="motion-switch__track" aria-hidden="true">
        <span className="motion-switch__thumb" />
      </span>
    </span>
  );
}
