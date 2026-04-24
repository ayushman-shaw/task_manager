"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Trash2, Pencil, GripVertical } from "lucide-react";

export default function TaskCard({
  task,
  onEdit,
  onDelete,
  canEdit,
  canDelete,
  canDrag,
}: any) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({
      id: task.id,
      disabled: !canDrag, // 🔥 IMPORTANT
    });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md"
    >
      <div className="flex justify-between items-start gap-2">

        {/* LEFT */}
        <div className="flex gap-2">

          {/* DRAG HANDLE */}
          {canDrag && (
            <div
              {...attributes}
              {...listeners}
              className="cursor-grab text-gray-400 mt-1"
            >
              <GripVertical size={16} />
            </div>
          )}

          <div>
            <p className="font-medium text-sm">{task.title}</p>
            <p className="text-xs text-gray-500 mt-1">
              {task.description}
            </p>
          </div>
        </div>

        {/* ACTIONS */}
        <div className="flex gap-2">

          {canEdit && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit(task);
              }}
            >
              <Pencil size={14} />
            </button>
          )}

          {canDelete && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(task.id);
              }}
            >
              <Trash2 size={14} className="text-red-500" />
            </button>
          )}

        </div>
      </div>
    </div>
  );
}