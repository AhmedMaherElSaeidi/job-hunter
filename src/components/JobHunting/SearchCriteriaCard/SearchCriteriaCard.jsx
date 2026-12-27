import { useMemo } from "react";
import Card from "../../Card/Card";
import LocationCard from "../LocationCard/LocationCard";
import SearchOptionsCard from "../SearchOptionsCard/SearchOptionsCard";
import TitlesCard from "../TitlesCard/TitlesCard";
import { useCvStore } from "../../../hooks/useCvStore";
import { useSearchStore } from "../../../hooks/useSearchStore";
import { effectiveTitles } from "../../../utils/cvPositions";
import { countryCount, resolveTargets } from "../../../utils/searchPlan";
import "./SearchCriteriaCard.scss";

/**
 * Combined setup card on the Job Search sidebar grouping Job titles (TitlesCard) and
 * Where to search (LocationCard) inside one collapsible panel.
 */
export default function SearchCriteriaCard() {
  const cv = useCvStore((s) => s.cv);
  const search = useSearchStore();

  const titlesCount = useMemo(
    () => effectiveTitles({ customTitles: search.customTitles, cvOff: search.cvOff }, cv).length,
    [search.customTitles, search.cvOff, cv],
  );
  const countriesCount = useMemo(
    () => countryCount(resolveTargets(search)),
    [search.regions, search.regionCountries, search.extraCountries], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const summary = [
    countriesCount ? `${countriesCount} countr${countriesCount === 1 ? "y" : "ies"}` : "No locations",
    titlesCount ? `${titlesCount} title${titlesCount === 1 ? "" : "s"}` : "No titles",
  ].join(" · ");

  return (
    <Card icon="sliders" tour="criteria" title="Search preferences" collapsible subtitle={summary} className="sc-card">
      <div className="sc-sections">
        <TitlesCard embedded />
        <SearchOptionsCard embedded />
        <LocationCard embedded />
      </div>
    </Card>
  );
}
