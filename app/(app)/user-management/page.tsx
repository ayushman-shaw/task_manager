"use client";

import { useState } from "react";
import { RefreshCw, Pencil, Trash2, X, Plus } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { User, ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";

type User = {
  id: string;
  email: string;
  roles: { id: string; name: string }[];
  status: string;
};

type Role = {
  id: string;
  name: string;
};

export default function UserManagementPage() {
  const router = useRouter();
  const { user, loading, hasPermission } = useAuth();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10); // default 10 rows
  const [rolesOpen, setRolesOpen] = useState(false);
  const [editRolesOpen, setEditRolesOpen] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [editEmail, setEditEmail] = useState("");
  const [editRoles, setEditRoles] = useState<string[]>([]);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRoles, setNewRoles] = useState<string[]>([]);

  const [filterOpen, setFilterOpen] = useState(false);
  const [filterEmail, setFilterEmail] = useState("");
  const [filterUserId, setFilterUserId] = useState("");
  const [filterRoleId, setFilterRoleId] = useState("");

  const isFilterActive =
    filterEmail.trim() !== "" ||
    filterUserId.trim() !== "" ||
    filterRoleId !== "";

  // const { data, isLoading } = useQuery({
  //   queryKey: ["users", page, filterEmail, filterUserId, filterRoleId],
  //   queryFn: async () => {
  //     let url = `/users/?page=${page}&limit=${limit}`;
  //     if (filterEmail) url += `&email=${filterEmail}`;
  //     if (filterUserId) url += `&user_id=${filterUserId}`;
  //     if (filterRoleId) url += `&role_id=${filterRoleId}`;
  //     const res = await api.get(url);
  //     return res.data;
  //   },
  //   enabled: !!user && hasPermission("user", "view"),
  //   placeholderData: (prev) => prev,
  // });
  const { data, isLoading } = useQuery({
  queryKey: ["users", page, limit, filterEmail, filterUserId, filterRoleId],
  queryFn: async () => {
    let url = `/users/?page=${page}&limit=${limit}`;
    if (filterEmail) url += `&email=${filterEmail}`;
    if (filterUserId) url += `&user_id=${filterUserId}`;
    if (filterRoleId) url += `&role_ids=${filterRoleId}`;
    const res = await api.get(url);
    return res.data;
  },
  enabled: !!user && hasPermission("user", "view"),
  placeholderData: (prev) => prev,
});

  const users = data?.data || [];
  const total = data?.total || 0;

  // const { data: roles = [] } = useQuery({
  //   queryKey: ["roles"],
  //   queryFn: async () => {
  //     const res = await api.get("/roles/?page=1&limit=100");
  //     const data = res.data?.data ?? res.data;
  //     return Array.isArray(data) ? data : [];
  //   },
  //   enabled: !!user,
  // });

  const { data: roles = [] } = useQuery({
    queryKey: ["roles-all"],
    queryFn: async () => {
      const res = await api.get("/roles/all");
      const data = res.data?.data ?? res.data;
      return Array.isArray(data) ? data : [];
    },
    enabled: !!user,
  });

  const updateUserMutation = useMutation({
    mutationFn: async () =>
      api.put(`/users/${editUser?.id}`, {
        email: editEmail,
        role_ids: editRoles,
      }),

    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["users"] });
      setEditUser(null);
    },
  });

  const createUserMutation = useMutation({
    mutationFn: async () =>
      api.post("/users", {
        email: newEmail,
        password: newPassword,
        role_ids: newRoles,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setShowCreateModal(false);
      setNewEmail("");
      setNewPassword("");
      setNewRoles([]);
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/users/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (err: any) => {
      alert(err?.response?.data?.message || "Delete failed");
    },
  });

  if (loading) return <p className="ml-64 p-8">Loading...</p>;
  if (!user) return <p className="ml-64 p-8 text-red-500">Unauthorized</p>;
  if (isLoading) return <p className="ml-64 p-8">Loading users...</p>;
  if (!hasPermission("user", "view")) {
    return (
      <div className="ml-64 p-8 flex flex-col items-center justify-center min-h-[60vh]">
        <div className="bg-white shadow-md rounded-xl p-8 text-center max-w-md">
          <h2 className="text-xl font-semibold text-red-600 mb-2">
            Access Denied
          </h2>
          <p className="text-gray-500 mb-4">
            You don’t have permission to view this page.
          </p>

          <button
            onClick={() => router.push("/tasks")}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const showActions =
    hasPermission("user", "update") || hasPermission("user", "delete");

  return (
    <div className="ml-64 p-8 bg-gray-50 min-h-screen">
      <div className="flex justify-between items-center mb-8 bg-white px-6 py-4 rounded-xl shadow-sm">
        <div>
          <h1 className="text-2xl font-semibold">User Management</h1>
          <p className="text-gray-500 text-sm">Manage users and roles</p>
        </div>

        <div className="flex gap-3">
          {hasPermission("user", "create") && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg"
            >
              + Create User
            </button>
          )}

          <button
            onClick={() =>
              queryClient.invalidateQueries({ queryKey: ["users"] })
            }
            className="px-4 py-2 border rounded-lg flex items-center gap-2"
          >
            <RefreshCw size={16} /> Refresh
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            Show
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="border rounded px-2 py-1"
            >
              {[5, 10, 20, 50].map((num) => (
                <option key={num} value={num}>
                  {num}
                </option>
              ))}
            </select>
            entries
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setFilterOpen(true)}
              className="relative flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm"
            >
              <Plus size={14} /> Add Filters
              {isFilterActive && (
                <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full" />
              )}
            </button>
          </div>
        </div>
        <div className="grid grid-cols-[2fr_2fr_1fr_1fr] border border-gray-200 bg-blue-100 text-sm font-medium px-4 py-3 rounded-t-lg">
          <span>Email</span>
          <span>Role</span>
          <span>Status</span>
          <span className="text-right">Action</span>
        </div>

        <div className="rounded-b-lg overflow-hidden border border-gray-200 bg-white">
          {users.map((userItem: User) => {
            const canEdit = hasPermission("user", "update");
            const canDelete = hasPermission("user", "delete");
            const isSelf = user?.id === userItem.id;

            return (
              <div
                key={userItem.id}
                className="grid grid-cols-[2fr_2fr_1fr_1fr] px-4 py-3 items-center border border-gray-200 bg-white even:bg-gray-50 hover:bg-gray-100 transition"
              >
                <span className="font-medium text-gray-800">
                  {userItem.email}
                </span>
                <span className="text-gray-600">
                  {userItem.roles?.map((r) => r.name).join(", ")}
                </span>
                <span>
                  <span className="px-2 py-1 text-xs bg-green-100 text-green-600 rounded-full">
                    {userItem.status}
                  </span>
                </span>
                <div className="flex justify-end gap-3 text-gray-600">
                  {canEdit && (
                    <button
                      onClick={() => {
                        setEditUser(userItem);
                        setEditEmail(userItem.email);
                        setEditRoles(userItem.roles?.map((r) => r.id) || []);
                      }}
                    >
                      <Pencil size={16} />
                    </button>
                  )}

                  {canDelete && (
                    <button
                      onClick={() => {
                        if (isSelf) {
                          alert("You cannot delete your own account");
                          return;
                        }
                        deleteUserMutation.mutate(userItem.id);
                      }}
                      disabled={isSelf}
                      className={isSelf ? "opacity-50 cursor-not-allowed" : ""}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex justify-center items-center gap-2 mt-4 text-sm">
          <button
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={page === 1}
            className="px-3 py-1 border rounded"
          >
            Previous
          </button>

          {[...Array(Math.ceil(total / limit) || 1)].map((_, i) => (
            <button
              key={i}
              onClick={() => setPage(i + 1)}
              className={`px-3 py-1 rounded ${
                page === i + 1 ? "bg-blue-600 text-white" : "border"
              }`}
            >
              {i + 1}
            </button>
          ))}

          <button
            onClick={() =>
              setPage((p) => Math.min(p + 1, Math.ceil(total / limit)))
            }
            disabled={page >= Math.ceil(total / limit)}
            className="px-3 py-1 border rounded"
          >
            Next
          </button>
        </div>
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-white w-[520px] p-8 rounded-2xl relative shadow-xl">
            <X
              className="absolute top-4 right-4 cursor-pointer text-gray-500"
              onClick={() => setShowCreateModal(false)}
            />
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-blue-100 p-3 rounded-xl">
                <User className="text-blue-600" size={20} />
              </div>
              <div>
                <h2 className="text-xl font-semibold">Create New User</h2>
                <p className="text-sm text-gray-500">
                  Fill in the details to create a new user
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <input
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Enter user email *"
                className="w-full border border-gray-300 px-4 py-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="relative">
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter user password *"
                  className="w-full border border-gray-300 px-4 py-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="relative">
                <div
                  onClick={() => setRolesOpen((prev) => !prev)}
                  className="w-full border border-gray-300 px-4 py-3 rounded-xl cursor-pointer flex justify-between items-center"
                >
                  <span className="text-gray-700 text-sm">
                    {newRoles.length === 0
                      ? "Select Roles"
                      : roles
                          .filter((r) => newRoles.includes(r.id))
                          .map((r) => r.name)
                          .join(", ")}
                  </span>

                  <ChevronDown
                    className={`w-4 h-4 text-gray-400 transition-transform ${
                      rolesOpen ? "rotate-180" : ""
                    }`}
                  />
                </div>
                {rolesOpen && (
                  <div className="absolute z-50 mt-2 w-full bg-white border border-gray-300 rounded-xl shadow-md max-h-[200px] overflow-y-auto">
                    {roles.map((role: Role) => (
                      <label
                        key={role.id}
                        className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={newRoles.includes(role.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setNewRoles((prev) => [...prev, role.id]);
                            } else {
                              setNewRoles((prev) =>
                                prev.filter((id) => id !== role.id),
                              );
                            }
                          }}
                        />
                        <span className="text-gray-700">{role.name}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={() => createUserMutation.mutate()}
              className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-medium"
            >
              Create User
            </button>
          </div>
        </div>
      )}
      {editUser && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-white w-[520px] p-8 rounded-2xl relative shadow-xl">
            <X
              className="absolute top-4 right-4 cursor-pointer text-gray-500"
              onClick={() => setEditUser(null)}
            />
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-blue-100 p-3 rounded-xl flex items-center justify-center">
                <User className="text-blue-600 w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-semibold">Edit User</h2>
                <p className="text-sm text-gray-500">
                  Update user details and roles
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <input
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                placeholder="Enter user email *"
                className="w-full border border-gray-300 px-4 py-3 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="relative">
                <div
                  onClick={() => setEditRolesOpen((prev) => !prev)}
                  className="w-full border border-gray-300 px-4 py-3 rounded-xl cursor-pointer flex justify-between items-center"
                >
                  <span className="text-gray-700 text-sm">
                    {editRoles.length === 0
                      ? "Select Roles"
                      : roles
                          .filter((r) => editRoles.includes(r.id))
                          .map((r) => r.name)
                          .join(", ")}
                  </span>

                  <ChevronDown
                    className={`w-4 h-4 text-gray-400 transition-transform ${
                      editRolesOpen ? "rotate-180" : ""
                    }`}
                  />
                </div>

                {editRolesOpen && (
                  <div className="absolute z-50 mt-2 w-full bg-white border border-gray-300 rounded-xl shadow-md max-h-[200px] overflow-y-auto">
                    {roles.map((role: Role) => (
                      <label
                        key={role.id}
                        className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={editRoles.includes(role.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setEditRoles((prev) => [...prev, role.id]);
                            } else {
                              setEditRoles((prev) =>
                                prev.filter((id) => id !== role.id),
                              );
                            }
                          }}
                        />
                        <span className="text-gray-700">{role.name}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={() => updateUserMutation.mutate()}
              className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-medium"
            >
              Update User
            </button>
          </div>
        </div>
      )}
      {filterOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center">
          <div className="bg-white w-[400px] p-6 rounded-xl relative">
            <X
              className="absolute top-3 right-3 cursor-pointer"
              onClick={() => setFilterOpen(false)}
            />

            <h2 className="text-lg font-semibold mb-4">Filter Users</h2>

            <input
              value={filterEmail}
              onChange={(e) => setFilterEmail(e.target.value)}
              placeholder="Email"
              className="w-full border p-2 mb-3 rounded"
            />

            <select
              value={filterRoleId}
              onChange={(e) => setFilterRoleId(e.target.value)}
              className="w-full border p-2 mb-3 rounded"
            >
              <option value="">All Roles</option>
              {roles.map((role: Role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>

            <div className="flex justify-between">
              <button
                onClick={() => {
                  setFilterEmail("");
                  setFilterUserId("");
                  setFilterRoleId("");
                  setPage(1);
                  queryClient.invalidateQueries({ queryKey: ["users"] });
                  setFilterOpen(false);
                }}
              >
                Clear
              </button>

              <button
                onClick={() => {
                  setPage(1);
                  queryClient.invalidateQueries({ queryKey: ["users"] });
                  setFilterOpen(false);
                }}
                className="bg-blue-600 text-white px-4 py-2 rounded"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
