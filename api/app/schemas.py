from datetime import date
from typing import Optional

from pydantic import BaseModel, Field


class ReservationCreate(BaseModel):
    customer_id: Optional[str] = Field(default=None, alias="customerId")
    service_id: str = Field(alias="serviceId")
    therapist_ids: list[str] = Field(alias="therapistIds")
    starts_at: str = Field(alias="startsAt")
    source: Optional[str] = "web"

    model_config = {"populate_by_name": True}


class ReservationReschedule(BaseModel):
    starts_at: str = Field(alias="startsAt")

    model_config = {"populate_by_name": True}


class TherapistRating(BaseModel):
    therapist_id: str = Field(alias="therapistId")
    rating: int = Field(ge=1, le=5)

    model_config = {"populate_by_name": True}


class FeedbackCreate(BaseModel):
    massage_rating: int = Field(alias="massageRating", ge=1, le=5)
    cleanliness_rating: int = Field(alias="cleanlinessRating", ge=1, le=5)
    therapist_ratings: list[TherapistRating] = Field(alias="therapistRatings")
    comment: Optional[str] = Field(default=None, max_length=1000)
    # Datos que faltan del cliente; todos opcionales.
    email: Optional[str] = Field(default=None, max_length=254)
    birthday: Optional[date] = None
    source: Optional[str] = Field(default=None, max_length=40)
    whatsapp_opt_in: bool = Field(alias="whatsappOptIn")

    model_config = {"populate_by_name": True}


class ScheduleBlockCreate(BaseModel):
    therapist_id: Optional[str] = Field(default=None, alias="therapistId")
    cabin_id: Optional[str] = Field(default=None, alias="cabinId")
    starts_at: str = Field(alias="startsAt")
    ends_at: str = Field(alias="endsAt")
    reason: str

    model_config = {"populate_by_name": True}


class CustomerCreate(BaseModel):
    phone: str
    first_name: str = Field(alias="firstName")
    last_name: str = Field(default="", alias="lastName")
    email: Optional[str] = None
    birthday: Optional[date] = None
    membership_expires_on: Optional[date] = Field(default=None, alias="membershipExpiresOn")
    notes: Optional[str] = None
    acquisition_source: Optional[str] = Field(default=None, alias="acquisitionSource")

    model_config = {"populate_by_name": True}


class CustomerUpdate(BaseModel):
    phone: Optional[str] = None
    first_name: Optional[str] = Field(default=None, alias="firstName")
    last_name: Optional[str] = Field(default=None, alias="lastName")
    email: Optional[str] = None
    birthday: Optional[date] = None
    membership_expires_on: Optional[date] = Field(default=None, alias="membershipExpiresOn")
    notes: Optional[str] = None
    acquisition_source: Optional[str] = Field(default=None, alias="acquisitionSource")

    model_config = {"populate_by_name": True}


class CheckoutCreate(BaseModel):
    service_id: str = Field(alias="serviceId")
    # Vacío = sin preferencia: se asigna terapeuta disponible.
    therapist_ids: list[str] = Field(default_factory=list, alias="therapistIds")
    starts_at: str = Field(alias="startsAt")
    first_name: str = Field(alias="firstName")
    phone: str
    # Respuestas del quiz si la persona llegó a reservar desde ahí.
    quiz: Optional[dict] = None
    # Red de la que llegó (utm_source o sitio de referencia), si se conoce.
    channel: Optional[str] = Field(default=None, max_length=200)

    model_config = {"populate_by_name": True}


class SiteEventCreate(BaseModel):
    name: str
    label: str = Field(default="", max_length=120)
    channel: Optional[str] = Field(default=None, max_length=200)


class TipEntry(BaseModel):
    therapist_id: str = Field(alias="therapistId")
    amount: int = Field(ge=0)

    model_config = {"populate_by_name": True}


class StaffProfileUpdate(BaseModel):
    # Perfil público (sitio y quiz); si no vienen, no se tocan.
    name: Optional[str] = Field(default=None, max_length=120)
    strengths: Optional[str] = Field(default=None, max_length=200)
    bio: Optional[str] = Field(default=None, max_length=1000)
    full_name: Optional[str] = Field(default=None, alias="fullName", max_length=200)
    phone: Optional[str] = None
    email: Optional[str] = None
    birthday: Optional[date] = None
    hired_on: Optional[date] = Field(default=None, alias="hiredOn")
    emergency_contact: Optional[str] = Field(default=None, alias="emergencyContact", max_length=200)
    notes: Optional[str] = None

    model_config = {"populate_by_name": True}


class StaffSchedule(BaseModel):
    always: bool = False
    # "0" = lunes … "6" = domingo; cada franja es ["HH:MM", "HH:MM"].
    days: dict[str, list[list[str]]] = Field(default_factory=dict)


class StaffVacation(BaseModel):
    starts_on: date = Field(alias="startsOn")
    # Día en que regresa; sin fecha = hasta que se terminen a mano.
    returns_on: Optional[date] = Field(default=None, alias="returnsOn")
    reservations_handled: bool = Field(default=False, alias="reservationsHandled")

    model_config = {"populate_by_name": True}


class StaffLeave(BaseModel):
    left_on: date = Field(alias="leftOn")
    reason: Optional[str] = Field(default=None, max_length=300)
    # Confirma que ya se avisó a los clientes con reservas próximas con este masajista.
    reservations_handled: bool = Field(default=False, alias="reservationsHandled")

    model_config = {"populate_by_name": True}


class PayoutUpdate(BaseModel):
    record_id: str = Field(alias="recordId")
    therapist_id: str = Field(alias="therapistId")
    paid: bool

    model_config = {"populate_by_name": True}


class FinanceMovementCreate(BaseModel):
    day: date
    kind: str
    category: Optional[str] = None
    description: str = Field(max_length=200)
    amount: int = Field(gt=0)
    account: str
    to_account: Optional[str] = Field(default=None, alias="toAccount")

    model_config = {"populate_by_name": True}


class RecurringExpenseCreate(BaseModel):
    description: str = Field(max_length=200)
    category: str
    amount: int = Field(gt=0)
    account: str
    day_of_month: int = Field(alias="dayOfMonth", ge=1, le=31)
    start_month: str = Field(alias="startMonth", pattern=r"^\d{4}-(0[1-9]|1[0-2])$")

    model_config = {"populate_by_name": True}


class ServiceRecordCreate(BaseModel):
    customer_name: str = Field(alias="customerName", max_length=200)
    customer_phone: str = Field(alias="customerPhone")
    service_id: str = Field(alias="serviceId")
    therapist_ids: list[str] = Field(alias="therapistIds")
    paid_at: str = Field(alias="paidAt")
    amount: int = Field(ge=0)
    payment_method: str = Field(alias="paymentMethod")
    tips: list[TipEntry] = Field(default_factory=list)
    tip_method: Optional[str] = Field(default=None, alias="tipMethod")
    notes: Optional[str] = None
    # "¿Cómo nos conoció?": solo se guarda si el cliente aún no tiene origen.
    customer_source: Optional[str] = Field(default=None, alias="customerSource")
    # Segunda persona del masaje de parejas; en los demás servicios se ignora.
    companion_name: Optional[str] = Field(default=None, alias="companionName", max_length=200)
    companion_phone: Optional[str] = Field(default=None, alias="companionPhone")

    model_config = {"populate_by_name": True}


class MarketingPostCreate(BaseModel):
    channel: str
    publish_on: date = Field(alias="publishOn")
    status: str = "idea"
    format: str
    pillar: Optional[str] = None
    title: str = Field(max_length=200)
    caption: Optional[str] = Field(default=None, max_length=5000)
    url: Optional[str] = Field(default=None, max_length=500)
    idea_id: Optional[str] = Field(default=None, alias="ideaId")
    objective: Optional[str] = Field(default=None, max_length=500)
    ai_prompt: Optional[str] = Field(default=None, alias="aiPrompt", max_length=10000)

    model_config = {"populate_by_name": True}


class MarketingIdeaCreate(BaseModel):
    pillar: str
    hook: str = Field(max_length=200)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ChannelSnapshotCreate(BaseModel):
    channel: str
    day: date
    followers: Optional[int] = Field(default=None, ge=0)
    reach: Optional[int] = Field(default=None, ge=0)
    interactions: Optional[int] = Field(default=None, ge=0)
    link_clicks: Optional[int] = Field(default=None, ge=0, alias="linkClicks")

    model_config = {"populate_by_name": True}


class OpsCheckInput(BaseModel):
    item_key: str = Field(alias="itemKey", max_length=100)
    status: str
    reason: Optional[str] = Field(default=None, max_length=300)

    model_config = {"populate_by_name": True}


class OpsPointInput(BaseModel):
    x: float = Field(ge=0, le=1)
    y: float = Field(ge=0, le=1)
    kind: str
    label: str = Field(max_length=120)


class OpsSupplyInput(BaseModel):
    name: str = Field(max_length=80)
    unit: str = Field(max_length=30)
    pack_size: float = Field(alias="packSize", gt=0)
    daily_use: float = Field(alias="dailyUse", ge=0)
    lead_days: int = Field(alias="leadDays", ge=0, le=60)
    safety_days: int = Field(alias="safetyDays", ge=0, le=60)
    price: Optional[int] = Field(default=None, ge=0)

    model_config = {"populate_by_name": True}


class OpsCountInput(BaseModel):
    counts: dict[str, float]


class OpsReceiveInput(BaseModel):
    quantity: float = Field(gt=0)


class OpsReviewInput(BaseModel):
    review: str
    note: Optional[str] = Field(default=None, max_length=300)


class ReservationNoticeInput(BaseModel):
    target: str = Field(max_length=100)
