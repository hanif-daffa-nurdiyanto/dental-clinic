"use client";

import { createContext, useContext, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { initialAccount, initialAgreement, initialHealth, type AccountDraft, type AgreementDraft, type HealthDraft } from "../data/registration-data";
import { useDemoEnabled } from "@/modules/demo/client";
import { useMe } from "../hooks/use-me";
import { useQuery } from "@tanstack/react-query";
import { useQueryScope } from "@/shared/query/query-provider";
import { fetchApi } from "@/shared/api/fetch-api";
import { onboardingDraftDtoSchema } from "@/modules/onboarding/draft-contracts";
import { authClient } from "../auth-client";
import { queryKeys } from "@/shared/query/query-keys";

type RegistrationContextValue = { account: AccountDraft; setAccount: Dispatch<SetStateAction<AccountDraft>>; agreement: AgreementDraft; setAgreement: Dispatch<SetStateAction<AgreementDraft>>; health: HealthDraft; setHealth: Dispatch<SetStateAction<HealthDraft>>; authenticated: boolean; draftLoading: boolean; draftError: boolean; version: number | null; completed: boolean; resumePath: string };
const RegistrationContext = createContext<RegistrationContextValue | null>(null);
const RegistrationProvider = ({ children }: { children: ReactNode }) => {
  const [editedAccount, setEditedAccount] = useState<AccountDraft | null>(null);
  const [agreement, setAgreement] = useState(initialAgreement);
  const [health, setHealth] = useState(initialHealth);
  const enabled = useDemoEnabled();
  const meQuery = useMe();
  const me = meQuery.data;
  const scope = useQueryScope();
  const { data: session, isPending } = authClient.useSession();
  const completed = me?.patient?.onboardingStatus === "COMPLETED";
  const draft = useQuery({ queryKey: scope ? [...queryKeys.session(scope), "onboarding-draft"] : ["anonymous", "onboarding-draft"], queryFn: ({ signal }) => fetchApi("/api/onboarding/draft", { schema: onboardingDraftDtoSchema, signal }), enabled: Boolean(scope && me && !completed), staleTime: 0 });
  const account = { ...(editedAccount ?? { ...initialAccount, email: me?.user.email ?? "", ...draft.data?.account }), ...(session && { email: me?.user.email ?? session.user.email }) };
  const setAccount: Dispatch<SetStateAction<AccountDraft>> = (update) => setEditedAccount((current) => typeof update === "function" ? update(current ?? account) : update);
  const demoPatient = enabled && me?.workspaceId ? me.patient : null;
  const resolvedAgreement = !agreement.signature && demoPatient ? { ...agreement, signature: `${demoPatient.firstName} ${demoPatient.lastName}` } : agreement;
  const authenticated = Boolean(session);
  const draftLoading = isPending || (authenticated && (meQuery.isPending || (!completed && draft.isPending)));
  const resumePath = completed ? "/" : me?.patient?.onboardingStatus === "AGREEMENT_ACCEPTED" ? "/health-check" : "/clinic-agreement";
  return <RegistrationContext value={{ account, setAccount, agreement: resolvedAgreement, setAgreement, health, setHealth, authenticated, draftLoading, draftError: meQuery.isError || draft.isError, version: draft.data?.version ?? null, completed, resumePath }}>{children}</RegistrationContext>;
};
const useRegistration = () => {
  const context = useContext(RegistrationContext);
  if (!context) throw new Error("RegistrationProvider is required.");
  return context;
};

export { RegistrationProvider, useRegistration };
