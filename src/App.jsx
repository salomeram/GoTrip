import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { cities, cityForPoint, normalize, points, suggestPlaces } from "./data.js";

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

function routeFor(href = "/") {
  if (href === "home.html" || href === "index.html" || href === "/index.html") return "/";
  const [rawPath, ...rest] = href.split(/(?=[?#])/);
  let path = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  path = path.replace(/\.html$/, "");
  if (path === "/comofunciona") path = "/como-funciona";
  if (path === "/sobre") path = "/sobre-a-equipe";
  return path + rest.join("");
}

function AppLink({ to = "/", children, ...props }) {
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(to) || to.startsWith("#")) {
    return <a href={to} {...props}>{children}</a>;
  }
  return <Link to={routeFor(to)} {...props}>{children}</Link>;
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
        <img
          src={theme === "claro" ? "/logo-gotrip-texto-claro.svg" : "/logo-gotrip-texto.svg"}
          alt="GoTrip"
          width="108"
          height="40"
        />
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
  const [cityFilter, setCityFilter] = useState("");
  const term = normalize(search);
  const filteredCities = useMemo(() => cities.filter((city) => {
    const text = normalize(`${city.titulo} ${city.regiao} ${city.places.map((place) => place.nome).join(" ")}`);
    return !term || text.includes(term);
  }), [term]);
  const filteredPlaces = useMemo(() => points.filter((place) => {
    const matchesText = normalize(`${place.nome} ${place.cidade} ${place.pais}`).includes(term);
    return matchesText && (!cityFilter || place.cidade === cityFilter);
  }), [term, cityFilter]);

  return (
    <main id="conteudo">
      <section aria-labelledby="titulo-destinos">
        <BackLink />
        <h1 id="titulo-destinos">Destinos</h1>
        <form onSubmit={(event) => event.preventDefault()} role="search">
          <label htmlFor="busca-destinos">Buscar destino</label>
          <div className="campo-busca">
            <input id="busca-destinos" type="search" placeholder="Cidade, país ou atração" autoComplete="off" value={search} onChange={(event) => setSearch(event.target.value)} />
            <button type="submit"><i className="fa-solid fa-magnifying-glass" aria-hidden="true" /> Buscar</button>
          </div>
        </form>
        <p role="status" aria-live="polite">
          {term && (filteredCities.length ? `${filteredCities.length} ${filteredCities.length === 1 ? "cidade encontrada." : "cidades encontradas."}` : `Nenhuma cidade encontrada para "${search}".`)}
        </p>
        <div className="lista-cartoes">{filteredCities.map((city) => <CityCard key={city.chave} city={city} />)}</div>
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
          {filteredPlaces.length ? `${filteredPlaces.length} ${filteredPlaces.length === 1 ? "ponto turístico encontrado." : "pontos turísticos encontrados."}` : "Nenhum ponto turístico encontrado. Tente outra busca ou escolha outra cidade."}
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
              <span className={`icone ${["icone-primaria", "icone-verde", "icone-laranja"][index % 3]}`}>
                <i className={place.iconeFa || "fa-solid fa-landmark"} aria-hidden="true" />
              </span>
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

function MapPage() {
  const [params] = useSearchParams();
  const city = cities.find((item) => item.chave === params.get("cidade"));
  const selectedPlaceId = params.get("lugar");
  const mapElement = useRef(null);
  const [mapError, setMapError] = useState("");
  const places = city
    ? city.places.filter((place) => typeof place.lat === "number" && typeof place.lng === "number")
      .filter((place) => !selectedPlaceId || place.id === selectedPlaceId)
    : [];

  useEffect(() => {
    if (!city || !mapElement.current) return undefined;
    if (!window.L) {
      setMapError("Não foi possível carregar o mapa. Verifique sua conexão com a internet e atualize a página.");
      return undefined;
    }

    setMapError("");
    const leaflet = window.L;
    const map = leaflet.map(mapElement.current, { zoomControl: true, scrollWheelZoom: false });
    leaflet.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    map.on("tileerror", () => setMapError("Algumas partes do mapa não carregaram. Verifique sua conexão com a internet."));

    const coordinates = [];
    places.forEach((place) => {
      const marker = leaflet.circleMarker([place.lat, place.lng], {
        radius: 9,
        color: "#ffffff",
        weight: 2,
        fillColor: place.estado === "vermelho" ? "#b91c1c" : place.estado === "verde" ? "#15803d" : "#2563eb",
        fillOpacity: 1,
      }).addTo(map);
      const popup = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = place.nome;
      const type = document.createElement("div");
      type.textContent = place.tipo || "";
      const link = document.createElement("a");
      link.href = routeFor(place.pagina);
      link.textContent = "Ver detalhes";
      popup.append(name, type, link);
      marker.bindPopup(popup);
      coordinates.push([place.lat, place.lng]);
    });

    if (coordinates.length > 1) map.fitBounds(coordinates, { padding: [35, 35], maxZoom: 15 });
    else if (coordinates.length === 1) map.setView(coordinates[0], 15);
    else if (city.centro) map.setView(city.centro, 13);
    else map.setView([0, 0], 2);

    const timer = window.setTimeout(() => map.invalidateSize(), 300);
    return () => {
      window.clearTimeout(timer);
      map.remove();
    };
  }, [city, selectedPlaceId]);

  return (
    <main id="conteudo">
      {!city ? (
        <section id="vista-escolha">
          <BackLink />
          <h1>Mapa</h1>
          <p>Escolha uma cidade para visualizar os pontos turísticos.</p>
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

function loadAgenda() {
  try {
    const saved = JSON.parse(localStorage.getItem("gotrip-agenda") || "{}");
    return { events: saved && typeof saved === "object" ? saved : {}, error: "" };
  } catch {
    return { events: {}, error: "Não foi possível ler os dados salvos. A agenda está vazia." };
  }
}

function AgendaPage() {
  const [initialAgenda] = useState(loadAgenda);
  const [events, setEvents] = useState(initialAgenda.events);
  const [storageError, setStorageError] = useState(initialAgenda.error);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(() => isoDate(new Date()));
  const [activity, setActivity] = useState("");
  const [time, setTime] = useState("09:00");
  const [destination, setDestination] = useState("");

  const suggestions = useMemo(() => {
    return suggestPlaces(destination);
  }, [destination]);
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const monthName = month.toLocaleDateString("pt-BR", { month: "long" });
  const selectedEvents = Array.isArray(events[selectedDate]) ? events[selectedDate] : [];
  const selectedDay = new Date(`${selectedDate}T12:00:00`);
  const selectedLabel = selectedDay.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  function saveEvents(next) {
    try {
      localStorage.setItem("gotrip-agenda", JSON.stringify(next));
      setEvents(next);
      setStorageError("");
      return true;
    } catch {
      setStorageError("Não foi possível salvar. Verifique o espaço disponível no navegador e tente novamente.");
      return false;
    }
  }

  function changeMonth(offset) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  }

  function addActivity(event) {
    event.preventDefault();
    const title = activity.trim();
    if (!title) return;
    const next = { ...events, [selectedDate]: [...selectedEvents, { titulo: title, hora: time, lugar: destination.trim() }] };
    if (saveEvents(next)) {
      setActivity("");
      setTime("09:00");
      setDestination("");
    }
  }

  function removeActivity(index) {
    const updated = selectedEvents.filter((_, itemIndex) => itemIndex !== index);
    const next = { ...events };
    if (updated.length) next[selectedDate] = updated;
    else delete next[selectedDate];
    saveEvents(next);
  }

  return (
    <main id="conteudo">
      <section aria-labelledby="titulo-agenda">
        <BackLink />
        <h1 id="titulo-agenda">Agenda</h1>
        <p>Toque em um dia do calendário para ver ou anotar uma atividade.</p>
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
        {storageError && <p className="aviso" role="alert">{storageError}</p>}
        <section className="dia-selecionado" aria-live="polite">
          <h2>{selectedLabel}</h2>
          <form className="formulario agenda-form" onSubmit={addActivity}>
            <div className="campo">
              <label htmlFor="ev-titulo">Atividade</label>
              <input id="ev-titulo" type="text" placeholder="Ex.: Visitar o Coliseu" value={activity} onChange={(event) => setActivity(event.target.value)} required />
            </div>
            <div className="agenda-form-linha">
              <div className="campo">
                <label htmlFor="ev-hora">Hora</label>
                <input id="ev-hora" type="time" value={time} onChange={(event) => setTime(event.target.value)} />
              </div>
              <div className="campo">
                <label htmlFor="ev-lugar">Cidade ou país</label>
                <input id="ev-lugar" type="text" placeholder="Ex.: Roma, Itália" value={destination} onChange={(event) => setDestination(event.target.value)} />
              </div>
            </div>
            {suggestions.length > 0 && (
              <div className="sugestoes-turisticas">
                <p className="sugestoes-titulo">Pontos turísticos sugeridos</p>
                <div className="sugestoes-lista">
                  {suggestions.map((suggestion) => (
                    <button className="sugestao-turistica" type="button" key={suggestion} onClick={() => {
                      const [name, city] = suggestion.split(" — ");
                      setActivity(`Visitar ${name}`);
                      if (city) setDestination(city);
                    }}>{suggestion}</button>
                  ))}
                </div>
              </div>
            )}
            <button type="submit">Adicionar ao calendário</button>
          </form>
          <ul className="agenda-lista">
            {selectedEvents.length === 0 && <li className="agenda-vazio">Nenhuma atividade neste dia ainda.</li>}
            {selectedEvents.map((event, index) => (
              <li key={`${event.titulo}-${index}`}>
                <div><p className="destino-agenda">{event.titulo || "Atividade"}</p><p className="horario">{event.hora || "Sem horário"}{event.lugar && ` • ${event.lugar}`}</p></div>
                <button type="button" className="agenda-tirar" onClick={() => removeActivity(index)}>Tirar</button>
              </li>
            ))}
          </ul>
        </section>
      </section>
    </main>
  );
}

const PASSWORD_HASH_ITERATIONS = 120000;

function bytesToHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex) {
  if (!/^(?:[0-9a-f]{2})+$/i.test(hex)) throw new Error("Os dados da senha salvos neste navegador são inválidos.");
  return new Uint8Array(hex.match(/.{2}/g).map((byte) => parseInt(byte, 16)));
}

async function derivePasswordHash(password, salt) {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle) throw new Error("Este navegador não oferece suporte ao armazenamento seguro de senhas.");
  const key = await cryptoApi.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const hash = await cryptoApi.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: PASSWORD_HASH_ITERATIONS, hash: "SHA-256" },
    key,
    256,
  );
  return bytesToHex(new Uint8Array(hash));
}

async function createPasswordCredentials(password) {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.getRandomValues) throw new Error("Este navegador não oferece suporte ao armazenamento seguro de senhas.");
  const salt = cryptoApi.getRandomValues(new Uint8Array(16));
  return {
    senhaSalt: bytesToHex(salt),
    senhaHash: await derivePasswordHash(password, salt),
  };
}

async function verifyPassword(password, account) {
  const salt = hexToBytes(account.senhaSalt);
  const expectedHash = account.senhaHash;
  const actualHash = await derivePasswordHash(password, salt);
  let difference = expectedHash.length ^ actualHash.length;
  for (let index = 0; index < Math.max(expectedHash.length, actualHash.length); index += 1) {
    difference |= (expectedHash.charCodeAt(index) || 0) ^ (actualHash.charCodeAt(index) || 0);
  }
  return difference === 0;
}

function loadProfile() {
  try {
    const email = localStorage.getItem("gotrip-sessao");
    if (!email) return { account: null, error: "" };
    const accounts = JSON.parse(localStorage.getItem("gotrip-contas") || "{}");
    return { account: accounts[email] || null, error: "" };
  } catch {
    return { account: null, error: "Não foi possível carregar os dados do perfil salvos neste navegador." };
  }
}

function saveProfile(profile) {
  const email = localStorage.getItem("gotrip-sessao");
  if (!email) return false;
  const accounts = JSON.parse(localStorage.getItem("gotrip-contas") || "{}");
  accounts[email] = profile;
  localStorage.setItem("gotrip-contas", JSON.stringify(accounts));
  return true;
}

function objectOrEmpty(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function optionOrFallback(value, options, fallback) {
  return options.includes(value) ? value : fallback;
}

function loadAccessibilityPreferences() {
  const defaults = { fontSize: "normal", highContrast: false, reduceMotion: false };
  try {
    const saved = objectOrEmpty(JSON.parse(localStorage.getItem("gotrip-acessibilidade") || "{}"));
    return {
      fontSize: optionOrFallback(saved.fontSize, ["small", "normal", "large"], defaults.fontSize),
      highContrast: Boolean(saved.highContrast),
      reduceMotion: Boolean(saved.reduceMotion),
    };
  } catch {
    return defaults;
  }
}

function loadProfilePreferences(profile, theme, accessibility) {
  const saved = objectOrEmpty(profile?.preferencias);
  const notifications = objectOrEmpty(saved.notificacoes);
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
      tema: theme,
      tamanhoFonte: optionOrFallback(accessibility.fontSize, ["small", "normal", "large"], "normal"),
      altoContraste: Boolean(accessibility.highContrast),
      reduzirAnimacoes: Boolean(accessibility.reduceMotion),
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

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("nome") || "").trim();
    const email = String(form.get("email") || "").trim().toLowerCase();
    const password = String(form.get("senha") || "");
    try {
      const accounts = JSON.parse(localStorage.getItem("gotrip-contas") || "{}");
      if (accounts[email]) {
        setError("Já existe uma conta com este e-mail. Entre na sua conta.");
        return;
      }
      const credentials = await createPasswordCredentials(password);
      accounts[email] = { nome: name, email, viagens: [], lugares: [], ...credentials };
      localStorage.setItem("gotrip-contas", JSON.stringify(accounts));
      localStorage.setItem("gotrip-sessao", email);
      navigate("/perfil?aviso=conta-criada");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Não foi possível criar a conta. Verifique o navegador e tente novamente.");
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
    try {
      const accounts = JSON.parse(localStorage.getItem("gotrip-contas") || "{}");
      const account = accounts[email];
      if (!account) {
        setError("Não encontramos uma conta com este e-mail neste navegador.");
        return;
      }
      if (account.senhaHash || account.senhaSalt) {
        if (!(await verifyPassword(password, account))) {
          setError("A senha informada está incorreta.");
          return;
        }
      }
      localStorage.setItem("gotrip-sessao", email);
      navigate(account.senhaHash && account.senhaSalt ? "/perfil?aviso=entrou" : "/perfil?aviso=senha-pendente");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Não foi possível acessar as contas salvas. Verifique os dados do navegador e tente novamente.");
    }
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
          <button type="submit">Entrar <i className="fa-solid fa-arrow-right" aria-hidden="true" /></button>
        </form>
        <p>Não tem uma conta?</p>
        <AppLink className="btn btn-secundario" to="/cadastro">Criar conta</AppLink>
      </section>
    </main>
  );
}

function ProfilePage({ theme, onThemeChange, accessibility, onAccessibilityChange }) {
  const [params] = useSearchParams();
  const [initialProfile] = useState(loadProfile);
  const [profile, setProfile] = useState(initialProfile.account);
  const [storageError, setStorageError] = useState(initialProfile.error);
  const [preferences, setPreferences] = useState(() => loadProfilePreferences(initialProfile.account, theme, accessibility));
  const [trip, setTrip] = useState("");
  const [place, setPlace] = useState("");
  const [loggedOut, setLoggedOut] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordNotice, setPasswordNotice] = useState("");
  const [settingsNotice, setSettingsNotice] = useState("");
  const welcome = params.get("aviso");

  useEffect(() => {
    setPreferences((current) => ({
      ...current,
      aparencia: {
        ...current.aparencia,
        tema: theme,
        tamanhoFonte: accessibility.fontSize,
        altoContraste: accessibility.highContrast,
        reduzirAnimacoes: accessibility.reduceMotion,
      },
    }));
  }, [theme, accessibility]);

  function updateProfile(next) {
    try {
      if (!saveProfile(next)) {
        setStorageError("Sua sessão não está ativa. Entre novamente para salvar alterações.");
        return false;
      }
      setProfile(next);
      setStorageError("");
      return true;
    } catch {
      setStorageError("Não foi possível salvar suas alterações. Verifique o espaço disponível no navegador e tente novamente.");
      return false;
    }
  }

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

    try {
      if ((profile.senhaHash || profile.senhaSalt) && !(await verifyPassword(currentPassword, profile))) {
        setPasswordError("A senha atual está incorreta.");
        return;
      }
      const credentials = await createPasswordCredentials(newPassword);
      if (updateProfile({ ...profile, ...credentials })) {
        setPasswordNotice("Senha alterada com sucesso.");
        form.reset();
      }
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : "Não foi possível alterar a senha. Tente novamente.");
    }
  }

  function savePreferences(event) {
    event.preventDefault();
    setSettingsNotice("");
    if (updateProfile({ ...profile, preferencias: preferences })) {
      onThemeChange(preferences.aparencia.tema);
      onAccessibilityChange({
        fontSize: preferences.aparencia.tamanhoFonte,
        highContrast: preferences.aparencia.altoContraste,
        reduceMotion: preferences.aparencia.reduzirAnimacoes,
      });
      setSettingsNotice("Preferências guardadas neste navegador.");
    }
  }

  function logout() {
    try {
      localStorage.removeItem("gotrip-sessao");
      setProfile(null);
      setLoggedOut(true);
    } catch {
      setStorageError("Não foi possível sair da conta. Tente novamente.");
    }
  }

  function updatePreference(field, value) {
    setSettingsNotice("");
    setPreferences((current) => ({ ...current, [field]: value }));
  }

  function updatePreferenceGroup(group, field, value) {
    setSettingsNotice("");
    setPreferences((current) => ({
      ...current,
      [group]: { ...current[group], [field]: value },
    }));
  }

  function addItem(event, value, field, setter) {
    event.preventDefault();
    const text = value.trim();
    if (!text || !profile) return;
    updateProfile({ ...profile, [field]: [...(profile[field] || []), text] });
    setter("");
  }

  function removeItem(field, index) {
    updateProfile({ ...profile, [field]: profile[field].filter((_, itemIndex) => itemIndex !== index) });
  }

  const trips = profile?.viagens || [];
  const visited = profile?.lugares || [];
  const countries = [...new Set(trips.map((value) => value.split(",")[1]?.trim()).filter(Boolean))];
  const notice = welcome === "entrou" ? "Você entrou na sua conta." : welcome === "conta-criada" ? "Sua conta foi criada com sucesso." : "";
  const passwordPending = welcome === "senha-pendente";
  const hasPassword = Boolean(profile?.senhaSalt && profile?.senhaHash);
  const currencySymbol = preferences.moeda === "USD" ? "US$" : preferences.moeda === "EUR" ? "€" : "R$";

  return (
    <main id="conteudo">
      <section aria-labelledby="titulo-perfil">
        <BackLink />
        {notice && <p className="aviso aviso-ok" role="status"><i className="fa-solid fa-circle-check" aria-hidden="true" /> {notice}</p>}
        {passwordPending && <p className="aviso" role="status"><i className="fa-solid fa-circle-info" aria-hidden="true" /> Esta conta ainda não tinha uma senha salva. Você pode criar uma em Configurações.</p>}
        {!profile && (
          <p className="aviso" role="status">
            <i className="fa-solid fa-circle-info" aria-hidden="true" />
            <span>Você ainda não entrou. <AppLink to="/login">Entrar</AppLink> ou <AppLink to="/cadastro">criar conta</AppLink>.</span>
          </p>
        )}
        {storageError && <p className="aviso" role="alert">{storageError}</p>}
        <div className="perfil-topo">
          <span className="avatar" aria-hidden="true">{profile?.nome?.charAt(0).toUpperCase() || "?"}</span>
          <h1 id="titulo-perfil">{profile?.nome || "Visitante"}</h1>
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
          <form className="formulario campo-acrescentar" onSubmit={(event) => addItem(event, trip, "viagens", setTrip)}>
            <label htmlFor="nova-viagem">Acrescentar viagem</label>
            <div className="campo-busca"><input id="nova-viagem" type="text" placeholder="Cidade, País — ex.: Roma, Itália" autoComplete="off" value={trip} onChange={(event) => setTrip(event.target.value)} /><button type="submit">Acrescentar</button></div>
          </form>
          <ul className="lista-simples">
            {trips.length === 0 && <li>Nenhuma viagem anotada ainda.</li>}
            {trips.map((item, index) => <li key={`${item}-${index}`}><span>{item}</span><button type="button" className="agenda-tirar" onClick={() => removeItem("viagens", index)}>Tirar</button></li>)}
          </ul>
        </details>
        <details open>
          <summary><span><i className="fa-solid fa-location-dot icone-verde" aria-hidden="true" />Lugares que já visitei</span></summary>
          <form className="formulario campo-acrescentar" onSubmit={(event) => addItem(event, place, "lugares", setPlace)}>
            <label htmlFor="novo-lugar">Acrescentar lugar</label>
            <div className="campo-busca"><input id="novo-lugar" type="text" placeholder="Ex.: Coliseu" autoComplete="off" value={place} onChange={(event) => setPlace(event.target.value)} /><button type="submit">Acrescentar</button></div>
          </form>
          <ul className="chips">
            {visited.length === 0 && <li>Nenhum lugar anotado ainda.</li>}
            {visited.map((item, index) => <li key={`${item}-${index}`}>{item} <button type="button" aria-label={`Remover ${item}`} onClick={() => removeItem("lugares", index)}>×</button></li>)}
          </ul>
        </details>
        {profile && !loggedOut && (
          <details>
            <summary><span><i className="fa-solid fa-gear icone-laranja" aria-hidden="true" />Configurações</span></summary>
            <p>Esta conta e estas preferências ficam salvas apenas neste navegador.</p>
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
                        <input type="radio" name="preferencia-tema" value={value} checked={preferences.aparencia.tema === value} onChange={() => updatePreferenceGroup("aparencia", "tema", value)} />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="campo">
                  <label htmlFor="preferencia-fonte">Tamanho da letra</label>
                  <select id="preferencia-fonte" value={preferences.aparencia.tamanhoFonte} onChange={(event) => updatePreferenceGroup("aparencia", "tamanhoFonte", event.target.value)}>
                    <option value="small">Pequeno</option>
                    <option value="normal">Normal</option>
                    <option value="large">Grande</option>
                  </select>
                </div>
                <label className="configuracoes-opcao">
                  <input type="checkbox" checked={preferences.aparencia.altoContraste} onChange={(event) => updatePreferenceGroup("aparencia", "altoContraste", event.target.checked)} />
                <span>Alto contraste</span>
                </label>
                <label className="configuracoes-opcao">
                  <input type="checkbox" checked={preferences.aparencia.reduzirAnimacoes} onChange={(event) => updatePreferenceGroup("aparencia", "reduzirAnimacoes", event.target.checked)} />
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
                <p className="configuracoes-nota">A conta existe apenas neste navegador: estas opções não publicam nem compartilham dados. Não é possível encerrar sessões de outros dispositivos nesta versão.</p>
                <button type="button" className="btn btn-secundario" disabled aria-describedby="aviso-sessoes-multiplos-dispositivos">
                  Encerrar sessão em todos os dispositivos
                </button>
                <span id="aviso-sessoes-multiplos-dispositivos" className="configuracoes-nota">Esta conta não tem sessões em servidor para encerrar. Use “Sair da conta” para sair deste navegador.</span>
              </fieldset>

              <button type="submit">Salvar configurações</button>
              {settingsNotice && <p className="aviso aviso-ok" role="status">{settingsNotice}</p>}
            </form>

            <nav className="configuracoes-links" aria-label="Ajuda e informações legais">
              <AppLink to="/ajuda">Ajuda</AppLink>
              <AppLink to="/como-funciona">Como funciona</AppLink>
              <AppLink to="/termos">Termos de uso</AppLink>
              <AppLink to="/privacidade">Política de privacidade</AppLink>
            </nav>

            <section className="configuracoes-senha" aria-labelledby="titulo-senha">
              <h3 id="titulo-senha">Senha</h3>
              <p>Não reutilize uma senha de outros serviços.</p>
            {!hasPassword && <p>Defina uma senha para proteger esta conta neste navegador.</p>}
            <form className="formulario campo-acrescentar" onSubmit={changePassword}>
              {hasPassword && (
                <div className="campo">
                  <label htmlFor="senha-atual">Senha atual</label>
                  <input id="senha-atual" name="senha-atual" type="password" autoComplete="current-password" required />
                </div>
              )}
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
              <button type="submit">{hasPassword ? "Alterar senha" : "Criar senha"}</button>
            </form>
            </section>
          </details>
        )}
      </section>
      {profile && !loggedOut && (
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
    ["Como altero minha senha?", "No Perfil, abra Configurações e informe sua senha atual e a nova. Contas antigas sem senha salva podem definir uma senha inicial."],
    ["Como guardo minhas preferências?", "No Perfil, abra Configurações, escolha suas opções e clique em Salvar configurações. Elas ficam salvas neste navegador."],
    ["As configurações de privacidade publicam meu perfil?", "Não. No momento, a conta e os dados ficam apenas neste navegador; não há compartilhamento entre usuários."],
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
        <p>A conta, a agenda e as preferências são armazenadas localmente neste navegador. Atualmente, não há sincronização entre dispositivos, perfil público ou envio de notificações.</p>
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
        <p>Esta versão do GoTrip guarda os dados da conta no armazenamento local do navegador, não em uma conta central no servidor.</p>
        <ul className="lista-simples">
          <li>Perfil: nome, e-mail, viagens, lugares e preferências.</li>
          <li>Segurança: hash e salt da senha, sem guardar a senha em texto simples.</li>
          <li>Agenda: atividades e horários planejados.</li>
          <li>Aparência: tema e opções de acessibilidade.</li>
        </ul>
        <p>Esses dados não são sincronizados nem compartilhados com outros usuários. Outras pessoas que tenham acesso ao mesmo navegador ou dispositivo podem acessar os dados salvos. Apagar os dados do site no navegador também remove essas informações.</p>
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
      ["Como entrar na minha conta?", "Informe o e-mail usado no cadastro. As contas ficam salvas neste navegador."],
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
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem("gotrip-tema") === "claro" ? "claro" : "escuro"; } catch { return "escuro"; }
  });
  const [accessibility, setAccessibility] = useState(loadAccessibilityPreferences);
  const currentPath = ["/index", "/index.html", "/home.html"].includes(location.pathname) ? "/" : location.pathname;

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.setAttribute("data-tamanho-fonte", accessibility.fontSize);
    document.documentElement.setAttribute("data-alto-contraste", String(accessibility.highContrast));
    document.documentElement.setAttribute("data-reduzir-animacoes", String(accessibility.reduceMotion));
    try { localStorage.setItem("gotrip-tema", theme); } catch { /* The theme remains available for this session. */ }
    try { localStorage.setItem("gotrip-acessibilidade", JSON.stringify(accessibility)); } catch { /* Accessibility settings remain available for this session. */ }
  }, [theme, accessibility]);

  useEffect(() => {
    const path = location.pathname;
    const title = pageTitles[path] || pageTitles[path.replace(/\.html$/, "")] || (["/index.html", "/home.html"].includes(path) ? "Início" : "Viagens");
    document.title = `GoTrip | ${title}`;
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <>
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <Header theme={theme} currentPath={currentPath} onToggleTheme={() => setTheme((value) => value === "claro" ? "escuro" : "claro")} />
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
        <Route path="/agenda" element={<AgendaPage />} />
        <Route path="/agenda.html" element={<AgendaPage />} />
        <Route path="/perfil" element={<ProfilePage theme={theme} onThemeChange={setTheme} accessibility={accessibility} onAccessibilityChange={setAccessibility} />} />
        <Route path="/perfil.html" element={<ProfilePage theme={theme} onThemeChange={setTheme} accessibility={accessibility} onAccessibilityChange={setAccessibility} />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/login.html" element={<LoginPage />} />
        <Route path="/cadastro" element={<SignupPage />} />
        <Route path="/cadastro.html" element={<SignupPage />} />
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
