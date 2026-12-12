// Canales oficiales que pasan deporte en directo y gratis por YouTube. El horario lo arma scripts/tv-actual.mjs (cada dos horas).
// [id del canal, dirección, nombre, qué dan, 1 si relata partidos (la imagen es del estudio, no de la cancha)]
export const DEPORTES = [
  ['UC0jQd1_qQAT4an-dDaG1Sww', '@AUFoficial', 'AUF TV', 'Uruguay'],
  ['UClgFf9mS1mZI2D_vo-ZTpmQ', '@Libertadores', 'Libertadores', 'Fútbol'],
  ['UCw7eDYHnA-2PIr-qIldYeBQ', '@Sudamericana', 'Sudamericana', 'Fútbol'],
  ['UC72ZaBKI-Bo5fjmWEYonhJw', '@tycsports', 'TyC Sports', 'Relato y programas', 1],
  ['UCFmMw7yTuLTCuMhpZD5dVsg', '@ESPNFans', 'ESPN', 'Relato y programas', 1],
  ['UCqfCJBfrFSO4tZM1LNZTBFQ', '@clarosports', 'Claro Sports', 'Partidos y programas'],
  ['UC-2hhqBG5Su7s91_HmhaODQ', '@FoxDeportes', 'Fox Deportes', 'Liga saudí y lucha'],
  ['UCQc3SSO8WacZt3L0IQe08Pg', '@ligafutve', 'Liga FUTVE', 'Fútbol de Venezuela'],
  ['UCtwslQPB_xJfaFuZv0OETNw', '@KingsLeagueOfficial', 'Kings League', 'Fútbol 7'],
  ['UCtInrnU3QbWqFGsdKT1GZtg', '@FIBA', 'FIBA', 'Básquetbol'],
  ['UCE28rwYoaV7jvU6GVzdu_GQ', '@WorldRugby', 'World Rugby', 'Rugby'],
  ['UCmttizVeJHt-h6gS5TGoZdg', '@SudamericaRugby', 'Sudamérica Rugby', 'Rugby'],
  ['UCiormkBf3jm6mfb7k0yPbKA', '@ONEChampionship', 'ONE Championship', 'Artes marciales'],
  ['UChuLeaTGRcfzo0UjL-2qSbQ', '@wsl', 'World Surf League', 'Surf'],
  ['UCNMg6XDhRZI2QzL4pWOvP_w', '@volleyballworld', 'Volleyball World', 'Vóley'],
  ['UCQk7fWv15ChjMJLCRVmtApw', '@worldathletics', 'World Athletics', 'Atletismo'],
  // los que relatan los partidos en vivo
  ['UCm7HSve9w3PA7_C0VS_OeDw', '@Sport890ok', 'Sport 890', 'Relato · Uruguay', 1],
  ['UCmk22CFuAq2QDq_5ZbxdeWQ', '@ElEspectador810', 'El Espectador Deportes', 'Relato · Uruguay', 1],
  ['UCgLBmUFPO8JtZ1nPIBQGMlQ', '@somosazz', 'AZZ', 'Relato y reacción', 1],
  ['UCs1U5lRXvUJHn0CgXI6oXAw', '@radiolared', 'Radio La Red', 'Relato · Argentina', 1],
  ['UCsQkem-z6-0uHu5-9JBHmrQ', '@dsportsradio', 'DSports Radio', 'Relato · Argentina', 1],
  ['UC9ghrLcpy0FxDFssie-siwQ', '@picadotvok', 'Picado TV', 'Relato y programas', 1],
  ['UCTapFcyNk2zzc7LnPUjNNQA', '@CarruselDeportivo', 'Carrusel Deportivo', 'Relato · España', 1],
  ['UCMHb51gmuIuP8dVpsHr-uEw', '@TiempodeJuegoCOPE', 'Tiempo de Juego COPE', 'Relato · España', 1],
  ['UCTl3QQTvqHFjurroKxexy2Q', '@Olympics', 'Juegos Olímpicos', 'Polideportivo'],
];
export const CANAL_DEPORTES = 'partidos-vivo';
