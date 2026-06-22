import React, { useState, useEffect } from "react";
import { User, UserRole, Department } from "../types";
import {
  Plus,
  Upload,
  Search,
  FileUp,
  Trash2,
  Edit2,
  Key,
  RefreshCw,
  Eye,
  EyeOff,
  AlertTriangle,
  X,
} from "lucide-react";
import { authFetch } from "@/api/http";
import { mapFormToHrCreatePayload } from "@/utils/hrUserMappers";
import { LoadingState, Modal } from "@/components/ui/primitives";


const normalizeUser = (u: any): User => ({
  id: u.id,
  name: u.name ?? u.fullName ?? "",
  email: u.email ?? "",
  role: u.role ?? u.userRole,
  department: u.department ?? "",
  group: u.group ?? "General",
  avatarUrl:
    u.avatarUrl ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(
      u.name ?? u.fullName ?? "User"
    )}&background=random`,
  points: u.points ?? 0,
});

const createUserByHr = async (formData: Partial<User>) => {
  const payload = mapFormToHrCreatePayload(formData);

  return authFetch("/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });
};

export const UserManagement: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // User Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState<Partial<User>>({
    role: UserRole.LEARNER,
    department: Department.ENGINEERING,
    group: "General",
    password: "",
    phoneNumber: "",
  });

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        const data = await authFetch("/users/organization/users");
        setUsers(data.map(normalizeUser));
      } catch (err: any) {
        console.error(err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  // Delete State
  const [userToDelete, setUserToDelete] = useState<string | null>(null);

  const filteredUsers = users.filter(
    (user) =>
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.department.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const generatePassword = () => {
    const chars =
      "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
    let pass = "";
    for (let i = 0; i < 12; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData({ ...formData, password: pass });
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData({
      role: UserRole.LEARNER,
      department: Department.ENGINEERING,
      group: "General",
      password: "",
    });
    generatePassword(); // Auto-generate on open
    setIsModalOpen(true);
    setShowPassword(false);
  };

  const handleOpenEdit = (user: User) => {
    setEditingId(user.id);
    setFormData({ ...user, password: user.password || "" }); // Populate if available, else blank
    setIsModalOpen(true);
    setShowPassword(false);
  };

  const handleDeleteUser = (id: string) => {
    setUserToDelete(id);
  };

  const confirmDelete = async () => {
    if (!userToDelete) return;

    try {
      await authFetch(`/users/${userToDelete}`, {
        method: "DELETE",
      });

      setUsers((prev) => prev.filter((u) => u.id !== userToDelete));
      setUserToDelete(null);
    } catch (err) {
      console.error("Failed to delete user", err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email) return;

    try {
      if (editingId) {
        // UPDATE (unchanged unless backend also has HR-specific update rules)
        const updated = await authFetch(`/users/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(formData),
        });

        setUsers((prev) => prev.map((u) => (u.id === editingId ? normalizeUser(updated) : u)));
      } else {
        // ✅ HR CREATE (correct payload)
        const created = await createUserByHr(formData);

        setUsers((prev) => [normalizeUser(created), ...prev]);
      }

      setIsModalOpen(false);
    } catch (err) {
      console.error("Failed to save user", err);
    }
  };

  return (
    <div className="tu-card overflow-hidden">
      <div className="tu-card-header">
        <div className="tu-search-wrap w-full sm:w-72">
          <Search className="w-4 h-4" />
          <input
            type="text"
            placeholder="Search users…"
            className="tu-input tu-input-with-icon"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setIsBulkOpen(true)}
            className="tu-btn tu-btn-secondary flex-1 sm:flex-none"
          >
            <Upload className="w-4 h-4" /> Bulk Upload
          </button>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="tu-btn tu-btn-primary flex-1 sm:flex-none"
          >
            <Plus className="w-4 h-4" /> Add User
          </button>
        </div>
      </div>

      <div className="tu-table-wrap">
        {loading && <LoadingState message="Loading users…" />}

        {error && (
          <div className="tu-card-body">
            <div className="tu-alert-error">Failed to load users: {error}</div>
          </div>
        )}

        {!loading && !error && (
        <table className="tu-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Department</th>
              <th>Group</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((user) => (
              <tr key={user.id}>
                <td>
                  <div className="flex items-center gap-3">
                  <img
                    src={user.avatarUrl}
                    alt=""
                    className="w-9 h-9 rounded-full ring-2 ring-brand-green/10"
                  />
                  <div>
                    <div className="font-semibold text-slate-900">
                      {user.name}
                    </div>
                    <div className="text-slate-500 text-xs">{user.email}</div>
                  </div>
                  </div>
                </td>
                <td>
                  <span
                    className={`tu-badge ${
                      user.role === UserRole.ADMIN
                        ? "tu-badge-purple"
                        : user.role === UserRole.MANAGER
                        ? "tu-badge-yellow"
                        : "tu-badge-slate"
                    }`}
                  >
                    {user.role}
                  </span>
                </td>
                <td className="text-slate-600">{user.department}</td>
                <td className="text-slate-500">{user.group}</td>
                <td className="text-right">
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(user)}
                      className="tu-btn tu-btn-ghost tu-btn-icon"
                      title="Edit User"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteUser(user.id)}
                      className="tu-btn tu-btn-ghost tu-btn-icon text-red-600 hover:bg-red-50"
                      title="Delete User"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        )}
      </div>

      {/* Add/Edit User Modal */}
      {isModalOpen && (
        <Modal
          title={editingId ? "Edit User" : "Create New User"}
          onClose={() => setIsModalOpen(false)}
          size="lg"
          footer={
            <>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="tu-btn tu-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="user-form"
                className="tu-btn tu-btn-primary"
              >
                {editingId ? "Update User" : "Create User"}
              </button>
            </>
          }
        >
            <form id="user-form" onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="tu-label">Full Name</label>
                <input
                  required
                  type="text"
                  className="tu-input"
                  value={formData.name || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="tu-label">Email</label>
                <input
                  required
                  type="email"
                  className="tu-input"
                  value={formData.email || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="tu-label">Password</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Key className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input
                      type={showPassword ? "text" : "password"}
                      className="tu-input pl-9 pr-10 font-mono text-sm"
                      value={formData.password || ""}
                      onChange={(e) =>
                        setFormData({ ...formData, password: e.target.value })
                      }
                      placeholder={
                        editingId
                          ? "Enter to reset…"
                          : "Generated automatically"
                      }
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={generatePassword}
                    className="tu-btn tu-btn-secondary tu-btn-icon"
                    title="Generate Random Password"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
                {editingId && (
                  <p className="text-xs text-slate-500 mt-1">
                    Leave as is to keep current password, or type to reset.
                  </p>
                )}
              </div>

              <div>
                <label className="tu-label">Phone Number</label>
                <input
                  type="text"
                  className="tu-input"
                  value={formData.phoneNumber || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, phoneNumber: e.target.value })
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="tu-label">Department</label>
                  <select
                    className="tu-select"
                    value={formData.department}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        department: e.target.value as Department,
                      })
                    }
                  >
                    {Object.values(Department).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="tu-label">Role</label>
                  <select
                    className="tu-select"
                    value={formData.role}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        role: e.target.value as UserRole,
                      })
                    }
                  >
                    {Object.values(UserRole).map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="tu-label">Group (Optional)</label>
                <input
                  type="text"
                  className="tu-input"
                  value={formData.group || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, group: e.target.value })
                  }
                />
              </div>
            </form>
        </Modal>
      )}

      {/* Bulk Upload Modal */}
      {isBulkOpen && (
        <Modal title="Bulk User Upload" onClose={() => setIsBulkOpen(false)}>
            <p className="text-sm text-slate-500 mb-6">
              Upload a CSV file containing user details (Name, Email, Role,
              Department).
            </p>

            <div className="border-2 border-dashed border-[var(--border)] rounded-xl p-8 flex flex-col items-center justify-center text-center bg-[var(--surface)] hover:bg-white transition cursor-pointer">
              <FileUp className="w-10 h-10 text-brand-green mb-3" />
              <p className="text-sm font-semibold text-slate-700">
                Click to upload or drag and drop
              </p>
              <p className="text-xs text-slate-400 mt-1">
                CSV or Excel (max 5MB)
              </p>
              <input type="file" className="hidden" />
            </div>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      {userToDelete && (
        <div className="tu-modal-overlay" onClick={() => setUserToDelete(null)}>
          <div className="tu-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tu-modal-body text-center">
              <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-7 h-7 text-red-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                Delete User?
              </h3>
              <p className="text-sm text-slate-600 mb-6">
                Are you sure you want to delete this user? This action cannot be
                undone and all progress data will be removed.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setUserToDelete(null)}
                  className="tu-btn tu-btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="tu-btn tu-btn-danger flex-1"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
