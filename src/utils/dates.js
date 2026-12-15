import { EDUCATION_DATE_MODE, MONTHS, PRESENT_LABEL } from '../constants/cvConstants';

const VALID_DATE = /^\d{4}(-(0[1-9]|1[0-2]))?$/;

/** 'YYYY-MM' -> 'May 2024', 'YYYY' -> '2024', anything else -> ''. */
export const formatDate = (value) => {
  if (!VALID_DATE.test(value || '')) return '';
  const [year, month] = value.split('-');
  return month ? `${MONTHS[Number(month) - 1]} ${year}` : year;
};

/** Start – End (or Present). The duration is intentionally never computed. */
export const formatRange = (from, to, current) => {
  const start = formatDate(from);
  const end = current ? PRESENT_LABEL : formatDate(to);
  return [start, end].filter(Boolean).join(' – ');
};

export const formatEducationDate = (education) => {
  switch (education.dateMode) {
    case EDUCATION_DATE_MODE.YEAR:
      return formatDate((education.gradDate || '').slice(0, 4));
    case EDUCATION_DATE_MODE.MONTH_YEAR:
      return formatDate(education.gradDate);
    case EDUCATION_DATE_MODE.RANGE:
      return formatRange(education.from, education.to, education.current);
    default:
      return '';
  }
};
