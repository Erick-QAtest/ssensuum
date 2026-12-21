'use client';

import { KeyboardEvent, ReactNode, useEffect, useId, useRef, useState } from 'react';
import { searchCustomers, suggestCustomers } from '../../lib/api';
import type { CustomerWithStage } from '../../lib/types';
import { formatPhone } from './records';

export function digits(value: string) {
  return value.replace(/\D/g, '').slice(-10);
}

export function customerName(customer: CustomerWithStage) {
  return `${customer.firstName} ${customer.lastName}`.trim();
}

// Cliente ya registrado con exactamente ese celular (10 dígitos), o null.
export function useKnownCustomer(phone: string) {
  const [match, setMatch] = useState<CustomerWithStage | null>(null);
  useEffect(() => {
    const number = digits(phone);
    setMatch(null);
    if (number.length !== 10) return;
    let active = true;
    searchCustomers(number)
      .then((rows) => { if (active) setMatch(rows.find((row) => row.phone === number) ?? null); })
      .catch(() => null);
    return () => { active = false; };
  }, [phone]);
  return match;
}

type Field = 'name' | 'phone';

type Props = {
  name: string;
  phone: string;
  onName: (value: string) => void;
  onPhone: (value: string) => void;
  // Celulares que no se sugieren (p. ej. la otra persona de la pareja).
  exclude?: string[];
  nameLabel?: string;
  phoneLabel?: string;
  phoneRequired?: boolean;
  phonePlaceholder?: string;
  phoneHint?: ReactNode;
  testIdPrefix: string;
};

// Nombre y celular con sugerencias de clientes ya registrados mientras se escribe en cualquiera de los dos.
export function CustomerFields({
  name, phone, onName, onPhone, exclude = [], nameLabel = 'Nombre del cliente', phoneLabel = 'Celular',
  phoneRequired = true, phonePlaceholder = '10 dígitos', phoneHint, testIdPrefix,
}: Props) {
  const listId = useId();
  const [field, setField] = useState<Field | null>(null);
  const [options, setOptions] = useState<CustomerWithStage[]>([]);
  const [highlight, setHighlight] = useState(-1);
  // Tras elegir una sugerencia no se vuelve a abrir la lista hasta que se edite el campo.
  const [picked, setPicked] = useState(false);
  const request = useRef(0);

  const query = field === 'name' ? name.trim() : field === 'phone' ? digits(phone) : '';
  const longEnough = field === 'name' ? query.length >= 2 : query.length >= 3;
  const excluded = exclude.map(digits).filter((value) => value.length === 10).join(',');

  useEffect(() => {
    const id = ++request.current;
    if (!field || picked || !longEnough) {
      setOptions([]);
      return;
    }
    const timer = setTimeout(() => {
      suggestCustomers(query)
        .then((rows) => {
          if (id !== request.current) return;
          const skip = excluded ? excluded.split(',') : [];
          setOptions(rows.filter((row) => !skip.includes(row.phone)));
          setHighlight(-1);
        })
        .catch(() => { if (id === request.current) setOptions([]); });
    }, 200);
    return () => clearTimeout(timer);
  }, [field, query, longEnough, picked, excluded]);

  function choose(customer: CustomerWithStage) {
    onName(customerName(customer));
    onPhone(customer.phone);
    setPicked(true);
    setOptions([]);
    setHighlight(-1);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!options.length) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlight((current) => (current + 1) % options.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlight((current) => (current <= 0 ? options.length - 1 : current - 1));
    } else if (event.key === 'Enter' && highlight >= 0) {
      event.preventDefault();
      choose(options[highlight]);
    } else if (event.key === 'Escape') {
      setOptions([]);
    }
  }

  function list(forField: Field) {
    if (field !== forField || options.length === 0) return null;
    return (
      <ul className="customerSuggest" id={listId} role="listbox" aria-label="Clientes registrados" data-testid={`${testIdPrefix}-suggestions`}>
        {options.map((customer, index) => (
          <li
            key={customer.id}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === highlight}
            className={index === highlight ? 'active' : ''}
            // mousedown para que el campo no pierda el foco y cierre la lista antes del clic.
            onMouseDown={(event) => { event.preventDefault(); choose(customer); }}
          >
            <strong>{customerName(customer) || 'Sin nombre'}</strong>
            <span>{formatPhone(customer.phone)} · {customer.visits === 1 ? '1 visita' : `${customer.visits} visitas`}</span>
          </li>
        ))}
      </ul>
    );
  }

  function comboProps(forField: Field) {
    const open = field === forField && options.length > 0;
    return {
      role: 'combobox' as const,
      'aria-autocomplete': 'list' as const,
      'aria-expanded': open,
      'aria-controls': open ? listId : undefined,
      'aria-activedescendant': open && highlight >= 0 ? `${listId}-${highlight}` : undefined,
      autoComplete: 'off',
      onFocus: () => setField(forField),
      onBlur: () => setField((current) => (current === forField ? null : current)),
      onKeyDown,
    };
  }

  return (
    <div className="recordGrid">
      <div className="suggestField">
        <label>{nameLabel}
          <input
            {...comboProps('name')}
            value={name}
            onChange={(event) => { setPicked(false); onName(event.target.value); }}
            placeholder="Escribe para buscar"
            required
            data-testid={`${testIdPrefix}-name`}
          />
        </label>
        {list('name')}
      </div>
      <div className="suggestField">
        <label>{phoneLabel}
          <input
            {...comboProps('phone')}
            value={phone}
            onChange={(event) => { setPicked(false); onPhone(event.target.value); }}
            inputMode="tel"
            placeholder={phonePlaceholder}
            required={phoneRequired}
            data-testid={`${testIdPrefix}-phone`}
          />
          {phoneHint}
        </label>
        {list('phone')}
      </div>
    </div>
  );
}
