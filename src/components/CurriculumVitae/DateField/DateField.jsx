import { DATE_FORMAT } from "../../../constants/cvConstants";

const FIRST_YEAR = 1950;

/**
 * One date input that follows the chosen format.
 * `value` is always "YYYY-MM-DD" (or ""), so switching format keeps the same date.
 */
export default function DateField({ value, format, onChange, disabled = false, label }) {
    const iso = value || "";

    if (format === DATE_FORMAT.Y) {
        const last = new Date().getFullYear() + 6;
        const years = [];
        for (let y = last; y >= FIRST_YEAR; y--) years.push(y);
        return (
            <select aria-label={label} value={iso.slice(0, 4)} disabled={disabled} onChange={(e) => onChange(e.target.value ? `${e.target.value}-01-01` : "")}>
                <option value="">Year</option>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
        );
    }

    if (format === DATE_FORMAT.MY) {
        return (
            <input
                type="month"
                aria-label={label}
                value={iso.slice(0, 7)}
                disabled={disabled}
                onChange={(e) => onChange(e.target.value ? `${e.target.value}-01` : "")}
            />
        );
    }

    return <input type="date" aria-label={label} value={iso} disabled={disabled} onChange={(e) => onChange(e.target.value)} />;
}