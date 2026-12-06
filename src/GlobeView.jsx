import { Component, useEffect, useMemo, useRef, useState } from "react";
import Globe from "react-globe.gl";
import CountryDrawer from "./CountryDrawer";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "https://globe-api-42cp.onrender.com").replace(/\/+$/, "");
const EARTH_TEXTURE = "https://unpkg.com/three-globe@2.45.7/example/img/earth-blue-marble.jpg";
const WORLD_VIEW = { lat: 13, lng: 12, altitude: 2.05 };
const COUNTRY_ZOOM_DURATION = 850;
const EUROPEAN_UNION = {
  properties: { name: "European Union" },
  label: "Европската Унија",
  flag: "🇪🇺",
  view: { lat: 50, lng: 12, altitude: 1.5 },
  aliases: ["EU", "ЕУ", "Европска Унија"]
};
const QUICK_PROFILES = [
  { properties: { name: "Macedonia" }, label: "Македонија", flag: "🇲🇰", view: { lat: 42, lng: 22, altitude: 1.75 }, aliases: ["Северна Македонија"] },
  { properties: { name: "United States" }, label: "САД", flag: "🇺🇸", view: { lat: 39, lng: -98, altitude: 1.75 }, aliases: ["Америка"] },
  EUROPEAN_UNION,
];
const QUICK_SEARCH_NAMES = new Map(QUICK_PROFILES.map(({ properties, label, aliases }) => [properties.name, [label, ...aliases]]));
const COUNTRY_ALIASES = {
  "North Macedonia": "Macedonia",
  "United States of America": "United States",
  USA: "United States",
  Czechia: "Czech Republic",
};

function countryName(feature) {
  const name = feature.properties.name;
  return COUNTRY_ALIASES[name] || name;
}

function countryLabel(feature) {
  const name = countryName(feature);
  return name === "Macedonia" ? "North Macedonia" : name;
}

function searchKey(value) {
  return value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

function countryView(feature, size) {
  if (feature.view) return feature.view;
  const { type, coordinates } = feature.geometry;
  const rings = type === "Polygon" ? [coordinates[0]] : coordinates.map((polygon) => polygon[0]);
  const ring = rings.reduce((longest, next) => next.length > longest.length ? next : longest, []);
  let x = 0;
  let y = 0;
  let latitude = 0;
  for (const [lng, lat] of ring) {
    x += Math.cos(lng * Math.PI / 180);
    y += Math.sin(lng * Math.PI / 180);
    latitude += lat;
  }
  const lat = latitude / ring.length;
  const lng = Math.atan2(y, x) * 180 / Math.PI;
  const radius = ring.reduce((furthest, [pointLng, pointLat]) => {
    const longitudeOffset = ((pointLng - lng + 540) % 360 - 180) * Math.cos(lat * Math.PI / 180);
    return Math.max(furthest, Math.hypot(pointLat - lat, longitudeOffset));
  }, 0);
  const aspectFactor = size ? Math.max(1, size.height / size.width) : 1;
  return { lat, lng, altitude: Math.min(1.5, Math.max(0.32, radius * aspectFactor / 25)) };
}

class GlobeBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return <p className="map-message">The 3D globe is unavailable on this device. Use country search to open a profile.</p>;
    }
    return this.props.children;
  }
}

export default function GlobeView() {
  const globeRef = useRef(null);
  const stageRef = useRef(null);
  const searchRef = useRef(null);
  const openerRef = useRef(null);
  const touchGesture = useRef(null);
  const suppressedTouches = useRef(new WeakSet());
  const [size, setSize] = useState(null);
  const [countries, setCountries] = useState([]);
  const [geometryState, setGeometryState] = useState("loading");
  const [geometryAttempt, setGeometryAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [showResults, setShowResults] = useState(false);
  const [hovered, setHovered] = useState(null);
  const [selected, setSelected] = useState(null);
  const [drawerCountry, setDrawerCountry] = useState(null);
  const [profile, setProfile] = useState({ status: "idle" });
  const [profileAttempt, setProfileAttempt] = useState(0);

  useEffect(() => {
    const stage = stageRef.current;
    // Safari can start viewport scrolling before touch-action on the canvas takes effect.
    function keepTouchOnGlobe(event) {
      if (event.cancelable) event.preventDefault();
    }
    stage.addEventListener("touchmove", keepTouchOnGlobe, { passive: false });

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setSize({ width, height });
    });
    observer.observe(stage);
    return () => {
      stage.removeEventListener("touchmove", keepTouchOnGlobe);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function loadCountries() {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}countries.geojson`, { signal: controller.signal });
        if (!response.ok) throw new Error("Country boundaries unavailable");
        const collection = await response.json();
        if (!Array.isArray(collection.features) || !collection.features.length) {
          throw new Error("Invalid country boundaries");
        }
        if (controller.signal.aborted) return;
        setCountries(collection.features);
        setGeometryState("ready");
      } catch {
        if (!controller.signal.aborted) setGeometryState("error");
      }
    }
    void loadCountries();
    return () => controller.abort();
  }, [geometryAttempt]);

  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(() => controller.abort(), 35000);

    async function loadProfile() {
      try {
        const response = await fetch(`${API_BASE}/country/${encodeURIComponent(countryName(selected))}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Country profile unavailable");
        const body = await response.json();
        if (!body || typeof body.country !== "string") throw new Error("Invalid country profile");
        if (active) setProfile({ status: "ready", body });
      } catch {
        if (active) setProfile({ status: "error" });
      } finally {
        clearTimeout(timer);
      }
    }

    void loadProfile();
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [selected, profileAttempt]);

  useEffect(() => {
    if (!selected) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!globeRef.current || reducedMotion) {
      setDrawerCountry(selected);
      return;
    }
    const timer = setTimeout(() => setDrawerCountry(selected), COUNTRY_ZOOM_DURATION);
    return () => clearTimeout(timer);
  }, [selected]);

  const sortedCountries = useMemo(() =>
    [...countries, EUROPEAN_UNION].sort((a, b) => countryLabel(a).localeCompare(countryLabel(b))), [countries]);
  const searchTerm = searchKey(query.trim());
  const results = searchTerm
    ? sortedCountries.filter((feature) =>
      [countryLabel(feature), feature.properties.name, ...(QUICK_SEARCH_NAMES.get(countryName(feature)) || [])]
        .some((name) => searchKey(name).includes(searchTerm))).slice(0, 8)
    : sortedCountries;

  function moveCamera(view, duration = 700) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) duration = 0;
    globeRef.current?.pointOfView(view, duration);
  }

  function selectCountry(feature, trigger) {
    setShowResults(false);
    if (selected === feature) return;
    openerRef.current = trigger;
    setHovered(null);
    setProfile({ status: "loading" });
    setDrawerCountry(null);
    setSelected(feature);
    moveCamera(countryView(feature, size), COUNTRY_ZOOM_DURATION);
  }

  function closeCountry() {
    setSelected(null);
    setDrawerCountry(null);
    setProfile({ status: "idle" });
    requestAnimationFrame(() => {
      if (openerRef.current?.isConnected && openerRef.current !== searchRef.current) {
        openerRef.current.focus();
      } else {
        searchRef.current?.focus({ preventScroll: true });
        setShowResults(false);
      }
    });
  }

  function zoom(multiplier) {
    const view = globeRef.current?.pointOfView();
    if (view) moveCamera({ ...view, altitude: Math.max(0.35, Math.min(4, view.altitude * multiplier)) }, 250);
  }

  function resetGlobe(duration = 700) {
    if (!size) return;
    const altitude = Math.max(WORLD_VIEW.altitude, 1.75 * size.height / size.width);
    moveCamera({ ...WORLD_VIEW, altitude }, duration);
  }

  function retryBoundaries() {
    setGeometryState("loading");
    setGeometryAttempt((attempt) => attempt + 1);
  }

  function handlePointerDown(event) {
    if (event.pointerType !== "touch") return;
    if (event.isPrimary) {
      touchGesture.current = { x: event.clientX, y: event.clientY, moved: false };
    } else if (touchGesture.current) {
      touchGesture.current.moved = true;
    }
  }

  function trackTouch(event) {
    if (event.pointerType !== "touch" || !event.isPrimary || !touchGesture.current) return;
    const gesture = touchGesture.current;
    if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 8) gesture.moved = true;
  }

  function handlePointerUp(event) {
    trackTouch(event);
    if (event.pointerType === "touch" && touchGesture.current?.moved) {
      suppressedTouches.current.add(event.nativeEvent);
    }
  }

  return (
    <main className="atlas">
      <header className="topbar">
        <a className="brand" href={import.meta.env.BASE_URL} aria-label="GeoLens home">
          <span className="brand-mark" aria-hidden="true"><span /></span>
          <span>Geo<span>Lens</span></span>
        </a>
        <span className="topbar-divider" aria-hidden="true" />
        <span className="topbar-label">Geopolitical atlas</span>
        {geometryState === "ready" && <span className="atlas-count">{countries.length} mapped regions</span>}
      </header>

      <div className="workspace">
        <aside className="explorer" aria-labelledby="explorer-title">
          <div className="explorer-heading">
            <p className="eyebrow">World atlas</p>
            <h1 id="explorer-title">Explore<br className="desktop-break" /> the world<span>.</span></h1>
            <p className="intro">Select a country to see its profile, news, official sources and analysis.</p>
          </div>

          <div className="country-picker" onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setShowResults(false);
          }}>
            <label className="sr-only" htmlFor="country-search">Search countries</label>
            <div className="search-box">
              <span className="search-icon" aria-hidden="true" />
              <input
                id="country-search" ref={searchRef} value={query} placeholder="Search countries"
                type="search" autoComplete="off" aria-controls={showResults ? "country-results" : undefined}
                onChange={(event) => { setQuery(event.target.value); setShowResults(true); }}
                onFocus={() => setShowResults(true)}
                onClick={() => setShowResults(true)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setShowResults(false);
                  if (event.key === "Enter" && showResults && searchTerm && results.length) {
                    event.preventDefault();
                    selectCountry(results[0], searchRef.current);
                  }
                  if (event.key === "ArrowDown" && showResults) {
                    const firstResult = document.querySelector("#country-results button");
                    if (firstResult) {
                      event.preventDefault();
                      firstResult.focus();
                    }
                  }
                }}
              />
            </div>
            {showResults && geometryState === "ready" && (
              <div className="search-results" id="country-results" aria-label="Matching countries" onKeyDown={(event) => {
                if (event.key === "Escape") {
                  searchRef.current.focus();
                  setShowResults(false);
                }
              }}>
                {results.length ? results.map((feature) => (
                  <button key={countryName(feature)} type="button" onClick={() => selectCountry(feature, searchRef.current)}>
                    {countryLabel(feature)} <span className="link-arrow" aria-hidden="true" />
                  </button>
                )) : <p role="status">No countries match your search.</p>}
              </div>
            )}
          </div>

          <section className="featured" aria-labelledby="featured-title">
            <h2 id="featured-title">Брзи пребарувања</h2>
            {QUICK_PROFILES.map((shortcut) => {
              const name = countryName(shortcut);
              const profile = sortedCountries.find((feature) => countryName(feature) === name) || shortcut;
              return (
                <button className="country-link" type="button" key={name}
                  onClick={(event) => selectCountry(profile, event.currentTarget)}>
                  <span className="country-flag" aria-hidden="true">{shortcut.flag}</span>
                  <span className="country-link-text"><strong>{shortcut.label}</strong></span>
                  <span className="link-arrow" aria-hidden="true" />
                </button>
              );
            })}
          </section>

          <div className="atlas-flag">
            <img src={`${import.meta.env.BASE_URL}macedonia-woven-flag.webp`} alt="Flag of North Macedonia" width="540" height="360" />
          </div>

          {geometryState === "error" && (
            <div className="geometry-error" role="status">
              Country boundaries could not load. <button type="button" onClick={retryBoundaries}>Try again</button>
            </div>
          )}
        </aside>

        <section className="map" aria-label="Interactive world globe">
          <div className="map-light" aria-hidden="true" />
          <div className="map-stage" ref={stageRef} onPointerDownCapture={handlePointerDown}
            onPointerMoveCapture={trackTouch} onPointerUpCapture={handlePointerUp}>
            <GlobeBoundary>
              {size && <Globe
                ref={globeRef}
                width={size.width}
                height={size.height}
                backgroundColor="rgba(0,0,0,0)"
                globeImageUrl={EARTH_TEXTURE}
                atmosphereColor="#5799e8"
                atmosphereAltitude={0.16}
                onGlobeReady={() => resetGlobe(0)}
                polygonsData={countries}
                polygonStrokeColor={(feature) => feature === selected ? "#fff0a8" : "rgba(248,195,83,0.88)"}
                polygonCapColor={(feature) => {
                  if (feature === selected) return "rgba(112,15,43,0.66)";
                  if (feature === hovered) return "rgba(138,25,52,0.47)";
                  return "rgba(80,140,255,0.04)";
                }}
                polygonSideColor={(feature) => feature === selected ? "#6b122b" : "rgba(0,0,0,0)"}
                polygonAltitude={(feature) => feature === selected ? 0.027 : feature === hovered ? 0.017 : 0.004}
                onPolygonHover={(feature) => setHovered(feature || null)}
                onPolygonClick={(feature, event) => {
                  if (!suppressedTouches.current.has(event)) selectCountry(feature, searchRef.current);
                }}
              />}
            </GlobeBoundary>
          </div>
          <div className="map-caption">
            <span className="map-caption-dot" aria-hidden="true" />
            <span>{hovered ? countryLabel(hovered) : selected ? countryLabel(selected) : "Global view"}</span>
          </div>
          <div className="map-controls" aria-label="Globe controls">
            <button type="button" onClick={() => zoom(0.72)} aria-label="Zoom in" title="Zoom in">+</button>
            <button type="button" onClick={() => zoom(1.38)} aria-label="Zoom out" title="Zoom out">−</button>
            <button type="button" onClick={() => resetGlobe()} aria-label="Reset globe view" title="Reset view">↺</button>
          </div>
          <p className="map-help"><span className="wide-help">Drag to rotate <b>·</b> Scroll to zoom</span><span className="touch-help">Drag to rotate <b>·</b> Pinch to zoom</span></p>
        </section>
      </div>

      {selected && drawerCountry === selected && (
        <CountryDrawer
          name={countryLabel(selected)} profile={profile} onClose={closeCountry}
          onRetry={() => { setProfile({ status: "loading" }); setProfileAttempt((attempt) => attempt + 1); }}
        />
      )}
    </main>
  );
}
