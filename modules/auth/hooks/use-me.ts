"use client";

import { useQuery } from "@tanstack/react-query";
import { useQueryScope } from "@/shared/query/query-provider";
import { meQueryOptions } from "../queries/me-query";

const useMe = () => {
  const scope = useQueryScope();
  return useQuery(meQueryOptions(scope));
};

export { useMe };
