import { useState } from "react";
import { useStore } from "../store/Store";
import {
  Alert,
  Button,
  Card,
  Field,
  Input,
  PageHeader,
  Select,
} from "../components/ui";
import { DataTable } from "../components/ui/Table";
import { api } from "../lib/api";

const initialStaff = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role: "warehouse",
};

const statusNames = {
  pending: "En attente",
  approved: "Approuvé",
  blocked: "Bloqué",
};

export function AdminUsers() {
  const { staffUsers, user, reload, dispatch } = useStore();
  const [statusFilter, setStatusFilter] = useState("");
  const [staff, setStaff] = useState(initialStaff);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const shown = staffUsers.filter(
    (account) => !statusFilter || account.account_status === statusFilter,
  );

  const changeStatus = async (account, action) => {
    setError("");
    try {
      if (action === "approve") await api.approveUser(account.id);
      else await api.blockUser(account.id);
      await reload();
      dispatch({ type: "TOAST", message: "Compte mis à jour" });
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const createAccount = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.createStaff(staff);
      setStaff(initialStaff);
      await reload();
      dispatch({ type: "TOAST", message: "Compte du personnel créé" });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader title="Gestion des utilisateurs" />
      {error && <Alert type="danger">{error}</Alert>}
      <Card className="mb-6">
        <h2 className="mb-4 font-display text-xl font-semibold">
          Créer un compte du personnel
        </h2>
        <form
          onSubmit={createAccount}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          <Field label="Nom">
            <Input
              value={staff.name}
              onChange={(event) =>
                setStaff({ ...staff, name: event.target.value })
              }
              required
            />
          </Field>
          <Field label="Email">
            <Input
              type="email"
              value={staff.email}
              onChange={(event) =>
                setStaff({ ...staff, email: event.target.value })
              }
              required
            />
          </Field>
          <Field label="Téléphone">
            <Input
              value={staff.phone}
              onChange={(event) =>
                setStaff({ ...staff, phone: event.target.value })
              }
            />
          </Field>
          <Field label="Mot de passe">
            <Input
              type="password"
              minLength={8}
              value={staff.password}
              onChange={(event) =>
                setStaff({ ...staff, password: event.target.value })
              }
              required
            />
          </Field>
          <Field label="Rôle">
            <Select
              value={staff.role}
              onChange={(event) =>
                setStaff({ ...staff, role: event.target.value })
              }
            >
              <option value="warehouse">Magasin</option>
              <option value="stock_manager">Gestionnaire de stock</option>
              <option value="admin">Administrateur</option>
            </Select>
          </Field>
          <div className="flex items-end">
            <Button type="submit" disabled={submitting}>
              {submitting ? "Création…" : "Créer le compte"}
            </Button>
          </div>
        </form>
      </Card>
      <div className="mb-4 max-w-xs">
        <Field label="Filtrer par statut">
          <Select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="">Tous les statuts</option>
            <option value="pending">En attente</option>
            <option value="approved">Approuvés</option>
            <option value="blocked">Bloqués</option>
          </Select>
        </Field>
      </div>
      <DataTable
        headers={["Nom", "Email", "Rôle", "Statut", "Actions"]}
      >
        {shown.map((account) => (
          <tr
            key={account.id}
            className="border-b border-line last:border-0"
          >
            <td className="px-4 py-3 font-medium">{account.name}</td>
            <td className="px-4 py-3">{account.email}</td>
            <td className="px-4 py-3">{account.role}</td>
            <td className="px-4 py-3">
              {statusNames[account.account_status] || account.account_status}
            </td>
            <td className="px-4 py-3">
              <div className="flex gap-2">
                {account.account_status === "pending" && (
                  <Button
                    size="sm"
                    onClick={() => changeStatus(account, "approve")}
                  >
                    Approuver
                  </Button>
                )}
                {account.account_status !== "blocked" &&
                  account.id !== user?.id && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => changeStatus(account, "block")}
                    >
                      Bloquer
                    </Button>
                  )}
              </div>
            </td>
          </tr>
        ))}
      </DataTable>
    </>
  );
}
