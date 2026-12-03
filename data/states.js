/* Horas solares pico (HSP, h/día) por estado. Fuente: calcu.mx/calculadora-paneles-solares (consultada 2026-12-01),
   que atribuye a NASA POWER el promedio anual de irradiación global horizontal de las capitales, redondeado a 0.1.
   Son valores regionales en plano horizontal, no del sitio exacto. Verifica el tuyo en Global Solar Atlas o PVWatts. */
/* Cada renglón: [estado, HSP anual (h/día), latitud de la capital (°N)]. Las latitudes son las de la ciudad capital, redondeadas a 0.01°;
   se usan para calcular la posición del sol. */
window.SOLVIA_STATES = {
  fuente: 'calcu.mx (basado en NASA POWER, promedio de capitales, plano horizontal)', consulta: '2026-12-01',
  lista: [['Aguascalientes',5.5,21.88],['Baja California',6.0,32.62],['Baja California Sur',6.0,24.14],['Campeche',5.3,19.85],['Chiapas',5.5,16.75],['Chihuahua',5.8,28.63],['Ciudad de México',5.2,19.43],['Coahuila',5.8,25.42],['Colima',5.5,19.24],['Durango',5.8,24.02],['Estado de México',5.2,19.29],['Guanajuato',5.5,21.02],['Guerrero',5.5,17.55],['Hidalgo',5.2,20.12],['Jalisco',5.5,20.67],['Michoacán',5.5,19.7],['Morelos',5.2,18.92],['Nayarit',5.5,21.5],['Nuevo León',5.8,25.67],['Oaxaca',5.5,17.07],['Puebla',5.2,19.04],['Querétaro',5.5,20.59],['Quintana Roo',5.3,18.5],['San Luis Potosí',5.5,22.15],['Sinaloa',6.0,24.81],['Sonora',6.0,29.07],['Tabasco',4.6,17.99],['Tamaulipas',4.6,23.74],['Tlaxcala',5.2,19.32],['Veracruz',4.6,19.54],['Yucatán',5.3,20.97],['Zacatecas',5.8,22.77]]
};
