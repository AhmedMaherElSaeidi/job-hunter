import { DATE_MODE_OPTIONS, EDU_DATE_MODE } from "../../../constants/cvConstants";
import DateRangeFields from "../DateRangeFields/DateRangeFields";

/**
 * Date picker with a "Date format" choice (year only, month & year, or From - To).
 * `value` is the draft entry: { dateMode, gradYear, gradMonth, from, to, present }.
 * `onChange(patch)` gets only the fields that changed.
 */
export default function DateModeFields({ value, onChange, yearLabel = "Year", monthLabel = "Month & year" }) {
    const { dateMode, gradYear, gradMonth, from, to, present } = value;
    return (
        <>
            <div className="cv-edit-grid two">
                <label className="cv-edit-field">
                    <span>Date format</span>
                    <select value={dateMode} onChange={(e) => onChange({ dateMode: e.target.value })}>
                        {DATE_MODE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                </label>
                {dateMode === EDU_DATE_MODE.YEAR && (
                    <label className="cv-edit-field">
                        <span>{yearLabel}</span>
                        <input
                            type="number"
                            inputMode="numeric"
                            min="1950"
                            max="2100"
                            step="1"
                            value={gradYear || ""}
                            onChange={(e) => onChange({ gradYear: e.target.value })}
                            placeholder="e.g. 2024"
                        />
                    </label>
                )}
                {dateMode === EDU_DATE_MODE.MONTH_YEAR && (
                    <label className="cv-edit-field">
                        <span>{monthLabel}</span>
                        <input type="month" value={gradMonth || ""} onChange={(e) => onChange({ gradMonth: e.target.value })} />
                    </label>
                )}
            </div>
            {dateMode === EDU_DATE_MODE.RANGE && (
                <DateRangeFields from={from} to={to} present={present} onChange={(range) => onChange(range)} />
            )}
        </>
    );
}