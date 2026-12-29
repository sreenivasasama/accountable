import { useRef } from "react";
import { useForm } from "react-hook-form";
import { api, useApi, useSave } from "../api/client";
import type { Contact, Deal, OrganizationRow } from "../api/types";
import { localDate } from "../lib/dates";
import { parseMoney } from "../lib/format";
import { isClosed, label, PROBABILITY, STAGES, type Stage } from "../lib/stages";
import { changedFields, Field, FormFooter, serverError } from "./Form";
import { Modal } from "./Modal";
import ui from "./ui.module.css";

type Props = { deal?: Deal; stage?: Stage; onClose: () => void };

export function DealForm(props: Props) {
  const organizations = useApi<OrganizationRow[]>("/organizations");
  const contacts = useApi<Contact[]>("/contacts");
  return (
    <Modal title={props.deal ? "Edit deal" : "Add deal"} onClose={props.onClose}>
      {organizations.data && contacts.data && (
        <Fields {...props} organizations={organizations.data} contacts={contacts.data} />
      )}
    </Modal>
  );
}

export function Fields({
  deal,
  stage = "new",
  onClose,
  organizations,
  contacts,
}: Props & { organizations: OrganizationRow[]; contacts: Contact[] }) {
  const startStage = deal?.stage ?? stage;
  const initial = {
    name: deal?.name ?? "",
    organization_id: String(deal?.organization_id ?? ""),
    contact_id: String(deal?.contact_id ?? ""),
    stage: startStage,
    value: deal ? String(deal.value_cents / 100) : "",
    probability: String(deal?.probability ?? PROBABILITY[startStage]),
    close_date: deal?.close_date ?? (isClosed(startStage) ? localDate() : ""),
  };
  const { register, handleSubmit, watch, setValue, formState } = useForm({ defaultValues: initial });
  const { errors } = formState;
  // A probability or close date is sent only when the user typed it, so the stage rules can fill the rest.
  const typed = useRef({ probability: false, close_date: false });
  const current = watch("stage");
  const organization = watch("organization_id");

  const stageChanged = (next: Stage) => {
    if (isClosed(next) || !typed.current.probability) {
      const kept = deal && next === deal.stage ? deal.probability : PROBABILITY[next];
      setValue("probability", String(kept));
    }
    if (!typed.current.close_date)
      setValue("close_date", isClosed(next) && next !== deal?.stage ? localDate() : initial.close_date);
  };

  const save = useSave((values: typeof initial) => {
    const changes: Record<string, unknown> = deal ? changedFields(initial, values) : { ...values };
    delete changes.probability;
    delete changes.close_date;
    if (typed.current.probability && !isClosed(values.stage)) changes.probability = Number(values.probability);
    if (typed.current.close_date || !deal) changes.close_date = values.close_date || null;
    if ("organization_id" in changes) changes.organization_id = Number(changes.organization_id);
    if ("contact_id" in changes) changes.contact_id = Number(changes.contact_id);
    if ("value" in changes) {
      changes.value_cents = parseMoney(values.value);
      delete changes.value;
    }
    return deal ? api(`/deals/${deal.id}`, "PATCH", changes) : api("/deals", "POST", changes);
  });

  return (
    <form className={ui.form} noValidate onSubmit={handleSubmit((v) => save.mutate(v, { onSuccess: onClose }))}>
      <Field label="Name" error={errors.name?.message ?? serverError(save.error, "name")}>
        <input {...register("name", { validate: (v) => !!v.trim() || "Enter a name." })} />
      </Field>
      <Field label="Organization" error={errors.organization_id?.message}>
        <select
          {...register("organization_id", {
            required: "Choose an organization.",
            onChange: () => setValue("contact_id", ""),
          })}
        >
          <option value="">Choose an organization</option>
          {organizations.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Main contact" error={errors.contact_id?.message ?? serverError(save.error, "contact_id")}>
        <select {...register("contact_id", { required: "Choose a main contact." })}>
          <option value="">Choose a contact</option>
          {contacts
            .filter((c) => String(c.organization_id) === organization)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </select>
      </Field>
      <div className={ui.pair}>
        <Field label="Stage">
          <select {...register("stage", { onChange: (e) => stageChanged(e.target.value) })}>
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {label(s)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Value (US$)" error={errors.value?.message ?? serverError(save.error, "value_cents")}>
          <input
            inputMode="decimal"
            {...register("value", {
              validate: (v) => parseMoney(v) !== null || "Enter an amount of zero or more.",
            })}
          />
        </Field>
        <Field
          label="Probability (%)"
          error={errors.probability?.message ?? serverError(save.error, "probability")}
        >
          <input
            type="number"
            min={0}
            max={100}
            disabled={isClosed(current)}
            {...register("probability", {
              onChange: () => (typed.current.probability = true),
              validate: (v) =>
                isClosed(current) ||
                (/^\d+$/.test(v ?? "") && Number(v) <= 100) ||
                "Enter a whole number from 0 to 100.",
            })}
          />
        </Field>
        <Field label="Close date" error={errors.close_date?.message ?? serverError(save.error, "close_date")}>
          <input
            type="date"
            {...register("close_date", {
              required: "Enter a close date.",
              onChange: () => (typed.current.close_date = true),
            })}
          />
        </Field>
      </div>
      <FormFooter onClose={onClose} saving={save.isPending} error={save.error} />
    </form>
  );
}
