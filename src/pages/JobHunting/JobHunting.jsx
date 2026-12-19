import LocationCard from "../../components/JobHunting/LocationCard/LocationCard";
import ResultsPanel from "../../components/JobHunting/ResultsPanel/ResultsPanel";
import SearchPanel from "../../components/JobHunting/SearchPanel/SearchPanel";
import TitlesCard from "../../components/JobHunting/TitlesCard/TitlesCard";
import "./JobHunting.scss";

const JobHunting = () => {
  return (
    <div className="jh-page">
      <div className="col jh-side">
        <SearchPanel />
        <LocationCard />
        <TitlesCard />
      </div>
      <div className="col jh-main">
        <ResultsPanel />
      </div>
    </div>
  );
};

export default JobHunting;