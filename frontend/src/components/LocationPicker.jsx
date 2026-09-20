import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { apiFetch } from "../services/api";
import { Icon } from "./Icon";
import "../styles/location-picker.css";



export function LocationPicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [panelPos, setPanelPos] = useState(null);
  const [search, setSearch] = useState("");
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const rootRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch("/admin/locations?limit=1")
      .then((data) => {
        if (cancelled) return;
        const list = Object.entries(data.cityCounts || {}).map(([city, count]) => ({ city, count }));
        setCities(list);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function onOutside(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    function place() {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.max(rect.width, 280);
      let left = rect.left;
      const maxLeft = window.innerWidth - width - 8;
      if (left > maxLeft) left = Math.max(8, maxLeft);

      const preferredHeight = 380;
      const spaceBelow = window.innerHeight - rect.bottom - 16;
      const spaceAbove = rect.top - 16;

      let top, maxHeight;
      if (spaceBelow >= 220 || spaceBelow >= spaceAbove) {
        top = rect.bottom + 8;
        maxHeight = Math.max(160, Math.min(preferredHeight, spaceBelow));
      } else {
        maxHeight = Math.max(160, Math.min(preferredHeight, spaceAbove));
        top = Math.max(8, rect.top - maxHeight - 8);
      }
      setPanelPos({ top, left, width, maxHeight });
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  const alphabetical = useMemo(() => [...cities].sort((a, b) => a.city.localeCompare(b.city)), [cities]);
  
  const q = search.trim().toLowerCase();
  const filtered = q ? alphabetical.filter((c) => c.city.toLowerCase().includes(q)) : alphabetical;

  function pick(city) {
    onChange(city);
    setOpen(false);
    setSearch("");
  }

  function renderRow(c) {
    const active = c.city === value;
    return (
      <button key={c.city} type="button" className={active ? "lp__item lp__item--active" : "lp__item"} onClick={() => pick(c.city)}>
        <span className="lp__item-icon">
          <Icon name="pinDrop" size={14} />
        </span>
        <span className="lp__item-name">{c.city}</span>
        {active && <Icon name="check" size={15} color="#0034A8" />}
      </button>
    );
  }

  return (
    <div className="lp" ref={rootRef}>
      <button type="button" ref={triggerRef} className="lp__trigger" onClick={() => setOpen((o) => !o)}>
        <Icon name="pinDrop" size={18} color="#0034A8" />
        <span>{value}</span>
        <Icon name="expandMore" size={16} color="#747686" />
      </button>

      {open && panelPos && (
        <div
          className="lp__panel"
          style={{ position: "fixed", top: panelPos.top, left: panelPos.left, width: panelPos.width, maxHeight: panelPos.maxHeight }}
        >
          <div className="lp__head">
            <div>
              <span className="lp__head-title">Select a city</span>
              <span className="lp__head-sub">Pickup &amp; return location</span>
            </div>
            <button className="lp__close" type="button" onClick={() => setOpen(false)} aria-label="Close">
              <Icon name="close" size={15} />
            </button>
          </div>

          <div className="lp__search">
            <Icon name="search" size={15} color="#747686" />
            <input placeholder="Search city..." value={search} onChange={(e) => setSearch(e.target.value)} autoFocus />
          </div>

          <div className="lp__list">
            {loading && <div className="lp__empty">Loading cities...</div>}
            {!loading && error && <div className="lp__empty">Couldn't load cities</div>}
            {!loading && !error && filtered.length === 0 && <div className="lp__empty">No cities match &quot;{search}&quot;</div>}

            {!loading && !error && filtered.length > 0 && !q && (
              <>
                <span className="lp__section-label">All cities</span>
                {alphabetical.map(renderRow)}
              </>
            )}

            {!loading && !error && filtered.length > 0 && q && filtered.map(renderRow)}
          </div>
        </div>
      )}
    </div>
  );
}
