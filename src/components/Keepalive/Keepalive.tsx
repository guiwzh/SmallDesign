import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { useOutlet, useLocation, matchPath } from "react-router-dom";
import type { FC, PropsWithChildren, ReactNode } from "react";

interface KeepAliveLayoutProps extends PropsWithChildren {
  keepPaths: Array<string | RegExp>;
  keepElements?: Record<string, ReactNode>;
  dropByPath?: (path: string) => void;
}

type KeepAliveContextType = Omit<Required<KeepAliveLayoutProps>, "children">;

export const KeepAliveContext = createContext<KeepAliveContextType>({
  keepPaths: [],
  keepElements: {},
  dropByPath() {},
});

const isKeepPath = (keepPaths: Array<string | RegExp>, path: string) => {
  for (let i = 0; i < keepPaths.length; i++) {
    let item = keepPaths[i];
    if (item === path) return true;
    if (item instanceof RegExp && item.test(path)) return true;
    if (typeof item === "string" && item.toLowerCase() === path) return true;
  }
  return false;
};

export function useKeepOutlet() {
  const location = useLocation();
  const element = useOutlet();

  const { keepElements, keepPaths } = useContext(KeepAliveContext);
  const isKeep = isKeepPath(keepPaths, location.pathname);

  const keepElementsRef = useRef(keepElements);
  keepElementsRef.current = keepElements;

  useEffect(() => {
    if (isKeep && element) {
      keepElementsRef.current[location.pathname] = element;
    }
  });

  return (
    <>
      {Object.entries(keepElements).map(([pathname, el]) => (
        <div
          key={pathname}
          style={{
            height: "100%",
            width: "100%",
            position: "relative",
            overflow: "hidden auto",
          }}
          className="keep-alive-page"
          hidden={!matchPath(location.pathname, pathname)}
        >
          {el}
        </div>
      ))}
      {!isKeep && element}
    </>
  );
}

const KeepAliveLayout: FC<KeepAliveLayoutProps> = (props) => {
  const { keepPaths, children } = props;

  const [keepElements] = useState<Record<string, ReactNode>>({});

  const dropByPath = (path: string) => {
    delete keepElements[path];
  };

  return (
    <KeepAliveContext.Provider value={{ keepPaths, keepElements, dropByPath }}>
      {children}
    </KeepAliveContext.Provider>
  );
};

export default KeepAliveLayout;
