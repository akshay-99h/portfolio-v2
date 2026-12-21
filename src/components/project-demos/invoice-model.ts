export type Invoice = {
  id: number;
  status: "Draft" | "Sent" | "Paid";
  client: string;
  due: string;
  hours: number;
  rate: string;
  qa: boolean;
};

export const exampleInvoice: Invoice = {
  id: 8,
  status: "Draft",
  client: "Ridge Works",
  due: "2026-04-30",
  hours: 3,
  rate: "2000",
  qa: false,
};

export function invoiceTotal(invoice: Invoice) {
  const { client, rate, due, hours, qa } = invoice;
  if (
    !client.trim() ||
    !/^[1-9]\d{0,5}$/.test(rate) ||
    !Number.isInteger(hours) ||
    hours < 1 ||
    hours > 24 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(due) ||
    !Number.isFinite(Date.parse(due)) ||
    new Date(due).toISOString().slice(0, 10) !== due
  )
    return null;
  return hours * Number(rate) + (qa ? 1000 : 0);
}

export function saveInvoice(records: Invoice[], draft: Invoice) {
  const previous = records.find((item) => item.id === draft.id);
  if (
    invoiceTotal(draft) === null ||
    draft.status !== "Draft" ||
    (previous && previous.status !== "Draft")
  )
    return records;
  return [draft, ...records.filter((item) => item.id !== draft.id)];
}

export function advanceInvoice(records: Invoice[], id: number) {
  return records.map(
    (item): Invoice =>
      item.id !== id || item.status === "Paid"
        ? item
        : {
            ...item,
            status: item.status === "Draft" ? "Sent" : "Paid",
          },
  );
}

export function duplicateInvoice(records: Invoice[], source: Invoice): Invoice {
  return {
    ...source,
    id: Math.max(source.id, ...records.map((item) => item.id)) + 1,
    status: "Draft",
  };
}
