export type ReservationActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

export type PublicReservationInput = {
  clientName: string;
  phone: string;
  reservedAt: string;
  covers: number;
  preferences?: string;
  notes?: string;
  idempotencyKey: string;
};
