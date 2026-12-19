import { useMemo, useState } from "react";
import { DEFAULT_PAGE_SIZE } from "../constants/resultsConstants";
import { applyJobFilters, countActiveFilters, EMPTY_FILTERS, getFilterOptions, paginate, sortJobs } from "../utils/jobFilters";

/**
 * Filters, sorts and pages a list of ranked jobs. Nothing here runs a search.
 * Changing a filter, the sort or the page size goes back to page 1.
 */
export function useResultsView(jobs) {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [sort, setSortState] = useState("score");
  const [pageSize, setPageSizeState] = useState(DEFAULT_PAGE_SIZE);
  const [page, setPage] = useState(1);

  const options = useMemo(() => getFilterOptions(jobs), [jobs]);
  const filtered = useMemo(() => sortJobs(applyJobFilters(jobs, filters), sort), [jobs, filters, sort]);
  const info = useMemo(() => paginate(filtered, page, pageSize), [filtered, page, pageSize]);

  return {
    filters,
    setFilter: (key, value) => { setFilters((f) => ({ ...f, [key]: value })); setPage(1); },
    resetFilters: () => { setFilters(EMPTY_FILTERS); setPage(1); },
    activeCount: countActiveFilters(filters),
    sort,
    setSort: (value) => { setSortState(value); setPage(1); },
    pageSize,
    setPageSize: (value) => { setPageSizeState(Number(value)); setPage(1); },
    setPage,
    options,
    filtered, // every job that passes the filters
    pageJobs: info.items, // the jobs to draw now
    info, // { page, pageCount, total, from, to }
  };
}
