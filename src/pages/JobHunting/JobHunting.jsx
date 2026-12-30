import ResultsPanel from "../../components/JobHunting/ResultsPanel/ResultsPanel";
import SearchCriteriaCard from "../../components/JobHunting/SearchCriteriaCard/SearchCriteriaCard";
import SearchHistoryCard from "../../components/JobHunting/SearchHistoryCard/SearchHistoryCard";
import SearchPanel from "../../components/JobHunting/SearchPanel/SearchPanel";
import "./JobHunting.scss";

const JobHunting = () => {
  return (
    <div className="jh-page">
      <div className="col jh-side">
        <SearchCriteriaCard />
        <SearchHistoryCard />
        <SearchPanel />
      </div>
      <div className="col jh-main">
        <ResultsPanel />
      </div>
    </div>
  );
};

export default JobHunting;