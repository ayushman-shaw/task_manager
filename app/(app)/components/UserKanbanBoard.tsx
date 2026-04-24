"use client";

import {
  DndContext,
  closestCorners,
  useSensor,
  useSensors,
  PointerSensor,
  useDroppable,
  DragOverlay,
} from "@dnd-kit/core";

import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

import { useState, useEffect } from "react";
import TaskCard from "../components/TaskCard";

const columns = ["todo", "in_progress", "done"];

function Column({ id, children }: any) {
  const { setNodeRef } = useDroppable({ id });

  return (
    <div ref={setNodeRef} className="bg-gray-50 rounded-xl p-3 min-h-[200px]">
      {children}
    </div>
  );
}

export default function UserKanbanBoard({
  tasks,
  onStatusChange,
  onEdit,
  onDelete,
  canUpdate, // 🔥 NEW
  canDelete, // 🔥 NEW
}: any) {
  const [items, setItems] = useState(tasks);
  const [activeTask, setActiveTask] = useState<any>(null);

  useEffect(() => {
    setItems(tasks);
  }, [tasks]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  );

  const getTasksByStatus = (status: string) =>
    items.filter((t: any) => t.status === status);

  const handleDragStart = (event: any) => {
    const task = items.find((t: any) => t.id === event.active.id);
    setActiveTask(task);
  };

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over || !canUpdate) return; // 🔥 permission guard

    const taskId = active.id;

    const newStatus = columns.includes(over.id)
      ? over.id
      : items.find((t: any) => t.id === over.id)?.status;

    if (!newStatus) return;

    const updated = items.map((task: any) =>
      task.id === taskId ? { ...task, status: newStatus } : task
    );

    setItems(updated);
    onStatusChange(taskId, newStatus);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="grid grid-cols-3 gap-4">

        {columns.map((col) => (
          <Column key={col} id={col}>
            <h3 className="text-sm font-semibold mb-3 capitalize">
              {col.replace("_", " ")}
            </h3>

            <SortableContext
              items={getTasksByStatus(col).map((t: any) => t.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3 min-h-[100px]">
                {getTasksByStatus(col).map((task: any) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    canEdit={canUpdate}
                    canDelete={canDelete}
                    canDrag={canUpdate} // 🔥 drag only if update allowed
                  />
                ))}
              </div>
            </SortableContext>
          </Column>
        ))}

      </div>

      <DragOverlay>
        {activeTask ? (
          <div className="bg-white rounded-xl p-4 shadow-lg w-[250px]">
            <p className="font-medium text-sm">{activeTask.title}</p>
            <p className="text-xs text-gray-500 mt-1">
              {activeTask.description}
            </p>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}