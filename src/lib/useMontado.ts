"use client";
import { useSyncExternalStore } from "react";

const nada = () => () => {};

/** false no servidor e na hidratação, quando o localStorage ainda não foi lido. */
export const useMontado = () => useSyncExternalStore(nada, () => true, () => false);
