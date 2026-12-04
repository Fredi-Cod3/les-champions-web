export type BookingStatus = "PENDING" | "CONFIRMED" | "REJECTED" | "CANCELLED";

/** Statut d'une heure dans le planning public (calculé par la base). */
export type SlotStatus = "AVAILABLE" | "PENDING" | "CONFIRMED" | "BLOCKED" | "PAST";

export interface Settings {
  id: number;
  daytime_price: number;
  evening_price: number;
  evening_start_hour: number;
  opening_time: string; // "06:00:00"
  closing_time: string; // "00:00:00" = minuit
  whatsapp_number: string;
  opening_days: number[]; // 0 = dimanche ... 6 = samedi
  daily_request_limit: number;
  pending_alert_hours: number;
  address: string;
}

export interface Regulation {
  id: string;
  title: string;
  content: string;
  sort_order: number;
  /** null = règle générale ; sinon carte de catégorie avec icône */
  icon: RegulationIcon | null;
  /** true = carte mise en évidence (ex. interdictions) */
  highlight: boolean;
  updated_at: string;
}

export type RegulationIcon = "hygiene" | "no-smoking" | "health" | "clean" | "info";

export interface StatusHistory {
  id: string;
  booking_id: string;
  old_status: BookingStatus | null;
  new_status: BookingStatus;
  changed_by: string | null;
  changed_at: string;
}

export interface Booking {
  id: string;
  customer_name: string;
  customer_phone: string;
  booking_date: string; // YYYY-MM-DD
  start_time: string; // "14:00:00"
  end_time: string; // "16:00:00"
  duration: number;
  total_price: number;
  status: BookingStatus;
  created_at: string;
  updated_at: string;
  booking_status_history?: StatusHistory[];
}

export interface BlockedSlot {
  id: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  reason: string | null;
  created_at: string;
}

export interface Slot {
  slot_hour: number;
  slot_status: SlotStatus;
}

/** Ce dont le planning public a besoin (calculé côté serveur à partir de settings). */
export interface PublicBookingConfig {
  openHour: number;
  closeHour: number; // 24 = minuit
  eveningStart: number;
  dayPrice: number;
  eveningPrice: number;
  openingDays: number[];
}

export type BookingResult =
  | {
      ok: true;
      booking: {
        id: string;
        date: string;
        startHour: number;
        endHour: number;
        hours: number;
        price: number;
      };
      whatsappUrl: string;
    }
  | { ok: false; error: string };
