export type Service = {
  id: string;
  name: string;
  category: string;
  description: string;
  durationMinutes: number;
  publicPrice: number;
  memberPrice: number;
  deposit: number;
  therapistsRequired: number;
  // Personas que reciben el servicio: 2 en masaje de parejas.
  people: number;
  details: string | null;
};

// Días y horas en que atiende: 0 = lunes … 6 = domingo, franjas "HH:MM". null = aún no se captura (siempre).
export type Schedule = { always: true } | { days: Record<string, [string, string][]> };

export type Therapist = {
  id: string;
  name: string;
  strengths: string;
  photoUrl: string;
  bio: string | null;
  isNew: boolean;
  schedule: Schedule | null;
};

export type Customer = {
  id: string;
  phone: string;
  firstName: string;
  lastName: string;
  email: string | null;
  birthday: string | null;
  membershipExpiresOn: string | null;
  notes: string | null;
  acquisitionSource: string | null;
  // Permiso para promociones por mensaje (SMS o WhatsApp): null = no se le ha preguntado.
  whatsappOptIn: boolean | null;
  whatsappOptInAt: string | null;
  createdAt: string;
};

export type FunnelStage = 'lead' | 'primera_reserva' | 'primera_visita' | 'recurrente' | 'miembro' | 'en_riesgo' | 'inactivo';

export type CustomerWithStage = Customer & {
  stage: FunnelStage;
  visits: number;
  lastVisit: string | null;
};

export type FunnelSummary = {
  total: number;
  stages: { stage: FunnelStage; label: string; count: number }[];
};

type Favorite = { value: string; count: number; label?: string } | null;

export type CustomerProfile = Customer & {
  stage: FunnelStage;
  member: boolean;
  recurrence: {
    visits: number;
    firstVisit: string | null;
    lastVisit: string | null;
    averageGapDays: number | null;
    daysSinceLastVisit: number | null;
    nextExpectedVisit: string | null;
    status: 'al_corriente' | 'atrasado' | 'inactivo' | null;
  };
  preferences: {
    service: Favorite;
    therapistId: Favorite;
    weekday: Favorite;
    timeWindow: Favorite;
    totalSpent: number;
    averageTicket: number | null;
    totalTips: number;
  };
  quiz: Partial<Record<string, string>>;
  quizAt: string | null;
  upcoming: { startsAt: string; serviceName: string; status: string }[];
  history: { at: string; serviceName: string; therapistNames: string[]; amount: number | null; tip: number }[];
};

export type CustomerImportIssue = {
  row: number;
  status: 'duplicate' | 'invalid' | 'warning';
  phone: string;
  name: string;
  messages: string[];
};

export type CustomerImportResult = {
  dryRun: boolean;
  fileName: string;
  columns: Partial<Record<'phone' | 'firstName' | 'lastName' | 'email' | 'birthday' | 'membershipExpiresOn' | 'notes', string>>;
  totalRows: number;
  valid: number;
  created: number;
  duplicates: number;
  invalid: number;
  warnings: number;
  issues: CustomerImportIssue[];
  issuesTruncated: boolean;
  preview: Pick<Customer, 'phone' | 'firstName' | 'lastName' | 'email' | 'birthday' | 'membershipExpiresOn' | 'notes'>[];
};

export type ReservationStatus = 'PENDING_PAYMENT' | 'CONFIRMED' | 'EXPIRED' | 'CANCELLED' | 'NEEDS_ATTENTION' | 'RESCHEDULED';

export type Reservation = {
  id: string;
  serviceId: string;
  therapistIds: string[];
  startsAt: string;
  endsAt: string;
  status: ReservationStatus;
  depositAmount: number;
  holdExpiresAt: string | null;
};

export type CheckoutRequest = {
  serviceId: string;
  therapistIds: string[];
  startsAt: string;
  firstName: string;
  phone: string;
  quiz?: Partial<Record<string, string>>;
  channel?: string;
};

export type VisitFeedback = {
  visitId: string;
  massageRating: number;
  cleanlinessRating: number;
  therapistRatings: { therapistId: string; rating: number }[];
  comment: string | null;
  createdAt: string;
};

export type FeedbackContext = {
  visitId: string;
  firstName: string;
  serviceId: string;
  serviceName: string;
  therapistIds: string[];
  therapistNames: string[];
  visitedAt: string;
  answered: boolean;
  // Datos del cliente que faltan: solo esos se preguntan.
  asks: { email: boolean; birthday: boolean; source: boolean };
  sourceOptions: { id: string; label: string }[];
};

export type FeedbackInput = {
  massageRating: number;
  cleanlinessRating: number;
  therapistRatings: { therapistId: string; rating: number }[];
  comment: string;
  email?: string;
  birthday?: string;
  source?: string;
  whatsappOptIn: boolean;
};

export type AdminReservation = Reservation & {
  paymentId: string | null;
  serviceName: string;
  therapistNames: string[];
  customer: Customer | null;
};

export type PaymentMethod = 'efectivo' | 'tarjeta' | 'transferencia' | 'mercadopago';

export type TipEntry = { therapistId: string; amount: number };

export type ServiceRecordInput = {
  customerName: string;
  customerPhone: string;
  serviceId: string;
  therapistIds: string[];
  paidAt: string;
  amount: number;
  paymentMethod: PaymentMethod;
  tips: TipEntry[];
  tipMethod: PaymentMethod | null;
  notes: string | null;
  customerSource?: string | null;
  // Segunda persona del masaje de parejas.
  companionName?: string | null;
  companionPhone?: string | null;
};

export type ServiceRecord = ServiceRecordInput & {
  id: string;
  customerId: string | null;
  companionCustomerId: string | null;
  serviceName: string;
  therapistNames: string[];
  tipTotal: number;
  createdAt: string;
  feedback: VisitFeedback | null;
  // Mensaje (SMS o WhatsApp) listo para pedir la calificación con un clic; null si ya calificó.
  feedbackRequest: { href: string | null; text: string; channel: 'sms' | 'whatsapp' } | null;
  feedbackRequestedAt: string | null;
};

export type ServiceRecordSummary = {
  count: number;
  amount: number;
  tips: number;
  byPaymentMethod: Partial<Record<PaymentMethod, number>>;
  tipsByTherapist: { therapistId: string; therapistName: string; amount: number; count: number }[];
  ratings: {
    count: number;
    massage: number | null;
    cleanliness: number | null;
    byTherapist: { therapistId: string; therapistName: string; average: number; count: number }[];
  };
};

export type StaffMember = Therapist & {
  active: boolean;
  fullName: string | null;
  phone: string | null;
  email: string | null;
  birthday: string | null;
  hiredOn: string | null;
  emergencyContact: string | null;
  notes: string | null;
  leftOn: string | null;
  leaveReason: string | null;
  vacationFrom: string | null;
  vacationUntil: string | null;
  onVacation: boolean;
  documents: number;
  missingDocuments: { category: HrDocumentCategory; label: string }[];
  documentationComplete: boolean;
};

export type StaffProfileInput = {
  name?: string;
  strengths?: string;
  bio?: string;
  fullName: string;
  phone: string;
  email: string;
  birthday: string | null;
  hiredOn: string | null;
  emergencyContact: string;
  notes: string;
};

export type StaffOffboarding = {
  upcomingReservations: { id: string; startsAt: string; serviceName: string; customerName: string | null }[];
  pendingPayouts: number;
  pendingAmount: number;
};

export type HrDocumentCategory = 'contrato' | 'autorizacion_imagen' | 'autorizacion_descuento' | 'identificacion' | 'comprobante' | 'certificado' | 'nomina' | 'otro' | 'plantilla';

export type HrDocument = {
  id: string;
  therapistId: string | null;
  category: HrDocumentCategory;
  categoryLabel: string;
  title: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
};

export type PayrollLine = {
  recordId: string;
  paidAt: string;
  serviceName: string;
  customerName: string;
  gross: number;
  cleaning: number;
  tip: number;
  pay: number;
  // Fecha límite de pago: 48 horas después del servicio.
  dueAt: string;
  payoutAt: string | null;
  overdue: boolean;
};

export type PendingPayout = PayrollLine & { therapistId: string; therapistName: string };

export type PayrollAmounts = {
  services: number;
  gross: number;
  cleaning: number;
  cleaningToCollect: number;
  servicePay: number;
  tips: number;
  total: number;
  pending: number;
};

export type PayrollRow = PayrollAmounts & {
  therapistId: string;
  therapistName: string;
  cleaningCompensated: boolean;
  paidLines: number;
  lines: PayrollLine[];
};

export type WeeklyPayroll = {
  weekStart: string;
  weekEnd: string;
  staff: PayrollRow[];
  totals: PayrollAmounts;
};

export type Option = { value: string; label: string };

export type FinanceMeta = {
  startDate: string;
  accounts: Option[];
  kinds: Option[];
  expenseCategories: Option[];
  incomeCategories: Option[];
};

export type FinanceMovementInput = {
  day: string;
  kind: string;
  category: string | null;
  description: string;
  amount: number;
  account: string;
  toAccount: string | null;
};

export type FinanceMovement = FinanceMovementInput & {
  id: string;
  // Presente cuando la fila es un mes de un gasto fijo: se edita desde Gastos fijos, no aquí.
  recurringId?: string;
  kindLabel: string;
  categoryLabel: string | null;
  accountLabel: string;
  toAccountLabel: string | null;
};

type AccountAmount = { account: string; label: string; amount: number };

export type FinanceStatements = {
  from: string;
  to: string;
  startDate: string;
  incomeStatement: {
    revenue: number;
    costOfServices: number;
    grossProfit: number;
    expenses: AccountAmount[];
    operatingExpenses: number;
    operatingIncome: number;
    otherIncome: AccountAmount[];
    otherIncomeTotal: number;
    netIncome: number;
    netMargin: number | null;
  };
  cashFlow: {
    opening: number;
    sections: { section: string; label: string; items: { label: string; amount: number }[]; total: number }[];
    netChange: number;
    closing: number;
    accounts: { account: string; label: string; opening: number; closing: number }[];
  };
  balanceSheet: {
    assets: AccountAmount[];
    totalAssets: number;
    liabilities: AccountAmount[];
    totalLiabilities: number;
    equity: AccountAmount[];
    totalEquity: number;
    balanced: boolean;
  };
};

export type FinanceBreakdownRow = { label: string; amount: number; count?: number };

export type FinanceDashboard = {
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
  granularity: 'day' | 'week' | 'month';
  kpis: {
    revenue: number;
    netIncome: number;
    netMargin: number | null;
    cash: number;
    payables: number;
    services: number;
    previous: { revenue: number; netIncome: number; cash: number; payables: number };
  };
  series: {
    start: string;
    end: string;
    revenue: number;
    costOfServices: number;
    operatingExpenses: number;
    outflows: number;
    otherIncome: number;
    netIncome: number;
    cash: number;
  }[];
  costBreakdown: FinanceBreakdownRow[];
  revenueByService: FinanceBreakdownRow[];
  revenueByAccount: FinanceBreakdownRow[];
};

export type RecurringExpenseInput = {
  description: string;
  category: string;
  amount: number;
  account: string;
  dayOfMonth: number;
  startMonth: string;
};

export type RecurringExpense = RecurringExpenseInput & {
  id: string;
  categoryLabel: string;
  accountLabel: string;
  endMonth: string | null;
};

export type MarketingOption = { id: string; label: string };

export type MarketingMeta = {
  channels: MarketingOption[];
  sources: MarketingOption[];
  statuses: MarketingOption[];
  formats: MarketingOption[];
  pillars: MarketingOption[];
  metrics: MarketingOption[];
};

export type AttributionRow = {
  source: string;
  label: string;
  visits: number;
  reserveClicks: number;
  checkoutStarts: number;
  whatsappClicks: number;
  newCustomers: number;
  customers: number;
  visited: number;
  recurring: number;
  members: number;
  atRisk: number;
  conversion: number | null;
};

export type MarketingAttribution = { days: number; from: string; rows: AttributionRow[] };

export type MarketingPostInput = {
  channel: string;
  publishOn: string;
  status: string;
  format: string;
  pillar: string | null;
  title: string;
  caption: string | null;
  url: string | null;
  ideaId: string | null;
  objective: string | null;
  aiPrompt: string | null;
};

export type MarketingPost = MarketingPostInput & {
  id: string;
  channelLabel: string;
  statusLabel: string;
  formatLabel: string;
  pillarLabel: string | null;
};

export type MarketingIdeaInput = { pillar: string; hook: string; notes: string | null };

export type MarketingIdea = MarketingIdeaInput & { id: string; pillarLabel: string; used: number };

export type MetricKey = 'followers' | 'reach' | 'interactions' | 'link_clicks';

export type ChannelSnapshot = { id: string; day: string; changes: Record<MetricKey, number | null> } & Record<MetricKey, number | null>;

export type ChannelMetrics = { channel: string; label: string; snapshots: ChannelSnapshot[] };

export type ChannelSnapshotInput = {
  channel: string;
  day: string;
  followers: number | null;
  reach: number | null;
  interactions: number | null;
  linkClicks: number | null;
};

export type OpsStatus = 'pendiente' | 'hecho' | 'no_se_pudo';

export type OpsPoint = { id: string; x: number; y: number; kind: string; kindLabel: string; label: string; status?: OpsStatus; reason?: string | null };

export type OpsZone = { id: string; name: string; photoUrl: string | null; points: OpsPoint[] };

export type OpsTask = {
  key: string;
  label: string;
  minutes: number;
  shift: string;
  shiftLabel: string;
  detail: string | null;
  status: OpsStatus;
  reason: string | null;
  zones: OpsZone[];
  zonesWithoutPoints?: string[];
  posts: { id: string; title: string; channel: string; status: string }[];
  supplies: { name: string; quantity: number | null; unit: string; status: string }[];
  evidence: { zoneId: string; zoneName: string; pointId: string | null; pointLabel: string | null; photo: OpsEvidence | null }[];
  notices?: { target: string; label: string; href: string | null; text: string; segments: number; sentAt: string | null }[];
};

export type OpsEvidence = {
  id: string;
  url: string | null;
  referenceUrl: string | null;
  uploadedAt: string;
  review: 'pendiente' | 'bien' | 'repetir';
  reviewLabel: string;
  reviewNote: string | null;
};

export type OpsEvidenceRow = OpsEvidence & { day: string; taskLabel: string; zoneName: string; pointLabel: string | null };

export type OpsDay = {
  day: string;
  weekday: string;
  cycleWeek: string;
  isToday: boolean;
  closed: boolean;
  closedAt: string | null;
  pending: number;
  minutes: number;
  canClose: boolean;
  tasks: OpsTask[];
};

export type OpsMeta = { pointKinds: { id: string; label: string }[]; today: string };

export type OpsSupplyInput = {
  name: string;
  unit: string;
  packSize: number;
  dailyUse: number;
  leadDays: number;
  safetyDays: number;
  price: number | null;
};

export type OpsSupply = OpsSupplyInput & {
  id: string;
  countedStock: number | null;
  countedOn: string | null;
  estimate: number | null;
  status: 'sin_contar' | 'bien' | 'pedir' | 'urgente';
  orderOn: string | null;
  quantity: number | null;
  daysLeft: number | null;
  runsOutOn: string | null;
};
