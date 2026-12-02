import { ReactNode, createContext, useContext, useMemo, useState } from 'react';

type RouterCtx = {
  route: string;
  navigate: (to: string) => void;
};

const RouterContext = createContext<RouterCtx>({
  route: '/',
  navigate: () => {},
});

export function RouterProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState('/');

  const value = useMemo(
    () => ({
      route,
      navigate: (to: string) => {
        setRoute(to);
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      },
    }),
    [route],
  );

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useRouter() {
  return useContext(RouterContext);
}
