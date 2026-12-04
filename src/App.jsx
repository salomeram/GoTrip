import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { cities, cityForPoint, normalize, points, suggestPlaces } from "./data.js";
import { isSupabaseConfigured, supabase } from "./supabase.js";

const pageTitles = {
  "/": "Início",
  "/destinos": "Destinos",
  "/cidade": "Destino",
  "/atracao": "Lugar",
  "/mapa": "Mapa",
  "/agenda": "Agenda",
  "/perfil": "Perfil",
  "/login": "Entrar",
  "/cadastro": "Criar conta",
  "/recuperar-senha": "Recuperar senha",
  "/redefinir-senha": "Redefinir senha",
  "/sobre-a-equipe": "Sobre a equipe",
  "/como-funciona": "Como funciona",
  "/ajuda": "Ajuda",
  "/suporte": "Suporte",
  "/termos": "Termos de uso",
  "/privacidade": "Política de privacidade",
  "/detalhes": "Fórum Romano",
  "/sobre_a_equipe": "Sobre a equipe",
  "/comofunciona": "Como funciona",
};

const themeStorageKey = "gotrip-theme";

function routeFor(href = "/") {
  if (href === "home.html" || href === "index.html" || href === "/index.html") return "/";
  const [rawPath, ...rest] = href.split(/(?=[?#])/);
  let path = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  path = path.replace(/\.html$/, "");
  if (path === "/comofunciona") path = "/como-funciona";
  if (path === "/sobre") path = "/sobre-a-equipe";
  return path + rest.join("");
}

function mapLocationHref(location) {
  const params = new URLSearchParams({
    lat: String(location.latitude),
    lon: String(location.longitude),
    local: location.name,
  });
  if (validLocationBounds(location.boundingBox)) params.set("bounds", location.boundingBox.join(","));
  if (["relation", "way", "node"].includes(location.osmType) && /^\d+$/.test(String(location.osmId || ""))) {
    params.set("osm_type", location.osmType);
    params.set("osm_id", String(location.osmId));
  }
  return `/mapa?${params.toString()}`;
}

function validLocationBounds(bounds) {
  if (!Array.isArray(bounds) || bounds.length !== 4 || !bounds.every(Number.isFinite)) return false;
  const [south, north, west, east] = bounds;
  return south >= -90 && north <= 90 && south < north
    && west >= -180 && east <= 180 && west < east;
}

function touristCategoryName(category) {
  const labels = {
    attraction: "Atração",
    museum: "Museu",
    viewpoint: "Mirante",
    zoo: "Zoológico",
    theme_park: "Parque temático",
    aquarium: "Aquário",
    gallery: "Galeria",
    artwork: "Obra de arte",
    monument: "Monumento",
    memorial: "Memorial",
    castle: "Castelo",
    ruins: "Ruínas",
    archaeological_site: "Sítio arqueológico",
    fort: "Forte",
    park: "Parque",
  };
  return labels[category] || String(category || "Ponto turístico").replaceAll("_", " ");
}

function submitFormOnEnter(event) {
  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
  event.preventDefault();
  const form = event.currentTarget.form;
  const submitButton = form?.querySelector('button[type="submit"]');
  if (form && !submitButton?.disabled) form.requestSubmit();
}

function AppLink({ to = "/", children, ...props }) {
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(to) || to.startsWith("#")) {
    return <a href={to} {...props}>{children}</a>;
  }
  return <Link to={routeFor(to)} {...props}>{children}</Link>;
}

function BrandLogo({ theme, className, width, height }) {
  return (
    <img
      className={className}
      src={theme === "claro" ? "/logo-gotrip-texto-claro.svg" : "/logo-gotrip-texto.svg"}
      alt="GoTrip"
      width={width}
      height={height}
    />
  );
}

function Header({ theme, onToggleTheme, currentPath }) {
  const links = [
    ["/", "Início"],
    ["/destinos", "Destinos"],
    ["/mapa", "Mapa"],
    ["/agenda", "Agenda"],
    ["/perfil", "Perfil"],
    ["/sobre-a-equipe", "Sobre"],
  ];

  return (
    <header>
      <AppLink to="/" className="logo" aria-label="GoTrip, página inicial">
        <BrandLogo theme={theme} width="108" height="40" />
      </AppLink>
      <nav aria-label="Menu principal">
        <ul className="pilulas">
          {links.map(([href, label]) => (
            <li key={href}>
              <AppLink to={href} aria-current={currentPath === href ? "page" : undefined}>{label}</AppLink>
            </li>
          ))}
        </ul>
      </nav>
      <button
        type="button"
        className="botao-tema"
        onClick={onToggleTheme}
        aria-label={theme === "claro" ? "Ativar tema escuro" : "Ativar tema claro"}
        aria-pressed={theme === "claro"}
      >
        <i className={`fa-solid ${theme === "claro" ? "fa-moon" : "fa-sun"}`} aria-hidden="true" />
      </button>
    </header>
  );
}

function Footer() {
  return (
    <footer>
      <nav aria-label="Menu do rodapé">
        <ul className="pilulas">
          <li><AppLink to="/como-funciona">Como funciona</AppLink></li>
          <li><AppLink to="/ajuda">Ajuda</AppLink></li>
          <li><AppLink to="/sobre-a-equipe">Sobre</AppLink></li>
        </ul>
      </nav>
      <address>
        <a className="chip" href="mailto:contato@gotrip.com">
          <i className="fa-regular fa-envelope" aria-hidden="true" /> contato@gotrip.com
        </a>
      </address>
      <p>© 2026 GoTrip. Todos os direitos reservados.</p>
    </footer>
  );
}

function BackLink({ to = "/", children = "Voltar para o início" }) {
  return (
    <AppLink className="voltar" to={to}>
      <i className="fa-solid fa-arrow-left" aria-hidden="true" /> {children}
    </AppLink>
  );
}

function PlaceCard({ place }) {
  return (
    <article className="card-destino">
      {place.foto ? (
        <img src={place.foto} alt={`${place.nome}, ${place.cidade}`} width="88" height="88" loading="lazy" />
      ) : (
        <span className="miniatura" aria-hidden="true">{place.icone || "📍"}</span>
      )}
      <div>
        <span className="selo selo-verde">{place.cidade}</span>
        <h3><AppLink to={place.pagina}>{place.nome}</AppLink></h3>
        <p>{place.descricao || `${place.cidade} • ${place.pais}`}</p>
      </div>
    </article>
  );
}

function CityCard({ city }) {
  return (
    <article className="card-destino">
      {city.foto && <img src={city.foto} alt={city.alt || city.titulo} width="88" height="88" loading="lazy" />}
      <div>
        <span className={`selo ${city.corSelo || ""}`}>{city.regiao}</span>
        <h3><AppLink to={city.pagina}>{city.titulo}</AppLink></h3>
        <p>{city.descricao} • {city.places.length} {city.places.length === 1 ? "ponto turístico" : "pontos turísticos"}</p>
      </div>
    </article>
  );
}

function HomePage() {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const featured = ["roma", "paris", "toquio"]
    .map((key) => cities.find((city) => city.chave === key))
    .filter(Boolean);

  function submit(event) {
    event.preventDefault();
    navigate(`/destinos${search.trim() ? `?busca=${encodeURIComponent(search.trim())}` : ""}`);
  }

  return (
    <main id="conteudo">
      <section id="buscar" aria-labelledby="titulo-buscar">
        <h1 id="titulo-buscar">Para onde você quer viajar?</h1>
        <p>Planeje, explore e <strong>viva novas histórias</strong>.</p>
        <form onSubmit={submit} role="search">
          <label htmlFor="busca-inicial">Buscar destino</label>
          <div className="campo-busca">
            <input id="busca-inicial" type="search" placeholder="Cidade ou país" autoComplete="off" value={search} onChange={(event) => setSearch(event.target.value)} />
            <button type="submit"><i className="fa-solid fa-magnifying-glass" aria-hidden="true" /> Buscar</button>
          </div>
        </form>
        <div className="acoes"><AppLink className="btn" to="/destinos">Explorar destinos</AppLink></div>
      </section>
      <section aria-labelledby="titulo-alta">
        <h2 id="titulo-alta">Destinos em alta</h2>
        <div className="lista-cartoes">
          {featured.map((city) => <CityCard key={city.chave} city={city} />)}
        </div>
        <div className="acoes"><AppLink className="btn btn-secundario" to="/destinos">Ver todos os destinos</AppLink></div>
      </section>
    </main>
  );
}

function DestinationsPage() {
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get("busca") || "");
  const [externalPlaces, setExternalPlaces] = useState([]);
  const [externalSearchError, setExternalSearchError] = useState("");
  const [externalSearchLoading, setExternalSearchLoading] = useState(false);
  const [countryFilter, setCountryFilter] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const term = normalize(search);
  const filteredCities = useMemo(() => cities.filter((city) => {
    const text = normalize(`${city.cidade} ${city.pais} ${city.titulo} ${city.regiao} ${city.places.map((place) => place.nome).join(" ")}`);
    return (!countryFilter || city.pais === countryFilter) && (!term || text.includes(term));
  }), [countryFilter, term]);
  const filteredPlaces = useMemo(() => points.filter((place) => {
    const matchesText = normalize(`${place.nome} ${place.cidade} ${place.pais}`).includes(term);
    return matchesText && (!cityFilter || place.cidade === cityFilter);
  }), [term, cityFilter]);

  async function submitDestinationSearch(event) {
    event.preventDefault();
    const query = search.trim();
    setExternalPlaces([]);
    setExternalSearchError("");
    if (!query) return;

    setExternalSearchLoading(true);
    try {
      const results = await searchOpenStreetMap(query);
      setExternalPlaces(results);
      if (results.length === 0) setExternalSearchError("Nenhum local encontrado fora do catálogo. Tente outro nome.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erro inesperado.";
      setExternalSearchError(`Não foi possível buscar locais no OpenStreetMap: ${message}`);
    } finally {
      setExternalSearchLoading(false);
    }
  }

  return (
    <main id="conteudo">
      <section aria-labelledby="titulo-destinos">
        <BackLink />
        <h1 id="titulo-destinos">Destinos</h1>
        <form onSubmit={submitDestinationSearch} role="search">
          <label htmlFor="busca-destinos">Buscar destino</label>
          <div className="campo-busca">
            <input
              id="busca-destinos"
              type="search"
              placeholder="Cidade, bairro, parque ou endereço"
              autoComplete="off"
              value={search}
              onKeyDown={submitFormOnEnter}
              onChange={(event) => {
                setSearch(event.target.value);
                setExternalPlaces([]);
                setExternalSearchError("");
              }}
            />
            <button type="submit" disabled={!search.trim() || externalSearchLoading}>
              <i className={`fa-solid ${externalSearchLoading ? "fa-spinner fa-spin" : "fa-magnifying-glass"}`} aria-hidden="true" />
              {externalSearchLoading ? "Buscando..." : "Buscar"}
            </button>
          </div>
        </form>
        <p className="busca-mapa-ajuda">
          Busca global manual, sem autocomplete. Limite do Nominatim: 1 consulta por segundo por aplicativo.{" "}
          <a href="https://operations.osmfoundation.org/policies/nominatim/" target="_blank" rel="noopener noreferrer">Política de uso</a>
          {" · "}Dados ©{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>.
        </p>
        {externalSearchLoading && <p role="status">Buscando locais no OpenStreetMap...</p>}
        <div className="campo campo-filtro">
          <label htmlFor="filtro-pais">País</label>
          <select id="filtro-pais" value={countryFilter} onChange={(event) => setCountryFilter(event.target.value)}>
            <option value="">Todos os países</option>
            {[...new Set(cities.map((city) => city.pais))].sort((a, b) => a.localeCompare(b, "pt-BR")).map((country) => <option key={country} value={country}>{country}</option>)}
          </select>
        </div>
        <p role="status" aria-live="polite">
          {term && (filteredCities.length
            ? `${filteredCities.length} ${filteredCities.length === 1 ? "cidade no catálogo." : "cidades no catálogo."}`
            : `Nenhuma cidade do catálogo encontrada para "${search}". Busque também nos resultados globais.`)}
        </p>
        <div className="lista-cartoes">{filteredCities.map((city) => <CityCard key={city.chave} city={city} />)}</div>
        {externalSearchError && <p role="status" aria-live="polite">{externalSearchError}</p>}
        {externalPlaces.length > 0 && (
          <div className="resultados-destinos">
            <h2>Outros locais encontrados</h2>
            <div className="lista-cartoes">
              {externalPlaces.map((location) => (
                <article className="card-recurso" key={location.id}>
                  <span className="icone icone-primaria"><i className="fa-solid fa-location-dot" aria-hidden="true" /></span>
                  <div>
                    <h3><AppLink to={mapLocationHref(location)}>{location.name}</AppLink></h3>
                    <p>{location.address}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>
      <section aria-labelledby="titulo-pontos">
        <h2 id="titulo-pontos">Pontos turísticos</h2>
        <div className="campo campo-filtro">
          <label htmlFor="filtro-cidade">Cidade</label>
          <select id="filtro-cidade" value={cityFilter} onChange={(event) => setCityFilter(event.target.value)}>
            <option value="">Todas as cidades</option>
            {[...new Set(points.map((place) => place.cidade))].sort().map((city) => <option key={city} value={city}>{city}</option>)}
          </select>
        </div>
        <p role="status" aria-live="polite">
          {filteredPlaces.length
            ? `${filteredPlaces.length} ${filteredPlaces.length === 1 ? "ponto turístico no catálogo." : "pontos turísticos no catálogo."}`
            : "Nenhum ponto turístico do catálogo encontrado. Você também pode buscar locais globais acima."}
        </p>
        <div className="lista-cartoes">{filteredPlaces.map((place) => <PlaceCard key={place.id} place={place} />)}</div>
      </section>
    </main>
  );
}

function CityPage() {
  const [params] = useSearchParams();
  const city = cities.find((item) => item.chave === params.get("cidade"));
  if (!city) return <main id="conteudo"><BackLink to="/destinos" /><h1>Destino não encontrado</h1></main>;
  return (
    <main id="conteudo">
      <section aria-labelledby="titulo-destino">
        <BackLink to="/destinos">Voltar para os destinos</BackLink>
        <p><span className={`selo ${city.corSelo || ""}`}>{city.regiao}</span></p>
        <h1 id="titulo-destino">{city.titulo}</h1>
        {city.foto && <img className="foto-destaque" src={city.foto.replace("w=300", "w=600")} alt={city.alt || city.titulo} width="600" height="180" />}
        <p>{city.descricao}</p>
        <div className="acoes">
          <AppLink className="btn" to={`/mapa?cidade=${encodeURIComponent(city.chave)}`}>
            <i className="fa-solid fa-map-location-dot" aria-hidden="true" /> Ver {city.cidade} no mapa
          </AppLink>
        </div>
      </section>
      <section aria-labelledby="titulo-lugares">
        <h2 id="titulo-lugares">Lugares para visitar</h2>
        <div className="lista-cartoes">
          {city.places.map((place, index) => (
            <article className="card-recurso" key={place.id}>
              {place.foto ? (
                <img className="card-recurso-foto" src={place.foto} alt="" width="48" height="48" loading="lazy" />
              ) : (
                <span className={`icone ${["icone-primaria", "icone-verde", "icone-laranja"][index % 3]}`}>
                  <i className={place.iconeFa || "fa-solid fa-landmark"} aria-hidden="true" />
                </span>
              )}
              <div><h3><AppLink to={place.pagina}>{place.nome}</AppLink></h3><p>{place.descricao || ""}</p></div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

function AttractionPage() {
  const [params] = useSearchParams();
  const placeId = params.get("lugar") || "forumromano";
  const place = points.find((item) => item.id === placeId);
  const city = cityForPoint(place);
  if (!place) return <main id="conteudo"><BackLink to="/destinos">Voltar para os destinos</BackLink><h1>Lugar não encontrado</h1></main>;
  const detailPhoto = place.foto || place.fotoGrande;

  return (
    <main id="conteudo">
      <section aria-labelledby="titulo-lugar">
        <BackLink to={city?.pagina || "/destinos"}>{city ? `Voltar para ${city.cidade}` : "Voltar para os destinos"}</BackLink>
        <h1 id="titulo-lugar">{place.nome}</h1>
        {detailPhoto ? (
          <img className="foto-destaque" src={detailPhoto} alt={place.altFoto || place.nome} width="600" height="180" />
        ) : (
          <div className={`foto-destaque miniatura ${place.corIcone || "mini-verde"}`} aria-hidden="true">
            <i className={place.iconeFa || "fa-solid fa-location-dot"} />
          </div>
        )}
        <p>{place.texto || place.descricao || ""}</p>
        {place.estado === "vermelho" && <p className="aviso"><i className="fa-solid fa-door-closed" aria-hidden="true" /> Este lugar está fechado no momento.</p>}
        <dl className="dados cartao">
          {[
            ["Endereço", place.enderecoCompleto || place.endereco],
            ["Ingresso", place.ingresso || "Confirme o valor no site oficial."],
            ["Horários", place.horarios || "Confirme o horário no site oficial antes de ir."],
          ].filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        <div className="acoes">
          {city && typeof place.lat === "number" && (
            <AppLink className="btn" to={`/mapa?cidade=${encodeURIComponent(city.chave)}&lugar=${encodeURIComponent(place.id)}`}>
              <i className="fa-solid fa-map-location-dot" aria-hidden="true" /> Ver no mapa
            </AppLink>
          )}
          {place.agenda && <AppLink className="btn btn-secundario" to="/agenda"><i className="fa-solid fa-calendar-check" aria-hidden="true" /> Ver na agenda</AppLink>}
        </div>
      </section>
    </main>
  );
}

const nominatimCache = new Map();
let nominatimQueue = Promise.resolve();
let lastNominatimRequestAt = 0;
const touristPlacesCache = new Map();
let touristPlacesQueue = Promise.resolve();
let lastTouristPlacesRequestAt = 0;

function searchOpenStreetMap(query) {
  const cacheKey = query.trim().toLocaleLowerCase("pt-BR");
  if (nominatimCache.has(cacheKey)) return Promise.resolve(nominatimCache.get(cacheKey));

  const request = nominatimQueue.then(async () => {
    if (nominatimCache.has(cacheKey)) return nominatimCache.get(cacheKey);

    const wait = Math.max(0, 1100 - (Date.now() - lastNominatimRequestAt));
    if (wait > 0) await new Promise((resolve) => window.setTimeout(resolve, wait));
    lastNominatimRequestAt = Date.now();

    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", query);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "5");
    url.searchParams.set("accept-language", "pt-BR");
    const response = await fetch(url, { referrerPolicy: "strict-origin-when-cross-origin" });
    if (!response.ok) throw new Error(`O serviço respondeu com status ${response.status}.`);

    const payload = await response.json();
    if (!Array.isArray(payload)) throw new Error("O serviço retornou uma resposta inválida.");
    const results = payload.flatMap((item, index) => {
      if (!item || typeof item.display_name !== "string") return [];
      const latitude = Number(item.lat);
      const longitude = Number(item.lon);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return [];
      const bounds = Array.isArray(item.boundingbox) && item.boundingbox.length === 4
        ? item.boundingbox.map(Number)
        : null;
      return [{
        id: String(item.place_id || index),
        name: typeof item.name === "string" && item.name ? item.name : item.display_name,
        address: item.display_name,
        latitude,
        longitude,
        boundingBox: validLocationBounds(bounds) ? bounds : null,
        osmType: item.osm_type,
        osmId: item.osm_id,
      }];
    });

    nominatimCache.set(cacheKey, results);
    if (nominatimCache.size > 100) {
      nominatimCache.delete(nominatimCache.keys().next().value);
    }
    return results;
  });

  nominatimQueue = request.then(() => undefined, () => undefined);
  return request;
}

function searchTouristPlaces(location) {
  const cacheKey = `${location.osmType || ""}:${location.osmId || ""}:${location.boundingBox?.join(",") || ""}`;
  if (touristPlacesCache.has(cacheKey)) return Promise.resolve(touristPlacesCache.get(cacheKey));

  const request = touristPlacesQueue.then(async () => {
    if (touristPlacesCache.has(cacheKey)) return touristPlacesCache.get(cacheKey);

    let bounds = location.boundingBox;
    if (!validLocationBounds(bounds)) {
      const latitudeOffset = 0.05;
      const longitudeOffset = 0.05;
      bounds = [
        Math.max(-90, location.latitude - latitudeOffset),
        Math.min(90, location.latitude + latitudeOffset),
        Math.max(-180, location.longitude - longitudeOffset),
        Math.min(180, location.longitude + longitudeOffset),
      ];
    }
    const [south, north, west, east] = bounds;
    const searchArea = `(${south},${west},${north},${east})`;
    const wait = Math.max(0, 2100 - (Date.now() - lastTouristPlacesRequestAt));
    if (wait > 0) await new Promise((resolve) => window.setTimeout(resolve, wait));
    const query = `[out:json][timeout:25];(nwr["tourism"~"^(attraction|museum|viewpoint|zoo|theme_park|aquarium|gallery|artwork)$"]${searchArea};nwr["historic"]${searchArea};nwr["leisure"="park"]${searchArea};);out center 80;`;
    let response;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      lastTouristPlacesRequestAt = Date.now();
      response = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: new URLSearchParams({ data: query }),
      });
      if (response.ok || (response.status < 500 && response.status !== 429) || attempt > 0) break;
      await new Promise((resolve) => window.setTimeout(resolve, 2000));
    }
    if (!response.ok) throw new Error(`O serviço de atrações respondeu com status ${response.status}.`);
    if (!response.headers.get("content-type")?.includes("application/json")) {
      throw new Error("O serviço de atrações está temporariamente indisponível.");
    }

    const payload = await response.json();
    if (!Array.isArray(payload.elements)) throw new Error("O serviço retornou uma resposta inválida.");
    const places = payload.elements.flatMap((item) => {
      const latitude = Number(item.lat ?? item.center?.lat);
      const longitude = Number(item.lon ?? item.center?.lon);
      const name = item.tags?.name;
      if (typeof name !== "string" || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return [];
      return [{
        id: `${item.type}-${item.id}`,
        name,
        category: touristCategoryName(item.tags.tourism || item.tags.historic || item.tags.leisure || "park"),
        latitude,
        longitude,
        osmType: item.type,
        osmId: item.id,
      }];
    });

    touristPlacesCache.set(cacheKey, places);
    if (touristPlacesCache.size > 30) touristPlacesCache.delete(touristPlacesCache.keys().next().value);
    return places;
  });

  touristPlacesQueue = request.then(() => undefined, () => undefined);
  return request;
}

function MapPage() {
  const [params] = useSearchParams();
  const city = cities.find((item) => item.chave === params.get("cidade"));
  const selectedPlaceId = params.get("lugar");
  const searchLatitude = params.get("lat") === null ? NaN : Number(params.get("lat"));
  const searchLongitude = params.get("lon") === null ? NaN : Number(params.get("lon"));
  const searchName = params.get("local") || "Local pesquisado";
  const searchOsmType = params.get("osm_type") || "";
  const searchOsmId = params.get("osm_id") || "";
  const searchBoundsParam = params.get("bounds");
  const parsedSearchBounds = searchBoundsParam ? searchBoundsParam.split(",").map(Number) : null;
  const searchBounds = validLocationBounds(parsedSearchBounds) ? parsedSearchBounds : null;
  const searchedLocation = Number.isFinite(searchLatitude) && searchLatitude >= -90 && searchLatitude <= 90
    && Number.isFinite(searchLongitude) && searchLongitude >= -180 && searchLongitude <= 180
    ? {
      latitude: searchLatitude,
      longitude: searchLongitude,
      name: searchName,
      osmType: searchOsmType,
      osmId: searchOsmId,
      boundingBox: searchBounds,
    }
    : null;
  const mapElement = useRef(null);
  const mapInstance = useRef(null);
  const touristLayer = useRef(null);
  const touristRequestId = useRef(0);
  const [locationQuery, setLocationQuery] = useState("");
  const [locationResults, setLocationResults] = useState([]);
  const [locationError, setLocationError] = useState("");
  const [locationLoading, setLocationLoading] = useState(false);
  const [mapError, setMapError] = useState("");
  const [touristPlaces, setTouristPlaces] = useState([]);
  const [touristPlacesError, setTouristPlacesError] = useState("");
  const [touristPlacesLoading, setTouristPlacesLoading] = useState(false);
  const navigate = useNavigate();
  const places = city
    ? city.places.filter((place) => typeof place.lat === "number" && typeof place.lng === "number")
      .filter((place) => !selectedPlaceId || place.id === selectedPlaceId)
    : [];
  const worldCities = cities.filter((item) => Array.isArray(item.centro) && item.centro.length === 2);

  useEffect(() => {
    if (!mapElement.current) return undefined;
    if (!window.L) {
      setMapError("Não foi possível carregar o mapa. Verifique sua conexão com a internet e atualize a página.");
      return undefined;
    }

    setMapError("");
    const leaflet = window.L;
    const map = leaflet.map(mapElement.current, {
      zoomControl: true,
      scrollWheelZoom: false,
      minZoom: city ? 1 : 2,
    });
    mapInstance.current = map;
    leaflet.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    map.on("tileerror", () => setMapError("Algumas partes do mapa não carregaram. Verifique sua conexão com a internet."));

    const coordinates = [];
    const markers = city ? places : worldCities;
    markers.forEach((item) => {
      const position = city ? [item.lat, item.lng] : item.centro;
      const marker = leaflet.circleMarker(position, {
        radius: 9,
        color: "#ffffff",
        weight: 2,
        fillColor: item.estado === "vermelho" ? "#b91c1c" : item.estado === "verde" ? "#15803d" : "#2563eb",
        fillOpacity: 1,
      }).addTo(map);
      const popup = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = city ? item.nome : item.titulo;
      const type = document.createElement("div");
      type.textContent = city ? item.tipo || "" : `${item.places.length} pontos turísticos`;
      const link = document.createElement("a");
      link.href = city ? routeFor(item.pagina) : `/mapa?cidade=${encodeURIComponent(item.chave)}`;
      link.textContent = city ? "Ver detalhes" : "Ver pontos turísticos";
      popup.append(name, type, link);
      marker.bindPopup(popup);
      coordinates.push(position);
    });

    if (!city && searchedLocation) {
      const position = [searchedLocation.latitude, searchedLocation.longitude];
      const marker = leaflet.circleMarker(position, {
        radius: 10,
        color: "#ffffff",
        weight: 3,
        fillColor: "#2563eb",
        fillOpacity: 1,
      }).addTo(map);
      const popup = document.createElement("strong");
      popup.textContent = searchedLocation.name;
      marker.bindPopup(popup).openPopup();
      if (searchBounds) {
        map.fitBounds([[searchBounds[0], searchBounds[2]], [searchBounds[1], searchBounds[3]]], {
          padding: [35, 35],
          maxZoom: 15,
        });
      } else {
        map.setView(position, 14);
      }
    } else if (!city) map.setView([20, 0], 2);
    else if (coordinates.length > 1) map.fitBounds(coordinates, { padding: [35, 35], maxZoom: 15 });
    else if (coordinates.length === 1) map.setView(coordinates[0], 15);
    else if (city.centro) map.setView(city.centro, 13);
    else map.setView([0, 0], 2);

    const timer = window.setTimeout(() => map.invalidateSize(), 300);
    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapInstance.current = null;
      touristLayer.current = null;
    };
  }, [city, selectedPlaceId, searchLatitude, searchLongitude, searchName, searchBoundsParam]);

  useEffect(() => {
    const map = mapInstance.current;
    if (!map || !window.L) return undefined;
    if (touristLayer.current) map.removeLayer(touristLayer.current);

    const layer = window.L.layerGroup();
    touristPlaces.forEach((place) => {
      const marker = window.L.circleMarker([place.latitude, place.longitude], {
        radius: 7,
        color: "#ffffff",
        weight: 2,
        fillColor: "#d97706",
        fillOpacity: 1,
      });
      const popup = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = place.name;
      const category = document.createElement("div");
      category.textContent = place.category;
      const link = document.createElement("a");
      link.href = `https://www.openstreetmap.org/${place.osmType}/${place.osmId}`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Abrir no OpenStreetMap";
      popup.append(name, category, link);
      marker.bindPopup(popup);
      layer.addLayer(marker);
    });
    layer.addTo(map);
    touristLayer.current = layer;
    return () => {
      map.removeLayer(layer);
      if (touristLayer.current === layer) touristLayer.current = null;
    };
  }, [touristPlaces]);

  useEffect(() => {
    const requestId = touristRequestId.current + 1;
    touristRequestId.current = requestId;
    if (!searchedLocation || (!searchOsmType && !searchBounds)) {
      setTouristPlaces([]);
      setTouristPlacesError("");
      setTouristPlacesLoading(false);
      return undefined;
    }

    setTouristPlaces([]);
    setTouristPlacesError("");
    setTouristPlacesLoading(true);
    searchTouristPlaces(searchedLocation).then((places) => {
      if (touristRequestId.current !== requestId) return;
      setTouristPlaces(places);
      if (places.length === 0) setTouristPlacesError("Não encontramos pontos turísticos mapeados para este local no OpenStreetMap.");
    }).catch((error) => {
      if (touristRequestId.current !== requestId) return;
      const message = error instanceof Error ? error.message : "Erro inesperado.";
      setTouristPlacesError(`Não foi possível carregar os pontos turísticos: ${message}`);
    }).finally(() => {
      if (touristRequestId.current === requestId) setTouristPlacesLoading(false);
    });
    return undefined;
  }, [searchLatitude, searchLongitude, searchOsmType, searchOsmId, searchBoundsParam]);

  async function submitLocationSearch(event) {
    event.preventDefault();
    const query = locationQuery.trim();
    if (!query) return;

    setLocationLoading(true);
    setLocationError("");
    setLocationResults([]);
    try {
      const results = await searchOpenStreetMap(query);
      setLocationResults(results);
      if (results.length === 0) setLocationError("Nenhum local encontrado. Tente outro nome ou endereço.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erro inesperado.";
      setLocationError(`Não foi possível buscar locais no OpenStreetMap: ${message}`);
    } finally {
      setLocationLoading(false);
    }
  }

  function showLocationOnMap(result) {
    navigate(mapLocationHref(result));
  }

  function locationSearchForm() {
    return (
      <>
        <form className="campo-busca busca-mapa" role="search" onSubmit={submitLocationSearch}>
          <input
            type="search"
            aria-label="Buscar qualquer local"
            placeholder="Buscar cidade, bairro, parque ou endereço"
            value={locationQuery}
            onKeyDown={submitFormOnEnter}
            onChange={(event) => setLocationQuery(event.target.value)}
            disabled={locationLoading}
          />
          <button type="submit" disabled={locationLoading || !locationQuery.trim()}>
            <i className={`fa-solid ${locationLoading ? "fa-spinner fa-spin" : "fa-magnifying-glass"}`} aria-hidden="true" />
            {locationLoading ? "Buscando..." : "Buscar"}
          </button>
        </form>
        <p className="busca-mapa-ajuda">
          Busca manual sem autocomplete; o Nominatim limita o aplicativo a 1 consulta por segundo. Os pontos turísticos vêm do Overpass API.{" "}
          <a href="https://operations.osmfoundation.org/policies/nominatim/" target="_blank" rel="noopener noreferrer">Política de uso</a>
          {" · "}Dados ©{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>.
        </p>
        {locationError && <p role="status" aria-live="polite">{locationError}</p>}
        {locationResults.length > 0 && (
          <ul className="resultados-mapa" aria-label="Resultados da busca">
            {locationResults.map((result) => (
              <li key={result.id}>
                <button type="button" onClick={() => showLocationOnMap(result)}>
                  <strong>{result.name}</strong>
                  <span>{result.address}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </>
    );
  }

  return (
    <main id="conteudo">
      {!city ? (
        <section id="vista-escolha">
          <BackLink />
          <h1>Mapa</h1>
          <p>Explore o mapa-múndi ou escolha uma cidade para ver seus pontos turísticos.</p>
          {locationSearchForm()}
          <div id="mapa-geral" ref={mapElement} aria-label="Mapa-múndi interativo dos destinos GoTrip" />
          {mapError && <p role="status" aria-live="polite">{mapError}</p>}
          {searchedLocation && (
            <section aria-labelledby="titulo-turismo-local">
              <h2 id="titulo-turismo-local">Pontos turísticos em {searchedLocation.name}</h2>
              {touristPlacesLoading && <p role="status">Buscando atrações turísticas no OpenStreetMap...</p>}
              {touristPlacesError && <p role="status" aria-live="polite">{touristPlacesError}</p>}
              {touristPlaces.length > 0 && (
                <ul className="lista-lugares">
                  {touristPlaces.map((place) => (
                    <li key={place.id}>
                      <div>
                        <a href={`https://www.openstreetmap.org/${place.osmType}/${place.osmId}`} target="_blank" rel="noopener noreferrer">{place.name}</a>
                        <small>{place.category}</small>
                      </div>
                      <span className="selo selo-verde">No mapa</span>
                    </li>
                  ))}
                </ul>
              )}
              {touristPlaces.length > 0 && <p className="busca-mapa-ajuda">Mostrando até 80 locais. A lista e os marcadores usam dados colaborativos do OpenStreetMap; a cobertura varia por região.</p>}
            </section>
          )}
          <div className="lista-cartoes">
            {cities.map((item) => (
              <article className="card-recurso" key={item.chave}>
                <span className="icone icone-primaria"><i className="fa-solid fa-location-dot" aria-hidden="true" /></span>
                <div>
                  <h2><AppLink to={`/mapa?cidade=${encodeURIComponent(item.chave)}`}>{item.titulo}</AppLink></h2>
                  <p>{item.places.length} {item.places.length === 1 ? "lugar no mapa" : "lugares no mapa"}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <section id="vista-cidade">
          <BackLink to="/mapa">Escolher outra cidade</BackLink>
          <h1>{city.titulo}</h1>
          <p>Explore os pontos turísticos e selecione um marcador para ver mais informações.</p>
          {locationSearchForm()}
          <div id="mapa-cidade" ref={mapElement} aria-label="Mapa interativo da cidade" />
          {mapError && <p role="status" aria-live="polite">{mapError}</p>}
          <ul className="legenda">
            <li><span className="pin pin-verde" /> Aberto</li>
            <li><span className="pin pin-vermelho" /> Fechado</li>
          </ul>
          <div id="cidade-info">
            <h2>Lugares em {city.cidade}</h2>
            <ul className="lista-lugares">
              {places.map((place) => (
                <li key={place.id}>
                  <div>
                    <AppLink to={place.pagina}>{place.nome}</AppLink>
                    {place.endereco && <small>{place.endereco}</small>}
                  </div>
                  <span className={`selo ${place.estado === "vermelho" ? "selo-vermelho" : "selo-verde"}`}>
                    {place.estado === "vermelho" ? "Fechado" : "Aberto"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </main>
  );
}

function isoDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

const calendarWeekdays = [
  ["DOM", "D"],
  ["SEG", "2ª"],
  ["TER", "3ª"],
  ["QUA", "4ª"],
  ["QUI", "5ª"],
  ["SEX", "6ª"],
  ["SÁB", "S"],
];

function AgendaPage({ user, authLoading }) {
  const [events, setEvents] = useState({});
  const [agendaError, setAgendaError] = useState("");
  const [agendaLoading, setAgendaLoading] = useState(Boolean(user));
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(() => isoDate(new Date()));
  const [activity, setActivity] = useState("");
  const [time, setTime] = useState("09:00");
  const [destination, setDestination] = useState("");

  const firstDateOfMonth = isoDate(new Date(month.getFullYear(), month.getMonth(), 1));
  const firstDateOfNextMonth = isoDate(new Date(month.getFullYear(), month.getMonth() + 1, 1));
  const suggestions = useMemo(() => {
    return suggestPlaces(destination);
  }, [destination]);
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const monthName = month.toLocaleDateString("pt-BR", { month: "long" });
  const selectedEvents = Array.isArray(events[selectedDate]) ? events[selectedDate] : [];
  const selectedDay = new Date(`${selectedDate}T12:00:00`);
  const selectedLabel = selectedDay.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      if (!user) {
        setEvents({});
        setAgendaLoading(false);
        setAgendaError("");
        return;
      }

      setAgendaLoading(true);
      setEvents({});
      setAgendaError("");
      const { data, error } = await supabase
        .from("itinerary_items")
        .select("id, activity_date, activity_time, title, place")
        .gte("activity_date", firstDateOfMonth)
        .lt("activity_date", firstDateOfNextMonth)
        .order("activity_time", { ascending: true });

      if (!active) return;
      if (error) {
        setAgendaError(`Não foi possível carregar a agenda do Supabase: ${error.message}`);
      } else {
        setEvents((data || []).reduce((itemsByDate, item) => {
          const dateItems = itemsByDate[item.activity_date] || [];
          itemsByDate[item.activity_date] = [...dateItems, {
            id: item.id,
            titulo: item.title,
            hora: item.activity_time?.slice(0, 5) || "",
            lugar: item.place,
          }];
          return itemsByDate;
        }, {}));
      }
      setAgendaLoading(false);
    }

    loadEvents();
    return () => {
      active = false;
    };
  }, [user, firstDateOfMonth, firstDateOfNextMonth]);

  function changeMonth(offset) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  }

  async function addActivity(event) {
    event.preventDefault();
    const title = activity.trim();
    if (!title || !user) return;
    setAgendaError("");
    const { data, error } = await supabase
      .from("itinerary_items")
      .insert({
        user_id: user.id,
        activity_date: selectedDate,
        activity_time: time || null,
        title,
        place: destination.trim(),
      })
      .select("id, activity_date, activity_time, title, place")
      .single();

    if (error) {
      setAgendaError(`Não foi possível salvar a atividade: ${error.message}`);
      return;
    }

    setEvents((current) => ({
      ...current,
      [selectedDate]: [...(current[selectedDate] || []), {
        id: data.id,
        titulo: data.title,
        hora: data.activity_time?.slice(0, 5) || "",
        lugar: data.place,
      }],
    }));
    setActivity("");
    setTime("09:00");
    setDestination("");
  }

  async function removeActivity(id) {
    setAgendaError("");
    const { error } = await supabase
      .from("itinerary_items")
      .delete()
      .eq("id", id);

    if (error) {
      setAgendaError(`Não foi possível remover a atividade: ${error.message}`);
      return;
    }

    setEvents((current) => {
      const updated = (current[selectedDate] || []).filter((item) => item.id !== id);
      const next = { ...current };
      if (updated.length) next[selectedDate] = updated;
      else delete next[selectedDate];
      return next;
    });
  }

  return (
    <main id="conteudo">
      <section aria-labelledby="titulo-agenda">
        <BackLink />
        <h1 id="titulo-agenda">Agenda</h1>
        <p>Toque em um dia do calendário para ver ou anotar uma atividade.</p>
        {!authLoading && !user && (
          <p className="aviso" role="status">
            Entre na sua conta para carregar e salvar sua agenda. <AppLink to="/login">Entrar</AppLink>
          </p>
        )}
        {agendaError && <p className="aviso" role="alert">{agendaError}</p>}
        <div className="calendario-caixa">
          <div className="calendario-topo">
            <button type="button" className="botao-cal" aria-label="Mês anterior" onClick={() => changeMonth(-1)}><i className="fa-solid fa-chevron-left" aria-hidden="true" /></button>
            <h2><span>{monthName}</span><span>de {month.getFullYear()}</span></h2>
            <button type="button" className="botao-cal" aria-label="Mês seguinte" onClick={() => changeMonth(1)}><i className="fa-solid fa-chevron-right" aria-hidden="true" /></button>
            <button type="button" className="botao-cal botao-hoje" onClick={() => { const today = new Date(); setMonth(new Date(today.getFullYear(), today.getMonth(), 1)); setSelectedDate(isoDate(today)); }}>Hoje</button>
          </div>
          <div className="calendario" role="grid" aria-label="Calendário da viagem">
            {calendarWeekdays.map(([day, shortDay]) => (
              <div className="cal-cabeca" key={day} aria-hidden="true">
                <span className="cal-cabeca-completo">{day}</span>
                <span className="cal-cabeca-reduzido">{shortDay}</span>
              </div>
            ))}
            {Array.from({ length: firstDay }, (_, index) => <div className="cal-vazio" key={`empty-${index}`} aria-hidden="true" />)}
            {Array.from({ length: daysInMonth }, (_, index) => {
              const date = isoDate(new Date(month.getFullYear(), month.getMonth(), index + 1));
              const count = Array.isArray(events[date]) ? events[date].length : 0;
              const today = date === isoDate(new Date());
              return (
                <button
                  type="button"
                  className={`cal-dia${count ? " tem-evento" : ""}${date === selectedDate ? " selecionado" : ""}${today ? " hoje" : ""}`}
                  key={date}
                  aria-current={date === selectedDate ? "date" : undefined}
                  onClick={() => setSelectedDate(date)}
                >
                  {index + 1}{count > 0 && <span className="cal-marca">{count}</span>}
                </button>
              );
            })}
          </div>
        </div>
        <section className="dia-selecionado" aria-live="polite">
          <h2>{selectedLabel}</h2>
          <form className="formulario agenda-form" onSubmit={addActivity}>
            <div className="campo">
              <label htmlFor="ev-titulo">Atividade ou lugar para visitar</label>
              <input id="ev-titulo" type="text" placeholder="Ex.: Ponte Vecchio, café local ou passeio" value={activity} onChange={(event) => setActivity(event.target.value)} required disabled={!user || agendaLoading} />
            </div>
            <div className="agenda-form-linha">
              <div className="campo">
                <label htmlFor="ev-hora">Hora</label>
                <input id="ev-hora" type="time" value={time} onChange={(event) => setTime(event.target.value)} disabled={!user || agendaLoading} />
              </div>
              <div className="campo">
                <label htmlFor="ev-lugar">Cidade ou endereço (opcional)</label>
                <input id="ev-lugar" type="text" placeholder="Ex.: Florença, Itália ou centro histórico" value={destination} onChange={(event) => setDestination(event.target.value)} aria-describedby="ev-lugar-ajuda" disabled={!user || agendaLoading} />
                <small id="ev-lugar-ajuda">Pode ser qualquer lugar, mesmo fora do GoTrip.</small>
              </div>
            </div>
            {suggestions.length > 0 && (
              <details className="sugestoes-turisticas">
                <summary>Sugestões do GoTrip (opcionais)</summary>
                <div className="sugestoes-lista">
                  {suggestions.map((suggestion) => (
                    <button className="sugestao-turistica" type="button" key={suggestion} disabled={!user || agendaLoading} onClick={() => {
                      const [name, city] = suggestion.split(" — ");
                      setActivity(`Visitar ${name}`);
                      if (city) setDestination(city);
                    }}>{suggestion}</button>
                  ))}
                </div>
              </details>
            )}
            <button type="submit" disabled={!user || agendaLoading}>Adicionar ao calendário</button>
          </form>
          {agendaLoading && <p role="status">Carregando atividades...</p>}
          <ul className="agenda-lista">
            {selectedEvents.length === 0 && !agendaLoading && <li className="agenda-vazio">Nenhuma atividade neste dia ainda.</li>}
            {selectedEvents.map((event) => (
              <li key={event.id}>
                <div><p className="destino-agenda">{event.titulo || "Atividade"}</p><p className="horario">{event.hora || "Sem horário"}{event.lugar && ` • ${event.lugar}`}</p></div>
                <button type="button" className="agenda-tirar" onClick={() => removeActivity(event.id)}>Tirar</button>
              </li>
            ))}
          </ul>
        </section>
      </section>
    </main>
  );
}

function objectOrEmpty(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function optionOrFallback(value, options, fallback) {
  return options.includes(value) ? value : fallback;
}

function savedTheme() {
  const theme = window.localStorage.getItem(themeStorageKey);
  return optionOrFallback(theme, ["escuro", "claro"], "escuro");
}

function defaultPreferences(theme = savedTheme()) {
  return {
    moeda: "BRL",
    idioma: "pt-BR",
    tipoViagem: "cultura",
    orcamentoMedio: "",
    cidadeOrigem: "",
    notificacoes: {
      lembretesAgenda: false,
      ofertasDestinos: false,
      canal: "nenhum",
    },
    aparencia: {
      tema: theme,
      tamanhoFonte: "normal",
      altoContraste: false,
      reduzirAnimacoes: false,
    },
    privacidade: {
      perfil: "privado",
      viagens: "somente-eu",
      favoritos: "somente-eu",
    },
  };
}

function loadProfilePreferences(value) {
  const saved = objectOrEmpty(value);
  const notifications = objectOrEmpty(saved.notificacoes);
  const appearance = objectOrEmpty(saved.aparencia);
  const privacy = objectOrEmpty(saved.privacidade);

  return {
    moeda: optionOrFallback(saved.moeda, ["BRL", "USD", "EUR"], "BRL"),
    idioma: optionOrFallback(saved.idioma, ["pt-BR", "es", "en"], "pt-BR"),
    tipoViagem: optionOrFallback(saved.tipoViagem, ["praia", "aventura", "cultura", "gastronomia"], "cultura"),
    orcamentoMedio: saved.orcamentoMedio == null ? "" : String(saved.orcamentoMedio),
    cidadeOrigem: typeof saved.cidadeOrigem === "string" ? saved.cidadeOrigem : "",
    notificacoes: {
      lembretesAgenda: Boolean(notifications.lembretesAgenda),
      ofertasDestinos: Boolean(notifications.ofertasDestinos),
      canal: optionOrFallback(notifications.canal, ["email", "navegador", "nenhum"], "nenhum"),
    },
    aparencia: {
      tema: optionOrFallback(appearance.tema, ["escuro", "claro"], savedTheme()),
      tamanhoFonte: optionOrFallback(appearance.tamanhoFonte, ["small", "normal", "large"], "normal"),
      altoContraste: Boolean(appearance.altoContraste),
      reduzirAnimacoes: Boolean(appearance.reduzirAnimacoes),
    },
    privacidade: {
      perfil: optionOrFallback(privacy.perfil, ["privado", "publico"], "privado"),
      viagens: optionOrFallback(privacy.viagens, ["somente-eu", "amigos", "publico"], "somente-eu"),
      favoritos: optionOrFallback(privacy.favoritos, ["somente-eu", "amigos", "publico"], "somente-eu"),
    },
  };
}

function SignupPage() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("nome") || "").trim();
    const email = String(form.get("email") || "").trim().toLowerCase();
    const password = String(form.get("senha") || "");
    setError("");
    setNotice("");
    const { data, error: signupError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } },
    });

    if (signupError) {
      setError(`Não foi possível criar a conta: ${signupError.message}`);
      return;
    }

    if (data.session) {
      navigate("/perfil?aviso=conta-criada");
    } else {
      setNotice("Conta criada. Confirme seu e-mail para poder entrar.");
    }
  }

  return (
    <main id="conteudo">
      <section aria-labelledby="titulo-cadastro">
        <BackLink />
        <h1 id="titulo-cadastro">Crie a sua conta</h1>
        <p className="aviso aviso-ok"><i className="fa-solid fa-circle-check" aria-hidden="true" /> A conta nova começa com 0 viagens, 0 lugares e 0 países. Os números crescem conforme você anota.</p>
        <form className="formulario" onSubmit={submit}>
          <div className="campo"><label htmlFor="reg-nome">Nome completo</label><input id="reg-nome" name="nome" type="text" placeholder="Ex.: Maria Souza" autoComplete="name" required /></div>
          <div className="campo"><label htmlFor="reg-email">E-mail</label><input id="reg-email" name="email" type="email" placeholder="exemplo@gotrip.com" autoComplete="email" required /></div>
          <div className="campo"><label htmlFor="reg-senha">Senha</label><input id="reg-senha" name="senha" type="password" placeholder="Mínimo de 8 caracteres" autoComplete="new-password" minLength={8} required /></div>
          {error && <p role="alert">{error}</p>}
          {notice && <p className="aviso aviso-ok" role="status">{notice}</p>}
          <button type="submit">Criar conta</button>
        </form>
        <p>Já tem conta?</p>
        <AppLink className="btn btn-secundario" to="/login">Entrar</AppLink>
      </section>
    </main>
  );
}

function LoginPage() {
  const navigate = useNavigate();
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "").trim().toLowerCase();
    const password = String(form.get("senha") || "");
    setError("");
    const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
    if (loginError) {
      setError(`Não foi possível entrar: ${loginError.message}`);
      return;
    }
    navigate("/perfil?aviso=entrou");
  }

  return (
    <main id="conteudo">
      <section aria-labelledby="titulo-login">
        <BackLink />
        <h1 id="titulo-login">Entrar</h1>
        <p>Planeje, explore e <strong>viva novas histórias</strong>.</p>
        <form className="formulario" onSubmit={submit}>
          <div className="campo"><label htmlFor="login-email">E-mail</label><input id="login-email" name="email" type="email" placeholder="exemplo@gotrip.com" autoComplete="email" required /></div>
          <div className="campo"><label htmlFor="login-senha">Senha</label><input id="login-senha" name="senha" type="password" placeholder="••••••••" autoComplete="current-password" required /></div>
          {error && <p role="alert">{error}</p>}
          <AppLink to="/recuperar-senha">Esqueci minha senha</AppLink>
          <button type="submit">Entrar <i className="fa-solid fa-arrow-right" aria-hidden="true" /></button>
        </form>
        <p>Não tem uma conta?</p>
        <AppLink className="btn btn-secundario" to="/cadastro">Criar conta</AppLink>
      </section>
    </main>
  );
}

function ForgotPasswordPage() {
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "").trim().toLowerCase();
    setError("");
    setNotice("");

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    });

    if (resetError) {
      setError(`Não foi possível enviar o e-mail de recuperação: ${resetError.message}`);
      return;
    }

    setNotice("Se houver uma conta com esse e-mail, enviaremos um link para redefinir a senha.");
  }

  return (
    <main id="conteudo">
      <section aria-labelledby="titulo-recuperar-senha">
        <BackLink to="/login">Voltar para o login</BackLink>
        <h1 id="titulo-recuperar-senha">Esqueci minha senha</h1>
        <p>Informe o e-mail da sua conta para receber um link de recuperação.</p>
        <form className="formulario" onSubmit={submit}>
          <div className="campo"><label htmlFor="recuperar-email">E-mail</label><input id="recuperar-email" name="email" type="email" autoComplete="email" required /></div>
          {error && <p role="alert">{error}</p>}
          {notice && <p className="aviso aviso-ok" role="status">{notice}</p>}
          <button type="submit">Enviar link de recuperação</button>
        </form>
      </section>
    </main>
  );
}

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [checkingRecovery, setCheckingRecovery] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" && session) {
        setRecoveryReady(true);
        setCheckingRecovery(false);
        setError("");
      }
    });
    const hashParams = new URLSearchParams(window.location.hash.slice(1));
    const hasRecoveryCallback = hashParams.get("type") === "recovery"
      || new URLSearchParams(window.location.search).has("code");

    if (hasRecoveryCallback) {
      supabase.auth.getSession().then(({ data, error: sessionError }) => {
        if (!active) return;
        if (sessionError) {
          setError(`Não foi possível validar o link: ${sessionError.message}`);
        } else if (data.session) {
          setRecoveryReady(true);
        } else {
          setError("O link de recuperação é inválido ou expirou. Solicite um novo.");
        }
        setCheckingRecovery(false);
      });
    } else {
      setCheckingRecovery(false);
    }

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("senha") || "");
    const confirmation = String(form.get("confirmacao") || "");
    setError("");

    if (password !== confirmation) {
      setError("A confirmação não corresponde à nova senha.");
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setError(`Não foi possível redefinir a senha: ${updateError.message}`);
      return;
    }

    navigate("/perfil?aviso=senha-alterada");
  }

  return (
    <main id="conteudo">
      <section aria-labelledby="titulo-redefinir-senha">
        <BackLink to="/login">Voltar para o login</BackLink>
        <h1 id="titulo-redefinir-senha">Redefinir senha</h1>
        {checkingRecovery && <p role="status">Validando o link de recuperação...</p>}
        {!checkingRecovery && !recoveryReady && (
          <>
            {error ? <p role="alert">{error}</p> : <p>Abra o link de recuperação enviado ao seu e-mail para escolher uma nova senha.</p>}
            <AppLink to="/recuperar-senha">Solicitar outro link</AppLink>
          </>
        )}
        {recoveryReady && (
          <form className="formulario" onSubmit={submit}>
            <div className="campo"><label htmlFor="nova-senha">Nova senha</label><input id="nova-senha" name="senha" type="password" autoComplete="new-password" minLength={8} required /></div>
            <div className="campo"><label htmlFor="confirmar-nova-senha">Confirmar nova senha</label><input id="confirmar-nova-senha" name="confirmacao" type="password" autoComplete="new-password" minLength={8} required /></div>
            {error && <p role="alert">{error}</p>}
            <button type="submit">Salvar nova senha</button>
          </form>
        )}
      </section>
    </main>
  );
}

function ProfilePage({ user, authLoading, preferences, onPreferencesChange }) {
  const [params] = useSearchParams();
  const [profile, setProfile] = useState(null);
  const [trips, setTrips] = useState([]);
  const [visited, setVisited] = useState([]);
  const [dataLoading, setDataLoading] = useState(Boolean(user));
  const [dataError, setDataError] = useState("");
  const [trip, setTrip] = useState("");
  const [place, setPlace] = useState("");
  const [loggedOut, setLoggedOut] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordNotice, setPasswordNotice] = useState("");
  const [settingsNotice, setSettingsNotice] = useState("");
  const welcome = params.get("aviso");

  useEffect(() => {
    let active = true;

    async function loadProfileData() {
      if (!user) {
        setProfile(null);
        setTrips([]);
        setVisited([]);
        setDataLoading(false);
        setDataError("");
        return;
      }

      setDataLoading(true);
      setDataError("");
      setProfile(null);
      setTrips([]);
      setVisited([]);
      const [profileResult, tripsResult, placesResult, preferencesResult] = await Promise.all([
        supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
        supabase.from("trips").select("id, destination").order("created_at", { ascending: true }),
        supabase.from("user_places").select("id, name").eq("place_status", "visited").order("created_at", { ascending: true }),
        supabase.from("user_preferences").select("preferences").eq("user_id", user.id).maybeSingle(),
      ]);

      if (!active) return;
      const failedResult = [profileResult, tripsResult, placesResult, preferencesResult].find((result) => result.error);
      if (failedResult) {
        setDataError(`Não foi possível carregar os dados do Supabase: ${failedResult.error.message}`);
      } else {
        setProfile(profileResult.data || { full_name: user.user_metadata?.full_name || "" });
        setTrips(tripsResult.data || []);
        setVisited(placesResult.data || []);
        const profilePreferences = loadProfilePreferences(preferencesResult.data?.preferences);
        onPreferencesChange((current) => ({
          ...profilePreferences,
          aparencia: {
            ...profilePreferences.aparencia,
            tema: current.aparencia.tema,
          },
        }));
      }
      setDataLoading(false);
    }

    loadProfileData();
    return () => {
      active = false;
    };
  }, [user, onPreferencesChange]);

  async function changePassword(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const currentPassword = String(values.get("senha-atual") || "");
    const newPassword = String(values.get("senha-nova") || "");
    const confirmation = String(values.get("senha-confirmacao") || "");
    setPasswordError("");
    setPasswordNotice("");

    if (newPassword !== confirmation) {
      setPasswordError("A confirmação não corresponde à nova senha.");
      return;
    }

    const { error: signinError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: currentPassword,
    });
    if (signinError) {
      setPasswordError(`A senha atual não confere: ${signinError.message}`);
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
    if (updateError) {
      setPasswordError(`Não foi possível alterar a senha: ${updateError.message}`);
      return;
    }
    setPasswordNotice("Senha alterada com sucesso.");
    form.reset();
  }

  async function savePreferences(event) {
    event.preventDefault();
    setSettingsNotice("");
    const { error } = await supabase
      .from("user_preferences")
      .upsert({ user_id: user.id, preferences }, { onConflict: "user_id" });
    if (error) {
      setSettingsNotice(`Não foi possível salvar as preferências: ${error.message}`);
    } else {
      setSettingsNotice("Preferências salvas no Supabase.");
    }
  }

  async function logout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      setDataError(`Não foi possível sair da conta: ${error.message}`);
      return;
    }
    setLoggedOut(true);
  }

  function updatePreference(field, value) {
    setSettingsNotice("");
    onPreferencesChange((current) => ({ ...current, [field]: value }));
  }

  function updatePreferenceGroup(group, field, value) {
    setSettingsNotice("");
    onPreferencesChange((current) => ({
      ...current,
      [group]: { ...current[group], [field]: value },
    }));
  }

  function applyAppearance(field, value) {
    setSettingsNotice("Aparência aplicada imediatamente.");
    updatePreferenceGroup("aparencia", field, value);
  }

  async function addTrip(event) {
    event.preventDefault();
    const destination = trip.trim();
    if (!destination || !user) return;
    setDataError("");
    const { data, error } = await supabase
      .from("trips")
      .insert({ user_id: user.id, destination })
      .select("id, destination")
      .single();
    if (error) {
      setDataError(`Não foi possível salvar a viagem: ${error.message}`);
      return;
    }
    setTrips((current) => [...current, data]);
    setTrip("");
  }

  async function addVisitedPlace(event) {
    event.preventDefault();
    const name = place.trim();
    if (!name || !user) return;
    setDataError("");
    const { data, error } = await supabase
      .from("user_places")
      .insert({ user_id: user.id, name, place_status: "visited" })
      .select("id, name")
      .single();
    if (error) {
      setDataError(`Não foi possível salvar o lugar: ${error.message}`);
      return;
    }
    setVisited((current) => [...current, data]);
    setPlace("");
  }

  async function removeItem(table, id, updateItems) {
    setDataError("");
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) {
      setDataError(`Não foi possível remover o item: ${error.message}`);
      return;
    }
    updateItems((current) => current.filter((item) => item.id !== id));
  }

  const countries = [...new Set(trips.map((item) => item.destination.split(",")[1]?.trim()).filter(Boolean))];
  const notice = welcome === "entrou" ? "Você entrou na sua conta." : welcome === "conta-criada" ? "Sua conta foi criada com sucesso." : welcome === "senha-alterada" ? "Sua senha foi redefinida com sucesso." : "";
  const currencySymbol = preferences.moeda === "USD" ? "US$" : preferences.moeda === "EUR" ? "€" : "R$";

  return (
    <main id="conteudo">
      <section aria-labelledby="titulo-perfil">
        <BackLink />
        {notice && <p className="aviso aviso-ok" role="status"><i className="fa-solid fa-circle-check" aria-hidden="true" /> {notice}</p>}
        {authLoading && <p role="status">Verificando sua sessão...</p>}
        {!authLoading && !user && (
          <p className="aviso" role="status">
            <i className="fa-solid fa-circle-info" aria-hidden="true" />
            <span>Você ainda não entrou. <AppLink to="/login">Entrar</AppLink> ou <AppLink to="/cadastro">criar conta</AppLink>.</span>
          </p>
        )}
        {dataLoading && <p role="status">Carregando seus dados do Supabase...</p>}
        {dataError && <p className="aviso" role="alert">{dataError}</p>}
        <div className="perfil-topo">
          <span className="avatar" aria-hidden="true">{profile?.full_name?.charAt(0).toUpperCase() || "?"}</span>
          <h1 id="titulo-perfil">{profile?.full_name || "Visitante"}</h1>
          <p>Viajante</p>
        </div>
        <dl className="estatisticas">
          <div><dt>viagens</dt><dd>{trips.length}</dd></div>
          <div><dt>lugares</dt><dd>{visited.length}</dd></div>
          <div><dt>países</dt><dd>{countries.length}</dd></div>
        </dl>
      </section>
      <section className="menu-perfil" aria-label="Minhas informações">
        <details open>
          <summary><span><i className="fa-solid fa-plane icone-primaria" aria-hidden="true" />Minhas viagens</span></summary>
          <form className="formulario campo-acrescentar" onSubmit={addTrip}>
            <label htmlFor="nova-viagem">Acrescentar viagem</label>
            <div className="campo-busca"><input id="nova-viagem" type="text" placeholder="Cidade, País — ex.: Roma, Itália" autoComplete="off" value={trip} onChange={(event) => setTrip(event.target.value)} disabled={!user || dataLoading} /><button type="submit" disabled={!user || dataLoading}>Acrescentar</button></div>
          </form>
          <ul className="lista-simples">
            {trips.length === 0 && !dataLoading && <li>Nenhuma viagem anotada ainda.</li>}
            {trips.map((item) => <li key={item.id}><span>{item.destination}</span><button type="button" className="agenda-tirar" onClick={() => removeItem("trips", item.id, setTrips)}>Tirar</button></li>)}
          </ul>
        </details>
        <details open>
          <summary><span><i className="fa-solid fa-location-dot icone-verde" aria-hidden="true" />Lugares que já visitei</span></summary>
          <form className="formulario campo-acrescentar" onSubmit={addVisitedPlace}>
            <label htmlFor="novo-lugar">Acrescentar lugar</label>
            <div className="campo-busca"><input id="novo-lugar" type="text" placeholder="Ex.: Coliseu" autoComplete="off" value={place} onChange={(event) => setPlace(event.target.value)} disabled={!user || dataLoading} /><button type="submit" disabled={!user || dataLoading}>Acrescentar</button></div>
          </form>
          <ul className="chips">
            {visited.length === 0 && !dataLoading && <li>Nenhum lugar anotado ainda.</li>}
            {visited.map((item) => <li key={item.id}>{item.name} <button type="button" aria-label={`Remover ${item.name}`} onClick={() => removeItem("user_places", item.id, setVisited)}>×</button></li>)}
          </ul>
        </details>
        {user && !loggedOut && !dataLoading && (
          <details>
            <summary><span><i className="fa-solid fa-gear icone-laranja" aria-hidden="true" />Configurações</span></summary>
            <p>Suas preferências são salvas no Supabase e sincronizadas com sua conta.</p>
            <form className="formulario configuracoes-form" onSubmit={savePreferences}>
              <fieldset className="configuracoes-grupo">
                <legend>Preferências de viagem</legend>
                <div className="configuracoes-grade">
                  <div className="campo">
                    <label htmlFor="preferencia-moeda">Moeda</label>
                    <select id="preferencia-moeda" value={preferences.moeda} onChange={(event) => updatePreference("moeda", event.target.value)}>
                      <option value="BRL">R$ (BRL)</option>
                      <option value="USD">US$ (USD)</option>
                      <option value="EUR">€ (EUR)</option>
                    </select>
                  </div>
                  <div className="campo">
                    <label htmlFor="preferencia-idioma">Idioma preferido</label>
                    <select id="preferencia-idioma" value={preferences.idioma} onChange={(event) => updatePreference("idioma", event.target.value)}>
                      <option value="pt-BR">Português (Brasil)</option>
                      <option value="es">Espanhol</option>
                      <option value="en">Inglês</option>
                    </select>
                  </div>
                  <div className="campo">
                    <label htmlFor="preferencia-tipo">Tipo de viagem favorito</label>
                    <select id="preferencia-tipo" value={preferences.tipoViagem} onChange={(event) => updatePreference("tipoViagem", event.target.value)}>
                      <option value="praia">Praia</option>
                      <option value="aventura">Aventura</option>
                      <option value="cultura">Cultura</option>
                      <option value="gastronomia">Gastronomia</option>
                    </select>
                  </div>
                  <div className="campo">
                    <label htmlFor="preferencia-orcamento">Orçamento médio por viagem ({currencySymbol})</label>
                    <div className="configuracoes-orcamento">
                      <span aria-hidden="true">{currencySymbol}</span>
                      <input id="preferencia-orcamento" type="number" min="0" step="0.01" value={preferences.orcamentoMedio} onChange={(event) => updatePreference("orcamentoMedio", event.target.value)} />
                    </div>
                  </div>
                  <div className="campo">
                    <label htmlFor="preferencia-origem">Cidade de origem</label>
                    <input id="preferencia-origem" type="text" maxLength="100" placeholder="Ex.: São Paulo" value={preferences.cidadeOrigem} onChange={(event) => updatePreference("cidadeOrigem", event.target.value)} />
                  </div>
                </div>
                <p className="configuracoes-nota">O idioma escolhido fica salvo como preferência; a interface ainda não tem tradução completa.</p>
              </fieldset>

              <fieldset className="configuracoes-grupo">
                <legend>Notificações</legend>
                <label className="configuracoes-opcao">
                  <input type="checkbox" checked={preferences.notificacoes.lembretesAgenda} onChange={(event) => updatePreferenceGroup("notificacoes", "lembretesAgenda", event.target.checked)} />
                  <span>Lembretes da agenda de viagens</span>
                </label>
                <label className="configuracoes-opcao">
                  <input type="checkbox" checked={preferences.notificacoes.ofertasDestinos} onChange={(event) => updatePreferenceGroup("notificacoes", "ofertasDestinos", event.target.checked)} />
                  <span>Ofertas e novidades de destinos</span>
                </label>
                <div className="campo">
                  <label htmlFor="preferencia-canal">Canal preferido</label>
                  <select id="preferencia-canal" value={preferences.notificacoes.canal} onChange={(event) => updatePreferenceGroup("notificacoes", "canal", event.target.value)}>
                    <option value="email">E-mail</option>
                    <option value="navegador">Notificações do navegador</option>
                    <option value="nenhum">Nenhuma</option>
                  </select>
                </div>
                <p className="configuracoes-nota">Estas opções guardam suas preferências. O envio de e-mails e as notificações automáticas ainda não estão disponíveis.</p>
              </fieldset>

              <fieldset className="configuracoes-grupo">
                <legend>Aparência e acessibilidade</legend>
                <div className="campo">
                  <span className="configuracoes-label">Tema</span>
                  <div className="configuracoes-escolhas">
                    {[
                      ["escuro", "Escuro"],
                      ["claro", "Claro"],
                    ].map(([value, label]) => (
                      <label className="configuracoes-opcao" key={value}>
                        <input type="radio" name="preferencia-tema" value={value} checked={preferences.aparencia.tema === value} onChange={() => applyAppearance("tema", value)} />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="campo">
                  <label htmlFor="preferencia-fonte">Tamanho da letra</label>
                  <select id="preferencia-fonte" value={preferences.aparencia.tamanhoFonte} onChange={(event) => applyAppearance("tamanhoFonte", event.target.value)}>
                    <option value="small">Pequeno</option>
                    <option value="normal">Normal</option>
                    <option value="large">Grande</option>
                  </select>
                </div>
                <label className="configuracoes-opcao">
                  <input type="checkbox" checked={preferences.aparencia.altoContraste} onChange={(event) => applyAppearance("altoContraste", event.target.checked)} />
                  <span>Alto contraste</span>
                </label>
                <label className="configuracoes-opcao">
                  <input type="checkbox" checked={preferences.aparencia.reduzirAnimacoes} onChange={(event) => applyAppearance("reduzirAnimacoes", event.target.checked)} />
                  <span>Reduzir animações</span>
                </label>
              </fieldset>

              <fieldset className="configuracoes-grupo">
                <legend>Privacidade e segurança</legend>
                <div className="campo">
                  <label htmlFor="preferencia-perfil">Visibilidade do perfil</label>
                  <select id="preferencia-perfil" value={preferences.privacidade.perfil} onChange={(event) => updatePreferenceGroup("privacidade", "perfil", event.target.value)}>
                    <option value="privado">Privado</option>
                    <option value="publico">Público</option>
                  </select>
                </div>
                <div className="configuracoes-grade">
                  <div className="campo">
                    <label htmlFor="preferencia-viagens">Quem pode ver suas viagens</label>
                    <select id="preferencia-viagens" value={preferences.privacidade.viagens} onChange={(event) => updatePreferenceGroup("privacidade", "viagens", event.target.value)}>
                      <option value="somente-eu">Somente eu</option>
                      <option value="amigos">Amigos</option>
                      <option value="publico">Público</option>
                    </select>
                  </div>
                  <div className="campo">
                    <label htmlFor="preferencia-favoritos">Quem pode ver seus favoritos</label>
                    <select id="preferencia-favoritos" value={preferences.privacidade.favoritos} onChange={(event) => updatePreferenceGroup("privacidade", "favoritos", event.target.value)}>
                      <option value="somente-eu">Somente eu</option>
                      <option value="amigos">Amigos</option>
                      <option value="publico">Público</option>
                    </select>
                  </div>
                </div>
              </fieldset>

              {settingsNotice && <p className={`aviso${settingsNotice.startsWith("Não foi") ? "" : " aviso-ok"}`} role={settingsNotice.startsWith("Não foi") ? "alert" : "status"}>{settingsNotice}</p>}
              <button type="submit">Salvar configurações</button>
            </form>

            <section className="configuracoes-senha" aria-labelledby="titulo-senha">
              <h3 id="titulo-senha">Senha</h3>
              <p>Não reutilize uma senha de outros serviços.</p>
            <form className="formulario campo-acrescentar" onSubmit={changePassword}>
              <div className="campo">
                <label htmlFor="senha-atual">Senha atual</label>
                <input id="senha-atual" name="senha-atual" type="password" autoComplete="current-password" required />
              </div>
              <div className="campo">
                <label htmlFor="senha-nova">Nova senha</label>
                <input id="senha-nova" name="senha-nova" type="password" autoComplete="new-password" minLength={8} required />
              </div>
              <div className="campo">
                <label htmlFor="senha-confirmacao">Confirmar nova senha</label>
                <input id="senha-confirmacao" name="senha-confirmacao" type="password" autoComplete="new-password" minLength={8} required />
              </div>
              {passwordError && <p className="aviso" role="alert">{passwordError}</p>}
              {passwordNotice && <p className="aviso aviso-ok" role="status">{passwordNotice}</p>}
              <button type="submit">Alterar senha</button>
            </form>
            </section>
          </details>
        )}
      </section>
      {user && !loggedOut && (
        <button className="btn btn-perigo" type="button" onClick={logout}><i className="fa-solid fa-right-from-bracket" aria-hidden="true" /> Sair da conta</button>
      )}
      {loggedOut && <AppLink className="btn" to="/login">Entrar novamente</AppLink>}
    </main>
  );
}

function HowItWorksPage() {
  return (
    <main id="conteudo">
      <section aria-labelledby="titulo-como">
        <BackLink />
        <h1 id="titulo-como">Como funciona</h1>
        <ol className="passos">
          <li><span className="numero" aria-hidden="true">1</span><div><h2>Busque</h2><p>Encontre cidades e pontos turísticos.</p></div></li>
          <li><span className="numero" aria-hidden="true">2</span><div><h2>Planeje</h2><p>Monte a agenda de cada dia.</p></div></li>
          <li><span className="numero" aria-hidden="true">3</span><div><h2>Explore</h2><p>Siga o roteiro e veja tudo no mapa.</p></div></li>
        </ol>
      </section>
      <section aria-labelledby="titulo-ir">
        <h2 id="titulo-ir">Por onde começar</h2>
        <div className="lista-cartoes">
          {[
            ["fa-landmark", "icone-primaria", "Destinos", "Escolha uma cidade e veja seus lugares.", "/destinos"],
            ["fa-map-location-dot", "icone-primaria", "Mapa", "Veja onde cada lugar fica.", "/mapa"],
            ["fa-calendar-check", "icone-verde", "Agenda", "Veja o roteiro dia a dia.", "/agenda"],
            ["fa-user-gear", "icone-laranja", "Perfil", "Acompanhe suas viagens.", "/perfil"],
          ].map(([icon, color, title, description, href]) => (
            <article className="card-recurso" key={title}>
              <span className={`icone ${color}`}><i className={`fa-solid ${icon}`} aria-hidden="true" /></span>
              <div><h3><AppLink to={href}>{title}</AppLink></h3><p>{description}</p></div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

function HelpPage() {
  const questions = [
    ["O GoTrip é gratuito?", "Sim, você pode criar sua conta e planejar viagens sem custo."],
    ["Posso ver lugares fechados no mapa?", "Sim. No mapa de cada cidade, os lugares fechados aparecem com marcador vermelho."],
    ["Como vejo o roteiro de uma viagem?", "Abra a Agenda e escolha o dia. Você pode adicionar ou remover atividades."],
    ["Quais dados preciso para criar a conta?", "Nome completo, e-mail e senha."],
    ["Como altero minha senha?", "No Perfil, abra Configurações e informe sua senha atual e a nova."],
    ["Como recupero minha senha?", "No login, selecione “Esqueci minha senha” e siga o link enviado ao seu e-mail."],
    ["Como guardo minhas preferências?", "No Perfil, abra Configurações, escolha suas opções e clique em Salvar configurações. Elas ficam salvas na sua conta Supabase."],
    ["As configurações de privacidade publicam meu perfil?", "Não. O perfil, as viagens e os lugares salvos são privados e protegidos por políticas RLS; cada usuário acessa apenas os próprios dados."],
  ];
  return (
    <main id="conteudo">
      <section id="faq" aria-labelledby="titulo-faq">
        <BackLink />
        <h1 id="titulo-faq">Ajuda</h1>
        {questions.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
      </section>
    </main>
  );
}

function TermsPage() {
  return (
    <main id="conteudo">
      <section aria-labelledby="titulo-termos">
        <BackLink to="/perfil">Voltar ao perfil</BackLink>
        <h1 id="titulo-termos">Termos de uso</h1>
        <p>O GoTrip é uma ferramenta para explorar destinos e organizar viagens pessoais. Ao usar o aplicativo, você concorda em usá-lo de forma legal e responsável.</p>
        <h2>Informações de viagem</h2>
        <p>Descrições, horários e outras informações podem mudar. Confirme dados importantes diretamente com os locais e prestadores oficiais antes de viajar.</p>
        <h2>Conta e dados</h2>
        <p>A conta é gerenciada pelo Supabase Auth. A agenda, o perfil e as preferências são salvos no Supabase e protegidos por políticas RLS. Notificações automáticas e compartilhamento de perfil ainda não estão disponíveis.</p>
        <h2>Serviços externos</h2>
        <p>Mapas e algumas imagens podem ser carregados de serviços externos, sujeitos aos termos e políticas dos respectivos provedores.</p>
      </section>
    </main>
  );
}

function PrivacyPage() {
  return (
    <main id="conteudo">
      <section aria-labelledby="titulo-privacidade">
        <BackLink to="/perfil">Voltar ao perfil</BackLink>
        <h1 id="titulo-privacidade">Política de privacidade</h1>
        <p>O Supabase Auth gerencia os dados de autenticação. O perfil, as viagens, os lugares visitados, a agenda e as preferências são salvos no banco de dados do Supabase, com políticas RLS para restringir o acesso aos dados de cada usuário.</p>
        <ul className="lista-simples">
          <li>Autenticação: e-mail e senha gerenciados pelo Supabase Auth.</li>
          <li>Perfil: nome, viagens, lugares visitados e preferências.</li>
          <li>Agenda: atividades, datas e horários planejados.</li>
          <li>Aparência: tema e opções de acessibilidade da conta.</li>
        </ul>
        <p>Os dados pessoais são sincronizados ao entrar na mesma conta e não são compartilhados com outros usuários. O Supabase usa tokens de sessão no navegador para manter o acesso autenticado.</p>
        <p>Ao abrir o mapa ou carregar imagens externas, o navegador faz solicitações aos respectivos provedores, que podem receber dados técnicos da conexão. Consulte as políticas desses serviços para saber como tratam esses dados.</p>
        <p>O GoTrip não envia e-mails de marketing nem notificações automáticas nesta versão.</p>
      </section>
    </main>
  );
}

function AboutPage() {
  return (
    <main id="conteudo">
      <section aria-labelledby="titulo-sobre">
        <BackLink />
        <h1 id="titulo-sobre">Sobre a equipe</h1>
        <figure className="foto-equipe">
          <img src="/isaesalo.jpg" alt="Isabella e Salomé" width="350" height="350" loading="lazy" />
          <figcaption>Isabella Villa e Salomé Ramírez, criadoras do GoTrip</figcaption>
        </figure>
        <div className="equipe">
          <article className="membro" aria-labelledby="isabella">
            <h2 id="isabella">Isabella Villa</h2><p>Habilidade: desenhar.</p>
            <a className="btn btn-secundario" href="https://www.instagram.com/isavtos_/" target="_blank" rel="noopener noreferrer"><i className="fa-brands fa-instagram" aria-hidden="true" /> Instagram de Isabella (@isavtos_)</a>
          </article>
          <article className="membro" aria-labelledby="salome">
            <h2 id="salome">Salomé Ramírez</h2><p>Habilidade: fazer sobremesas.</p>
            <a className="btn btn-secundario" href="https://www.instagram.com/00_8sr/" target="_blank" rel="noopener noreferrer"><i className="fa-brands fa-instagram" aria-hidden="true" /> Instagram de Salomé (@00_8sr)</a>
          </article>
        </div>
      </section>
      <div className="acoes">
        <AppLink className="btn" to="/destinos">Ver destinos</AppLink>
        <AppLink className="btn btn-secundario" to="/cadastro">Criar conta</AppLink>
      </div>
    </main>
  );
}

function SupportPage() {
  const topics = [
    ["Home", [
      ["Como pesquisar um destino?", "Na página inicial, digite uma cidade ou país e clique em Buscar."],
      ["Como acessar os recursos?", "Use o menu para abrir Destinos, Agenda, Mapa ou Perfil."],
    ]],
    ["Cadastro e login", [
      ["Como criar uma conta?", "Abra Criar conta, informe nome, e-mail e senha e envie o formulário."],
      ["Como entrar na minha conta?", "Informe o e-mail e a senha usados no cadastro do Supabase Auth."],
    ]],
    ["Destinos e perfil", [
      ["Como ver informações de um lugar?", "Abra Destinos e escolha um ponto turístico para consultar os detalhes."],
      ["Como acompanhar minhas viagens?", "Entre na sua conta e use a página Perfil para registrar viagens e lugares."],
    ]],
  ];
  return (
    <main id="conteudo" className="suporte">
      <h1>Como usar o GoTrip</h1>
      <p>Escolha uma pergunta e clique para abrir o passo a passo.</p>
      {topics.map(([title, questions]) => (
        <section key={title}><h2>{title}</h2>
          {questions.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
        </section>
      ))}
      <p>Se ainda tiver dúvidas, entre em contato pelo e-mail <a href="mailto:contato@gotrip.com">contato@gotrip.com</a>.</p>
    </main>
  );
}

function NotFoundPage() {
  return <main id="conteudo"><h1>Página não encontrada</h1><p>Não encontramos essa página no GoTrip.</p><AppLink className="btn" to="/">Voltar ao início</AppLink></main>;
}

export default function App() {
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [preferences, setPreferences] = useState(defaultPreferences);
  const theme = preferences.aparencia.tema;

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return undefined;
    }

    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      const nextUser = session?.user || null;
      setUser(nextUser);
      setAuthLoading(false);
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") setPreferences(defaultPreferences());
    });

    async function loadSession() {
      const { data, error } = await supabase.auth.getSession();
      if (!active) return;
      if (error) setAuthError(`Não foi possível verificar a sessão: ${error.message}`);
      setUser(data.session?.user || null);
      setAuthLoading(false);
    }

    loadSession().catch((error) => {
      if (!active) return;
      setAuthError(`Não foi possível conectar à autenticação: ${error.message}`);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const currentPath = ["/index", "/index.html", "/home.html"].includes(location.pathname) ? "/" : location.pathname;

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem(themeStorageKey, theme);
    document.documentElement.setAttribute("data-tamanho-fonte", preferences.aparencia.tamanhoFonte);
    document.documentElement.setAttribute("data-alto-contraste", String(preferences.aparencia.altoContraste));
    document.documentElement.setAttribute("data-reduzir-animacoes", String(preferences.aparencia.reduzirAnimacoes));
  }, [theme, preferences.aparencia]);

  useEffect(() => {
    const path = location.pathname;
    const title = pageTitles[path] || pageTitles[path.replace(/\.html$/, "")] || (["/index.html", "/home.html"].includes(path) ? "Início" : "Viagens");
    document.title = `GoTrip | ${title}`;
    window.scrollTo(0, 0);
  }, [location.pathname]);

  if (!isSupabaseConfigured) {
    return (
      <main id="conteudo">
        <section>
          <h1>Configure o Supabase</h1>
          <p>Crie um arquivo <code>.env.local</code> com <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>, usando os valores do painel do projeto, e reinicie o servidor.</p>
        </section>
      </main>
    );
  }

  return (
    <>
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <Header
        theme={theme}
        currentPath={currentPath}
        onToggleTheme={() => setPreferences((current) => ({
          ...current,
          aparencia: { ...current.aparencia, tema: current.aparencia.tema === "claro" ? "escuro" : "claro" },
        }))}
      />
      {authError && <p className="aviso" role="alert">{authError}</p>}
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/index.html" element={<HomePage />} />
        <Route path="/home.html" element={<HomePage />} />
        <Route path="/destinos" element={<DestinationsPage />} />
        <Route path="/destinos.html" element={<DestinationsPage />} />
        <Route path="/cidade" element={<CityPage />} />
        <Route path="/cidade.html" element={<CityPage />} />
        <Route path="/atracao" element={<AttractionPage />} />
        <Route path="/atracao.html" element={<AttractionPage />} />
        <Route path="/detalhes" element={<AttractionPage />} />
        <Route path="/detalhes.html" element={<AttractionPage />} />
        <Route path="/mapa" element={<MapPage />} />
        <Route path="/mapa.html" element={<MapPage />} />
        <Route path="/agenda" element={<AgendaPage user={user} authLoading={authLoading} />} />
        <Route path="/agenda.html" element={<AgendaPage user={user} authLoading={authLoading} />} />
        <Route path="/perfil" element={<ProfilePage user={user} authLoading={authLoading} preferences={preferences} onPreferencesChange={setPreferences} />} />
        <Route path="/perfil.html" element={<ProfilePage user={user} authLoading={authLoading} preferences={preferences} onPreferencesChange={setPreferences} />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/login.html" element={<LoginPage />} />
        <Route path="/cadastro" element={<SignupPage />} />
        <Route path="/cadastro.html" element={<SignupPage />} />
        <Route path="/recuperar-senha" element={<ForgotPasswordPage />} />
        <Route path="/recuperar-senha.html" element={<ForgotPasswordPage />} />
        <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
        <Route path="/redefinir-senha.html" element={<ResetPasswordPage />} />
        <Route path="/sobre-a-equipe" element={<AboutPage />} />
        <Route path="/sobre_a_equipe" element={<AboutPage />} />
        <Route path="/sobre_a_equipe.html" element={<AboutPage />} />
        <Route path="/como-funciona" element={<HowItWorksPage />} />
        <Route path="/comofunciona" element={<HowItWorksPage />} />
        <Route path="/comofunciona.html" element={<HowItWorksPage />} />
        <Route path="/ajuda" element={<HelpPage />} />
        <Route path="/ajuda.html" element={<HelpPage />} />
        <Route path="/termos" element={<TermsPage />} />
        <Route path="/privacidade" element={<PrivacyPage />} />
        <Route path="/suporte" element={<SupportPage />} />
        <Route path="/suporte.html" element={<SupportPage />} />
        <Route path="/roma" element={<Navigate to="/cidade?cidade=roma" replace />} />
        <Route path="/paris" element={<Navigate to="/cidade?cidade=paris" replace />} />
        <Route path="/toquio" element={<Navigate to="/cidade?cidade=toquio" replace />} />
        <Route path="/transtevere" element={<Navigate to="/atracao?lugar=transtevere" replace />} />
        <Route path="/transtevere.html" element={<Navigate to="/atracao?lugar=transtevere" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Footer />
    </>
  );
}
