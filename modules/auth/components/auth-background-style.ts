import type { CSSProperties } from "react";

const authBackgroundStyle: CSSProperties = {
  backgroundImage: 'url("/auth/background-rings.svg"), url("/auth/background-circle.svg")',
  backgroundSize: "930px 930px, 680px 680px",
  backgroundPosition: "right -370px top -550px, left -340px bottom -340px",
  backgroundRepeat: "no-repeat",
  backgroundAttachment: "fixed",
};

export { authBackgroundStyle };
