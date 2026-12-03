import "../pontos.js";

export const points = window.PONTOS_TURISTICOS || [];
export const cities = (window.CIDADES_GOTRIP || []).map((city) => ({
  ...city,
  places: points.filter((point) => point.cidade === city.cidade),
}));

export function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function cityForPoint(point) {
  return cities.find((city) => city.cidade === point?.cidade);
}

const agendaSuggestions = {
  roma: ["Coliseu", "Fontana di Trevi", "Panteão", "Fórum Romano", "Piazza Navona", "Vaticano"],
  italia: ["Coliseu — Roma", "Fontana di Trevi — Roma", "Panteão — Roma", "Torre de Pisa — Pisa", "Duomo — Milão", "Canais de Veneza — Veneza"],
  paris: ["Torre Eiffel", "Museu do Louvre", "Arco do Triunfo", "Catedral de Notre-Dame", "Montmartre", "Jardins de Luxemburgo"],
  franca: ["Torre Eiffel — Paris", "Museu do Louvre — Paris", "Palácio de Versalhes — Versalhes", "Arco do Triunfo — Paris", "Mont Saint-Michel"],
  londres: ["Big Ben", "London Eye", "Tower Bridge", "Museu Britânico", "Palácio de Buckingham", "Hyde Park"],
  inglaterra: ["Big Ben — Londres", "Tower Bridge — Londres", "Museu Britânico — Londres", "Stonehenge"],
  lisboa: ["Torre de Belém", "Mosteiro dos Jerónimos", "Castelo de São Jorge", "Praça do Comércio", "Elevador de Santa Justa"],
  portugal: ["Torre de Belém — Lisboa", "Castelo de São Jorge — Lisboa", "Palácio da Pena — Sintra", "Livraria Lello — Porto", "Ribeira — Porto"],
  tokyo: ["Templo Senso-ji", "Shibuya Crossing", "Tokyo Skytree", "Meiji Jingu", "Akihabara", "Parque Ueno"],
  japao: ["Templo Senso-ji — Tóquio", "Shibuya Crossing — Tóquio", "Monte Fuji", "Fushimi Inari — Kyoto", "Castelo de Osaka"],
  "rio de janeiro": ["Cristo Redentor", "Pão de Açúcar", "Praia de Copacabana", "Escadaria Selarón", "Jardim Botânico"],
  rio: ["Cristo Redentor", "Pão de Açúcar", "Praia de Copacabana", "Escadaria Selarón", "Jardim Botânico"],
  brasil: ["Cristo Redentor — Rio de Janeiro", "Pão de Açúcar — Rio de Janeiro", "Pelourinho — Salvador", "Lençóis Maranhenses", "Cataratas do Iguaçu"],
  "nova york": ["Central Park", "Estátua da Liberdade", "Times Square", "Empire State Building", "Brooklyn Bridge"],
  "new york": ["Central Park", "Estátua da Liberdade", "Times Square", "Empire State Building", "Brooklyn Bridge"],
  "estados unidos": ["Central Park — Nova York", "Estátua da Liberdade — Nova York", "Grand Canyon", "Golden Gate — San Francisco", "Hollywood Sign — Los Angeles"],
  madrid: ["Museu do Prado", "Palácio Real", "Parque do Retiro", "Plaza Mayor", "Puerta del Sol"],
  espanha: ["Museu do Prado — Madrid", "Sagrada Família — Barcelona", "Alhambra — Granada", "Plaza de España — Sevilha"],
  barcelona: ["Sagrada Família", "Park Güell", "Casa Batlló", "La Rambla", "Barceloneta"],
  amsterdam: ["Casa de Anne Frank", "Museu Van Gogh", "Rijksmuseum", "Vondelpark", "Canais de Amsterdam"],
  holanda: ["Casa de Anne Frank — Amsterdam", "Museu Van Gogh — Amsterdam", "Rijksmuseum — Amsterdam", "Moinhos de Kinderdijk"],
  berlim: ["Portão de Brandemburgo", "Muro de Berlim", "Reichstag", "Ilha dos Museus", "Memorial do Holocausto"],
  alemanha: ["Portão de Brandemburgo — Berlim", "Castelo de Neuschwanstein", "Catedral de Colônia", "Ilha dos Museus — Berlim"],
  santiago: ["Cerro San Cristóbal", "Palácio de La Moneda", "Plaza de Armas", "Sky Costanera", "Museu da Memória"],
  chile: ["Cerro San Cristóbal — Santiago", "Valle de la Luna — Atacama", "Torres del Paine", "Sky Costanera — Santiago"],
  cartagena: ["Cidade Amuralhada", "Castelo San Felipe de Barajas", "Getsemaní"],
  medellin: ["Comuna 13", "Plaza Botero", "Metrocable"],
  colombia: ["Cidade Amuralhada — Cartagena", "Castelo San Felipe — Cartagena", "Comuna 13 — Medellín", "Plaza Botero — Medellín"],
  "buenos aires": ["Obelisco", "Caminito", "Casa Rosada"],
  argentina: ["Obelisco — Buenos Aires", "Caminito — Buenos Aires", "Casa Rosada — Buenos Aires"],
  santiago: ["Cerro San Cristóbal", "Palácio de La Moneda", "Sky Costanera"],
  havana: ["Habana Vieja", "Malecón de La Habana", "Capitólio Nacional"],
  cuba: ["Habana Vieja", "Malecón de La Habana", "Capitólio Nacional"],
  "punta cana": ["Praia Bávaro", "Parque Ecológico Ojos Indígenas", "Hoyo Azul"],
  "republica dominicana": ["Praia Bávaro — Punta Cana", "Parque Ecológico Ojos Indígenas", "Hoyo Azul"],
};

export function suggestPlaces(destination) {
  const text = normalize(destination);
  if (!text) return [];
  const [city, country = ""] = text.split(",").map((part) => part.trim());
  if (agendaSuggestions[city]) return agendaSuggestions[city];
  const cityMatch = Object.keys(agendaSuggestions).find((key) => key.length > 2 && (city === key || city.includes(key) || key.includes(city)));
  if (cityMatch) return agendaSuggestions[cityMatch];
  if (agendaSuggestions[country]) return agendaSuggestions[country];
  const countryMatch = country && Object.keys(agendaSuggestions).find((key) => country === key || country.includes(key));
  if (countryMatch) return agendaSuggestions[countryMatch];
  const destinationMatch = Object.keys(agendaSuggestions).find((key) => text === key || text.includes(key) || key.includes(text));
  return destinationMatch ? agendaSuggestions[destinationMatch] : [];
}
