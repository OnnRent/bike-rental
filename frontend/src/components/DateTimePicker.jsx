import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import "../styles/date-time-picker.css";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const MINUTES = [0, 15, 30, 45];

function pad(n) {
  return String(n).padStart(2, "0");
}

// "YYYY-MM-DDTHH:mm" (local) <-> plain {y,m,d,hour24,minute} parts, so we
// never fight timezone conversion the way Date + toISOString would.
function parseValue(value) {
  if (!value) return null;
  const [datePart, timePart] = value.split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  const [hour24, minute] = (timePart || "00:00").split(":").map(Number);
  return { y, m, d, hour24, minute };
}
function formatValue(parts) {
  return `${parts.y}-${pad(parts.m)}-${pad(parts.d)}T${pad(parts.hour24)}:${pad(parts.minute)}`;
}
function to12Hour(hour24) {
  const period = hour24 >= 12 ? "PM" : "AM";
  let hour12 = hour24 % 12;
  if (hour12 === 0) hour12 = 12;
  return { hour12, period };
}
function to24Hour(hour12, period) {
  let hour24 = hour12 % 12;
  if (period === "PM") hour24 += 12;
  return hour24;
}
function formatDisplay(parts) {
  if (!parts) return "";
  const { hour12, period } = to12Hour(parts.hour24);
  const date = new Date(parts.y, parts.m - 1, parts.d);
  const dateStr = date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  return `${dateStr}, ${hour12}:${pad(parts.minute)} ${period}`;
}
function daysInMonth(y, m) {
  return new Date(y, m, 0).getDate();
}
function compareDayOnly(a, b) {
  const da = new Date(a.y, a.m - 1, a.d).getTime();
  const db = new Date(b.y, b.m - 1, b.d).getTime();
  return da - db;
}

export function DateTimePicker({ label, value, onChange, min, lockedTime }) {
  const [open, setOpen] = useState(false);
  const [panelPos, setPanelPos] = useState(null);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);

  const parts = parseValue(value);
  const minParts = parseValue(min);

  const [viewY, setViewY] = useState(parts?.y || minParts?.y || new Date().getFullYear());
  const [viewM, setViewM] = useState(parts?.m || minParts?.m || new Date().getMonth() + 1);

  useEffect(() => {
    function onOutside(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  // The picker sits inside modals that clip overflow, so the popover is
  // positioned as a viewport-fixed element anchored to the trigger's own
  // rect rather than relying on an absolutely-positioned ancestor.
  useLayoutEffect(() => {
    if (!open) return;
    function place() {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const isSmall = window.innerWidth <= 640;
      const panelWidth = isSmall ? 260 : 280;
      const panelHeight = 380;
      let left = rect.left;
      const maxLeft = window.innerWidth - panelWidth - 8;
      if (left > maxLeft) left = Math.max(8, maxLeft);
      let top = rect.bottom + 6;
      if (top + panelHeight > window.innerHeight - 8) {
        top = Math.max(8, rect.top - panelHeight - 6);
      }
      setPanelPos({ top, left, width: panelWidth });
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  function isDayDisabled(d) {
    if (!minParts) return false;
    const day = { y: viewY, m: viewM, d };
    if (compareDayOnly(day, minParts) < 0) return true;
    // With a locked time, a same-day pick is only valid if the fixed time
    // still lands at/after min's time (e.g. a 7:00 AM drop-off can't be the
    // same day as a 3:00 PM pickup).
    if (lockedTime && compareDayOnly(day, minParts) === 0) {
      if (lockedTime.hour24 < minParts.hour24) return true;
      if (lockedTime.hour24 === minParts.hour24 && lockedTime.minute < minParts.minute) return true;
    }
    return false;
  }

  function isTimeDisabled(hour24, minute) {
    if (!minParts || !parts) return false;
    if (compareDayOnly(parts, minParts) !== 0) return false;
    if (hour24 < minParts.hour24) return true;
    if (hour24 === minParts.hour24 && minute < minParts.minute) return true;
    return false;
  }

  function pickDay(d) {
    if (isDayDisabled(d)) return;
    if (lockedTime) {
      onChange(formatValue({ y: viewY, m: viewM, d, hour24: lockedTime.hour24, minute: lockedTime.minute }));
      return;
    }
    const hour24 = parts?.hour24 ?? Math.max(minParts?.hour24 ?? 9, 9);
    const minute = parts?.minute ?? 0;
    let next = { y: viewY, m: viewM, d, hour24, minute };
    if (minParts && compareDayOnly(next, minParts) === 0 && isTimeDisabled(next.hour24, next.minute)) {
      next = { ...next, hour24: minParts.hour24, minute: minParts.minute };
    }
    onChange(formatValue(next));
  }

  function updateTime(hour12, period, minute) {
    if (!parts || lockedTime) return;
    const hour24 = to24Hour(hour12, period);
    if (isTimeDisabled(hour24, minute)) return;
    onChange(formatValue({ ...parts, hour24, minute }));
  }

  function shiftMonth(delta) {
    let m = viewM + delta;
    let y = viewY;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setViewM(m);
    setViewY(y);
  }

  const firstWeekday = new Date(viewY, viewM - 1, 1).getDay();
  const totalDays = daysInMonth(viewY, viewM);
  const cells = [...Array(firstWeekday).fill(null), ...Array(totalDays)].map((_, i) => (i < firstWeekday ? null : i - firstWeekday + 1));

  const hour12 = parts ? to12Hour(parts.hour24).hour12 : 12;
  const period = parts ? to12Hour(parts.hour24).period : "PM";
  const minute = parts?.minute ?? 0;

  return (
    <div className="dtp" ref={rootRef}>
      {label && <label className="dtp__label">{label}</label>}
      <button type="button" ref={triggerRef} className="dtp__trigger" onClick={() => setOpen((o) => !o)}>
        <Icon name="calendar" size={16} color="#0034A8" />
        <span>{formatDisplay(parts) || "Select date & time"}</span>
        <Icon name="expandMore" size={16} color="#747686" />
      </button>

      {open && panelPos && (
        <div className="dtp__panel" style={{ position: "fixed", top: panelPos.top, left: panelPos.left, width: panelPos.width }}>
          <div className="dtp__nav">
            <button type="button" onClick={() => shiftMonth(-1)}>
              <Icon name="chevronLeft" size={16} />
            </button>
            <span>
              {MONTH_NAMES[viewM - 1]} {viewY}
            </span>
            <button type="button" onClick={() => shiftMonth(1)}>
              <Icon name="chevronRight" size={16} />
            </button>
          </div>

          <div className="dtp__weekdays">
            {WEEKDAYS.map((w, i) => (
              <span key={i}>{w}</span>
            ))}
          </div>
          <div className="dtp__days">
            {cells.map((d, i) => {
              if (d === null) return <span key={i} className="dtp__day dtp__day--empty" />;
              const disabled = isDayDisabled(d);
              const isSelected = parts && parts.y === viewY && parts.m === viewM && parts.d === d;
              const today = new Date();
              const isToday = today.getFullYear() === viewY && today.getMonth() + 1 === viewM && today.getDate() === d;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={disabled}
                  className={["dtp__day", isSelected ? "dtp__day--selected" : "", isToday && !isSelected ? "dtp__day--today" : ""].join(" ")}
                  onClick={() => pickDay(d)}
                >
                  {d}
                </button>
              );
            })}
          </div>

          <div className="dtp__time">
            <Icon name="clock" size={15} color="#747686" />
            <select value={hour12} disabled={!parts || !!lockedTime} onChange={(e) => updateTime(Number(e.target.value), period, minute)}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                <option key={h} value={h}>
                  {pad(h)}
                </option>
              ))}
            </select>
            <span>:</span>
            <select value={minute} disabled={!parts || !!lockedTime} onChange={(e) => updateTime(hour12, period, Number(e.target.value))}>
              {MINUTES.map((m) => (
                <option key={m} value={m}>
                  {pad(m)}
                </option>
              ))}
            </select>
            <div className="dtp__period">
              {["AM", "PM"].map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={!parts || !!lockedTime}
                  className={period === p ? "dtp__period-btn dtp__period-btn--active" : "dtp__period-btn"}
                  onClick={() => updateTime(hour12, p, minute)}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          {lockedTime && <p className="dtp__locked-note">Drop-off time is fixed at 7:00 AM.</p>}

          <button type="button" className="dtp__done" onClick={() => setOpen(false)}>
            Done
          </button>
        </div>
      )}
    </div>
  );
}
