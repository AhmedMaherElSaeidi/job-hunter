import Icon from "../../Icon/Icon";

/** Previous / numbered pages / Next. Hidden when everything fits on one page. */
export default function Pagination({ info, onPage }) {
  if (info.pageCount <= 1) return null;
  const pages = [...new Set([1, info.page - 1, info.page, info.page + 1, info.pageCount])]
    .filter((n) => n >= 1 && n <= info.pageCount)
    .sort((a, b) => a - b);

  return (
    <nav className="rp-pager" aria-label="Result pages">
      <button type="button" className="rp-nav" aria-label="Previous page" onClick={() => onPage(info.page - 1)} disabled={info.page === 1}>
        <Icon name="chevronLeft" />
      </button>
      <div className="seg soft sm">
        {pages.map((n, i) => (
          <span key={n} className="rp-page-slot">
            {i > 0 && n - pages[i - 1] > 1 && <span className="rp-gap" aria-hidden="true">...</span>}
            <button type="button" className={n === info.page ? "on" : ""} aria-current={n === info.page ? "page" : undefined} aria-label={`Page ${n}`} onClick={() => onPage(n)}>
              {n}
            </button>
          </span>
        ))}
      </div>
      <button type="button" className="rp-nav" aria-label="Next page" onClick={() => onPage(info.page + 1)} disabled={info.page === info.pageCount}>
        <Icon name="chevronRight" />
      </button>
    </nav>
  );
}
