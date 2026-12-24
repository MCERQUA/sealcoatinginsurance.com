"use client";

import { useEffect, useRef, useState } from "react";

// APP-004b (Josh, Insurance App Adjustments): solo vs multiple owners/officers.
// Row 1 keeps the original field names (ownerNames / ownerDateOfBirth / ownerOwnershipPct) so the
// leads webhook mapping is unchanged. Extra rows are numbered (ownerName2, ownerDateOfBirth2,
// ownerOwnershipPct2 ... up to 4) and every one is declared in public/__forms.html so Netlify
// captures them. owners_summary carries every row on one line each for the lead email/DB.
// Inputs are real named fields (DOM-serialised forms pick them up); onFieldsChange also reports
// them for forms that submit from React state.

const MAX_OWNERS = 4; // the ACORD 130 PDF has 4 owner/officer rows (the mapper rejects row 5+)

interface OwnerRow {
  name: string;
  dob: string;
  pct: string;
  incl: string;
  classCode: string;
  payroll: string;
  duties: string;
  title: string;
}

interface OwnersFieldsetProps {
  inputClass: string;
  labelClass: string;
  /** Classes for the "Add another owner" button (site's secondary button style). */
  buttonClass?: string;
  /** Text colour class for links / the Remove button. */
  accentTextClass?: string;
  /** Muted helper text class. */
  mutedTextClass?: string;
  /** Site border colour token for the row cards and choice boxes. */
  borderClass?: string;
  idPrefix?: string;
  onFieldsChange?: (fields: Record<string, string>) => void;
}

const fieldNames = (i: number) =>
  i === 0
    ? { name: "ownerNames", dob: "ownerDateOfBirth", pct: "ownerOwnershipPct", incl: "ownerIncludedExcluded", classCode: "ownerClassCode", payroll: "ownerPayroll", duties: "ownerDuties", title: "ownerTitleRelationship1" }
    : {
        name: `ownerName${i + 1}`,
        dob: `ownerDateOfBirth${i + 1}`,
        pct: `ownerOwnershipPct${i + 1}`,
        incl: `ownerIncludedExcluded${i + 1}`,
        classCode: `ownerClassCode${i + 1}`,
        payroll: `ownerPayroll${i + 1}`,
        duties: `ownerDuties${i + 1}`,
        title: `ownerTitleRelationship${i + 1}`,
      };
const BLANK_ROW: OwnerRow = { name: "", dob: "", pct: "", incl: "", classCode: "", payroll: "", duties: "", title: "" };

export function OwnersFieldset({
  inputClass,
  labelClass,
  buttonClass = "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold",
  accentTextClass = "",
  mutedTextClass = "text-gray-600",
  borderClass = "border-gray-200",
  idPrefix = "owner",
  onFieldsChange,
}: OwnersFieldsetProps) {
  const [count, setCount] = useState<"1" | "2+">("1");
  const [owners, setOwners] = useState<OwnerRow[]>([{ ...BLANK_ROW, pct: "100" }]);
  const focusRow = useRef<number | null>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const rowRefs = useRef<(HTMLInputElement | null)[]>([]);

  const total = owners.reduce((sum, o) => sum + (parseFloat(o.pct) || 0), 0);
  const anyPct = owners.some((o) => o.pct.trim() !== "");
  const totalOff = anyPct && Math.abs(total - 100) > 0.01;

  const summary = owners
    .filter((o) => o.name || o.dob || o.pct || o.incl || o.classCode || o.payroll || o.duties)
    .map((o, i) => `Owner ${i + 1}: ${o.name || "(no name)"} | DOB ${o.dob || "(not given)"} | ${o.pct || "0"}% ownership${o.incl ? ` | ${o.incl}` : ""}${o.classCode ? ` | class ${o.classCode}` : ""}${o.payroll ? ` | payroll $${o.payroll}` : ""}${o.duties ? ` | duties: ${o.duties}` : ""}`)
    .join("\n");

  useEffect(() => {
    if (!onFieldsChange) return;
    const fields: Record<string, string> = { ownerCount: count, owners_summary: summary };
    owners.forEach((o, i) => {
      const n = fieldNames(i);
      fields[n.name] = o.name;
      fields[n.dob] = o.dob;
      fields[n.pct] = o.pct;
      fields[n.incl] = o.incl;
      fields[n.classCode] = o.classCode;
      fields[n.payroll] = o.payroll;
      fields[n.duties] = o.duties;
      fields[n.title] = o.title;
      if (i === 0) fields.ownerName1 = o.name; // alias of ownerNames (host ruling 234)
    });
    onFieldsChange(fields);
  }, [owners, count, summary, onFieldsChange]);

  useEffect(() => {
    if (focusRow.current !== null) {
      rowRefs.current[focusRow.current]?.focus();
      focusRow.current = null;
    }
  }, [owners.length]);

  const chooseCount = (value: "1" | "2+") => {
    setCount(value);
    if (value === "1") {
      // Solo: keep only row 1; an untouched or blank % becomes 100.
      setOwners((prev) => [{ ...prev[0], pct: prev[0].pct.trim() === "" ? "100" : prev[0].pct }]);
    } else {
      // Multiple: at least two rows; the solo 100% default no longer makes sense.
      setOwners((prev) => {
        const first = { ...prev[0], pct: prev[0].pct === "100" ? "" : prev[0].pct };
        return prev.length >= 2 ? [first, ...prev.slice(1)] : [first, { ...BLANK_ROW }];
      });
    }
  };

  const update = (i: number, key: keyof OwnerRow, value: string) =>
    setOwners((prev) => prev.map((o, idx) => (idx === i ? { ...o, [key]: value } : o)));

  const add = () => {
    if (owners.length >= MAX_OWNERS) return;
    focusRow.current = owners.length;
    setOwners((prev) => [...prev, { ...BLANK_ROW }]);
  };

  const remove = (i: number) => {
    setOwners((prev) => prev.filter((_, idx) => idx !== i));
    requestAnimationFrame(() => addRef.current?.focus());
  };

  const radioWrap =
    `flex min-h-[44px] flex-1 cursor-pointer items-center gap-3 rounded-xl border ${borderClass} px-4 py-2 text-sm font-semibold has-[:checked]:border-current has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-offset-1`;

  return (
    <fieldset className="space-y-4 pb-2">
      <legend className={labelClass}>How many owners/officers?</legend>
      <div className="flex flex-col gap-3 sm:flex-row" role="radiogroup" aria-label="How many owners/officers?">
        <label className={`${radioWrap} ${count === "1" ? accentTextClass : ""}`}>
          <input
            type="radio"
            name="ownerCount"
            value="1"
            checked={count === "1"}
            onChange={() => chooseCount("1")}
            className="h-5 w-5 accent-current"
          />
          Just me (1 owner)
        </label>
        <label className={`${radioWrap} ${count === "2+" ? accentTextClass : ""}`}>
          <input
            type="radio"
            name="ownerCount"
            value="2+"
            checked={count === "2+"}
            onChange={() => chooseCount("2+")}
            className="h-5 w-5 accent-current"
          />
          2 or more owners/officers
        </label>
      </div>

      {owners.map((o, i) => {
        const n = fieldNames(i);
        const id = (k: string) => `${idPrefix}-${k}-${i + 1}`;
        return (
          <div key={i} className={`space-y-3 rounded-xl border ${borderClass} p-4`} role="group" aria-labelledby={id("heading")}>
            <div className="flex items-center justify-between gap-3">
              <p id={id("heading")} className={`text-sm font-semibold ${mutedTextClass}`}>
                {count === "1" ? "Owner" : `Owner ${i + 1}`}
              </p>
              {count === "2+" && owners.length > 2 && (
                <button
                  type="button"
                  onClick={() => remove(i)}
                  className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg px-3 text-sm font-semibold underline underline-offset-2 ${accentTextClass}`}
                  aria-label={`Remove owner ${i + 1}`}
                >
                  Remove
                </button>
              )}
            </div>
            <div>
              <label htmlFor={id("name")} className={labelClass}>Owner or officer name{i === 0 ? " *" : ""}</label>
              <input
                ref={(el) => { rowRefs.current[i] = el; }}
                id={id("name")}
                name={n.name}
                type="text"
                required={i === 0}
                autoComplete={i === 0 ? "name" : "off"}
                value={o.name}
                onChange={(e) => update(i, "name", e.target.value)}
                placeholder="Full name and role"
                className={inputClass}
              />
              {i === 0 && <input type="hidden" name="ownerName1" value={o.name} />}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={id("dob")} className={labelClass}>Date of birth{i === 0 ? " *" : ""}</label>
                <input
                  id={id("dob")}
                  name={n.dob}
                  type="date"
                  required={i === 0}
                  value={o.dob}
                  onChange={(e) => update(i, "dob", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor={id("pct")} className={labelClass}>Ownership %</label>
                <input
                  id={id("pct")}
                  name={n.pct}
                  type="text"
                  inputMode="decimal"
                  value={o.pct}
                  onChange={(e) => update(i, "pct", e.target.value)}
                  placeholder={count === "1" ? "100" : "e.g. 50"}
                  className={inputClass}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={id("incl")} className={labelClass}>{i === 0 ? "Included or excluded *" : "Included or excluded (optional)"}</label>
                <select
                  id={id("incl")}
                  name={n.incl}
                  required={i === 0}
                  value={o.incl}
                  onChange={(e) => update(i, "incl", e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select…</option>
                  <option value="Included">Included</option>
                  <option value="Excluded">Excluded</option>
                </select>
              </div>
              <div>
                <label htmlFor={id("class")} className={labelClass}>Class code (optional)</label>
                <input
                  id={id("class")}
                  name={n.classCode}
                  type="text"
                  value={o.classCode}
                  onChange={(e) => update(i, "classCode", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor={id("payroll")} className={labelClass}>Annual payroll for this owner (optional)</label>
                <input
                  id={id("payroll")}
                  name={n.payroll}
                  type="text"
                  inputMode="decimal"
                  value={o.payroll}
                  onChange={(e) => update(i, "payroll", e.target.value)}
                  className={inputClass}
                />
                <p className={`mt-1 text-xs ${mutedTextClass}`}>Only for Included owners. Leave blank if Excluded.</p>
              </div>
              <div>
                <label htmlFor={id("duties")} className={labelClass}>{i === 0 ? "Duties *" : "Duties (optional)"}</label>
                <input
                  id={id("duties")}
                  name={n.duties}
                  type="text"
                  maxLength={136}
                  required={i === 0}
                  value={o.duties}
                  onChange={(e) => update(i, "duties", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor={id("title")} className={labelClass}>{i === 0 ? "Title or relationship *" : "Title or relationship (optional)"}</label>
                <input
                  id={id("title")}
                  name={n.title}
                  type="text"
                  maxLength={80}
                  required={i === 0}
                  value={o.title}
                  onChange={(e) => update(i, "title", e.target.value)}
                  placeholder="e.g. President, spouse"
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        );
      })}

      <input type="hidden" name="owners_summary" value={summary} />

      {count === "2+" && (
        <div className="flex flex-wrap items-center gap-4">
          {owners.length < MAX_OWNERS ? (
            <button ref={addRef} type="button" onClick={add} className={buttonClass}>
              + Add another owner
            </button>
          ) : (
            <p className={`text-sm ${mutedTextClass}`}>Up to {MAX_OWNERS} owners can be listed here — mention any others in your message.</p>
          )}
          <p className={`text-sm font-semibold ${totalOff ? "text-amber-700" : mutedTextClass}`} aria-live="polite">
            Total ownership: {Math.round(total * 100) / 100}%
          </p>
        </div>
      )}
      <div aria-live="polite">
        {totalOff && (
          <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Ownership percentages usually add up to 100% — right now they total {Math.round(total * 100) / 100}%. You can still send the form.
          </p>
        )}
      </div>
    </fieldset>
  );
}
