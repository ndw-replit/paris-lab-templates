import { useAppState } from "@/store/store";
import { translations } from "./translations";

export function useT() {
  const s = useAppState();
  const lang = s.prefs.lang;
  return { t: translations[lang], lang };
}
