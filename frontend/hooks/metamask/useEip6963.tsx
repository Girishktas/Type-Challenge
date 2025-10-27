import { useEffect, useState } from "react";

type EIP6963ProviderDetail = {
  info: {
    uuid: string;
    name: string;
    icon: string;
    rdns: string;
  };
  provider: any;
};

export function useEip6963(): {
  providers: EIP6963ProviderDetail[];
  error: Error | undefined;
} {
  const [providers, setProviders] = useState<EIP6963ProviderDetail[]>([]);
  const [error, setError] = useState<Error | undefined>(undefined);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const discovered: EIP6963ProviderDetail[] = [];

    const handler = (event: any) => {
      try {
        discovered.push(event.detail);
        setProviders([...discovered]);
      } catch (e: any) {
        setError(e);
      }
    };

    window.addEventListener("eip6963:announceProvider", handler as any);
    window.dispatchEvent(new Event("eip6963:requestProvider"));

    return () => {
      window.removeEventListener("eip6963:announceProvider", handler as any);
    };
  }, []);

  return { providers, error };
}


