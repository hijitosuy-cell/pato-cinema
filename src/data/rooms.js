import { CORRIENTES } from './corrientes.js';
// Definición de todas las salas del videoclub.
import { THEMES, countryTheme, themeFor } from '../three/themes.js';

export const DECADES = [1890, 1900, 1910, 1920, 1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020].map((d) => ({
  key: String(d), name: d < 1900 ? 'Siglo XIX' : d === 1900 ? '1900–1909' : `Años ${d >= 2000 ? d : String(d).slice(2)}`, title: d < 1900 ? 'Siglo XIX' : d === 1900 ? '1900–1909' : `Años ${d >= 2000 ? d : String(d).slice(2)}`, from: d, to: d + 9,
  theme: `era-${d <= 1900 ? 1890 : d}`,
  blurb: {
    1890: 'Lumière, Méliès y el nacimiento de la imagen en movimiento.', 1900: 'Viajes a la luna, trucos de magia y los primeros relatos.',
    1910: 'Griffith, Chaplin y el cine mudo que aprende a contar.', 1920: 'Expresionismo, vanguardias y glamour art déco.',
    1930: 'Llega el sonido: musicales, gánsteres y la edad dorada.', 1940: 'Sombras, gabardinas y cine negro.',
    1950: 'Technicolor, cinemascope y autocines.', 1960: 'Nuevas olas, psicodelia y revolución.',
    1970: 'El Nuevo Hollywood y los autores salvajes.', 1980: 'Neón, VHS y blockbusters.', 1990: 'Videoclubs, cine indie y cine de culto.',
    2000: 'DVD, sagas épicas y cine global.', 2010: 'Streaming, superhéroes y autores digitales.', 2020: 'El cine de hoy.',
  }[d],
}));

export const YEARS = Array.from({ length: new Date().getFullYear() - 1919 }, (_, i) => 1920 + i).reverse().map((y) => ({ key: String(y), name: String(y), title: String(y), from: y, to: y, theme: `era-${Math.min(2020, Math.max(1920, Math.floor(y / 10) * 10))}` }));

// Directores: theme específico o por defecto
export const DIRECTORS = [
  ['Stanley Kubrick', 'kubrick'], ['Alfred Hitchcock', 'hitchcock'], ['David Lynch', 'lynch'], ['Akira Kurosawa', 'kurosawa'],
  ['Federico Fellini', 'fellini'], ['Andrei Tarkovsky', 'tarkovsky'], ['Ingmar Bergman', 'bergman'], ['Wes Anderson', 'anderson'],
  ['Quentin Tarantino', 'tarantino'], ['Wong Kar-wai', 'wongkarwai'], ['Christopher Nolan', 'nolan'], ['Steven Spielberg', 'spielberg'],
  ['Martin Scorsese', 'scorsese'], ['Francis Ford Coppola', 'coppola'], ['Hayao Miyazaki', 'miyazaki'], ['Pedro Almodóvar', 'almodovar'],
  ['Charlie Chaplin', 'chaplin'], ['Buster Keaton', 'chaplin'], ['Sergio Leone', 'leone'], ['Tim Burton', 'burton'], ['Guillermo del Toro', 'deltoro'],
  ['Denis Villeneuve', 'villeneuve'], ['David Fincher', 'fincher'], ['Billy Wilder', 'era-1950'], ['Orson Welles', 'era-1940'],
  ['Jean-Luc Godard', 'era-1960'], ['François Truffaut', 'era-1960'], ['Luis Buñuel', 'auteur'], ['Agnès Varda', 'era-1960'],
  ['Yasujirō Ozu', 'kurosawa'], ['Fritz Lang', 'era-1920'], ['F. W. Murnau', 'era-1920'], ['Sergei Eisenstein', 'era-1920'],
  ['John Ford', 'western'], ['Howard Hawks', 'era-1940'], ['Michelangelo Antonioni', 'era-1960'], ['Pier Paolo Pasolini', 'auteur'],
  ['Bong Joon-ho', 'thriller'], ['Park Chan-wook', 'crime'], ['Ridley Scott', 'scifi'], ['James Cameron', 'scifi'],
  ['Brian De Palma', 'crime'], ['John Carpenter', 'horror'], ['Sofia Coppola', 'anderson'], ['Paul Thomas Anderson', 'era-1970'],
  ['Joel Coen', 'western'], ['Alejandro González Iñárritu', 'auteur'], ['Alfonso Cuarón', 'auteur'], ['Lars von Trier', 'bergman'],
  ['Krzysztof Kieślowski', 'auteur'], ['Satyajit Ray', 'auteur'], ['Abbas Kiarostami', 'leone'], ['Céline Sciamma', 'auteur'],
  ['Greta Gerwig', 'family'], ['Jordan Peele', 'horror'], ['Hirokazu Kore-eda', 'kurosawa'], ['Jim Jarmusch', 'era-1980'],
  ['Spike Lee', 'scorsese'], ['George Lucas', 'scifi'], ['Robert Zemeckis', 'era-1980'], ['Sam Raimi', 'horror'],
].map(([name, theme]) => ({ key: name, name, theme }));

export const ACTORS = [
  'Marlon Brando', 'Al Pacino', 'Robert De Niro', 'Meryl Streep', 'Jack Nicholson', 'Audrey Hepburn', 'Marilyn Monroe', 'Humphrey Bogart',
  'Cary Grant', 'Katharine Hepburn', 'Bette Davis', 'James Stewart', 'Ingrid Bergman', 'Toshiro Mifune', 'Marcello Mastroianni', 'Sophia Loren',
  'Catherine Deneuve', 'Alain Delon', 'Clint Eastwood', 'Paul Newman', 'Dustin Hoffman', 'Harrison Ford', 'Sigourney Weaver', 'Tom Hanks',
  'Denzel Washington', 'Leonardo DiCaprio', 'Cate Blanchett', 'Daniel Day-Lewis', 'Joaquin Phoenix', 'Tilda Swinton', 'Isabelle Huppert',
  'Penélope Cruz', 'Javier Bardem', 'Ricardo Darín', 'Gael García Bernal', 'Song Kang-ho', 'Tony Leung Chiu-wai', 'Maggie Cheung',
  'Keanu Reeves', 'Brad Pitt', 'Natalie Portman', 'Scarlett Johansson', 'Tom Cruise', 'Christian Bale', 'Frances McDormand',
  'Anthony Hopkins', 'Jodie Foster', 'Charlize Theron', 'Cillian Murphy', 'Emma Stone', 'Ryan Gosling', 'Zendaya', 'Timothée Chalamet',
  'Margot Robbie', 'Florence Pugh', 'Robert Pattinson', 'Mads Mikkelsen', 'Bruce Lee', 'Jackie Chan', 'Buster Keaton', 'Harold Lloyd', 'Stan Laurel', 'Oliver Hardy',
].map((name) => ({ key: name, name, theme: 'star' }));

export const GENRES = [
  { key: 'horror', name: 'Terror', tmdb: 27, tmdbTv: 9648, wd: 'horror film', theme: 'horror', icon: 'Ghost' },
  { key: 'scifi', name: 'Ciencia ficción', tmdb: 878, tmdbTv: 10765, wd: 'science fiction film', theme: 'scifi', icon: 'Rocket' },
  { key: 'western', name: 'Western', tmdb: 37, tmdbTv: 37, wd: 'Western film', theme: 'western', icon: 'Sunset' },
  { key: 'noir', name: 'Cine negro', tmdb: 80, wd: 'film noir', theme: 'noir', icon: 'Search', extra: { 'primary_release_date.lte': '1960-12-31' } },
  { key: 'comedy', name: 'Comedia', tmdb: 35, tmdbTv: 35, wd: 'comedy film', theme: 'comedy', icon: 'Laugh' },
  { key: 'drama', name: 'Drama', tmdb: 18, tmdbTv: 18, wd: 'drama film', theme: 'auteur', icon: 'Drama' },
  { key: 'romance', name: 'Romance', tmdb: 10749, wd: 'romance film', theme: 'romance', icon: 'Heart' },
  { key: 'animation', name: 'Animación', tmdb: 16, tmdbTv: 16, wd: 'animated film', theme: 'animation', icon: 'Palette' },
  { key: 'thriller', name: 'Suspense', tmdb: 53, wd: 'thriller film', theme: 'thriller', icon: 'Siren' },
  { key: 'crime', name: 'Crimen', tmdb: 80, tmdbTv: 80, wd: 'crime film', theme: 'crime', icon: 'Fingerprint' },
  { key: 'war', name: 'Bélica', tmdb: 10752, tmdbTv: 10768, wd: 'war film', theme: 'war', icon: 'Shield' },
  { key: 'musical', name: 'Musical', tmdb: 10402, wd: 'musical film', theme: 'musical', icon: 'Music' },
  { key: 'documentary', name: 'Documental', tmdb: 99, tmdbTv: 99, wd: 'documentary film', theme: 'documentary', icon: 'Newspaper' },
  { key: 'fantasy', name: 'Fantasía', tmdb: 14, tmdbTv: 10765, wd: 'fantasy film', theme: 'fantasy', icon: 'Wand2' },
  { key: 'adventure', name: 'Aventura', tmdb: 12, tmdbTv: 10759, wd: 'adventure film', theme: 'adventure', icon: 'Compass' },
  { key: 'mystery', name: 'Misterio', tmdb: 9648, tmdbTv: 9648, wd: 'mystery film', theme: 'mystery', icon: 'KeyRound' },
  { key: 'history', name: 'Histórica', tmdb: 36, wd: 'historical film', theme: 'history', icon: 'Landmark' },
  { key: 'family', name: 'Familiar', tmdb: 10751, tmdbTv: 10751, wd: 'family film', theme: 'family', icon: 'Baby' },
  { key: 'action', name: 'Acción', tmdb: 28, tmdbTv: 10759, wd: 'action film', theme: 'era-1980', icon: 'Zap' },
  { key: 'short', name: 'Cortometrajes', wd: 'short film', theme: 'auteur', icon: 'Scissors', extra: { 'with_runtime.lte': '40', 'with_runtime.gte': '1' } },
];

export const COUNTRIES = [
  { key: 'JP', name: 'Japón', wd: 'Japan', colors: ['#ffffff', '#bc002d', '#bc002d'], props: ['sun'], floor: 'tatami', fx: 'petals' },
  { key: 'FR', name: 'Francia', wd: 'France', colors: ['#002395', '#ffffff', '#ed2939'], vertical: true, props: ['lamps', 'columns'] },
  { key: 'IT', name: 'Italia', wd: 'Italy', colors: ['#008c45', '#f4f5f0', '#cd212a'], vertical: true, props: ['columns', 'lamps'] },
  { key: 'ES', name: 'España', wd: 'Spain', colors: ['#aa151b', '#f1bf00', '#aa151b'], props: ['plants', 'lamps'] },
  { key: 'MX', name: 'México', wd: 'Mexico', colors: ['#006847', '#ffffff', '#ce1126'], vertical: true, props: ['cactus', 'candles'], fx: 'confetti' },
  { key: 'AR', name: 'Argentina', wd: 'Argentina', colors: ['#74acdf', '#ffffff', '#74acdf'], props: ['sun', 'lamps'] },
  { key: 'UY', name: 'Uruguay', wd: 'Uruguay', colors: ['#0038a8', '#ffffff', '#0038a8', '#ffffff'], props: ['sun'] },
  { key: 'BR', name: 'Brasil', wd: 'Brazil', colors: ['#009c3b', '#ffdf00', '#002776'], props: ['plants', 'sun'] },
  { key: 'CL', name: 'Chile', wd: 'Chile', colors: ['#ffffff', '#d52b1e'], props: ['lamps'] },
  { key: 'CO', name: 'Colombia', wd: 'Colombia', colors: ['#fcd116', '#fcd116', '#003893', '#ce1126'], props: ['plants'] },
  { key: 'US', name: 'Estados Unidos', wd: 'United States', colors: ['#b22234', '#ffffff', '#3c3b6e'], props: ['neon', 'spotlights'] },
  { key: 'GB', name: 'Reino Unido', wd: 'United Kingdom', colors: ['#012169', '#ffffff', '#c8102e'], props: ['lamps', 'chandelier'], fx: 'rain' },
  { key: 'DE', name: 'Alemania', wd: 'Germany', colors: ['#000000', '#dd0000', '#ffce00'], props: ['projector'] },
  { key: 'KR', name: 'Corea del Sur', wd: 'South Korea', colors: ['#ffffff', '#cd2e3a', '#0047a0'], props: ['neon'], fx: 'rain' },
  { key: 'CN', name: 'China', wd: "People's Republic of China", colors: ['#de2910', '#ffde00'], props: ['lamps'] },
  { key: 'HK', name: 'Hong Kong', wd: 'Hong Kong', colors: ['#de2910', '#ffffff'], props: ['neon', 'clock'], fx: 'rain' },
  { key: 'IN', name: 'India', wd: 'India', colors: ['#ff9933', '#ffffff', '#138808'], props: ['spotlights', 'lamps'], fx: 'confetti' },
  { key: 'IR', name: 'Irán', wd: 'Iran', colors: ['#239f40', '#ffffff', '#da0000'], props: ['lamps'] },
  { key: 'SE', name: 'Suecia', wd: 'Sweden', colors: ['#006aa7', '#fecc00', '#006aa7'], props: ['candles'], fx: 'snow' },
  { key: 'DK', name: 'Dinamarca', wd: 'Denmark', colors: ['#c8102e', '#ffffff', '#c8102e'], props: ['candles'], fx: 'snow' },
  { key: 'RU', name: 'Rusia / URSS', wd: 'Soviet Union', colors: ['#cc0000', '#ffd700'], props: ['projector'], fx: 'snow' },
  { key: 'PL', name: 'Polonia', wd: 'Poland', colors: ['#ffffff', '#dc143c'], props: ['lamps'] },
  { key: 'TW', name: 'Taiwán', wd: 'Taiwan', colors: ['#000095', '#fe0000'], props: ['lamps'] },
  { key: 'AU', name: 'Australia', wd: 'Australia', colors: ['#00008b', '#ffffff', '#ff0000'], props: ['sun', 'cactus'] },
  { key: 'CA', name: 'Canadá', wd: 'Canada', colors: ['#ff0000', '#ffffff', '#ff0000'], vertical: true, props: ['plants'], fx: 'snow' },
  { key: 'NG', name: 'Nigeria', wd: 'Nigeria', colors: ['#008751', '#ffffff', '#008751'], vertical: true, props: ['plants'] },
  { key: 'TR', name: 'Turquía', wd: 'Turkey', colors: ['#e30a17', '#ffffff'], props: ['lamps'] },
  { key: 'BE', name: 'Bélgica', wd: 'Belgium', colors: ['#000000', '#fdda24', '#ef3340'], vertical: true, props: ['lamps'] },
].map((c) => ({ ...c, themeObj: countryTheme(c) }));

export const LANGUAGES = [
  { key: 'en', name: 'Inglés', wd: 'English' }, { key: 'es', name: 'Español', wd: 'Spanish' }, { key: 'fr', name: 'Francés', wd: 'French' },
  { key: 'it', name: 'Italiano', wd: 'Italian' }, { key: 'ja', name: 'Japonés', wd: 'Japanese' }, { key: 'ko', name: 'Coreano', wd: 'Korean' },
  { key: 'de', name: 'Alemán', wd: 'German' }, { key: 'zh', name: 'Chino', wd: 'Chinese' }, { key: 'cn', name: 'Cantonés', wd: 'Cantonese' },
  { key: 'pt', name: 'Portugués', wd: 'Portuguese' }, { key: 'ru', name: 'Ruso', wd: 'Russian' }, { key: 'sv', name: 'Sueco', wd: 'Swedish' },
  { key: 'da', name: 'Danés', wd: 'Danish' }, { key: 'hi', name: 'Hindi', wd: 'Hindi' }, { key: 'fa', name: 'Persa', wd: 'Persian' },
  { key: 'pl', name: 'Polaco', wd: 'Polish' }, { key: 'tr', name: 'Turco', wd: 'Turkish' }, { key: 'ar', name: 'Árabe', wd: 'Arabic' },
];
const LANG_THEMES = { en: 'era-1990', es: 'almodovar', fr: 'era-1960', it: 'fellini', ja: 'kurosawa', ko: 'thriller', de: 'era-1920', zh: 'wongkarwai', cn: 'wongkarwai', pt: 'adventure', ru: 'tarkovsky', sv: 'bergman', da: 'bergman', hi: 'musical', fa: 'leone', pl: 'auteur', tr: 'history', ar: 'leone', xx: 'era-1910' };
LANGUAGES.forEach((l) => { l.theme = LANG_THEMES[l.key] || 'auteur'; });

export const AWARDS = [
  // Óscar
  { key: 'oscar', g: 'Óscar', name: 'Óscar a Mejor Película', wd: 'Academy Award for Best Picture', icon: 'Award' },
  { key: 'oscar-director', g: 'Óscar', name: 'Óscar a Mejor Dirección', wd: 'Academy Award for Best Director', icon: 'Clapperboard' },
  { key: 'oscar-actor', g: 'Óscar', name: 'Óscar a Mejor Actor', wd: 'Academy Award for Best Actor', icon: 'Star' },
  { key: 'oscar-actriz', g: 'Óscar', name: 'Óscar a Mejor Actriz', wd: 'Academy Award for Best Actress', icon: 'Star' },
  { key: 'oscar-actor-rep', g: 'Óscar', name: 'Óscar a Actor de Reparto', wd: 'Academy Award for Best Supporting Actor', icon: 'Users' },
  { key: 'oscar-actriz-rep', g: 'Óscar', name: 'Óscar a Actriz de Reparto', wd: 'Academy Award for Best Supporting Actress', icon: 'Users' },
  { key: 'oscar-guion', g: 'Óscar', name: 'Óscar a Guion Original', wd: 'Academy Award for Best Writing, Original Screenplay', icon: 'ScrollText' },
  { key: 'oscar-guion-adap', g: 'Óscar', name: 'Óscar a Guion Adaptado', wd: 'Academy Award for Best Writing, Adapted Screenplay', icon: 'Book' },
  { key: 'oscar-musica', g: 'Óscar', name: 'Óscar a Banda Sonora', wd: 'Academy Award for Best Original Score', icon: 'Music' },
  { key: 'oscar-cancion', g: 'Óscar', name: 'Óscar a Canción Original', wd: 'Academy Award for Best Original Song', icon: 'Music' },
  { key: 'oscar-foto', g: 'Óscar', name: 'Óscar a Fotografía', wd: 'Academy Award for Best Cinematography', icon: 'Eye' },
  { key: 'oscar-montaje', g: 'Óscar', name: 'Óscar a Montaje', wd: 'Academy Award for Best Film Editing', icon: 'Scissors' },
  { key: 'oscar-efectos', g: 'Óscar', name: 'Óscar a Efectos Visuales', wd: 'Academy Award for Best Visual Effects', icon: 'Sparkles' },
  { key: 'oscar-sonido', g: 'Óscar', name: 'Óscar a Sonido', wd: 'Academy Award for Best Sound', icon: 'Music' },
  { key: 'oscar-arte', g: 'Óscar', name: 'Óscar a Diseño de Producción', wd: 'Academy Award for Best Production Design', icon: 'Landmark' },
  { key: 'oscar-vestuario', g: 'Óscar', name: 'Óscar a Vestuario', wd: 'Academy Award for Best Costume Design', icon: 'Crown' },
  { key: 'oscar-maquillaje', g: 'Óscar', name: 'Óscar a Maquillaje', wd: 'Academy Award for Best Makeup and Hairstyling', icon: 'Palette' },
  { key: 'oscar-intl', g: 'Óscar', name: 'Óscar a Película Internacional', wd: 'Academy Award for Best International Feature Film', icon: 'Globe' },
  { key: 'oscar-anim', g: 'Óscar', name: 'Óscar a Película de Animación', wd: 'Academy Award for Best Animated Feature', icon: 'Palette' },
  { key: 'oscar-docu', g: 'Óscar', name: 'Óscar a Documental', wd: 'Academy Award for Best Documentary Feature Film', icon: 'Globe2' },
  { key: 'oscar-corto', g: 'Óscar', name: 'Óscar a Cortometraje', wd: 'Academy Award for Best Live Action Short Film', icon: 'Scissors' },
  { key: 'oscar-corto-anim', g: 'Óscar', name: 'Óscar a Corto de Animación', wd: 'Academy Award for Best Animated Short Film', icon: 'Palette' },
  { key: 'oscar-honor', g: 'Óscar', name: 'Óscar Honorífico', wd: 'Academy Honorary Award', icon: 'Trophy' },
  // Festivales
  { key: 'palme', g: 'Cannes', name: 'Palma de Oro (Cannes)', wd: "Palme d'Or", icon: 'Leaf' },
  { key: 'cannes-director', g: 'Cannes', name: 'Cannes: Mejor Dirección', wd: 'Cannes Best Director Award', icon: 'Clapperboard' },
  { key: 'cannes-actor', g: 'Cannes', name: 'Cannes: Mejor Actor', wd: 'Cannes Film Festival Award for Best Actor', icon: 'Star' },
  { key: 'cannes-actriz', g: 'Cannes', name: 'Cannes: Mejor Actriz', wd: 'Cannes Film Festival Award for Best Actress', icon: 'Star' },
  { key: 'cannes-jurado', g: 'Cannes', name: 'Cannes: Premio del Jurado', wd: 'Jury Prize', icon: 'Medal' },
  { key: 'camera-or', g: 'Cannes', name: "Cámara de Oro (ópera prima)", wd: "Caméra d'Or", icon: 'Video' },
  { key: 'palme-corto', g: 'Cannes', name: 'Palma de Oro al Cortometraje', wd: "Short Film Palme d'Or", icon: 'Scissors' },
  { key: 'lion', g: 'Venecia', name: 'León de Oro (Venecia)', wd: 'Golden Lion', icon: 'Crown' },
  { key: 'leon-plata', g: 'Venecia', name: 'León de Plata (Venecia)', wd: 'Silver Lion', icon: 'Crown' },
  { key: 'volpi-actor', g: 'Venecia', name: 'Copa Volpi al Mejor Actor', wd: 'Volpi Cup for Best Actor', icon: 'Star' },
  { key: 'volpi-actriz', g: 'Venecia', name: 'Copa Volpi a la Mejor Actriz', wd: 'Volpi Cup for Best Actress', icon: 'Star' },
  { key: 'bear', g: 'Berlín', name: 'Oso de Oro (Berlín)', wd: 'Golden Bear', icon: 'Medal' },
  { key: 'oso-jurado', g: 'Berlín', name: 'Oso de Plata Gran Premio del Jurado', wd: 'Silver Bear Grand Jury Prize', icon: 'Medal' },
  { key: 'oso-director', g: 'Berlín', name: 'Oso de Plata a la Dirección', wd: 'Silver Bear for Best Director', icon: 'Clapperboard' },
  { key: 'oso-actor', g: 'Berlín', name: 'Oso de Plata al Mejor Actor', wd: 'Silver Bear for Best Actor', icon: 'Star' },
  { key: 'oso-actriz', g: 'Berlín', name: 'Oso de Plata a la Mejor Actriz', wd: 'Silver Bear for Best Actress', icon: 'Star' },
  { key: 'concha', g: 'Otros festivales', name: 'Concha de Oro (San Sebastián)', wd: 'Golden Shell', icon: 'Shell' },
  { key: 'leopardo', g: 'Otros festivales', name: 'Leopardo de Oro (Locarno)', wd: 'Golden Leopard', icon: 'Award' },
  { key: 'karlovy', g: 'Otros festivales', name: 'Globo de Cristal (Karlovy Vary)', wd: 'Crystal Globe', icon: 'Globe2' },
  { key: 'annecy', g: 'Otros festivales', name: 'Cristal de Annecy (animación)', wd: 'Annecy Cristal for a Feature Film', icon: 'Palette' },
  // Globos de Oro y BAFTA
  { key: 'globe', g: 'Globos de Oro', name: 'Globo de Oro a Película Dramática', wd: 'Golden Globe Award for Best Motion Picture – Drama', icon: 'Globe2' },
  { key: 'globe-comedia', g: 'Globos de Oro', name: 'Globo de Oro a Comedia o Musical', wd: 'Golden Globe Award for Best Motion Picture – Musical or Comedy', icon: 'Laugh' },
  { key: 'globe-director', g: 'Globos de Oro', name: 'Globo de Oro a la Dirección', wd: 'Golden Globe Award for Best Director', icon: 'Clapperboard' },
  { key: 'globe-actor', g: 'Globos de Oro', name: 'Globo de Oro al Mejor Actor', wd: 'Golden Globe Award for Best Actor – Motion Picture Drama', icon: 'Star' },
  { key: 'globe-actriz', g: 'Globos de Oro', name: 'Globo de Oro a la Mejor Actriz', wd: 'Golden Globe Award for Best Actress – Motion Picture Drama', icon: 'Star' },
  { key: 'globe-musica', g: 'Globos de Oro', name: 'Globo de Oro a la Banda Sonora', wd: 'Golden Globe Award for Best Original Score', icon: 'Music' },
  { key: 'bafta', g: 'BAFTA', name: 'BAFTA a Mejor Película', wd: 'BAFTA Award for Best Film', icon: 'Trophy' },
  { key: 'bafta-director', g: 'BAFTA', name: 'BAFTA a la Dirección', wd: 'BAFTA Award for Best Direction', icon: 'Clapperboard' },
  { key: 'bafta-actor', g: 'BAFTA', name: 'BAFTA al Mejor Actor', wd: 'BAFTA Award for Best Actor in a Leading Role', icon: 'Star' },
  { key: 'bafta-actriz', g: 'BAFTA', name: 'BAFTA a la Mejor Actriz', wd: 'BAFTA Award for Best Actress in a Leading Role', icon: 'Star' },
  { key: 'bafta-extranjera', g: 'BAFTA', name: 'BAFTA a Película de habla no inglesa', wd: 'BAFTA Award for Best Film Not in the English Language', icon: 'Languages' },
  { key: 'bafta-corto', g: 'BAFTA', name: 'BAFTA al Cortometraje', wd: 'BAFTA Award for Best Short Film', icon: 'Scissors' },
  // En español
  { key: 'goya', g: 'En español', name: 'Goya a Mejor Película', wd: 'Goya Award for Best Film', icon: 'Star' },
  { key: 'goya-director', g: 'En español', name: 'Goya a la Dirección', wd: 'Goya Award for Best Director', icon: 'Clapperboard' },
  { key: 'goya-actor', g: 'En español', name: 'Goya al Mejor Actor', wd: 'Goya Award for Best Actor', icon: 'Star' },
  { key: 'goya-actriz', g: 'En español', name: 'Goya a la Mejor Actriz', wd: 'Goya Award for Best Actress', icon: 'Star' },
  { key: 'goya-novel', g: 'En español', name: 'Goya a Dirección Novel', wd: 'Goya Award for Best New Director', icon: 'Sprout' },
  { key: 'goya-ibero', g: 'En español', name: 'Goya a Película Iberoamericana', wd: 'Goya Award for Best Ibero-American Film', icon: 'Languages' },
  { key: 'goya-anim', g: 'En español', name: 'Goya a Película de Animación', wd: 'Goya Award for Best Animated Film', icon: 'Palette' },
  { key: 'goya-musica', g: 'En español', name: 'Goya a la Música Original', wd: 'Goya Award for Best Original Score', icon: 'Music' },
  { key: 'goya-corto', g: 'En español', name: 'Goya al Cortometraje', wd: 'Goya Award for Best Fictional Short Film', icon: 'Scissors' },
  { key: 'ariel', g: 'En español', name: 'Ariel a Mejor Película', wd: 'Ariel Award for Best Picture', icon: 'Sparkles' },
  { key: 'ariel-actor', g: 'En español', name: 'Ariel al Mejor Actor', wd: 'Ariel Award for Best Actor', icon: 'Star' },
  { key: 'ariel-actriz', g: 'En español', name: 'Ariel a la Mejor Actriz', wd: 'Ariel Award for Best Actress', icon: 'Star' },
  { key: 'platino', g: 'En español', name: 'Premio Platino a Película Iberoamericana', wd: 'Platino Award for Best Ibero-American Film', icon: 'Gem' },
  { key: 'condor', g: 'En español', name: 'Cóndor de Plata a la Dirección', wd: 'Silver Condor Award for Best Director', icon: 'Bird' },
  // Europa y el mundo
  { key: 'cesar', g: 'Europa y el mundo', name: 'César a Mejor Película', wd: 'César Award for Best Film', icon: 'Gem' },
  { key: 'cesar-director', g: 'Europa y el mundo', name: 'César a la Dirección', wd: 'César Award for Best Director', icon: 'Clapperboard' },
  { key: 'cesar-actor', g: 'Europa y el mundo', name: 'César al Mejor Actor', wd: 'César Award for Best Actor', icon: 'Star' },
  { key: 'cesar-actriz', g: 'Europa y el mundo', name: 'César a la Mejor Actriz', wd: 'César Award for Best Actress', icon: 'Star' },
  { key: 'cesar-extranjera', g: 'Europa y el mundo', name: 'César a Película Extranjera', wd: 'César Award for Best Foreign Film', icon: 'Globe' },
  { key: 'europeo', g: 'Europa y el mundo', name: 'Premio del Cine Europeo', wd: 'European Film Award for Best Film', icon: 'Star' },
  { key: 'david', g: 'Europa y el mundo', name: 'David di Donatello (Italia)', wd: 'David di Donatello for Best Film', icon: 'Trophy' },
  { key: 'lola', g: 'Europa y el mundo', name: 'Premio del Cine Alemán (Lola)', wd: 'German Film Award for Best Feature Film', icon: 'Trophy' },
  { key: 'japon', g: 'Europa y el mundo', name: 'Premio de la Academia Japonesa', wd: 'Japan Academy Prize for Picture of the Year', icon: 'Sun' },
  { key: 'hongkong', g: 'Europa y el mundo', name: 'Premio del Cine de Hong Kong', wd: 'Hong Kong Film Award for Best Film', icon: 'Award' },
  { key: 'gallo', g: 'Europa y el mundo', name: 'Gallo de Oro (China)', wd: 'Golden Rooster Award for Best Picture', icon: 'Bird' },
  { key: 'filmfare', g: 'Europa y el mundo', name: 'Filmfare (India)', wd: 'Filmfare Award for Best Film', icon: 'Sparkles' },
  { key: 'nbr', g: 'Europa y el mundo', name: 'National Board of Review', wd: 'National Board of Review Award for Best Film', icon: 'Medal' },
  // Animación, música y género
  { key: 'annie', g: 'Animación, música y género', name: 'Premio Annie (animación)', wd: 'Annie Award for Best Animated Feature', icon: 'Palette' },
  { key: 'bafta-anim', g: 'Animación, música y género', name: 'BAFTA a Película de Animación', wd: 'BAFTA Award for Best Animated Film', icon: 'Palette' },
  { key: 'cesar-anim', g: 'Animación, música y género', name: 'César a Película de Animación', wd: 'César Award for Best Animated Film', icon: 'Palette' },
  { key: 'grammy-bso', g: 'Animación, música y género', name: 'Grammy a Banda Sonora', wd: 'Grammy Award for Best Score Soundtrack for Visual Media', icon: 'Music' },
  { key: 'saturn-scifi', g: 'Animación, música y género', name: 'Saturn a Ciencia Ficción', wd: 'Saturn Award for Best Science Fiction Film', icon: 'Rocket' },
  { key: 'hugo', g: 'Animación, música y género', name: 'Premio Hugo (ciencia ficción)', wd: 'Hugo Award for Best Dramatic Presentation', icon: 'Orbit' },
  // Series
  { key: 'emmy-drama', g: 'Series', tv: true, name: 'Emmy a Serie Dramática', wd: 'Primetime Emmy Award for Outstanding Drama Series', icon: 'Tv' },
  { key: 'emmy-comedia', g: 'Series', tv: true, name: 'Emmy a Serie de Comedia', wd: 'Primetime Emmy Award for Outstanding Comedy Series', icon: 'Laugh' },
  { key: 'emmy-animacion', g: 'Series', tv: true, name: 'Emmy a Programa Animado', wd: 'Primetime Emmy Award for Outstanding Animated Program', icon: 'Palette' },
  { key: 'globe-serie', g: 'Series', tv: true, name: 'Globo de Oro a Serie Dramática', wd: 'Golden Globe Award for Best Television Series – Drama', icon: 'Tv' },
  { key: 'globe-serie-comedia', g: 'Series', tv: true, name: 'Globo de Oro a Serie de Comedia', wd: 'Golden Globe Award for Best Television Series – Musical or Comedy', icon: 'Laugh' },
].map((a) => ({ ...a, theme: 'gala' }));

export const STUDIOS = [
  { key: 'Studio Ghibli', theme: 'miyazaki' }, { key: 'A24', theme: 'era-2020' }, { key: 'Pixar', theme: 'animation' },
  { key: 'Walt Disney Pictures', theme: 'family' }, { key: 'Warner Bros. Pictures', theme: 'studio' }, { key: 'Metro-Goldwyn-Mayer', theme: 'era-1930' },
  { key: 'Paramount Pictures', theme: 'studio' }, { key: 'Universal Pictures', theme: 'horror' }, { key: 'Columbia Pictures', theme: 'era-1950' },
  { key: '20th Century Studios', theme: 'era-1950' }, { key: 'Hammer Film Productions', theme: 'horror' }, { key: 'Toho', theme: 'kurosawa' },
  { key: 'Lucasfilm', theme: 'scifi' }, { key: 'Amblin Entertainment', theme: 'spielberg' }, { key: 'Miramax', theme: 'era-1990' },
  { key: 'New Line Cinema', theme: 'crime' }, { key: 'Blumhouse Productions', theme: 'horror' }, { key: 'Neon', theme: 'era-2020' },
  { key: 'Legendary Pictures', theme: 'nolan' }, { key: 'Gaumont', theme: 'era-1920' }, { key: 'Shaw Brothers Studio', theme: 'wongkarwai' },
  { key: 'El Deseo', theme: 'almodovar' }, { key: 'Aardman Animations', theme: 'family' }, { key: 'DreamWorks Animation', theme: 'animation' },
  { key: 'Studio Canal', theme: 'auteur' }, { key: 'Pathé', theme: 'era-1920' }, { key: 'Shochiku', theme: 'kurosawa' }, { key: 'Nikkatsu', theme: 'kurosawa' },
  { key: 'Daiei Film', theme: 'kurosawa' }, { key: 'Laika', theme: 'animation' }, { key: 'Focus Features', theme: 'auteur' }, { key: 'Searchlight Pictures', theme: 'auteur' },
  { key: 'Universal Studios', theme: 'horror' }, { key: 'RKO Pictures', theme: 'noir' }, { key: 'United Artists', theme: 'era-1960' }, { key: 'Orion Pictures', theme: 'era-1980' },
  { key: 'Carolco Pictures', theme: 'era-1980' }, { key: 'Cannon Films', theme: 'era-1980' }, { key: 'Estudios Churubusco', theme: 'auteur' }, { key: 'Argentina Sono Film', theme: 'auteur' },
  { key: 'Cinecittà', theme: 'era-1960' }, { key: 'Svensk Filmindustri', theme: 'auteur' }, { key: 'Mosfilm', theme: 'auteur' }, { key: 'Golden Harvest', theme: 'wongkarwai' },
  { key: 'Plan B Entertainment', theme: 'era-2020' }, { key: 'Annapurna Pictures', theme: 'era-2020' }, { key: 'Working Title Films', theme: 'auteur' }, { key: 'Studio 4°C', theme: 'animation' },
].map((s) => ({ ...s, name: s.key }));

// ——— Fiestas: películas, especiales y capítulos de series (Wikipedia + Wikidata) ———
// cats: [categoría de Wikipedia en inglés, profundidad de subcategorías]; wd: temas/géneros de Wikidata
export const HOLIDAYS = [
  { key: 'navidad', name: 'Navidad', icon: 'TreePine', theme: 'navidad', blurb: 'Clásicos navideños, especiales de TV y capítulos de Navidad de tus series.', cats: [['Christmas films', 1], ['Christmas television episodes', 1], ['Christmas television specials', 1]], wd: ['Christmas film'] },
  { key: 'halloween', name: 'Halloween', icon: 'Ghost', theme: 'halloween', blurb: 'Calabazas, sustos y los capítulos de Halloween de cada serie.', cats: [['Films about Halloween', 1], ['Halloween television episodes', 1], ['Halloween television specials', 1]], wd: ['Halloween'] },
  { key: 'san-valentin', name: 'San Valentín', icon: 'Heart', theme: 'sanvalentin', blurb: 'Romance para el 14 de febrero.', cats: [["Valentine's Day television episodes", 0], ["Valentine's Day television specials", 0]], wd: ["Valentine's Day"] },
  { key: 'ano-nuevo', name: 'Año Nuevo', icon: 'PartyPopper', theme: 'anonuevo', blurb: 'Cuentas atrás, fiestas de fin de año y Año Nuevo lunar.', cats: [['Films set around New Year', 1], ["New Year's television specials", 0], ['Chinese New Year films', 0]], wd: ["New Year's Eve", "New Year's Day", 'Chinese New Year'] },
  { key: 'pascua', name: 'Pascua y Semana Santa', icon: 'Egg', theme: 'pascua', blurb: 'La Pasión, la Resurrección y el conejo de Pascua.', cats: [['Films about Easter', 1], ['Easter television specials', 1]], wd: ['Easter', 'Holy Week', 'Passion of Jesus'] },
  { key: 'accion-de-gracias', name: 'Acción de Gracias', icon: 'Drumstick', theme: 'gracias', blurb: 'Pavo, familia y los capítulos de Thanksgiving.', cats: [['Thanksgiving television episodes', 0], ['Thanksgiving television specials', 0]], wd: ['Thanksgiving'] },
  { key: 'muertos', name: 'Día de Muertos', icon: 'Skull', theme: 'muertos', blurb: 'Altares, cempasúchil y papel picado.', cats: [['Day of the Dead films', 0]], wd: ['Day of the Dead'] },
  { key: 'januca', name: 'Janucá', icon: 'Flame', theme: 'januca', blurb: 'La fiesta de las luces.', cats: [['Hanukkah films', 0]], wd: ['Hanukkah'] },
  { key: 'san-patricio', name: 'San Patricio', icon: 'Clover', theme: 'sanpatricio', blurb: 'Tréboles, Irlanda y mucho verde.', cats: [["Saint Patrick's Day films", 0]], wd: ["Saint Patrick's Day"] },
  { key: 'carnaval', name: 'Carnaval', icon: 'PartyPopper', theme: 'anonuevo', blurb: 'Comparsas, murgas, disfraces y desfiles.', cats: [], wd: ['carnival', 'Carnival', 'Rio Carnival'] },
  { key: 'dia-madre', name: 'Día de la Madre', icon: 'Heart', theme: 'sanvalentin', blurb: 'Historias de madres, hijas e hijos para ver juntos.', cats: [['Films about mother–daughter relationships', 0], ['Films about mother–son relationships', 0]], wd: ["Mother's Day", 'motherhood'] },
  { key: 'dia-padre', name: 'Día del Padre', icon: 'Users', theme: 'gracias', blurb: 'Padres, hijos y aventuras en familia.', cats: [['Films about father–son relationships', 0], ['Films about father–daughter relationships', 0]], wd: ["Father's Day", 'fatherhood'] },
  { key: 'cumpleanos', name: 'Cumpleaños', icon: 'Cake', theme: 'anonuevo', blurb: 'Fiestas, velas y sorpresas.', cats: [['Films about birthdays', 1]], wd: ['birthday'] },
  { key: 'bodas', name: 'Bodas', icon: 'Gem', theme: 'sanvalentin', blurb: 'Novias, padrinos y bodas que salen mal (o muy bien).', cats: [['Films about weddings', 1]], wd: ['wedding'] },
  { key: 'graduacion', name: 'Graduación y fin de curso', icon: 'GraduationCap', theme: 'anonuevo', blurb: 'Bailes de graduación y el último día de clases.', cats: [['Films about proms', 1]], wd: ['graduation', 'prom'] },
  { key: 'vacaciones', name: 'Vacaciones de verano', icon: 'Umbrella', theme: 'gracias', blurb: 'Playa, campamentos y viajes en familia.', cats: [['Films about vacationing', 1]], wd: ['summer vacation', 'summer camp'] },
  { key: '4-de-julio', name: '4 de Julio', icon: 'Flag', theme: 'anonuevo', blurb: 'Fuegos artificiales y la independencia de EE. UU.', cats: [['Independence Day (United States) films', 0]], wd: ['Independence Day'] },
];

// ——— Ranking: las 100 mejores según la crítica (Metacritic / Rotten Tomatoes) y el público (TVmaze) ———
export const TOPS = [
  { key: 'peliculas', name: 'Las 100 mejores películas', icon: 'Trophy', blurb: 'Según la crítica: Metacritic y Rotten Tomatoes.' },
  { key: 'series', name: 'Las 100 mejores series', icon: 'Tv', blurb: 'Según la nota del público.' },
  { key: 'animacion', name: 'Las 100 mejores de animación', icon: 'Palette', blurb: 'De Disney y Pixar a Ghibli y el cine de autor.' },
].map((t) => ({ ...t, theme: 'auteur' }));

// ——— Continentes: cine y series de cada región del mundo ———
export const CONTINENTS = [
  { key: 'latinoamerica', name: 'Latinoamérica', icon: 'Sun', have: ['MX', 'AR', 'UY', 'BR', 'CL', 'CO'], more: ['Peru', 'Cuba', 'Venezuela', 'Bolivia', 'Paraguay', 'Ecuador', 'Guatemala', 'Dominican Republic', 'Puerto Rico', 'Costa Rica'] },
  { key: 'europa', name: 'Europa', icon: 'Landmark', have: ['FR', 'IT', 'ES', 'GB', 'DE', 'SE', 'DK', 'RU', 'PL', 'BE'], more: ['Portugal', 'Greece', 'Ireland', 'Netherlands', 'Norway', 'Finland', 'Hungary', 'Czech Republic', 'Romania', 'Austria'] },
  { key: 'asia', name: 'Asia', icon: 'Flower2', have: ['JP', 'KR', 'CN', 'HK', 'IN', 'IR', 'TW', 'TR'], more: ['Thailand', 'Philippines', 'Indonesia', 'Vietnam', 'Israel', 'Lebanon'] },
  { key: 'norteamerica', name: 'Norteamérica', icon: 'Mountain', have: ['US', 'CA'], more: [] },
  { key: 'africa', name: 'África', icon: 'Sunset', have: ['NG'], more: ['Egypt', 'South Africa', 'Senegal', 'Morocco', 'Mali', 'Burkina Faso', 'Tunisia', 'Algeria', 'Kenya', 'Ethiopia', 'Ghana', 'Cameroon'] },
  { key: 'oceania', name: 'Oceanía', icon: 'Shell', have: ['AU'], more: ['New Zealand', 'Fiji', 'Papua New Guinea'] },
].map((c) => ({ ...c, theme: 'auteur', blurb: `Películas y series de ${c.name}.` }));

// ——— Profesiones: películas y series según el oficio de sus protagonistas (categorías de Wikipedia) ———
export const JOBS = [
  { key: 'maestros', name: 'Maestros y profesores', icon: 'GraduationCap', cats: [['Films about educators', 1], ['Films set in schools', 0]] },
  { key: 'medicos', name: 'Médicos', icon: 'Stethoscope', cats: [['Medical-themed films', 1], ['Medical television series', 1]] },
  { key: 'enfermeria', name: 'Enfermeras y enfermeros', icon: 'HeartPulse', cats: [['Films about nurses', 1]] },
  { key: 'abogados', name: 'Abogados y jueces', icon: 'Scale', cats: [['Films about lawyers', 1], ['Television series about lawyers', 1], ['Legal television series', 1]] },
  { key: 'policias', name: 'Policías y detectives', icon: 'Siren', cats: [['Police films', 1], ['Police procedural television series', 1]] },
  { key: 'bomberos', name: 'Bomberos', icon: 'Flame', cats: [['Films about firefighting', 1]] },
  { key: 'periodistas', name: 'Periodistas', icon: 'Newspaper', cats: [['Films about journalists', 1], ['Television series about journalism', 0]] },
  { key: 'cocineros', name: 'Cocineros y chefs', icon: 'ChefHat', cats: [['Films about chefs', 1], ['Cooking television series', 0]] },
  { key: 'escritores', name: 'Escritores', icon: 'PenTool', cats: [['Films about writers', 1]] },
  { key: 'musicos', name: 'Músicos y cantantes', icon: 'Guitar', cats: [['Films about music and musicians', 0], ['Films about singers', 1]] },
  { key: 'actores-cine', name: 'Actores y cineastas', icon: 'Clapperboard', cats: [['Films about actors', 1], ['Films about filmmaking', 0]] },
  { key: 'cientificos', name: 'Científicos', icon: 'FlaskConical', cats: [['Films about scientists', 1], ['Films about mathematics', 0]] },
  { key: 'astronautas', name: 'Astronautas', icon: 'Rocket', cats: [['Films about astronauts', 0]] },
  { key: 'pilotos', name: 'Pilotos', icon: 'Plane', cats: [['Films about aviators', 1]] },
  { key: 'programadores', name: 'Hackers y programadores', icon: 'Code2', cats: [['Films about computer hacking', 0], ['Films about video games', 0]] },
  { key: 'psicologos', name: 'Psicólogos y psiquiatras', icon: 'Brain', cats: [['Films about psychiatry', 1]] },
  { key: 'arquitectos', name: 'Arquitectos e ingenieros', icon: 'Ruler', cats: [['Films about architects', 1], ['Films about engineers', 0]] },
  { key: 'artistas', name: 'Pintores y fotógrafos', icon: 'Brush', cats: [['Films about artists', 1], ['Films about painters', 1], ['Films about photographers', 0]] },
  { key: 'empresarios', name: 'Empresarios', icon: 'Briefcase', cats: [['Films about businesspeople', 1]] },
  { key: 'politicos', name: 'Políticos', icon: 'Vote', cats: [['Films about politicians', 1]] },
  { key: 'campo', name: 'Gente de campo', icon: 'Tractor', cats: [['Films about farmers', 1]] },
  { key: 'veterinarios', name: 'Veterinarios', icon: 'PawPrint', cats: [['Films about veterinarians', 0]] },
  { key: 'bibliotecarios', name: 'Bibliotecarios', icon: 'BookMarked', cats: [['Films about librarians', 0]] },
  { key: 'religiosos', name: 'Curas y monjas', icon: 'Church', cats: [['Films about Catholic priests', 0], ['Films about nuns', 1]] },
  { key: 'camioneros', name: 'Camioneros y taxistas', icon: 'Truck', cats: [['Trucker films', 1], ['Films about taxis', 1]] },
  { key: 'circo', name: 'Gente de circo', icon: 'Tent', cats: [['Circus films', 1], ['Films about clowns', 0]] },
  { key: 'dentistas', name: 'Dentistas', icon: 'Smile', cats: [['Films about dentistry', 0]] },
  { key: 'futbolistas', name: 'Futbolistas', icon: 'Trophy', cats: [['Association football films', 1], ['Films about the FIFA World Cup', 1]] },
  { key: 'espias', name: 'Espías', icon: 'Crosshair', cats: [['Spy films', 1]] },
].map((j) => ({ ...j, theme: 'auteur', blurb: `Películas y series protagonizadas por ${j.name.toLowerCase()}.` }));

// ——— Creencias ———
const NO_BELIEF = /critical|Devil|Antichrist|apocalyptic|live video|Nunsploitation|jihadism|Islamophobia|antisemitism|massacre|violence|human sacrifice|navigational|Mountain Meadows|Inquisition/i;
export const BELIEFS = [
  { key: 'cristianas', name: 'Cristianas', icon: 'Church', theme: 'templo', blurb: 'Cine cristiano, de fe y de valores, y series de temática cristiana.', cats: [['Films about Christianity', 1], ['Christian animation', 1], ['Mormon cinema', 0], ['Television series about Christianity', 0]], wd: ['Christian film'], skip: NO_BELIEF },
  { key: 'jesus', name: 'La vida de Jesús', icon: 'Cross', theme: 'templo', blurb: 'Natividad, Pasión y Resurrección en el cine.', cats: [['Portrayals of Jesus in film', 2]], wd: ['Jesus', 'Nativity of Jesus', 'Passion of Jesus'], skip: NO_BELIEF },
  { key: 'biblia', name: 'Historias de la Biblia', icon: 'BookHeart', theme: 'templo', blurb: 'Moisés, David, Noé, los Evangelios…', cats: [['Films based on the Bible', 2]], wd: ['biblical film', 'Bible'], skip: NO_BELIEF },
  { key: 'catolicas', name: 'Católicas', icon: 'Church', theme: 'templo', blurb: 'Santos, sacerdotes, monjas y papas.', cats: [['Films about Catholicism', 1], ['Films about Christian saints', 1]], wd: ['Catholic Church'], skip: NO_BELIEF },
  { key: 'angeles', name: 'Ángeles y milagros', icon: 'Feather', theme: 'espiritual', blurb: 'Ángeles de la guarda, milagros y segundas oportunidades.', cats: [['Films about angels', 0], ['Films about miracles', 0]], wd: ['angel', 'miracle'], skip: /Crow|Prophecy/ },
  { key: 'judias', name: 'Judías', icon: 'Star', theme: 'sinagoga', blurb: 'Tradición, historia y cultura judía.', cats: [['Films about Jews and Judaism', 0], ['Films about bar and bat mitzvahs', 0], ['Films based on the Hebrew Bible', 0], ['Films about Orthodox Jews', 0], ['Films based on Jewish folklore', 0], ['Television series about Jews and Judaism', 0]], wd: ['Judaism'], skip: NO_BELIEF },
  { key: 'budistas', name: 'Budistas', icon: 'Flower2', theme: 'zen', blurb: 'Monasterios, maestros y el camino del Buda.', cats: [['Films about Buddhism', 1], ['Television series about Buddhism', 0]], wd: ['Buddhism'], skip: NO_BELIEF },
  { key: 'islamicas', name: 'Islámicas', icon: 'MoonStar', theme: 'mezquita', blurb: 'El profeta, el Corán, la peregrinación y la vida musulmana.', cats: [['Films about Islam', 0], ['Films about the hajj', 0], ['Films based on the Quran', 0], ['Films about Muhammad', 0], ['Animated films about Islam', 0], ['Television series about Islam', 0]], wd: ['Islam'], skip: NO_BELIEF },
  { key: 'hindues', name: 'Hindúes', icon: 'Sun', theme: 'mandir', blurb: 'Mitología, devoción, el Ramayana y el Mahabharata.', cats: [['Films about Hinduism', 0], ['Hindu mythological films', 1], ['Hindu devotional films', 0]], wd: ['Hinduism', 'Hindu mythology'], skip: NO_BELIEF },
  { key: 'espiritualidad', name: 'Fe y espiritualidad', icon: 'Sprout', theme: 'espiritual', blurb: 'Búsqueda interior, reencarnación y otras creencias.', cats: [['Films about spirituality', 0], ['Films about religion', 0], ['Films about reincarnation', 0], ['Films about Sikhism', 0]], wd: ['spirituality'], skip: NO_BELIEF },
];

// ——— Estados de ánimo ———
export const MOODS_ROOMS = [
  { key: 'reir', name: 'Para reírme', icon: 'Laugh', theme: 'era-1950', blurb: 'Comedias y series para pasarlo bien.' },
  { key: 'emocionarme', name: 'Para emocionarme', icon: 'Heart', theme: 'sanvalentin', blurb: 'Historias que te tocan el corazón.' },
  { key: 'adrenalina', name: 'Adrenalina', icon: 'Zap', theme: 'era-1980', blurb: 'Acción y aventura sin respiro.' },
  { key: 'miedo', name: 'Pasar miedo', icon: 'Ghost', theme: 'halloween', blurb: 'Terror para ver con la luz apagada.' },
  { key: 'tension', name: 'Tensión y misterio', icon: 'Siren', theme: 'era-1940', blurb: 'Suspense, crimen e intriga.' },
  { key: 'pensar', name: 'Que me haga pensar', icon: 'Brain', theme: 'tarkovsky', blurb: 'Documentales, historia y cine que deja pensando.' },
  { key: 'sonar', name: 'Soñar despierto', icon: 'Orbit', theme: 'era-2020', blurb: 'Fantasía y ciencia ficción.' },
  { key: 'relajarme', name: 'Para relajarme', icon: 'Smile', theme: 'pascua', blurb: 'Animación, familia y música para desconectar.' },
  { key: 'romance', name: 'Romántico', icon: 'Heart', theme: 'sanvalentin', blurb: 'Amor en todas sus formas.' },
  { key: 'nostalgia', name: 'Nostalgia', icon: 'Video', theme: 'era-1990', blurb: 'Lo que veías en los 80 y los 90.' },
];

// ——— Duración, temporadas y sagas ———
export const FORMATS = [
  { key: 'peli-corta', name: 'Películas cortas', title: 'Menos de 90 minutos', icon: 'Timer', theme: 'era-2010', blurb: 'Para cuando hay poco tiempo.' },
  { key: 'peli-estandar', name: 'Duración clásica', title: 'De 90 a 120 minutos', icon: 'Clock', theme: 'era-1990', blurb: 'Ni corta ni larga.' },
  { key: 'peli-larga', name: 'Películas largas', title: 'De 2 a 2 horas y media', icon: 'Hourglass', theme: 'era-1970', blurb: 'Para una buena sesión de cine.' },
  { key: 'peli-epica', name: 'Épicas', title: 'Más de 2 horas y media', icon: 'Mountain', theme: 'gala', blurb: 'Grandes epopeyas para tarde de domingo.' },
  { key: 'miniseries', name: 'Miniseries', title: 'Una sola temporada', icon: 'Tv', theme: 'era-2010', blurb: 'Empiezan y terminan.' },
  { key: 'series-cortas', name: 'Series cortas', title: 'De 2 a 4 temporadas', icon: 'Tv', theme: 'era-2000', blurb: 'Fáciles de terminar.' },
  { key: 'series-largas', name: 'Series largas', title: '7 temporadas o más', icon: 'Library', theme: 'era-1990', blurb: 'Para quedarte a vivir.' },
  { key: 'caps-cortos', name: 'Capítulos cortos', title: 'Media hora o menos', icon: 'Timer', theme: 'era-1950', blurb: 'Un capítulo en cualquier rato.' },
  { key: 'caps-largos', name: 'Capítulos largos', title: '50 minutos o más', icon: 'Clock', theme: 'era-1940', blurb: 'Capítulos como películas.' },
  { key: 'trilogias', name: 'Trilogías', title: 'Sagas de 3 películas', icon: 'Film', theme: 'studio', blurb: 'Tres películas, una historia.' },
  { key: 'sagas', name: 'Sagas', title: 'De 4 a 6 películas', icon: 'Clapperboard', theme: 'spielberg', blurb: 'Sagas en orden, de la primera a la última.' },
  { key: 'sagas-largas', name: 'Sagas largas', title: '7 películas o más', icon: 'Crown', theme: 'scifi', blurb: 'Las grandes franquicias.' },
];

// ——— Series (TVMaze) ———
export const SERIES_ROOMS = [
  { key: 'populares', name: 'Las más vistas', icon: 'Flame', theme: 'era-2010', match: {} },
  { key: 'drama', name: 'Drama', icon: 'Drama', theme: 'era-2000', match: { genres: ['Drama'] } },
  { key: 'comedia', name: 'Comedia', icon: 'Laugh', theme: 'era-1950', match: { genres: ['Comedy'] } },
  { key: 'crimen', name: 'Crimen y policiacas', icon: 'Siren', theme: 'era-1940', match: { genres: ['Crime'] } },
  { key: 'suspense', name: 'Suspense y misterio', icon: 'Fingerprint', theme: 'thriller', match: { genres: ['Thriller', 'Mystery'] } },
  { key: 'scifi', name: 'Ciencia ficción', icon: 'Rocket', theme: 'scifi', match: { genres: ['Science-Fiction'] } },
  { key: 'fantasia', name: 'Fantasía', icon: 'Wand2', theme: 'fantasy', match: { genres: ['Fantasy'] } },
  { key: 'terror', name: 'Terror y sobrenatural', icon: 'Ghost', theme: 'horror', match: { genres: ['Horror', 'Supernatural'] } },
  { key: 'accion', name: 'Acción y aventura', icon: 'Zap', theme: 'era-1980', match: { genres: ['Action', 'Adventure'] } },
  { key: 'romance', name: 'Romance', icon: 'Heart', theme: 'sanvalentin', match: { genres: ['Romance'] } },
  { key: 'anime', name: 'Anime', icon: 'Sparkles', theme: 'miyazaki', match: { genres: ['Anime'] } },
  { key: 'animacion', name: 'Animación', icon: 'Palette', theme: 'animation', match: { types: ['Animation'], notLang: ['Japanese'] } },
  { key: 'infantiles', name: 'Infantiles y familia', icon: 'Baby', theme: 'family', match: { genres: ['Children', 'Family'] } },
  { key: 'medicas', name: 'Médicas y legales', icon: 'Shield', theme: 'era-2000', match: { genres: ['Medical', 'Legal'] } },
  { key: 'historia', name: 'Históricas y bélicas', icon: 'Landmark', theme: 'history', match: { genres: ['History', 'War'] } },
  { key: 'espionaje', name: 'Espías', icon: 'KeyRound', theme: 'era-1960', match: { genres: ['Espionage'] } },
  { key: 'documentales', name: 'Documentales', icon: 'Globe2', theme: 'documentary', match: { types: ['Documentary'] } },
  { key: 'realities', name: 'Realities y concursos', icon: 'Tv', theme: 'era-2010', match: { types: ['Reality', 'Game Show'] } },
  { key: 'espanol', name: 'Series en español', icon: 'Languages', theme: 'almodovar', match: { lang: ['Spanish'] } },
  { key: 'coreanas', name: 'Series coreanas', icon: 'Languages', theme: 'thriller', match: { lang: ['Korean'] } },
  { key: 'japonesas', name: 'Series japonesas', icon: 'Languages', theme: 'kurosawa', match: { lang: ['Japanese'], types: ['Scripted'] } },
  { key: 'turcas', name: 'Series turcas', icon: 'Languages', theme: 'mezquita', match: { lang: ['Turkish'] } },
];

// País de cada director y actor, para ordenar sus estanterías por cinematografía
export const PERSON_COUNTRY = {
  'Stanley Kubrick': 'Estados Unidos', 'Alfred Hitchcock': 'Reino Unido', 'David Lynch': 'Estados Unidos', 'Akira Kurosawa': 'Japón', 'Federico Fellini': 'Italia', 'Andrei Tarkovsky': 'Rusia', 'Ingmar Bergman': 'Suecia', 'Wes Anderson': 'Estados Unidos',
  'Quentin Tarantino': 'Estados Unidos', 'Wong Kar-wai': 'Hong Kong', 'Christopher Nolan': 'Reino Unido', 'Steven Spielberg': 'Estados Unidos', 'Martin Scorsese': 'Estados Unidos', 'Francis Ford Coppola': 'Estados Unidos', 'Hayao Miyazaki': 'Japón', 'Pedro Almodóvar': 'España',
  'Charlie Chaplin': 'Reino Unido', 'Sergio Leone': 'Italia', 'Tim Burton': 'Estados Unidos', 'Guillermo del Toro': 'México', 'Denis Villeneuve': 'Canadá', 'David Fincher': 'Estados Unidos', 'Billy Wilder': 'Estados Unidos', 'Orson Welles': 'Estados Unidos',
  'Jean-Luc Godard': 'Francia', 'François Truffaut': 'Francia', 'Luis Buñuel': 'España', 'Agnès Varda': 'Francia', 'Yasujirō Ozu': 'Japón', 'Fritz Lang': 'Alemania', 'F. W. Murnau': 'Alemania', 'Sergei Eisenstein': 'Rusia',
  'John Ford': 'Estados Unidos', 'Howard Hawks': 'Estados Unidos', 'Michelangelo Antonioni': 'Italia', 'Pier Paolo Pasolini': 'Italia', 'Bong Joon-ho': 'Corea del Sur', 'Park Chan-wook': 'Corea del Sur', 'Ridley Scott': 'Reino Unido', 'James Cameron': 'Canadá',
  'Brian De Palma': 'Estados Unidos', 'John Carpenter': 'Estados Unidos', 'Sofia Coppola': 'Estados Unidos', 'Paul Thomas Anderson': 'Estados Unidos', 'Joel Coen': 'Estados Unidos', 'Alejandro González Iñárritu': 'México', 'Alfonso Cuarón': 'México', 'Lars von Trier': 'Dinamarca',
  'Krzysztof Kieślowski': 'Polonia', 'Satyajit Ray': 'India', 'Abbas Kiarostami': 'Irán', 'Céline Sciamma': 'Francia', 'Greta Gerwig': 'Estados Unidos', 'Jordan Peele': 'Estados Unidos', 'Hirokazu Kore-eda': 'Japón', 'Jim Jarmusch': 'Estados Unidos',
  'Spike Lee': 'Estados Unidos', 'George Lucas': 'Estados Unidos', 'Robert Zemeckis': 'Estados Unidos', 'Sam Raimi': 'Estados Unidos',
  'Marlon Brando': 'Estados Unidos', 'Al Pacino': 'Estados Unidos', 'Robert De Niro': 'Estados Unidos', 'Meryl Streep': 'Estados Unidos', 'Jack Nicholson': 'Estados Unidos', 'Audrey Hepburn': 'Reino Unido', 'Marilyn Monroe': 'Estados Unidos', 'Humphrey Bogart': 'Estados Unidos',
  'Cary Grant': 'Reino Unido', 'Katharine Hepburn': 'Estados Unidos', 'Bette Davis': 'Estados Unidos', 'James Stewart': 'Estados Unidos', 'Ingrid Bergman': 'Suecia', 'Toshiro Mifune': 'Japón', 'Marcello Mastroianni': 'Italia', 'Sophia Loren': 'Italia',
  'Catherine Deneuve': 'Francia', 'Alain Delon': 'Francia', 'Clint Eastwood': 'Estados Unidos', 'Paul Newman': 'Estados Unidos', 'Dustin Hoffman': 'Estados Unidos', 'Harrison Ford': 'Estados Unidos', 'Sigourney Weaver': 'Estados Unidos', 'Tom Hanks': 'Estados Unidos',
  'Denzel Washington': 'Estados Unidos', 'Leonardo DiCaprio': 'Estados Unidos', 'Cate Blanchett': 'Australia', 'Daniel Day-Lewis': 'Reino Unido', 'Joaquin Phoenix': 'Estados Unidos', 'Tilda Swinton': 'Reino Unido', 'Isabelle Huppert': 'Francia',
  'Penélope Cruz': 'España', 'Javier Bardem': 'España', 'Ricardo Darín': 'Argentina', 'Gael García Bernal': 'México', 'Song Kang-ho': 'Corea del Sur', 'Tony Leung Chiu-wai': 'Hong Kong', 'Maggie Cheung': 'Hong Kong',
  'Keanu Reeves': 'Canadá', 'Brad Pitt': 'Estados Unidos', 'Natalie Portman': 'Estados Unidos', 'Scarlett Johansson': 'Estados Unidos', 'Tom Cruise': 'Estados Unidos', 'Christian Bale': 'Reino Unido', 'Frances McDormand': 'Estados Unidos',
  'Anthony Hopkins': 'Reino Unido', 'Jodie Foster': 'Estados Unidos', 'Charlize Theron': 'Sudáfrica', 'Cillian Murphy': 'Irlanda', 'Emma Stone': 'Estados Unidos', 'Ryan Gosling': 'Canadá', 'Zendaya': 'Estados Unidos', 'Timothée Chalamet': 'Estados Unidos',
  'Margot Robbie': 'Australia', 'Florence Pugh': 'Reino Unido', 'Robert Pattinson': 'Reino Unido', 'Mads Mikkelsen': 'Dinamarca', 'Bruce Lee': 'Hong Kong', 'Jackie Chan': 'Hong Kong', 'Buster Keaton': 'Estados Unidos',
};

// ——— Más autores, intérpretes y productoras (se suman sin repetir) ———
export const WOMEN_DIRECTORS = ['Agnès Varda', 'Chantal Akerman', 'Kathryn Bigelow', 'Jane Campion', 'Lucrecia Martel', 'María Luisa Bemberg', 'Claire Denis', 'Andrea Arnold',
  'Chloé Zhao', 'Ava DuVernay', 'Mati Diop', 'Kelly Reichardt', 'Lynne Ramsay', 'Isabel Coixet', 'Icíar Bollaín', 'Alice Rohrwacher', 'Mia Hansen-Løve', 'Julia Ducournau',
  'Agnieszka Holland', 'Lina Wertmüller', 'Larisa Shepitko', 'Kinuyo Tanaka', 'Ida Lupino', 'Dorothy Arzner', 'Alice Guy-Blaché', 'Nora Ephron', 'Penny Marshall',
  'Sofia Coppola', 'Greta Gerwig', 'Céline Sciamma', 'Carla Simón', 'Celine Song', 'Justine Triet', 'Emerald Fennell', 'Patty Jenkins', 'Lucía Puenzo', 'Dominga Sotomayor', 'Natalia Beristáin'];
const MORE_DIRECTORS = ['Pedro Almodóvar', 'Luis Buñuel', 'Carlos Saura', 'Víctor Erice', 'Juan José Campanella', 'Damián Szifron', 'Fabián Bielinsky', 'Leonardo Favio', 'Adolfo Aristarain',
  'Pablo Trapero', 'Martin Scorsese', 'Francis Ford Coppola', 'Billy Wilder', 'Orson Welles', 'Jean-Luc Godard', 'François Truffaut', 'Éric Rohmer', 'Jacques Tati', 'Robert Bresson',
  'Yasujirō Ozu', 'Kenji Mizoguchi', 'Hayao Miyazaki', 'Isao Takahata', 'Satoshi Kon', 'Mamoru Hosoda', 'Makoto Shinkai', 'Takeshi Kitano', 'Zhang Yimou', 'Hou Hsiao-hsien', 'Edward Yang',
  'Apichatpong Weerasethakul', 'Asghar Farhadi', 'Jafar Panahi', 'Yorgos Lanthimos', 'Ruben Östlund', 'Michael Haneke', 'Wim Wenders', 'Werner Herzog', 'Rainer Werner Fassbinder', 'Fritz Lang',
  'F. W. Murnau', 'Sergei Eisenstein', 'Andrzej Wajda', 'Roman Polanski', 'Miloš Forman', 'Emir Kusturica', 'Theo Angelopoulos', 'Paolo Sorrentino', 'Luca Guadagnino', 'Nanni Moretti',
  'Vittorio De Sica', 'Roberto Rossellini', 'Luchino Visconti', 'Ken Loach', 'Mike Leigh', 'Danny Boyle', 'Edgar Wright', 'Steve McQueen', 'Ari Aster', 'Robert Eggers', 'Denis Villeneuve',
  'David Cronenberg', 'Terrence Malick', 'Richard Linklater', 'Darren Aronofsky', 'Spike Jonze', 'Michael Mann', 'John Hughes', 'Rob Reiner', 'Clint Eastwood', 'Sidney Lumet', 'Frank Capra',
  'Ernst Lubitsch', 'Preston Sturges', 'Douglas Sirk', 'Nicholas Ray', 'Elia Kazan', 'Mel Brooks', 'Hal Ashby', 'Sam Peckinpah', 'Tobe Hooper', 'Wes Craven', 'George A. Romero',
  'Dario Argento', 'Mario Bava', 'Ryan Coogler', 'Barry Jenkins', 'Damien Chazelle', 'Taika Waititi', 'Peter Jackson', 'George Miller', 'Baz Luhrmann', 'Lee Chang-dong', 'Na Hong-jin',
  'Johnnie To', 'John Woo', 'Tsui Hark', 'Ang Lee', 'Guru Dutt', 'Mani Ratnam', 'Ousmane Sembène', 'Glauber Rocha', 'Walter Salles', 'Fernando Meirelles', 'Kleber Mendonça Filho',
  'Arturo Ripstein', 'Carlos Reygadas', 'Pablo Larraín', 'Raúl Ruiz', 'Alejandro Jodorowsky', 'Álex de la Iglesia', 'Alejandro Amenábar', 'J. A. Bayona', 'Rodrigo Sorogoyen',
  'Fernando Trueba', 'Luis García Berlanga', 'David Fincher', 'Buster Keaton', 'Harold Lloyd', 'Jacques Demy', 'Jean Renoir', 'Marcel Carné', 'Jean-Pierre Melville', 'Henri-Georges Clouzot',
  'Sergio Corbucci', 'Pier Paolo Pasolini', 'Bernardo Bertolucci', 'Ettore Scola', 'Mario Monicelli', 'Ridley Scott', 'Tony Scott', 'Jim Henson', 'Henry Selick', 'Don Bluth'];
const MORE_ACTORS = ['Guillermo Francella', 'Norma Aleandro', 'Cecilia Roth', 'Antonio Banderas', 'Carmen Maura', 'Diego Luna', 'Salma Hayek', 'María Félix', 'Pedro Infante', 'Jorge Negrete',
  'Mario Moreno', 'Dolores del Río', 'Libertad Lamarque', 'Niní Marshall', 'Tita Merello', 'Luis Sandrini', 'China Zorrilla', 'Héctor Alterio', 'Federico Luppi', 'Leonardo Sbaraglia',
  'Fernando Rey', 'Paco Rabal', 'Ángela Molina', 'Maribel Verdú', 'Luis Tosar', 'Antonio de la Torre', 'Eva Longoria', 'Úrsula Corberó', 'Ana de Armas', 'Pedro Pascal', 'Oscar Isaac',
  'Morgan Freeman', 'Nicole Kidman', 'Julia Roberts', 'Viola Davis', 'Gene Kelly', 'Fred Astaire', 'Charlie Chaplin', 'Greta Garbo', 'Marlene Dietrich', 'Grace Kelly', 'Elizabeth Taylor',
  'Vivien Leigh', 'Judy Garland', 'Gena Rowlands', 'Juliette Binoche', 'Jean-Paul Belmondo', 'Monica Vitti', 'Anna Magnani', 'Liv Ullmann', 'Max von Sydow', 'Gong Li', 'Chow Yun-fat',
  'Tatsuya Nakadai', 'Setsuko Hara', 'Shah Rukh Khan', 'Amitabh Bachchan', 'Michelle Yeoh', 'Ke Huy Quan', 'Jamie Lee Curtis', "Lupita Nyong'o", 'Mahershala Ali', 'Daniel Kaluuya',
  'Austin Butler', 'Anya Taylor-Joy', 'Paul Mescal', 'Saoirse Ronan', 'Adam Driver', 'Jessica Chastain', 'Amy Adams', 'Kate Winslet', 'Julianne Moore', 'Sandra Bullock', 'Meg Ryan',
  'Robin Williams', 'Jim Carrey', 'Bill Murray', 'Steve Carell', 'Jack Lemmon', 'Walter Matthau', 'Peter Sellers', 'Gérard Depardieu', 'Marion Cotillard', 'Léa Seydoux', 'Vincent Cassel',
  'Sean Connery', 'Michael Caine', 'Gary Oldman', 'Ralph Fiennes', 'Judi Dench', 'Helen Mirren', 'Olivia Colman', 'Emma Thompson', 'Hugh Grant', 'Ewan McGregor', 'Samuel L. Jackson',
  'Uma Thurman', 'John Travolta', 'Bruce Willis', 'Arnold Schwarzenegger', 'Sylvester Stallone', 'Mel Gibson', 'Kevin Costner', 'Johnny Depp', 'Will Smith', 'Matt Damon', 'Ben Affleck',
  'Edward Norton', 'Jake Gyllenhaal', 'Hugh Jackman', 'Chris Hemsworth', 'Robert Downey Jr.', 'Heath Ledger', 'Philip Seymour Hoffman', 'Willem Dafoe', 'Steve Buscemi', 'Toni Collette'];
const MORE_STUDIOS = ['Lionsgate', 'DreamWorks Pictures', 'Touchstone Pictures', 'Castle Rock Entertainment', 'Participant', 'Amazon MGM Studios', 'Apple Studios', 'HBO Films', 'Netflix',
  'Toei Animation', 'Madhouse', 'Kyoto Animation', 'Aniplex', 'Mubi', 'Janus Films', 'Filmax', 'Telecinco Cinema', 'Atresmedia Cine', 'Patagonik Film Group', 'Videocine', 'Wild Bunch',
  'Constantin Film', 'CJ Entertainment', 'Showbox', 'Dharma Productions', 'Yash Raj Films', 'Sony Pictures Classics', 'The Weinstein Company', 'Summit Entertainment', 'Bad Robot Productions',
  'Cartoon Saloon', 'Illumination', 'Blue Sky Studios', 'Sony Pictures Animation', 'Warner Bros. Animation', 'Focus Features', 'Searchlight Pictures', 'Studio Ponoc',
  'Production I.G', 'Studio Trigger', 'MAPPA', 'Ufotable', 'Marvel Studios', 'Walt Disney Animation Studios',
  'American International Pictures', 'New World Pictures', 'Republic Pictures', 'Monogram Pictures', 'Ealing Studios',
  'The Archers', 'Gainsborough Pictures', 'Rank Organisation', 'Titanus', 'Lux Film', 'UFA', 'Zentropa', 'Film4 Productions', 'BBC Film', 'Canal+', 'Arte France Cinéma'];
for (const n of [...WOMEN_DIRECTORS, ...MORE_DIRECTORS]) if (!DIRECTORS.some((d) => d.name === n)) DIRECTORS.push({ key: n, name: n, theme: 'auteur' });
for (const n of MORE_ACTORS) if (!ACTORS.some((d) => d.name === n)) ACTORS.push({ key: n, name: n, theme: 'star' });
for (const n of MORE_STUDIOS) if (!STUDIOS.some((d) => d.name === n)) STUDIOS.push({ key: n, name: n, theme: 'studio' });


// ——— Animación: por década, técnica, género, series y cortos ———
const AD = [1910, 1920, 1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];
export const ANIM = [
  ...AD.map((d) => ({ key: `d${d}`, g: 'Por década', name: `Años ${String(d).slice(2)}`, title: `Animación de los años ${String(d).slice(2)}`, icon: 'CalendarDays', f: { animated: true, from: d, to: d + 9 } })),
  { key: 'tradicional', g: 'Por técnica', name: 'Dibujada a mano', icon: 'PenLine', f: { tech: 'traditional animation' } },
  { key: 'computadora', g: 'Por técnica', name: 'Por computadora (3D)', icon: 'Laptop', f: { tech: 'computer animation' } },
  { key: 'plastilina', g: 'Por técnica', name: 'Plastilina', icon: 'Shell', f: { tech: 'clay animation' } },
  { key: 'stop-motion', g: 'Por técnica', name: 'Stop-motion y muñecos', icon: 'Clapperboard', f: { genre: 'puppet film' } },
  { key: 'recortes', g: 'Por técnica', name: 'Recortes', icon: 'Scissors', f: { tech: 'cutout animation' } },
  { key: 'rotoscopia', g: 'Por técnica', name: 'Rotoscopia', icon: 'Video', f: { tech: 'rotoscoping' } },
  { key: 'siluetas', g: 'Por técnica', name: 'Siluetas y sombras', icon: 'Moon', f: { tech: 'silhouette animation' } },
  { key: 'pintura', g: 'Por técnica', name: 'Pintura sobre vidrio', icon: 'Palette', f: { tech: 'paint-on-glass animation' } },
  { key: 'mixta', g: 'Por técnica', name: 'Imagen real y animación', icon: 'Film', f: { genre: 'live-action/animated film' } },
  { key: 'anime', g: 'Por estilo', name: 'Anime (películas)', icon: 'Sparkles', f: { genre: 'anime film' } },
  { key: 'adultos', g: 'Por estilo', name: 'Para adultos', icon: 'Moon', f: { genre: 'adult animated film' } },
  { key: 'documental', g: 'Por estilo', name: 'Documental animado', icon: 'Newspaper', f: { genre: 'animated documentary' } },
  { key: 'comedia', g: 'Por género', name: 'Comedia', icon: 'Laugh', f: { genre: 'animated film', genre2: 'comedy film' } },
  { key: 'aventura', g: 'Por género', name: 'Aventura', icon: 'Compass', f: { genre: 'animated film', genre2: 'adventure film' } },
  { key: 'fantasia', g: 'Por género', name: 'Fantasía', icon: 'Wand2', f: { genre: 'animated film', genre2: 'fantasy film' } },
  { key: 'scifi', g: 'Por género', name: 'Ciencia ficción', icon: 'Rocket', f: { genre: 'animated film', genre2: 'science fiction film' } },
  { key: 'musical', g: 'Por género', name: 'Musicales', icon: 'Music', f: { genre: 'animated film', genre2: 'musical film' } },
  { key: 'familia', g: 'Por género', name: 'Para toda la familia', icon: 'Baby', f: { genre: 'animated film', genre2: 'family film' } },
  { key: 'drama', g: 'Por género', name: 'Drama', icon: 'Drama', f: { genre: 'animated film', genre2: 'drama film' } },
  { key: 'terror', g: 'Por género', name: 'Terror', icon: 'Ghost', f: { genre: 'animated film', genre2: 'horror film' } },
  { key: 'series-anime', g: 'Series y cortos', name: 'Series de anime', icon: 'Sparkles', alias: ['series', 'anime'] },
  { key: 'series-animadas', g: 'Series y cortos', name: 'Series animadas', icon: 'Tv', alias: ['series', 'animacion'] },
  { key: 'series-infantiles', g: 'Series y cortos', name: 'Series infantiles', icon: 'Baby', alias: ['series', 'infantiles'] },
  { key: 'cortos', g: 'Series y cortos', name: 'Cortos animados', icon: 'Scissors', f: { genre: 'animated short film' } },
  { key: 'cortos-gratis', g: 'Series y cortos', name: 'Dibujos clásicos gratis', icon: 'Film', alias: ['free', 'cortos'] },
].map((a) => ({ ...a, theme: 'animation' }));

// ——— Dibujos animados por canal y estudio (repisas de cada casa de dibujos) ———
export const TOONS = [
  { key: 'c-nickelodeon', name: 'Nickelodeon', q: ['Q154958', 'Q570910', 'Q2625212'], blurb: 'Bob Esponja, Rugrats, Hey Arnold!, Avatar…' },
  { key: 'c-cartoon-network', name: 'Cartoon Network', q: ['Q708290', 'Q858803'], blurb: 'Las Chicas Superpoderosas, Dexter, Hora de Aventura…' },
  { key: 'c-disney-channel', name: 'Disney Channel y Disney TV', q: ['Q178837', 'Q1368786', 'Q1392453', 'Q3030381'], blurb: 'Phineas y Ferb, Gravity Falls, Kim Possible…' },
  { key: 'c-disney', name: 'Clásicos Disney', q: ['Q1047410'], blurb: 'De Blancanieves a Frozen: los largometrajes animados de Disney.' },
  { key: 'c-pixar', name: 'Pixar', q: ['Q127552'], blurb: 'Toy Story, Up, Intensa-Mente, Coco…' },
  { key: 'c-dreamworks', name: 'DreamWorks Animation', q: ['Q500088', 'Q96376624'], blurb: 'Shrek, Madagascar, Kung Fu Panda…' },
  { key: 'c-hanna-barbera', name: 'Hanna-Barbera', q: ['Q736464'], blurb: 'Los Picapiedra, Scooby-Doo, Don Gato, Los Supersónicos…' },
  { key: 'c-warner', name: 'Warner Bros. y Looney Tunes', q: ['Q13416804', 'Q384930'], blurb: 'Bugs Bunny, Animaniacs, Batman: la serie animada…' },
  { key: 'c-fleischer', name: 'Fleischer y Famous Studios', q: ['Q1427842', 'Q3066286'], blurb: 'Betty Boop, Popeye y el Superman de los años 40.' },
  { key: 'c-jetix', name: 'Jetix y Fox Kids', q: ['Q156073', 'Q5930877', 'Q626178'], blurb: 'Power Rangers, Digimon, Las Tortugas Ninja, Spider-Man…' },
  { key: 'c-disney-xd', name: 'Disney XD y Toon Disney', q: ['Q1858139', 'Q313173'], blurb: 'Phineas y Ferb, Gravity Falls, Star contra las fuerzas del mal…' },
  { key: 'c-disney-junior', name: 'Disney Junior y Playhouse Disney', q: ['Q313621', 'Q3299645', 'Q170149'], blurb: 'La casa de Mickey Mouse, Doc McStuffins, Bluey…' },
  { key: 'c-discovery-kids', name: 'Discovery Kids', q: ['Q565847', 'Q5281934'], blurb: 'Peppa, Bob el constructor, Doki, Hi-5…' },
  { key: 'c-kids-wb', name: "Kids' WB", q: ['Q2711972'], blurb: 'Pokémon, Batman del futuro, Xiaolin Showdown…' },
  { key: 'c-mgm', name: 'MGM: Tom y Jerry y Tex Avery', q: ['Q3567087'], blurb: 'Tom y Jerry, Droopy y los cortos de Tex Avery.' },
  { key: 'c-klasky', name: 'Klasky Csupo', q: ['Q1744498'], blurb: 'Rugrats, Los Thornberrys, Aaahh!!! Monstruos…' },
  { key: 'c-aardman', name: 'Aardman', q: ['Q301092'], blurb: 'Wallace y Gromit, Pollitos en fuga, Shaun el cordero…' },
  { key: 'c-blue-sky', name: 'Blue Sky', q: ['Q885885'], blurb: 'La era de hielo, Río, Robots…' },
  { key: 'c-sony-anim', name: 'Sony Pictures Animation', q: ['Q1416835'], blurb: 'Spider-Verse, Hotel Transylvania, Lluvia de hamburguesas…' },
  { key: 'c-cartoon-saloon', name: 'Cartoon Saloon', q: ['Q2940649'], blurb: 'El secreto de Kells, La canción del mar, Wolfwalkers.' },
  { key: 'c-netflix-anim', name: 'Netflix Animation', q: ['Q104414180'], blurb: 'Klaus, Pinocho de Guillermo del Toro, Las guerreras K-pop…' },
  { key: 'c-kyoani', name: 'Kyoto Animation', q: ['Q877325'], blurb: 'A Silent Voice, Violet Evergarden, K-On!…' },
  { key: 'c-pierrot', name: 'Studio Pierrot', q: ['Q611346'], blurb: 'Naruto, Bleach, Yu Yu Hakusho…' },
  { key: 'c-ghibli', name: 'Studio Ghibli', q: ['Q182950'], blurb: 'Totoro, El viaje de Chihiro, La princesa Mononoke…' },
  { key: 'c-toei', name: 'Toei Animation', q: ['Q730179'], blurb: 'Dragon Ball, Sailor Moon, Los Caballeros del Zodiaco…' },
  { key: 'c-nelvana', name: 'Nelvana', q: ['Q428457'], blurb: 'Franklin, Babar, Beyblade…' },
].map((t) => ({ ...t, g: 'Canales y estudios', icon: 'Tv', theme: 'animation' }));

// ——— Sagas (se cargan al abrir la app desde seed/saga/index.json) ———
export const SAGAS = [];
let _sagasP;
export function loadSagas() {
  return (_sagasP ||= fetch('seed/saga/index.json').then((r) => (r.ok ? r.json() : [])).catch(() => []).then((l) => {
    if (!SAGAS.length) SAGAS.push(...l.map((x) => ({ key: x.key, name: x.name, icon: 'Film', theme: 'auteur', posters: x.posters, blurb: `${x.n} películas${x.from ? ` · ${x.from}${x.to && x.to !== x.from ? `–${x.to}` : ''}` : ''}, en orden` })));
    return SAGAS;
  }));
}

export const CATEGORIES = [
  { key: 'genre', name: 'Películas', icon: 'Film', desc: 'Películas por género: terror, comedia, sci-fi, western…', list: GENRES },
  { key: 'anim', name: 'Animación', icon: 'Palette', desc: 'Películas, series y cortos animados por canal, década, técnica y género.', list: [...TOONS, ...ANIM] },
  { key: 'series', name: 'Series', icon: 'Tv', desc: 'Series por género, idioma y tipo: drama, anime, coreanas…', list: SERIES_ROOMS },
  { key: 'year', name: 'Años', icon: 'CalendarDays', desc: 'Una estantería por cada año, de 1920 a hoy.', list: YEARS },
  { key: 'decade', name: 'Décadas', icon: 'Hourglass', desc: 'Del cinematógrafo al cine de hoy, sala por década.', list: DECADES },
  { key: 'director', name: 'Directores', icon: 'Clapperboard', desc: 'Salas ambientadas en el universo de cada autor.', list: DIRECTORS },
  { key: 'actor', name: 'Actores', icon: 'Star', desc: 'El paseo de la fama de cada intérprete.', list: ACTORS },
  { key: 'country', name: 'Países', icon: 'Globe', desc: 'Un viaje por las cinematografías del mundo.', list: COUNTRIES },
  { key: 'language', name: 'Idiomas', icon: 'Languages', desc: 'Escucha el cine en su versión original.', list: LANGUAGES },
  { key: 'award', name: 'Premios', icon: 'Trophy', desc: 'Ganadoras de Óscar, Cannes, Venecia, Berlín…', list: AWARDS },
  { key: 'studio', name: 'Productoras', icon: 'Building2', desc: 'Ghibli, A24, Hammer, MGM…', list: STUDIOS },
  { key: 'mood', name: 'Estados de ánimo', icon: 'Smile', desc: '¿Qué te apetece sentir? Reír, llorar, pasar miedo…', list: MOODS_ROOMS },
  { key: 'format', name: 'Duración y sagas', icon: 'Timer', desc: 'Por duración de la película, de los capítulos, temporadas y sagas.', list: FORMATS },
  { key: 'holiday', name: 'Fiestas', icon: 'Gift', desc: 'Navidad, Halloween, San Valentín… con películas y capítulos especiales.', list: HOLIDAYS },
  { key: 'saga', name: 'Sagas', icon: 'Film', desc: 'Harry Potter, Toy Story, Rápido y furioso… cada saga con sus películas en orden.', list: SAGAS },
  { key: 'corriente', name: 'Corrientes y movimientos', icon: 'Compass', desc: 'Nouvelle Vague, neorrealismo, expresionismo, Cinema Novo, nuevas olas de Asia y Latinoamérica… cada corriente con sus películas, autores y actores.', list: CORRIENTES.map((c) => ({ ...c, title: c.name, theme: 'auteur' })) },
  { key: 'top', name: 'Ranking', icon: 'Trophy', desc: 'Las 100 mejores películas, series y animación por puntuación.', list: TOPS },
  { key: 'continent', name: 'Continentes', icon: 'Earth', desc: 'Cine y series de Latinoamérica, Europa, Asia, África…', list: CONTINENTS },
  { key: 'job', name: 'Profesiones', icon: 'Briefcase', desc: 'Maestros, médicos, abogados, cocineros… cine según el oficio.', list: JOBS },
  { key: 'belief', name: 'Creencias', icon: 'Church', desc: 'Cine cristiano, bíblico, judío, budista, islámico, hindú…', list: BELIEFS },
];

export function findRoom(kind, key) {
  const cat = CATEGORIES.find((c) => c.key === kind);
  let def = cat?.list.find((x) => String(x.key) === String(key));
  if (!def) {
    if (kind === 'director') def = { key, name: key, theme: 'auteur' };
    else if (kind === 'actor' || kind === 'person') def = { key, name: key, theme: 'star' };
    else if (kind === 'studio') def = { key, name: key, theme: 'studio' };
    else if (kind === 'free') def = key === 'mi-videoteca' ? { key, name: 'Mi sala', title: 'Mi sala: lo que subiste y lo que elegiste', theme: 'personal' } : key === 'mudo-comedia' ? { key, name: 'Genios del cine mudo', title: 'Genios del cine mudo', theme: 'era-1920' } : key === 'ia' ? { key, name: 'Cine hecho con IA', title: 'Cine hecho con IA', theme: 'scifi' } : key === 'espanol' ? { key, name: 'Libres en español', title: 'Cine libre en español', theme: 'free' } : key === 'youtube' ? { key, name: 'Cine para ver ya', title: 'Cine para ver ya', theme: 'free' } : key === 'cortos-autor' ? { key, name: 'Cortos de autor', title: 'Cortos de autor', theme: 'free' } : key === 'cortos' ? { key, name: 'Cortos libres', title: 'Cortos y dibujos clásicos', theme: 'free' } : /^d\d{4}$/.test(key) ? { key, name: `Clásicos gratis de los ${key.slice(3)}`, title: `Clásicos gratis de los años ${key.slice(3)}`, theme: 'free' } : key === 'docs' ? { key, name: 'Documentales libres', title: 'Documentales para ver ya', theme: 'documentary' } : { key, name: 'Cinemateca libre', theme: 'free' };
    else if (kind === 'mine') def = { key, name: key === 'watchlist' ? 'Tus pendientes' : 'Tu colección', theme: 'personal' };
    else def = { key, name: key, theme: 'auteur' };
  }
  const theme = def.themeObj || themeFor(def.theme);
  return { kind, key: String(key), def, theme, title: def.title || def.name };
}

export const roomPath = (kind, key) => `#/sala/${kind}/${encodeURIComponent(key)}`;
export const themeCss = (kind, key) => findRoom(kind, key).theme.css;
export { THEMES };
