export function formatAgendaDate(value, timeZone) {
  return new Intl.DateTimeFormat('es-AR', {
    timeZone,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}
