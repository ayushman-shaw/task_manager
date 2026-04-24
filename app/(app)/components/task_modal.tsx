"use client";

import { useState, useEffect } from "react";

export default function TaskModal({
  open,
  onClose,
  onSubmit,
  users,
  initialData,
}: any) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("todo");
  const [userId, setUserId] = useState("");

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || "");
      setDescription(initialData.description || "");
      setStatus(initialData.status || "todo");
      setUserId(initialData.assigned_user_id || "");
    } else {
      setTitle("");
      setDescription("");
      setStatus("todo");
      setUserId("");
    }
  }, [initialData]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white w-full max-w-lg rounded-xl p-6 shadow-xl">
        <h2 className="text-lg font-semibold mb-4">
          {initialData ? "Edit Task" : "Create Task"}
        </h2>

        <div className="space-y-3">
          <input
            placeholder="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full border rounded-md px-3 py-2"
          />

          <textarea
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border rounded-md px-3 py-2"
          />

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full border rounded-md px-3 py-2"
          >
            <option value="todo">Todo</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Done</option>
          </select>

          <select
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="w-full border rounded-md px-3 py-2"
          >
            <option value="">Assign User</option>
            {users.map((u: any) => (
              <option key={u.id} value={u.id}>
                {u.email}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button onClick={onClose} className="text-sm text-gray-500">
            Cancel
          </button>

          <button
            onClick={() =>
              onSubmit({
                title,
                description,
                status,
                user_id: userId || null,
              })
            }
            className="bg-blue-600 text-white px-4 py-1 rounded-md"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}