import {
  Clock,
  ClipboardCheck,
  Truck,
  CircleCheck,
  CircleX,
} from "lucide-react";

export const STATUS = {
  pending: {
    label: "En attente",
    classes: "bg-signal-soft text-signal-ink",
    icon: Clock,
  },
  confirmed: {
    label: "Confirmée",
    classes: "bg-info-soft text-info",
    icon: ClipboardCheck,
  },
  shipped: {
    label: "Expédiée",
    classes: "bg-transit-soft text-transit",
    icon: Truck,
  },
  delivered: {
    label: "Livrée",
    classes: "bg-success-soft text-success",
    icon: CircleCheck,
  },
  cancelled: {
    label: "Annulée",
    classes: "bg-danger-soft text-danger",
    icon: CircleX,
  },
};
