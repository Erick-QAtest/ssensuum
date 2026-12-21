import type { AdminReservation, ChannelMetrics, FeedbackContext, FeedbackInput, VisitFeedback, CheckoutRequest, Customer, CustomerImportResult, MarketingAttribution, MarketingIdea, MarketingIdeaInput, MarketingMeta, MarketingPost, MarketingPostInput, ChannelSnapshotInput, CustomerProfile, CustomerWithStage, FunnelStage, FunnelSummary, FinanceDashboard, FinanceMeta, FinanceMovement, FinanceMovementInput, FinanceStatements, HrDocument, HrDocumentCategory, PendingPayout, RecurringExpense, RecurringExpenseInput, Reservation, Service, ServiceRecord, ServiceRecordInput, ServiceRecordSummary, Schedule, StaffMember, StaffOffboarding, StaffProfileInput, Therapist, WeeklyPayroll, OpsDay, OpsEvidence, OpsEvidenceRow, OpsMeta, OpsSupply, OpsSupplyInput, OpsZone } from './types';

import { currentChannel } from './channel';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000';

async function getJson<T>(path: string, errorMessage: string): Promise<T> {
  const response = await fetch(`${API}${path}`);
  if (!response.ok) throw new Error(errorMessage);
  return response.json();
}

export function getServices() {
  return getJson<Service[]>('/services', 'No se pudo cargar el catálogo');
}

// Las fotos que se suben desde Recursos humanos las sirve la API; las del equipo original viven en /public.
function withPhoto<T extends Therapist>(therapist: T): T {
  return therapist.photoUrl.startsWith('/therapists/') ? { ...therapist, photoUrl: `${API}${therapist.photoUrl}` } : therapist;
}

export function getTherapists() {
  return getJson<Therapist[]>('/therapists', 'No se pudo cargar el equipo').then((rows) => rows.map(withPhoto));
}

export async function getAvailability(serviceId: string, date: string, therapistId?: string) {
  const params = new URLSearchParams({ serviceId, date });
  if (therapistId) params.set('therapistId', therapistId);
  const body = await getJson<{ slots?: string[] }>(`/availability?${params.toString()}`, 'No se pudo consultar disponibilidad');
  return body.slots ?? [];
}

export function searchCustomers(query: string, stage?: FunnelStage, source?: string, whatsapp?: 'si' | 'no') {
  const params = new URLSearchParams({ limit: '200' });
  if (query.trim()) params.set('q', query.trim());
  if (stage) params.set('stage', stage);
  if (source) params.set('source', source);
  if (whatsapp) params.set('whatsapp', whatsapp);
  return getJson<CustomerWithStage[]>(`/customers?${params.toString()}`, 'No se pudo cargar la lista de clientes');
}

// Pocas coincidencias por nombre o teléfono, para sugerir clientes mientras se escribe.
export function suggestCustomers(query: string) {
  const params = new URLSearchParams({ q: query.trim(), limit: '6' });
  return getJson<CustomerWithStage[]>(`/customers?${params.toString()}`, 'No se pudieron buscar clientes');
}

export function getCustomerFunnel(source?: string) {
  const params = source ? `?${new URLSearchParams({ source }).toString()}` : '';
  return getJson<FunnelSummary>(`/customers/funnel${params}`, 'No se pudo cargar el funnel de clientes');
}

export function updateCustomerSource(customerId: string, acquisitionSource: string | null) {
  return sendJson<Customer>('PATCH', `/customers/${encodeURIComponent(customerId)}`, { acquisitionSource }, 'No se pudo guardar el origen');
}

export function getCustomerProfile(customerId: string) {
  return getJson<CustomerProfile>(`/customers/${encodeURIComponent(customerId)}/profile`, 'No se pudo cargar la ficha del cliente');
}

export async function importCustomers(file: File, dryRun: boolean): Promise<CustomerImportResult> {
  const body = new FormData();
  body.append('file', file);
  const response = await fetch(`${API}/customers/import?dryRun=${dryRun}`, { method: 'POST', body });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(typeof error?.detail === 'string' ? error.detail : 'No se pudo procesar el archivo');
  }
  return response.json();
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function sendJson<T>(method: string, path: string, body: unknown, errorMessage: string): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new ApiError(typeof error?.detail === 'string' ? error.detail : errorMessage, response.status);
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

function postJson<T>(path: string, body: unknown, errorMessage: string) {
  return sendJson<T>('POST', path, body, errorMessage);
}

// Calificación de la visita: el id del servicio registrado llega en el mensaje que manda recepción.
export function getFeedbackContext(visitId: string) {
  return sendJson<FeedbackContext>('GET', `/feedback/${encodeURIComponent(visitId)}`, undefined, 'No encontramos tu visita');
}

export function sendFeedback(visitId: string, body: FeedbackInput) {
  return postJson<VisitFeedback>(`/feedback/${encodeURIComponent(visitId)}`, body, 'No pudimos guardar tu calificación');
}

export function markFeedbackRequested(recordId: string) {
  return postJson<ServiceRecord>(`/admin/records/${encodeURIComponent(recordId)}/feedback-request`, {}, 'No se pudo marcar como enviado');
}

export function startCheckout(request: CheckoutRequest) {
  request = { ...request, channel: request.channel ?? currentChannel() };
  return postJson<{ reservation: Reservation; checkoutUrl: string }>('/checkout', request, 'No pudimos iniciar el pago');
}

export function getReservation(id: string) {
  return getJson<Reservation>(`/reservations/${encodeURIComponent(id)}`, 'No encontramos tu reserva');
}

export function syncPayment(paymentId: string) {
  return postJson<{ reservation: Reservation | null }>(`/payments/${encodeURIComponent(paymentId)}/sync`, undefined, 'No pudimos verificar el pago');
}

export async function paymentsEnabled() {
  const body = await getJson<{ enabled: boolean }>('/payments/status', 'No se pudo consultar el estado de pagos');
  return body.enabled;
}

export type TrackEvent = 'page_view' | 'reserve_click' | 'booking_summary' | 'checkout_start' | 'whatsapp_click';

// Conteo anónimo de visitas y clics; nunca debe interrumpir al usuario.
export function track(name: TrackEvent, label = '') {
  try {
    const body = JSON.stringify({ name, label: label.slice(0, 120), channel: currentChannel() });
    const url = `${API}/events`;
    if (navigator.sendBeacon?.(url, new Blob([body], { type: 'application/json' }))) return;
    fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => null);
  } catch {
    // sin conteo
  }
}

export function retryCheckout(reservationId: string) {
  return postJson<{ reservation: Reservation; checkoutUrl: string }>(`/checkout/${encodeURIComponent(reservationId)}/retry`, undefined, 'No pudimos reintentar el pago');
}

export function getAdminReservations(from: string, days: number) {
  const params = new URLSearchParams({ from, days: String(days) });
  return getJson<{ items: AdminReservation[] }>(`/admin/reservations?${params.toString()}`, 'No se pudieron cargar las reservas').then((body) => body.items);
}

export function getServiceRecords(from: string, days: number) {
  const params = new URLSearchParams({ from, days: String(days) });
  return getJson<{ items: ServiceRecord[]; summary: ServiceRecordSummary }>(`/admin/records?${params.toString()}`, 'No se pudo cargar el registro');
}

export function saveServiceRecord(input: ServiceRecordInput, id?: string) {
  return id
    ? sendJson<ServiceRecord>('PUT', `/admin/records/${encodeURIComponent(id)}`, input, 'No se pudo guardar el registro')
    : postJson<ServiceRecord>('/admin/records', input, 'No se pudo guardar el registro');
}

export function deleteServiceRecord(id: string) {
  return sendJson<void>('DELETE', `/admin/records/${encodeURIComponent(id)}`, undefined, 'No se pudo borrar el registro');
}

// Recursos humanos: expediente del equipo y repositorio de documentos.

export function getStaff() {
  return getJson<StaffMember[]>('/admin/rh/staff', 'No se pudo cargar el equipo').then((rows) => rows.map(withPhoto));
}

export function saveStaffProfile(therapistId: string, input: StaffProfileInput) {
  return sendJson<StaffMember>('PUT', `/admin/rh/staff/${encodeURIComponent(therapistId)}`, input, 'No se pudo guardar el expediente').then(withPhoto);
}

async function sendForm<T>(method: string, path: string, body: FormData, errorMessage: string): Promise<T> {
  const response = await fetch(`${API}${path}`, { method, body });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(typeof error?.detail === 'string' ? error.detail : response.status === 413 ? 'La foto es demasiado grande' : errorMessage);
  }
  return response.json();
}

// Alta completa: perfil del sitio, foto y expediente en una sola petición, para no dejar altas a medias.
export function hireStaff(input: StaffProfileInput & { name: string }, photo: Blob) {
  const body = new FormData();
  for (const [key, value] of Object.entries(input)) if (value) body.append(key, value);
  body.append('photo', photo, 'foto.jpg');
  return sendForm<StaffMember>('POST', '/admin/rh/staff', body, 'No se pudo dar de alta').then(withPhoto);
}

export function saveStaffPhoto(therapistId: string, photo: Blob) {
  const body = new FormData();
  body.append('photo', photo, 'foto.jpg');
  return sendForm<StaffMember>('PUT', `/admin/rh/staff/${encodeURIComponent(therapistId)}/photo`, body, 'No se pudo guardar la foto').then(withPhoto);
}

export function saveStaffSchedule(therapistId: string, schedule: Schedule) {
  return sendJson<StaffMember>('PUT', `/admin/rh/staff/${encodeURIComponent(therapistId)}/schedule`, schedule, 'No se pudo guardar el horario').then(withPhoto);
}

export function setStaffVacation(therapistId: string, startsOn: string, returnsOn: string | null, reservationsHandled: boolean) {
  return sendJson<StaffMember>('PUT', `/admin/rh/staff/${encodeURIComponent(therapistId)}/vacation`, { startsOn, returnsOn, reservationsHandled }, 'No se pudieron guardar las vacaciones').then(withPhoto);
}

export function endStaffVacation(therapistId: string) {
  return sendJson<StaffMember>('DELETE', `/admin/rh/staff/${encodeURIComponent(therapistId)}/vacation`, undefined, 'No se pudieron terminar las vacaciones').then(withPhoto);
}

export function getStaffOffboarding(therapistId: string) {
  return getJson<StaffOffboarding>(`/admin/rh/staff/${encodeURIComponent(therapistId)}/offboarding`, 'No se pudo revisar la agenda del masajista');
}

export function staffLeave(therapistId: string, leftOn: string, reason: string, reservationsHandled: boolean) {
  return postJson<StaffMember>(`/admin/rh/staff/${encodeURIComponent(therapistId)}/leave`, { leftOn, reason, reservationsHandled }, 'No se pudo dar de baja').then(withPhoto);
}

export function staffRehire(therapistId: string) {
  return postJson<StaffMember>(`/admin/rh/staff/${encodeURIComponent(therapistId)}/rehire`, undefined, 'No se pudo reactivar').then(withPhoto);
}

export function getHrDocuments(therapistId: string, category?: HrDocumentCategory) {
  const params = new URLSearchParams();
  if (therapistId) params.set('therapistId', therapistId);
  if (category) params.set('category', category);
  return getJson<HrDocument[]>(`/admin/rh/documents?${params.toString()}`, 'No se pudieron cargar los documentos');
}

export async function uploadHrDocument(file: File, category: HrDocumentCategory, therapistId: string, title: string): Promise<HrDocument> {
  const body = new FormData();
  body.append('file', file);
  body.append('category', category);
  body.append('title', title);
  if (therapistId) body.append('therapistId', therapistId);
  const response = await fetch(`${API}/admin/rh/documents`, { method: 'POST', body });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(typeof error?.detail === 'string' ? error.detail : response.status === 413 ? 'El archivo es demasiado grande' : 'No se pudo subir el archivo');
  }
  return response.json();
}

export function deleteHrDocument(id: string) {
  return sendJson<void>('DELETE', `/admin/rh/documents/${encodeURIComponent(id)}`, undefined, 'No se pudo borrar el documento');
}

// Enlaces de descarga directa: el navegador guarda el archivo con el nombre que manda la API.
export const hrDownloadUrl = (id: string) => `${API}/admin/rh/documents/${encodeURIComponent(id)}/download`;
export const hrStaffExportUrl = `${API}/admin/rh/staff/export`;
export const hrDocumentsExportUrl = `${API}/admin/rh/documents/export`;

export function getWeeklyPayroll(week: string) {
  return getJson<WeeklyPayroll>(`/admin/rh/payroll?week=${encodeURIComponent(week)}`, 'No se pudo calcular la liquidación');
}

export function getPendingPayouts() {
  return getJson<PendingPayout[]>('/admin/rh/payroll/pending', 'No se pudieron cargar los pagos pendientes');
}

export function setPayout(recordId: string, therapistId: string, paid: boolean) {
  return sendJson<void>('PUT', '/admin/rh/payroll/payouts', { recordId, therapistId, paid }, 'No se pudo guardar el pago');
}

export const hrPayrollExportUrl = (week: string) => `${API}/admin/rh/payroll/export?week=${encodeURIComponent(week)}`;

// Finanzas: estados financieros generados con el registro, los pagos al equipo y los movimientos capturados.

export function getFinanceMeta() {
  return getJson<FinanceMeta>('/admin/finanzas/meta', 'No se pudo cargar Finanzas');
}

export function getFinanceStatements(from: string, to: string) {
  const params = new URLSearchParams({ from, to });
  return getJson<FinanceStatements>(`/admin/finanzas/statements?${params.toString()}`, 'No se pudieron calcular los estados financieros');
}

export function getFinanceDashboard(from: string, to: string) {
  const params = new URLSearchParams({ from, to });
  return getJson<FinanceDashboard>(`/admin/finanzas/dashboard?${params.toString()}`, 'No se pudo cargar el tablero');
}

export function getFinanceMovements(from: string, to: string) {
  const params = new URLSearchParams({ from, to });
  return getJson<FinanceMovement[]>(`/admin/finanzas/movements?${params.toString()}`, 'No se pudieron cargar los movimientos');
}

export function createFinanceMovement(input: FinanceMovementInput) {
  return postJson<FinanceMovement>('/admin/finanzas/movements', input, 'No se pudo guardar el movimiento');
}

export function deleteFinanceMovement(id: string) {
  return sendJson<void>('DELETE', `/admin/finanzas/movements/${encodeURIComponent(id)}`, undefined, 'No se pudo borrar el movimiento');
}

export function getRecurringExpenses() {
  return getJson<RecurringExpense[]>('/admin/finanzas/recurring', 'No se pudieron cargar los gastos fijos');
}

export function createRecurringExpense(input: RecurringExpenseInput) {
  return postJson<RecurringExpense>('/admin/finanzas/recurring', input, 'No se pudo guardar el gasto fijo');
}

export function endRecurringExpense(id: string, lastMonth: string) {
  const params = new URLSearchParams({ lastMonth });
  return postJson<RecurringExpense>(`/admin/finanzas/recurring/${encodeURIComponent(id)}/end?${params.toString()}`, undefined, 'No se pudo dar de baja el gasto fijo');
}

export const financeExportUrl = (from: string, to: string) => `${API}/admin/finanzas/statements/export?${new URLSearchParams({ from, to }).toString()}`;

// Marketing: atribución por red, calendario de contenido, métricas e ideas.

export function getMarketingMeta() {
  return getJson<MarketingMeta>('/admin/marketing/meta', 'No se pudo cargar Marketing');
}

export function getMarketingAttribution(days: number) {
  return getJson<MarketingAttribution>(`/admin/marketing/attribution?days=${days}`, 'No se pudo cargar la atribución por red');
}

export function getMarketingPosts(from: string, to: string) {
  const params = new URLSearchParams({ from, to });
  return getJson<MarketingPost[]>(`/admin/marketing/posts?${params.toString()}`, 'No se pudo cargar el calendario');
}

export function saveMarketingPost(input: MarketingPostInput, id?: string) {
  return id
    ? sendJson<MarketingPost>('PUT', `/admin/marketing/posts/${encodeURIComponent(id)}`, input, 'No se pudo guardar la publicación')
    : postJson<MarketingPost>('/admin/marketing/posts', input, 'No se pudo guardar la publicación');
}

export function deleteMarketingPost(id: string) {
  return sendJson<void>('DELETE', `/admin/marketing/posts/${encodeURIComponent(id)}`, undefined, 'No se pudo borrar la publicación');
}

export function getMarketingIdeas() {
  return getJson<MarketingIdea[]>('/admin/marketing/ideas', 'No se pudieron cargar las ideas');
}

export function createMarketingIdea(input: MarketingIdeaInput) {
  return postJson<MarketingIdea>('/admin/marketing/ideas', input, 'No se pudo guardar la idea');
}

export function deleteMarketingIdea(id: string) {
  return sendJson<void>('DELETE', `/admin/marketing/ideas/${encodeURIComponent(id)}`, undefined, 'No se pudo borrar la idea');
}

export function getChannelMetrics() {
  return getJson<ChannelMetrics[]>('/admin/marketing/metrics', 'No se pudieron cargar las métricas');
}

export function saveChannelSnapshot(input: ChannelSnapshotInput) {
  return postJson<ChannelMetrics[]>('/admin/marketing/metrics', input, 'No se pudieron guardar las métricas');
}

export function deleteChannelSnapshot(id: string) {
  return sendJson<void>('DELETE', `/admin/marketing/metrics/${encodeURIComponent(id)}`, undefined, 'No se pudo borrar la captura');
}

// --- Operación ---

function withZonePhoto(zone: OpsZone): OpsZone {
  return zone.photoUrl ? { ...zone, photoUrl: `${API}${zone.photoUrl}` } : zone;
}

function withEvidencePhotos<T extends OpsEvidence>(row: T): T {
  return { ...row, url: row.url ? `${API}${row.url}` : null, referenceUrl: row.referenceUrl ? `${API}${row.referenceUrl}` : null };
}

function withDayPhotos(day: OpsDay): OpsDay {
  return {
    ...day,
    tasks: day.tasks.map((task) => ({
      ...task,
      zones: task.zones.map(withZonePhoto),
      evidence: task.evidence.map((row) => ({ ...row, photo: row.photo ? withEvidencePhotos(row.photo) : null })),
    })),
  };
}

export function getOpsMeta() {
  return getJson<OpsMeta>('/admin/ops/meta', 'No se pudo cargar Operación');
}

export function getOpsDay(day: string) {
  return getJson<OpsDay>(`/admin/ops/days/${day}`, 'No se pudo cargar el día').then(withDayPhotos);
}

export function checkOpsItem(day: string, itemKey: string, status: 'hecho' | 'no_se_pudo', reason?: string) {
  return postJson<OpsDay>(`/admin/ops/days/${day}/checks`, { itemKey, status, reason }, 'No se pudo marcar').then(withDayPhotos);
}

export function uncheckOpsItem(day: string, itemKey: string) {
  return sendJson<OpsDay>('DELETE', `/admin/ops/days/${day}/checks/${encodeURIComponent(itemKey)}`, undefined, 'No se pudo desmarcar').then(withDayPhotos);
}

export function closeOpsDay(day: string) {
  return postJson<OpsDay>(`/admin/ops/days/${day}/close`, undefined, 'No se pudo cerrar el día').then(withDayPhotos);
}

export function reopenOpsDay(day: string) {
  return postJson<OpsDay>(`/admin/ops/days/${day}/reopen`, undefined, 'No se pudo reabrir el día').then(withDayPhotos);
}

export function getOpsZones() {
  return getJson<OpsZone[]>('/admin/ops/zones', 'No se pudieron cargar las zonas').then((rows) => rows.map(withZonePhoto));
}

export function uploadOpsZonePhoto(zoneId: string, photo: File) {
  const body = new FormData();
  body.append('photo', photo);
  return sendForm<OpsZone[]>('PUT', `/admin/ops/zones/${encodeURIComponent(zoneId)}/photo`, body, 'No se pudo subir la foto').then((rows) => rows.map(withZonePhoto));
}

export function addOpsPoint(zoneId: string, point: { x: number; y: number; kind: string; label: string }) {
  return postJson<OpsZone[]>(`/admin/ops/zones/${encodeURIComponent(zoneId)}/points`, point, 'No se pudo agregar el punto').then((rows) => rows.map(withZonePhoto));
}

export function deleteOpsPoint(pointId: string) {
  return sendJson<OpsZone[]>('DELETE', `/admin/ops/points/${encodeURIComponent(pointId)}`, undefined, 'No se pudo borrar el punto').then((rows) => rows.map(withZonePhoto));
}

export function getOpsSupplies() {
  return getJson<OpsSupply[]>('/admin/ops/supplies', 'No se pudieron cargar los insumos');
}

export function saveOpsSupply(input: OpsSupplyInput, id?: string) {
  return id
    ? sendJson<OpsSupply[]>('PUT', `/admin/ops/supplies/${encodeURIComponent(id)}`, input, 'No se pudo guardar el insumo')
    : postJson<OpsSupply[]>('/admin/ops/supplies', input, 'No se pudo guardar el insumo');
}

export function countOpsSupplies(counts: Record<string, number>) {
  return postJson<OpsSupply[]>('/admin/ops/supplies/count', { counts }, 'No se pudo guardar el inventario');
}

export function receiveOpsSupply(id: string, quantity: number) {
  return postJson<OpsSupply[]>(`/admin/ops/supplies/${encodeURIComponent(id)}/receive`, { quantity }, 'No se pudo registrar lo recibido');
}

export function uploadOpsEvidence(day: string, taskKey: string, zoneId: string, pointId: string | null, photo: Blob) {
  const body = new FormData();
  body.append('taskKey', taskKey);
  body.append('zoneId', zoneId);
  body.append('pointId', pointId ?? '');
  body.append('photo', photo, 'evidencia.jpg');
  return sendForm<OpsDay>('POST', `/admin/ops/days/${day}/evidence`, body, 'No se pudo subir la foto').then(withDayPhotos);
}

export function getOpsEvidence(from: string, to: string) {
  const params = new URLSearchParams({ from, to });
  return getJson<OpsEvidenceRow[]>(`/admin/ops/evidence?${params.toString()}`, 'No se pudieron cargar las fotos').then((rows) => rows.map(withEvidencePhotos));
}

export function reviewOpsEvidence(id: string, review: 'bien' | 'repetir', note?: string) {
  return postJson<OpsEvidenceRow>(`/admin/ops/evidence/${encodeURIComponent(id)}/review`, { review, note }, 'No se pudo guardar la revisión').then(withEvidencePhotos);
}

export function recordReservationNotice(reservationId: string, target: string) {
  return postJson<OpsDay>(`/admin/ops/reservations/${encodeURIComponent(reservationId)}/notices`, { target }, 'No se pudo registrar el envío').then(withDayPhotos);
}

export function reservationCalendarUrl(reservationId: string) {
  return `${API}/reservations/${encodeURIComponent(reservationId)}/calendar.ics`;
}
