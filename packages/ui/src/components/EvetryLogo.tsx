import type { SVGProps } from "react";
import { EVETRY_LOGO_PATH } from "../lib/evetry-logo";

export function EvetryLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      xmlSpace="preserve"
      viewBox="0 0 110 24"

      {...props}
    >
      <path d={EVETRY_LOGO_PATH} />
    </svg>
  );
}
