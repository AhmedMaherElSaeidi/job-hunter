import { useEffect } from "react";
import { buildCvSections, extractCvSkills } from "../utils/cvSections";
import { useCvStore } from "./useCvStore";
import { useJobsStore } from "./useJobsStore";
import { useRankingStore } from "./useRankingStore";

const skillsOf = (cv) => (cv ? Object.keys(extractCvSkills(buildCvSections(cv))) : []);

/**
 * Keeps the ranked job list (useRankingStore) up to date for the whole app: it ranks once the saved data
 * is loaded, and again when jobs arrive, the titles change or the CV skills change.
 * Call it once, in the layout. It listens to the stores directly, so it never re-renders the layout.
 */
export function useJobRanking(ready) {
  useEffect(() => {
    if (!ready) return;
    const run = () => {
      const { raw, titles } = useJobsStore.getState();
      useRankingStore.getState().rank(raw, { skills: skillsOf(useCvStore.getState().cv), titles });
    };
    run();
    const offJobs = useJobsStore.subscribe(run);
    const offCv = useCvStore.subscribe(run);
    return () => {
      offJobs();
      offCv();
    };
  }, [ready]);
}
