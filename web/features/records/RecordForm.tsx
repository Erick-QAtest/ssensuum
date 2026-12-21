'use client';

import { FormEvent, WheelEvent, useEffect, useMemo, useState } from 'react';
import { getMarketingMeta, saveServiceRecord } from '../../lib/api';
import { money } from '../../lib/format';
import type { MarketingOption, PaymentMethod, Service, ServiceRecord, Therapist } from '../../lib/types';
import { CustomerFields, customerName, digits, useKnownCustomer } from './CustomerFields';
import { PAYMENT_METHODS, localDateTimeInput } from './records';

type Props = {
  services: Service[];
  therapists: Therapist[];
  editing: ServiceRecord | null;
  onSaved: (record: ServiceRecord) => void;
  onCancel: () => void;
};

// Evita que la rueda del mouse cambie un monto mientras se recorre la página.
function keepAmount(event: WheelEvent<HTMLInputElement>) {
  event.currentTarget.blur();
}

export function RecordForm({ services, therapists, editing, onSaved, onCancel }: Props) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [therapistIds, setTherapistIds] = useState<string[]>([]);
  const [paidAt, setPaidAt] = useState(() => localDateTimeInput(new Date().toISOString()));
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('efectivo');
  const [tips, setTips] = useState<Record<string, string>>({});
  const [tipMethod, setTipMethod] = useState<PaymentMethod>('efectivo');
  const [notes, setNotes] = useState('');
  // Masaje de parejas: la segunda persona (nombre obligatorio, celular opcional).
  const [companionName, setCompanionName] = useState('');
  const [companionPhone, setCompanionPhone] = useState('');
  const [customerSource, setCustomerSource] = useState('');
  const [sources, setSources] = useState<MarketingOption[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function reset() {
    setName(''); setPhone(''); setServiceId(''); setTherapistIds([]);
    setPaidAt(localDateTimeInput(new Date().toISOString()));
    setAmount(''); setPaymentMethod('efectivo'); setTips({}); setTipMethod('efectivo'); setNotes(''); setCustomerSource('');
    setCompanionName(''); setCompanionPhone('');
    setError('');
  }

  // Al terminar o cancelar una edición, el formulario vuelve a quedar en blanco.
  useEffect(() => {
    if (!editing) {
      reset();
      return;
    }
    setName(editing.customerName);
    setPhone(editing.customerPhone);
    setServiceId(editing.serviceId);
    setTherapistIds(editing.therapistIds);
    setPaidAt(localDateTimeInput(editing.paidAt));
    setAmount(String(editing.amount));
    setPaymentMethod(editing.paymentMethod);
    setTips(Object.fromEntries(editing.tips.map((tip) => [tip.therapistId, String(tip.amount)])));
    setTipMethod(editing.tipMethod ?? 'efectivo');
    setNotes(editing.notes ?? '');
    setCompanionName(editing.companionName ?? '');
    setCompanionPhone(editing.companionPhone ?? '');
    setError('');
  }, [editing]);

  const service = services.find((row) => row.id === serviceId);
  const forTwo = (service?.people ?? 1) > 1;

  // Al escribir un teléfono ya registrado se completa el nombre del cliente.
  const known = useKnownCustomer(phone);
  const knownCustomer = known ? customerName(known) : '';
  // Origen ya registrado del cliente: si existe, no se vuelve a preguntar.
  const knownSource = known?.acquisitionSource ?? null;
  useEffect(() => {
    if (known) setName((current) => current.trim() ? current : customerName(known));
  }, [known]);

  const knownPartner = useKnownCustomer(forTwo ? companionPhone : '');
  useEffect(() => {
    if (knownPartner) setCompanionName((current) => current.trim() ? current : customerName(knownPartner));
  }, [knownPartner]);

  useEffect(() => {
    getMarketingMeta().then((meta) => setSources(meta.sources)).catch(() => null);
  }, []);

  const byCategory = useMemo(() => {
    const groups = new Map<string, Service[]>();
    for (const row of services) groups.set(row.category, [...(groups.get(row.category) ?? []), row]);
    return [...groups.entries()];
  }, [services]);

  function chooseService(id: string) {
    setServiceId(id);
    const next = services.find((row) => row.id === id);
    if (next && !editing) setAmount(String(next.publicPrice));
  }

  function toggleTherapist(id: string) {
    setTherapistIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    const tipEntries = therapistIds
      .map((therapistId) => ({ therapistId, amount: Math.max(0, Math.round(Number(tips[therapistId] || 0))) }))
      .filter((tip) => tip.amount > 0);
    try {
      const saved = await saveServiceRecord({
        customerName: name,
        customerPhone: phone,
        serviceId,
        therapistIds,
        paidAt,
        amount: Math.round(Number(amount || 0)),
        paymentMethod,
        tips: tipEntries,
        tipMethod: tipEntries.length ? tipMethod : null,
        notes: notes.trim() || null,
        customerSource: knownSource ? null : customerSource || null,
        companionName: forTwo ? companionName.trim() || null : null,
        companionPhone: forTwo ? companionPhone.trim() || null : null,
      }, editing?.id);
      reset();
      onSaved(saved);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const needed = service?.therapistsRequired ?? 1;
  const missingTherapists = Math.max(0, needed - therapistIds.length);
  const partnerPhoneOk = !companionPhone.trim() || (digits(companionPhone).length === 10 && digits(companionPhone) !== digits(phone));
  const partnerOk = !forTwo || (companionName.trim() !== '' && partnerPhoneOk);
  const canSave = name.trim() && digits(phone).length === 10 && serviceId && therapistIds.length > 0 && missingTherapists === 0 && partnerOk && amount !== '' && !saving;
  const selectedTherapists = therapists.filter((row) => therapistIds.includes(row.id));

  return (
    <form className="adminCard recordForm" onSubmit={submit} data-testid="record-form">
      <h2>{editing ? 'Editar registro' : 'Nuevo registro'}</h2>

      <CustomerFields
        name={name}
        phone={phone}
        onName={setName}
        onPhone={setPhone}
        exclude={forTwo ? [companionPhone] : []}
        nameLabel={forTwo ? 'Nombre (persona 1)' : 'Nombre del cliente'}
        phoneHint={knownCustomer ? <small className="adminSub">Cliente registrado: {knownCustomer}</small> : null}
        testIdPrefix="record"
      />

      <div className="recordGrid">
        <label>¿Cómo nos conoció?
          {knownSource ? (
            <input value={sources.find((option) => option.id === knownSource)?.label ?? knownSource} disabled />
          ) : (
            <select value={customerSource} onChange={(event) => setCustomerSource(event.target.value)} data-testid="record-source">
              <option value="">Sin preguntar</option>
              {sources.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          )}
        </label>
        <label>Servicio
          <select value={serviceId} onChange={(event) => chooseService(event.target.value)} required data-testid="record-service">
            <option value="" disabled>Elige un servicio</option>
            {byCategory.map(([category, rows]) => (
              <optgroup key={category} label={category}>
                {rows.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
              </optgroup>
            ))}
          </select>
          {service ? (
            <small className="adminSub" data-testid="record-service-info">
              {service.durationMinutes} min · {money(service.publicPrice)} · anticipo {money(service.deposit)}
              {forTwo ? ' · dos personas' : needed > 1 ? ` · ${needed} terapeutas para una persona` : ''}
            </small>
          ) : null}
        </label>
        <label>Fecha y hora del cobro
          <input type="datetime-local" value={paidAt} onChange={(event) => setPaidAt(event.target.value)} required data-testid="record-paid-at" />
        </label>
      </div>

      {forTwo ? (
        <section className="recordPartner" aria-labelledby="record-partner-title" data-testid="record-partner">
          <h3 id="record-partner-title">Segunda persona</h3>
          <CustomerFields
            name={companionName}
            phone={companionPhone}
            onName={setCompanionName}
            onPhone={setCompanionPhone}
            exclude={[phone]}
            nameLabel="Nombre (persona 2)"
            phoneLabel="Celular (opcional)"
            phoneRequired={false}
            phonePlaceholder="10 dígitos, si lo comparte"
            phoneHint={
              companionPhone.trim() && digits(companionPhone) === digits(phone)
                ? <small className="adminSub fieldError">Debe ser otro celular que el de la persona 1</small>
                : knownPartner ? <small className="adminSub">Cliente registrado: {customerName(knownPartner)}</small> : null
            }
            testIdPrefix="record-partner"
          />
        </section>
      ) : null}

      <fieldset className="recordFieldset">
        <legend>
          Terapeutas{' '}
          {needed > 1 ? <small className="muted">· este servicio lleva {needed}{forTwo ? ', uno para cada persona' : ''}</small> : null}
        </legend>
        <div className="recordChips">
          {therapists.map((row) => (
            <button
              type="button"
              key={row.id}
              className={`secondaryButton ${therapistIds.includes(row.id) ? 'selected' : ''}`}
              aria-pressed={therapistIds.includes(row.id)}
              onClick={() => toggleTherapist(row.id)}
            >
              {row.name}
            </button>
          ))}
        </div>
        {serviceId && therapistIds.length > 0 && missingTherapists > 0 ? (
          <small className="adminSub fieldError" data-testid="record-therapists-missing">
            {missingTherapists === 1 ? 'Falta elegir 1 terapeuta' : `Faltan ${missingTherapists} terapeutas`}
          </small>
        ) : null}
      </fieldset>

      <div className="recordGrid">
        <label>Monto cobrado (MXN)
          <input type="number" min={0} step={1} onWheel={keepAmount} value={amount} onChange={(event) => setAmount(event.target.value)} required data-testid="record-amount" />
        </label>
        <label>Forma de pago
          <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}>
            {PAYMENT_METHODS.map((method) => <option key={method.id} value={method.id}>{method.label}</option>)}
          </select>
        </label>
      </div>

      <section className="recordTips" aria-label="Propinas">
        <h3>Propinas</h3>
        {selectedTherapists.length === 0 ? <p className="muted">Elige primero a los terapeutas que atendieron.</p> : (
          <div className="recordGrid">
            {selectedTherapists.map((row) => (
              <label key={row.id}>Para {row.name}
                <input
                  type="number"
                  min={0}
                  step={1}
                  onWheel={keepAmount}
                  placeholder="0"
                  value={tips[row.id] ?? ''}
                  onChange={(event) => setTips((current) => ({ ...current, [row.id]: event.target.value }))}
                  data-testid="record-tip"
                />
              </label>
            ))}
            <label>Propina pagada con
              <select value={tipMethod} onChange={(event) => setTipMethod(event.target.value as PaymentMethod)}>
                {PAYMENT_METHODS.map((method) => <option key={method.id} value={method.id}>{method.label}</option>)}
              </select>
            </label>
          </div>
        )}
      </section>

      <label className="recordNotes">Notas
        <input value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Opcional" />
      </label>

      {error ? <div className="errorBox" role="alert">{error}</div> : null}

      <div className="adminRow">
        <button type="submit" className="primaryButton" disabled={!canSave} data-testid="record-save">
          {saving ? 'Guardando…' : editing ? 'Guardar cambios' : 'Registrar'}
        </button>
        {editing ? <button type="button" className="secondaryButton" onClick={onCancel}>Cancelar</button> : null}
      </div>
    </form>
  );
}
