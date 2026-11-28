import Image from "next/image";
import type { ReactNode } from "react";
import { AuthPageFrame } from "./auth-page-frame";

const AuthShell = ({ children, login = false }: { children: ReactNode; login?: boolean }) => (
  <AuthPageFrame>
      <main id="main-content" className={`flex flex-1 flex-col items-center px-4 ${login ? "pt-18 pb-1" : "justify-center py-20"}`}>
        <div className="w-full max-w-[460px] rounded-[24px] border border-line bg-surface px-6 py-10 shadow-[0_4px_16px_#13191814] sm:px-10"><div className="mt-4 mb-8 flex justify-center"><Image src="/portal/logo-mark.svg" width={72} height={72} alt="ToothTrackr" priority /></div>{children}</div>
        {login && <p className="mt-5 flex max-w-[460px] items-start justify-center gap-2 text-center text-caption text-secondary"><Image src="/auth/shield.svg" width={16} height={16} alt="" aria-hidden="true" />Your health information is encrypted and only shared with your dentist.</p>}
      </main>
  </AuthPageFrame>
);

export { AuthShell };
