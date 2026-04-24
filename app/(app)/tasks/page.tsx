"use client";

import { useAuth } from "../../context/AuthContext";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import api from "../../lib/api";
import { useState, useEffect } from "react";
import TaskModal from "../components/task_modal";
import UserKanbanBoard from "../components/UserKanbanBoard";

export default function Dashboard() {
  const { user, loading, hasPermission } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);

  const [filterOpen, setFilterOpen] = useState(false);
  const [titleFilter, setTitleFilter] = useState("");
  const [descFilter, setDescFilter] = useState("");

  const isFilterActive =
    titleFilter.trim() !== "" || descFilter.trim() !== "";

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading]);

  /* ---------------- PERMISSIONS ---------------- */
  const canCreate = hasPermission("task", "create");
  const canUpdate = hasPermission("task", "update");
  const canDelete = hasPermission("task", "delete");
  const canViewAllTasks = hasPermission("task_scope", "scope");

  /* ---------------- USERS ---------------- */
  const { data: users = [] } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const res = await api.get("/users/all");
      return res.data?.data || res.data;
    },
  });

  /* ---------------- TASKS ---------------- */
  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks", titleFilter, descFilter, canViewAllTasks, user?.id],
    queryFn: async () => {
      let url = `/tasks/`;
      const params = new URLSearchParams();

      if (titleFilter) params.append("title", titleFilter);
      if (descFilter) params.append("description", descFilter);

      if (!canViewAllTasks) {
        params.append("scope", "assigned");
        if (user?.id) params.append("user_id", user.id);
      }

      if (params.toString()) url += `?${params.toString()}`;

      const res = await api.get(url);
      return res.data;
    },
  });

  /* ---------------- GROUPING ---------------- */
  const groupedTasks = tasks.reduce((acc: any, task: any) => {
    const key = task.assigned_user?.email || "Unassigned";
    if (!acc[key]) acc[key] = [];
    acc[key].push(task);
    return acc;
  }, {});

  const sortedGroups = Object.entries(groupedTasks).sort(([a], [b]) => {
    if (a === "Unassigned") return 1;
    if (b === "Unassigned") return -1;
    return a.localeCompare(b);
  });

  /* ---------------- MUTATIONS ---------------- */

  // ✅ FIXED: Full task create/update only (NOT drag)
  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (editingTask?.id) {
        return api.patch(`/tasks/${editingTask.id}`, data);
      }
      return api.post("/tasks/", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      setModalOpen(false);
      setEditingTask(null);
    },
  });

  // ✅ NEW: SAFE status-only update for drag & drop
  const statusMutation = useMutation({
    mutationFn: async ({
      taskId,
      status,
    }: {
      taskId: number;
      status: string;
    }) => {
      return api.patch(`/tasks/${taskId}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/tasks/${id}`),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["tasks"] }),
  });

  if (loading) return <p className="p-6">Loading...</p>;

  return (
    <div className="ml-64 bg-gray-100 min-h-screen p-6">

      {/* HEADER */}
      <div className="flex justify-between items-center mb-6 bg-white rounded-2xl shadow-sm p-6">
        <h1 className="text-xl font-semibold">Task Dashboard</h1>

        <div className="flex gap-3">

          <button
            onClick={() => setFilterOpen(true)}
            className="relative bg-blue-600 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2"
          >
            <Plus size={14} />
            Add Filters
            {isFilterActive && (
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full" />
            )}
          </button>

          {canCreate && (
            <button
              onClick={() => {
                setEditingTask(null);
                setModalOpen(true);
              }}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2"
            >
              <Plus size={14} />
              Add Task
            </button>
          )}

        </div>
      </div>

      {/* CONTENT */}
      <div className="bg-white rounded-2xl shadow-sm p-6">
        {isLoading ? (
          <p>Loading...</p>
        ) : (
          sortedGroups.map(([userEmail, userTasks]: any) => (
            <div key={userEmail} className="mb-10">

              <p className="font-semibold mb-3">{userEmail}</p>

              <UserKanbanBoard
                tasks={userTasks}
                canUpdate={canUpdate}
                canDelete={canDelete}

                // ✅ FIXED DRAG HANDLER (NO DUPLICATION)
                onStatusChange={(taskId: number, status: string) => {
                  statusMutation.mutate({ taskId, status });
                }}

                onEdit={(task: any) => {
                  setEditingTask(task);
                  setModalOpen(true);
                }}

                onDelete={(id: number) =>
                  deleteMutation.mutate(id)
                }
              />

            </div>
          ))
        )}
      </div>

      {/* FILTER MODAL */}
      {filterOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white w-[400px] rounded-xl p-6">

            <h2 className="text-lg font-semibold mb-4">
              Filter Tasks
            </h2>

            <input
              type="text"
              placeholder="Filter by title"
              value={titleFilter}
              onChange={(e) => setTitleFilter(e.target.value)}
              className="w-full border p-2 rounded mb-3"
            />

            <input
              type="text"
              placeholder="Filter by description"
              value={descFilter}
              onChange={(e) => setDescFilter(e.target.value)}
              className="w-full border p-2 rounded mb-4"
            />

            <div className="flex justify-between">
              <button
                onClick={() => {
                  setTitleFilter("");
                  setDescFilter("");
                  setFilterOpen(false);
                }}
                className="text-gray-500"
              >
                Clear
              </button>

              <button
                onClick={() => setFilterOpen(false)}
                className="bg-blue-600 text-white px-4 py-2 rounded"
              >
                Apply
              </button>
            </div>

          </div>
        </div>
      )}

      {/* MODAL */}
      <TaskModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        users={users}
        initialData={editingTask}
        onSubmit={(data: any) => {
          if (editingTask?.id) {
            saveMutation.mutate({
              ...data,
              id: editingTask.id,
            });
          } else {
            saveMutation.mutate(data);
          }
        }}
      />
    </div>
  );
}