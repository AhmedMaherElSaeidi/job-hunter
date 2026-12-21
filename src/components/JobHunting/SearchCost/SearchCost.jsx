import { usd } from "../../../utils/searchCost";
import "./SearchCost.scss";

/**
 * What the search with the current filters is expected to cost, set against the quota.
 * estimate: from estimateSearch. quota: the summed quota of the tokens ({ state: "ok", leftUsd, limitUsd } when known).
 * last: the previous search ({ costUsd, estimateUsd }), shown so the estimate can be judged.
 */
export default function SearchCost({ estimate, quota, last }) {
  if (!estimate) return null;
  const known = quota?.state === "ok" && quota.limitUsd > 0;
  const left = known ? quota.leftUsd : null;
  const limit = known ? quota.limitUsd : 0;
  const used = known ? Math.max(0, limit - left) : 0;
  const pct = (n) => `${Math.max(0, Math.min(100, (n / limit) * 100))}%`;
  const over = known && estimate.likelyUsd > left;
  const risky = known && !over && estimate.maxUsd > left;
  const level = over ? "over" : risky ? "risky" : "ok";

  return (
    <div className={`sp-cost ${level}`} aria-live="polite">
      <div className="sp-cost-head">
        <span>Estimated cost</span>
        <b>{estimate.urls ? `about ${usd(estimate.likelyUsd)}` : "$0.00"}</b>
      </div>

      {estimate.urls === 0 ? (
        <p>Everything was searched recently, so nothing will be fetched.</p>
      ) : (
        <p>
          {estimate.urls} search{estimate.urls === 1 ? "" : "es"}
          {estimate.skipped > 0 && <> ({estimate.skipped} skipped as already covered)</>}, around {estimate.results.toLocaleString()} results.
          Never more than {usd(estimate.maxUsd)}.
          {!estimate.learned && " Rough guess until you have run a search."}
        </p>
      )}

      {known && (
        <>
          <div className="sp-cost-bar" aria-hidden="true">
            <span className="used" style={{ width: pct(used) }} />
            <span className="this" style={{ width: pct(Math.min(estimate.likelyUsd, left)) }} />
          </div>
          <div className="sp-cost-legend">
            <span><i className="used" />Used {usd(used)}</span>
            <span><i className="this" />This search {usd(estimate.likelyUsd)}</span>
            <span><i className="left" />Left {usd(Math.max(0, left - estimate.likelyUsd))} of {usd(limit)}</span>
          </div>
        </>
      )}

      {over && <p className="sp-cost-warn">This is more than the {usd(left)} you have left, so the search may stop part way. Add a token or shorten the window.</p>}
      {risky && <p className="sp-cost-warn">It should fit, but the most it could cost ({usd(estimate.maxUsd)}) is above what you have left.</p>}
      {last && typeof last.costUsd === "number" && (
        <p>Last search cost {usd(last.costUsd)}{typeof last.estimateUsd === "number" && <> (estimated {usd(last.estimateUsd)})</>}.</p>
      )}
    </div>
  );
}
