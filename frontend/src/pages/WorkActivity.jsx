import { useState } from "react";
import { PageHeader, SegmentedControl, StatusBadge } from "../components/ui";
import { DataTable } from "../components/ui/Table";

export function WorkActivity() {
  const [role, setRole] = useState("Tous");
  const activity = [
    {
      person: "Sara Magasin",
      role: "Magasin",
      task: "Confirmation de commande",
      status: "confirmed",
      time: "10:42",
    },
    {
      person: "Nabil Stock",
      role: "Stock",
      task: "Réception fournisseur",
      status: "delivered",
      time: "09:18",
    },
    {
      person: "Yacine Livreur",
      role: "Livraison",
      task: "Commande récupérée",
      status: "shipped",
      time: "Hier 16:30",
    },
  ];
  const filtered =
    role === "Tous" ? activity : activity.filter((a) => a.role === role);
  return (
    <>
      <PageHeader title="Suivi du travail" />
      <SegmentedControl
        options={[
          { value: "Tous", label: "Tous" },
          { value: "Magasin", label: "Magasin" },
          { value: "Stock", label: "Stock" },
          { value: "Livraison", label: "Livraison" },
        ]}
        value={role}
        onChange={setRole}
      />
      <div className="mt-4">
        <DataTable headers={["Personne", "Rôle", "Tâche", "Statut", "Heure"]}>
          {filtered.map((a, i) => (
            <tr key={i} className="border-b border-line last:border-0">
              <td className="px-4 py-3">{a.person}</td>
              <td className="px-4 py-3">{a.role}</td>
              <td className="px-4 py-3">{a.task}</td>
              <td className="px-4 py-3">
                <StatusBadge status={a.status} />
              </td>
              <td className="px-4 py-3">{a.time}</td>
            </tr>
          ))}
        </DataTable>
      </div>
    </>
  );
}
