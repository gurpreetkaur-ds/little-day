"use client";

import { Plus } from "lucide-react";
import { useQuickAdd } from "@/components/app/quick-add";
import { Button } from "@/components/ui/button";

export function AddTaskButton({ today, view }: { today: string; view: string }) {
  const qa = useQuickAdd();
  return (
    <Button onClick={() => qa.openTask(view === "today" ? { dueDate: today } : {})}>
      <Plus /> Add task
    </Button>
  );
}
