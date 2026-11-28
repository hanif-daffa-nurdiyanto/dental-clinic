"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

const AuthPreviewContext = createContext<{ email: string; setEmail: (email: string) => void }>({ email: "andrea.reyes@gmail.com", setEmail: () => {} });

const AuthPreviewProvider = ({ children }: { children: ReactNode }) => {
  const [email, setEmail] = useState("andrea.reyes@gmail.com");
  return <AuthPreviewContext value={{ email, setEmail }}>{children}</AuthPreviewContext>;
};

const useAuthPreview = () => useContext(AuthPreviewContext);

export { AuthPreviewProvider, useAuthPreview };
