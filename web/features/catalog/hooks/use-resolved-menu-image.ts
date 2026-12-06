"use client";

import { useEffect, useState } from "react";
import {
  isLocalMenuImagePath,
  resolveLocalMenuImagePath,
} from "@/shared/utils/local-menu-images";

export function useResolvedMenuImage(path: string) {
  const [state, setState] = useState(() => ({
    path,
    src: isLocalMenuImagePath(path) ? "" : path,
    error: false,
  }));

  useEffect(() => {
    let active = true;
    if (!path) {
      return () => {
        active = false;
      };
    }

    resolveLocalMenuImagePath(path)
      .then((src) => {
        if (active) {
          setState({ path, src, error: false });
        }
      })
      .catch(() => {
        if (active) {
          setState({ path, src: "", error: true });
        }
      });

    return () => {
      active = false;
    };
  }, [path]);

  if (state.path !== path) {
    return {
      src: isLocalMenuImagePath(path) ? "" : path,
      error: false,
    };
  }
  return { src: state.src, error: state.error };
}
