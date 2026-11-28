"use client";

import { createContext, useContext, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { initialAccount, initialAgreement, initialHealth, type AccountDraft, type AgreementDraft, type HealthDraft } from "../data/registration-data";

type RegistrationContextValue = { account: AccountDraft; setAccount: Dispatch<SetStateAction<AccountDraft>>; agreement: AgreementDraft; setAgreement: Dispatch<SetStateAction<AgreementDraft>>; health: HealthDraft; setHealth: Dispatch<SetStateAction<HealthDraft>> };
const RegistrationContext = createContext<RegistrationContextValue | null>(null);
const RegistrationProvider = ({ children }: { children: ReactNode }) => {
  const [account, setAccount] = useState(initialAccount);
  const [agreement, setAgreement] = useState(initialAgreement);
  const [health, setHealth] = useState(initialHealth);
  return <RegistrationContext value={{ account, setAccount, agreement, setAgreement, health, setHealth }}>{children}</RegistrationContext>;
};
const useRegistration = () => {
  const context = useContext(RegistrationContext);
  if (!context) throw new Error("RegistrationProvider is required.");
  return context;
};

export { RegistrationProvider, useRegistration };
