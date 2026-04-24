"use client";

import { useState } from "react";
import { RefreshCw, Filter, Plus, Pencil, Trash2, X, User } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

/* ---------------- TYPES ---------------- */

// const PERMISSIONS = [
//   { key: "user", label: "User Management", type: "crud" },
//   { key: "role", label: "Role Management", type: "crud" },
//   { key: "task", label: "Task Management", type: "crud" },
// ];
const PERMISSIONS = [
  { key: "user", label: "User Management", type: "crud" },
  { key: "role", label: "Role Management", type: "crud" },
  { key: "task", label: "Task Management", type: "crud" },
  { key: "task_scope", label: "Task Scope", type: "custom" }, // ✅ NEW
];

type PermissionAction =
  | "view"
  | "create"
  | "update"
  | "delete"
  | "scope"; // ✅ NEW
type ModuleKey = "user" | "role" | "task" | "task_scope";

// type ModuleKey = "user" | "role" | "task";

type PermissionState = Record<
  ModuleKey,
  Partial<Record<PermissionAction, boolean>>
>;

type Role = {
  id: string;
  name: string;
  description: string;
  user_count?: number;
  permissions: PermissionState;
};

/* ---------------- COMPONENT ---------------- */

export default function RoleManagementPage() {
  const [page, setPage] = useState(1);
  // const limit = 2;

  const [limit, setLimit] = useState(10);
  const [openModal, setOpenModal] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);

  const { user, loading, hasPermission } = useAuth();
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [filterRoleId, setFilterRoleId] = useState("");

  const emptyPermissions: PermissionState = {
    user: {},
    role: {},
    task: {},
    task_scope: {},
  };

  const [permissions, setPermissions] =
    useState<PermissionState>(emptyPermissions);

  const [filterOpen, setFilterOpen] = useState(false);
  const [filterName, setFilterName] = useState("");
  const [filterDescription, setFilterDescription] = useState("");
  // const [appliedFilter, setAppliedFilter] = useState("");

  const isFilterActive =
    filterName.trim() !== "" ||
    filterDescription.trim() !== "" ||
    filterRoleId !== "";

  /* ---------------- FETCH ---------------- */

  // const { data, isLoading } = useQuery({
  //   queryKey: ["roles", page, appliedFilter, filterRoleId, limit],
  //   queryFn: async () => {
  //     let url = `/roles/?page=${page}&limit=${limit}`;
  //     if (appliedFilter) url += `&name=${appliedFilter}`;
  //     if (filterRoleId) url += `&role_id=${filterRoleId}`;
  //     const res = await api.get(url);
  //     return res.data;
  //   },
  //   enabled: !!user,
  //   staleTime: 5 * 60 * 1000,
  //   refetchOnWindowFocus: false,
  //   refetchOnMount: false,
  //   placeholderData: (prev) => prev,
  // });

  const { data, isLoading } = useQuery({
    queryKey: [
      "roles",
      page,
      limit,
      filterName,
      filterDescription,
      filterRoleId,
    ],
    queryFn: async () => {
      let url = `/roles/?page=${page}&limit=${limit}`;

      if (filterName.trim()) {
        url += `&name=${encodeURIComponent(filterName.trim())}`;
      }

      if (filterDescription.trim()) {
        url += `&description=${encodeURIComponent(filterDescription.trim())}`;
      }

      if (filterRoleId) {
        url += `&role_id=${filterRoleId}`;
      }

      const res = await api.get(url);
      return res.data;
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    placeholderData: (prev) => prev,
  });
  const { data: roleOptions = [] } = useQuery<Role[]>({
    queryKey: ["roles-all"],
    queryFn: async () => {
      const res = await api.get("/roles/?page=1&limit=100");
      return res.data?.data ?? [];
    },
    enabled: !!user,
  });
  const roles: Role[] = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / limit);

  const canEdit = hasPermission("role", "update");
  const canDelete = hasPermission("role", "delete");
  const canCreate = hasPermission("role", "create");
  const showActions = canEdit || canDelete;

  /* ---------------- MUTATIONS ---------------- */

  const createRoleMutation = useMutation({
    mutationFn: (payload: Role) => api.post("/roles/", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
      setOpenModal(false);
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Role }) =>
      api.put(`/roles/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
      setOpenModal(false);
    },
  });

  const deleteRoleMutation = useMutation({
    mutationFn: (id: string): Promise<any> => api.delete(`/roles/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
  });

  /* ---------------- HELPERS ---------------- */

  // const buildDefaultPermissions = (
  //   existing: Partial<PermissionState> = {},
  // ): PermissionState => {
  //   const obj = {} as PermissionState;

  //   PERMISSIONS.forEach((p) => {
  //     obj[p.key as ModuleKey] = {
  //       view: false,
  //       create: false,
  //       update: false,
  //       delete: false,
  //       view_all: false,
  //       ...(existing[p.key as ModuleKey] || {}),
  //     };
  //   });

  //   return obj;
  // };


  const buildDefaultPermissions = (
  existing: Partial<PermissionState> = {},
): PermissionState => {
  const obj = {} as PermissionState;

  PERMISSIONS.forEach((p) => {
    if (p.key === "task_scope") {
      obj[p.key as ModuleKey] = {
        scope: false,
        ...(existing[p.key as ModuleKey] || {}),
      };
    } else {
      obj[p.key as ModuleKey] = {
        view: false,
        create: false,
        update: false,
        delete: false,
        ...(existing[p.key as ModuleKey] || {}),
      };
    }
  });

  return obj;
};
  // const togglePermission = (module: ModuleKey, action: PermissionAction) => {
  //   setPermissions((prev) => {
  //     const updated = {
  //       ...prev[module],
  //       [action]: !prev[module]?.[action],
  //     };

  //     if (action === "create" && updated.create) updated.view = true;
  //     if (action === "update" && updated.update) updated.view = true;
  //     if (action === "delete" && updated.delete) updated.view = true;
  //     if (action === "view_all" && updated.view_all) updated.view = true;

  //     if (action === "view" && !updated.view) {
  //       updated.create = false;
  //       updated.update = false;
  //       updated.delete = false;
  //       updated.view_all = false;
  //     }

  //     return { ...prev, [module]: updated };
  //   });
  // };

  const togglePermission = (module: ModuleKey, action: PermissionAction) => {
  setPermissions((prev) => {
    const updated = {
      ...prev[module],
      [action]: !prev[module]?.[action],
    };

    // ✅ Skip logic for task_scope
    if (module !== "task_scope") {
      if (action === "create" && updated.create) updated.view = true;
      if (action === "update" && updated.update) updated.view = true;
      if (action === "delete" && updated.delete) updated.view = true;

      if (action === "view" && !updated.view) {
        updated.create = false;
        updated.update = false;
        updated.delete = false;
      }
    }

    return { ...prev, [module]: updated };
  });
};

  // const handleSelectAll = (module: ModuleKey) => {
  //   const actions =
  //     module === "task"
  //       ? ["view", "view_all", "create", "update", "delete"]
  //       : ["view", "create", "update", "delete"];

  //   const allSelected = actions.every(
  //     (a) => permissions[module]?.[a as PermissionAction],
  //   );

  //   const newValues: Partial<Record<PermissionAction, boolean>> = {};

  //   actions.forEach((a) => {
  //     newValues[a as PermissionAction] = !allSelected;
  //   });

  //   setPermissions((prev) => ({
  //     ...prev,
  //     [module]: newValues,
  //   }));
  // };

  const handleSelectAll = (module: ModuleKey) => {
  const actions =
    module === "task_scope"
      ? ["scope"]
      : ["view", "create", "update", "delete"];

  const allSelected = actions.every(
    (a) => permissions[module]?.[a as PermissionAction],
  );

  const newValues: Partial<Record<PermissionAction, boolean>> = {};

  actions.forEach((a) => {
    newValues[a as PermissionAction] = !allSelected;
  });

  setPermissions((prev) => ({
    ...prev,
    [module]: newValues,
  }));
};
  /* ---------------- MODALS ---------------- */

  const openAddModal = () => {
    setEditingRole(null);
    setName("");
    setDescription("");
    setPermissions(buildDefaultPermissions());
    setOpenModal(true);
  };

  const openEditModal = (role: Role) => {
    setEditingRole(role);
    setName(role.name);
    setDescription(role.description);
    setPermissions(buildDefaultPermissions(role.permissions || {}));
    setOpenModal(true);
  };

  const handleSave = () => {
    const payload = { name, description, permissions };

    if (editingRole) {
      updateRoleMutation.mutate({
        id: editingRole.id,
        data: payload as Role,
      });
    } else {
      createRoleMutation.mutate(payload as Role);
    }
  };

  const handleDelete = (role: Role) => {
    if ((role.user_count || 0) > 0) {
      alert("Cannot delete role assigned to users");
      return;
    }
    deleteRoleMutation.mutate(role.id);
  };

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["roles"] });
  };

  if (loading) {
    return <div className="ml-64 p-8 text-gray-600">Loading roles...</div>;
  }

  const getActions = (key: ModuleKey): PermissionAction[] => {
  if (key === "task_scope") return ["scope"];
  return ["view", "create", "update", "delete"];
};
  /* ---------------- UI ---------------- */

  return (
    <div className="ml-64 p-8 bg-gray-50 min-h-screen">
      {/* HEADER */}
      <div className="flex justify-between items-center mb-8 bg-white px-6 py-4 rounded-xl shadow-sm">
        <div>
          <h1 className="text-2xl font-semibold">Role Management</h1>
          <p className="text-gray-500 text-sm">
            Manage roles and permissions efficiently
          </p>
        </div>

        <div className="flex gap-3">
          {canCreate && (
            <button
              onClick={openAddModal}
              className="flex items-center gap-2 px-5 py-2 bg-blue-600 text-white rounded-lg"
            >
              <Plus size={16} /> Add Role
            </button>
          )}
          <button
            onClick={handleRefresh}
            className="flex items-center gap-2 px-4 py-2 border rounded-lg"
          >
            <RefreshCw size={16} /> Refresh
          </button>

          {/* <div className="flex items-center gap-2">
  <span className="text-sm text-gray-600">Rows:</span>

  <input
    type="number"
    min={1}
    value={limit}
    onChange={(e) => {
      const val = Number(e.target.value);
      setLimit(val);
      setPage(1); // reset page when limit changes
    }}
    className="w-20 px-2 py-1 border rounded"
  />
</div> */}

          {/* <button
            onClick={() => setFilterOpen(true)}
            className="relative flex items-center gap-2 px-4 py-2 border rounded-lg"
          >
            <Filter size={16} /> Filter
            {isFilterActive && (
              <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full" />
            )}
          </button> */}

          
        </div>
      </div>

      {/* TABLE */}
      {/* <div className="bg-white rounded-xl shadow-sm overflow-hidden relative">
        {isLoading && (
          <div className="absolute inset-0 bg-white/60 flex items-center justify-center z-10">
            Loading...
          </div>
        )}

        <div className="grid px-6 py-3 text-sm font-medium bg-gray-100 grid-cols-[2fr_2fr_1fr_1fr]">
          <span>Role</span>
          <span>Description</span>
          <span className="text-center">Users</span>
          {showActions && <span className="text-right">Actions</span>}
        </div>

        {roles.map((role: Role) => (
          <div
            key={role.id}
            className="grid px-6 py-4 border-b border-gray-200 last:border-b-0 hover:bg-gray-50 items-center grid-cols-[2fr_2fr_1fr_1fr]"
          >
            <span className="font-medium">{role.name}</span>
            <span className="text-sm text-gray-600">{role.description}</span>

            <span className="text-center">
              <span className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded-full">
                {role.user_count || 0}
              </span>
            </span>

            {showActions && (
              <div className="flex justify-end gap-4">
                {canEdit && (
                  <button
                    onClick={() => openEditModal(role)}
                    className="text-blue-600 text-sm flex items-center gap-1"
                  >
                    <Pencil size={14} /> Edit
                  </button>
                )}

                {canDelete && (
                  <button
                    onClick={() => handleDelete(role)}
                    className="text-red-600 text-sm flex items-center gap-1"
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div> */}
      {/* TABLE CONTAINER */}
      <div className="bg-white rounded-xl shadow-sm p-4">
        {/* TOP CONTROLS */}
        <div className="flex justify-between items-center mb-4">
          {/* LEFT: SHOW ENTRIES */}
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

          {/* RIGHT: SEARCH + FILTER */}
          <div className="flex items-center gap-3">
            {/* <input
              type="text"
              placeholder="Search..."
              value={filterName}
              onChange={(e) => setFilterName(e.target.value)}
              className="border px-3 py-2 rounded-lg text-sm"
            /> */}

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

        {/* TABLE HEADER */}
        <div className="grid grid-cols-[2fr_2fr_1fr_1fr] border border-gray-200 bg-blue-100 text-sm font-medium px-4 py-3 rounded-t-lg">
          <span>Role Name</span>
          <span>Description</span>
          <span>Status</span>
          <span className="text-right">Action</span>
        </div>

        {/* TABLE BODY */}
        <div className="rounded-b-lg overflow-hidden border border-gray-200 bg-white">
          {roles.map((role) => (
            <div
              key={role.id}
              className="grid grid-cols-[2fr_2fr_1fr_1fr] px-4 py-3 items-center border border-gray-200 bg-white even:bg-gray-50 hover:bg-gray-100 transition"
            >
              <span>{role.name}</span>
              <span className="text-gray-600">{role.description}</span>

              {/* STATUS */}
              <span>
                <span className="px-2 py-1 text-xs bg-green-100 text-green-600 rounded-full">
                  Active
                </span>
              </span>

              {/* ACTIONS */}
              <div className="flex justify-end gap-3 text-gray-600">
                {canEdit && (
                  <button onClick={() => openEditModal(role)}>
                    <Pencil size={16} />
                  </button>
                )}

                {canDelete && (
                  <button onClick={() => handleDelete(role)}>
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* PAGINATION */}
        <div className="flex justify-center items-center gap-2 mt-4 text-sm">
          <button
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={page === 1}
            className="px-3 py-1 border rounded"
          >
            Previous
          </button>

          {[...Array(totalPages || 1)].map((_, i) => (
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
            onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            disabled={page === totalPages}
            className="px-3 py-1 border rounded"
          >
            Next
          </button>
        </div>
      </div>

      {/* PAGINATION */}
      {/* <div className="flex justify-center items-center gap-4 mt-6">
        <button
          onClick={() => setPage((p) => Math.max(p - 1, 1))}
          disabled={page === 1}
          className="px-4 py-1 border rounded"
        >
          Prev
        </button>

        <span>
          Page {page} of {totalPages || 1}
        </span>

        <button
          onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
          disabled={page === totalPages}
          className="px-4 py-1 border rounded"
        >
          Next
        </button>
      </div> */}

      {/* FILTER MODAL (UNCHANGED EXACTLY) */}
      {/* {filterOpen && (
        <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50">
          <div className="w-[400px] bg-white rounded-xl p-6 relative">
            <button
              onClick={() => setFilterOpen(false)}
              className="absolute top-3 right-3"
            >
              <X size={18} />
            </button>

            <h2 className="text-lg font-semibold mb-4">Filter Roles</h2>

            <select
              value={filterRoleId}
              onChange={(e) => setFilterRoleId(e.target.value)}
              className="w-full border p-2 mb-4 rounded"
            >
              <option value="">All Roles</option>
              {roleOptions.map((role: Role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>

            <div className="flex justify-between">
              <button
                onClick={() => {
                  setFilterName("");
                  setAppliedFilter("");
                  setFilterRoleId("");
                  setPage(1);
                  setFilterOpen(false);
                }}
                className="text-gray-600"
              >
                Clear
              </button>

              <button
                onClick={() => {
                  setPage(1);
                  setFilterOpen(false);
                }}
                className="bg-blue-600 text-white px-4 py-2 rounded"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )} */}
      {/* FILTER MODAL */}
      {filterOpen && (
        <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50">
          <div className="w-[400px] bg-white rounded-xl p-6 relative">
            <button
              onClick={() => setFilterOpen(false)}
              className="absolute top-3 right-3"
            >
              <X size={18} />
            </button>

            <h2 className="text-lg font-semibold mb-4">Filter Roles</h2>

            {/* ROLE NAME INPUT */}
            <input
              type="text"
              placeholder="Role Name"
              value={filterName}
              onChange={(e) => setFilterName(e.target.value)}
              className="w-full border p-2 mb-3 rounded"
            />

            {/* DESCRIPTION INPUT */}
            <input
              type="text"
              placeholder="Description"
              value={filterDescription}
              onChange={(e) => setFilterDescription(e.target.value)}
              className="w-full border p-2 mb-4 rounded"
            />

            {/* BUTTONS */}
            <div className="flex justify-between">
              <button
                onClick={() => {
                  setFilterName("");
                  setFilterDescription("");
                  setFilterRoleId("");
                  setPage(1);
                  setFilterOpen(false);
                }}
                className="text-gray-600"
              >
                Clear
              </button>

              <button
                onClick={() => {
                  setPage(1);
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

      {openModal && (
        <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50">
          <div className="w-[600px] max-h-[90vh] bg-white rounded-2xl shadow-2xl flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <div className="flex items-center gap-3">
                <div className="bg-blue-100 p-2 rounded-lg">
                  <User className="text-blue-600" />
                </div>
                <h2 className="text-lg font-semibold">
                  {editingRole ? "Edit Role" : "Create Role"}
                </h2>
              </div>

              <button
                onClick={() => setOpenModal(false)}
                className="text-gray-400 hover:text-black"
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-5">
              {/* Role Info */}
              <div className="space-y-3">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Role name"
                  className="w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Description"
                  className="w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              {/* Permissions */}
              <div className="space-y-4">
                {PERMISSIONS.map((perm) => (
                  <div
                    key={perm.key}
                    className="border border-gray-200 rounded-xl p-4 bg-gray-50"
                  >
                    <div className="flex justify-between items-center mb-3">
                      <span className="font-medium text-gray-800">
                        {perm.label}
                      </span>

                      <button
                        onClick={() => handleSelectAll(perm.key as ModuleKey)}
                        className="text-xs text-blue-600 hover:underline"
                      >
                        Select All
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-4">
                      {getActions(perm.key as ModuleKey).map((action) => (
                        <label
                          key={action}
                          className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={
                              permissions[perm.key as ModuleKey]?.[
                                action as PermissionAction
                              ] || false
                            }
                            onChange={() =>
                              togglePermission(
                                perm.key as ModuleKey,
                                action as PermissionAction,
                              )
                            }
                            className="w-4 h-4 accent-blue-600"
                          />
                          <span className="capitalize">{action}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 px-6 py-4 border-t">
              <button
                onClick={() => setOpenModal(false)}
                className="px-4 py-2 rounded-lg border text-gray-600 hover:bg-gray-100"
              >
                Cancel
              </button>

              <button
                onClick={handleSave}
                className="px-5 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
              >
                Save Role
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
