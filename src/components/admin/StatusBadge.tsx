import { STATUS_LABEL } from "@/lib/format";
import type { BookingStatus } from "@/lib/types";

const STYLES: Record<BookingStatus, string> = {
  PENDING: "bg-pending/15 text-pending",
  CONFIRMED: "bg-free/15 text-free",
  REJECTED: "bg-booked/15 text-booked",
  CANCELLED: "bg-white/10 text-cream/70",
};

export default function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-bold ${STYLES[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}
