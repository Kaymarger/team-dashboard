"use client";

import { useState, type ReactNode } from "react";
import { agents } from "@/config/agents";
import { cn } from "@/lib/utils";

export const controlClass =
  "h-12 w-full min-w-0 max-w-full rounded-xl border border-[#5A7190] bg-[#111C33] px-3 text-base text-[#F1F5F9] outline-none transition duration-200 [color-scheme:dark] placeholder:text-[#94A3B8] focus-visible:border-[#5A7190] focus-visible:ring-2 focus-visible:ring-[#93C5FD]";

export function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1", className)}>
      <span className="text-base font-semibold text-[#F1F5F9]">{label}</span>
      {children}
    </label>
  );
}

export function AddedByField({ name = "added_by", label = "Added by" }: { name?: string; label?: string }) {
  return (
    <Field label={label}>
      <select name={name} required defaultValue="" className={controlClass}>
        <option value="" disabled>
          Choose a team member
        </option>
        {agents.map((agent) => (
          <option key={agent} value={agent}>
            {agent}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function RemoveSubjectFields({ today }: { today: string }) {
  return (
    <>
      <Field label="Date removed">
        <input name="date_removed" type="date" required defaultValue={today} className={controlClass} />
      </Field>
      <fieldset className="grid gap-2">
        <legend className="text-base font-semibold text-[#F1F5F9]">Next step</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            ["send_to_client", "Send to client"],
            ["prep_docusign", "Prep in DocuSign"],
          ].map(([value, label]) => (
            <label
              key={value}
              className="flex min-h-11 items-center gap-2 rounded-xl border border-[#5A7190] bg-[#0A1222] px-3 text-base text-[#F1F5F9]"
            >
              <input type="radio" name="next_step" value={value} required className="size-4 accent-[#93C5FD]" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <AddedByField name="submitted_by" label="Submitted by" />
    </>
  );
}

export function AgentField() {
  return (
    <Field label="Agent">
      <select name="agent" required defaultValue="" className={controlClass}>
        <option value="" disabled>
          Select an agent
        </option>
        {agents.map((agent) => (
          <option key={agent} value={agent}>
            {agent}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function SegmentedChoices({
  name,
  options,
  value,
  onChange,
  required,
}: {
  name: string;
  options: readonly string[];
  value?: string;
  onChange?: (value: string) => void;
  required?: boolean;
}) {
  const [internal, setInternal] = useState("");
  const current = value !== undefined ? value : internal;

  function choose(next: string) {
    if (value === undefined) setInternal(next);
    onChange?.(next);
  }

  return (
    <div>
      <input type="hidden" name={name} value={current} required={required} />
      <div role="radiogroup" className="flex flex-wrap gap-1 rounded-xl bg-[#16233F] p-1">
        {options.map((option) => {
          const selected = current === option;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => choose(option)}
              className={cn(
                "min-h-11 flex-1 rounded-lg px-3 text-base leading-tight font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD]",
                selected ? "bg-[#1D4ED8] text-white" : "text-[#CBD5E1] hover:bg-[#1E3A5F] hover:text-[#F1F5F9]",
              )}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}
